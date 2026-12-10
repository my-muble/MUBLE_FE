import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

type Result<T> =
  | { status: 'loading' }
  | { status: 'success'; data: T; refreshError?: string }
  | { status: 'error'; message: string };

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
      setSettled((previous) =>
        previous?.key === requestKey && previous.result.status === 'success'
          ? previous
          : { key: requestKey, attempt, result: { status: 'loading' } },
      );
      void Promise.resolve()
        .then(() => {
          if (controller.signal.aborted) throw new Error('요청이 취소되었습니다.');
          return load(controller.signal);
        })
        .then((data) => {
          if (!controller.signal.aborted) {
            setSettled((previous) =>
              controller.signal.aborted
                ? previous
                : { key: requestKey, attempt, result: { status: 'success', data } },
            );
          }
        })
        .catch((cause: unknown) => {
          if (!controller.signal.aborted) {
            const message = cause instanceof Error ? cause.message : '기록을 불러오지 못했어요.';
            setSettled((previous) => {
              if (controller.signal.aborted) return previous;
              return {
                key: requestKey,
                attempt,
                result:
                  previous?.key === requestKey && previous.result.status === 'success'
                    ? { ...previous.result, refreshError: message }
                    : { status: 'error', message },
              };
            });
          }
        });
      return () => controller.abort();
    }, [requestKey, load, attempt]),
  );

  const state: Result<T> =
    requestKey &&
    settled?.key === requestKey &&
    (settled.result.status === 'success' || settled.attempt === attempt)
      ? settled.result
      : { status: 'loading' };

  return {
    state,
    retry: () => setAttempt((value) => value + 1),
    refreshError: state.status === 'success' ? state.refreshError : undefined,
  };
}
