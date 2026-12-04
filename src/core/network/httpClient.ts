import { create as createAxios, AxiosError, InternalAxiosRequestConfig } from 'axios';
import { env } from '@/core/config/env';
import { AppLanguage, i18n, LocaleKeys } from '@/core/i18n';
import { tokenStorage } from '@/core/storage/tokenStorage';
import type { RefreshTokenHandler, UnauthorizedHandler } from '@/types/network.types';
import { AppError, AppErrorCode, normalizeApiError } from './apiError';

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

/**
 * Single-flight 401 token refresh shared across Axios (`httpClient`) and Nitro Fetch (`nitroClient`).
 * Preserves tokens on network/server failure; clears tokens and invokes `onUnauthorized` only on 401/403.
 */
export async function refreshAccessToken(triggerError?: unknown): Promise<string> {
  if (isRefreshing) {
    return new Promise((resolve, reject) => {
      failedQueue.push({ resolve, reject });
    });
  }

  isRefreshing = true;

  try {
    const storedRefreshToken = await tokenStorage.getRefreshToken();
    if (!storedRefreshToken || !refreshTokenHandler) {
      throw (
        triggerError ??
        new AppError({
          code: AppErrorCode.Unauthorized,
          status: 401,
          i18nKey: LocaleKeys.common.errors.unauthorized,
        })
      );
    }

    const nextTokens = await refreshTokenHandler(storedRefreshToken);
    await tokenStorage.setTokens(nextTokens);
    flushQueue(null, nextTokens.accessToken);
    return nextTokens.accessToken;
  } catch (refreshError) {
    const normalized = normalizeApiError(refreshError);
    flushQueue(normalized, null);

    // Preserve tokens on network/server failure; only revoke session on auth rejection (401/403).
    if (normalized.code === AppErrorCode.Unauthorized || normalized.status === 403) {
      await tokenStorage.clear();
      onUnauthorized?.();
    }
    throw normalized;
  } finally {
    isRefreshing = false;
  }
}

httpClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const newToken = await refreshAccessToken(error);
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return httpClient(originalRequest);
      } catch (refreshError) {
        return Promise.reject(normalizeApiError(refreshError));
      }
    }

    return Promise.reject(normalizeApiError(error));
  },
);
