import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  BackButton,
  EmptyRecords,
  MyRecordItem,
  OtherRecordItem,
  RecordDivider,
} from '@/features/music/MusicDetailScreen';
import { useDemoLoading } from '@/components/common/Skeleton';
import { getMusicDetail, type MusicDetailMode } from '@/features/music/musicData';
import { primitiveTokens, semanticTokens, withOpacity } from '@/styles';

import { MyRecordItemSkeleton, OtherRecordItemSkeleton } from './RecordSkeleton';

const { unit } = primitiveTokens;

const SCREEN_BACKGROUND = semanticTokens.color.background.secondary;

export type RecordListType = 'mine' | 'others';

// 시안 기록하기 스켈레톤 > 나의 기록 / 타인의 기록 전체보기 항목 구성
const MY_SKELETON_ITEMS = [
  { rating: true, comment: true },
  { rating: true, comment: false },
  { rating: true, comment: true },
  { rating: true, comment: true },
  { rating: false, comment: true },
];
const OTHER_SKELETON_COMMENTS = [true, true, true, true, false, true];

type RecordListScreenProps = {
  mode: MusicDetailMode;
  musicId: string;
  type: RecordListType;
};

// 앨범 / 수록곡 상세의 "전체보기"에서 진입하는 기록 전체 목록
export default function RecordListScreen({ mode, musicId, type }: RecordListScreenProps) {
  const insets = useSafeAreaInsets();
  const detail = getMusicDetail(mode, musicId);
  const loading = useDemoLoading();
  const items = loading
    ? type === 'mine'
      ? MY_SKELETON_ITEMS.map((item, index) => <MyRecordItemSkeleton key={index} {...item} />)
      : OTHER_SKELETON_COMMENTS.map((comment, index) => (
          <OtherRecordItemSkeleton key={index} comment={comment} />
        ))
    : type === 'mine'
      ? detail.myRecords.map((record) => <MyRecordItem key={record.id} record={record} />)
      : detail.otherRecords.map((record) => <OtherRecordItem key={record.id} record={record} />);

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />

      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top,
          paddingBottom: insets.bottom + unit[16],
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* 시안: TopBar는 고정이 아니라 목록과 함께 스크롤 */}
        <View style={styles.topBar}>
          <BackButton />
        </View>

        {items.length > 0 ? (
          items.map((item, index) => (
            <View key={item.key}>
              {index > 0 && <RecordDivider />}
              {item}
            </View>
          ))
        ) : (
          <EmptyRecords />
        )}
      </ScrollView>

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

  statusBarArea: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
});
