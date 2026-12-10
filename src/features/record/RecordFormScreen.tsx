import { BlurTargetView, BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  BackHandler,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ConfirmModal } from '@/components/common/ConfirmModal';
import { CheckboxIcon } from '@/components/common/icons';
import { Toast } from '@/components/common/Toast';
import { createRecord, updateRecord } from '@/features/music/api/musicApi';
import { Artwork, BackButton, goBack } from '@/features/music/MusicDetailScreen';
import { useMusicDetail, type MusicDetailMode } from '@/features/music/musicData';
import {
  componentTokens,
  primitiveTokens,
  semanticTokens,
  typography,
  withOpacity,
} from '@/styles';

import { RatingInput } from './RatingInput';
import {
  canSaveDraft,
  EMPTY_DRAFT,
  isSameDraft,
  MAX_COMMENT_LENGTH,
  type RecordDraft,
} from './recordData';

const { unit } = primitiveTokens;
const { color } = semanticTokens;
const { textField, checkboxItem, button } = componentTokens;

const SCREEN_BACKGROUND = color.background.secondary;
const TOP_BAR_HEIGHT = unit[64];
// 시안: FixedTopArea(108) 아래 ScrollContent 시작(114)
const CONTENT_TOP_OFFSET = unit[6];
const FOOTER_BUTTON_HEIGHT = unit[56];
const TOAST_GAP = unit[8];
// 시안 FixedFooterArea: backdrop-blur 6px + 흰색 0→80% 그라데이션
const FOOTER_BLUR_INTENSITY = 24;
// 시안 주석: ScrollContent와 FixedFooterArea 사이 빈 공간은 48px로 통일
const FOOTER_GAP = unit[48];
const COMMENT_FIELD_HEIGHT = 150;
// ponytail: 토스트를 보여준 뒤 이전 화면으로 이동. 전역 토스트가 생기면 즉시 이동 + 이전 화면에서 표시로 교체
const TOAST_DURATION = 1200;

type RecordFormScreenProps = {
  mode: MusicDetailMode;
  musicId: string;
  // 있으면 수정 모드
  edit?: { recordId: string; draft: RecordDraft };
};

// 작성 요청 중복 방지용 키. 보안용이 아니라 요청 구분용이라 Math.random으로 충분
function createIdempotencyKey() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export default function RecordFormScreen({ mode, musicId, edit }: RecordFormScreenProps) {
  const insets = useSafeAreaInsets();
  const { data: detail } = useMusicDetail(mode, musicId);
  const initialDraft = edit?.draft;
  const isEdit = initialDraft !== undefined;

  const [draft, setDraft] = useState(initialDraft ?? EMPTY_DRAFT);
  const [toastMessage, setToastMessage] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  // 같은 내용으로 재시도하면 같은 키, 내용이 바뀌면 새 키 (서버가 같은 키 + 다른 내용을 409로 거부)
  const idempotencyKey = useRef('');
  const [leaveModalVisible, setLeaveModalVisible] = useState(false);
  const leaveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const blurTarget = useRef<View>(null);

  const isSaving = submitting || toastMessage !== undefined;
  const hasChanges = isEdit && !isSameDraft(draft, initialDraft);
  const canSubmit = canSaveDraft(draft) && (!isEdit || hasChanges) && !isSaving;
  const confirmLeave = hasChanges && !isSaving;
  // 저장이 끝나면 화면이 스스로 닫히므로, 그 전에 나가면 뒤로가기가 두 번 일어난다
  const blockLeave = confirmLeave || isSaving;

  const topAreaHeight = insets.top + TOP_BAR_HEIGHT;
  const footerHeight = FOOTER_BUTTON_HEIGHT + unit[10] * 2 + insets.bottom;

  const update = (patch: Partial<RecordDraft>) => {
    idempotencyKey.current = '';
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const handleBack = () => {
    if (isSaving) return;
    if (confirmLeave) setLeaveModalVisible(true);
    else goBack();
  };

  useEffect(() => {
    if (!blockLeave) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (confirmLeave) setLeaveModalVisible(true);
      return true;
    });
    return () => subscription.remove();
  }, [blockLeave, confirmLeave]);

  useEffect(() => () => clearTimeout(leaveTimer.current), []);

  const handleSubmit = async () => {
    if (isSaving) return;
    setSubmitting(true);

    try {
      if (edit) {
        await updateRecord(edit.recordId, draft);
      } else {
        idempotencyKey.current ||= createIdempotencyKey();
        await createRecord(musicId, draft, idempotencyKey.current);
      }
      setToastMessage(isEdit ? '기록이 수정되었어요.' : '기록이 저장되었어요.');
      leaveTimer.current = setTimeout(goBack, TOAST_DURATION);
    } catch (cause) {
      Alert.alert(
        isEdit ? '기록을 수정하지 못했어요' : '기록을 저장하지 못했어요',
        cause instanceof Error ? cause.message : undefined,
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior="padding">
      <StatusBar style="dark" />
      {/* 수정 중에는 iOS 스와이프 뒤로가기를 막고 나가기 확인 모달로 유도. 저장 중에는 나갈 수 없음 */}
      <Stack.Screen options={{ gestureEnabled: !blockLeave }} />

      <BlurTargetView ref={blurTarget} style={styles.screen}>
        <ScrollView
          contentContainerStyle={{
            paddingTop: topAreaHeight + CONTENT_TOP_OFFSET,
            paddingBottom: footerHeight + FOOTER_GAP,
          }}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Artwork artwork={detail?.artwork} showLyrics={false} />
            <View style={styles.info}>
              <Text style={styles.title}>{detail?.title}</Text>
              <Text style={styles.artist} numberOfLines={1}>
                {detail?.artist}
              </Text>
            </View>
          </View>

          <View style={styles.ratingField}>
            <RatingInput value={draft.rating} onChange={(rating) => update({ rating })} />
          </View>

          <View style={styles.area} />

          <View style={styles.form}>
            <Text style={styles.formLabel}>
              {mode === 'album' ? '앨범 기록 작성' : '곡 기록 작성'}
            </Text>
            <View style={styles.commentField}>
              <TextInput
                style={styles.commentInput}
                value={draft.comment}
                onChangeText={(comment) => update({ comment })}
                placeholder="자유롭게 기록해보세요."
                placeholderTextColor={textField.text.placeholder}
                maxLength={MAX_COMMENT_LENGTH}
                multiline
                textAlignVertical="top"
                accessibilityLabel="기록 내용"
              />
              <Text style={styles.commentCount}>
                {`${draft.comment.length}/${MAX_COMMENT_LENGTH}`}
              </Text>
            </View>
          </View>

          <Pressable
            style={styles.checkboxItem}
            onPress={() => update({ isPrivate: !draft.isPrivate })}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: draft.isPrivate }}
          >
            <CheckboxIcon checked={draft.isPrivate} />
            <Text style={styles.checkboxLabel}>나만 보기</Text>
          </Pressable>
        </ScrollView>
      </BlurTargetView>

      <LinearGradient
        colors={[SCREEN_BACKGROUND, withOpacity(SCREEN_BACKGROUND, 0)]}
        style={[styles.topArea, { height: topAreaHeight, paddingTop: insets.top + unit[20] }]}
      >
        <BackButton onPress={handleBack} />
      </LinearGradient>

      <View style={[styles.footer, { paddingBottom: insets.bottom + unit[10] }]}>
        <BlurView
          blurTarget={blurTarget}
          blurMethod="dimezisBlurView"
          intensity={FOOTER_BLUR_INTENSITY}
          tint="light"
          style={StyleSheet.absoluteFill}
        />
        <LinearGradient
          colors={[withOpacity(SCREEN_BACKGROUND, 0), withOpacity(SCREEN_BACKGROUND, 0.8)]}
          style={StyleSheet.absoluteFill}
        />
        <Pressable
          style={({ pressed }) => [
            styles.submitButton,
            pressed && styles.submitButtonPressed,
            !canSubmit && styles.submitButtonDisabled,
          ]}
          onPress={() => void handleSubmit()}
          disabled={!canSubmit}
          accessibilityRole="button"
          accessibilityState={{ disabled: !canSubmit }}
        >
          <Text style={[styles.submitLabel, !canSubmit && styles.submitLabelDisabled]}>
            {isEdit ? '수정완료' : '저장하기'}
          </Text>
        </Pressable>
      </View>

      {/* 시안: 토스트는 FixedFooterArea 바로 위 8px */}
      {toastMessage && (
        <Toast
          message={toastMessage}
          style={[styles.toast, { bottom: footerHeight + TOAST_GAP }]}
        />
      )}

      <ConfirmModal
        visible={leaveModalVisible}
        title="수정한 내용을 저장하지 않고 나갈까요?"
        message="저장하지 않은 변경사항은 사라집니다."
        confirmLabel="나가기"
        onCancel={() => setLeaveModalVisible(false)}
        onConfirm={() => {
          setLeaveModalVisible(false);
          goBack();
        }}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: SCREEN_BACKGROUND,
  },

  topArea: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: unit[20],
    pointerEvents: 'box-none',
  },

  header: {
    alignItems: 'center',
    gap: unit[16],
    paddingHorizontal: 66,
    paddingVertical: unit[10],
  },

  info: {
    alignSelf: 'stretch',
    gap: unit[4],
  },

  title: {
    ...typography.head2,
    color: color.text.primary,
    textAlign: 'center',
  },

  artist: {
    ...typography.body2,
    color: color.text.secondary,
    textAlign: 'center',
  },

  ratingField: {
    paddingHorizontal: unit[20],
    paddingVertical: unit[8],
  },

  area: {
    height: unit[24],
  },

  form: {
    gap: unit[8],
    paddingHorizontal: unit[20],
    paddingVertical: unit[10],
  },

  formLabel: {
    ...typography.title1,
    color: textField.text.value,
    paddingHorizontal: unit[2],
  },

  commentField: {
    height: COMMENT_FIELD_HEIGHT,
    paddingHorizontal: unit[16],
    paddingVertical: unit[14],
    borderRadius: unit[8],
    backgroundColor: textField.background.default,
  },

  commentInput: {
    ...typography.body1,
    flex: 1,
    padding: 0,
    color: textField.text.value,
  },

  commentCount: {
    ...typography.body2,
    color: textField.text.placeholder,
    textAlign: 'right',
  },

  checkboxItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: unit[8],
    paddingHorizontal: unit[20],
    paddingVertical: unit[12],
  },

  checkboxLabel: {
    ...typography.body2,
    flex: 1,
    color: checkboxItem.text.title,
  },

  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: unit[20],
    paddingTop: unit[10],
    overflow: 'hidden',
  },

  toast: {
    position: 'absolute',
    left: unit[20],
    right: unit[20],
  },

  submitButton: {
    height: FOOTER_BUTTON_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: unit[8],
    backgroundColor: button.primary.background.default,
  },

  submitButtonPressed: {
    backgroundColor: button.primary.background.pressed,
  },

  submitButtonDisabled: {
    backgroundColor: button.primary.background.disabled,
  },

  submitLabel: {
    ...typography.label1,
    color: button.primary.text.default,
  },

  submitLabelDisabled: {
    color: button.primary.text.disabled,
  },
});
