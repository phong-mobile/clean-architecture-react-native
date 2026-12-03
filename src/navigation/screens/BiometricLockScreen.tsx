import React from 'react';
import { useL10n } from '@/core/i18n';
import { useAppStyle } from '@/shared/theme';
import { AppButton, AppButtonVariant } from '@/shared/ui/AppButton';
import { AppText } from '@/shared/ui/AppText';
import { ScreenWrapper } from '@/shared/ui/ScreenWrapper';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { clearSessionThunk, restoreSessionThunk } from '@/store/sessionSlice';

export function BiometricLockScreen() {
  const style = useAppStyle();
  const l10n = useL10n();
  const dispatch = useAppDispatch();
  const isRestoring = useAppSelector((s) => s.session.isRestoring);

  return (
    <ScreenWrapper centered>
      <AppText tx="session.lockedTitle" style={style.headlineSmall.bold} align="center" />
      <AppText
        tx="session.lockedMessage"
        style={style.bodyMedium.regular.textSecondary}
        align="center"
      />
      <AppButton
        variant={AppButtonVariant.Primary}
        tx="session.unlockButton"
        loading={isRestoring}
        onPress={() =>
          dispatch(
            restoreSessionThunk({
              requireBiometric: true,
              biometricPrompt: l10n.session.biometricPrompt,
            }),
          )
        }
      />
      <AppButton
        variant={AppButtonVariant.Outline}
        tx="session.signOutButton"
        disabled={isRestoring}
        onPress={() => dispatch(clearSessionThunk())}
      />
    </ScreenWrapper>
  );
}
