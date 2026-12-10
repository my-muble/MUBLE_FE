import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';

import { getArchiveAlbumRecords } from '@/features/archive/api/archiveDetailsApi';
import ArchiveAlbumDetailScreen from '@/features/archive/ArchiveAlbumDetailScreen';
import ArchiveDetailStatus from '@/features/archive/ArchiveDetailStatus';
import ArchiveRefreshBoundary from '@/features/archive/ArchiveRefreshBoundary';
import useArchiveDetail from '@/features/archive/useArchiveDetail';

export default function ArchiveAlbumRecordsRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const albumKey = typeof id === 'string' && id.trim() ? id : undefined;
  const load = useCallback(
    (signal: AbortSignal) => getArchiveAlbumRecords(albumKey!, signal),
    [albumKey],
  );
  const { state, retry, refreshError } = useArchiveDetail(albumKey, load);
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
      <ArchiveAlbumDetailScreen key={id} detail={state.data} allRecords onBack={onBack} />
    </ArchiveRefreshBoundary>
  );
}
