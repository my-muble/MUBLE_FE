import { Redirect, useLocalSearchParams } from 'expo-router';

import MyRecordDetailScreen from '@/features/record/MyRecordDetailScreen';
import { getMyRecord } from '@/features/record/recordData';

export default function Screen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const record = getMyRecord(id);

  if (!record) return <Redirect href="/(tabs)" />;

  return <MyRecordDetailScreen key={id} record={record} />;
}
