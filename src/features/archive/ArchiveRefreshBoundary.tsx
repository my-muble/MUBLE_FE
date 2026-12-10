import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { componentTokens, primitiveTokens, semanticTokens, typography } from '@/styles';

const { unit } = primitiveTokens;

export default function ArchiveRefreshBoundary({
  children,
  message,
  onRetry,
}: {
  children?: ReactNode;
  message?: string;
  onRetry?: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <>
      {children}
      {message && (
        <View style={[styles.notice, { bottom: insets.bottom + unit[16] }]}>
          <Text accessibilityLiveRegion="polite" style={styles.message}>
            {message}
          </Text>
          {onRetry && (
            <Pressable accessibilityRole="button" onPress={onRetry} style={styles.button}>
              <Text style={styles.buttonLabel}>다시 시도</Text>
            </Pressable>
          )}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  notice: {
    position: 'absolute',
    left: unit[20],
    right: unit[20],
    zIndex: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: unit[12],
    padding: unit[12],
    borderRadius: unit[8],
    backgroundColor: semanticTokens.color.background.primary,
  },
  message: { ...typography.body2, flex: 1, color: componentTokens.emptyMessage.message },
  button: {
    paddingHorizontal: unit[12],
    paddingVertical: unit[10],
    borderRadius: unit[4],
    backgroundColor: componentTokens.button.primary.background.default,
  },
  buttonLabel: { ...typography.label2, color: componentTokens.button.primary.text.default },
});
