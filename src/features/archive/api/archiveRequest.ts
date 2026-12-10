import { env } from '@/constants/env';
import { authStorage } from '@/features/auth/storage/authStorage';

const REQUEST_TIMEOUT_MS = 30_000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function getErrorMessage(value: unknown): string | null {
  return isRecord(value) && isText(value.message) ? value.message : null;
}

export async function requestArchiveData<T>(
  endpoint: string,
  parseData: (value: unknown) => T,
  externalSignal?: AbortSignal,
): Promise<T> {
  const baseUrl = env.apiBaseUrl?.trim().replace(/\/+$/, '');
  if (!baseUrl?.startsWith('https://')) {
    throw new Error('서버 주소 설정을 확인해 주세요.');
  }
  if (externalSignal?.aborted) throw new Error('요청이 취소되었습니다.');

  const controller = new AbortController();
  const onAbort = () => controller.abort();
  externalSignal?.addEventListener('abort', onAbort);
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const accessToken = await authStorage.getAccessToken();
    if (externalSignal?.aborted) throw new Error('요청이 취소되었습니다.');
    if (controller.signal.aborted) throw new Error('서버 응답 시간이 초과되었습니다.');
    if (!accessToken?.trim()) {
      throw new Error('로그인 정보가 없습니다. 다시 로그인해 주세요.');
    }

    let response: Response;
    try {
      response = await fetch(`${baseUrl}${endpoint}`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: controller.signal,
      });
    } catch {
      if (externalSignal?.aborted) throw new Error('요청이 취소되었습니다.');
      if (controller.signal.aborted) throw new Error('서버 응답 시간이 초과되었습니다.');
      throw new Error('네트워크 연결에 실패했습니다.');
    }

    let body: unknown;
    try {
      body = await response.json();
    } catch {
      if (externalSignal?.aborted) throw new Error('요청이 취소되었습니다.');
      if (controller.signal.aborted) throw new Error('서버 응답 시간이 초과되었습니다.');
      throw new Error('서버에서 올바른 JSON 응답을 받지 못했습니다.');
    }

    if (externalSignal?.aborted) throw new Error('요청이 취소되었습니다.');
    if (controller.signal.aborted) throw new Error('서버 응답 시간이 초과되었습니다.');
    if (!response.ok) {
      throw new Error(
        getErrorMessage(body) ?? `아카이브 조회에 실패했습니다. (HTTP ${response.status})`,
      );
    }
    if (!isRecord(body) || body.success !== true || body.code !== 'SUCCESS') {
      throw new Error(getErrorMessage(body) ?? '아카이브 API 응답 형식이 올바르지 않습니다.');
    }

    return parseData(body.data);
  } finally {
    clearTimeout(timeout);
    externalSignal?.removeEventListener('abort', onAbort);
  }
}
