import en from './locales/en.json';
import vi from './locales/vi.json';

type NestedKeyOf<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends Record<string, unknown>
    ? NestedKeyOf<T[K], Prefix extends '' ? K : `${Prefix}.${K}`>
    : Prefix extends ''
      ? K
      : `${Prefix}.${K}`;
}[keyof T & string];

type KeyTree<T, Prefix extends string = ''> = {
  readonly [K in keyof T & string]: T[K] extends Record<string, unknown>
    ? KeyTree<T[K], Prefix extends '' ? K : `${Prefix}.${K}`>
    : Prefix extends ''
      ? K
      : `${Prefix}.${K}`;
};

type L10nTree<T> = {
  readonly [K in keyof T & string]: T[K] extends Record<string, unknown> ? L10nTree<T[K]> : string;
};

type EnsureLocaleParity<Base, Target> = [Exclude<NestedKeyOf<Base>, NestedKeyOf<Target>>] extends [
  never,
]
  ? [Exclude<NestedKeyOf<Target>, NestedKeyOf<Base>>] extends [never]
    ? true
    : { extraKeysInTarget: Exclude<NestedKeyOf<Target>, NestedKeyOf<Base>> }
  : { missingKeysInTarget: Exclude<NestedKeyOf<Base>, NestedKeyOf<Target>> };

// Compile-time parity check: `yarn typecheck` fails immediately if en.json diverges from vi.json.
const _verifyEnLocaleParity: EnsureLocaleParity<typeof vi, typeof en> = true;
void _verifyEnLocaleParity;

export type LocaleKey = NestedKeyOf<typeof vi>;

export type LocaleTranslator = (key: LocaleKey, params?: Record<string, string | number>) => string;

export type AppL10n = L10nTree<typeof vi>;

function buildLocaleKeys<T extends Record<string, unknown>>(obj: T, prefix = ''): KeyTree<T> {
  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    const nextPath = prefix ? `${prefix}.${k}` : k;
    result[k] =
      v !== null && typeof v === 'object' && !Array.isArray(v)
        ? buildLocaleKeys(v as Record<string, unknown>, nextPath)
        : nextPath;
  }
  return result as KeyTree<T>;
}

function buildL10nTree<T extends Record<string, unknown>>(
  obj: T,
  t: LocaleTranslator,
  prefix = '',
): L10nTree<T> {
  const target: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    const nextPath = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      target[k] = buildL10nTree(v as Record<string, unknown>, t, nextPath);
    } else {
      Object.defineProperty(target, k, {
        enumerable: true,
        get: () => t(nextPath as LocaleKey),
      });
    }
  }
  return target as L10nTree<T>;
}

/**
 * Zero-codegen key tree derived directly from `locales/vi.json`.
 * Adding a key to `vi.json` & `en.json` immediately updates autocomplete with no script required.
 */
export const LocaleKeys: KeyTree<typeof vi> = buildLocaleKeys(vi);

/**
 * Builds a lazy getter tree for Flutter-like `l10n.session.lockedTitle` access.
 */
export function createL10n(t: LocaleTranslator): AppL10n {
  return buildL10nTree(vi, t);
}
