import React from 'react';
import { Host, type UniversalHostProps } from '@expo/ui';
import { useExpoUITheme } from '@/shared/theme/useExpoUITheme';

export type AppNativeHostProps = UniversalHostProps;

/**
 * Design-System-synced wrapper around `@expo/ui`'s universal `Host`.
 *
 * Automatically binds:
 * - `colorScheme` from Redux `ThemeMode` (`System` / `Light` / `Dark`)
 * - `seedColor` from Figma `colors.primary` (SwiftUI `.tint` on iOS, Material 3 palette on Android)
 *
 * Only needed for `@expo/ui` universal/platform primitives (`Picker`, `Switch`, `List`, etc.).
 * `@expo/ui/community/*` adapters (`AppDateTimePicker`, `AppSlider`, `AppSegmentedControl`, `AppContextMenu`)
 * manage their own internal `Host` and do not need to be wrapped with `AppNativeHost`.
 */
export function AppNativeHost({
  colorScheme,
  seedColor,
  matchContents = { vertical: true },
  ...rest
}: AppNativeHostProps) {
  const theme = useExpoUITheme();

  return (
    <Host
      colorScheme={colorScheme ?? theme.colorScheme}
      seedColor={seedColor ?? theme.seedColor}
      matchContents={matchContents}
      {...rest}
    />
  );
}
