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
import { getMusicDetail, type MusicDetailMode } from '@/features/music/musicData';
import { primitiveTokens, semanticTokens, withOpacity } from '@/styles';

const { unit } = primitiveTokens;

const SCREEN_BACKGROUND = semanticTokens.color.background.secondary;

export type RecordListType = 'mine' | 'others';

type RecordListScreenProps = {
  mode: MusicDetailMode;
  musicId: string;
  type: RecordListType;
};

// 앨범 / 수록곡 상세의 "전체보기"에서 진입하는 기록 전체 목록
export default function RecordListScreen({ mode, musicId, type }: RecordListScreenProps) {
  const insets = useSafeAreaInsets();
  const detail = getMusicDetail(mode, musicId);
  const items =
    type === 'mine'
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
