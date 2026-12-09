import * as SecureStore from 'expo-secure-store';

const ACCESS_TOKEN_KEY = 'accessToken';
const REFRESH_TOKEN_KEY = 'refreshToken';

type StoredTokens = {
  accessToken: string | null;
  refreshToken: string | null;
};

let tokenQueue: Promise<unknown> = Promise.resolve();

function serializeTokenOperation<T>(operation: () => Promise<T>): Promise<T> {
  const result = tokenQueue.then(operation);
  tokenQueue = result.catch(() => undefined);
  return result;
}

async function readTokens(): Promise<StoredTokens> {
  const [accessToken, refreshToken] = await Promise.all([
    SecureStore.getItemAsync(ACCESS_TOKEN_KEY),
    SecureStore.getItemAsync(REFRESH_TOKEN_KEY),
  ]);
  return { accessToken, refreshToken };
}

async function deleteTokens() {
  const results = await Promise.allSettled([
    SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
    SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
  ]);
  if (results.some((result) => result.status === 'rejected')) {
    throw new Error('저장된 로그인 정보를 삭제하지 못했습니다. 다시 시도해 주세요.');
  }
}

export const authStorage = {
  async setAccessToken(token: string) {
    await serializeTokenOperation(() => SecureStore.setItemAsync(ACCESS_TOKEN_KEY, token));
  },

  async getAccessToken() {
    return SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
  },

  async setRefreshToken(token: string) {
    await serializeTokenOperation(() => SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token));
  },

  async getRefreshToken() {
    return SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
  },

  async setTokens(accessToken: string, refreshToken: string) {
    await serializeTokenOperation(async () => {
      try {
        await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken);
        await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken);
      } catch {
        const cleanupResults = await Promise.allSettled([
          SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
          SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
        ]);

        const cleanupFailed = cleanupResults.some((result) => result.status === 'rejected');

        if (cleanupFailed) {
          throw new Error(
            '로그인 정보 저장과 정리에 실패했습니다. 앱의 안전한 저장소 상태를 확인해주세요.',
          );
        }

        throw new Error('로그인 정보를 저장하지 못했습니다. 재시도 해주세요.');
      }
    });
  },

  getTokens() {
    return serializeTokenOperation(readTokens);
  },

  clearTokens() {
    return serializeTokenOperation(deleteTokens);
  },

  clearTokensIfCurrent(expected: StoredTokens) {
    return serializeTokenOperation(async () => {
      const current = await readTokens();
      if (
        current.accessToken !== expected.accessToken ||
        current.refreshToken !== expected.refreshToken
      ) {
        return false;
      }

      await deleteTokens();
      return true;
    });
  },
};
