import React from 'react';
import { Input, InputProps, YStack } from 'tamagui';
import { AppText, AppTextVariant } from './AppText';

export interface AppInputProps {
  label?: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  error?: string;
  secureTextEntry?: boolean;
  keyboardType?: InputProps['keyboardType'];
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
}

export function AppInput({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  secureTextEntry,
  keyboardType,
  autoCapitalize = 'none',
}: AppInputProps) {
  return (
    <YStack gap="xs">
      {label ? <AppText variant={AppTextVariant.Caption}>{label}</AppText> : null}
      <Input
        height={48}
        borderRadius="md"
        borderWidth={1}
        borderColor={error ? 'danger' : 'borderColor'}
        backgroundColor="surface"
        color="color"
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
      />
      {error ? <AppText variant={AppTextVariant.Error}>{error}</AppText> : null}
    </YStack>
  );
}
