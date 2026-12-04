import NetInfo from '@react-native-community/netinfo';
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';
import {
  defaultShouldDehydrateQuery,
  focusManager,
  onlineManager,
  QueryClient,
  type Query,
} from '@tanstack/react-query';
import { AppState, Platform } from 'react-native';
import { queryCacheStorage } from '@/core/storage/appStorage';
import { CachePolicy, type QueryCachePolicyOptions } from '@/types/network.types';
import { AppError, AppErrorCode } from './apiError';

export { CachePolicy, type QueryCachePolicyOptions };

const MAX_QUERY_RETRIES = 2;
const STALE_TIME_SWR_MS = 30 * 1000;
const STALE_TIME_CACHE_FIRST_MS = 30 * 60 * 1000;
export const QUERY_CACHE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

/**
 * Returns standardized TanStack Query cache & persistence options for a given `CachePolicy`.
 *
 * Example:
 * ```ts
 * useQuery({
 *   queryKey: ['wallet', 'balance'],
 *   queryFn: ({ signal }) => getWalletBalanceUseCase(signal),
 *   ...getQueryCacheOptions(CachePolicy.NoCache),
 * });
 * ```
 */
export function getQueryCacheOptions(policy: CachePolicy): QueryCachePolicyOptions {
  switch (policy) {
    case CachePolicy.NoCache:
      return {
        staleTime: 0,
        gcTime: 0,
        refetchOnMount: 'always',
        refetchOnWindowFocus: true,
        refetchOnReconnect: true,
        meta: { persist: false },
      };

    case CachePolicy.NetworkFirst:
      return {
        staleTime: 0,
        gcTime: QUERY_CACHE_MAX_AGE_MS,
        refetchOnMount: 'always',
        refetchOnWindowFocus: true,
        refetchOnReconnect: true,
        meta: { persist: true },
      };

    case CachePolicy.CacheFirst:
      return {
        staleTime: STALE_TIME_CACHE_FIRST_MS,
        gcTime: QUERY_CACHE_MAX_AGE_MS,
        refetchOnMount: false,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
        meta: { persist: true },
      };

    case CachePolicy.Static:
      return {
        staleTime: Infinity,
        gcTime: QUERY_CACHE_MAX_AGE_MS,
        refetchOnMount: false,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
        meta: { persist: true },
      };

    case CachePolicy.StaleWhileRevalidate:
    default:
      return {
        staleTime: STALE_TIME_SWR_MS,
        gcTime: QUERY_CACHE_MAX_AGE_MS,
        refetchOnMount: true,
        refetchOnWindowFocus: true,
        refetchOnReconnect: true,
        meta: { persist: true },
      };
  }
}

/**
 * Prevents `CachePolicy.NoCache` queries (`meta: { persist: false }`) from ever being saved to MMKV.
 */
export function shouldPersistQuery(query: Query): boolean {
  if (query.meta?.persist === false) return false;
  return defaultShouldDehydrateQuery(query);
}

/**
 * Smart retry policy for TanStack Query:
 * - Retries transient failures (Timeout, Network, 5xx, 429) up to 2 times.
 * - Never retries client errors (400/403/404/422) or 401 (handled by single-flight refresh).
 */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (failureCount >= MAX_QUERY_RETRIES) return false;

  if (error instanceof AppError) {
    if (error.code === AppErrorCode.Unauthorized) return false;
    if (error.code === AppErrorCode.BadRequest) {
      return error.status === 429;
    }
    return (
      error.code === AppErrorCode.Timeout ||
      error.code === AppErrorCode.NetworkUnavailable ||
      error.code === AppErrorCode.ServerError
    );
  }

  return true;
}

/**
 * Exponential backoff + jitter to avoid thundering-herd spikes during backend recovery.
 */
export function computeRetryDelay(attemptIndex: number): number {
  const baseMs = Math.min(1000 * 2 ** attemptIndex, 10_000);
  const jitterMs = Math.floor(Math.random() * 400);
  return baseMs + jitterMs;
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      ...getQueryCacheOptions(CachePolicy.StaleWhileRevalidate),
      retry: shouldRetryQuery,
      retryDelay: computeRetryDelay,
    },
    mutations: {
      // Never auto-retry writes blindly to avoid duplicate transactions/orders.
      retry: false,
    },
  },
});

export const queryPersister = createSyncStoragePersister({
  storage: queryCacheStorage,
  key: 'rn-query-cache',
});

let lifecycleInitialized = false;

/**
 * Connects TanStack Query's onlineManager (NetInfo) & focusManager (AppState) once on app start.
 */
export function setupQueryLifecycle(): void {
  if (lifecycleInitialized) return;
  lifecycleInitialized = true;

  onlineManager.setEventListener((setOnline) => {
    return NetInfo.addEventListener((state) => {
      const isOnline = state.isConnected !== false && state.isInternetReachable !== false;
      setOnline(isOnline);
    });
  });

  focusManager.setEventListener((setFocused) => {
    if (Platform.OS === 'web') return;
    const subscription = AppState.addEventListener('change', (nextState) => {
      setFocused(nextState === 'active');
    });
    return () => subscription.remove();
  });
}

/**
 * Clears both in-memory TanStack Query cache and persisted MMKV `query-cache` on logout.
 * Does NOT affect persisted app settings (`themeMode`, `language`, `biometricLockEnabled`).
 */
export function clearQueryCache(): void {
  queryClient.clear();
  queryCacheStorage.clearAll();
}
