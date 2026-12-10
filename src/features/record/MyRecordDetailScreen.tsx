import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ConfirmModal } from '@/components/common/ConfirmModal';
import { LockIcon, LockOpenIcon, MoreIcon, PencilIcon, TrashIcon } from '@/components/common/icons';
import { deleteRecord, getRecord } from '@/features/music/api/musicApi';
import { Artwork, BackButton, goBack, LoadError } from '@/features/music/MusicDetailScreen';
import { useLoad, useRefreshOnFocus } from '@/features/music/musicData';
import {
  componentTokens,
  primitiveTokens,
  semanticTokens,
  typography,
  withOpacity,
} from '@/styles';

import { RatingStars } from './RatingInput';
import type { RecordDetail } from './recordData';
import { MusicInfoSkeleton, RecordDetailContentSkeleton } from './RecordSkeleton';

const { unit } = primitiveTokens;
const { color } = semanticTokens;
const { topBar, checkboxItem, menu, record: recordTokens } = componentTokens;
const detailTokens = recordTokens.recordDetailContent;

const SCREEN_BACKGROUND = color.background.secondary;
const TOP_BAR_HEIGHT = unit[64];
const TOP_BAR_BUTTON_SIZE = unit[32];
// 시안: OverflowMenu top = 더보기 버튼 높이의 129.69% (버튼 아래 약 9.5px)
const MENU_OFFSET_TOP = TOP_BAR_BUTTON_SIZE * 1.2969;
const MENU_WIDTH = 124;

// 시안 MusicInfo 아트워크 47.917 x 34.601 (상세 헤더 아트워크 243.58 x 175.89 축소)
const ARTWORK_SCALE = 47.917 / 243.58;
const ARTWORK_WIDTH = 47.917;
const ARTWORK_HEIGHT = 34.601;

const RATING_STAR_SIZE = unit[16];
const RATING_STAR_GAP = 2.667;

export function MusicInfo({ music }: { music: RecordDetail['music'] }) {
  return (
    <View style={styles.musicInfo}>
      <View style={styles.artworkFrame}>
        <View style={styles.artworkScale}>
          <Artwork artwork={music.artwork} showLyrics={false} />
        </View>
      </View>
      <View style={styles.musicMetadata}>
        <Text style={styles.musicTitle} numberOfLines={1}>
          {music.title}
        </Text>
        <Text style={styles.musicArtist} numberOfLines={1}>
          {music.artist}
        </Text>
      </View>
    </View>
  );
}

// 시안 TopBar/Menu > OverflowMenu
function ActionMenu({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  return (
    <View style={styles.menu} accessibilityRole="menu">
      <Pressable
        style={({ pressed }) => [
          styles.menuItem,
          styles.menuItemFirst,
          pressed && styles.menuItemPressed,
        ]}
        onPress={onEdit}
        accessibilityRole="menuitem"
      >
        <PencilIcon />
        <Text style={styles.menuLabel}>수정</Text>
      </Pressable>
      <Pressable
        style={({ pressed }) => [
          styles.menuItem,
          styles.menuItemLast,
          pressed && styles.menuItemPressed,
        ]}
        onPress={onDelete}
        accessibilityRole="menuitem"
      >
        <TrashIcon />
        <Text style={styles.menuLabel}>삭제</Text>
      </Pressable>
    </View>
  );
}

// 기록 상세 조회. 수정 화면에서 돌아오면 다시 조회한다
export function useRecordDetail(id: string) {
  const load = useCallback((signal: AbortSignal) => getRecord(id, signal), [id]);
  const state = useLoad(load);
  useRefreshOnFocus(state.refresh);
  return state;
}

export default function MyRecordDetailScreen({ id }: { id: string }) {
  const insets = useSafeAreaInsets();
  const { data: record, loading, error, reload } = useRecordDetail(id);
  const [menuOpen, setMenuOpen] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const topAreaHeight = insets.top + TOP_BAR_HEIGHT;

  const handleEdit = () => {
    setMenuOpen(false);
    router.push({ pathname: '/record/edit/[id]', params: { id } });
  };

  const handleDelete = () => {
    setMenuOpen(false);
    setDeleteModalVisible(true);
  };

  const confirmDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      await deleteRecord(id);
      setDeleteModalVisible(false);
      goBack();
    } catch (cause) {
      setDeleting(false);
      Alert.alert('기록을 삭제하지 못했어요', cause instanceof Error ? cause.message : undefined);
    }
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />

      <ScrollView
        contentContainerStyle={{
          paddingTop: topAreaHeight,
          paddingBottom: insets.bottom + unit[32],
        }}
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <>
            <MusicInfoSkeleton />
            <View style={styles.area} />
            <RecordDetailContentSkeleton variant="mine" />
          </>
        ) : error || !record ? (
          <LoadError message={error ?? '기록을 불러오지 못했어요.'} onRetry={reload} />
        ) : (
          <>
            <MusicInfo music={record.music} />

            <View style={styles.area} />

            <View style={styles.content}>
              {record.rating > 0 && (
                <RatingStars value={record.rating} size={RATING_STAR_SIZE} gap={RATING_STAR_GAP} />
              )}
              {record.comment.length > 0 && <Text style={styles.comment}>{record.comment}</Text>}
              <Text style={styles.date}>{record.createdAt}</Text>
            </View>

            <View style={styles.privacy}>
              {record.isPrivate ? <LockIcon /> : <LockOpenIcon />}
              <Text style={styles.privacyLabel}>
                {record.isPrivate ? '나만 보기' : '전체 공개'}
              </Text>
            </View>
          </>
        )}
      </ScrollView>

      {menuOpen && (
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => setMenuOpen(false)}
          accessible={false}
        />
      )}

      <LinearGradient
        colors={[SCREEN_BACKGROUND, withOpacity(SCREEN_BACKGROUND, 0)]}
        style={[styles.topArea, { height: topAreaHeight, paddingTop: insets.top + unit[20] }]}
      >
        <BackButton />
        {record?.isOwner && (
          <Pressable
            style={styles.topBarButton}
            onPress={() => setMenuOpen((open) => !open)}
            accessibilityRole="button"
            accessibilityLabel="더보기"
            aria-expanded={menuOpen}
          >
            <MoreIcon />
          </Pressable>
        )}
      </LinearGradient>

      {menuOpen && (
        <View style={[styles.menuAnchor, { top: insets.top + unit[20] + MENU_OFFSET_TOP }]}>
          <ActionMenu onEdit={handleEdit} onDelete={handleDelete} />
        </View>
      )}

      <ConfirmModal
        visible={deleteModalVisible}
        title="기록을 삭제할까요?"
        message="삭제한 기록은 복구할 수 없습니다."
        confirmLabel="삭제"
        destructive
        onCancel={() => {
          if (!deleting) setDeleteModalVisible(false);
        }}
        onConfirm={() => void confirmDelete()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: SCREEN_BACKGROUND,
  },

  topArea: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: unit[20],
    pointerEvents: 'box-none',
  },

  topBarButton: {
    width: TOP_BAR_BUTTON_SIZE,
    height: TOP_BAR_BUTTON_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: unit[4],
    backgroundColor: topBar.background.default,
  },

  musicInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: unit[12],
    paddingLeft: unit[20],
    paddingRight: unit[22],
    paddingVertical: unit[4],
  },

  artworkFrame: {
    width: ARTWORK_WIDTH,
    height: ARTWORK_HEIGHT,
  },

  artworkScale: {
    transform: [{ scale: ARTWORK_SCALE }],
    transformOrigin: 'top left',
  },

  musicMetadata: {
    flex: 1,
    minWidth: 0,
  },

  musicTitle: {
    ...typography.title2,
    color: color.text.primary,
  },

  musicArtist: {
    ...typography.body2,
    color: color.text.secondary,
  },

  area: {
    height: unit[24],
  },

  content: {
    gap: unit[20],
    paddingHorizontal: unit[20],
    paddingVertical: unit[16],
  },

  comment: {
    ...typography.label1,
    color: detailTokens.text.content,
  },

  date: {
    ...typography.body2,
    color: detailTokens.text.date,
  },

  privacy: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: unit[8],
    paddingHorizontal: unit[20],
    paddingVertical: unit[12],
  },

  privacyLabel: {
    ...typography.body2,
    flex: 1,
    color: checkboxItem.text.title,
  },

  menuAnchor: {
    position: 'absolute',
    right: unit[20],
  },

  menu: {
    width: MENU_WIDTH,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: menu.list.border.default.default,
    borderRadius: unit[8],
    backgroundColor: menu.item.background.default,
    boxShadow: '0px 2px 4px 0px rgba(17, 17, 19, 0.03), 1px 3px 40px 0px rgba(17, 17, 19, 0.04)',
  },

  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: unit[20],
    paddingLeft: unit[20],
    paddingRight: unit[28],
    backgroundColor: menu.item.background.default,
  },

  menuItemFirst: {
    paddingTop: unit[16],
    paddingBottom: unit[8],
    borderBottomWidth: 1,
    borderBottomColor: menu.item.border.default,
  },

  menuItemLast: {
    paddingTop: unit[8],
    paddingBottom: unit[16],
  },

  menuItemPressed: {
    backgroundColor: menu.item.background.pressed,
  },

  menuLabel: {
    ...typography.label1,
    color: menu.item.text.default,
  },
});
