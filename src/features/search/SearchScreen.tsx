import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { useCallback, useEffect, useRef, useState } from 'react';

import {
  Alert,
  Image,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bone } from '@/components/common/Skeleton';
import { resolveMusicId } from '@/features/music/api/musicApi';
import { colors, layout, typography } from '@/styles';

import type { SearchItem } from './api/searchApi';
import type { SearchTab } from './searchData';
import { useRecentSearches } from './RecentSearchContext';
import SearchResults, { SearchTabs } from './SearchResults';
import { useSearchRequests, type SearchMode } from './useSearchRequests';

function getMessage(error: unknown): string {
  return error instanceof Error ? error.message : '요청 중 문제가 발생했습니다.';
}

type Props = {
  mode: SearchMode;
};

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
  const committedQuery = routeQuery.trim();

  const {
    recentSearches,
    isHistoryLoading,
    historyError,
    refreshRecentSearches,
    addRecentSearch,
    removeRecentSearch,
  } = useRecentSearches();

  const {
    activeTab,
    changeResultTab,
    handleLoadMore,
    isLoadingMore,
    isRefreshing,
    refreshResults,
    resultState,
    visiblePreview,
  } = useSearchRequests(mode, query, routeQuery);

  const navigationInProgress = useRef(false);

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

  const hasResults =
    resultState.data.songs.length > 0 ||
    resultState.data.albums.length > 0 ||
    resultState.data.artists.length > 0;

  const hasPartialErrors = Object.keys(resultState.data.errors).length > 0;

  const isAllEmpty =
    activeTab === 'all' && resultState.status === 'ready' && !hasResults && !hasPartialErrors;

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
                style={[styles.searchInput, Platform.OS === 'android' && styles.androidSearchInput]}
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
              <View
                style={styles.recentSkeletonList}
                accessible
                accessibilityRole="progressbar"
                accessibilityLabel="최근 검색어를 불러오는 중입니다"
                accessibilityState={{ busy: true }}
              >
                {[200, 65, 39].map((width, index) => (
                  <View key={index} style={styles.recentRow}>
                    <Bone width={width} height={16} />
                    <Bone width={18} height={18} radius={9} />
                  </View>
                ))}
              </View>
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
            <View
              accessible
              accessibilityRole="progressbar"
              accessibilityLabel="검색 미리보기를 불러오는 중입니다"
              accessibilityState={{ busy: true }}
            >
              <View style={styles.previewSuggestionList}>
                {[0, 1, 2, 3].map((item) => (
                  <View key={item} style={styles.previewSuggestionRow}>
                    <Ionicons name="search-outline" size={20} color={colors.gray[500]} />
                    <Bone width={80} height={16} />
                  </View>
                ))}
              </View>
              <View style={styles.previewResultSkeletonList}>
                {Array.from({ length: 9 }, (_, item) => (
                  <View key={item} style={styles.previewRow}>
                    <Bone
                      width={item >= 6 ? 32 : 42}
                      height={item >= 6 ? 32 : 42}
                      radius={item >= 6 ? 16 : 4}
                    />
                    <View style={styles.previewSkeletonInfo}>
                      <Bone width="65%" height={14} />
                      <Bone width="45%" height={14} />
                    </View>
                    <Bone width={10} height={16} />
                  </View>
                ))}
              </View>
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
            <SearchResultSkeleton activeTab={activeTab} />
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

function SearchResultSkeleton({ activeTab }: { activeTab: SearchTab }) {
  const { width } = useWindowDimensions();
  const albumGap = 17.5;
  const albumWidth = (width - layout.screenPaddingHorizontal * 2 - albumGap * 2) / 3;
  const sections =
    activeTab === 'all'
      ? [
          { id: 'artist', rows: 1 },
          { id: 'song', rows: 5 },
          { id: 'album', rows: 6 },
        ]
      : [
          {
            id: activeTab,
            rows: activeTab === 'artist' ? 7 : activeTab === 'album' ? 6 : 5,
          },
        ];

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="검색 결과를 불러오는 중입니다"
      accessibilityState={{ busy: true }}
    >
      {sections.map((section) => (
        <View
          key={section.id}
          style={activeTab === 'all' ? styles.allTabSkeletonSection : styles.skeletonSection}
        >
          <View
            style={[
              styles.resultSkeletonHeading,
              activeTab === 'all' && styles.allTabSkeletonHeading,
            ]}
          >
            <Bone width={section.id === 'artist' ? 72 : 40} height={24} />
          </View>
          {section.id === 'artist' && activeTab === 'all' ? (
            <ScrollView
              horizontal
              nestedScrollEnabled
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.artistSkeletonList}
            >
              {Array.from({ length: 4 }, (_, item) => (
                <View key={item} style={styles.artistSkeletonCard}>
                  <Bone width={64} height={64} radius={32} />
                  <Bone width={52} height={18} />
                </View>
              ))}
            </ScrollView>
          ) : section.id === 'album' && activeTab === 'all' ? (
            <View style={styles.albumSkeletonGrid}>
              {[0, 1, 2, 3, 4, 5].map((item) => (
                <View key={item} style={[styles.albumSkeletonCard, { width: albumWidth }]}>
                  <Bone width="100%" height={albumWidth} radius={6} />
                  <Bone width="85%" height={16} />
                  <Bone width="55%" height={14} />
                </View>
              ))}
            </View>
          ) : (
            Array.from({ length: section.rows }, (_, item) => (
              <View
                key={item}
                style={[
                  styles.resultSkeletonRow,
                  (section.id === 'album' || section.id === 'artist') &&
                    styles.largeResultSkeletonRow,
                ]}
              >
                <Bone
                  width={section.id === 'artist' || section.id === 'album' ? 64 : 42}
                  height={section.id === 'artist' || section.id === 'album' ? 64 : 42}
                  radius={section.id === 'artist' ? 32 : 4}
                />
                <View style={styles.resultSkeletonInfo}>
                  <Bone width="62%" height={14} />
                  <Bone width="45%" height={14} />
                </View>
                <Bone width={10} height={16} />
              </View>
            ))
          )}
        </View>
      ))}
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
    height: 72,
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

  androidSearchInput: {
    includeFontPadding: false,
    textAlignVertical: 'center',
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

  recentSkeletonList: {
    gap: 0,
  },

  previewSuggestionList: {
    height: 180,
  },

  previewSuggestionRow: {
    height: 45,
    paddingLeft: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  previewResultSkeletonList: {
    marginTop: 20,
  },

  previewSkeletonInfo: {
    flex: 1,
    gap: 6,
  },

  resultSkeletonHeading: {
    minHeight: 44,
    paddingHorizontal: 22,
    justifyContent: 'center',
  },

  allTabSkeletonSection: {
    paddingTop: 20,
  },

  skeletonSection: {
    paddingTop: 22,
    paddingBottom: 16,
  },

  allTabSkeletonHeading: {
    minHeight: 48,
  },

  resultSkeletonRow: {
    height: 54,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  largeResultSkeletonRow: {
    height: 76,
    gap: 12,
  },

  resultSkeletonInfo: {
    flex: 1,
    gap: 6,
  },

  artistSkeletonList: {
    paddingHorizontal: 20,
    gap: 12,
  },

  artistSkeletonCard: {
    width: 72,
    alignItems: 'center',
    gap: 6,
  },

  albumSkeletonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 17.5,
    rowGap: 24,
    paddingHorizontal: 20,
  },

  albumSkeletonCard: {
    gap: 8,
  },
});
