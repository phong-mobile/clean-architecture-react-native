import React from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { TamaguiProvider, Theme } from 'tamagui';
import { useResolvedThemeMode } from '@/shared/theme';
import { tamaguiConfig } from '@/shared/theme/tamagui.config';
import { ErrorBoundary } from '@/shared/ui/ErrorBoundary';
import { ToastProvider } from '@/shared/ui/Toast';
import { persistor, store } from '@/store/store';

function DesignSystemProvider({ children }: { children: React.ReactNode }) {
  const resolvedTheme = useResolvedThemeMode();

  return (
    <TamaguiProvider config={tamaguiConfig} defaultTheme={resolvedTheme}>
      <Theme name={resolvedTheme}>
        <ToastProvider>{children}</ToastProvider>
      </Theme>
    </TamaguiProvider>
  );
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ErrorBoundary>
          <Provider store={store}>
            <PersistGate loading={null} persistor={persistor}>
              <DesignSystemProvider>{children}</DesignSystemProvider>
            </PersistGate>
          </Provider>
        </ErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
