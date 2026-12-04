import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { YStack } from 'tamagui';
import { LocaleKeys } from '@/core/i18n';
import { useNetworkStatus } from '@/core/network/useNetworkStatus';
import { AppColors, useAppStyle } from '@/shared/theme';
import { AppText } from './AppText';

export function OfflineBanner() {
  const { isOffline } = useNetworkStatus();
  const style = useAppStyle();

  if (!isOffline) return null;

  return (
    <YStack backgroundColor="danger">
      <SafeAreaView edges={['top']}>
        <YStack paddingVertical="xs" paddingHorizontal="md" alignItems="center">
          <AppText
            tx={LocaleKeys.common.offlineBanner}
            style={style.bodySmall.semiBold.copyWith({ color: AppColors.white })}
          />
        </YStack>
      </SafeAreaView>
    </YStack>
  );
}
