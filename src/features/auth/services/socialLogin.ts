import { Platform } from 'react-native';

import { env } from '@/constants/env';

import { requestSocialLogin } from '../api/socialLoginApi';
import { authStorage } from '../storage/authStorage';
import type { SocialProvider } from '../types';

export type LoginProvider = Exclude<SocialProvider, 'apple'>;

async function getGoogleToken() {
  const webClientId = env.google.webClientId?.trim();
  const iosClientId = env.google.iosClientId?.trim();

  if (
    !webClientId ||
    (Platform.OS === 'ios' && (!iosClientId || !env.google.iosUrlScheme?.trim()))
  ) {
    throw new Error('Google 로그인 설정을 확인해 주세요.');
  }

  const { GoogleSignin, isSuccessResponse } =
    await import('@react-native-google-signin/google-signin');
  GoogleSignin.configure({ webClientId, iosClientId });

  if (Platform.OS === 'android') {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  }

  const result = await GoogleSignin.signIn();

  if (!isSuccessResponse(result)) {
    return null;
  }

  if (!result.data.idToken) {
    throw new Error('Google 인증 정보를 받지 못했어요.');
  }

  return result.data.idToken;
}

async function getKakaoToken() {
  const nativeAppKey = env.kakao.nativeAppKey?.trim();

  if (!nativeAppKey) {
    throw new Error('카카오 로그인 설정을 확인해 주세요.');
  }

  const { initializeKakaoSDK } = await import('@react-native-kakao/core');
  await initializeKakaoSDK(nativeAppKey);

  const { login } = await import('@react-native-kakao/user');
  const result = await login();

  if (!result.accessToken) {
    throw new Error('카카오 인증 정보를 받지 못했어요.');
  }

  return result.accessToken;
}

export async function loginWithSocialProvider(provider: LoginProvider): Promise<boolean> {
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') {
    throw new Error('소셜 로그인은 iOS 또는 Android 앱에서 이용해 주세요.');
  }

  let stage = 'provider';

  try {
    const socialToken = await (provider === 'google' ? getGoogleToken() : getKakaoToken());

    if (!socialToken) {
      return false;
    }

    stage = 'backend';
    const { accessToken, refreshToken } = await requestSocialLogin(provider, socialToken);
    stage = 'token-storage';
    await authStorage.setTokens(accessToken, refreshToken);
    return true;
  } catch (error) {
    if (__DEV__) {
      const code = error instanceof Object && 'code' in error ? error.code : undefined;
      const safeCode =
        typeof code === 'string' && /^[a-zA-Z0-9_-]{1,32}$/.test(code) ? code : 'unknown';
      console.warn(`[social-login] ${provider} failed at ${stage} (code: ${safeCode})`);
    }
    throw error;
  }
}
