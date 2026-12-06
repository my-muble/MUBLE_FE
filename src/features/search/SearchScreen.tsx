import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { useCallback, useEffect, useRef, useState } from 'react';

import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { resolveMusicId } from '@/features/music/api/musicApi';
import { colors, layout, typography } from '@/styles';

import {
  createEmptySearchData,
  searchAll,
  searchCategory,
  searchPreview,
  SearchRequestCancelledError,
  type SearchData,
  type SearchItem,
  type SearchKind,
  type SearchPreview,
} from './api/searchApi';

import { useRecentSearches } from './RecentSearchContext';
import SearchResults, { SearchTabs } from './SearchResults';
import type { SearchTab } from './searchData';

type SearchMode = 'initial' | 'preview' | 'result';

type Props = {
  mode: SearchMode;
};

type LoadStatus = 'idle' | 'loading' | 'ready' | 'error';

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

function EmptyState({ message }: { message: string }) {
  return (
    <View style={styles.emptyState}>
      <View style={styles.emptyIcon}>
        <Ionicons name="create-outline" size={32} color={colors.gray[300]} />
      </View>

      <Text style={styles.emptyText}>{message}</Text>
    </View>
  );
}

export default function SearchScreen({ mode }: Props) {
  const params = useLocalSearchParams<{ q?: string }>();
  const routeQuery = typeof params.q === 'string' ? params.q : '';

  return <SearchScreenContent key={routeQuery} mode={mode} routeQuery={routeQuery} />;
}

function SearchScreenContent({ mode, routeQuery }: Props & { routeQuery: string }) {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState(routeQuery);
  const [activeTab, setActiveTab] = useState<SearchTab>('all');

  const {
    recentSearches,
    isHistoryLoading,
    historyError,
    refreshRecentSearches,
    addRecentSearch,
    removeRecentSearch,
  } = useRecentSearches();

  const [resultState, setResultState] = useState<ResultState>(createInitialResultState);
  const [previewState, setPreviewState] = useState<PreviewState>(createInitialPreviewState);
  const [retryCount, setRetryCount] = useState(0);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const requestSequence = useRef(0);
  const refreshInProgress = useRef(false);
  const navigationInProgress = useRef(false);
  const loadMoreInProgress = useRef(false);
  const loadMoreController = useRef<AbortController | null>(null);

  const committedQuery = routeQuery.trim();
  const visiblePreview = previewState.keyword === query.trim() ? previewState : null;

  useFocusEffect(
    useCallback(() => {
      navigationInProgress.current = false;
    }, []),
  );

  // 검색 전 화면에 들어오면 최근 검색어 서버 조회
  useEffect(() => {
    if (mode === 'initial') {
      void refreshRecentSearches();
    }
  }, [mode, refreshRecentSearches]);

  // 검색어 입력 중 미리보기 조회 (최근 검색어 저장 안 함)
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

          setPreviewState({
            keyword,
            status: 'ready',
            data,
            error: null,
          });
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

  // 검색 결과 및 유형별 탭 조회
  useEffect(() => {
    if (mode !== 'result') return;

    const keyword = committedQuery;

    const requestId = ++requestSequence.current;
    const controller = new AbortController();

    loadMoreController.current?.abort();
    loadMoreInProgress.current = false;
    const loadResults = async () => {
      if (activeTab === 'all') {
        // 전체 탭에서는 이 API 하나만 호출
        const data = await searchAll(keyword, controller.signal);

        if (controller.signal.aborted || requestId !== requestSequence.current) {
          return;
        }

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

      if (controller.signal.aborted || requestId !== requestSequence.current) {
        return;
      }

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

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  const openPreview = (value = '') => {
    router.push({
      pathname: '/search/preview',
      params: {
        q: value,
      },
    });
  };

  const submitSearch = (value: string) => {
    const keyword = value.trim();

    if (!keyword || navigationInProgress.current) return;

    if ([...keyword].length > 100) {
      Alert.alert('검색어 확인', '검색어는 100자 이하로 입력해 주세요.');
      return;
    }

    navigationInProgress.current = true;

    // 저장 요청과 별개로 검색 화면으로 즉시 이동
    router.push({
      pathname: '/search/results',
      params: {
        q: keyword,
      },
    });

    void addRecentSearch(keyword).catch((error: unknown) => {
      Alert.alert('최근 검색어 저장 실패', getMessage(error));
    });
  };

  const handleRemoveHistory = async (historyId: number) => {
    try {
      await removeRecentSearch(historyId);
    } catch (error) {
      Alert.alert('삭제 실패', getMessage(error));
    }
  };

  // 검색 결과는 MusicBrainz ID라 내부 ID로 바꾼 뒤 상세로 이동 (아티스트는 상세 없음)
  const handleItemPress = async (item: SearchItem) => {
    if (item.kind === 'artist' || navigationInProgress.current) return;

    navigationInProgress.current = true;

    try {
      const id = await resolveMusicId(item.reference);
      router.push({
        pathname: item.kind === 'song' ? '/music/track/[id]' : '/music/album/[id]',
        params: { id },
      });
    } catch (error) {
      navigationInProgress.current = false;
      Alert.alert('음악 정보를 불러오지 못했어요', getMessage(error));
    }
  };

  const handleLoadMore = async () => {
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

      if (controller.signal.aborted || requestId !== requestSequence.current) {
        return;
      }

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
  };

  const hasResults =
    resultState.data.songs.length > 0 ||
    resultState.data.albums.length > 0 ||
    resultState.data.artists.length > 0;

  const hasPartialErrors = Object.keys(resultState.data.errors).length > 0;

  const isAllEmpty =
    activeTab === 'all' && resultState.status === 'ready' && !hasResults && !hasPartialErrors;

  const retry = () => setRetryCount((previous) => previous + 1);

  const refreshResults = () => {
    if (!committedQuery || resultState.status === 'loading' || refreshInProgress.current) return;

    refreshInProgress.current = true;
    setIsRefreshing(true);
    retry();
  };

  const changeResultTab = (tab: SearchTab) => {
    if (tab === activeTab) return;

    refreshInProgress.current = false;
    setIsRefreshing(false);
    setActiveTab(tab);
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top,
          },
        ]}
      >
        <View style={styles.headerRow}>
          <Pressable style={styles.backButton} onPress={goBack} accessibilityLabel="뒤로가기">
            <Ionicons name="chevron-back" size={24} color={colors.gray[500]} />
          </Pressable>

          {mode === 'preview' ? (
            <View style={[styles.searchBar, styles.focusedSearchBar]}>
              <Ionicons name="search-outline" size={20} color={colors.gray[500]} />

              <TextInput
                style={styles.searchInput}
                value={query}
                onChangeText={setQuery}
                placeholder="어떤 음악을 기록하고 싶나요?"
                placeholderTextColor={colors.gray[300]}
                returnKeyType="search"
                autoCorrect={false}
                autoFocus
                onSubmitEditing={() => submitSearch(query)}
              />

              {query.length > 0 && (
                <Pressable onPress={() => setQuery('')} accessibilityLabel="검색어 지우기">
                  <Ionicons name="close-circle-outline" size={20} color={colors.gray[500]} />
                </Pressable>
              )}
            </View>
          ) : (
            <Pressable
              style={styles.searchBar}
              onPress={() => openPreview(mode === 'result' ? query : '')}
              accessibilityLabel="검색어 입력"
            >
              <Ionicons name="search-outline" size={20} color={colors.gray[500]} />

              <Text
                style={[styles.searchLabel, !query && styles.searchPlaceholder]}
                numberOfLines={1}
              >
                {query || '어떤 음악을 기록하고 싶나요?'}
              </Text>

              {mode === 'result' && query.length > 0 && (
                <Pressable
                  onPress={(event) => {
                    event.stopPropagation();
                    openPreview('');
                  }}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="검색어 지우기"
                >
                  <Ionicons name="close-circle-outline" size={20} color={colors.gray[500]} />
                </Pressable>
              )}
            </Pressable>
          )}
        </View>
      </View>

      {mode === 'initial' && (
        <View style={styles.body}>
          <View style={styles.recentSection}>
            <Text style={styles.recentHeading}>최근 검색</Text>

            {isHistoryLoading ? (
              <Text style={styles.statusText}>최근 검색어를 불러오는 중...</Text>
            ) : historyError ? (
              <Text style={styles.statusText}>{historyError}</Text>
            ) : (
              recentSearches.map((item) => (
                <View key={item.id} style={styles.recentRow}>
                  <Pressable
                    style={styles.recentTextArea}
                    onPress={() => submitSearch(item.keyword)}
                  >
                    <Text style={styles.recentText} numberOfLines={1}>
                      {item.keyword}
                    </Text>
                  </Pressable>

                  <Pressable
                    style={styles.removeButton}
                    onPress={() => void handleRemoveHistory(item.id)}
                    accessibilityLabel={`${item.keyword} 삭제`}
                  >
                    <Ionicons name="close" size={18} color={colors.gray[500]} />
                  </Pressable>
                </View>
              ))
            )}
          </View>
        </View>
      )}

      {mode === 'preview' && (
        <ScrollView
          style={styles.body}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.previewContent}
        >
          {visiblePreview?.status === 'loading' && (
            <View style={styles.previewFeedback}>
              <ActivityIndicator color={colors.gray[500]} />
            </View>
          )}

          {visiblePreview?.status === 'error' && (
            <View style={styles.previewFeedback}>
              <Text style={styles.statusText}>{visiblePreview.error}</Text>
            </View>
          )}

          {visiblePreview?.status === 'ready' && (
            <>
              {visiblePreview.data.items.length === 0 ? (
                <Text style={styles.statusText}>검색 결과가 없습니다.</Text>
              ) : (
                <View style={styles.previewResults}>
                  {visiblePreview.data.items.map((item) => (
                    <Pressable
                      key={item.id}
                      style={styles.previewRow}
                      disabled={item.kind === 'artist'}
                      accessibilityRole={item.kind === 'artist' ? undefined : 'button'}
                      onPress={() => void handleItemPress(item)}
                    >
                      <View style={styles.previewArtwork}>
                        {item.artwork ? (
                          <Image
                            source={item.artwork}
                            style={styles.previewImage}
                            resizeMode="cover"
                          />
                        ) : (
                          <Ionicons
                            name={
                              item.kind === 'artist' ? 'person-outline' : 'musical-notes-outline'
                            }
                            size={18}
                            color={colors.gray[300]}
                          />
                        )}
                      </View>

                      <View style={styles.previewInfo}>
                        <Text style={styles.previewTitle} numberOfLines={1}>
                          {item.title}
                        </Text>

                        <Text style={styles.previewSubtitle} numberOfLines={1}>
                          {item.subtitle}
                        </Text>
                      </View>

                      {item.kind !== 'artist' ? (
                        <Ionicons name="chevron-forward" size={20} color={colors.gray[500]} />
                      ) : null}
                    </Pressable>
                  ))}
                </View>
              )}

              {visiblePreview.data.errors.length > 0 && (
                <Text style={styles.statusText}>일부 검색 미리보기를 불러오지 못했습니다.</Text>
              )}
            </>
          )}
        </ScrollView>
      )}

      {mode === 'result' && <SearchTabs activeTab={activeTab} onTabChange={changeResultTab} />}

      {mode === 'result' && (
        <ScrollView
          style={styles.body}
          contentContainerStyle={styles.resultScrollContent}
          showsVerticalScrollIndicator={false}
          alwaysBounceVertical
          refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refreshResults} />}
        >
          {resultState.status === 'loading' ? (
            <View style={styles.body}>
              <View style={styles.loadingState}>
                <ActivityIndicator color={colors.gray[500]} />
                <Text style={styles.statusText}>검색 중...</Text>
              </View>
            </View>
          ) : resultState.status === 'error' ? (
            <View style={styles.body}>
              <EmptyState message={resultState.error ?? '검색에 실패했습니다.'} />
            </View>
          ) : isAllEmpty ? (
            <View style={styles.body}>
              <EmptyState message={`“${committedQuery}”\n검색 결과가 없습니다.`} />
            </View>
          ) : resultState.status === 'ready' ? (
            <SearchResults
              data={resultState.data}
              activeTab={activeTab}
              onTabChange={changeResultTab}
              onItemPress={(item) => void handleItemPress(item)}
              onLoadMore={() => void handleLoadMore()}
              hasMore={resultState.hasMore}
              isLoadingMore={isLoadingMore}
            />
          ) : null}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.gray.white,
  },

  header: {
    backgroundColor: colors.gray.white,
    zIndex: 2,
    elevation: 2,
    shadowColor: colors.gray[900],
    shadowOpacity: 0.03,
    shadowRadius: 12,
    shadowOffset: {
      width: 0,
      height: 4,
    },
  },

  headerRow: {
    height: 68,
    paddingLeft: 10,
    paddingRight: 20,
    paddingTop: 20,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },

  backButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },

  searchBar: {
    flex: 1,
    height: 40,
    borderRadius: 4,
    backgroundColor: colors.gray[50],
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    gap: 8,
  },

  focusedSearchBar: {
    borderWidth: 1,
    borderColor: colors.gray[900],
    backgroundColor: colors.gray.white,
  },

  searchInput: {
    ...typography.body2,
    color: colors.gray[900],
    flex: 1,
    minWidth: 0,
    padding: 0,
  },

  searchLabel: {
    ...typography.body2,
    color: colors.gray[900],
    flex: 1,
  },

  searchPlaceholder: {
    color: colors.gray[300],
  },

  body: {
    flex: 1,
  },

  resultScrollContent: {
    flexGrow: 1,
  },

  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: layout.screenPaddingHorizontal,
    paddingBottom: 48,
  },

  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: 4,
    backgroundColor: colors.gray[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },

  emptyText: {
    ...typography.body2,
    fontWeight: '600',
    color: colors.gray[500],
    textAlign: 'center',
  },

  recentSection: {
    paddingTop: 4,
    backgroundColor: colors.gray.white,
  },

  recentHeading: {
    ...typography.body1,
    color: colors.gray[900],
    height: 45,
    paddingLeft: 22,
    paddingTop: 12,
  },

  recentRow: {
    height: 32,
    paddingLeft: 22,
    paddingRight: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },

  recentTextArea: {
    flex: 1,
    justifyContent: 'center',
  },

  recentText: {
    ...typography.body2,
    color: colors.gray[900],
  },

  removeButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },

  previewContent: {
    paddingBottom: 48,
  },

  suggestionRow: {
    height: 46,
    paddingLeft: 20,
    paddingRight: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  suggestionText: {
    ...typography.body2,
    color: colors.gray[500],
  },

  suggestionMatch: {
    fontWeight: '600',
    color: colors.gray[900],
  },

  previewResults: {
    marginTop: 20,
  },

  previewRow: {
    height: 54,
    paddingLeft: 20,
    paddingRight: 16,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  previewArtwork: {
    width: 42,
    height: 42,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: colors.gray[50],
    alignItems: 'center',
    justifyContent: 'center',
  },

  previewImage: {
    width: '100%',
    height: '100%',
  },

  previewInfo: {
    flex: 1,
  },

  previewTitle: {
    ...typography.caption2,
    color: colors.gray[900],
  },

  previewSubtitle: {
    ...typography.caption1,
    color: colors.gray[500],
  },

  statusText: {
    ...typography.body2,
    color: colors.gray[500],
    paddingHorizontal: 20,
    paddingVertical: 12,
  },

  previewFeedback: {
    paddingTop: 24,
    alignItems: 'center',
  },

  loadingState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
