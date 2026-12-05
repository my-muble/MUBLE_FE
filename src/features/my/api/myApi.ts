import { requestJson } from '@/features/auth/api/socialLoginApi';
import { authStorage } from '@/features/auth/storage/authStorage';

import type { MyStatistics } from '../myData';

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function parseStatistics(value: unknown): MyStatistics {
  if (!isObject(value)) {
    throw new Error('기록 통계 응답 형식이 올바르지 않습니다.');
  }

  const {
    totalRecordCount,
    albumRecordCount,
    trackRecordCount,
    ratedRecordCount,
    averageRating,
    ratingDistribution,
  } = value;

  if (
    !isCount(totalRecordCount) ||
    !isCount(albumRecordCount) ||
    !isCount(trackRecordCount) ||
    !isCount(ratedRecordCount) ||
    typeof averageRating !== 'number' ||
    !Number.isFinite(averageRating) ||
    averageRating < 0 ||
    averageRating > 5 ||
    !Array.isArray(ratingDistribution) ||
    ratingDistribution.length !== 10
  ) {
    throw new Error('기록 통계 응답 형식이 올바르지 않습니다.');
  }

  return {
    totalRecords: totalRecordCount,
    albumRecords: albumRecordCount,
    songRecords: trackRecordCount,
    ratedRecords: ratedRecordCount,
    averageRating,
    distribution: ratingDistribution.map((bin: unknown, index) => {
      if (!isObject(bin) || bin.rating !== (index + 1) / 2 || !isCount(bin.count)) {
        throw new Error('별점 분포 응답 형식이 올바르지 않습니다.');
      }

      return { score: bin.rating, count: bin.count };
    }),
  };
}

export async function getMyRecordStats(
  month?: string,
  signal?: AbortSignal,
): Promise<MyStatistics> {
  const token = await authStorage.getAccessToken();
  if (!token?.trim()) throw new Error('로그인 정보가 없습니다.');

  const query = month ? `?month=${encodeURIComponent(month)}` : '';
  const { response, body } = await requestJson(`/api/users/me/record-stats${query}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  });

  if (!response.ok || !isObject(body) || body.success !== true || body.code !== 'SUCCESS') {
    throw new Error('기록 통계를 불러오지 못했습니다.');
  }

  return parseStatistics(body.data);
}

async function revokeMySession({
  accessToken,
  refreshToken,
}: Awaited<ReturnType<typeof authStorage.getTokens>>) {
  if (!accessToken?.trim() || !refreshToken?.trim()) return;

  const { response, body } = await requestJson('/api/auth/logout', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ refreshToken }),
  });

  if (response.status === 401) return;
  if (
    !response.ok ||
    !isObject(body) ||
    body.success !== true ||
    body.code !== 'SUCCESS' ||
    body.data !== null
  ) {
    throw new Error('로그아웃에 실패했습니다. 다시 시도해 주세요.');
  }
}

let logoutInProgress = false;

export async function logoutMySession(): Promise<boolean> {
  if (logoutInProgress) return false;
  logoutInProgress = true;

  try {
    const tokens = await authStorage.getTokens();
    await revokeMySession(tokens);
    return await authStorage.clearTokensIfCurrent(tokens);
  } finally {
    logoutInProgress = false;
  }
}
