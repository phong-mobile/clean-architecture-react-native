import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { LocaleKeys } from '@/core/i18n';
import { AppError, AppErrorCode } from '@/core/network/apiError';
import {
  httpClient,
  registerRefreshTokenHandler,
  registerUnauthorizedHandler,
} from '@/core/network/httpClient';
import { tokenStorage } from '@/core/storage/tokenStorage';

function make401Adapter(config: InternalAxiosRequestConfig) {
  return Promise.reject(
    new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, null, {
      status: 401,
      statusText: 'Unauthorized',
      headers: {},
      config,
      data: {},
    }),
  );
}

describe('httpClient 401 refresh behavior', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await tokenStorage.clear();
  });

  it('preserves stored tokens when token refresh fails due to network error', async () => {
    await tokenStorage.setTokens({ accessToken: 'old-access', refreshToken: 'valid-refresh' });
    const onUnauthorized = jest.fn();
    registerUnauthorizedHandler(onUnauthorized);
    registerRefreshTokenHandler(async () => {
      throw new AppError({
        code: AppErrorCode.NetworkUnavailable,
        i18nKey: LocaleKeys.common.errors.network,
      });
    });

    await expect(
      httpClient.get('/profile', {
        adapter: make401Adapter,
      }),
    ).rejects.toMatchObject({ code: AppErrorCode.NetworkUnavailable });

    expect(onUnauthorized).not.toHaveBeenCalled();
    expect(await tokenStorage.getAccessToken()).toBe('old-access');
    expect(await tokenStorage.getRefreshToken()).toBe('valid-refresh');
  });

  it('clears tokens and notifies unauthorized when refresh endpoint rejects with 401', async () => {
    await tokenStorage.setTokens({ accessToken: 'old-access', refreshToken: 'revoked-refresh' });
    const onUnauthorized = jest.fn();
    registerUnauthorizedHandler(onUnauthorized);
    registerRefreshTokenHandler(async () => {
      throw new AppError({
        code: AppErrorCode.Unauthorized,
        status: 401,
        i18nKey: LocaleKeys.common.errors.unauthorized,
      });
    });

    await expect(
      httpClient.get('/profile', {
        adapter: make401Adapter,
      }),
    ).rejects.toMatchObject({ code: AppErrorCode.Unauthorized });

    expect(onUnauthorized).toHaveBeenCalledTimes(1);
    expect(await tokenStorage.getAccessToken()).toBeNull();
    expect(await tokenStorage.getRefreshToken()).toBeNull();
  });

  it('retries original request with refreshed access token', async () => {
    await tokenStorage.setTokens({ accessToken: 'old-access', refreshToken: 'valid-refresh' });
    registerRefreshTokenHandler(async () => ({
      accessToken: 'fresh-access',
      refreshToken: 'fresh-refresh',
    }));

    let attempt = 0;
    const res = await httpClient.get('/profile', {
      adapter: (config) => {
        attempt += 1;
        if (attempt === 1) return make401Adapter(config);
        return Promise.resolve({
          status: 200,
          statusText: 'OK',
          headers: new AxiosHeaders(),
          config,
          data: { ok: true, auth: config.headers.Authorization },
        });
      },
    });

    expect(res.data).toEqual({ ok: true, auth: 'Bearer fresh-access' });
    expect(await tokenStorage.getAccessToken()).toBe('fresh-access');
  });
});
