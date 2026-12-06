import { useLocalSearchParams } from 'expo-router';

import MyRecordDetailScreen from '@/features/record/MyRecordDetailScreen';

export default function Screen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return <MyRecordDetailScreen key={id} id={id} />;
}
