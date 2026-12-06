import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton, LoadError } from '@/features/music/MusicDetailScreen';
import { useRecordDetail } from '@/features/record/MyRecordDetailScreen';
import RecordFormScreen from '@/features/record/RecordFormScreen';
import { primitiveTokens, semanticTokens } from '@/styles';

const { unit } = primitiveTokens;

export default function Screen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: record, loading, error, reload } = useRecordDetail(id);

  // 수정 폼은 처음 값으로 초기화되므로 기록을 받은 뒤에 띄운다
  if (record) {
    const { mode, musicId, rating, comment, isPrivate } = record;
    return (
      <RecordFormScreen
        key={id}
        mode={mode}
        musicId={musicId}
        edit={{ recordId: id, draft: { rating, comment, isPrivate } }}
      />
    );
  }

  return (
    <View style={styles.screen}>
      <View style={[styles.topBar, { paddingTop: insets.top + unit[20] }]}>
        <BackButton />
      </View>
      {loading ? (
        <ActivityIndicator style={styles.feedback} />
      ) : (
        <LoadError message={error ?? '기록을 불러오지 못했어요.'} onRetry={reload} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: semanticTokens.color.background.secondary,
  },

  topBar: {
    paddingHorizontal: unit[20],
  },

  feedback: {
    paddingVertical: unit[32],
  },
});
