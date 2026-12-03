import { AppColors, Figma, getAppStyle, resolveThemeMode, ResponsiveMode } from '@/shared/theme';
import { ThemeMode } from '@/store/settingsSlice';

describe('useAppStyle / ChainableTextStyle', () => {
  it('supports Flutter-style chaining and immutable copyWith overrides', () => {
    const style = getAppStyle('light', ResponsiveMode.Mobile);
    const base = style.bodyMedium;

    const selected = base.regular.copyWith({
      color: AppColors.primary,
      letterSpacing: 0.5,
    });
    const unselected = base.regular.copyWith({
      color: AppColors.black,
    });

    expect(selected.fontSize).toBe(Figma.typography.mobile.fontSize.bodyMd);
    expect(selected.lineHeight).toBe(Figma.typography.mobile.lineHeight.lhBodyMd);
    expect(selected.fontWeight).toBe('400');
    expect(selected.color).toBe(AppColors.primary);
    expect(selected.letterSpacing).toBe(0.5);

    expect(unselected.color).toBe(AppColors.black);
    expect(unselected.letterSpacing).toBeUndefined();

    // Base cached style must remain untouched
    expect(base.color).toBe(Figma.color.light.textPrimary);
    expect(base.letterSpacing).toBeUndefined();
  });

  it('allows chaining getters after copyWith and adapts to theme/responsive mode', () => {
    const darkTablet = getAppStyle('dark', ResponsiveMode.Tablet);
    const styled = darkTablet.headlineSmall.copyWith({ textDecorationLine: 'underline' }).bold
      .danger;

    expect(styled.fontSize).toBe(Figma.typography.tablet.fontSize.titleLg);
    expect(styled.fontWeight).toBe('700');
    expect(styled.color).toBe(Figma.color.dark.danger);
    expect(styled.textDecorationLine).toBe('underline');
  });

  it('resolves ThemeMode.System against OS color scheme', () => {
    expect(resolveThemeMode(ThemeMode.System, 'dark')).toBe('dark');
    expect(resolveThemeMode(ThemeMode.System, 'light')).toBe('light');
    expect(resolveThemeMode(ThemeMode.System, null)).toBe('light');
    expect(resolveThemeMode(ThemeMode.Dark, 'light')).toBe('dark');
    expect(resolveThemeMode(ThemeMode.Light, 'dark')).toBe('light');
  });
});
