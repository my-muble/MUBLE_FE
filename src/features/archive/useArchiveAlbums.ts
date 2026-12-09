import { useEffect, useState } from 'react';

import {
  getArchiveAlbums,
  type ArchiveAlbumsData,
  type ArchiveAlbumSort,
} from './api/archiveAlbumsApi';

type ArchiveAlbumsState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; data: ArchiveAlbumsData };

export default function useArchiveAlbums(enabled: boolean) {
  const [sort, setSort] = useState<ArchiveAlbumSort>('LATEST');
  const [state, setState] = useState<ArchiveAlbumsState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();

    void getArchiveAlbums(sort, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setState({ status: 'success', data });
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setState({
            status: 'error',
            message: cause instanceof Error ? cause.message : '앨범 정보를 불러오지 못했어요.',
          });
        }
      });

    return () => controller.abort();
  }, [enabled, sort, attempt]);

  const selectSort = (next: ArchiveAlbumSort) => {
    if (sort === next) return;
    setState({ status: 'loading' });
    setSort(next);
  };

  const reload = () => {
    setState({ status: 'loading' });
    setAttempt((previous) => previous + 1);
  };

  return { state, sort, selectSort, reload };
}
