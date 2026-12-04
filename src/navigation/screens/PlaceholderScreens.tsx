import React from 'react';
import { LocaleKeys } from '@/core/i18n';
import { useAppStyle } from '@/shared/theme';
import { AppText } from '@/shared/ui/AppText';
import { ScreenWrapper } from '@/shared/ui/ScreenWrapper';

/**
 * Starter placeholder screens — remove once real feature screens are mounted in AuthNavigator / MainNavigator.
 */
export function AuthPlaceholderScreen() {
  const style = useAppStyle();

  return (
    <ScreenWrapper centered>
      <AppText
        tx={LocaleKeys.placeholders.authTitle}
        style={style.headlineSmall.bold}
        align="center"
      />
      <AppText
        tx={LocaleKeys.placeholders.authSubtitle}
        style={style.bodyMedium.regular.textSecondary}
        align="center"
      />
    </ScreenWrapper>
  );
}

export function MainPlaceholderScreen() {
  const style = useAppStyle();

  return (
    <ScreenWrapper centered>
      <AppText
        tx={LocaleKeys.placeholders.mainTitle}
        style={style.headlineSmall.bold}
        align="center"
      />
      <AppText
        tx={LocaleKeys.placeholders.mainSubtitle}
        style={style.bodyMedium.regular.textSecondary}
        align="center"
      />
    </ScreenWrapper>
  );
}
