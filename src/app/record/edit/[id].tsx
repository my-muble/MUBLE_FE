import { Redirect, useLocalSearchParams } from 'expo-router';

import RecordFormScreen from '@/features/record/RecordFormScreen';
import { getMyRecord } from '@/features/record/recordData';

export default function Screen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const record = getMyRecord(id);

  if (!record) return <Redirect href="/(tabs)" />;

  const { mode, musicId, rating, comment, isPrivate } = record;
  return (
    <RecordFormScreen
      key={id}
      mode={mode}
      musicId={musicId}
      initialDraft={{ rating, comment, isPrivate }}
    />
  );
}
