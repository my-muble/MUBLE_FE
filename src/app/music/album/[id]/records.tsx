import { useLocalSearchParams } from 'expo-router';

import RecordListScreen from '@/features/record/RecordListScreen';

// /music/album/[id]/records?type=mine|others
export default function Screen() {
  const { id, type } = useLocalSearchParams<{ id: string; type?: string }>();

  return (
    <RecordListScreen mode="album" musicId={id} type={type === 'others' ? 'others' : 'mine'} />
  );
}
