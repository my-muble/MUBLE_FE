import { useEffect, useState } from 'react';
import { type ColorValue, type DimensionValue, View } from 'react-native';

import { primitiveTokens } from '@/styles';

const { unit } = primitiveTokens;

// 시안 스켈레톤 블록: neutral 50, 애니메이션 없음
export function Bone({
  width,
  height,
  radius = unit[2],
  backgroundColor = primitiveTokens.color.neutral[50],
}: {
  width: DimensionValue;
  height: number;
  radius?: number;
  backgroundColor?: ColorValue;
}) {
  return (
    <View
      style={{
        width,
        height,
        borderRadius: radius,
        backgroundColor,
      }}
    />
  );
}

// ponytail: API 연동 전 스켈레톤 확인용 지연. 연동 시 요청 로딩 상태로 교체
const DEMO_LOADING_DELAY = 800;

export function useDemoLoading() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), DEMO_LOADING_DELAY);
    return () => clearTimeout(timer);
  }, []);

  return loading;
}
