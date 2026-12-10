import type { ArchiveDateDetail, ArchiveTimelineData } from '../archiveTimeline';
import { requestArchiveData } from './archiveRequest';

export type ArchiveTimelineResponse = {
  year: number;
  hasAnyRecords: boolean;
  months: {
    yearMonth: string;
    days: {
      date: string;
      recordCount: number;
      albumCount: number;
      covers: { albumKey: string; coverImageUrl: string | null }[];
    }[];
  }[];
};

export type ArchiveDayResponse = {
  date: string;
  recordCount: number;
  albumCount: number;
  albums: {
    albumKey: string;
    albumId: number | null;
    title: string | null;
    artistName: string | null;
    coverImageUrl: string | null;
    recordCount: number;
    averageRating: number | null;
    contentPreview: string | null;
  }[];
};

function object(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('시간순 아카이브 응답 형식이 올바르지 않습니다.');
  }
  return value as Record<string, unknown>;
}

function list(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw new Error('시간순 기록 목록 형식이 올바르지 않습니다.');
  return value;
}

function count(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    throw new Error('시간순 기록 개수 형식이 올바르지 않습니다.');
  }
  return value;
}

function yearNumber(value: unknown): number {
  const year = count(value);
  if (year < 1 || year > 9999) throw new Error('조회 연도가 올바르지 않습니다.');
  return year;
}

export function isArchiveDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}

function date(value: unknown): string {
  if (!isArchiveDate(value)) throw new Error('기록 날짜 형식이 올바르지 않습니다.');
  return value;
}

function nullableText(value: unknown): string | null {
  if (value == null) return null;
  if (typeof value !== 'string') throw new Error('앨범 정보 형식이 올바르지 않습니다.');
  return value;
}

function albumKey(value: unknown): string {
  if (typeof value !== 'string' || !value.trim() || value === '.' || value === '..') {
    throw new Error('앨범 식별자 형식이 올바르지 않습니다.');
  }
  return value;
}

function artwork(value: unknown) {
  const url = nullableText(value);
  return url && /^https?:\/\//.test(url) ? { uri: url } : undefined;
}

function unique(values: readonly string[]) {
  if (new Set(values).size !== values.length) {
    throw new Error('시간순 아카이브 응답에 중복된 항목이 있습니다.');
  }
}

function parseTimeline(value: unknown, requestedYear?: number): ArchiveTimelineData {
  const raw = object(value);
  const year = yearNumber(raw.year);
  if (requestedYear !== undefined && year !== requestedYear) {
    throw new Error('요청한 연도와 응답 연도가 일치하지 않습니다.');
  }
  if (typeof raw.hasAnyRecords !== 'boolean') {
    throw new Error('전체 기록 유무 응답이 올바르지 않습니다.');
  }
  const months = list(raw.months).map(object);
  unique(months.map((month) => String(month.yearMonth)));
  const days = months.flatMap((month) => {
    if (
      typeof month.yearMonth !== 'string' ||
      !/^\d{4}-(0[1-9]|1[0-2])$/.test(month.yearMonth) ||
      Number(month.yearMonth.slice(0, 4)) !== year
    ) {
      throw new Error('기록의 연월 응답이 올바르지 않습니다.');
    }
    return list(month.days).map((item) => {
      const day = object(item);
      const dayDate = date(day.date);
      const recordCount = count(day.recordCount);
      const albumCount = count(day.albumCount);
      const albums = list(day.covers).map((item) => {
        const cover = object(item);
        return { id: albumKey(cover.albumKey), artwork: artwork(cover.coverImageUrl) };
      });
      unique(albums.map(({ id }) => id));
      if (
        !dayDate.startsWith(month.yearMonth as string) ||
        recordCount === 0 ||
        albumCount === 0 ||
        albums.length > Math.min(5, albumCount)
      ) {
        throw new Error('날짜별 기록 응답이 올바르지 않습니다.');
      }
      return { date: dayDate, recordCount, albumCount, albums };
    });
  });
  unique(days.map(({ date }) => date));
  if (!raw.hasAnyRecords && days.length > 0) {
    throw new Error('전체 기록 유무와 날짜 목록이 일치하지 않습니다.');
  }
  return { year, hasAnyRecords: raw.hasAnyRecords, days };
}

function parseDay(value: unknown, requestedDate: string): ArchiveDateDetail {
  const raw = object(value);
  const dayDate = date(raw.date);
  if (dayDate !== requestedDate) throw new Error('요청한 날짜와 응답 날짜가 일치하지 않습니다.');
  const recordCount = count(raw.recordCount);
  const albumCount = count(raw.albumCount);
  const albums = list(raw.albums).map((item, index) => {
    const album = object(item);
    const rating = album.averageRating;
    if (
      rating != null &&
      (typeof rating !== 'number' || !Number.isFinite(rating) || rating < 0 || rating > 5)
    ) {
      throw new Error('날짜별 앨범 평점 형식이 올바르지 않습니다.');
    }
    return {
      id: albumKey(album.albumKey),
      title: nullableText(album.title) || '앨범 정보 없음',
      artist: nullableText(album.artistName) || '아티스트 정보 없음',
      artwork: artwork(album.coverImageUrl),
      recordCount: count(album.recordCount),
      rating: rating == null ? null : (rating as number),
      preview: nullableText(album.contentPreview),
      showVinyl: index % 3 === 2,
    };
  });
  unique(albums.map(({ id }) => id));
  if (
    albumCount !== albums.length ||
    recordCount !== albums.reduce((total, album) => total + album.recordCount, 0) ||
    albums.some((album) => album.recordCount === 0)
  ) {
    throw new Error('날짜별 기록 개수가 응답 목록과 일치하지 않습니다.');
  }
  return { date: dayDate, recordCount, albumCount, albums };
}

export function getArchiveTimeline(year?: number, signal?: AbortSignal) {
  if (year !== undefined) yearNumber(year);
  return requestArchiveData(
    `/api/archive/timeline${year === undefined ? '' : `?year=${year}`}`,
    (value) => parseTimeline(value, year),
    signal,
  );
}

export function getArchiveDateDetail(day: string, signal?: AbortSignal) {
  date(day);
  return requestArchiveData(
    `/api/archive/timeline/${encodeURIComponent(day)}`,
    (value) => parseDay(value, day),
    signal,
  );
}
