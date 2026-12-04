import {
  clearPrefetchCache,
  fetch as nitroFetch,
  prefetch as nitroPrefetch,
} from 'react-native-nitro-fetch';
import { env } from '@/core/config/env';
import { LocaleKeys } from '@/core/i18n';
import { AppError, AppErrorCode } from '@/core/network/apiError';
import {
  registerRefreshTokenHandler,
  registerUnauthorizedHandler,
} from '@/core/network/httpClient';
import { nitroClient } from '@/core/network/nitroClient';
import { tokenStorage } from '@/core/storage/tokenStorage';

const mockedFetch = nitroFetch as jest.Mock;
const mockedPrefetch = nitroPrefetch as jest.Mock;
const mockedClearCache = clearPrefetchCache as jest.Mock;

describe('nitroClient (react-native-nitro-fetch wrapper)', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await tokenStorage.clear();
  });

  it('resolves base URL and attaches auth + language headers for fetchJson', async () => {
    await tokenStorage.setTokens({ accessToken: 'token-123' });
    mockedFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      statusText: 'OK',
      json: async () => ({ items: [1, 2] }),
    });

    const data = await nitroClient.fetchJson<{ items: number[] }>('/feed', {
      prefetchKey: 'home-feed',
    });

    expect(data).toEqual({ items: [1, 2] });
    expect(mockedFetch).toHaveBeenCalledWith(
      `${env.API_URL}/feed`,
      expect.objectContaining({
        timeoutMs: env.API_TIMEOUT,
        headers: expect.objectContaining({
          Authorization: 'Bearer token-123',
          prefetchKey: 'home-feed',
          'Accept-Language': expect.any(String),
        }),
      }),
    );
  });

  it('refreshes token via shared single-flight handler and retries on 401', async () => {
    await tokenStorage.setTokens({ accessToken: 'expired', refreshToken: 'valid-refresh' });
    registerRefreshTokenHandler(async () => ({
      accessToken: 'refreshed-token',
      refreshToken: 'next-refresh',
    }));

    mockedFetch
      .mockResolvedValueOnce({ ok: false, status: 401, statusText: 'Unauthorized' })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        statusText: 'OK',
        json: async () => ({ ok: true }),
      });

    const result = await nitroClient.fetchJson<{ ok: boolean }>('/me');

    expect(result).toEqual({ ok: true });
    expect(mockedFetch).toHaveBeenCalledTimes(2);
    expect(mockedFetch.mock.calls[1][1].headers.Authorization).toBe('Bearer refreshed-token');
    expect(await tokenStorage.getAccessToken()).toBe('refreshed-token');
  });

  it('preserves tokens when refresh fails due to network error', async () => {
    await tokenStorage.setTokens({ accessToken: 'expired', refreshToken: 'valid-refresh' });
    const onUnauthorized = jest.fn();
    registerUnauthorizedHandler(onUnauthorized);
    registerRefreshTokenHandler(async () => {
      throw new AppError({
        code: AppErrorCode.NetworkUnavailable,
        i18nKey: LocaleKeys.common.errors.network,
      });
    });

    mockedFetch.mockResolvedValueOnce({ ok: false, status: 401, statusText: 'Unauthorized' });

    await expect(nitroClient.fetchJson('/me')).rejects.toMatchObject({
      code: AppErrorCode.NetworkUnavailable,
    });
    expect(onUnauthorized).not.toHaveBeenCalled();
    expect(await tokenStorage.getAccessToken()).toBe('expired');
  });

  it('forwards prefetchKey header and clears native prefetch cache', async () => {
    await tokenStorage.setTokens({ accessToken: 'token-abc' });
    await nitroClient.prefetch('/banners', 'home-banners');

    expect(mockedPrefetch).toHaveBeenCalledWith(
      `${env.API_URL}/banners`,
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer token-abc',
          prefetchKey: 'home-banners',
        }),
      }),
    );

    nitroClient.clearPrefetchCache();
    expect(mockedClearCache).toHaveBeenCalledTimes(1);
  });

  it('streams UTF-8 chunks progressively', async () => {
    const encoder = new TextEncoder();
    const chunks = [encoder.encode('Xin '), encoder.encode('chào!')];
    let index = 0;

    mockedFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      statusText: 'OK',
      body: {
        getReader: () => ({
          read: async () =>
            index < chunks.length
              ? { done: false, value: chunks[index++] }
              : { done: true, value: undefined },
          releaseLock: jest.fn(),
        }),
      },
    });

    const received: string[] = [];
    await nitroClient.stream('/chat/stream', (chunk) => received.push(chunk));

    expect(received).toEqual(['Xin ', 'chào!']);
    expect(mockedFetch).toHaveBeenCalledWith(
      `${env.API_URL}/chat/stream`,
      expect.objectContaining({ stream: true }),
    );
  });

  it('encodes query params (omitting null/undefined) and never sends Bearer token to 3rd-party origins', async () => {
    await tokenStorage.setTokens({ accessToken: 'secret-token' });
    mockedFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      statusText: 'OK',
      json: async () => ({ ok: true }),
    });

    await nitroClient.fetchJson('https://third-party.example.com/search', {
      params: { q: 'xin chào', page: 2, empty: undefined, nil: null },
    });

    const [calledUrl, calledInit] = mockedFetch.mock.calls[0];
    expect(calledUrl).toBe('https://third-party.example.com/search?q=xin+ch%C3%A0o&page=2');
    expect(calledInit.headers.Authorization).toBeUndefined();
  });

  it('returns undefined cleanly on 204 No Content without calling res.json()', async () => {
    const jsonSpy = jest.fn();
    mockedFetch.mockResolvedValueOnce({
      ok: true,
      status: 204,
      statusText: 'No Content',
      json: jsonSpy,
    });

    const res = await nitroClient.fetchJson('/items/1', { method: 'DELETE' });
    expect(res).toBeUndefined();
    expect(jsonSpy).not.toHaveBeenCalled();
  });
});
