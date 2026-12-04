import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import { getHomePublicRecords, getHomeRankings } from '@/features/home/api/homeApi';
import HomeScreen from '@/features/home/HomeScreen';

function useHomeSection<T>(load: (signal: AbortSignal) => Promise<T[]>) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    void load(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setItems(data);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setError(cause instanceof Error ? cause.message : '홈 정보를 불러오지 못했어요.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [attempt, load]);

  const reload = () => {
    setLoading(true);
    setError(null);
    setAttempt((previous) => previous + 1);
  };

  return { items, loading, error, reload };
}

export default function HomeTab() {
  const rankings = useHomeSection(getHomeRankings);
  const records = useHomeSection(getHomePublicRecords);

  return (
    <HomeScreen
      rankings={rankings}
      records={records}
      onSearchPress={() => router.push('/search')}
      onAlbumPress={(id) => router.push({ pathname: '/music/album/[id]', params: { id } })}
      onRecordPress={({ musicId, musicType }) => {
        router.push({
          pathname: musicType === 'ALBUM' ? '/music/album/[id]' : '/music/track/[id]',
          params: { id: musicId },
        });
      }}
    />
  );
}
