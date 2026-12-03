import React, { useState } from 'react';
import { Image } from 'react-native';
import { Text, YStack } from 'tamagui';
import { useFigma } from '@/shared/theme/useFigma';

export enum AvatarSize {
  Sm = 'sm',
  Md = 'md',
  Lg = 'lg',
  Xl = 'xl',
  Xxl = 'xxl',
}

export interface AppAvatarProps {
  uri?: string | null;
  name?: string;
  size?: AvatarSize;
}

function getInitials(name?: string): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function AppAvatar({ uri, name, size = AvatarSize.Md }: AppAvatarProps) {
  const { dimension } = useFigma();
  const [failed, setFailed] = useState(false);
  const px = dimension.avata[size];

  if (uri && !failed) {
    return (
      <Image
        source={{ uri }}
        onError={() => setFailed(true)}
        style={{ width: px, height: px, borderRadius: px / 2 }}
      />
    );
  }

  return (
    <YStack
      width={px}
      height={px}
      borderRadius="full"
      backgroundColor="primary"
      alignItems="center"
      justifyContent="center"
    >
      <Text color="onPrimary" fontSize={Math.max(11, Math.round(px * 0.4))} fontWeight="600">
        {getInitials(name)}
      </Text>
    </YStack>
  );
}
