import { env } from '@/constants/env';

import type { AuthTokens, SocialProvider } from '../types';

type LoginProvider = Exclude<SocialProvider, 'apple'>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function getFailureMessage(value: unknown): string | null {
  if (!isRecord(value)) {
    return null;
  }

  if (isNonEmptyString(value.message)) {
    return value.message;
  }

  return null;
}

function parseAuthTokens(value: unknown): AuthTokens {
  if (!isRecord(value)) {
    throw new Error('로그인 서버 응답 형식이 올바르지 않아.');
  }

  if (value.success !== true || value.code !== 'SUCCESS') {
    throw new Error(getFailureMessage(value) ?? '로그인에 실패했어.');
  }

  if (!isRecord(value.data)) {
    throw new Error('로그인 결과에 사용자 정보가 없어.');
  }

  const { userId, accessToken, refreshToken, tokenType } = value.data;

  if (
    typeof userId !== 'number' ||
    !Number.isSafeInteger(userId) ||
    userId <= 0 ||
    !isNonEmptyString(accessToken) ||
    !isNonEmptyString(refreshToken) ||
    tokenType !== 'Bearer'
  ) {
    throw new Error('로그인 결과에 필요한 인증 정보가 누락됐어.');
  }

  return {
    accessToken,
    refreshToken,
  };
}

export async function requestSocialLogin(
  provider: LoginProvider,
  socialToken: string,
): Promise<AuthTokens> {
  const baseUrl = env.apiBaseUrl?.trim().replace(/\/+$/, '');

  if (!baseUrl?.startsWith('https://')) {
    throw new Error('서버 주소 설정을 확인해 주세요');
  }

  const endpoint = provider === 'kakao' ? '/api/auth/login/kakao' : '/api/auth/login/google';

  const requestBody =
    provider === 'kakao' ? { accessToken: socialToken } : { idToken: socialToken };

  let response: Response;

  try {
    response = await fetch(`${baseUrl}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });
  } catch {
    throw new Error('서버에 연결하지 못했습니다. 네트워크 연결을 확인해주세요');
  }

  if (__DEV__) {
    console.debug(`[social-login] ${provider} backend HTTP ${response.status}`);
  }

  let responseBody: unknown;

  try {
    responseBody = await response.json();
  } catch {
    throw new Error('서버에서 올바른 응답을 받지 못했습니다.');
  }

  if (!response.ok) {
    const message = getFailureMessage(responseBody);

    throw new Error(message ?? `로그인 요청에 실패했습니다. (HTTP ${response.status})`);
  }

  if (isRecord(responseBody) && responseBody.success === false) {
    throw new Error(getFailureMessage(responseBody) ?? '로그인에 실패했어.');
  }

  return parseAuthTokens(responseBody);
}
