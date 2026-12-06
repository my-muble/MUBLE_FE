import type { ImageSourcePropType } from 'react-native';

import type { MusicDetailMode } from '@/features/music/musicData';

export const MAX_COMMENT_LENGTH = 500;

export type RecordDraft = {
  // 0이면 별점 없음
  rating: number;
  comment: string;
  isPrivate: boolean;
};

// GET /api/records/{recordId} 응답. 나의 기록 / 타인의 기록 공통
export type RecordDetail = RecordDraft & {
  id: string;
  mode: MusicDetailMode;
  musicId: string;
  isOwner: boolean;
  nickname: string;
  profileImage?: ImageSourcePropType;
  // 최초 작성일. 수정해도 유지
  createdAt: string;
  music: {
    title: string;
    artist: string;
    artwork?: ImageSourcePropType;
  };
};

// 기본은 전체 공개, "나만 보기"는 선택 시에만 체크
export const EMPTY_DRAFT: RecordDraft = { rating: 0, comment: '', isPrivate: false };

export function canSaveDraft({ rating, comment }: RecordDraft) {
  return rating > 0 || comment.trim().length > 0;
}

export function isSameDraft(a: RecordDraft, b: RecordDraft) {
  return a.rating === b.rating && a.comment === b.comment && a.isPrivate === b.isPrivate;
}
