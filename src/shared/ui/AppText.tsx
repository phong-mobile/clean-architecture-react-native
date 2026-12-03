import React from 'react';
import {
  Text as RNText,
  type StyleProp,
  type TextProps as RNTextProps,
  type TextStyle,
} from 'react-native';
import { useAppTranslation, type LocaleKey, type TranslateParams } from '@/core/i18n';
import { useAppStyle, type AppStyleSet, type ChainableTextStyle } from '@/shared/theme';

export enum AppTextVariant {
  H1 = 'h1',
  H2 = 'h2',
  Body = 'body',
  Caption = 'caption',
  Error = 'error',
}

export interface AppTextProps extends Omit<RNTextProps, 'style' | 'children'> {
  variant?: AppTextVariant;
  align?: 'left' | 'center' | 'right';
  /** Type-safe i18n key — skips manual `useAppTranslation()` + `t(LocaleKeys.*)`. */
  tx?: LocaleKey;
  /** Optional interpolation parameters for `tx`. */
  txParams?: TranslateParams;
  /** Accepts Flutter-like `useAppStyle()` chains + `.copyWith(...)` or any RN `TextStyle`. */
  style?: StyleProp<TextStyle>;
  children?: React.ReactNode;
}

function resolveVariantStyle(appStyle: AppStyleSet, variant: AppTextVariant): ChainableTextStyle {
  switch (variant) {
    case AppTextVariant.H1:
      return appStyle.headlineSmall.bold.textPrimary;
    case AppTextVariant.H2:
      return appStyle.titleMedium.semiBold.textPrimary;
    case AppTextVariant.Caption:
      return appStyle.bodySmall.regular.textSecondary;
    case AppTextVariant.Error:
      return appStyle.bodySmall.regular.danger;
    case AppTextVariant.Body:
    default:
      return appStyle.bodyMedium.regular.textPrimary;
  }
}

function TranslatedText({ tx, txParams }: { tx: LocaleKey; txParams?: TranslateParams }) {
  const { t } = useAppTranslation();
  return <>{t(tx, txParams)}</>;
}

export function AppText({
  variant = AppTextVariant.Body,
  align,
  tx,
  txParams,
  style,
  children,
  ...rest
}: AppTextProps) {
  const appStyle = useAppStyle();
  const baseStyle = resolveVariantStyle(appStyle, variant);

  return (
    <RNText style={[baseStyle, align ? { textAlign: align } : undefined, style]} {...rest}>
      {tx ? <TranslatedText tx={tx} txParams={txParams} /> : children}
    </RNText>
  );
}
