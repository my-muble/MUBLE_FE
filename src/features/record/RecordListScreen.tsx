import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  getMusicRecords,
  type RecordCursor,
  type RecordListType,
} from '@/features/music/api/musicApi';
import {
  BackButton,
  EmptyRecords,
  LoadError,
  MyRecordItem,
  OtherRecordItem,
  RecordDivider,
} from '@/features/music/MusicDetailScreen';
import {
  useLoad,
  useRefreshOnFocus,
  type MusicRecord,
  type OtherMusicRecord,
} from '@/features/music/musicData';
import { primitiveTokens, semanticTokens, withOpacity } from '@/styles';

import { MyRecordItemSkeleton, OtherRecordItemSkeleton } from './RecordSkeleton';

const { unit } = primitiveTokens;

const SCREEN_BACKGROUND = semanticTokens.color.background.secondary;
const PAGE_SIZE = 20;

export type { RecordListType };

// 시안 기록하기 스켈레톤 > 나의 기록 / 타인의 기록 전체보기 항목 구성
const MY_SKELETON_ITEMS = [
  { rating: true, comment: true },
  { rating: true, comment: false },
  { rating: true, comment: true },
  { rating: true, comment: true },
  { rating: false, comment: true },
];
const OTHER_SKELETON_COMMENTS = [true, true, true, true, false, true];

type RecordItem = MusicRecord | OtherMusicRecord;

type RecordListScreenProps = {
  musicId: string;
  type: RecordListType;
};

// 앨범 / 수록곡 상세의 "전체보기"에서 진입하는 기록 전체 목록 (앨범과 곡은 내부 ID가 달라 musicId만으로 조회)
export default function RecordListScreen({ musicId, type }: RecordListScreenProps) {
  const insets = useSafeAreaInsets();
  const load = useCallback(
    (signal: AbortSignal) => getMusicRecords(musicId, type, { limit: PAGE_SIZE }, signal),
    [musicId, type],
  );
  const firstPage = useLoad(load);
  // 두 번째 페이지부터 이어 붙인 기록과 다음 커서
  const [morePages, setMorePages] = useState<{
    records: RecordItem[];
    cursor: RecordCursor | null;
  } | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  // 기록 상세에서 수정 / 삭제하고 돌아오면 첫 페이지부터 다시 받는다 (서버 권장 방식)
  const { refresh } = firstPage;
  useRefreshOnFocus(
    useCallback(() => {
      setMorePages(null);
      refresh();
    }, [refresh]),
  );

  const records = [...(firstPage.data?.records ?? []), ...(morePages?.records ?? [])];
  const cursor = morePages ? morePages.cursor : (firstPage.data?.nextCursor ?? null);

  const loadMore = async () => {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await getMusicRecords(musicId, type, { limit: PAGE_SIZE, cursor });
      setMorePages((previous) => ({
        records: [...(previous?.records ?? []), ...page.records],
        cursor: page.nextCursor,
      }));
    } catch (error) {
      Alert.alert(
        '기록을 더 불러오지 못했어요',
        error instanceof Error ? error.message : undefined,
      );
    } finally {
      setLoadingMore(false);
    }
  };

  const topBar = (
    // 시안: TopBar는 고정이 아니라 목록과 함께 스크롤
    <View style={styles.topBar}>
      <BackButton />
    </View>
  );

  const skeleton =
    type === 'mine'
      ? MY_SKELETON_ITEMS.map((item, index) => <MyRecordItemSkeleton key={index} {...item} />)
      : OTHER_SKELETON_COMMENTS.map((comment, index) => (
          <OtherRecordItemSkeleton key={index} comment={comment} />
        ));

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />

      <FlatList
        data={firstPage.loading ? [] : records}
        keyExtractor={(record) => record.id}
        renderItem={({ item }) =>
          'nickname' in item ? <OtherRecordItem record={item} /> : <MyRecordItem record={item} />
        }
        ItemSeparatorComponent={RecordDivider}
        ListHeaderComponent={topBar}
        ListEmptyComponent={
          firstPage.loading ? (
            <>
              {skeleton.map((item, index) => (
                <View key={item.key}>
                  {index > 0 && <RecordDivider />}
                  {item}
                </View>
              ))}
            </>
          ) : firstPage.error ? (
            <LoadError message={firstPage.error} onRetry={firstPage.reload} />
          ) : (
            <EmptyRecords />
          )
        }
        ListFooterComponent={loadingMore ? <ActivityIndicator style={styles.footer} /> : null}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        contentContainerStyle={{
          paddingTop: insets.top,
          paddingBottom: insets.bottom + unit[16],
        }}
        showsVerticalScrollIndicator={false}
      />

      <LinearGradient
        colors={[SCREEN_BACKGROUND, withOpacity(SCREEN_BACKGROUND, 0)]}
        style={[styles.statusBarArea, { height: insets.top }]}
        pointerEvents="none"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: SCREEN_BACKGROUND,
  },

  topBar: {
    flexDirection: 'row',
    paddingHorizontal: unit[20],
    paddingTop: unit[20],
    paddingBottom: unit[12],
  },

  footer: {
    paddingVertical: unit[16],
  },

  statusBarArea: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
});
