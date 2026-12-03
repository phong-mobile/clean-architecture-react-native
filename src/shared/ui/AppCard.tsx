import React from 'react';
import { YStack } from 'tamagui';

export interface AppCardProps {
  children: React.ReactNode;
}

export function AppCard({ children }: AppCardProps) {
  return (
    <YStack
      backgroundColor="surface"
      borderColor="borderColor"
      borderWidth={1}
      borderRadius="md"
      padding="md"
      gap="sm"
    >
      {children}
    </YStack>
  );
}
