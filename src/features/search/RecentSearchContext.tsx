import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';

import {
  deleteRecentSearch,
  getRecentSearches,
  saveRecentSearch,
  type SearchHistory,
} from './api/searchApi';

type RecentSearchContextType = {
  recentSearches: SearchHistory[];
  isHistoryLoading: boolean;
  historyError: string | null;
  refreshRecentSearches: () => Promise<void>;
  addRecentSearch: (keyword: string) => Promise<void>;
  removeRecentSearch: (historyId: number) => Promise<void>;
};

const RecentSearchContext = createContext<RecentSearchContextType | null>(null);

export function RecentSearchProvider({ children }: PropsWithChildren) {
  const [recentSearches, setRecentSearches] = useState<SearchHistory[]>([]);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const revisionRef = useRef(0);
  const latestRequestId = useRef(0);
  const hasLoadedHistory = useRef(false);

  const refreshRecentSearches = useCallback(async () => {
    const requestId = ++latestRequestId.current;
    const revision = revisionRef.current;

    setIsHistoryLoading(true);
    setHistoryError(null);

    try {
      const histories = await getRecentSearches();

      if (requestId === latestRequestId.current && revision === revisionRef.current) {
        hasLoadedHistory.current = true;
        setRecentSearches(histories);
      }
    } catch (error) {
      if (requestId === latestRequestId.current && revision === revisionRef.current) {
        setHistoryError(
          error instanceof Error ? error.message : '최근 검색어를 불러오지 못했습니다.',
        );
      }
    } finally {
      if (requestId === latestRequestId.current) {
        setIsHistoryLoading(false);
      }
    }
  }, []);

  const addRecentSearch = useCallback(
    async (keyword: string) => {
      const value = keyword.trim();

      if (!value) return;

      const saved = await saveRecentSearch(value);

      revisionRef.current += 1;

      setRecentSearches((previous) =>
        [
          saved,
          ...previous.filter((item) => item.id !== saved.id && item.keyword !== saved.keyword),
        ].slice(0, 10),
      );
      setHistoryError(null);

      if (!hasLoadedHistory.current) {
        void refreshRecentSearches();
      }
    },
    [refreshRecentSearches],
  );

  const removeRecentSearch = useCallback(
    async (historyId: number) => {
      await deleteRecentSearch(historyId);

      revisionRef.current += 1;

      setRecentSearches((previous) => previous.filter((item) => item.id !== historyId));

      setHistoryError(null);

      if (!hasLoadedHistory.current) {
        void refreshRecentSearches();
      }
    },
    [refreshRecentSearches],
  );

  return (
    <RecentSearchContext.Provider
      value={{
        recentSearches,
        isHistoryLoading,
        historyError,
        refreshRecentSearches,
        addRecentSearch,
        removeRecentSearch,
      }}
    >
      {children}
    </RecentSearchContext.Provider>
  );
}

export function useRecentSearches() {
  const context = useContext(RecentSearchContext);

  if (!context) {
    throw new Error('useRecentSearches must be used within RecentSearchProvider');
  }

  return context;
}
