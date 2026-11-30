import { useLocalSearchParams } from 'expo-router';

import RecordListScreen from '@/features/record/RecordListScreen';

// /music/track/[id]/records?type=mine|others
export default function Screen() {
  const { id, type } = useLocalSearchParams<{ id: string; type?: string }>();

  return (
    <RecordListScreen mode="track" musicId={id} type={type === 'others' ? 'others' : 'mine'} />
  );
}
