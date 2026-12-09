import { useLocalSearchParams } from 'expo-router';

import OtherRecordDetailScreen from '@/features/record/OtherRecordDetailScreen';

export default function Screen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return <OtherRecordDetailScreen key={id} id={id} />;
}
