import React from 'react';
import { Modal } from 'react-native';
import { Spinner, YStack } from 'tamagui';
import { AppColors } from '@/shared/theme';
import { AppText, AppTextVariant } from './AppText';

export interface LoadingOverlayProps {
  visible: boolean;
  message?: string;
}

export function LoadingOverlay({ visible, message }: LoadingOverlayProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <YStack
        flex={1}
        backgroundColor={AppColors.overlay}
        alignItems="center"
        justifyContent="center"
        padding="lg"
      >
        <YStack
          backgroundColor="surface"
          padding="lg"
          borderRadius="md"
          alignItems="center"
          gap="sm"
          minWidth={140}
        >
          <Spinner size="large" color="primary" />
          {message ? (
            <AppText variant={AppTextVariant.Caption} align="center">
              {message}
            </AppText>
          ) : null}
        </YStack>
      </YStack>
    </Modal>
  );
}
