import { StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { componentTokens, primitiveTokens, typography } from '@/styles';

import { CheckCircleIcon } from './icons';

const { unit } = primitiveTokens;
const { toast } = componentTokens;

// 위치는 화면마다 다르므로 호출하는 쪽에서 style로 지정한다.
export function Toast({ message, style }: { message: string; style?: StyleProp<ViewStyle> }) {
  return (
    <Animated.View
      entering={FadeIn}
      exiting={FadeOut}
      style={[styles.toast, style]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <CheckCircleIcon />
      <Text style={styles.message}>{message}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: unit[8],
    padding: unit[16],
    borderRadius: unit[8],
    backgroundColor: toast.background.default,
  },

  message: {
    ...typography.label1,
    color: toast.text.title,
  },
});
