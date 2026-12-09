import { env } from '@/constants/env';
import { authStorage } from '@/features/auth/storage/authStorage';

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

const REQUEST_TIMEOUT_MS = 30_000;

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

function getErrorMessage(value: unknown): string | null {
  return isRecord(value) && isText(value.message) ? value.message : null;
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

export async function getArchiveAlbums(
  sort: ArchiveAlbumSort = 'LATEST',
  externalSignal?: AbortSignal,
): Promise<ArchiveAlbumsData> {
  const baseUrl = env.apiBaseUrl?.trim().replace(/\/+$/, '');
  if (!baseUrl?.startsWith('https://')) {
    throw new Error('서버 주소 설정을 확인해 주세요.');
  }
  if (externalSignal?.aborted) throw new Error('요청이 취소되었습니다.');

  const controller = new AbortController();
  const onAbort = () => controller.abort();
  externalSignal?.addEventListener('abort', onAbort);
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const accessToken = await authStorage.getAccessToken();
    if (externalSignal?.aborted) throw new Error('요청이 취소되었습니다.');
    if (controller.signal.aborted) throw new Error('서버 응답 시간이 초과되었습니다.');
    if (!accessToken?.trim()) {
      throw new Error('로그인 정보가 없습니다. 다시 로그인해 주세요.');
    }

    let response: Response;
    try {
      response = await fetch(`${baseUrl}/api/archive/albums?sort=${sort}`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: controller.signal,
      });
    } catch {
      if (externalSignal?.aborted) throw new Error('요청이 취소되었습니다.');
      if (controller.signal.aborted) throw new Error('서버 응답 시간이 초과되었습니다.');
      throw new Error('네트워크 연결에 실패했습니다.');
    }

    let body: unknown;
    try {
      body = await response.json();
    } catch {
      if (externalSignal?.aborted) throw new Error('요청이 취소되었습니다.');
      if (controller.signal.aborted) throw new Error('서버 응답 시간이 초과되었습니다.');
      throw new Error('서버에서 올바른 JSON 응답을 받지 못했습니다.');
    }

    if (externalSignal?.aborted) throw new Error('요청이 취소되었습니다.');
    if (controller.signal.aborted) throw new Error('서버 응답 시간이 초과되었습니다.');
    if (!response.ok) {
      throw new Error(
        getErrorMessage(body) ?? `앨범 조회에 실패했습니다. (HTTP ${response.status})`,
      );
    }
    if (!isRecord(body) || body.success !== true || body.code !== 'SUCCESS') {
      throw new Error(getErrorMessage(body) ?? '앨범 API 응답 형식이 올바르지 않습니다.');
    }

    return parseAlbumsData(body.data);
  } finally {
    clearTimeout(timeout);
    externalSignal?.removeEventListener('abort', onAbort);
  }
}
