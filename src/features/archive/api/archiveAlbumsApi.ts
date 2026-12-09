import { requestArchiveData } from './archiveRequest';

import type { ArchiveAlbumListItem } from '../archiveAlbumListData';

export type ArchiveAlbumSort = 'LATEST' | 'MOST_RECORDED';

export type ArchiveAlbumCardResponse = {
  albumKey: string;
  albumId: number | null;
  title: string | null;
  artistName: string | null;
  coverImageUrl: string | null;
  recordCount: number;
};

export type ArchiveAlbumListResponse = {
  albumCount: number;
  albums: ArchiveAlbumCardResponse[];
};

export type ArchiveAlbumsResponse = {
  success: boolean;
  code: string;
  message: string;
  data: ArchiveAlbumListResponse;
};

export type ArchiveAlbumsData = {
  albumCount: number;
  albums: ArchiveAlbumListItem[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function parseAlbumCard(value: unknown): ArchiveAlbumCardResponse {
  if (
    !isRecord(value) ||
    !isText(value.albumKey) ||
    (value.albumId !== null && (!isNonNegativeInteger(value.albumId) || value.albumId === 0)) ||
    !isNullableString(value.title) ||
    !isNullableString(value.artistName) ||
    !isNullableString(value.coverImageUrl) ||
    !isNonNegativeInteger(value.recordCount)
  ) {
    throw new Error('앨범 데이터 형식이 올바르지 않습니다.');
  }

  return {
    albumKey: value.albumKey,
    albumId: value.albumId,
    title: value.title,
    artistName: value.artistName,
    coverImageUrl: value.coverImageUrl,
    recordCount: value.recordCount,
  };
}

function parseAlbumsData(value: unknown): ArchiveAlbumsData {
  if (!isRecord(value) || !isNonNegativeInteger(value.albumCount) || !Array.isArray(value.albums)) {
    throw new Error('앨범 목록 응답 형식이 올바르지 않습니다.');
  }

  const albums = value.albums.map(parseAlbumCard);
  const uniqueKeys = new Set(albums.map(({ albumKey }) => albumKey));
  if (value.albumCount !== albums.length || uniqueKeys.size !== albums.length) {
    throw new Error('앨범 목록 개수가 올바르지 않습니다.');
  }

  return {
    albumCount: value.albumCount,
    albums: albums.map((album, index) => ({
      id: album.albumKey,
      title: isText(album.title) ? album.title : '앨범 정보 없음',
      artist: isText(album.artistName) ? album.artistName : '아티스트 정보 없음',
      artwork:
        album.coverImageUrl && /^https?:\/\//.test(album.coverImageUrl)
          ? { uri: album.coverImageUrl }
          : undefined,
      recordCount: album.recordCount,
      showVinyl: index % 3 === 2,
    })),
  };
}

export function getArchiveAlbums(
  sort: ArchiveAlbumSort = 'LATEST',
  externalSignal?: AbortSignal,
): Promise<ArchiveAlbumsData> {
  return requestArchiveData(`/api/archive/albums?sort=${sort}`, parseAlbumsData, externalSignal);
}
