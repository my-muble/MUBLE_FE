import { useCallback, useState } from 'react';

import { getArchiveAlbums, type ArchiveAlbumSort } from './api/archiveAlbumsApi';
import useArchiveFocusedRequest from './useArchiveFocusedRequest';

export default function useArchiveAlbums(enabled: boolean) {
  const [sort, setSort] = useState<ArchiveAlbumSort>('LATEST');
  const load = useCallback((signal: AbortSignal) => getArchiveAlbums(sort, signal), [sort]);
  const request = useArchiveFocusedRequest(enabled ? `albums:${sort}` : undefined, load);

  return { ...request, sort, selectSort: setSort, reload: request.retry };
}
