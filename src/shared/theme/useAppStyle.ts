import type { TextStyle } from 'react-native';
import { useWindowDimensions } from 'react-native';
import { FigmaColor, FigmaTypography } from './generated/figmaTokens.gen';
import { resolveResponsiveMode, type ResponsiveMode } from './responsive';
import { useResolvedThemeMode } from './useResolvedThemeMode';

type ThemePalette = (typeof FigmaColor)['light'] | (typeof FigmaColor)['dark'];
type TypographyMode = (typeof FigmaTypography)[ResponsiveMode];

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

function buildStyleSet(typo: TypographyMode, colors: ThemePalette) {
  const proto: Omit<ChainableTextStyle, keyof TextStyle> = {
    copyWith(overrides: TextStyle) {
      return wrap({ ...(this as TextStyle), ...overrides });
    },

    get bold() {
      return wrap({ ...(this as TextStyle), fontWeight: typo.fontWeight.bold });
    },
    get semiBold() {
      return wrap({ ...(this as TextStyle), fontWeight: typo.fontWeight.semibold });
    },
    get medium() {
      return wrap({ ...(this as TextStyle), fontWeight: typo.fontWeight.medium });
    },
    get regular() {
      return wrap({ ...(this as TextStyle), fontWeight: typo.fontWeight.regular });
    },
    get light() {
      return wrap({ ...(this as TextStyle), fontWeight: '300' });
    },

    get primary() {
      return wrap({ ...(this as TextStyle), color: colors.primary });
    },
    get secondary() {
      return wrap({ ...(this as TextStyle), color: colors.secondary });
    },
    get danger() {
      return wrap({ ...(this as TextStyle), color: colors.danger });
    },
    get success() {
      return wrap({ ...(this as TextStyle), color: colors.success });
    },

    get textLightPrimary() {
      return wrap({ ...(this as TextStyle), color: FigmaColor.light.textPrimary });
    },
    get textLightSecondary() {
      return wrap({ ...(this as TextStyle), color: FigmaColor.light.textSecondary });
    },
    get textLightDisabled() {
      return wrap({ ...(this as TextStyle), color: FigmaColor.light.textDisabled });
    },
    get textDarkPrimary() {
      return wrap({ ...(this as TextStyle), color: FigmaColor.dark.textPrimary });
    },
    get textDarkSecondary() {
      return wrap({ ...(this as TextStyle), color: FigmaColor.dark.textSecondary });
    },
    get textDarkDisabled() {
      return wrap({ ...(this as TextStyle), color: FigmaColor.dark.textDisabled });
    },

    get textPrimary() {
      return wrap({ ...(this as TextStyle), color: colors.textPrimary });
    },
    get textSecondary() {
      return wrap({ ...(this as TextStyle), color: colors.textSecondary });
    },
    get textDisabled() {
      return wrap({ ...(this as TextStyle), color: colors.textDisabled });
    },
  };

  function wrap(base: TextStyle): ChainableTextStyle {
    return Object.assign(Object.create(proto), base);
  }

  function token(fontSize: number, lineHeight: number): ChainableTextStyle {
    return wrap({
      fontSize,
      lineHeight,
      fontWeight: typo.fontWeight.regular,
      color: colors.textPrimary,
    });
  }

  return {
    // Figma scale (mobile/tablet/desktop responsive)
    labelSm: token(typo.fontSize.labelSm, typo.lineHeight.lhTagSm),
    labelMd: token(typo.fontSize.labelMd, typo.lineHeight.lhTagMd),
    bodySm: token(typo.fontSize.bodySm, typo.lineHeight.lhBodySm),
    bodyMd: token(typo.fontSize.bodyMd, typo.lineHeight.lhBodyMd),
    bodyLg: token(typo.fontSize.bodyLg, typo.lineHeight.lhBodyLg),
    titleXs: token(typo.fontSize.titleXs, typo.lineHeight.lhTitleXs),
    titleSm: token(typo.fontSize.titleSm, typo.lineHeight.lhTitleSm),
    titleMd: token(typo.fontSize.titleMd, typo.lineHeight.lhTitleMd),
    titleLg: token(typo.fontSize.titleLg, typo.lineHeight.lhTitleLg),
    titleLg2: token(typo.fontSize.titleLg2, typo.lineHeight.lhTitleLg2),
    titleXl: token(typo.fontSize.titleXl, typo.lineHeight.lhTitleXl),
    title2xl: token(typo.fontSize.title2xl, typo.lineHeight.lhTitle2xl),
    title3xl: token(typo.fontSize.title3xl, typo.lineHeight.lhTitle3xl),

    // Material-3 aliases (Flutter `DSTypographies` naming compatibility)
    displayLarge: token(typo.fontSize.title3xl, typo.lineHeight.lhTitle3xl),
    displayMedium: token(typo.fontSize.title2xl, typo.lineHeight.lhTitle2xl),
    headlineLarge: token(typo.fontSize.titleXl, typo.lineHeight.lhTitleXl),
    headlineSmall: token(typo.fontSize.titleLg, typo.lineHeight.lhTitleLg),
    titleLarge: token(typo.fontSize.titleMd, typo.lineHeight.lhTitleMd),
    titleMedium: token(typo.fontSize.titleSm, typo.lineHeight.lhTitleSm),
    titleSmall: token(typo.fontSize.titleXs, typo.lineHeight.lhTitleXs),
    bodyLarge: token(typo.fontSize.bodyLg, typo.lineHeight.lhBodyLg),
    bodyMedium: token(typo.fontSize.bodyMd, typo.lineHeight.lhBodyMd),
    bodySmall: token(typo.fontSize.bodySm, typo.lineHeight.lhBodySm),
    labelLarge: token(typo.fontSize.labelMd, typo.lineHeight.lhTagMd),
    labelMedium: token(typo.fontSize.labelSm, typo.lineHeight.lhTagSm),
  };
}

const STYLE_CACHE = {
  light: {
    mobile: buildStyleSet(FigmaTypography.mobile, FigmaColor.light),
    tablet: buildStyleSet(FigmaTypography.tablet, FigmaColor.light),
    desktop: buildStyleSet(FigmaTypography.desktop, FigmaColor.light),
  },
  dark: {
    mobile: buildStyleSet(FigmaTypography.mobile, FigmaColor.dark),
    tablet: buildStyleSet(FigmaTypography.tablet, FigmaColor.dark),
    desktop: buildStyleSet(FigmaTypography.desktop, FigmaColor.dark),
  },
} as const;

export type AppStyleSet = (typeof STYLE_CACHE)['light']['mobile'];

export function getAppStyle(
  themeMode: keyof typeof STYLE_CACHE,
  mode: ResponsiveMode,
): AppStyleSet {
  return STYLE_CACHE[themeMode][mode];
}

/**
 * Flutter-like fluent typography hook derived from generated Figma tokens.
 *
 * Examples:
 * - `<AppText tx="session.lockedTitle" style={style.headlineSmall.bold} />`
 * - `<AppText style={style.bodyMedium.regular.copyWith({ color: isSelected ? AppColors.primary : AppColors.black })}>...</AppText>`
 */
export function useAppStyle(): AppStyleSet {
  const { width } = useWindowDimensions();
  const themeMode = useResolvedThemeMode();
  const mode = resolveResponsiveMode(width);

  return getAppStyle(themeMode, mode);
}
