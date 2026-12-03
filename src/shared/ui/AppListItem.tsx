import React from 'react';
import { Pressable } from 'react-native';
import { XStack, YStack } from 'tamagui';
import { AppText, AppTextVariant } from './AppText';

export interface AppListItemProps {
  title: string;
  subtitle?: string;
  left?: React.ReactNode;
  right?: React.ReactNode;
  onPress?: () => void;
  disabled?: boolean;
}

export function AppListItem({
  title,
  subtitle,
  left,
  right,
  onPress,
  disabled = false,
}: AppListItemProps) {
  const row = (
    <XStack
      minHeight={56}
      paddingHorizontal="md"
      paddingVertical="sm"
      alignItems="center"
      justifyContent="space-between"
      backgroundColor="surface"
      borderRadius="md"
      gap="sm"
      opacity={disabled ? 0.5 : 1}
    >
      {left ? <XStack alignItems="center">{left}</XStack> : null}
      <YStack flex={1} gap="xs">
        <AppText variant={AppTextVariant.Body} numberOfLines={1}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant={AppTextVariant.Caption} numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </YStack>
      {right ? <XStack alignItems="center">{right}</XStack> : null}
    </XStack>
  );

  if (!onPress) return row;

  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button">
      {row}
    </Pressable>
  );
}
