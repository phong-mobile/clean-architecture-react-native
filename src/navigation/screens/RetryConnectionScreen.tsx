import React from 'react';
import { LocaleKeys, useL10n } from '@/core/i18n';
import { useAppStyle } from '@/shared/theme';
import { AppButton, AppButtonVariant } from '@/shared/ui/AppButton';
import { AppText } from '@/shared/ui/AppText';
import { ScreenWrapper } from '@/shared/ui/ScreenWrapper';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { restoreSessionThunk } from '@/store/sessionSlice';

export function RetryConnectionScreen() {
  const style = useAppStyle();
  const l10n = useL10n();
  const dispatch = useAppDispatch();
  const biometricEnabled = useAppSelector((s) => s.settings.biometricLockEnabled);
  const isRestoring = useAppSelector((s) => s.session.isRestoring);

  return (
    <ScreenWrapper centered>
      <AppText
        tx={LocaleKeys.session.retryConnectionTitle}
        style={style.headlineSmall.bold}
        align="center"
      />
      <AppText
        tx={LocaleKeys.session.retryConnectionMessage}
        style={style.bodyMedium.regular.textSecondary}
        align="center"
      />
      <AppButton
        variant={AppButtonVariant.Primary}
        tx={LocaleKeys.common.retry}
        loading={isRestoring}
        onPress={() =>
          dispatch(
            restoreSessionThunk({
              requireBiometric: biometricEnabled,
              biometricPrompt: l10n.session.biometricPrompt,
              allowOfflineAccess: false,
            }),
          )
        }
      />
    </ScreenWrapper>
  );
}
