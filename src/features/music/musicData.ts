import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ImageSourcePropType } from 'react-native';

import { getMusicDetail } from './api/musicApi';

export type MusicDetailMode = 'album' | 'track';

export type MusicRecord = {
  id: string;
  rating?: number;
  comment?: string;
  date: string;
};

export type OtherMusicRecord = MusicRecord & {
  nickname: string;
  profileImage?: ImageSourcePropType;
};

export type Track = {
  key: string;
  // MusicBrainz Recording MBID. 곡 상세 이동 시 내부 ID로 변환
  recordingId: string | null;
  number: string;
  title: string;
  duration: string;
};

export type MusicDetail = {
  title: string;
  artist: string;
  // 곡 상세에서만 사용
  albumTitle: string;
  releaseDate: string;
  artwork?: ImageSourcePropType;
  // 앨범 상세에서만 사용
  trackCount: number;
  totalDuration: string;
  tracks: Track[];
};

export type LoadState<T> = {
  data: T | null;
  loading: boolean;
  error: string | null;
  // 스켈레톤을 보여주며 다시 요청 (에러 후 재시도)
  reload: () => void;
  // 기존 화면을 유지한 채 다시 요청 (다른 화면에서 돌아왔을 때)
  refresh: () => void;
};

// 화면 진입 시 한 번 요청하고 reload로 다시 요청한다. load는 호출하는 쪽에서 useCallback으로 감쌀 것
export function useLoad<T>(load: (signal: AbortSignal) => Promise<T>): LoadState<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    load(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setData(result);
          setError(null);
        }
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setError(cause instanceof Error ? cause.message : '음악 정보를 불러오지 못했어요.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [load, attempt]);

  const reload = () => {
    setLoading(true);
    setError(null);
    setAttempt((previous) => previous + 1);
  };

  const refresh = useCallback(() => setAttempt((previous) => previous + 1), []);

  // refresh에 실패해도 이미 받은 화면은 유지한다
  return { data, loading, error: data === null ? error : null, reload, refresh };
}

// 기록 작성 / 수정 / 삭제 후 돌아왔을 때 목록을 다시 받는다 (첫 진입은 useLoad가 이미 요청)
export function useRefreshOnFocus(refresh: () => void) {
  const isFirstFocus = useRef(true);

  useFocusEffect(
    useCallback(() => {
      if (isFirstFocus.current) {
        isFirstFocus.current = false;
        return;
      }
      refresh();
    }, [refresh]),
  );
}

export function useMusicDetail(mode: MusicDetailMode, id: string, albumId?: string) {
  const load = useCallback(
    (signal: AbortSignal) => getMusicDetail(mode, id, albumId, signal),
    [mode, id, albumId],
  );
  return useLoad(load);
}
