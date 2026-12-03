import React from 'react';
import { Pressable } from 'react-native';
import { Text, XStack, YStack } from 'tamagui';
import { AppText, AppTextVariant } from './AppText';

export interface AppCheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
}

export function AppCheckbox({ checked, onChange, label, disabled = false }: AppCheckboxProps) {
  return (
    <Pressable
      onPress={() => onChange(!checked)}
      disabled={disabled}
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled }}
    >
      <XStack alignItems="center" gap="sm" opacity={disabled ? 0.5 : 1}>
        <YStack
          width={22}
          height={22}
          borderRadius="sm"
          borderWidth={1.5}
          borderColor={checked ? 'primary' : 'borderColor'}
          backgroundColor={checked ? 'primary' : 'transparent'}
          alignItems="center"
          justifyContent="center"
        >
          {checked ? (
            <Text color="onPrimary" fontSize={13} fontWeight="700">
              ✓
            </Text>
          ) : null}
        </YStack>
        {label ? <AppText variant={AppTextVariant.Body}>{label}</AppText> : null}
      </XStack>
    </Pressable>
  );
}
