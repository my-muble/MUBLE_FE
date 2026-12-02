import { Ionicons } from '@expo/vector-icons';

import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import { colors, layout, radius, typography } from '@/styles';

import type { SearchData, SearchItem } from './api/searchApi';
import type { SearchTab } from './searchData';

const ALL_TAB_ARTIST_LIMIT = 4;
const ALL_TAB_SONG_LIMIT = 5;
const ALL_TAB_ALBUM_LIMIT = 5;

const TABS: { id: SearchTab; label: string }[] = [
  { id: 'all', label: '전체' },
  { id: 'song', label: '곡' },
  { id: 'album', label: '앨범' },
  { id: 'artist', label: '아티스트' },
];

type Props = {
  data: SearchData;
  activeTab: SearchTab;
  onTabChange: (tab: SearchTab) => void;
  onItemPress?: (item: SearchItem) => void;
  onRetry?: () => void;
  onLoadMore?: () => void;
  hasMore?: boolean;
  isLoadingMore?: boolean;
};

function Artwork({
  item,
  size,
  circle = false,
}: {
  item: SearchItem;
  size: number;
  circle?: boolean;
}) {
  return (
    <View
      style={[
        styles.artwork,
        {
          width: size,
          height: size,
          borderRadius: circle ? size / 2 : radius.s / 2,
        },
      ]}
    >
      {item.artwork ? (
        <Image source={item.artwork} resizeMode="cover" style={styles.image} />
      ) : (
        <Ionicons
          name={circle ? 'person-outline' : 'musical-notes-outline'}
          size={size >= 100 ? 28 : 18}
          color={colors.gray[300]}
        />
      )}
    </View>
  );
}

function SectionHeading({
  title,
  showAll = false,
  onViewAll,
}: {
  title: string;
  showAll?: boolean;
  onViewAll?: () => void;
}) {
  return (
    <View style={styles.sectionHeading}>
      <Text style={styles.sectionTitle}>{title}</Text>

      {showAll && (
        <Pressable style={styles.viewAll} onPress={onViewAll}>
          <Text style={styles.viewAllText}>전체보기</Text>

          <Ionicons name="chevron-forward" size={16} color={colors.gray[500]} />
        </Pressable>
      )}
    </View>
  );
}

function ResultRow({
  item,
  artist = false,
  album = false,
  onPress,
}: {
  item: SearchItem;
  artist?: boolean;
  album?: boolean;
  onPress?: () => void;
}) {
  const size = artist || album ? 64 : 42;

  return (
    <Pressable
      style={[styles.resultRow, (artist || album) && styles.largeResultRow]}
      onPress={onPress}
    >
      <Artwork item={item} size={size} circle={artist} />

      <View style={styles.resultInfo}>
        <Text style={[styles.resultTitle, (artist || album) && typography.body1]} numberOfLines={1}>
          {item.title}
        </Text>

        <Text style={styles.resultSubtitle} numberOfLines={1}>
          {item.subtitle}
        </Text>

        {item.kind !== 'song' && item.detail ? (
          <Text style={styles.resultSubtitle}>{item.detail}</Text>
        ) : null}

        {album && typeof item.myRating === 'number' ? (
          <Text style={styles.myRating}>내 최근 별점 {item.myRating.toFixed(1)}</Text>
        ) : null}
      </View>

      <Ionicons name="chevron-forward" size={20} color={colors.gray[500]} />
    </Pressable>
  );
}

function ArtistCarousel({ items }: { items: SearchItem[] }) {
  return (
    <ScrollView
      horizontal
      nestedScrollEnabled
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.artistCarousel}
    >
      {items.map((item) => (
        <View key={item.id} style={styles.artistCard}>
          <Artwork item={item} size={64} circle />

          <Text style={styles.artistName} numberOfLines={1}>
            {item.title}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

function AlbumGrid({
  items,
  onPressItem,
}: {
  items: SearchItem[];
  onPressItem?: (item: SearchItem) => void;
}) {
  const { width } = useWindowDimensions();

  const itemWidth = (width - 40 - 32) / 3;

  return (
    <View style={styles.albumGrid}>
      {items.map((item) => (
        <Pressable key={item.id} style={{ width: itemWidth }} onPress={() => onPressItem?.(item)}>
          <Artwork item={item} size={itemWidth} />

          <Text style={styles.albumTitle} numberOfLines={1}>
            {item.title}
          </Text>

          <Text style={styles.albumSubtitle} numberOfLines={1}>
            {item.subtitle}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

function EmptySection() {
  return <Text style={styles.emptySection}>검색 결과가 없습니다.</Text>;
}

function FailedSection({ onRetry }: { onRetry?: () => void }) {
  return (
    <View style={styles.failedSection}>
      <Text style={styles.emptySection}>검색 결과를 불러오지 못했습니다.</Text>

      {onRetry ? (
        <Pressable onPress={onRetry} accessibilityRole="button">
          <Text style={styles.retryText}>다시 시도</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function SearchTabs({ activeTab, onTabChange }: Pick<Props, 'activeTab' | 'onTabChange'>) {
  return (
    <View style={styles.tabBar}>
      {TABS.map((tab) => {
        const active = activeTab === tab.id;

        return (
          <Pressable
            key={tab.id}
            style={[styles.tab, active && styles.activeTab]}
            onPress={() => onTabChange(tab.id)}
          >
            <Text style={[styles.tabText, active && styles.activeTabText]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function SearchResults({
  data,
  activeTab,
  onTabChange,
  onItemPress,
  onRetry,
  onLoadMore,
  hasMore,
  isLoadingMore,
}: Props) {
  const isAll = activeTab === 'all';

  const showArtists = isAll || activeTab === 'artist';

  const showSongs = isAll || activeTab === 'song';

  const showAlbums = isAll || activeTab === 'album';

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {isAll && (
          <View style={styles.section}>
            <SectionHeading
              title="아티스트"
              showAll={(data.totals?.artists ?? data.artists.length) > ALL_TAB_ARTIST_LIMIT}
              onViewAll={() => onTabChange('artist')}
            />

            {data.errors?.artist ? (
              <FailedSection onRetry={onRetry} />
            ) : data.artists.length === 0 ? (
              <EmptySection />
            ) : (
              <ArtistCarousel items={data.artists.slice(0, ALL_TAB_ARTIST_LIMIT)} />
            )}
          </View>
        )}
        {showSongs && (
          <View style={styles.section}>
            <SectionHeading
              title="곡"
              showAll={isAll && (data.totals?.songs ?? data.songs.length) > ALL_TAB_SONG_LIMIT}
              onViewAll={() => onTabChange('song')}
            />

            {data.errors?.song ? (
              <FailedSection onRetry={isAll ? undefined : onRetry} />
            ) : data.songs.length === 0 ? (
              <EmptySection />
            ) : (
              data.songs
                .slice(0, isAll ? ALL_TAB_SONG_LIMIT : undefined)
                .map((item) => (
                  <ResultRow key={item.id} item={item} onPress={() => onItemPress?.(item)} />
                ))
            )}
          </View>
        )}

        {showAlbums && (
          <View style={styles.section}>
            <SectionHeading
              title="앨범"
              showAll={isAll && (data.totals?.albums ?? data.albums.length) > ALL_TAB_ALBUM_LIMIT}
              onViewAll={() => onTabChange('album')}
            />

            {data.errors?.album ? (
              <FailedSection onRetry={onRetry} />
            ) : data.albums.length === 0 ? (
              <EmptySection />
            ) : isAll ? (
              <AlbumGrid
                items={data.albums.slice(0, ALL_TAB_ALBUM_LIMIT)}
                onPressItem={onItemPress}
              />
            ) : (
              data.albums.map((item) => (
                <ResultRow key={item.id} item={item} album onPress={() => onItemPress?.(item)} />
              ))
            )}
          </View>
        )}

        {showArtists && !isAll && (
          <View style={styles.section}>
            <SectionHeading title="아티스트" />

            {data.errors?.artist ? (
              <FailedSection onRetry={onRetry} />
            ) : data.artists.length === 0 ? (
              <EmptySection />
            ) : (
              data.artists.map((item) => (
                <ResultRow key={item.id} item={item} artist onPress={() => onItemPress?.(item)} />
              ))
            )}
          </View>
        )}
        {!isAll && hasMore && onLoadMore && (
          <Pressable
            style={styles.loadMoreButton}
            onPress={onLoadMore}
            disabled={isLoadingMore}
            accessibilityRole="button"
          >
            <Text>{isLoadingMore ? '불러오는 중…' : '더 보기'}</Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.gray.white,
  },

  tabBar: {
    height: 45,
    paddingHorizontal: layout.screenPaddingHorizontal,
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[100],
  },

  tab: {
    minWidth: 52,
    height: 45,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  activeTab: {
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[900],
  },

  tabText: {
    ...typography.label2,
    color: colors.gray[500],
  },

  activeTabText: {
    ...typography.label1,
    color: colors.gray[900],
  },

  scroll: {
    flex: 1,
  },

  scrollContent: {
    paddingBottom: 48,
  },

  section: {
    paddingTop: 22,
    paddingBottom: 16,
  },

  sectionHeading: {
    minHeight: 44,
    paddingHorizontal: layout.screenPaddingHorizontal,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  sectionTitle: {
    ...typography.title1,
    color: colors.gray[900],
  },

  viewAll: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  viewAllText: {
    ...typography.body2,
    color: colors.gray[500],
  },

  resultRow: {
    height: 54,
    paddingLeft: 20,
    paddingRight: 16,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  largeResultRow: {
    height: 76,
    gap: 12,
  },

  artwork: {
    backgroundColor: colors.gray[50],
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },

  image: {
    width: '100%',
    height: '100%',
  },

  resultInfo: {
    flex: 1,
    justifyContent: 'center',
  },

  resultTitle: {
    ...typography.caption2,
    color: colors.gray[900],
  },

  resultSubtitle: {
    ...typography.caption1,
    fontWeight: '400',
    color: colors.gray[500],
  },

  artistCarousel: {
    paddingHorizontal: 20,
    gap: 12,
  },

  artistCard: {
    width: 72,
    alignItems: 'center',
    gap: 6,
  },

  artistName: {
    ...typography.body1,
    color: colors.gray[900],
    textAlign: 'center',
  },

  albumGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    columnGap: 16,
    rowGap: 16,
  },

  albumTitle: {
    ...typography.title2,
    color: colors.gray[900],
    marginTop: 6,
  },

  albumSubtitle: {
    ...typography.body2,
    color: colors.gray[500],
  },

  emptySection: {
    ...typography.body2,
    color: colors.gray[500],
    paddingHorizontal: 20,
    paddingVertical: 12,
  },

  failedSection: {
    paddingBottom: 12,
  },

  retryText: {
    ...typography.caption1,
    color: colors.gray[900],
    paddingHorizontal: 20,
    paddingVertical: 8,
    fontWeight: '600',
  },

  myRating: {
    ...typography.caption1,
    color: colors.gray[500],
    marginTop: 2,
  },

  loadMoreButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },

  loadMoreText: {
    ...typography.body2,
    fontWeight: '600',
    color: colors.gray[900],
  },
});
