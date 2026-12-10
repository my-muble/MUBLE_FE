import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { componentTokens, primitiveTokens } from '@/styles';

import ArchiveAlbumsStatus from './ArchiveAlbumsStatus';

const { unit } = primitiveTokens;

export default function ArchiveDetailStatus({
  message,
  onRetry,
  onBack,
}: {
  message?: string;
  onRetry?: () => void;
  onBack: () => void;
}) {
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="뒤로가기"
          onPress={onBack}
          style={styles.back}
        >
          <Image source={require('@/assets/archive/date-back.svg')} style={styles.icon} />
        </Pressable>
      </View>
      <ArchiveAlbumsStatus
        message={message}
        onRetry={onRetry}
        loadingMessage="기록을 불러오고 있어요."
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: componentTokens.topBar.background.default },
  header: { height: unit[64], paddingTop: unit[20], paddingLeft: unit[20] },
  back: { width: unit[32], height: unit[32], justifyContent: 'center', alignItems: 'center' },
  icon: { width: unit[24], height: unit[24] },
});
