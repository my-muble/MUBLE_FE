import { useEffect, useState } from 'react';
import type { ImageSourcePropType } from 'react-native';
import { getColors, type ImageColorsResult } from 'react-native-image-colors';

type LabelColors = readonly [string, string];

// 커버가 없거나 색상을 추출하지 못했을 때 사용
const DEFAULT_COLORS: LabelColors = ['#FFFFFF', '#FFFFFF'];
// 추출하는 동안과 흑백 커버에 사용
const NEUTRAL_COLORS: LabelColors = ['#C8C8C8', '#6E6E6E'];
// 시안 라벨 그라데이션(#E1DB00 → #7B7800)의 아래쪽 / 위쪽 밝기 비율
const DARKEN_RATIO = 0.55;
// 검은 레코드판에 묻히지 않는 최소 밝기 (RGB 중 가장 큰 값)
const MIN_BRIGHTNESS = 110;

const toRgb = (hex: string) => [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));

function scale(hex: string, ratio: number) {
  const channels = toRgb(hex).map((channel) =>
    Math.min(255, Math.round(channel * ratio))
      .toString(16)
      .padStart(2, '0'),
  );
  return `#${channels.join('')}`;
}

function isBlackOrWhite(hex: string) {
  const rgb = toRgb(hex);
  return Math.max(...rgb) < 23 || Math.min(...rgb) > 232;
}

function brighten(hex: string) {
  return scale(hex, Math.max(1, MIN_BRIGHTNESS / Math.max(...toRgb(hex))));
}

export function pickLabelColors(result: ImageColorsResult): LabelColors {
  // 플랫폼마다 추출 결과의 항목이 다르다. 대표색부터 순서대로
  const candidates =
    result.platform === 'ios'
      ? [result.background, result.primary, result.secondary, result.detail]
      : [result.dominant, result.vibrant, result.muted, result.darkVibrant];

  const [top, bottom] = new Set(
    candidates.filter((hex) => !isBlackOrWhite(hex)).map((hex) => brighten(hex)),
  );

  if (!top) return NEUTRAL_COLORS;
  return [top, bottom ?? scale(top, DARKEN_RATIO)];
}

export function useVinylLabelColors(artwork?: ImageSourcePropType): LabelColors {
  const uri = artwork && typeof artwork === 'object' && 'uri' in artwork ? artwork.uri : undefined;
  const [extracted, setExtracted] = useState<{ uri: string; colors: LabelColors }>();

  useEffect(() => {
    if (!uri) return;
    let cancelled = false;

    getColors(uri, { cache: true, key: uri })
      .then(pickLabelColors)
      .catch(() => DEFAULT_COLORS)
      .then((colors) => {
        if (!cancelled) setExtracted({ uri, colors });
      });

    return () => {
      cancelled = true;
    };
  }, [uri]);

  if (!uri) return DEFAULT_COLORS;
  return extracted?.uri === uri ? extracted.colors : NEUTRAL_COLORS;
}
