import { env } from '@/constants/env';

import { authStorage } from '@/features/auth/storage/authStorage';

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

const REQUEST_TIMEOUT_MS = 10_000;

export async function requestJson(endpoint: string, options: RequestInit) {
  const baseUrl = env.apiBaseUrl?.trim().replace(/\/+$/, '');

  if (!baseUrl?.startsWith('https://')) {
    throw new Error('서버 주소 설정을 확인해 주세요');
  }

  const controller = new AbortController();
  const externalSignal = options.signal;
  const abortRequest = () => controller.abort();
  if (externalSignal?.aborted) {
    throw new Error('요청이 취소되었습니다.');
  }
  externalSignal?.addEventListener('abort', abortRequest);
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    let response: Response;
    try {
      response = await fetch(`${baseUrl}${endpoint}`, { ...options, signal: controller.signal });
    } catch {
      throw new Error('서버에 연결하지 못했습니다. 네트워크 연결을 확인해주세요');
    }

    let body: unknown;
    try {
      body = await response.json();
    } catch {
      throw new Error('서버에서 올바른 응답을 받지 못했습니다.');
    }

    return { response, body };
  } catch (error) {
    if (externalSignal?.aborted) {
      throw new Error('요청이 취소되었습니다.');
    }
    if (controller.signal.aborted) {
      throw new Error('서버 응답 시간이 초과되었습니다.');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
    externalSignal?.removeEventListener('abort', abortRequest);
  }
}

export async function requestSocialLogin(
  provider: LoginProvider,
  socialToken: string,
): Promise<AuthTokens> {
  const endpoint = provider === 'kakao' ? '/api/auth/login/kakao' : '/api/auth/login/google';
  const requestBody =
    provider === 'kakao' ? { accessToken: socialToken } : { idToken: socialToken };

  const { response, body } = await requestJson(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(requestBody),
  });

  if (__DEV__) {
    console.debug(`[social-login] ${provider} backend HTTP ${response.status}`);
  }

  if (!response.ok) {
    throw new Error(
      getFailureMessage(body) ?? `로그인 요청에 실패했습니다. (HTTP ${response.status})`,
    );
  }

  return parseAuthTokens(body);
}

export async function requestMyProfile(
  accessToken: string,
  signal?: AbortSignal,
): Promise<{ nickname: string | null; museId: string | null }> {
  const { response, body } = await requestJson('/api/users/me', {
    signal,
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok || !isRecord(body) || body.success !== true || !isRecord(body.data)) {
    throw new Error(getFailureMessage(body) ?? '내 정보를 확인하지 못했습니다.');
  }

  const { nickname, museId } = body.data;
  if (nickname !== null && typeof nickname !== 'string') {
    throw new Error('내 정보 응답 형식이 올바르지 않습니다.');
  }

  return {
    nickname,
    museId: typeof museId === 'string' && /^MUSE-[0-9]{5}$/.test(museId) ? museId : null,
  };
}

export async function requestMyNickname(
  accessToken: string,
  signal?: AbortSignal,
): Promise<string | null> {
  const { nickname } = await requestMyProfile(accessToken, signal);
  return nickname;
}

export function isValidNickname(nickname: string): boolean {
  const normalized = nickname.trim();
  return (
    normalized.length > 0 &&
    [...normalized].length <= 50 &&
    ![...normalized].some((character) => {
      const code = character.charCodeAt(0);
      return code <= 31 || (code >= 127 && code <= 159);
    })
  );
}

export async function requestNicknameUpdate(rawNickname: string): Promise<string> {
  const nickname = rawNickname.trim();

  if (!isValidNickname(nickname)) {
    throw new Error(
      '닉네임은 공백만 사용하거나 제어 문자를 포함할 수 없으며, 1자 이상 50자 이하여야 합니다.',
    );
  }

  const accessToken = await authStorage.getAccessToken();

  if (!accessToken?.trim()) {
    throw new Error('로그인 정보가 없습니다. 다시 로그인해 주세요');
  }

  const { response, body } = await requestJson('/api/users/me/nickname', {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ nickname }),
  });

  if (!response.ok) {
    throw new Error(
      getFailureMessage(body) ?? `닉네임 저장에 실패했습니다. (HTTP${response.status})`,
    );
  }

  if (!isRecord(body) || body.success !== true || body.code !== 'SUCCESS') {
    throw new Error(getFailureMessage(body) ?? '닉네임 저장 응답이 올바르지 않습니다.');
  }

  if (!isRecord(body.data)) {
    throw new Error('닉네임 저장 결과가 누락되었습니다.');
  }

  const savedNickname = body.data.nickname;

  if (!isNonEmptyString(savedNickname) || !isValidNickname(savedNickname)) {
    throw new Error('서버에서 유효한 닉네임을 반환하지 않았습니다.');
  }

  return savedNickname;
}
