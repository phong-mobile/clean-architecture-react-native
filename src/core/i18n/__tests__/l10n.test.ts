import { createL10n, LocaleKeys } from '@/core/i18n';

describe('Zero-codegen i18n (LocaleKeys & createL10n)', () => {
  it('derives dotted key strings directly from locale JSON', () => {
    expect(LocaleKeys.session.lockedTitle).toBe('session.lockedTitle');
    expect(LocaleKeys.common.errors.network).toBe('common.errors.network');
  });

  it('lazily resolves nested locale keys via dot access', () => {
    const spy = jest.fn((key: string) => `[${key}]`);
    const l10n = createL10n(spy);

    expect(spy).not.toHaveBeenCalled();

    expect(l10n.session.lockedTitle).toBe('[session.lockedTitle]');
    expect(l10n.common.errors.network).toBe('[common.errors.network]');

    expect(spy).toHaveBeenCalledTimes(2);
    expect(spy).toHaveBeenNthCalledWith(1, 'session.lockedTitle');
    expect(spy).toHaveBeenNthCalledWith(2, 'common.errors.network');
  });
});
