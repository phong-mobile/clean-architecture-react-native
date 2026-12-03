import React from 'react';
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
      <AppText tx="placeholders.authTitle" style={style.headlineSmall.bold} align="center" />
      <AppText
        tx="placeholders.authSubtitle"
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
      <AppText tx="placeholders.mainTitle" style={style.headlineSmall.bold} align="center" />
      <AppText
        tx="placeholders.mainSubtitle"
        style={style.bodyMedium.regular.textSecondary}
        align="center"
      />
    </ScreenWrapper>
  );
}
