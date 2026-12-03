import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import React from 'react';
import { useResolvedThemeMode } from '@/shared/theme';
import { useAppSelector } from '@/store/hooks';
import { SessionStatus } from '@/store/sessionSlice';
import { linking } from './config/linking';
import { navigationRef } from './config/navigationRef';
import { AuthNavigator } from './navigators/AuthNavigator';
import { MainNavigator } from './navigators/MainNavigator';
import { BiometricLockScreen } from './screens/BiometricLockScreen';
import { RetryConnectionScreen } from './screens/RetryConnectionScreen';

export function RootNavigator() {
  const status = useAppSelector((s) => s.session.status);
  const resolvedTheme = useResolvedThemeMode();

  if (status === SessionStatus.Checking) {
    return null;
  }

  return (
    <NavigationContainer
      ref={navigationRef}
      linking={linking}
      theme={resolvedTheme === 'dark' ? DarkTheme : DefaultTheme}
    >
      {status === SessionStatus.Authenticated && <MainNavigator />}
      {status === SessionStatus.Unauthenticated && <AuthNavigator />}
      {status === SessionStatus.Locked && <BiometricLockScreen />}
      {status === SessionStatus.NetworkError && <RetryConnectionScreen />}
    </NavigationContainer>
  );
}
