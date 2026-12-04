import React from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import { Slider } from '@expo/ui/community/slider';
import { XStack, YStack } from 'tamagui';
import { useAppTranslation, type LocaleKey } from '@/core/i18n';
import { useExpoUITheme } from '@/shared/theme/useExpoUITheme';
import { AppText, AppTextVariant } from './AppText';

export interface AppSliderProps {
  value: number;
  onValueChange: (value: number) => void;
  minimumValue?: number;
  maximumValue?: number;
  lowerLimit?: number;
  upperLimit?: number;
  step?: number;
  disabled?: boolean;
  inverted?: boolean;
  label?: string;
  labelTx?: LocaleKey;
  /** Show formatted current value alongside the label. */
  showValue?: boolean;
  valueFormatter?: (value: number) => string;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Native SwiftUI / Jetpack Compose Slider synced with Figma Design System tokens.
 */
export function AppSlider({
  value,
  onValueChange,
  minimumValue = 0,
  maximumValue = 1,
  lowerLimit,
  upperLimit,
  step = 0,
  disabled = false,
  inverted = false,
  label,
  labelTx,
  showValue = false,
  valueFormatter,
  accessibilityLabel,
  accessibilityHint,
  style,
  testID,
}: AppSliderProps) {
  const { t } = useAppTranslation();
  const theme = useExpoUITheme();

  const resolvedLabel = labelTx ? t(labelTx) : label;
  const formattedValue = valueFormatter ? valueFormatter(value) : String(value);

  return (
    <YStack gap="xs">
      {resolvedLabel || showValue ? (
        <XStack alignItems="center" justifyContent="space-between" gap="sm">
          {resolvedLabel ? (
            <AppText variant={AppTextVariant.Caption}>{resolvedLabel}</AppText>
          ) : (
            <YStack />
          )}
          {showValue ? <AppText variant={AppTextVariant.Caption}>{formattedValue}</AppText> : null}
        </XStack>
      ) : null}
      <Slider
        value={value}
        minimumValue={minimumValue}
        maximumValue={maximumValue}
        lowerLimit={lowerLimit}
        upperLimit={upperLimit}
        step={step}
        disabled={disabled}
        inverted={inverted}
        minimumTrackTintColor={theme.slider.minimumTrackTintColor}
        maximumTrackTintColor={theme.slider.maximumTrackTintColor}
        thumbTintColor={theme.slider.thumbTintColor}
        onValueChange={onValueChange}
        accessibilityLabel={accessibilityLabel ?? resolvedLabel}
        accessibilityHint={accessibilityHint}
        style={style}
        testID={testID}
      />
    </YStack>
  );
}
