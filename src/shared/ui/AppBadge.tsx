import React from 'react';
import { Text, XStack } from 'tamagui';

export enum BadgeTone {
  Primary = 'primary',
  Success = 'success',
  Danger = 'danger',
  Neutral = 'neutral',
}

export interface AppBadgeProps {
  label: string;
  tone?: BadgeTone;
}

export function AppBadge({ label, tone = BadgeTone.Neutral }: AppBadgeProps) {
  const bg =
    tone === BadgeTone.Primary
      ? ('primary' as const)
      : tone === BadgeTone.Success
        ? ('success' as const)
        : tone === BadgeTone.Danger
          ? ('danger' as const)
          : ('surface' as const);

  const textColor = tone === BadgeTone.Neutral ? ('color' as const) : ('onPrimary' as const);

  return (
    <XStack
      alignSelf="flex-start"
      backgroundColor={bg}
      paddingHorizontal="sm"
      paddingVertical="xs"
      borderRadius="full"
      borderWidth={tone === BadgeTone.Neutral ? 1 : 0}
      borderColor="borderColor"
    >
      <Text color={textColor} fontSize={12} fontWeight="600">
        {label}
      </Text>
    </XStack>
  );
}
