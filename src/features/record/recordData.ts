import type { MusicDetailMode } from '@/features/music/musicData';

export const MAX_COMMENT_LENGTH = 500;

export type RecordDraft = {
  // 0이면 별점 없음
  rating: number;
  comment: string;
  isPrivate: boolean;
};

export type MyRecord = RecordDraft & {
  id: string;
  mode: MusicDetailMode;
  musicId: string;
};

// 기본은 전체 공개, "나만 보기"는 선택 시에만 체크
export const EMPTY_DRAFT: RecordDraft = { rating: 0, comment: '', isPrivate: false };

// API 연동 전까지 목데이터 사용
const DEMO_RECORDS: MyRecord[] = [
  {
    id: '1',
    mode: 'album',
    musicId: '1',
    rating: 4,
    comment: '열심히 해야 될때 이 노래 도움이 됐지,,,',
    isPrivate: true,
  },
  {
    id: '2',
    mode: 'track',
    musicId: '1',
    rating: 3.5,
    comment: '',
    isPrivate: false,
  },
];

export function getMyRecord(id: string): MyRecord | undefined {
  return DEMO_RECORDS.find((record) => record.id === id);
}

export function canSaveDraft({ rating, comment }: RecordDraft) {
  return rating > 0 || comment.trim().length > 0;
}

export function isSameDraft(a: RecordDraft, b: RecordDraft) {
  return a.rating === b.rating && a.comment === b.comment && a.isPrivate === b.isPrivate;
}
