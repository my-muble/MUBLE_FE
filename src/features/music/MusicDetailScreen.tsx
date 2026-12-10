import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  AvatarIcon,
  ChevronLeftIcon,
  ChevronRightSmIcon,
  LyricsIcon,
} from '@/components/common/icons';
import { Bone } from '@/components/common/Skeleton';
import { RatingStars } from '@/features/record/RatingInput';
import { OtherRecordItemSkeleton } from '@/features/record/RecordSkeleton';
import {
  componentTokens,
  primitiveTokens,
  radius,
  semanticTokens,
  typography,
  withOpacity,
} from '@/styles';

import { getMusicRecords, resolveMusicId } from './api/musicApi';
import {
  useLoad,
  useMusicDetail,
  useRefreshOnFocus,
  type MusicDetail,
  type MusicDetailMode,
  type MusicRecord,
  type OtherMusicRecord,
  type Track,
} from './musicData';

const { unit } = primitiveTokens;
const { color } = semanticTokens;
const { sectionHeader, record: recordTokens } = componentTokens;

const SCREEN_BACKGROUND = color.background.secondary;
const TOP_BAR_HEIGHT = unit[64];
// 기록 개수가 이 값 이상이면 `100+`로 축약
const MAX_DISPLAY_COUNT = 100;
// 섹션별 미리보기 최대 개수 (나머지는 전체보기에서)
const MY_RECORD_PREVIEW_LIMIT = 3;
const OTHER_RECORD_PREVIEW_LIMIT = 10;

const ARTWORK_WIDTH = 243.58;
const ARTWORK_HEIGHT = 175.89;
const COVER_SIZE = 175.3;
const VINYL_WIDTH = 174.73;
const VINYL_LABEL_SIZE = 64.14;
const VINYL_HOLE_SIZE = 8.48;
// 시안의 AlbumArtwork 라벨 그라데이션 (앨범 커버 색상 기반 아님)
const VINYL_LABEL_COLORS = ['#E1DB00', '#7B7800'] as const;

const AVATAR_SIZE = unit[20];

export function goBack() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/(tabs)');
  }
}

export function BackButton({ onPress = goBack }: { onPress?: () => void }) {
  return (
    <Pressable
      style={styles.backButton}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="뒤로가기"
    >
      <ChevronLeftIcon />
    </Pressable>
  );
}

export function Artwork({
  artwork,
  showLyrics,
}: {
  artwork: MusicDetail['artwork'];
  showLyrics: boolean;
}) {
  return (
    <View style={styles.artwork}>
      <Image source={require('@/assets/images/vinyl.png')} style={styles.vinyl} />

      <LinearGradient colors={VINYL_LABEL_COLORS} style={styles.vinylLabel}>
        <View style={styles.vinylHole} />
      </LinearGradient>

      <View style={styles.coverShadow}>
        <View style={styles.cover}>
          {artwork ? (
            <Image source={artwork} resizeMode="cover" style={styles.coverImage} />
          ) : (
            <LyricsIcon size={48} color={color.icon.disabled} />
          )}

          {showLyrics && (
            <Pressable
              style={styles.lyricsArea}
              accessibilityRole="button"
              accessibilityLabel="가사"
            >
              <View style={styles.lyricsButton}>
                <LyricsIcon size={13.89} color={color.icon.disabled} />
              </View>
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
}

function MusicHeader({
  detail,
  mode,
  musicId,
}: {
  detail: MusicDetail;
  mode: MusicDetailMode;
  musicId: string;
}) {
  return (
    <View style={styles.header}>
      <Artwork artwork={detail.artwork} showLyrics={mode === 'track'} />

      <View style={styles.info}>
        <Text style={styles.title}>{detail.title}</Text>
        <View>
          <Text style={styles.artist} numberOfLines={1}>
            {detail.artist}
          </Text>
          {!!detail.albumTitle && (
            <Text style={styles.albumTitle} numberOfLines={1}>
              {detail.albumTitle}
            </Text>
          )}
          {!!detail.releaseDate && (
            <Text style={styles.releaseDate} numberOfLines={1}>
              {detail.releaseDate}
            </Text>
          )}
        </View>
      </View>

      <RecordButton mode={mode} musicId={musicId} />
    </View>
  );
}

function RecordButton({ mode, musicId }: { mode: MusicDetailMode; musicId: string }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.recordButton, pressed && styles.recordButtonPressed]}
      onPress={() => router.push({ pathname: '/record/create', params: { mode, musicId } })}
      accessibilityRole="button"
    >
      <Text style={styles.recordButtonLabel}>
        {mode === 'album' ? '앨범 기록하기' : '곡 기록하기'}
      </Text>
    </Pressable>
  );
}

function TrackItem({ track, albumId }: { track: Track; albumId: string }) {
  const [resolving, setResolving] = useState(false);
  const recordingId = track.recordingId;

  // 수록곡은 MusicBrainz ID만 있어 내부 곡 ID로 바꾼 뒤 이동. albumId를 넘겨야 이 앨범 기준 정보가 나온다
  const openTrack = async () => {
    if (!recordingId || resolving) return;
    setResolving(true);
    try {
      const id = await resolveMusicId({
        provider: 'MUSICBRAINZ',
        idType: 'RECORDING',
        id: recordingId,
      });
      router.push({ pathname: '/music/track/[id]', params: { id, albumId } });
    } catch (error) {
      Alert.alert(
        '곡 정보를 불러오지 못했어요',
        error instanceof Error ? error.message : undefined,
      );
    } finally {
      setResolving(false);
    }
  };

  return (
    <Pressable
      style={styles.trackItem}
      onPress={openTrack}
      disabled={!recordingId || resolving}
      accessibilityRole="button"
      accessibilityState={{ disabled: !recordingId, busy: resolving }}
    >
      <View style={styles.trackContent}>
        <Text style={styles.trackTitle}>{`${track.number}.`}</Text>
        <Text style={styles.trackTitle} numberOfLines={1}>
          {track.title}
        </Text>
        <Text style={styles.trackDuration}>{track.duration}</Text>
      </View>
      <ChevronRightSmIcon />
    </Pressable>
  );
}

function TrackSection({ detail, albumId }: { detail: MusicDetail; albumId: string }) {
  return (
    <>
      <View style={styles.area} />
      <Text style={styles.trackSummary}>
        {`총 ${detail.trackCount}곡  ${detail.totalDuration}`.trim()}
      </Text>
      {detail.tracks.map((track) => (
        <TrackItem key={track.key} track={track} albumId={albumId} />
      ))}
    </>
  );
}

export function RecordDivider() {
  return <View style={styles.divider} />;
}

function Rating({ value }: { value: number }) {
  return <RatingStars value={value} size={10} gap={1.667} />;
}

export function MyRecordItem({ record }: { record: MusicRecord }) {
  const tokens = recordTokens.myRecordItem.text;

  return (
    <Pressable
      style={styles.myRecord}
      onPress={() => router.push({ pathname: '/record/[id]', params: { id: record.id } })}
      accessibilityRole="button"
    >
      {record.rating !== undefined && <Rating value={record.rating} />}
      {!!record.comment && (
        <Text style={[styles.recordComment, { color: tokens.content }]}>{record.comment}</Text>
      )}
      <Text style={[styles.recordDate, { color: tokens.date }]}>{record.date}</Text>
    </Pressable>
  );
}

export function Avatar({
  source,
  size = AVATAR_SIZE,
}: {
  source: OtherMusicRecord['profileImage'];
  size?: number;
}) {
  const sizeStyle = { width: size, height: size, borderRadius: size / 2 };

  return (
    <View style={[styles.avatar, sizeStyle]}>
      {source ? <Image source={source} style={sizeStyle} /> : <AvatarIcon size={size} />}
    </View>
  );
}

export function OtherRecordItem({ record }: { record: OtherMusicRecord }) {
  const tokens = recordTokens.othersRecordItem.text;

  return (
    <Pressable
      style={styles.otherRecord}
      onPress={() => router.push({ pathname: '/record/public/[id]', params: { id: record.id } })}
      accessibilityRole="button"
    >
      <Avatar source={record.profileImage} />
      <View style={styles.otherRecordContent}>
        <View style={styles.authorRow}>
          <Text style={[styles.recordDate, { color: tokens.nickname }]}>{record.nickname}</Text>
          {record.rating !== undefined && <Rating value={record.rating} />}
        </View>
        {!!record.comment && (
          <Text style={[styles.recordComment, { color: tokens.content }]}>{record.comment}</Text>
        )}
        <Text style={[styles.recordDate, { color: tokens.date }]}>{record.date}</Text>
      </View>
    </Pressable>
  );
}

function RecordSectionHeader({
  title,
  count,
  onViewAll,
}: {
  title: string;
  // 로딩 중에는 개수를 모르므로 생략
  count?: number;
  onViewAll: () => void;
}) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionTitleGroup}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {count !== undefined && (
          <Text style={styles.sectionCount}>
            {count >= MAX_DISPLAY_COUNT ? `${MAX_DISPLAY_COUNT}+` : count}
          </Text>
        )}
      </View>

      <Pressable style={styles.viewAll} onPress={onViewAll} accessibilityRole="button">
        <Text style={styles.viewAllText}>전체보기</Text>
        <ChevronRightSmIcon size={20} color={sectionHeader.icon.default} />
      </Pressable>
    </View>
  );
}

export function EmptyRecords() {
  return <Text style={styles.emptyMessage}>아직 작성한 기록이 없어요.</Text>;
}

export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View style={styles.loadError}>
      <Text style={styles.emptyMessage}>{message}</Text>
      <Pressable onPress={onRetry} accessibilityRole="button">
        <Text style={styles.retryText}>다시 시도</Text>
      </Pressable>
    </View>
  );
}

// 시안: 앨범상세 스켈레톤 (디자인 최종 > 4862:65242)
const SKELETON_TRACK_COUNT = 4;
const SKELETON_MY_RECORD_COUNT = 3;
// 첫 항목은 코멘트 없는 기록, 나머지는 코멘트 있는 기록
const SKELETON_OTHER_RECORDS = [false, true, true];

function MusicDetailSkeleton({
  mode,
  musicId,
  onViewAll,
}: {
  mode: MusicDetailMode;
  musicId: string;
  onViewAll: (type: 'mine' | 'others') => void;
}) {
  return (
    <View accessibilityLabel="불러오는 중" accessibilityState={{ busy: true }}>
      <View style={[styles.header, styles.skeletonHeader]}>
        <Bone width="100%" height={175} radius={unit[8]} />
        <View style={styles.skeletonInfo}>
          <Bone width="100%" height={unit[24]} radius={unit[4]} />
          <View style={styles.skeletonMeta}>
            <Bone width="100%" height={unit[16]} />
            <Bone width="100%" height={unit[16]} />
            <Bone width={80} height={unit[14]} />
          </View>
        </View>
        <RecordButton mode={mode} musicId={musicId} />
      </View>

      {mode === 'album' && (
        <>
          <View style={styles.area} />
          <View style={styles.skeletonTrackSummary} />
          {Array.from({ length: SKELETON_TRACK_COUNT }, (_, index) => (
            <View key={index} style={styles.trackItem}>
              <Bone width={243} height={unit[24]} radius={unit[4]} />
              <ChevronRightSmIcon />
            </View>
          ))}
        </>
      )}

      <View style={styles.area} />
      <RecordSectionHeader title="나의 기록" onViewAll={() => onViewAll('mine')} />
      {Array.from({ length: SKELETON_MY_RECORD_COUNT }, (_, index) => (
        <View key={index}>
          {index > 0 && <View style={styles.divider} />}
          <View style={styles.myRecord}>
            <Bone width={56} height={unit[10]} />
            <Bone width="100%" height={unit[16]} />
            <Bone width={49} height={unit[12]} />
          </View>
        </View>
      ))}

      <View style={styles.area} />
      <RecordSectionHeader title="타인의 기록" onViewAll={() => onViewAll('others')} />
      {SKELETON_OTHER_RECORDS.map((hasComment, index) => (
        <View key={index}>
          {index > 0 && <View style={styles.divider} />}
          <OtherRecordItemSkeleton comment={hasComment} />
        </View>
      ))}
    </View>
  );
}

export default function MusicDetailScreen({ mode }: { mode: MusicDetailMode }) {
  const insets = useSafeAreaInsets();
  const { id, albumId } = useLocalSearchParams<{ id: string; albumId?: string }>();
  const loadRecords = useCallback(
    async (signal: AbortSignal) => {
      const [mine, others] = await Promise.all([
        getMusicRecords(id, 'mine', { limit: MY_RECORD_PREVIEW_LIMIT }, signal),
        getMusicRecords(id, 'others', { limit: OTHER_RECORD_PREVIEW_LIMIT }, signal),
      ]);
      return { mine, others };
    },
    [id],
  );
  const music = useMusicDetail(mode, id, albumId);
  const records = useLoad(loadRecords);
  // 돌아왔을 때 바뀌는 건 기록뿐이라 느린 음악 정보는 다시 받지 않는다
  useRefreshOnFocus(records.refresh);

  const reload = () => {
    if (!music.data) music.reload();
    if (!records.data) records.reload();
  };
  const topAreaHeight = insets.top + TOP_BAR_HEIGHT;

  const openRecordList = (type: 'mine' | 'others') =>
    router.push({
      pathname: mode === 'album' ? '/music/album/[id]/records' : '/music/track/[id]/records',
      params: { id, type },
    });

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
        {music.loading || records.loading ? (
          <MusicDetailSkeleton mode={mode} musicId={id} onViewAll={openRecordList} />
        ) : !music.data || !records.data ? (
          <LoadError
            message={music.error ?? records.error ?? '음악 정보를 불러오지 못했어요.'}
            onRetry={reload}
          />
        ) : (
          <>
            <MusicHeader detail={music.data} mode={mode} musicId={id} />

            {music.data.tracks.length > 0 && <TrackSection detail={music.data} albumId={id} />}

            <View style={styles.area} />
            <RecordSectionHeader
              title="나의 기록"
              count={records.data.mine.total}
              onViewAll={() => openRecordList('mine')}
            />
            {records.data.mine.records.length > 0 ? (
              records.data.mine.records.map((record) => (
                <MyRecordItem key={record.id} record={record} />
              ))
            ) : (
              <EmptyRecords />
            )}

            <View style={styles.area} />
            <RecordSectionHeader
              title="타인의 기록"
              count={records.data.others.total}
              onViewAll={() => openRecordList('others')}
            />
            {records.data.others.records.length > 0 ? (
              records.data.others.records.map((record, index) => (
                <View key={record.id}>
                  {index > 0 && <View style={styles.divider} />}
                  <OtherRecordItem record={record} />
                </View>
              ))
            ) : (
              <EmptyRecords />
            )}
          </>
        )}
      </ScrollView>

      <LinearGradient
        colors={[SCREEN_BACKGROUND, withOpacity(SCREEN_BACKGROUND, 0)]}
        style={[styles.topArea, { height: topAreaHeight, paddingTop: insets.top + unit[20] }]}
      >
        <BackButton />
      </LinearGradient>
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
    paddingHorizontal: unit[20],
    pointerEvents: 'box-none',
  },

  // 시안 TopBarBackButton: 32px, radius 4
  backButton: {
    width: unit[32],
    height: unit[32],
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: unit[4],
    backgroundColor: componentTokens.topBar.background.default,
  },

  header: {
    alignItems: 'center',
    gap: unit[16],
    paddingHorizontal: 66,
    paddingVertical: unit[10],
  },

  artwork: {
    width: ARTWORK_WIDTH,
    height: ARTWORK_HEIGHT,
  },

  vinyl: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: VINYL_WIDTH,
    height: ARTWORK_HEIGHT,
  },

  vinylLabel: {
    position: 'absolute',
    left: ARTWORK_WIDTH * 0.5097,
    top: ARTWORK_HEIGHT * 0.3172,
    width: VINYL_LABEL_SIZE,
    height: VINYL_LABEL_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: VINYL_LABEL_SIZE / 2,
  },

  vinylHole: {
    width: VINYL_HOLE_SIZE,
    height: VINYL_HOLE_SIZE,
    borderRadius: VINYL_HOLE_SIZE / 2,
    backgroundColor: primitiveTokens.color.neutral[900],
  },

  coverShadow: {
    width: COVER_SIZE,
    height: COVER_SIZE,
    borderRadius: radius.s,
    boxShadow:
      '0.579px 1.157px 2.314px 0px rgba(17, 17, 19, 0.04), 1.157px 2.314px 13.886px 0px rgba(17, 17, 19, 0.12)',
  },

  cover: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: radius.s,
    backgroundColor: componentTokens.card.background.default,
  },

  coverImage: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },

  lyricsArea: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    paddingHorizontal: 9.26,
    paddingVertical: 6.94,
  },

  lyricsButton: {
    paddingLeft: 9.26,
    paddingRight: 10.41,
    paddingVertical: 5.79,
    borderRadius: 2.31,
    backgroundColor: componentTokens.card.overlayIconButton.state.default,
  },

  info: {
    alignSelf: 'stretch',
    gap: unit[4],
  },

  title: {
    ...typography.head2,
    color: color.text.primary,
    textAlign: 'center',
  },

  artist: {
    ...typography.body2,
    color: color.text.secondary,
    textAlign: 'center',
  },

  albumTitle: {
    ...typography.body2,
    color: color.text.disabled,
    textAlign: 'center',
  },

  releaseDate: {
    ...typography.caption1,
    color: color.text.disabled,
    textAlign: 'center',
  },

  recordButton: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    padding: unit[16],
    borderRadius: unit[8],
    backgroundColor: componentTokens.button.primary.background.default,
  },

  recordButtonPressed: {
    backgroundColor: componentTokens.button.primary.background.pressed,
  },

  recordButtonLabel: {
    ...typography.label1,
    color: componentTokens.button.primary.text.default,
    textAlign: 'center',
  },

  area: {
    height: unit[32],
  },

  trackSummary: {
    ...typography.body1,
    color: color.text.primary,
    paddingHorizontal: unit[22],
    paddingVertical: unit[12],
  },

  trackItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: unit[22],
    paddingRight: unit[16],
    paddingVertical: unit[10],
  },

  trackContent: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: unit[6],
  },

  trackTitle: {
    ...typography.body1,
    flexShrink: 1,
    color: color.text.primary,
  },

  trackDuration: {
    ...typography.body2,
    color: color.icon.secondary,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: unit[32] + unit[12] * 2,
    paddingLeft: unit[22],
    paddingRight: unit[16],
    paddingVertical: unit[12],
  },

  sectionTitleGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: unit[8],
  },

  sectionTitle: {
    ...typography.title1,
    color: sectionHeader.text.title,
  },

  sectionCount: {
    ...typography.body2,
    color: sectionHeader.text.meta,
  },

  viewAll: {
    height: unit[32],
    flexDirection: 'row',
    alignItems: 'center',
  },

  viewAllText: {
    ...typography.body2,
    color: sectionHeader.text.default,
  },

  myRecord: {
    gap: unit[8],
    paddingHorizontal: unit[22],
    paddingVertical: unit[24],
  },

  otherRecord: {
    flexDirection: 'row',
    gap: unit[8],
    paddingHorizontal: unit[22],
    paddingVertical: unit[24],
  },

  otherRecordContent: {
    flex: 1,
    minWidth: 0,
    gap: unit[8],
  },

  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: unit[8],
  },

  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: primitiveTokens.color.neutral[200],
  },

  recordComment: {
    ...typography.body2,
  },

  recordDate: {
    ...typography.caption1,
  },

  divider: {
    height: 1,
    marginHorizontal: unit[20],
    backgroundColor: recordTokens.othersRecordItem.border.divider,
  },

  // 시안 스켈레톤 MusicDetailHeader: gap 28
  skeletonHeader: {
    gap: 28,
  },

  skeletonInfo: {
    alignSelf: 'stretch',
    gap: unit[8],
  },

  skeletonMeta: {
    width: 180,
    gap: unit[4],
  },

  // 로딩 중에는 곡 수 / 재생 시간을 모르므로 높이만 유지
  skeletonTrackSummary: {
    height: typography.body1.lineHeight + unit[12] * 2,
  },

  emptyMessage: {
    ...typography.body2,
    color: componentTokens.card.text.disabled,
    paddingHorizontal: unit[22],
  },

  loadError: {
    alignItems: 'center',
    gap: unit[12],
    paddingVertical: unit[32],
  },

  retryText: {
    ...typography.label1,
    color: color.text.primary,
  },
});
