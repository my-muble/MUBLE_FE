import type { ArchiveRecord, ArchiveRecordAlbum } from '../archiveRecords';
import { requestArchiveData } from './archiveRequest';

export type ArchiveTrackSummary = {
  title: string;
  trackKey?: string;
  trackId: number | null;
  recordingId: string | null;
  trackNumber: string | null;
  discNumber: number | null;
  recordCount: number;
};

export type ArchiveAlbumDetailData = {
  album: ArchiveRecordAlbum;
  totalRecordCount: number;
  albumRecordCount: number;
  trackRecordCount: number;
  records: ArchiveRecord[];
  tracks: ArchiveTrackSummary[];
};

export type ArchiveTrackDetailData = {
  album: ArchiveRecordAlbum;
  title: string;
  trackId: number | null;
  recordingId: string | null;
  trackNumber: string | null;
  recordCount: number;
  groups: { year: string; data: ArchiveRecord[] }[];
};

export type ArchiveRecordResponse = {
  recordId: number;
  createdAt: string;
  rating: number | null;
  content: string | null;
};

export type ArchiveAlbumResponse = {
  albumKey: string;
  title: string | null;
  artistName: string | null;
  coverImageUrl: string | null;
};

export type ArchiveTrackResponse = {
  title: string | null;
  trackId: number | null;
  recordingId: string | null;
  trackNumber: string | null;
  discNumber: number | null;
  recordCount: number;
};

export type ArchiveAlbumDetailResponse = {
  album: ArchiveAlbumResponse;
  totalRecordCount: number;
  albumRecordCount: number;
  trackRecordCount: number;
  albumRecords: ArchiveRecordResponse[];
  tracks: ArchiveTrackResponse[];
};

export type ArchiveAlbumRecordsResponse = Omit<
  ArchiveAlbumDetailResponse,
  'tracks' | 'trackRecordCount'
>;

export type ArchiveAlbumTrackResponse = {
  albumKey: string;
  track: Pick<ArchiveTrackResponse, 'title'>;
  recordCount: number;
  years: { year: number; records: ArchiveRecordResponse[] }[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function text(value: unknown, fallback: string): string {
  if (value === null || value === undefined || value === '') return fallback;
  if (typeof value !== 'string') throw new Error('음악 정보 응답 형식이 올바르지 않습니다.');
  return value.trim() ? value : fallback;
}

function count(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    throw new Error('기록 개수 응답 형식이 올바르지 않습니다.');
  }
  return value;
}

function object(value: unknown): Record<string, unknown> {
  if (!isRecord(value)) throw new Error('아카이브 상세 응답 형식이 올바르지 않습니다.');
  return value;
}

function list(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw new Error('기록 목록 응답 형식이 올바르지 않습니다.');
  return value;
}

function segment(value: string): string {
  if (!value.trim() || value === '.' || value === '..') {
    throw new Error('조회할 음악 식별자가 올바르지 않습니다.');
  }
  return encodeURIComponent(value);
}

function koreanDateTime(value: unknown): string {
  if (typeof value !== 'string') throw new Error('기록 작성일 응답이 올바르지 않습니다.');
  const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,9}))?(Z|[+-]\d{2}:\d{2})?$/.exec(
    value,
  );
  if (!match) throw new Error('기록 작성일 응답이 올바르지 않습니다.');
  const calendar = Date.parse(`${match[1]}Z`);
  if (!Number.isFinite(calendar) || new Date(calendar).toISOString().slice(0, 19) !== match[1]) {
    throw new Error('기록 작성일 응답이 올바르지 않습니다.');
  }
  const milliseconds = Date.parse(`${match[1]}${match[3] ?? '+09:00'}`);
  if (!Number.isFinite(milliseconds)) throw new Error('기록 작성일 응답이 올바르지 않습니다.');
  const date = new Date(milliseconds + 9 * 60 * 60 * 1000).toISOString().slice(0, 19);
  return `${date}.${(match[2] ?? '').padEnd(9, '0')}+09:00`;
}

function album(value: unknown): ArchiveRecordAlbum {
  const raw = object(value);
  if (typeof raw.albumKey !== 'string' || !raw.albumKey.trim()) {
    throw new Error('앨범 식별자 응답이 올바르지 않습니다.');
  }
  const url = raw.coverImageUrl;
  if (url !== null && url !== undefined && typeof url !== 'string') {
    throw new Error('앨범 커버 응답 형식이 올바르지 않습니다.');
  }
  return {
    id: raw.albumKey,
    title: text(raw.title, '앨범 정보 없음'),
    artist: text(raw.artistName, '아티스트 정보 없음'),
    artwork: typeof url === 'string' && /^https?:\/\//.test(url) ? { uri: url } : undefined,
    tracks: [],
  };
}

function trackSummary(value: unknown): ArchiveTrackSummary {
  const raw = object(value);
  const trackId = raw.trackId;
  if (
    trackId !== null &&
    (typeof trackId !== 'number' || !Number.isSafeInteger(trackId) || trackId <= 0)
  ) {
    throw new Error('곡 식별자 응답이 올바르지 않습니다.');
  }
  const recordingId = raw.recordingId;
  if (recordingId !== null && (typeof recordingId !== 'string' || !recordingId.trim())) {
    throw new Error('Recording 식별자 응답이 올바르지 않습니다.');
  }
  if (raw.trackNumber !== null && typeof raw.trackNumber !== 'string') {
    throw new Error('트랙 번호 응답이 올바르지 않습니다.');
  }
  const discNumber = raw.discNumber === null ? null : count(raw.discNumber);
  return {
    title: text(raw.title, '곡 정보 없음'),
    trackKey: trackId === null ? (recordingId ?? undefined) : String(trackId),
    trackId,
    recordingId,
    trackNumber: raw.trackNumber,
    discNumber,
    recordCount: count(raw.recordCount),
  };
}

function records(value: unknown, albumKey: string, trackKey?: string): ArchiveRecord[] {
  const result = list(value).map((item) => {
    const raw = object(item);
    const id = count(raw.recordId);
    if (id === 0) throw new Error('기록 식별자가 올바르지 않습니다.');
    const rating = raw.rating;
    if (
      rating !== undefined &&
      rating !== null &&
      (typeof rating !== 'number' || rating < 0.5 || rating > 5 || !Number.isInteger(rating * 2))
    ) {
      throw new Error('별점 응답 형식이 올바르지 않습니다.');
    }
    if (raw.content !== undefined && raw.content !== null && typeof raw.content !== 'string') {
      throw new Error('기록 내용 응답 형식이 올바르지 않습니다.');
    }
    return {
      id: String(id),
      albumId: albumKey,
      trackId: trackKey,
      createdAt: koreanDateTime(raw.createdAt),
      rating: rating == null ? undefined : (rating as number),
      content: typeof raw.content === 'string' ? raw.content : undefined,
    };
  });
  if (new Set(result.map(({ id }) => id)).size !== result.length) {
    throw new Error('기록 식별자가 중복되었습니다.');
  }
  return result;
}

function parseAlbumDetail(value: unknown, allRecords: boolean): ArchiveAlbumDetailData {
  const raw = object(value);
  const albumInfo = album(raw.album);
  const totalRecordCount = count(raw.totalRecordCount);
  const albumRecordCount = count(raw.albumRecordCount);
  const trackRecordCount = allRecords
    ? totalRecordCount - albumRecordCount
    : count(raw.trackRecordCount);
  const albumRecords = records(raw.albumRecords, albumInfo.id);
  if (
    trackRecordCount < 0 ||
    totalRecordCount !== albumRecordCount + trackRecordCount ||
    (allRecords
      ? albumRecords.length !== albumRecordCount
      : albumRecords.length > Math.min(albumRecordCount, 3) ||
        (albumRecordCount > 0 && albumRecords.length === 0))
  ) {
    throw new Error('앨범 기록 개수가 응답 목록과 일치하지 않습니다.');
  }
  return {
    album: albumInfo,
    totalRecordCount,
    albumRecordCount,
    trackRecordCount,
    records: albumRecords,
    tracks: allRecords ? [] : list(raw.tracks).map(trackSummary),
  };
}

export function getArchiveAlbumDetail(albumKey: string, signal?: AbortSignal) {
  return requestArchiveData(
    `/api/archive/albums/${segment(albumKey)}`,
    (value) => parseAlbumDetail(value, false),
    signal,
  );
}

export function getArchiveAlbumRecords(albumKey: string, signal?: AbortSignal) {
  return requestArchiveData(
    `/api/archive/albums/${segment(albumKey)}/records`,
    (value) => parseAlbumDetail(value, true),
    signal,
  );
}

export async function getArchiveTrackDetail(
  albumKey: string,
  trackKey: string,
  signal?: AbortSignal,
): Promise<ArchiveTrackDetailData> {
  const path = `/api/archive/albums/${segment(albumKey)}`;
  const [parentAlbum, detail] = await Promise.all([
    requestArchiveData(
      path,
      (value) => {
        const raw = object(value);
        return { album: album(raw.album), tracks: list(raw.tracks).map(trackSummary) };
      },
      signal,
    ),
    requestArchiveData(
      `${path}/tracks/${segment(trackKey)}`,
      (value) => {
        const raw = object(value);
        if (typeof raw.albumKey !== 'string' || !raw.albumKey.trim()) {
          throw new Error('곡의 앨범 식별자 응답이 올바르지 않습니다.');
        }
        const responseAlbumKey = raw.albumKey;
        const recordCount = count(raw.recordCount);
        const groups = list(raw.years)
          .map((item) => {
            const group = object(item);
            const year = count(group.year);
            if (year < 1 || year > 9999) throw new Error('기록 연도가 올바르지 않습니다.');
            const data = records(group.records, responseAlbumKey, trackKey);
            if (data.some((record) => Number(record.createdAt.slice(0, 4)) !== year)) {
              throw new Error('기록 날짜와 연도 그룹이 일치하지 않습니다.');
            }
            return { year: String(year), data };
          })
          .sort((a, b) => Number(b.year) - Number(a.year));
        const all = groups.flatMap(({ data }) => data);
        if (
          all.length !== recordCount ||
          new Set(all.map(({ id }) => id)).size !== all.length ||
          new Set(groups.map(({ year }) => year)).size !== groups.length
        ) {
          throw new Error('곡 기록 개수가 응답 목록과 일치하지 않습니다.');
        }
        return {
          albumKey: responseAlbumKey,
          title: text(object(raw.track).title, '곡 정보 없음'),
          recordCount,
          groups,
        };
      },
      signal,
    ),
  ]);
  if (detail.albumKey !== parentAlbum.album.id) {
    throw new Error('곡의 앨범 식별자가 일치하지 않습니다.');
  }
  const selectedTrack = parentAlbum.tracks.find(
    (track) => track.trackKey === trackKey || track.recordingId === trackKey,
  );
  return {
    album: parentAlbum.album,
    title: detail.title,
    trackId: selectedTrack?.trackId ?? null,
    recordingId: selectedTrack?.recordingId ?? null,
    trackNumber: selectedTrack?.trackNumber ?? null,
    recordCount: detail.recordCount,
    groups: detail.groups,
  };
}
