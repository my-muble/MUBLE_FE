import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { componentTokens, primitiveTokens, typography } from '@/styles';

const { unit } = primitiveTokens;

export default function ArchiveAlbumsStatus({
  message,
  onRetry,
  loadingMessage = '앨범을 불러오고 있어요.',
}: {
  message?: string;
  onRetry?: () => void;
  loadingMessage?: string;
}) {
  return (
    <View style={styles.container} accessibilityLiveRegion="polite">
      {message ? (
        <>
          <Text style={styles.message}>{message}</Text>
          {onRetry && (
            <Pressable accessibilityRole="button" onPress={onRetry} style={styles.button}>
              <Text style={styles.buttonLabel}>다시 시도</Text>
            </Pressable>
          )}
        </>
      ) : (
        <>
          <ActivityIndicator accessibilityLabel={loadingMessage} />
          <Text style={styles.message}>{loadingMessage}</Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: unit[16],
    padding: unit[20],
  },
  message: {
    ...typography.body2,
    color: componentTokens.emptyMessage.message,
    textAlign: 'center',
  },
  button: {
    paddingHorizontal: unit[16],
    paddingVertical: unit[10],
    borderRadius: unit[4],
    backgroundColor: componentTokens.button.primary.background.default,
  },
  buttonLabel: { ...typography.label2, color: componentTokens.button.primary.text.default },
});
