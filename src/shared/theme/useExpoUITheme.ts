import { FigmaColor } from './generated/figmaTokens.gen';
import { useResolvedThemeMode } from './useResolvedThemeMode';
import type { ExpoUIThemeTokens, ResolvedThemeMode } from '@/types/theme.types';

export type { ExpoUIThemeTokens };

/**
 * Pure mapper from the project's Figma Design System tokens to `@expo/ui`
 * native SwiftUI / Jetpack Compose theme props.
 */
export function resolveExpoUITheme(themeMode: ResolvedThemeMode): ExpoUIThemeTokens {
  const palette = FigmaColor[themeMode];

  return {
    colorScheme: themeMode,
    seedColor: palette.primary,
    accentColor: palette.primary,
    tintColor: palette.primary,
    surfaceColor: palette.surface,
    borderColor: palette.border,
    textPrimaryColor: palette.textPrimary,
    textSecondaryColor: palette.textSecondary,
    dangerColor: palette.danger,
    slider: {
      minimumTrackTintColor: palette.primary,
      maximumTrackTintColor: palette.border,
      thumbTintColor: palette.primary,
    },
  };
}

/**
 * React hook returning `@expo/ui` theme tokens synced with Redux `ThemeMode`
 * (`System` / `Light` / `Dark`) and generated Figma Design System tokens.
 */
export function useExpoUITheme(): ExpoUIThemeTokens {
  const themeMode = useResolvedThemeMode();
  return resolveExpoUITheme(themeMode);
}
