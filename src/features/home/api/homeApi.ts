import type { ImageSourcePropType } from 'react-native';

import { env } from '@/constants/env';
import { authStorage } from '@/features/auth/storage/authStorage';

import type { PublicRecord, RankingAlbum } from '../HomeScreen';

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

function isPositivedId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function getErrorMessage(value: unknown): string | null {
  if (!isRecord(value)) {
    return null;
  }

  return isText(value.message) ? value.message : null;
}

function toArtwork(value: string | null): ImageSourcePropType | undefined {
  if (!value || !/^https?:\/\//.test(value)) {
    return undefined;
  }

  return { uri: value };
}
function displayText(value: string | null, fallback: string): string {
  return isText(value) ? value : fallback;
}

function formatRecordDate(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(value)) {
    throw new Error('기록 작성일 응답이 올바르지 않습니다.');
  }

  return `${value.slice(0, 10).replace(/-/g, '.')}.`;
}

async function requestHomeData<T>(
  endpoint: string,
  parseData: (value: unknown) => T,
  externalSignal?: AbortSignal,
): Promise<T> {
  const baseUrl = env.apiBaseUrl?.trim().replace(/\/+$/, '');

  if (!baseUrl?.startsWith('https://')) {
    throw new Error('서버 주소 설정을 확인해주세요');
  }

  if (externalSignal?.aborted) {
    throw new Error('요청이 취소되었습니다.');
  }

  const controller = new AbortController();
  const handleAbort = () => controller.abort();

  externalSignal?.addEventListener('abort', handleAbort);

  const timeout = setTimeout(() => {
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  try {
    const accessToken = await authStorage.getAccessToken();

    if (externalSignal?.aborted) {
      throw new Error('요청이 취소되었습니다.');
    }

    if (!accessToken?.trim()) {
      throw new Error('로그인 정보가 없습니다. 다시 로그인해 주세요');
    }

    let response: Response;

    try {
      response = await fetch(`${baseUrl}${endpoint}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        signal: controller.signal,
      });
    } catch {
      if (externalSignal?.aborted) {
        throw new Error('요청이 취소되었습니다.');
      }
      if (controller.signal.aborted) {
        throw new Error('서버 응답 시간이 초과되었습니다.');
      }
      throw new Error('네트워크 연결에 실패했습니다.');
    }

    let body: unknown;

    try {
      body = await response.json();
    } catch {
      if (externalSignal?.aborted) {
        throw new Error('요청이 취소되었습니다.');
      }
      if (controller.signal.aborted) {
        throw new Error('서버 응답 시간이 초과되었습니다.');
      }
      throw new Error('서버에서 올바른 JSON 응답을 받지 못했습니다.');
    }

    if (!response.ok) {
      throw new Error(getErrorMessage(body) ?? `홈 조회에 실패했습니다. (HTTP ${response.status})`);
    }

    if (!isRecord(body) || body.success !== true || body.code !== 'SUCCESS') {
      throw new Error(getErrorMessage(body) ?? '홈 API 응답 형식이 올바르지 않습니다.');
    }

    if (externalSignal?.aborted) {
      throw new Error('요청이 취소되었습니다.');
    }
    return parseData(body.data);
  } finally {
    clearTimeout(timeout);
    externalSignal?.removeEventListener('abort', handleAbort);
  }
}

function parseRankingAlbum(value: unknown): RankingAlbum {
  if (
    !isRecord(value) ||
    !isPositivedId(value.albumId) ||
    !isText(value.title) ||
    !isNullableString(value.artistName) ||
    !isNullableString(value.coverImageUrl) ||
    !isNonNegativeInteger(value.rankingScore)
  ) {
    throw new Error('앨범 랭킹 데이터 형식이 올바르지 않습니다.');
  }

  return {
    id: String(value.albumId),
    title: value.title,
    artist: displayText(value.artistName, '아티스트 정보 없음'),
    artwork: toArtwork(value.coverImageUrl),
  };
}

export async function getHomeRankings(signal?: AbortSignal): Promise<RankingAlbum[]> {
  return requestHomeData(
    '/api/home/rankings',
    (data) => {
      if (!Array.isArray(data)) {
        throw new Error('앨범 랭킹 목록 응답이 올바르지 않습니다.');
      }

      return data.map((item: unknown) => parseRankingAlbum(item));
    },
    signal,
  );
}

function parsePublicRecord(value: unknown): PublicRecord {
  if (
    !isRecord(value) ||
    !isPositivedId(value.recordId) ||
    !isNullableString(value.authorNickname) ||
    !isRecord(value.music) ||
    !isPositivedId(value.music.musicId) ||
    (value.music.type !== 'ALBUM' && value.music.type !== 'TRACK') ||
    !isNullableString(value.music.title) ||
    !isNullableString(value.music.artistName) ||
    !isNullableString(value.music.coverImageUrl) ||
    !isNullableString(value.contentPreview) ||
    !isText(value.createdAt)
  ) {
    throw new Error('공개 기록 데이터 형식이 올바르지 않습니다.');
  }

  const rating = value.rating;

  if (
    rating !== null &&
    (typeof rating !== 'number' || !Number.isFinite(rating) || rating < 0 || rating > 5)
  ) {
    throw new Error('공개 기록 별점 형식이 올바르지 않습니다.');
  }

  return {
    id: String(value.recordId),
    musicId: String(value.music.musicId),
    musicType: value.music.type,
    nickname: displayText(value.authorNickname, '닉네임 미설정'),
    title: displayText(value.music.title, '음악 정보 없음'),
    artist: displayText(value.music.artistName, '아티스트 정보 없음'),
    content: value.contentPreview,
    rating,
    date: formatRecordDate(value.createdAt),
    artwork: toArtwork(value.music.coverImageUrl),
  };
}

export async function getHomePublicRecords(signal?: AbortSignal): Promise<PublicRecord[]> {
  return requestHomeData(
    '/api/home/public-records',
    (data) => {
      if (!Array.isArray(data)) {
        throw new Error('공개 기록 목록 응답이 올바르지 않습니다.');
      }

      return data.map((item: unknown) => parsePublicRecord(item));
    },
    signal,
  );
}
