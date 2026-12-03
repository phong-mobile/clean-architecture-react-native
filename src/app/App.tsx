import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { RootNavigator } from '@/navigation';
import { useResolvedThemeMode } from '@/shared/theme';
import { OfflineBanner } from '@/shared/ui/OfflineBanner';
import { AppProviders } from './AppProviders';
import { useAppBootstrap } from './useAppBootstrap';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

function AppContent() {
  const { ready } = useAppBootstrap();
  const resolvedTheme = useResolvedThemeMode();

  if (!ready) {
    return null;
  }

  return (
    <>
      <StatusBar style={resolvedTheme === 'dark' ? 'light' : 'dark'} />
      <OfflineBanner />
      <RootNavigator />
    </>
  );
}

export default function App() {
  return (
    <AppProviders>
      <AppContent />
    </AppProviders>
  );
}
