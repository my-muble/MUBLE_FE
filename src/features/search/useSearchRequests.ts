import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';

import {
  createEmptySearchData,
  searchAll,
  searchCategory,
  searchPreview,
  SearchRequestCancelledError,
  type SearchData,
  type SearchKind,
  type SearchPreview,
} from './api/searchApi';
import type { SearchTab } from './searchData';

type LoadStatus = 'idle' | 'loading' | 'ready' | 'error';

export type SearchMode = 'initial' | 'preview' | 'result';

type ResultState = {
  status: LoadStatus;
  data: SearchData;
  error: string | null;
  nextOffset: number;
  hasMore: boolean;
};

type PreviewState = {
  keyword: string;
  status: LoadStatus;
  data: SearchPreview;
  error: string | null;
};

function getMessage(error: unknown): string {
  return error instanceof Error ? error.message : '요청 중 문제가 발생했습니다.';
}

function createInitialResultState(): ResultState {
  return {
    status: 'idle',
    data: createEmptySearchData(),
    error: null,
    nextOffset: 0,
    hasMore: false,
  };
}

function createInitialPreviewState(): PreviewState {
  return {
    keyword: '',
    status: 'idle',
    data: { items: [], errors: [] },
    error: null,
  };
}

function dataFromCategory(
  kind: SearchKind,
  page: Awaited<ReturnType<typeof searchCategory>>,
): SearchData {
  const data = createEmptySearchData();

  if (kind === 'song') {
    data.songs = page.results;
    data.totals.songs = page.total;
  } else if (kind === 'album') {
    data.albums = page.results;
    data.totals.albums = page.total;
  } else {
    data.artists = page.results;
    data.totals.artists = page.total;
  }

  return data;
}

export function useSearchRequests(mode: SearchMode, query: string, routeQuery: string) {
  const [activeTab, setActiveTab] = useState<SearchTab>('all');
  const [resultState, setResultState] = useState<ResultState>(createInitialResultState);
  const [previewState, setPreviewState] = useState<PreviewState>(createInitialPreviewState);
  const [retryCount, setRetryCount] = useState(0);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const requestSequence = useRef(0);
  const refreshInProgress = useRef(false);
  const loadMoreInProgress = useRef(false);
  const loadMoreController = useRef<AbortController | null>(null);

  const committedQuery = routeQuery.trim();
  const visiblePreview = previewState.keyword === query.trim() ? previewState : null;

  useEffect(() => {
    if (mode !== 'preview') return;

    const keyword = query.trim();
    const controller = new AbortController();
    const debounce = setTimeout(() => {
      if (!keyword) {
        setPreviewState(createInitialPreviewState());
        return;
      }

      if ([...keyword].length > 100) {
        setPreviewState({
          keyword,
          status: 'error',
          data: { items: [], errors: [] },
          error: '검색어는 100자 이하로 입력해 주세요.',
        });
        return;
      }

      setPreviewState({
        keyword,
        status: 'loading',
        data: { items: [], errors: [] },
        error: null,
      });

      void searchPreview(keyword, controller.signal)
        .then((data) => {
          if (controller.signal.aborted) return;

          setPreviewState({ keyword, status: 'ready', data, error: null });
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted || error instanceof SearchRequestCancelledError) {
            return;
          }

          setPreviewState({
            keyword,
            status: 'error',
            data: { items: [], errors: [] },
            error: getMessage(error),
          });
        });
    }, 350);

    return () => {
      clearTimeout(debounce);
      controller.abort();
    };
  }, [mode, query, retryCount]);

  useEffect(() => {
    if (mode !== 'result') return;

    const keyword = committedQuery;
    const requestId = ++requestSequence.current;
    const controller = new AbortController();

    loadMoreController.current?.abort();
    loadMoreInProgress.current = false;

    const loadResults = async () => {
      if (activeTab === 'all') {
        const data = await searchAll(keyword, controller.signal);

        if (controller.signal.aborted || requestId !== requestSequence.current) return;

        setResultState({
          status: 'ready',
          data,
          error: null,
          nextOffset: 0,
          hasMore: false,
        });
        return;
      }

      const page = await searchCategory(keyword, activeTab, 0, controller.signal);

      if (controller.signal.aborted || requestId !== requestSequence.current) return;

      const nextOffset = page.offset + page.limit;
      setResultState({
        status: 'ready',
        data: dataFromCategory(activeTab, page),
        error: null,
        nextOffset,
        hasMore: page.results.length > 0 && nextOffset < page.total && nextOffset <= 10000,
      });
    };

    const start = setTimeout(() => {
      setIsLoadingMore(false);

      if (!keyword) {
        setResultState(createInitialResultState());
        return;
      }

      if (!refreshInProgress.current) {
        setResultState({
          status: 'loading',
          data: createEmptySearchData(),
          error: null,
          nextOffset: 0,
          hasMore: false,
        });
      }

      void loadResults()
        .catch((error: unknown) => {
          if (
            controller.signal.aborted ||
            requestId !== requestSequence.current ||
            error instanceof SearchRequestCancelledError
          ) {
            return;
          }

          setResultState({
            status: 'error',
            data: createEmptySearchData(),
            error: getMessage(error),
            nextOffset: 0,
            hasMore: false,
          });
        })
        .finally(() => {
          if (requestId === requestSequence.current && refreshInProgress.current) {
            refreshInProgress.current = false;
            setIsRefreshing(false);
          }
        });
    }, 0);

    return () => {
      clearTimeout(start);
      controller.abort();

      if (requestId === requestSequence.current) {
        requestSequence.current += 1;
      }

      loadMoreController.current?.abort();
    };
  }, [mode, committedQuery, activeTab, retryCount]);

  const handleLoadMore = useCallback(async () => {
    if (
      mode !== 'result' ||
      activeTab === 'all' ||
      !resultState.hasMore ||
      refreshInProgress.current ||
      loadMoreInProgress.current
    ) {
      return;
    }

    const requestId = requestSequence.current;
    const category = activeTab;
    const controller = new AbortController();

    loadMoreController.current = controller;
    loadMoreInProgress.current = true;
    setIsLoadingMore(true);

    try {
      const page = await searchCategory(
        committedQuery,
        category,
        resultState.nextOffset,
        controller.signal,
      );

      if (controller.signal.aborted || requestId !== requestSequence.current) return;

      setResultState((previous) => {
        if (previous.status !== 'ready') return previous;

        const data: SearchData = {
          ...previous.data,
          songs:
            category === 'song' ? [...previous.data.songs, ...page.results] : previous.data.songs,
          albums:
            category === 'album'
              ? [...previous.data.albums, ...page.results]
              : previous.data.albums,
          artists:
            category === 'artist'
              ? [...previous.data.artists, ...page.results]
              : previous.data.artists,
        };
        const nextOffset = page.offset + page.limit;

        return {
          ...previous,
          data,
          nextOffset,
          hasMore: page.results.length > 0 && nextOffset < page.total && nextOffset <= 10000,
        };
      });
    } catch (error) {
      if (
        !controller.signal.aborted &&
        !(error instanceof SearchRequestCancelledError) &&
        requestId === requestSequence.current
      ) {
        Alert.alert('추가 검색 실패', getMessage(error));
      }
    } finally {
      if (requestId === requestSequence.current) {
        loadMoreInProgress.current = false;
        setIsLoadingMore(false);
      }
    }
  }, [activeTab, committedQuery, mode, resultState.hasMore, resultState.nextOffset]);

  const retry = useCallback(() => setRetryCount((previous) => previous + 1), []);

  const refreshResults = useCallback(() => {
    if (!committedQuery || resultState.status === 'loading' || refreshInProgress.current) return;

    refreshInProgress.current = true;
    setIsRefreshing(true);
    retry();
  }, [committedQuery, resultState.status, retry]);

  const changeResultTab = useCallback(
    (tab: SearchTab) => {
      if (tab === activeTab) return;

      refreshInProgress.current = false;
      setIsRefreshing(false);
      setActiveTab(tab);
    },
    [activeTab],
  );

  return {
    activeTab,
    changeResultTab,
    handleLoadMore,
    isLoadingMore,
    isRefreshing,
    refreshResults,
    resultState,
    visiblePreview,
  };
}
