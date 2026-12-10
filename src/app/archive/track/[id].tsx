import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';

import { getArchiveTrackDetail } from '@/features/archive/api/archiveDetailsApi';
import ArchiveDetailStatus from '@/features/archive/ArchiveDetailStatus';
import ArchiveRefreshBoundary from '@/features/archive/ArchiveRefreshBoundary';
import ArchiveTrackDetailScreen from '@/features/archive/ArchiveTrackDetailScreen';
import useArchiveDetail from '@/features/archive/useArchiveDetail';
import useArchiveTrackRecordAction from '@/features/archive/useArchiveTrackRecordAction';

export default function ArchiveTrackRoute() {
  const { id, albumKey: albumParam } = useLocalSearchParams<{ id: string; albumKey: string }>();
  const trackKey = typeof id === 'string' && id.trim() ? id : undefined;
  const albumKey = typeof albumParam === 'string' && albumParam.trim() ? albumParam : undefined;
  const requestKey = albumKey && trackKey ? JSON.stringify([albumKey, trackKey]) : undefined;
  const load = useCallback(
    (signal: AbortSignal) => getArchiveTrackDetail(albumKey!, trackKey!, signal),
    [albumKey, trackKey],
  );
  const { state, retry, refreshError } = useArchiveDetail(requestKey, load);
  const recordAction = useArchiveTrackRecordAction(
    state.status === 'success' ? state.data : undefined,
  );
  const onBack = () =>
    router.canGoBack()
      ? router.back()
      : albumKey
        ? router.replace({ pathname: '/archive/album/[id]', params: { id: albumKey } })
        : router.replace('/archive');
  if (state.status !== 'success') {
    return (
      <ArchiveDetailStatus
        message={state.status === 'error' ? state.message : undefined}
        onRetry={retry}
        onBack={onBack}
      />
    );
  }
  return (
    <ArchiveRefreshBoundary message={refreshError} onRetry={retry}>
      <ArchiveTrackDetailScreen key={id} detail={state.data} onBack={onBack} {...recordAction} />
    </ArchiveRefreshBoundary>
  );
}
