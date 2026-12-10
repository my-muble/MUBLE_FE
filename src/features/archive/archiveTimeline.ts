import type { ImageSource } from 'expo-image';

export type ArchiveAlbum = {
  id: string;
  artwork?: ImageSource | number;
};

export type ArchiveDay = {
  date: string;
  recordCount: number;
  albumCount: number;
  albums: readonly ArchiveAlbum[];
};

export type ArchiveTimelineData = {
  days: readonly ArchiveDay[];
  year: number;
  hasAnyRecords: boolean;
};

export type ArchiveDateDetailAlbum = ArchiveAlbum & {
  title: string;
  artist: string;
  recordCount: number;
  rating: number | null;
  preview: string | null;
  showVinyl?: boolean;
};

export type ArchiveDateDetail = {
  date: string;
  recordCount: number;
  albumCount: number;
  albums: ArchiveDateDetailAlbum[];
};

type ArchiveMonth = {
  key: string;
  title: string;
  data: ArchiveDay[];
};

export function getArchiveYears(currentYear: number) {
  return Array.from(
    { length: Math.max(0, currentYear - 2026 + 1) },
    (_, index) => currentYear - index,
  );
}

export function getArchiveMonths(days: readonly ArchiveDay[], year: number) {
  const sortedDays = days
    .filter(({ date }) => date.startsWith(`${year}-`))
    .sort((a, b) => b.date.localeCompare(a.date));
  const months = new Map<string, ArchiveMonth>();

  for (const day of sortedDays) {
    const month = day.date.slice(0, 7);
    const section = months.get(month);

    if (section) {
      section.data.push(day);
    } else {
      months.set(month, { key: month, title: `${month.replace('-', '.')}.`, data: [day] });
    }
  }

  return [...months.values()];
}
