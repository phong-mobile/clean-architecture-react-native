import React from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import { DateTimePicker, type DateTimePickerChangeEvent } from '@expo/ui/community/datetime-picker';
import { YStack } from 'tamagui';
import { AppLanguage, useAppTranslation, type LocaleKey } from '@/core/i18n';
import { useExpoUITheme } from '@/shared/theme/useExpoUITheme';
import {
  AppDateTimePickerDisplay,
  AppDateTimePickerMode,
  AppDateTimePickerPresentation,
} from '@/types/ui.types';
import { AppText, AppTextVariant } from './AppText';

export { AppDateTimePickerDisplay, AppDateTimePickerMode, AppDateTimePickerPresentation };

export interface AppDateTimePickerProps {
  value: Date;
  onValueChange: (date: Date, event: DateTimePickerChangeEvent) => void;
  onDismiss?: () => void;
  mode?: AppDateTimePickerMode;
  display?: AppDateTimePickerDisplay;
  presentation?: AppDateTimePickerPresentation;
  minimumDate?: Date;
  maximumDate?: Date;
  is24Hour?: boolean;
  disabled?: boolean;
  locale?: string;
  timeZoneName?: string;
  positiveButtonLabel?: string;
  positiveButtonTx?: LocaleKey;
  negativeButtonLabel?: string;
  negativeButtonTx?: LocaleKey;
  label?: string;
  labelTx?: LocaleKey;
  error?: string;
  errorTx?: LocaleKey;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const LOCALE_BY_LANGUAGE: Record<string, string> = {
  [AppLanguage.Vi]: 'vi_VN',
  [AppLanguage.En]: 'en_US',
};

/**
 * Native SwiftUI / Jetpack Compose DateTimePicker synced with Figma Design System tokens and app i18n.
 */
export function AppDateTimePicker({
  value,
  onValueChange,
  onDismiss,
  mode = AppDateTimePickerMode.Date,
  display = AppDateTimePickerDisplay.Default,
  presentation,
  minimumDate,
  maximumDate,
  is24Hour = true,
  disabled = false,
  locale,
  timeZoneName,
  positiveButtonLabel,
  positiveButtonTx,
  negativeButtonLabel,
  negativeButtonTx,
  label,
  labelTx,
  error,
  errorTx,
  style,
  testID,
}: AppDateTimePickerProps) {
  const { t, i18n } = useAppTranslation();
  const theme = useExpoUITheme();

  const resolvedLabel = labelTx ? t(labelTx) : label;
  const resolvedError = errorTx ? t(errorTx) : error;
  const resolvedLocale = locale ?? LOCALE_BY_LANGUAGE[i18n.language] ?? 'en_US';
  const resolvedPositiveLabel = positiveButtonTx ? t(positiveButtonTx) : positiveButtonLabel;
  const resolvedNegativeLabel = negativeButtonTx ? t(negativeButtonTx) : negativeButtonLabel;

  return (
    <YStack gap="xs">
      {resolvedLabel ? <AppText variant={AppTextVariant.Caption}>{resolvedLabel}</AppText> : null}
      <DateTimePicker
        value={value}
        mode={mode}
        display={display}
        presentation={presentation}
        minimumDate={minimumDate}
        maximumDate={maximumDate}
        is24Hour={is24Hour}
        disabled={disabled}
        locale={resolvedLocale}
        timeZoneName={timeZoneName}
        accentColor={theme.accentColor}
        themeVariant={theme.colorScheme}
        positiveButton={resolvedPositiveLabel ? { label: resolvedPositiveLabel } : undefined}
        negativeButton={resolvedNegativeLabel ? { label: resolvedNegativeLabel } : undefined}
        onValueChange={(event, nextDate) => onValueChange(nextDate, event)}
        onDismiss={onDismiss}
        style={style}
        testID={testID}
      />
      {resolvedError ? <AppText variant={AppTextVariant.Error}>{resolvedError}</AppText> : null}
    </YStack>
  );
}
