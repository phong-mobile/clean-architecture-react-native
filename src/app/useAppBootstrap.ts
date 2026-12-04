import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { appL10n, changeAppLanguage, initI18n } from '@/core/i18n';
import { logger } from '@/core/monitoring/logger';
import { registerUnauthorizedHandler } from '@/core/network/httpClient';
import { setupQueryLifecycle } from '@/core/network/queryClient';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { forceUnauthenticated, restoreSessionThunk, SessionStatus } from '@/store/sessionSlice';
import { useAutoLockOnResume } from './useAutoLockOnResume';

export function useAppBootstrap() {
  const dispatch = useAppDispatch();
  const language = useAppSelector((s) => s.settings.language);
  const biometricEnabled = useAppSelector((s) => s.settings.biometricLockEnabled);
  const sessionStatus = useAppSelector((s) => s.session.status);
  const [i18nReady, setI18nReady] = useState(false);

  useAutoLockOnResume(biometricEnabled);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      try {
        setupQueryLifecycle();
        await initI18n(language);
        if (!active) return;
        setI18nReady(true);

        // Wire 401 handler without creating circular imports between httpClient and store
        registerUnauthorizedHandler(() => {
          dispatch(forceUnauthenticated());
        });

        await dispatch(
          restoreSessionThunk({
            requireBiometric: biometricEnabled,
            biometricPrompt: appL10n.session.biometricPrompt,
          }),
        );
      } catch (error) {
        logger.error('App bootstrap failed', error);
      }
    }

    bootstrap();
    return () => {
      active = false;
    };
    // Run once after Redux Persist rehydration completes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!i18nReady) return;
    changeAppLanguage(language).catch((error) => {
      logger.warn('Failed to switch app language', error);
    });
  }, [i18nReady, language]);

  useEffect(() => {
    if (i18nReady && sessionStatus !== SessionStatus.Checking) {
      SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [i18nReady, sessionStatus]);

  return { ready: i18nReady };
}
