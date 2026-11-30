import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { componentTokens, primitiveTokens, typography } from '@/styles';

const { unit } = primitiveTokens;
const { modal, button } = componentTokens;

const SCRIM_COLOR = 'rgba(0, 0, 0, 0.3)';

type ConfirmModalProps = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  // 삭제처럼 되돌릴 수 없는 동작
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmModal({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = '취소',
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <View style={styles.scrim}>
        <View style={styles.modal} accessibilityViewIsModal>
          <View style={styles.content}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.message}>{message}</Text>
          </View>

          <View style={styles.footer}>
            <Pressable
              style={({ pressed }) => [
                styles.button,
                styles.cancel,
                pressed && styles.cancelPressed,
              ]}
              onPress={onCancel}
              accessibilityRole="button"
            >
              <Text style={[styles.label, styles.cancelLabel]}>{cancelLabel}</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.button,
                destructive ? styles.destructive : styles.confirm,
                pressed && !destructive && styles.confirmPressed,
                pressed && destructive && styles.pressedOpacity,
              ]}
              onPress={onConfirm}
              accessibilityRole="button"
            >
              <Text
                style={[styles.label, destructive ? styles.destructiveLabel : styles.confirmLabel]}
              >
                {confirmLabel}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: unit[20],
    backgroundColor: SCRIM_COLOR,
  },

  modal: {
    borderRadius: unit[24],
    backgroundColor: modal.background.default,
    boxShadow: '0px 2px 2px rgba(17, 17, 19, 0.03), 1px 3px 20px rgba(17, 17, 19, 0.04)',
  },

  content: {
    alignItems: 'center',
    gap: unit[8],
    paddingTop: unit[24],
    paddingBottom: unit[10],
    paddingHorizontal: unit[16],
  },

  title: {
    ...typography.title2,
    color: modal.text.title,
    textAlign: 'center',
  },

  message: {
    ...typography.body2,
    color: modal.text.body,
    textAlign: 'center',
  },

  footer: {
    flexDirection: 'row',
    gap: unit[12],
    padding: unit[16],
  },

  button: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: unit[16],
    borderRadius: unit[8],
  },

  cancel: {
    backgroundColor: button.secondary.background.default,
  },

  cancelPressed: {
    backgroundColor: button.secondary.background.pressed,
  },

  confirm: {
    backgroundColor: button.primary.background.default,
  },

  confirmPressed: {
    backgroundColor: button.primary.background.pressed,
  },

  label: {
    ...typography.label1,
    textAlign: 'center',
  },

  cancelLabel: {
    color: button.secondary.text.default,
  },

  confirmLabel: {
    color: button.primary.text.default,
  },

  destructive: {
    backgroundColor: button.destructive.background.default,
  },

  // 토큰에 destructive pressed 색이 없어 투명도로 피드백
  pressedOpacity: {
    opacity: 0.7,
  },

  destructiveLabel: {
    color: button.destructive.text.destructive,
  },
});
