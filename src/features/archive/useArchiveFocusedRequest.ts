import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

type Result<T> =
  { status: 'loading' } | { status: 'success'; data: T } | { status: 'error'; message: string };

export default function useArchiveFocusedRequest<T>(
  requestKey: string | undefined,
  load: (signal: AbortSignal) => Promise<T>,
) {
  const [attempt, setAttempt] = useState(0);
  const [settled, setSettled] = useState<{
    key: string;
    attempt: number;
    result: Result<T>;
  }>();

  useFocusEffect(
    useCallback(() => {
      if (!requestKey) return;
      const controller = new AbortController();
      setSettled(undefined);
      void Promise.resolve()
        .then(() => load(controller.signal))
        .then((data) => {
          if (!controller.signal.aborted) {
            setSettled({ key: requestKey, attempt, result: { status: 'success', data } });
          }
        })
        .catch((cause: unknown) => {
          if (!controller.signal.aborted) {
            setSettled({
              key: requestKey,
              attempt,
              result: {
                status: 'error',
                message: cause instanceof Error ? cause.message : '기록을 불러오지 못했어요.',
              },
            });
          }
        });
      return () => controller.abort();
    }, [requestKey, load, attempt]),
  );

  const state: Result<T> =
    settled?.key === requestKey && settled?.attempt === attempt
      ? settled.result
      : { status: 'loading' };

  return { state, retry: () => setAttempt((value) => value + 1) };
}
