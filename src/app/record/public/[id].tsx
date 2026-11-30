import { Redirect, useLocalSearchParams } from 'expo-router';

import OtherRecordDetailScreen from '@/features/record/OtherRecordDetailScreen';
import { getPublicRecord } from '@/features/record/recordData';

export default function Screen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const record = getPublicRecord(id);

  if (!record) return <Redirect href="/(tabs)" />;

  return <OtherRecordDetailScreen key={id} record={record} />;
}
