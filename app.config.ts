import type { ConfigContext, ExpoConfig } from 'expo/config';

import { expo as appConfig } from './app.json';

export default ({ config }: ConfigContext): ExpoConfig => {
  const kakaoNativeAppKey = process.env.EXPO_PUBLIC_KAKAO_NATIVE_APP_KEY?.trim();
  const googleIosUrlScheme = process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME?.trim();

  if (googleIosUrlScheme && !googleIosUrlScheme.startsWith('com.googleusercontent.apps.')) {
    throw new Error('EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME을 확인해 주세요.');
  }

  const plugins: NonNullable<ExpoConfig['plugins']> = [...(config.plugins ?? [])];

  if (kakaoNativeAppKey) {
    plugins.push([
      '@react-native-kakao/core',
      {
        nativeAppKey: kakaoNativeAppKey,
        android: {
          authCodeHandlerActivity: true,
        },
        ios: {
          handleKakaoOpenUrl: true,
        },
      },
    ]);
  }

  if (googleIosUrlScheme) {
    plugins.push([
      '@react-native-google-signin/google-signin',
      { iosUrlScheme: googleIosUrlScheme },
    ]);
  }

  return {
    ...config,
    name: config.name ?? appConfig.name,
    slug: config.slug ?? appConfig.slug,
    plugins,
  };
};
