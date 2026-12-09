import { useRef } from 'react';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';

import { StarIcon } from '@/components/common/icons';
import { primitiveTokens } from '@/styles';

const { unit } = primitiveTokens;

const STAR_COUNT = 5;
const STAR_SIZE = unit[32];
const STAR_GAP = unit[4];
const STEP = 0.5;

// 터치 x좌표 → 0.5 단위 별점 (별 왼쪽 절반 = .5, 오른쪽 절반 = 1)
export function ratingAt(x: number) {
  const index = Math.floor(x / (STAR_SIZE + STAR_GAP));
  const offset = x - index * (STAR_SIZE + STAR_GAP);
  const value = index + (offset < STAR_SIZE / 2 ? STEP : 1);
  return Math.min(STAR_COUNT, Math.max(STEP, value));
}

function Star({ fill, size }: { fill: number; size: number }) {
  return (
    <View style={{ width: size, height: size }}>
      <StarIcon size={size} filled={fill === 1} />
      {fill === STEP && (
        <View style={[styles.half, { width: size / 2, height: size }]}>
          <StarIcon size={size} filled />
        </View>
      )}
    </View>
  );
}

// 0.5 단위 별점 표시 (입력 없음)
export function RatingStars({ value, size, gap }: { value: number; size: number; gap: number }) {
  return (
    <View style={[styles.stars, { gap }]}>
      {Array.from({ length: STAR_COUNT }, (_, index) => (
        <Star key={index} size={size} fill={Math.min(1, Math.max(0, value - index))} />
      ))}
    </View>
  );
}

type RatingInputProps = {
  value: number;
  onChange: (value: number) => void;
};

export function RatingInput({ value, onChange }: RatingInputProps) {
  const gesture = useRef({ startValue: 0, moved: false });

  const update = (event: GestureResponderEvent) => {
    const next = ratingAt(event.nativeEvent.locationX);
    if (next !== value) onChange(next);
    return next;
  };

  return (
    <View
      style={styles.row}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderGrant={(event) => {
        gesture.current = { startValue: value, moved: false };
        update(event);
      }}
      onResponderMove={(event) => {
        gesture.current.moved = true;
        update(event);
      }}
      onResponderRelease={(event) => {
        // 같은 별점을 다시 탭하면 별점 해제 (코멘트만 남기는 기록 허용)
        const { startValue, moved } = gesture.current;
        if (!moved && ratingAt(event.nativeEvent.locationX) === startValue) onChange(0);
      }}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="별점"
      accessibilityValue={{ min: 0, max: STAR_COUNT, now: value, text: `${value}점` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={({ nativeEvent }) => {
        const delta = nativeEvent.actionName === 'increment' ? STEP : -STEP;
        onChange(Math.min(STAR_COUNT, Math.max(0, value + delta)));
      }}
    >
      <View pointerEvents="none">
        <RatingStars value={value} size={STAR_SIZE} gap={STAR_GAP} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    alignSelf: 'center',
  },

  stars: {
    flexDirection: 'row',
  },

  half: {
    position: 'absolute',
    top: 0,
    left: 0,
    overflow: 'hidden',
  },
});
