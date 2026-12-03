import React from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { XStack, YStack } from 'tamagui';
import { goBackSafely } from '@/navigation';
import { AppColors, useFigma } from '@/shared/theme';
import { AppText, AppTextVariant } from './AppText';

export interface AppHeaderProps {
  title?: string;
  subtitle?: string;
  titleComponent?: React.ReactNode;
  centerTitle?: boolean;
  showBack?: boolean;
  onBack?: () => void;
  backIcon?: React.ReactNode;
  leftAction?: React.ReactNode;
  rightAction?: React.ReactNode;
  bottomContent?: React.ReactNode;
  transparent?: boolean;
  showBorder?: boolean;
  elevated?: boolean;
  includeTopInset?: boolean;
  backgroundColor?: string;
  testID?: string;
}

const SIDE_SLOT_MIN_WIDTH = 44;

export function AppHeader({
  title,
  subtitle,
  titleComponent,
  centerTitle = Platform.OS === 'ios',
  showBack = false,
  onBack,
  backIcon,
  leftAction,
  rightAction,
  bottomContent,
  transparent = false,
  showBorder = true,
  elevated = false,
  includeTopInset = false,
  backgroundColor,
  testID,
}: AppHeaderProps) {
  const insets = useSafeAreaInsets();
  const { color, spacing } = useFigma();

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    goBackSafely();
  };

  const canShowBack = Boolean(onBack || showBack);

  const resolvedBg = transparent ? 'transparent' : (backgroundColor ?? color.background);

  const leftNode = leftAction ? (
    leftAction
  ) : canShowBack ? (
    <Pressable
      onPress={handleBack}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityLabel="Back"
      style={styles.backButton}
    >
      {backIcon ?? <AppText variant={AppTextVariant.H2}>←</AppText>}
    </Pressable>
  ) : null;

  const titleNode = titleComponent ? (
    titleComponent
  ) : (
    <YStack alignItems={centerTitle ? 'center' : 'flex-start'}>
      {title ? (
        <AppText
          variant={AppTextVariant.H2}
          align={centerTitle ? 'center' : 'left'}
          numberOfLines={1}
        >
          {title}
        </AppText>
      ) : null}
      {subtitle ? (
        <AppText
          variant={AppTextVariant.Caption}
          align={centerTitle ? 'center' : 'left'}
          numberOfLines={1}
        >
          {subtitle}
        </AppText>
      ) : null}
    </YStack>
  );

  return (
    <View
      testID={testID}
      style={[
        {
          backgroundColor: resolvedBg,
          paddingTop: includeTopInset ? insets.top : 0,
          borderBottomWidth: !transparent && showBorder ? 1 : 0,
          borderBottomColor: color.border,
        },
        elevated && !transparent
          ? Platform.select({
              ios: {
                shadowColor: AppColors.shadow,
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.08,
                shadowRadius: 4,
              },
              android: { elevation: 3 },
            })
          : undefined,
      ]}
    >
      <XStack
        minHeight={52}
        paddingHorizontal={spacing.pagePadding}
        paddingVertical="sm"
        alignItems="center"
        justifyContent="space-between"
        gap="sm"
      >
        <XStack
          alignItems="center"
          minWidth={centerTitle ? SIDE_SLOT_MIN_WIDTH : undefined}
          justifyContent="flex-start"
        >
          {leftNode}
        </XStack>

        <YStack flex={1} alignItems={centerTitle ? 'center' : 'flex-start'}>
          {titleNode}
        </YStack>

        <XStack
          alignItems="center"
          minWidth={centerTitle ? SIDE_SLOT_MIN_WIDTH : undefined}
          justifyContent="flex-end"
          gap="sm"
        >
          {rightAction}
        </XStack>
      </XStack>

      {bottomContent ? (
        <YStack paddingHorizontal={spacing.pagePadding} paddingBottom="sm">
          {bottomContent}
        </YStack>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  backButton: {
    minWidth: 32,
    minHeight: 32,
    justifyContent: 'center',
  },
});
