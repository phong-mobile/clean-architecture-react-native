import i18n, { changeLanguage, t as translateKey, use as registerI18nPlugin } from 'i18next';
import { useMemo } from 'react';
import { initReactI18next, useTranslation } from 'react-i18next';
import {
  AppLanguage,
  type AppL10n,
  type LocaleKey,
  type TranslateParams,
} from '@/types/i18n.types';
import { createL10n } from './localeKeys';
import en from './locales/en.json';
import vi from './locales/vi.json';

export { AppLanguage, type TranslateParams };

export const resources = {
  [AppLanguage.Vi]: { translation: vi },
  [AppLanguage.En]: { translation: en },
} as const;

let initialized = false;

export async function initI18n(language: AppLanguage = AppLanguage.Vi): Promise<typeof i18n> {
  if (!initialized) {
    await registerI18nPlugin(initReactI18next).init({
      resources,
      lng: language,
      fallbackLng: AppLanguage.Vi,
      interpolation: {
        escapeValue: false,
      },
    });
    initialized = true;
  } else if (i18n.language !== language) {
    await changeLanguage(language);
  }
  return i18n;
}

export async function changeAppLanguage(language: AppLanguage): Promise<void> {
  if (!initialized) {
    await initI18n(language);
    return;
  }
  await changeLanguage(language);
}

/**
 * Type-safe translate helper for non-component files (bootstrap, ErrorBoundary, etc.).
 */
export function translate(key: LocaleKey, params?: TranslateParams): string {
  const rawKey: string = key;
  return params ? translateKey(rawKey, params) : translateKey(rawKey);
}

/**
 * Flutter-like dot-access translations for non-component files: `appL10n.session.biometricPrompt`.
 */
export const appL10n: AppL10n = createL10n(translate);

/**
 * Type-safe translation hook exposing both `t(key)` and Flutter-like `l10n.session.lockedTitle`.
 */
export function useAppTranslation() {
  const { t, i18n: instance } = useTranslation();

  const translateScoped = useMemo(
    () => (key: LocaleKey, params?: TranslateParams) => {
      const rawKey: string = key;
      return params ? t(rawKey, params) : t(rawKey);
    },
    [t],
  );

  const l10n = useMemo(() => createL10n(translateScoped), [translateScoped]);

  return {
    t: translateScoped,
    l10n,
    i18n: instance,
  };
}

/**
 * Shorthand hook for Flutter-like `l10n.session.lockedTitle` (auto re-renders on language change).
 */
export function useL10n(): AppL10n {
  return useAppTranslation().l10n;
}

export default i18n;
