import React from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import { Picker, type PickerItemValue } from '@expo/ui';
import { YStack } from 'tamagui';
import { useAppTranslation, type LocaleKey } from '@/core/i18n';
import { AppPickerAppearance, type AppPickerOption } from '@/types/ui.types';
import { AppNativeHost } from './AppNativeHost';
import { AppText, AppTextVariant } from './AppText';

export { AppPickerAppearance, type AppPickerOption };

export interface AppPickerProps<T extends PickerItemValue = string> {
  options: AppPickerOption<T>[];
  selectedValue: T;
  onValueChange: (value: T) => void;
  appearance?: AppPickerAppearance;
  enabled?: boolean;
  label?: string;
  labelTx?: LocaleKey;
  error?: string;
  errorTx?: LocaleKey;
  accessibilityLabel?: string;
  hostStyle?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Native SwiftUI / Jetpack Compose Picker hosted inside `AppNativeHost`
 * and automatically synced with Figma Design System tokens.
 */
export function AppPicker<T extends PickerItemValue = string>({
  options,
  selectedValue,
  onValueChange,
  appearance = AppPickerAppearance.Menu,
  enabled = true,
  label,
  labelTx,
  error,
  errorTx,
  accessibilityLabel,
  hostStyle,
  testID,
}: AppPickerProps<T>) {
  const { t } = useAppTranslation();

  const resolvedLabel = labelTx ? t(labelTx) : label;
  const resolvedError = errorTx ? t(errorTx) : error;

  return (
    <YStack gap="xs">
      {resolvedLabel ? <AppText variant={AppTextVariant.Caption}>{resolvedLabel}</AppText> : null}
      <AppNativeHost matchContents={{ vertical: true }} style={hostStyle}>
        <Picker
          selectedValue={selectedValue}
          onValueChange={onValueChange}
          appearance={appearance}
          enabled={enabled}
          accessibilityLabel={accessibilityLabel ?? resolvedLabel}
          testID={testID}
        >
          {options.map((option) => (
            <Picker.Item
              key={String(option.value)}
              label={option.labelTx ? t(option.labelTx) : (option.label ?? String(option.value))}
              value={option.value}
            />
          ))}
        </Picker>
      </AppNativeHost>
      {resolvedError ? <AppText variant={AppTextVariant.Error}>{resolvedError}</AppText> : null}
    </YStack>
  );
}
