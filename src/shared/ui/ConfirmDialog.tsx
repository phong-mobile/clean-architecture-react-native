import React from 'react';
import { Modal } from 'react-native';
import { XStack, YStack } from 'tamagui';
import { AppColors } from '@/shared/theme';
import { AppButton, AppButtonVariant } from './AppButton';
import { AppText, AppTextVariant } from './AppText';

export interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel,
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <YStack
        flex={1}
        backgroundColor={AppColors.overlay}
        alignItems="center"
        justifyContent="center"
        padding="lg"
      >
        <YStack
          width="100%"
          maxWidth={360}
          backgroundColor="background"
          borderRadius="lg"
          borderWidth={1}
          borderColor="borderColor"
          padding="lg"
          gap="md"
        >
          <AppText variant={AppTextVariant.H2}>{title}</AppText>
          {message ? <AppText variant={AppTextVariant.Body}>{message}</AppText> : null}
          <XStack gap="sm" justifyContent="flex-end">
            <YStack flex={1}>
              <AppButton variant={AppButtonVariant.Outline} disabled={loading} onPress={onCancel}>
                {cancelLabel}
              </AppButton>
            </YStack>
            <YStack flex={1}>
              <AppButton
                variant={destructive ? AppButtonVariant.Danger : AppButtonVariant.Primary}
                loading={loading}
                onPress={onConfirm}
              >
                {confirmLabel}
              </AppButton>
            </YStack>
          </XStack>
        </YStack>
      </YStack>
    </Modal>
  );
}
