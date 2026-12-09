import { useSyncExternalStore } from 'react';

export type RatingBin = {
  score: number;
  count: number;
};

export type MyStatistics = {
  totalRecords: number;
  albumRecords: number;
  songRecords: number;
  ratedRecords: number;
  averageRating: number;
  distribution: RatingBin[];
};

export type MyProfile = {
  nickname: string;
  museId: string | null;
  photoUri: string | null;
};

let sessionGeneration = 0;
let nicknameRevision = 0;
let nicknameSaveId = 0;

let profile: MyProfile = {
  nickname: '',
  museId: null,
  photoUri: null,
};

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

function notify() {
  listeners.forEach((listener) => listener());
}

export function getMySessionGeneration() {
  return sessionGeneration;
}

export function getMyProfileSnapshot() {
  return profile;
}

export function useMyProfile() {
  return useSyncExternalStore(subscribe, getMyProfileSnapshot, getMyProfileSnapshot);
}

export function getNicknameRevision() {
  return nicknameRevision;
}

export function beginNicknameSave() {
  nicknameSaveId += 1;
  return nicknameSaveId;
}

export function isLatestNicknameSave(saveId: number) {
  return saveId === nicknameSaveId;
}

export function setMyNickname(nickname: string | null) {
  nicknameRevision += 1;
  profile = { ...profile, nickname: nickname ?? '' };
  notify();
}

export function applyMyProfile(
  data: { nickname: string | null; museId: string | null },
  requestedNicknameRevision: number,
) {
  profile = { ...profile, museId: data.museId };

  if (requestedNicknameRevision === nicknameRevision) {
    setMyNickname(data.nickname);
    return;
  }

  notify();
}

export function updateMyNickname(nickname: string) {
  const value = nickname.trim();
  if (value) setMyNickname(value);
}

export function updateMyPhoto(photoUri: string | null) {
  profile = { ...profile, photoUri };
  notify();
}

export function resetMyProfile() {
  sessionGeneration += 1;
  profile = {
    nickname: '',
    museId: null,
    photoUri: null,
  };
  notify();
}
