import { create as createAxios, AxiosError, InternalAxiosRequestConfig } from 'axios';
import { env } from '@/core/config/env';
import { AppLanguage, i18n } from '@/core/i18n';
import { tokenStorage } from '@/core/storage/tokenStorage';
import { AppErrorCode, normalizeApiError } from './apiError';

type RefreshTokenHandler = (
  refreshToken: string,
) => Promise<{ accessToken: string; refreshToken?: string }>;

type UnauthorizedHandler = () => void;

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

let onUnauthorized: UnauthorizedHandler | null = null;
let refreshTokenHandler: RefreshTokenHandler | null = null;

/**
 * Register a callback invoked when 401 recovery fails.
 * Keeps httpClient decoupled from Redux store (no circular dependency).
 */
export function registerUnauthorizedHandler(handler: UnauthorizedHandler): void {
  onUnauthorized = handler;
}

/**
 * Register the project's refresh-token API call during app bootstrap.
 */
export function registerRefreshTokenHandler(handler: RefreshTokenHandler): void {
  refreshTokenHandler = handler;
}

export const httpClient = createAxios({
  baseURL: env.API_URL,
  timeout: env.API_TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
  },
});

httpClient.interceptors.request.use(async (config) => {
  const accessToken = await tokenStorage.getAccessToken();
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  config.headers['Accept-Language'] = i18n.language || AppLanguage.Vi;
  return config;
});

let isRefreshing = false;
let failedQueue: {
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}[] = [];

function flushQueue(error: unknown, newToken: string | null) {
  failedQueue.forEach((pending) => {
    if (error || !newToken) {
      pending.reject(error);
    } else {
      pending.resolve(newToken);
    }
  });
  failedQueue = [];
}

httpClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({
            resolve: (token: string) => {
              originalRequest.headers.Authorization = `Bearer ${token}`;
              resolve(httpClient(originalRequest));
            },
            reject,
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const storedRefreshToken = await tokenStorage.getRefreshToken();
        if (!storedRefreshToken || !refreshTokenHandler) {
          throw error;
        }

        const nextTokens = await refreshTokenHandler(storedRefreshToken);
        await tokenStorage.setTokens(nextTokens);
        flushQueue(null, nextTokens.accessToken);

        originalRequest.headers.Authorization = `Bearer ${nextTokens.accessToken}`;
        return httpClient(originalRequest);
      } catch (refreshError) {
        const normalized = normalizeApiError(refreshError);
        flushQueue(normalized, null);

        // Preserve tokens on network/server failure; only revoke session on auth rejection (401/403).
        if (normalized.code === AppErrorCode.Unauthorized || normalized.status === 403) {
          await tokenStorage.clear();
          onUnauthorized?.();
        }
        return Promise.reject(normalized);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(normalizeApiError(error));
  },
);
