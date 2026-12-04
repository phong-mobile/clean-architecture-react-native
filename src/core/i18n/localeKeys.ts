import type {
  AppL10n,
  L10nTree,
  LocaleKey,
  LocaleKeyTree,
  LocaleTranslator,
  NestedKeyOf,
} from '@/types/i18n.types';
import en from './locales/en.json';
import vi from './locales/vi.json';

export type { AppL10n, LocaleKey, LocaleTranslator };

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

function buildLocaleKeys<T extends Record<string, unknown>>(obj: T, prefix = ''): LocaleKeyTree<T> {
  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    const nextPath = prefix ? `${prefix}.${k}` : k;
    result[k] =
      v !== null && typeof v === 'object' && !Array.isArray(v)
        ? buildLocaleKeys(v as Record<string, unknown>, nextPath)
        : nextPath;
  }
  return result as LocaleKeyTree<T>;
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
export const LocaleKeys: LocaleKeyTree<typeof vi> = buildLocaleKeys(vi);

/**
 * Builds a lazy getter tree for Flutter-like `l10n.session.lockedTitle` access.
 */
export function createL10n(t: LocaleTranslator): AppL10n {
  return buildL10nTree(vi, t);
}
