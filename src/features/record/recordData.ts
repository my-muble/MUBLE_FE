import type { ImageSourcePropType } from 'react-native';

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
  // 최초 작성일. 수정해도 유지
  createdAt: string;
};

// 기본은 전체 공개, "나만 보기"는 선택 시에만 체크
export const EMPTY_DRAFT: RecordDraft = { rating: 0, comment: '', isPrivate: false };

// API 연동 전까지 목데이터 사용
export const DEMO_RECORDS: MyRecord[] = [
  {
    id: '1',
    mode: 'album',
    musicId: '1',
    rating: 4,
    comment: '열심히 해야 될때 이 노래 도움이 됐지,,,',
    isPrivate: true,
    createdAt: '2026.09.03',
  },
  {
    id: '2',
    mode: 'track',
    musicId: '1',
    rating: 3.5,
    comment: '',
    isPrivate: false,
    createdAt: '2026.09.03',
  },
  {
    id: '3',
    mode: 'track',
    musicId: '1',
    rating: 5,
    comment:
      '일본 여행하면서 정말 많이 들었던 노래.\n\n낯선 거리에서 이 노래를 들을 때마다 괜히\n마음이 더 몽글해졌던 것 같아.\n\n지금도 이 노래를 들으면 그때가 바로 떠오른다.',
    isPrivate: false,
    createdAt: '2026.09.03',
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

// 타인의 공개 기록 (수정 / 삭제 불가)
export type PublicRecord = {
  id: string;
  mode: MusicDetailMode;
  musicId: string;
  nickname: string;
  profileImage?: ImageSourcePropType;
  rating: number;
  comment: string;
  createdAt: string;
};

export const DEMO_PUBLIC_RECORDS: PublicRecord[] = [
  {
    id: 'other-1',
    mode: 'track',
    musicId: '1',
    nickname: 'Nickname',
    rating: 3,
    comment:
      '일본 여행하면서 정말 많이 들었던 노래.\n\n낯선 거리에서 이 노래를 들을 때마다 괜히\n마음이 더 몽글해졌던 것 같아.\n\n지금도 이 노래를 들으면 그때가 바로 떠오른다.',
    createdAt: '2026.09.03',
  },
  {
    id: 'other-2',
    mode: 'album',
    musicId: '2',
    nickname: 'Nickname',
    rating: 0,
    comment: '별점 없이 남긴 기록',
    createdAt: '2026.09.03',
  },
  {
    id: 'other-3',
    mode: 'track',
    musicId: '1',
    nickname: 'Nickname',
    rating: 4,
    comment: '',
    createdAt: '2026.09.03',
  },
];

export function getPublicRecord(id: string): PublicRecord | undefined {
  return DEMO_PUBLIC_RECORDS.find((record) => record.id === id);
}
