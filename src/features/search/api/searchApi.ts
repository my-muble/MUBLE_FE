import type { ImageSourcePropType } from 'react-native';

import { env } from '@/constants/env';
import { authStorage } from '@/features/auth/storage/authStorage';
import type { SearchTab } from '@/features/search/searchData';

export type SearchKind = Exclude<SearchTab, 'all'>;

type SectionKey = 'tracks' | 'albums' | 'artists';

export type MusicReference = {
  provider: string;
  idType: string;
  id: string;
};

export type SearchItem = {
  id: string;
  kind: SearchKind;
  reference: MusicReference;
  title: string;
  subtitle: string;
  artwork?: ImageSourcePropType;
  detail?: string;
  releaseDate?: string;
  myRating: number | null;
};

export type SearchPage = {
  results: SearchItem[];
  total: number;
  limit: number;
  offset: number;
};

export type SearchData = {
  songs: SearchItem[];
  albums: SearchItem[];
  artists: SearchItem[];
  totals: {
    songs: number;
    albums: number;
    artists: number;
  };
  errors: Partial<Record<SearchKind, string>>;
};

export type SearchPreview = {
  items: SearchItem[];
  errors: string[];
};

export type SearchHistory = {
  id: number;
  keyword: string;
  searchedAt: string;
};

export class SearchRequestCancelledError extends Error {
  constructor() {
    super('검색 요청이 취소되었습니다.');
    this.name = 'SearchRequestCancelledError';
  }
}

const REQUEST_TIMEOUT_MS = 20_000;
const CATEGORY_PAGE_LIMIT = 20;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function optionalText(value: unknown): string | null {
  return isText(value) ? value : null;
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function getErrorMessage(value: unknown): string | null {
  if (!isRecord(value)) return null;

  return optionalText(value.message);
}

function validateKeyword(rawKeyword: string): string {
  const keyword = rawKeyword.trim();

  if (!keyword || [...keyword].length > 100) {
    throw new Error('검색어는 1자 이상 100자 이하로 입력해 주세요.');
  }

  return keyword;
}

export function createEmptySearchData(): SearchData {
  return {
    songs: [],
    albums: [],
    artists: [],
    totals: {
      songs: 0,
      albums: 0,
      artists: 0,
    },
    errors: {},
  };
}

async function requestJson(
  endpoint: string,
  options: RequestInit = {},
  externalSignal?: AbortSignal,
): Promise<unknown> {
  const baseUrl = env.apiBaseUrl?.trim().replace(/\/+$/, '');

  if (!baseUrl?.startsWith('https://')) {
    throw new Error('서버 주소 설정을 확인해 주세요.');
  }

  const controller = new AbortController();
  const onAbort = () => controller.abort();

  if (externalSignal?.aborted) {
    throw new SearchRequestCancelledError();
  }

  externalSignal?.addEventListener('abort', onAbort);

  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const accessToken = await authStorage.getAccessToken();

    if (!accessToken?.trim()) {
      throw new Error('로그인 정보가 없습니다. 다시 로그인해 주세요.');
    }

    if (externalSignal?.aborted) {
      throw new SearchRequestCancelledError();
    }

    let response: Response;

    try {
      response = await fetch(`${baseUrl}${endpoint}`, {
        ...options,
        headers: {
          ...options.headers,
          Authorization: `Bearer ${accessToken}`,
        },
        signal: controller.signal,
      });
    } catch {
      if (externalSignal?.aborted) {
        throw new SearchRequestCancelledError();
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
      throw new Error('서버 응답 형식이 올바르지 않습니다.');
    }

    if (!response.ok) {
      throw new Error(getErrorMessage(body) ?? `요청에 실패했습니다. (HTTP ${response.status})`);
    }

    if (!isRecord(body) || body.success !== true || body.code !== 'SUCCESS') {
      throw new Error(getErrorMessage(body) ?? '서버 응답을 확인하지 못했습니다.');
    }

    return body.data;
  } finally {
    clearTimeout(timeout);
    externalSignal?.removeEventListener('abort', onAbort);
  }
}

function parseReference(value: unknown): MusicReference {
  if (!isRecord(value) || !isText(value.provider) || !isText(value.idType) || !isText(value.id)) {
    throw new Error('음악 식별자 응답이 올바르지 않습니다.');
  }

  return {
    provider: value.provider,
    idType: value.idType,
    id: value.id,
  };
}

function parseSearchItem(value: unknown, kind: SearchKind): SearchItem {
  if (!isRecord(value)) {
    throw new Error('검색 결과 형식이 올바르지 않습니다.');
  }

  const reference = parseReference(value.reference);

  const title = kind === 'artist' ? value.name : value.title;

  if (!isText(title)) {
    throw new Error('검색 결과 제목이 누락되었습니다.');
  }

  const artistName = optionalText(value.artistName);
  const albumTitle = optionalText(value.albumTitle);
  const releaseType = optionalText(value.releaseType);
  const artistType = optionalText(value.artistType);
  const disambiguation = optionalText(value.disambiguation);

  const imageUrl =
    kind === 'artist' ? optionalText(value.imageUrl) : optionalText(value.coverImageUrl);

  const subtitle =
    kind === 'song'
      ? `곡 · ${artistName ?? '아티스트 정보 없음'}`
      : kind === 'album'
        ? `${releaseType ?? '앨범'} · ${artistName ?? '아티스트 정보 없음'}`
        : (artistType ?? '아티스트');

  const detail =
    kind === 'song'
      ? (albumTitle ?? undefined)
      : kind === 'artist'
        ? (disambiguation ?? undefined)
        : undefined;

  let myRating: number | null = null;

  if (kind === 'album' && value.myRating !== undefined && value.myRating !== null) {
    if (
      typeof value.myRating !== 'number' ||
      !Number.isFinite(value.myRating) ||
      value.myRating < 0 ||
      value.myRating > 5
    ) {
      throw new Error('앨범 별점 응답이 올바르지 않습니다.');
    }

    myRating = value.myRating;
  }

  return {
    id: `${kind}:${reference.id}`,
    kind,
    reference,
    title,
    subtitle,
    detail,
    artwork: imageUrl ? { uri: imageUrl } : undefined,
    releaseDate: kind === 'album' ? (optionalText(value.releaseDate) ?? undefined) : undefined,
    myRating,
  };
}

function parsePage(value: unknown, kind: SearchKind): SearchPage {
  if (
    !isRecord(value) ||
    !Array.isArray(value.results) ||
    !isNonNegativeInteger(value.total) ||
    !isNonNegativeInteger(value.limit) ||
    !isNonNegativeInteger(value.offset) ||
    value.limit < 1
  ) {
    throw new Error('검색 페이지 응답이 올바르지 않습니다.');
  }

  return {
    results: value.results.map((item: unknown) => parseSearchItem(item, kind)),
    total: value.total,
    limit: value.limit,
    offset: value.offset,
  };
}

function isSectionKey(value: unknown): value is SectionKey {
  return value === 'tracks' || value === 'albums' || value === 'artists';
}

function parseUnifiedData(value: unknown): SearchData {
  if (!isRecord(value)) {
    throw new Error('통합 검색 응답이 올바르지 않습니다.');
  }

  const data = createEmptySearchData();
  const errorMap = isRecord(value.errors) ? value.errors : {};

  const sections: { key: SectionKey; kind: SearchKind }[] = [
    { key: 'tracks', kind: 'song' },
    { key: 'albums', kind: 'album' },
    { key: 'artists', kind: 'artist' },
  ];

  for (const section of sections) {
    const rawPage = value[section.key];
    const categoryError = errorMap[section.key];

    if (rawPage === null) {
      if (!isText(categoryError)) {
        throw new Error('일부 검색 결과가 누락되었습니다.');
      }

      data.errors[section.kind] = '이 유형의 검색에 실패했습니다.';
      continue;
    }

    const page = parsePage(rawPage, section.kind);

    if (section.kind === 'song') {
      data.songs = page.results;
      data.totals.songs = page.total;
    } else if (section.kind === 'album') {
      data.albums = page.results;
      data.totals.albums = page.total;
    } else {
      data.artists = page.results;
      data.totals.artists = page.total;
    }
  }
  return data;
}

function parsePreview(value: unknown): SearchPreview {
  if (!isRecord(value)) {
    throw new Error('검색 미리보기 응답이 올바르지 않습니다.');
  }
  const errorMap = isRecord(value.errors) ? value.errors : {};

  const sections: { key: SectionKey; kind: SearchKind }[] = [
    { key: 'tracks', kind: 'song' },
    { key: 'albums', kind: 'album' },
    { key: 'artists', kind: 'artist' },
  ];

  const itemBySection: Partial<Record<SectionKey, SearchItem[]>> = {};
  const errors: string[] = [];

  for (const section of sections) {
    const rawPage = value[section.key];

    if (rawPage === null && isText(errorMap[section.key])) {
      errors.push(`${section.kind} 검색 미리보기에 실패했습니다.`);
      itemBySection[section.key] = [];
      continue;
    }

    itemBySection[section.key] = parsePage(rawPage, section.kind).results;
  }

  const rawOrder = value.displayOrder;

  if (!Array.isArray(rawOrder) || !rawOrder.every(isSectionKey)) {
    throw new Error('검색 미리보기 표시 순서가 올바르지 않습니다.');
  }

  const orderedSections: SectionKey[] = [
    ...new Set<SectionKey>([...rawOrder, 'tracks', 'albums', 'artists']),
  ];

  return {
    items: orderedSections.flatMap((key) => itemBySection[key] ?? []),
    errors,
  };
}

function buildQuery(query: string, limit: number, offset: number): string {
  const params = new URLSearchParams({
    query: validateKeyword(query),
    limit: String(limit),
    offset: String(offset),
  });

  return params.toString();
}

export async function searchAll(query: string, signal?: AbortSignal): Promise<SearchData> {
  const params = buildQuery(query, 5, 0);
  const data = await requestJson(`/api/search?${params}`, {}, signal);

  return parseUnifiedData(data);
}

export async function searchCategory(
  query: string,
  kind: SearchKind,
  offset = 0,
  signal?: AbortSignal,
): Promise<SearchPage> {
  if (!Number.isSafeInteger(offset) || offset < 0 || offset > 10000) {
    throw new Error('검색 페이지 위치가 올바르지 않습니다.');
  }

  const endpoint =
    kind === 'song'
      ? '/api/search/tracks'
      : kind === 'album'
        ? '/api/search/albums'
        : '/api/search/artists';

  const params = buildQuery(query, CATEGORY_PAGE_LIMIT, offset);
  const data = await requestJson(`${endpoint}?${params}`, {}, signal);

  return parsePage(data, kind);
}

export async function searchPreview(query: string, signal?: AbortSignal): Promise<SearchPreview> {
  const params = new URLSearchParams({ query: validateKeyword(query) });
  const data = await requestJson(`/api/search/preview?${params.toString()}`, {}, signal);

  return parsePreview(data);
}

function parseHistory(value: unknown): SearchHistory {
  if (
    !isRecord(value) ||
    !isNonNegativeInteger(value.id) ||
    value.id === 0 ||
    !isText(value.keyword) ||
    !isText(value.searchedAt)
  ) {
    throw new Error('최근 검색어 응답이 올바르지 않습니다.');
  }
  return {
    id: value.id,
    keyword: value.keyword,
    searchedAt: value.searchedAt,
  };
}

export async function getRecentSearches(): Promise<SearchHistory[]> {
  const data = await requestJson('/api/search/histories');

  if (!Array.isArray(data)) {
    throw new Error('최근 검색어 목록 응답이 올바르지 않습니다.');
  }
  return data.map((item: unknown) => parseHistory(item));
}

export async function saveRecentSearch(keyword: string): Promise<SearchHistory> {
  const normalized = keyword.trim();

  if (!normalized || normalized.length > 255) {
    throw new Error('최근 검색어 길이가 올바르지 않습니다.');
  }

  const data = await requestJson('/api/search/histories', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ keyword: normalized }),
  });
  return parseHistory(data);
}
export async function deleteRecentSearch(historyId: number): Promise<void> {
  if (!Number.isSafeInteger(historyId) || historyId <= 0) {
    throw new Error('삭제할 검색 기록 ID가 올바르지 않습니다.');
  }

  await requestJson(`/api/search/histories/${historyId}`, {
    method: 'DELETE',
  });
}
