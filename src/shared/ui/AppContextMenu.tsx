import React, { useMemo } from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import { MenuView, type MenuAction, type NativeActionEvent } from '@expo/ui/community/menu';
import { useAppTranslation, type LocaleKey } from '@/core/i18n';
import { useExpoUITheme, type ExpoUIThemeTokens } from '@/shared/theme/useExpoUITheme';
import type { AppContextMenuAction, AppContextMenuRef } from '@/types/ui.types';

export type { AppContextMenuAction, AppContextMenuRef };

export interface AppContextMenuProps {
  ref?: React.Ref<AppContextMenuRef>;
  title?: string;
  titleTx?: LocaleKey;
  actions: AppContextMenuAction[];
  onPressAction?: (actionId: string, event: NativeActionEvent) => void;
  onOpenMenu?: () => void;
  onCloseMenu?: () => void;
  shouldOpenOnLongPress?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  children: React.ReactNode;
}

/**
 * Pure mapper translating `AppContextMenuAction` items into `@expo/ui/community/menu`
 * `MenuAction` objects with Figma Design System colors and localized titles applied.
 */
export function resolveContextMenuActions(
  actions: AppContextMenuAction[],
  theme: ExpoUIThemeTokens,
  translateFn: (key: LocaleKey) => string,
): MenuAction[] {
  return actions.map((action) => {
    const { titleTx, title, subactions, titleColor, imageColor, ...rest } = action;
    const isDestructive = Boolean(rest.attributes?.destructive);
    const resolvedTitle = titleTx ? translateFn(titleTx) : (title ?? rest.id ?? '');

    return {
      ...rest,
      title: resolvedTitle,
      titleColor: titleColor ?? (isDestructive ? theme.dangerColor : theme.textPrimaryColor),
      imageColor: imageColor ?? (isDestructive ? theme.dangerColor : theme.textSecondaryColor),
      subactions: subactions
        ? resolveContextMenuActions(subactions, theme, translateFn)
        : undefined,
    };
  });
}

/**
 * Native SwiftUI Menu / ContextMenu & Jetpack Compose DropdownMenu synced with Figma Design System tokens.
 */
export function AppContextMenu({
  ref,
  title,
  titleTx,
  actions,
  onPressAction,
  onOpenMenu,
  onCloseMenu,
  shouldOpenOnLongPress = false,
  style,
  testID,
  children,
}: AppContextMenuProps) {
  const { t } = useAppTranslation();
  const theme = useExpoUITheme();

  const resolvedTitle = titleTx ? t(titleTx) : title;
  const resolvedActions = useMemo(
    () => resolveContextMenuActions(actions, theme, t),
    [actions, theme, t],
  );

  return (
    <MenuView
      ref={ref}
      title={resolvedTitle}
      colorScheme={theme.colorScheme}
      actions={resolvedActions}
      onPressAction={
        onPressAction ? (event) => onPressAction(event.nativeEvent.event, event) : undefined
      }
      onOpenMenu={onOpenMenu}
      onCloseMenu={onCloseMenu}
      shouldOpenOnLongPress={shouldOpenOnLongPress}
      style={style}
      testID={testID}
    >
      {children}
    </MenuView>
  );
}
