import type { ImageSourcePropType } from 'react-native';

import { env } from '@/constants/env';
import { authStorage } from '@/features/auth/storage/authStorage';

import type { RecordDetail, RecordDraft } from '@/features/record/recordData';

import type {
  MusicDetail,
  MusicDetailMode,
  MusicRecord,
  OtherMusicRecord,
  Track,
} from '../musicData';

const REQUEST_TIMEOUT_MS = 30_000;

export type MusicReference = {
  provider: string;
  idType: string;
  id: string;
};

export type RecordListType = 'mine' | 'others';

// 서버가 준 값을 그대로 다시 보내야 한다 (createdAt 마이크로초 절삭 금지)
export type RecordCursor = {
  createdAt: string;
  recordId: number;
};

export type RecordPage<T> = {
  records: T[];
  total: number;
  nextCursor: RecordCursor | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function optionalText(value: unknown): string | null {
  return isText(value) ? value : null;
}

function isPositiveId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

function optionalNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function getErrorMessage(value: unknown): string | null {
  return isRecord(value) ? optionalText(value.message) : null;
}

async function requestMusicData(
  endpoint: string,
  options: RequestInit = {},
  externalSignal?: AbortSignal,
): Promise<unknown> {
  const baseUrl = env.apiBaseUrl?.trim().replace(/\/+$/, '');

  if (!baseUrl?.startsWith('https://')) {
    throw new Error('서버 주소 설정을 확인해 주세요.');
  }

  const controller = new AbortController();
  const handleAbort = () => controller.abort();
  externalSignal?.addEventListener('abort', handleAbort);
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const accessToken = await authStorage.getAccessToken();

    if (!accessToken?.trim()) {
      throw new Error('로그인 정보가 없습니다. 다시 로그인해 주세요.');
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
      if (externalSignal?.aborted) throw new Error('요청이 취소되었습니다.');
      if (controller.signal.aborted) throw new Error('서버 응답 시간이 초과되었습니다.');
      throw new Error('네트워크 연결에 실패했습니다.');
    }

    let body: unknown;

    try {
      body = await response.json();
    } catch {
      throw new Error('서버에서 올바른 JSON 응답을 받지 못했습니다.');
    }

    if (!response.ok) {
      throw new Error(
        getErrorMessage(body) ?? `음악 정보 조회에 실패했습니다. (HTTP ${response.status})`,
      );
    }

    if (!isRecord(body) || body.success !== true || body.code !== 'SUCCESS') {
      throw new Error(getErrorMessage(body) ?? '음악 API 응답 형식이 올바르지 않습니다.');
    }

    return body.data;
  } finally {
    clearTimeout(timeout);
    externalSignal?.removeEventListener('abort', handleAbort);
  }
}

// ---- 표시 형식 ----

function toArtwork(value: unknown): ImageSourcePropType | undefined {
  return typeof value === 'string' && /^https?:\/\//.test(value) ? { uri: value } : undefined;
}

// 2020 / 2020-12 / 2020-12-18 → 2020. / 2020.12. / 2020.12.18.
export function formatReleaseDate(value: unknown): string {
  return typeof value === 'string' && /^\d{4}(-\d{2}){0,2}$/.test(value)
    ? `${value.replace(/-/g, '.')}.`
    : '';
}

// 3:30 → "3 : 30"
export function formatTrackDuration(ms: number | null): string {
  if (ms === null || ms < 0) return '';
  const totalSeconds = Math.round(ms / 1000);
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${Math.floor(totalSeconds / 60)} : ${seconds}`;
}

// 앨범 총 재생시간: "2시간 30분" / "45분"
export function formatTotalDuration(ms: number | null): string {
  if (ms === null || ms < 0) return '';
  const totalMinutes = Math.round(ms / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours > 0 ? `${hours}시간 ${minutes}분` : `${minutes}분`;
}

// 2026-11-21T18:00:00.123456 → 2026.11.21 (시간대 없는 로컬 시간이라 Date로 변환하지 않음)
function formatRecordDate(value: unknown): string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T/.test(value)) {
    throw new Error('기록 작성일 응답이 올바르지 않습니다.');
  }
  return value.slice(0, 10).replace(/-/g, '.');
}

// ---- 상세 ----

function parseAlbumTrack(value: unknown, index: number): Track {
  if (!isRecord(value)) {
    throw new Error('수록곡 응답 형식이 올바르지 않습니다.');
  }

  return {
    // 같은 Recording이 여러 번 수록될 수 있어 순서까지 포함
    key: `${String(value.discNumber)}-${index}`,
    recordingId: optionalText(value.recordingId),
    // ponytail: 여러 디스크면 트랙 번호가 디스크마다 다시 시작. 디스크 구분 UI가 생기면 discNumber 표시
    number: optionalText(value.trackNumber) ?? String(index + 1),
    title: optionalText(value.title) ?? '제목 정보 없음',
    duration: formatTrackDuration(optionalNumber(value.durationMs)),
  };
}

export async function getAlbumDetail(albumId: string, signal?: AbortSignal): Promise<MusicDetail> {
  const data = await requestMusicData(`/api/albums/${encodeURIComponent(albumId)}`, {}, signal);

  if (
    !isRecord(data) ||
    !isPositiveId(data.albumId) ||
    !isText(data.title) ||
    !Array.isArray(data.tracks)
  ) {
    throw new Error('앨범 상세 응답 형식이 올바르지 않습니다.');
  }

  const tracks = data.tracks.map(parseAlbumTrack);

  return {
    title: data.title,
    artist: optionalText(data.artistName) ?? '아티스트 정보 없음',
    albumTitle: '',
    releaseDate: formatReleaseDate(data.releaseDate),
    artwork: toArtwork(data.coverImageUrl),
    trackCount: optionalNumber(data.trackCount) ?? tracks.length,
    totalDuration: formatTotalDuration(optionalNumber(data.totalDurationMs)),
    tracks,
  };
}

// albumId를 주면 해당 앨범 기준의 제목 / 커버 / 발매일을 받는다
export async function getTrackDetail(
  trackId: string,
  albumId?: string,
  signal?: AbortSignal,
): Promise<MusicDetail> {
  const query = albumId ? `?albumId=${encodeURIComponent(albumId)}` : '';
  const data = await requestMusicData(
    `/api/tracks/${encodeURIComponent(trackId)}${query}`,
    {},
    signal,
  );

  if (!isRecord(data) || !isPositiveId(data.trackId) || !isText(data.title)) {
    throw new Error('곡 상세 응답 형식이 올바르지 않습니다.');
  }

  return {
    title: data.title,
    artist: optionalText(data.artistName) ?? '아티스트 정보 없음',
    albumTitle: optionalText(data.albumTitle) ?? '',
    releaseDate: formatReleaseDate(data.releaseDate),
    artwork: toArtwork(data.coverImageUrl),
    trackCount: 0,
    totalDuration: '',
    tracks: [],
  };
}

export function getMusicDetail(
  mode: MusicDetailMode,
  id: string,
  albumId?: string,
  signal?: AbortSignal,
): Promise<MusicDetail> {
  return mode === 'album' ? getAlbumDetail(id, signal) : getTrackDetail(id, albumId, signal);
}

// ---- 음악별 기록 ----

function parseRating(value: unknown): number | undefined {
  if (value === null || value === undefined) return undefined;
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 5) {
    throw new Error('기록 별점 형식이 올바르지 않습니다.');
  }
  return value;
}

function parseMyRecord(value: unknown): MusicRecord {
  if (!isRecord(value) || !isPositiveId(value.recordId)) {
    throw new Error('나의 기록 응답 형식이 올바르지 않습니다.');
  }

  return {
    id: String(value.recordId),
    rating: parseRating(value.rating),
    comment: optionalText(value.content) ?? undefined,
    date: formatRecordDate(value.createdAt),
  };
}

function parseOtherRecord(value: unknown): OtherMusicRecord {
  if (!isRecord(value) || !isPositiveId(value.recordId)) {
    throw new Error('타인의 기록 응답 형식이 올바르지 않습니다.');
  }

  return {
    id: String(value.recordId),
    nickname: optionalText(value.authorNickname) ?? '닉네임 미설정',
    // 서버 미구현으로 항상 null → 기본 아바타
    profileImage: toArtwork(value.authorProfileImageUrl),
    rating: parseRating(value.rating),
    comment: optionalText(value.content) ?? undefined,
    date: formatRecordDate(value.createdAt),
  };
}

function parseCursor(value: unknown): RecordCursor | null {
  if (value === null) return null;
  if (!isRecord(value) || !isText(value.createdAt) || !isPositiveId(value.recordId)) {
    throw new Error('기록 목록 커서 형식이 올바르지 않습니다.');
  }
  return { createdAt: value.createdAt, recordId: value.recordId };
}

export function getMusicRecords(
  musicId: string,
  type: 'mine',
  options: { limit: number; cursor?: RecordCursor | null },
  signal?: AbortSignal,
): Promise<RecordPage<MusicRecord>>;
export function getMusicRecords(
  musicId: string,
  type: 'others',
  options: { limit: number; cursor?: RecordCursor | null },
  signal?: AbortSignal,
): Promise<RecordPage<OtherMusicRecord>>;
export function getMusicRecords(
  musicId: string,
  type: RecordListType,
  options: { limit: number; cursor?: RecordCursor | null },
  signal?: AbortSignal,
): Promise<RecordPage<MusicRecord | OtherMusicRecord>>;
export async function getMusicRecords(
  musicId: string,
  type: RecordListType,
  { limit, cursor }: { limit: number; cursor?: RecordCursor | null },
  signal?: AbortSignal,
): Promise<RecordPage<MusicRecord | OtherMusicRecord>> {
  const params = new URLSearchParams({ limit: String(limit) });

  if (cursor) {
    params.set('cursorCreatedAt', cursor.createdAt);
    params.set('cursorId', String(cursor.recordId));
  }

  const path = type === 'mine' ? 'me' : 'others';
  const data = await requestMusicData(
    `/api/music/${encodeURIComponent(musicId)}/records/${path}?${params.toString()}`,
    {},
    signal,
  );

  if (
    !isRecord(data) ||
    !Array.isArray(data.results) ||
    typeof data.totalRecordCount !== 'number' ||
    typeof data.hasNext !== 'boolean'
  ) {
    throw new Error('기록 목록 응답 형식이 올바르지 않습니다.');
  }

  return {
    records: data.results.map(type === 'mine' ? parseMyRecord : parseOtherRecord),
    total: data.totalRecordCount,
    nextCursor: data.hasNext ? parseCursor(data.nextCursor) : null,
  };
}

// ---- 외부 ID → 내부 ID ----

// 검색 결과 / 앨범 수록곡은 MusicBrainz ID만 있어 상세 이동 전에 내부 ID로 바꾼다
export async function resolveMusicId(reference: MusicReference): Promise<string> {
  const data = await requestMusicData('/api/music/resolve', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(reference),
  });

  if (!isRecord(data) || !isPositiveId(data.musicId)) {
    throw new Error('음악 ID 응답 형식이 올바르지 않습니다.');
  }

  return String(data.musicId);
}

// ---- 기록 상세 / 작성 / 수정 / 삭제 ----

function parseMusicType(value: unknown): MusicDetailMode {
  if (value === 'ALBUM') return 'album';
  if (value === 'TRACK') return 'track';
  throw new Error('음악 타입 응답이 올바르지 않습니다.');
}

export async function getRecord(recordId: string, signal?: AbortSignal): Promise<RecordDetail> {
  const data = await requestMusicData(`/api/records/${encodeURIComponent(recordId)}`, {}, signal);

  if (
    !isRecord(data) ||
    !isPositiveId(data.recordId) ||
    !isRecord(data.music) ||
    !isPositiveId(data.music.musicId) ||
    typeof data.isPrivate !== 'boolean' ||
    typeof data.isOwner !== 'boolean'
  ) {
    throw new Error('기록 상세 응답 형식이 올바르지 않습니다.');
  }

  return {
    id: String(data.recordId),
    mode: parseMusicType(data.music.type),
    musicId: String(data.music.musicId),
    isOwner: data.isOwner,
    nickname: optionalText(data.authorNickname) ?? '닉네임 미설정',
    profileImage: toArtwork(data.authorProfileImageUrl),
    // 화면에서는 0을 "별점 없음"으로 쓴다
    rating: parseRating(data.rating) ?? 0,
    comment: typeof data.content === 'string' ? data.content : '',
    isPrivate: data.isPrivate,
    createdAt: formatRecordDate(data.createdAt),
    music: {
      title: optionalText(data.music.title) ?? '음악 정보 없음',
      artist: optionalText(data.music.artistName) ?? '아티스트 정보 없음',
      artwork: toArtwork(data.music.coverImageUrl),
    },
  };
}

// 별점 0 → null, 공백뿐인 본문 → null (서버도 공백만 있으면 미입력으로 처리)
function toRecordBody({ rating, comment, isPrivate }: RecordDraft) {
  return {
    rating: rating > 0 ? rating : null,
    content: comment.trim() ? comment : null,
    isPrivate,
  };
}

// 재시도에는 같은 키, 새 작성에는 새 키를 써야 한다 (서버가 30일간 중복 작성을 막음)
export async function createRecord(
  musicId: string,
  draft: RecordDraft,
  idempotencyKey: string,
): Promise<void> {
  await requestMusicData('/api/records', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify({ musicId: Number(musicId), ...toRecordBody(draft) }),
  });
}

export async function updateRecord(recordId: string, draft: RecordDraft): Promise<void> {
  await requestMusicData(`/api/records/${encodeURIComponent(recordId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(toRecordBody(draft)),
  });
}

export async function deleteRecord(recordId: string): Promise<void> {
  await requestMusicData(`/api/records/${encodeURIComponent(recordId)}`, { method: 'DELETE' });
}
