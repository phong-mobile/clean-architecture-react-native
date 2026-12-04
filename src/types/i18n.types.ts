import type vi from '@/core/i18n/locales/vi.json';

export enum AppLanguage {
  Vi = 'vi',
  En = 'en',
}

export type TranslateParams = Record<string, string | number>;

declare const LOCALE_KEY_BRAND: unique symbol;

/**
 * Branded (nominal) locale key type.
 * At runtime it is a plain dotted key string for `i18next`, but at compile time
 * raw string literals (e.g. `tx="common.retry"`) are rejected — callers must use
 * `LocaleKeys.*` (e.g. `tx={LocaleKeys.common.retry}`).
 */
export type BrandedLocaleKey<K extends string = string> = K & {
  readonly [LOCALE_KEY_BRAND]: true;
};

export type NestedKeyOf<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends Record<string, unknown>
    ? NestedKeyOf<T[K], Prefix extends '' ? K : `${Prefix}.${K}`>
    : Prefix extends ''
      ? K
      : `${Prefix}.${K}`;
}[keyof T & string];

export type LocaleKeyTree<T, Prefix extends string = ''> = {
  readonly [K in keyof T & string]: T[K] extends Record<string, unknown>
    ? LocaleKeyTree<T[K], Prefix extends '' ? K : `${Prefix}.${K}`>
    : BrandedLocaleKey<Prefix extends '' ? K : `${Prefix}.${K}`>;
};

export type L10nTree<T> = {
  readonly [K in keyof T & string]: T[K] extends Record<string, unknown> ? L10nTree<T[K]> : string;
};

export type LocaleKey = BrandedLocaleKey<NestedKeyOf<typeof vi>>;

export type LocaleTranslator = (key: LocaleKey, params?: TranslateParams) => string;

export type AppL10n = L10nTree<typeof vi>;
