import React from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import {
  SegmentedControl,
  type NativeSegmentedControlChangeEvent,
} from '@expo/ui/community/segmented-control';
import { YStack } from 'tamagui';
import { useAppTranslation, type LocaleKey } from '@/core/i18n';
import { useExpoUITheme } from '@/shared/theme/useExpoUITheme';
import { AppText, AppTextVariant } from './AppText';

export interface AppSegmentedControlProps {
  values: string[];
  selectedIndex: number;
  onChange?: (index: number, value: string, event: NativeSegmentedControlChangeEvent) => void;
  onValueChange?: (value: string) => void;
  enabled?: boolean;
  label?: string;
  labelTx?: LocaleKey;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Native SwiftUI / Jetpack Compose SegmentedControl synced with Figma Design System tokens.
 */
export function AppSegmentedControl({
  values,
  selectedIndex,
  onChange,
  onValueChange,
  enabled = true,
  label,
  labelTx,
  accessibilityLabel,
  style,
  testID,
}: AppSegmentedControlProps) {
  const { t } = useAppTranslation();
  const theme = useExpoUITheme();

  const resolvedLabel = labelTx ? t(labelTx) : label;

  return (
    <YStack gap="xs">
      {resolvedLabel ? <AppText variant={AppTextVariant.Caption}>{resolvedLabel}</AppText> : null}
      <SegmentedControl
        values={values}
        selectedIndex={selectedIndex}
        enabled={enabled}
        tintColor={theme.tintColor}
        appearance={theme.colorScheme}
        onChange={
          onChange
            ? (event) =>
                onChange(event.nativeEvent.selectedSegmentIndex, event.nativeEvent.value, event)
            : undefined
        }
        onValueChange={onValueChange}
        accessibilityLabel={accessibilityLabel ?? resolvedLabel}
        style={style}
        testID={testID}
      />
    </YStack>
  );
}
