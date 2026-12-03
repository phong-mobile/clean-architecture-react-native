import React from 'react';
import { Pressable } from 'react-native';
import { Input, XStack } from 'tamagui';
import { AppText, AppTextVariant } from './AppText';

export interface AppSearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  onClear?: () => void;
}

export function AppSearchBar({ value, onChangeText, placeholder, onClear }: AppSearchBarProps) {
  const handleClear = () => {
    onChangeText('');
    onClear?.();
  };

  return (
    <XStack
      height={44}
      paddingHorizontal="md"
      alignItems="center"
      backgroundColor="surface"
      borderWidth={1}
      borderColor="borderColor"
      borderRadius="full"
      gap="sm"
    >
      <Input
        flex={1}
        borderWidth={0}
        backgroundColor="transparent"
        color="color"
        paddingHorizontal={0}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        autoCapitalize="none"
        returnKeyType="search"
      />
      {value.length > 0 ? (
        <Pressable
          onPress={handleClear}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Clear"
        >
          <AppText variant={AppTextVariant.Caption}>✕</AppText>
        </Pressable>
      ) : null}
    </XStack>
  );
}
