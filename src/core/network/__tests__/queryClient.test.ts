import { LocaleKeys } from '@/core/i18n';
import { AppError, AppErrorCode } from '@/core/network/apiError';
import {
  CachePolicy,
  clearQueryCache,
  computeRetryDelay,
  getQueryCacheOptions,
  queryClient,
  shouldPersistQuery,
  shouldRetryQuery,
} from '@/core/network/queryClient';
import { appStorage, queryCacheStorage } from '@/core/storage/appStorage';

describe('queryClient (TanStack Query + MMKV)', () => {
  beforeEach(() => {
    clearQueryCache();
    appStorage.clearAll();
  });

  afterEach(() => {
    clearQueryCache();
  });

  it('retries transient errors up to 2 times and skips 401 / 4xx client errors', () => {
    const networkErr = new AppError({
      code: AppErrorCode.NetworkUnavailable,
      i18nKey: LocaleKeys.common.errors.network,
    });
    const timeoutErr = new AppError({
      code: AppErrorCode.Timeout,
      i18nKey: LocaleKeys.common.errors.timeout,
    });
    const serverErr = new AppError({
      code: AppErrorCode.ServerError,
      status: 503,
      i18nKey: LocaleKeys.common.errors.server,
    });
    const rateLimitErr = new AppError({
      code: AppErrorCode.BadRequest,
      status: 429,
      i18nKey: LocaleKeys.common.errors.unknown,
    });
    const badReqErr = new AppError({
      code: AppErrorCode.BadRequest,
      status: 400,
      i18nKey: LocaleKeys.common.errors.unknown,
    });
    const unauthErr = new AppError({
      code: AppErrorCode.Unauthorized,
      status: 401,
      i18nKey: LocaleKeys.common.errors.unauthorized,
    });

    expect(shouldRetryQuery(0, networkErr)).toBe(true);
    expect(shouldRetryQuery(1, timeoutErr)).toBe(true);
    expect(shouldRetryQuery(0, serverErr)).toBe(true);
    expect(shouldRetryQuery(0, rateLimitErr)).toBe(true);
    expect(shouldRetryQuery(2, networkErr)).toBe(false);

    expect(shouldRetryQuery(0, badReqErr)).toBe(false);
    expect(shouldRetryQuery(0, unauthErr)).toBe(false);
  });

  it('applies exponential backoff with jitter capped at ~10.4s', () => {
    const d0 = computeRetryDelay(0);
    const d1 = computeRetryDelay(1);
    const d5 = computeRetryDelay(5);

    expect(d0).toBeGreaterThanOrEqual(1000);
    expect(d0).toBeLessThan(1400);
    expect(d1).toBeGreaterThanOrEqual(2000);
    expect(d1).toBeLessThan(2400);
    expect(d5).toBeGreaterThanOrEqual(10_000);
    expect(d5).toBeLessThan(10_400);
  });

  it('clears query cache on logout without touching app settings storage', () => {
    appStorage.set('persist:root', '{"themeMode":"dark"}');
    queryCacheStorage.setItem('rn-query-cache', '{"queries":[]}');
    queryClient.setQueryData(['profile', '1'], { id: '1' });

    clearQueryCache();

    expect(queryClient.getQueryData(['profile', '1'])).toBeUndefined();
    expect(queryCacheStorage.getItem('rn-query-cache')).toBeNull();
    expect(appStorage.getString('persist:root')).toBe('{"themeMode":"dark"}');
  });

  it('returns proper cache options per CachePolicy and blocks MMKV persistence for NoCache', () => {
    const noCache = getQueryCacheOptions(CachePolicy.NoCache);
    const networkFirst = getQueryCacheOptions(CachePolicy.NetworkFirst);
    const swr = getQueryCacheOptions(CachePolicy.StaleWhileRevalidate);
    const cacheFirst = getQueryCacheOptions(CachePolicy.CacheFirst);
    const staticPolicy = getQueryCacheOptions(CachePolicy.Static);

    expect(noCache).toMatchObject({ staleTime: 0, gcTime: 0, meta: { persist: false } });
    expect(networkFirst).toMatchObject({
      staleTime: 0,
      refetchOnMount: 'always',
      meta: { persist: true },
    });
    expect(swr).toMatchObject({ staleTime: 30_000, meta: { persist: true } });
    expect(cacheFirst).toMatchObject({
      staleTime: 30 * 60 * 1000,
      refetchOnMount: false,
      meta: { persist: true },
    });
    expect(staticPolicy).toMatchObject({ staleTime: Infinity, meta: { persist: true } });

    queryClient.setQueryData(['wallet', 'balance'], { vnd: 100_000 });
    const query = queryClient.getQueryCache().find({ queryKey: ['wallet', 'balance'] })!;
    query.setOptions({ queryKey: ['wallet', 'balance'], ...noCache });
    expect(shouldPersistQuery(query)).toBe(false);
  });
});
