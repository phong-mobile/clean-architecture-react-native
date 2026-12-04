import type { TextStyle } from 'react-native';

export enum ResponsiveMode {
  Mobile = 'mobile',
  Tablet = 'tablet',
  Desktop = 'desktop',
}

export type ResolvedThemeMode = 'light' | 'dark';

export interface ExpoUIThemeTokens {
  readonly colorScheme: ResolvedThemeMode;
  readonly seedColor: string;
  readonly accentColor: string;
  readonly tintColor: string;
  readonly surfaceColor: string;
  readonly borderColor: string;
  readonly textPrimaryColor: string;
  readonly textSecondaryColor: string;
  readonly dangerColor: string;
  readonly slider: {
    readonly minimumTrackTintColor: string;
    readonly maximumTrackTintColor: string;
    readonly thumbTintColor: string;
  };
}

export interface ChainableTextStyle extends TextStyle {
  /** Flutter-like immutable override: `style.bodyMedium.regular.copyWith({ color: AppColors.primary })` */
  copyWith(overrides: TextStyle): ChainableTextStyle;

  // FontWeight extensions (Flutter-style)
  readonly bold: ChainableTextStyle;
  readonly semiBold: ChainableTextStyle;
  readonly medium: ChainableTextStyle;
  readonly regular: ChainableTextStyle;
  readonly light: ChainableTextStyle;

  // Color extensions (fixed Light/Dark + theme-aware semantic)
  readonly primary: ChainableTextStyle;
  readonly secondary: ChainableTextStyle;
  readonly danger: ChainableTextStyle;
  readonly success: ChainableTextStyle;
  readonly textLightPrimary: ChainableTextStyle;
  readonly textLightSecondary: ChainableTextStyle;
  readonly textLightDisabled: ChainableTextStyle;
  readonly textDarkPrimary: ChainableTextStyle;
  readonly textDarkSecondary: ChainableTextStyle;
  readonly textDarkDisabled: ChainableTextStyle;
  readonly textPrimary: ChainableTextStyle;
  readonly textSecondary: ChainableTextStyle;
  readonly textDisabled: ChainableTextStyle;
}
