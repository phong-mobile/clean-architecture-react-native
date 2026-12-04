import { LocaleKeys, type LocaleKey } from '@/core/i18n';
import { FigmaColor } from '@/shared/theme/generated/figmaTokens.gen';
import { resolveExpoUITheme } from '@/shared/theme/useExpoUITheme';
import { resolveContextMenuActions } from '@/shared/ui/AppContextMenu';

describe('Expo UI Design System sync', () => {
  it('maps light Figma tokens to Expo UI theme tokens', () => {
    const tokens = resolveExpoUITheme('light');

    expect(tokens.colorScheme).toBe('light');
    expect(tokens.seedColor).toBe(FigmaColor.light.primary);
    expect(tokens.accentColor).toBe(FigmaColor.light.primary);
    expect(tokens.tintColor).toBe(FigmaColor.light.primary);
    expect(tokens.surfaceColor).toBe(FigmaColor.light.surface);
    expect(tokens.borderColor).toBe(FigmaColor.light.border);
    expect(tokens.textPrimaryColor).toBe(FigmaColor.light.textPrimary);
    expect(tokens.textSecondaryColor).toBe(FigmaColor.light.textSecondary);
    expect(tokens.dangerColor).toBe(FigmaColor.light.danger);
    expect(tokens.slider).toEqual({
      minimumTrackTintColor: FigmaColor.light.primary,
      maximumTrackTintColor: FigmaColor.light.border,
      thumbTintColor: FigmaColor.light.primary,
    });
  });

  it('maps dark Figma tokens to Expo UI theme tokens', () => {
    const tokens = resolveExpoUITheme('dark');

    expect(tokens.colorScheme).toBe('dark');
    expect(tokens.seedColor).toBe(FigmaColor.dark.primary);
    expect(tokens.accentColor).toBe(FigmaColor.dark.primary);
    expect(tokens.dangerColor).toBe(FigmaColor.dark.danger);
    expect(tokens.slider).toEqual({
      minimumTrackTintColor: FigmaColor.dark.primary,
      maximumTrackTintColor: FigmaColor.dark.border,
      thumbTintColor: FigmaColor.dark.primary,
    });
  });

  it('syncs AppContextMenu actions with Figma colors, destructive styling, i18n, and nested subactions', () => {
    const theme = resolveExpoUITheme('dark');
    const mockTranslate = (key: LocaleKey) => `tx:${key}`;

    const resolved = resolveContextMenuActions(
      [
        { id: 'retry', titleTx: LocaleKeys.common.retry },
        { id: 'delete', title: 'Delete', attributes: { destructive: true } },
        {
          id: 'more',
          title: 'More',
          titleColor: '#123456',
          subactions: [{ id: 'cancel', titleTx: LocaleKeys.common.cancel }],
        },
      ],
      theme,
      mockTranslate,
    );

    expect(resolved[0]).toMatchObject({
      id: 'retry',
      title: 'tx:common.retry',
      titleColor: FigmaColor.dark.textPrimary,
      imageColor: FigmaColor.dark.textSecondary,
    });

    expect(resolved[1]).toMatchObject({
      id: 'delete',
      title: 'Delete',
      titleColor: FigmaColor.dark.danger,
      imageColor: FigmaColor.dark.danger,
    });

    expect(resolved[2]).toMatchObject({
      id: 'more',
      title: 'More',
      titleColor: '#123456',
      imageColor: FigmaColor.dark.textSecondary,
      subactions: [
        expect.objectContaining({
          id: 'cancel',
          title: 'tx:common.cancel',
          titleColor: FigmaColor.dark.textPrimary,
        }),
      ],
    });
  });
});
