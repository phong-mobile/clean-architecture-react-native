import React from 'react';
import { Switch } from 'react-native';
import { XStack, YStack } from 'tamagui';
import { useFigma } from '@/shared/theme/useFigma';
import { AppText, AppTextVariant } from './AppText';

export interface AppSwitchProps {
  label?: string;
  description?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
}

export function AppSwitch({
  label,
  description,
  value,
  onValueChange,
  disabled = false,
}: AppSwitchProps) {
  const { color } = useFigma();

  return (
    <XStack alignItems="center" justifyContent="space-between" gap="md">
      {label || description ? (
        <YStack flex={1} gap="xs">
          {label ? <AppText variant={AppTextVariant.Body}>{label}</AppText> : null}
          {description ? <AppText variant={AppTextVariant.Caption}>{description}</AppText> : null}
        </YStack>
      ) : null}
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ false: color.border, true: color.primary }}
      />
    </XStack>
  );
}
