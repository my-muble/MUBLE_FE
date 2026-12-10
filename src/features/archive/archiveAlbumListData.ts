import type { ArchiveRecordAlbum } from './archiveRecords';

export type ArchiveAlbumListItem = Pick<
  ArchiveRecordAlbum,
  'id' | 'title' | 'artist' | 'artwork'
> & {
  recordCount: number;
  latestRecordAt?: string;
  showVinyl: boolean;
};
