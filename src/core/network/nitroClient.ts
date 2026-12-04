import {
  clearPrefetchCache as clearNativePrefetchCache,
  clearTokenRefresh,
  fetch as nitroFetch,
  prefetch as nitroPrefetch,
  prefetchOnAppStart as nitroPrefetchOnAppStart,
  removeAllFromAutoprefetch,
} from 'react-native-nitro-fetch';
import { env } from '@/core/config/env';
import { AppLanguage, i18n, LocaleKeys } from '@/core/i18n';
import { tokenStorage } from '@/core/storage/tokenStorage';
import type { NitroRequestOptions, QueryParams } from '@/types/network.types';
import { AppError, AppErrorCode } from './apiError';
import { refreshAccessToken } from './httpClient';

export type { NitroRequestOptions, QueryParams };

const API_ORIGIN = new URL(env.API_URL).origin;

function isSameApiOrigin(url: string): boolean {
  try {
    return new URL(url).origin === API_ORIGIN;
  } catch {
    return false;
  }
}

function resolveUrl(pathOrUrl: string, params?: QueryParams): string {
  let url: string;
  if (/^https?:\/\//i.test(pathOrUrl)) {
    url = pathOrUrl;
  } else {
    const base = env.API_URL.replace(/\/+$/, '');
    const path = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
    url = `${base}${path}`;
  }

  if (!params) return url;

  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) {
      search.append(key, String(value));
    }
  }
  const query = search.toString();
  if (!query) return url;

  return `${url}${url.includes('?') ? '&' : '?'}${query}`;
}

async function buildHeaders(
  url: string,
  options?: NitroRequestOptions,
): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Accept-Language': i18n.language || AppLanguage.Vi,
    ...options?.headers,
  };

  if (options?.prefetchKey && !headers.prefetchKey) {
    headers.prefetchKey = options.prefetchKey;
  }

  const isFormData = typeof FormData !== 'undefined' && options?.body instanceof FormData;
  if (!isFormData && options?.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  // Never leak first-party Bearer tokens to third-party origins.
  const shouldAttachAuth = !options?.skipAuth && !headers.Authorization && isSameApiOrigin(url);
  if (shouldAttachAuth) {
    const accessToken = await tokenStorage.getAccessToken();
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    }
  }

  return headers;
}

function toHttpAppError(status: number, statusText?: string): AppError {
  if (status === 401) {
    return new AppError({
      code: AppErrorCode.Unauthorized,
      status,
      message: statusText || undefined,
      i18nKey: LocaleKeys.common.errors.unauthorized,
    });
  }
  if (status >= 500) {
    return new AppError({
      code: AppErrorCode.ServerError,
      status,
      message: statusText || undefined,
      i18nKey: LocaleKeys.common.errors.server,
    });
  }
  return new AppError({
    code: AppErrorCode.BadRequest,
    status,
    message: statusText || undefined,
    i18nKey: LocaleKeys.common.errors.unknown,
  });
}

function normalizeFetchFailure(error: unknown): AppError {
  if (error instanceof AppError) return error;

  if (error instanceof Error) {
    if (error.name === 'TimeoutError' || /timeout/i.test(error.message)) {
      return new AppError({
        code: AppErrorCode.Timeout,
        message: error.message,
        i18nKey: LocaleKeys.common.errors.timeout,
        cause: error,
      });
    }
    return new AppError({
      code: AppErrorCode.NetworkUnavailable,
      message: error.message,
      i18nKey: LocaleKeys.common.errors.network,
      cause: error,
    });
  }

  return new AppError({
    code: AppErrorCode.Unknown,
    i18nKey: LocaleKeys.common.errors.unknown,
    cause: error,
  });
}

async function executeRequest(
  pathOrUrl: string,
  options: NitroRequestOptions = {},
  hasRetried = false,
): Promise<Response> {
  const { params, skipAuth, prefetchKey: _prefetchKey, ...requestInit } = options;
  const url = resolveUrl(pathOrUrl, params);
  const headers = await buildHeaders(url, options);

  let response: Response;
  try {
    response = await nitroFetch(url, {
      ...requestInit,
      headers,
      timeoutMs: options.timeoutMs ?? env.API_TIMEOUT,
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw error;
    }
    throw normalizeFetchFailure(error);
  }

  if (response.status === 401 && !skipAuth && !hasRetried && isSameApiOrigin(url)) {
    const freshToken = await refreshAccessToken(toHttpAppError(401, response.statusText));
    return executeRequest(
      pathOrUrl,
      {
        ...options,
        headers: {
          ...options.headers,
          Authorization: `Bearer ${freshToken}`,
        },
      },
      true,
    );
  }

  if (!response.ok) {
    throw toHttpAppError(response.status, response.statusText);
  }

  return response;
}

/**
 * High-performance native HTTP client powered by `react-native-nitro-fetch` (Cronet / URLSession).
 * Runs alongside Axios (`httpClient`) sharing the same auth tokens, language headers, `AppError` model,
 * and single-flight 401 refresh queue.
 *
 * Best suited for:
 * - Prefetching before screen mount or on cold app start (`prefetch`, `prefetchOnAppStart`)
 * - Streaming / SSE responses (`stream`)
 * - Heavy payloads & HTTP/3 endpoints (`fetchJson`, `request`)
 */
export const nitroClient = {
  request(pathOrUrl: string, options?: NitroRequestOptions): Promise<Response> {
    return executeRequest(pathOrUrl, options);
  },

  async fetchJson<T = unknown>(pathOrUrl: string, options?: NitroRequestOptions): Promise<T> {
    const res = await executeRequest(pathOrUrl, options);
    if (res.status === 204 || res.headers?.get?.('content-length') === '0') {
      return undefined as T;
    }
    return (await res.json()) as T;
  },

  async prefetch(
    pathOrUrl: string,
    prefetchKey: string,
    options?: Omit<NitroRequestOptions, 'prefetchKey' | 'stream'>,
  ): Promise<void> {
    const { params, skipAuth: _skipAuth, ...requestInit } = options ?? {};
    const url = resolveUrl(pathOrUrl, params);
    const headers = await buildHeaders(url, { ...options, prefetchKey });
    await nitroPrefetch(url, {
      ...requestInit,
      headers,
      timeoutMs: options?.timeoutMs ?? env.API_TIMEOUT,
    });
  },

  async prefetchOnAppStart(
    pathOrUrl: string,
    prefetchKey: string,
    options?: Omit<NitroRequestOptions, 'prefetchKey' | 'stream'>,
  ): Promise<void> {
    const { params, skipAuth: _skipAuth, ...requestInit } = options ?? {};
    const url = resolveUrl(pathOrUrl, params);
    const headers = await buildHeaders(url, { ...options, prefetchKey });
    await nitroPrefetchOnAppStart(url, {
      ...requestInit,
      prefetchKey,
      headers,
      timeoutMs: options?.timeoutMs ?? env.API_TIMEOUT,
    });
  },

  clearPrefetchCache(): void {
    clearNativePrefetchCache();
  },

  /**
   * Clears in-memory prefetch cache, startup auto-prefetch queue, and stored native token refresh config.
   * Called automatically on logout (`clearSessionThunk`).
   */
  async clearAllNativeState(): Promise<void> {
    clearNativePrefetchCache();
    clearTokenRefresh('all');
    await removeAllFromAutoprefetch();
  },

  /**
   * Streams UTF-8 text chunks progressively (e.g. SSE / AI chat).
   * Pass `signal: controller.signal` to cancel mid-stream.
   */
  async stream(
    pathOrUrl: string,
    onChunk: (chunk: string) => void,
    options?: Omit<NitroRequestOptions, 'stream'>,
  ): Promise<Response> {
    const response = await executeRequest(pathOrUrl, { ...options, stream: true });
    const reader = response.body?.getReader();

    if (!reader) {
      const fullText = await response.text();
      if (fullText) onChunk(fullText);
      return response;
    }

    const decoder = new TextDecoder();
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const text = decoder.decode(value, { stream: true });
        if (text) onChunk(text);
      }
      const trailing = decoder.decode();
      if (trailing) onChunk(trailing);
    } finally {
      reader.releaseLock();
    }

    return response;
  },
};
