import { FigmaColor, FigmaRadius, FigmaSpacing } from './generated/figmaTokens.gen';

/**
 * Single Source of Truth adapter from generated Figma tokens (`figmaTokens.gen.ts`).
 *
 * When the designer sends new Figma JSON files:
 *   1. Drop files into `design-tokens/`
 *   2. Run `make gen-tokens`
 * Both `useFigma()`, `useAppStyle()`, and Tamagui (`tamagui.config.ts`) update automatically.
 */
export const designTokens = {
  palette: {
    brand: FigmaColor.light.primary,
    brandDark: FigmaColor.dark.primary,
    secondary: FigmaColor.light.secondary,
    secondaryDark: FigmaColor.dark.secondary,
    danger: FigmaColor.light.danger,
    dangerDark: FigmaColor.dark.danger,
    success: FigmaColor.light.success,
    successDark: FigmaColor.dark.success,
    white: '#FFFFFF',
    black: '#0F172A',
  },
  semantic: {
    light: {
      background: FigmaColor.light.background,
      surface: FigmaColor.light.surface,
      color: FigmaColor.light.textPrimary,
      colorMuted: FigmaColor.light.textSecondary,
      textPrimary: FigmaColor.light.textPrimary,
      textSecondary: FigmaColor.light.textSecondary,
      textDisabled: FigmaColor.light.textDisabled,
      borderColor: FigmaColor.light.border,
      primary: FigmaColor.light.primary,
      secondary: FigmaColor.light.secondary,
      onPrimary: '#FFFFFF',
      danger: FigmaColor.light.danger,
      success: FigmaColor.light.success,
    },
    dark: {
      background: FigmaColor.dark.background,
      surface: FigmaColor.dark.surface,
      color: FigmaColor.dark.textPrimary,
      colorMuted: FigmaColor.dark.textSecondary,
      textPrimary: FigmaColor.dark.textPrimary,
      textSecondary: FigmaColor.dark.textSecondary,
      textDisabled: FigmaColor.dark.textDisabled,
      borderColor: FigmaColor.dark.border,
      primary: FigmaColor.dark.primary,
      secondary: FigmaColor.dark.secondary,
      onPrimary: '#FFFFFF',
      danger: FigmaColor.dark.danger,
      success: FigmaColor.dark.success,
    },
  },
  spacing: {
    xs: FigmaSpacing.mobile.spaceComponent,
    sm: FigmaSpacing.mobile.paddingSm,
    md: FigmaSpacing.mobile.paddingLg,
    lg: FigmaSpacing.mobile.paddingXl,
    xl: FigmaSpacing.mobile.padding2xl,
  },
  radius: {
    sm: FigmaRadius.mobile.sm,
    md: FigmaRadius.mobile.lg,
    lg: FigmaRadius.mobile.xl,
    full: FigmaRadius.mobile.full,
  },
} as const;

/**
 * Flutter-style static color constants synced with `figmaTokens.gen.ts`.
 * For automatic Light/Dark switching, prefer `useFigma().colors` or `style.bodyMedium.textPrimary`.
 */
export const AppColors = {
  ...FigmaColor.light,
  white: designTokens.palette.white,
  black: designTokens.palette.black,
  transparent: 'transparent',
  overlay: 'rgba(15, 23, 42, 0.45)',
  shadow: '#000000',
  light: FigmaColor.light,
  dark: FigmaColor.dark,
} as const;
