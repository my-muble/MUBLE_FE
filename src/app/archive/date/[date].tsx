import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';

import { getArchiveDateDetail, isArchiveDate } from '@/features/archive/api/archiveTimelineApi';
import ArchiveDateDetailScreen from '@/features/archive/ArchiveDateDetailScreen';
import ArchiveDetailStatus from '@/features/archive/ArchiveDetailStatus';
import ArchiveRefreshBoundary from '@/features/archive/ArchiveRefreshBoundary';
import useArchiveFocusedRequest from '@/features/archive/useArchiveFocusedRequest';

export default function ArchiveDateDetailRoute() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const validDate = isArchiveDate(date) ? date : undefined;
  const load = useCallback(
    (signal: AbortSignal) => getArchiveDateDetail(validDate!, signal),
    [validDate],
  );
  const { state, retry, refreshError } = useArchiveFocusedRequest(validDate, load);
  const onBack = () => (router.canGoBack() ? router.back() : router.replace('/archive'));

  if (!validDate || (state.status === 'success' && state.data.recordCount === 0)) {
    return <Redirect href="/archive" />;
  }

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
      <ArchiveDateDetailScreen
        key={date}
        detail={state.data}
        onAlbumPress={(id) => router.push({ pathname: '/archive/album/[id]', params: { id } })}
        onBack={onBack}
      />
    </ArchiveRefreshBoundary>
  );
}
