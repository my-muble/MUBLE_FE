import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { StarIcon } from '@/components/common/icons';
import { Avatar, BackButton, LoadError } from '@/features/music/MusicDetailScreen';
import {
  componentTokens,
  primitiveTokens,
  semanticTokens,
  typography,
  withOpacity,
} from '@/styles';

import { MusicInfo, useRecordDetail } from './MyRecordDetailScreen';
import { MusicInfoSkeleton, RecordDetailContentSkeleton } from './RecordSkeleton';

const { unit, color: palette } = primitiveTokens;
const detailTokens = componentTokens.record.recordDetailContent;

const SCREEN_BACKGROUND = semanticTokens.color.background.secondary;
const TOP_BAR_HEIGHT = unit[64];
const AVATAR_SIZE = unit[24];

function RatingBadge({ rating }: { rating: number }) {
  return (
    <View style={styles.ratingBadge} accessibilityLabel={`별점 ${rating}점`}>
      <StarIcon size={unit[10]} filled />
      <Text style={styles.ratingText}>{rating.toFixed(1)}</Text>
    </View>
  );
}

// 타인의 공개 기록 상세. 수정 / 삭제 메뉴 없음
export default function OtherRecordDetailScreen({ id }: { id: string }) {
  const insets = useSafeAreaInsets();
  const topAreaHeight = insets.top + TOP_BAR_HEIGHT;
  const { data: record, loading, error, reload } = useRecordDetail(id);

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
            <RecordDetailContentSkeleton variant="others" />
          </>
        ) : error || !record ? (
          <LoadError message={error ?? '기록을 불러오지 못했어요.'} onRetry={reload} />
        ) : (
          <>
            <MusicInfo music={record.music} />

            <View style={styles.area} />

            <View style={styles.content}>
              <View style={styles.authorInfo}>
                <View style={styles.author}>
                  <Avatar source={record.profileImage} size={AVATAR_SIZE} />
                  <Text style={styles.nickname}>{record.nickname}</Text>
                </View>
                {record.rating > 0 && <RatingBadge rating={record.rating} />}
              </View>
              {record.comment.length > 0 && <Text style={styles.comment}>{record.comment}</Text>}
              <Text style={styles.date}>{record.createdAt}</Text>
            </View>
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

  area: {
    height: unit[24],
  },

  content: {
    gap: unit[20],
    paddingHorizontal: unit[20],
    paddingVertical: unit[16],
  },

  authorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: unit[12],
  },

  author: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: unit[8],
  },

  nickname: {
    ...typography.body2,
    color: detailTokens.text.nickname,
  },

  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: unit[4],
    paddingHorizontal: unit[4],
    paddingVertical: unit[2],
    borderRadius: unit[80],
    backgroundColor: palette.neutral[100],
  },

  ratingText: {
    ...typography.caption3,
    color: palette.neutral[900],
  },

  comment: {
    ...typography.label1,
    color: detailTokens.text.content,
  },

  date: {
    ...typography.body2,
    color: detailTokens.text.date,
  },
});
