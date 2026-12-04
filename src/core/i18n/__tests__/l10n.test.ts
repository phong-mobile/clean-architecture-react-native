import { createL10n, LocaleKeys, type LocaleKey } from '@/core/i18n';

describe('Zero-codegen i18n (LocaleKeys & createL10n)', () => {
  it('derives branded dotted key strings directly from locale JSON', () => {
    const acceptLocaleKey = (key: LocaleKey): string => key;

    expect(acceptLocaleKey(LocaleKeys.session.lockedTitle)).toBe('session.lockedTitle');
    expect(acceptLocaleKey(LocaleKeys.common.errors.network)).toBe('common.errors.network');

    // @ts-expect-error Raw string literals must be rejected — callers must use LocaleKeys.*
    acceptLocaleKey('session.lockedTitle');
  });

  it('lazily resolves nested locale keys via dot access', () => {
    const spy = jest.fn((key: LocaleKey) => `[${key}]`);
    const l10n = createL10n(spy);

    expect(spy).not.toHaveBeenCalled();

    expect(l10n.session.lockedTitle).toBe('[session.lockedTitle]');
    expect(l10n.common.errors.network).toBe('[common.errors.network]');

    expect(spy).toHaveBeenCalledTimes(2);
    expect(spy).toHaveBeenNthCalledWith(1, LocaleKeys.session.lockedTitle);
    expect(spy).toHaveBeenNthCalledWith(2, LocaleKeys.common.errors.network);
  });
});
