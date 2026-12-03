import { defaultConfig } from '@tamagui/config/v5';
import { createTamagui, createTokens } from 'tamagui';
import { designTokens } from './tokens';

const tokens = createTokens({
  ...defaultConfig.tokens,
  color: designTokens.palette,
  space: {
    ...defaultConfig.tokens.space,
    xs: designTokens.spacing.xs,
    sm: designTokens.spacing.sm,
    md: designTokens.spacing.md,
    lg: designTokens.spacing.lg,
    xl: designTokens.spacing.xl,
  },
  radius: {
    ...defaultConfig.tokens.radius,
    sm: designTokens.radius.sm,
    md: designTokens.radius.md,
    lg: designTokens.radius.lg,
    full: designTokens.radius.full,
  },
});

export const tamaguiConfig = createTamagui({
  ...defaultConfig,
  settings: {
    ...defaultConfig.settings,
    onlyAllowShorthands: false,
  },
  tokens,
  themes: {
    ...defaultConfig.themes,
    light: {
      ...defaultConfig.themes.light,
      ...designTokens.semantic.light,
    },
    dark: {
      ...defaultConfig.themes.dark,
      ...designTokens.semantic.dark,
    },
  },
});

export type AppTamaguiConfig = typeof tamaguiConfig;

declare module 'tamagui' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface TamaguiCustomConfig extends AppTamaguiConfig {}
}
