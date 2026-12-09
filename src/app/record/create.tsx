import { useLocalSearchParams } from 'expo-router';

import type { MusicDetailMode } from '@/features/music/musicData';
import RecordFormScreen from '@/features/record/RecordFormScreen';

export default function Screen() {
  const { mode, musicId } = useLocalSearchParams<{ mode?: string; musicId: string }>();

  return (
    <RecordFormScreen
      mode={(mode === 'track' ? 'track' : 'album') satisfies MusicDetailMode}
      musicId={musicId}
    />
  );
}
