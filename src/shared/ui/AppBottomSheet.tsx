import React from 'react';
import { Modal, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { YStack } from 'tamagui';
import { AppColors } from '@/shared/theme';
import { AppText, AppTextVariant } from './AppText';

export interface AppBottomSheetProps {
  visible: boolean;
  title?: string;
  onClose: () => void;
  children: React.ReactNode;
}

/**
 * Lightweight Bottom Sheet adapter.
 * Swap internal implementation with `@gorhom/bottom-sheet` in this single file when gesture snap points are needed.
 */
export function AppBottomSheet({ visible, title, onClose, children }: AppBottomSheetProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <YStack flex={1} justifyContent="flex-end" backgroundColor={AppColors.overlay}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Close sheet" />
        <YStack
          backgroundColor="background"
          borderTopLeftRadius="lg"
          borderTopRightRadius="lg"
          borderTopWidth={1}
          borderColor="borderColor"
          padding="md"
          gap="md"
        >
          <SafeAreaView edges={['bottom']}>
            <YStack gap="md">
              <YStack alignItems="center">
                <YStack width={40} height={4} borderRadius="full" backgroundColor="borderColor" />
              </YStack>
              {title ? <AppText variant={AppTextVariant.H2}>{title}</AppText> : null}
              {children}
            </YStack>
          </SafeAreaView>
        </YStack>
      </YStack>
    </Modal>
  );
}
