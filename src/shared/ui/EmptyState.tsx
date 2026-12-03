import React from 'react';
import { YStack } from 'tamagui';
import { AppButton, AppButtonVariant } from './AppButton';
import { AppText, AppTextVariant } from './AppText';

export interface EmptyStateProps {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ title, description, actionLabel, onAction }: EmptyStateProps) {
  return (
    <YStack flex={1} alignItems="center" justifyContent="center" padding="lg" gap="sm">
      <AppText variant={AppTextVariant.H2} align="center">
        {title}
      </AppText>
      {description ? (
        <AppText variant={AppTextVariant.Caption} align="center">
          {description}
        </AppText>
      ) : null}
      {actionLabel && onAction ? (
        <YStack marginTop="sm">
          <AppButton variant={AppButtonVariant.Primary} onPress={onAction}>
            {actionLabel}
          </AppButton>
        </YStack>
      ) : null}
    </YStack>
  );
}
