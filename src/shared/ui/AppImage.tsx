import React, { useState } from 'react';
import {
  Image,
  type ImageResizeMode,
  type ImageSourcePropType,
  type ImageStyle,
  type StyleProp,
} from 'react-native';
import { YStack } from 'tamagui';

export interface AppImageProps {
  /** Local asset (`require('./img.webp')` / `AppAssets.*`) — takes priority over `uri`. */
  source?: ImageSourcePropType;
  /** Remote image URL. */
  uri?: string | null;
  width: number;
  height: number;
  borderRadius?: number;
  resizeMode?: ImageResizeMode;
  style?: StyleProp<ImageStyle>;
}

/**
 * Image wrapper supporting both local assets (`source`) and remote URLs (`uri`) with fallback.
 * Swap internal `Image` with `expo-image` in this single file when disk caching is needed.
 */
export function AppImage({
  source,
  uri,
  width,
  height,
  borderRadius = 0,
  resizeMode = 'cover',
  style,
}: AppImageProps) {
  const activeKey = source ?? uri ?? null;
  const [failedKey, setFailedKey] = useState<ImageSourcePropType | string | null>(null);
  const failed = activeKey !== null && failedKey === activeKey;

  const resolvedSource: ImageSourcePropType | null = source ?? (uri ? { uri } : null);

  if (!resolvedSource || failed) {
    return (
      <YStack
        width={width}
        height={height}
        borderRadius={borderRadius}
        backgroundColor="surface"
        borderWidth={1}
        borderColor="borderColor"
      />
    );
  }

  return (
    <Image
      source={resolvedSource}
      resizeMode={resizeMode}
      onError={() => setFailedKey(activeKey)}
      style={[{ width, height, borderRadius }, style]}
    />
  );
}
