import type { RequestCache, RequestPriority, RequestRedirect } from 'react-native-nitro-fetch';
import type { LocaleKey } from './i18n.types';

export enum AppErrorCode {
  NetworkUnavailable = 'NETWORK_UNAVAILABLE',
  Timeout = 'TIMEOUT',
  Unauthorized = 'UNAUTHORIZED',
  ServerError = 'SERVER_ERROR',
  BadRequest = 'BAD_REQUEST',
  Unknown = 'UNKNOWN',
}

export interface AppErrorParams {
  code: AppErrorCode;
  i18nKey: LocaleKey;
  status?: number;
  message?: string;
  cause?: unknown;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken?: string;
}

export type RefreshTokenHandler = (refreshToken: string) => Promise<AuthTokens>;

export type UnauthorizedHandler = () => void;

export type QueryParams = Record<string, string | number | boolean | null | undefined>;

/**
 * Standardized cache policies for TanStack Query (inspired by large-scale mobile apps).
 * Pass to `getQueryCacheOptions(CachePolicy.X)` inside `useQuery(...)`.
 */
export enum CachePolicy {
  /** Real-time sensitive data (balance, payment status, flash-sale stock, OTP): never persisted to disk. */
  NoCache = 'no_cache',
  /** Always fetch fresh when online; fall back to cached data only while offline. */
  NetworkFirst = 'network_first',
  /** Instant cached render + silent background refresh (feeds, lists, notifications, profile). */
  StaleWhileRevalidate = 'stale_while_revalidate',
  /** Prefer cache for 30 minutes to save bandwidth/battery (categories, banners, app config). */
  CacheFirst = 'cache_first',
  /** Virtually immutable data within a session (provinces, countries, reference tables). */
  Static = 'static',
}

export interface QueryCachePolicyOptions {
  staleTime: number;
  gcTime: number;
  refetchOnMount: boolean | 'always';
  refetchOnWindowFocus: boolean;
  refetchOnReconnect: boolean;
  meta: { persist: boolean };
}

export interface NitroRequestOptions extends Omit<RequestInit, 'headers'> {
  headers?: Record<string, string>;
  /** Safely encoded query parameters (null/undefined values are omitted). */
  params?: QueryParams;
  /** Matches a previous `nitroClient.prefetch(...)` / `prefetchOnAppStart(...)` call. */
  prefetchKey?: string;
  /** Enable progressive chunk streaming (`ReadableStream`). */
  stream?: boolean;
  timeoutMs?: number;
  priority?: RequestPriority;
  redirect?: RequestRedirect;
  cache?: RequestCache;
  /** Skip Authorization header for public endpoints. */
  skipAuth?: boolean;
}
