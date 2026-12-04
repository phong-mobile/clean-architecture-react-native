import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import React from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { TamaguiProvider, Theme } from 'tamagui';
import { env } from '@/core/config/env';
import {
  QUERY_CACHE_MAX_AGE_MS,
  queryClient,
  queryPersister,
  shouldPersistQuery,
} from '@/core/network/queryClient';
import { useResolvedThemeMode } from '@/shared/theme';
import { tamaguiConfig } from '@/shared/theme/tamagui.config';
import { ErrorBoundary } from '@/shared/ui/ErrorBoundary';
import { ToastProvider } from '@/shared/ui/Toast';
import { persistor, store } from '@/store/store';

const QUERY_PERSIST_OPTIONS = {
  persister: queryPersister,
  maxAge: QUERY_CACHE_MAX_AGE_MS,
  buster: `${env.APP_ENV}-v1`,
  dehydrateOptions: {
    shouldDehydrateQuery: shouldPersistQuery,
  },
};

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
          <PersistQueryClientProvider client={queryClient} persistOptions={QUERY_PERSIST_OPTIONS}>
            <Provider store={store}>
              <PersistGate loading={null} persistor={persistor}>
                <DesignSystemProvider>{children}</DesignSystemProvider>
              </PersistGate>
            </Provider>
          </PersistQueryClientProvider>
        </ErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
