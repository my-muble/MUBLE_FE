import useArchiveFocusedRequest from './useArchiveFocusedRequest';

export default function useArchiveDetail<T>(
  requestKey: string | undefined,
  load: (signal: AbortSignal) => Promise<T>,
) {
  const request = useArchiveFocusedRequest(requestKey, load);
  return {
    ...request,
    state: requestKey
      ? request.state
      : { status: 'error' as const, message: '조회할 음악 식별자가 없는 주소입니다.' },
    retry: requestKey ? request.retry : undefined,
  };
}
