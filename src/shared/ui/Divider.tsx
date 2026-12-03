import React from 'react';
import { YStack } from 'tamagui';

export interface DividerProps {
  vertical?: boolean;
}

export function Divider({ vertical = false }: DividerProps) {
  return (
    <YStack
      backgroundColor="borderColor"
      height={vertical ? '100%' : 1}
      width={vertical ? 1 : '100%'}
    />
  );
}
