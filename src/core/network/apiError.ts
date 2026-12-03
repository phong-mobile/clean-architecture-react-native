import { isAxiosError } from 'axios';
import { LocaleKeys, type LocaleKey } from '@/core/i18n';

export enum AppErrorCode {
  NetworkUnavailable = 'NETWORK_UNAVAILABLE',
  Timeout = 'TIMEOUT',
  Unauthorized = 'UNAUTHORIZED',
  ServerError = 'SERVER_ERROR',
  BadRequest = 'BAD_REQUEST',
  Unknown = 'UNKNOWN',
}

export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly status?: number;
  readonly i18nKey: LocaleKey;
  readonly cause?: unknown;

  constructor(params: {
    code: AppErrorCode;
    i18nKey: LocaleKey;
    status?: number;
    message?: string;
    cause?: unknown;
  }) {
    super(params.message ?? params.code);
    this.name = 'AppError';
    this.code = params.code;
    this.status = params.status;
    this.i18nKey = params.i18nKey;
    this.cause = params.cause;
  }
}

export function normalizeApiError(error: unknown): AppError {
  if (error instanceof AppError) return error;

  if (isAxiosError(error)) {
    if (error.code === 'ECONNABORTED') {
      return new AppError({
        code: AppErrorCode.Timeout,
        i18nKey: LocaleKeys.common.errors.timeout,
        cause: error,
      });
    }

    if (!error.response) {
      return new AppError({
        code: AppErrorCode.NetworkUnavailable,
        i18nKey: LocaleKeys.common.errors.network,
        cause: error,
      });
    }

    const status = error.response.status;
    if (status === 401) {
      return new AppError({
        code: AppErrorCode.Unauthorized,
        status,
        i18nKey: LocaleKeys.common.errors.unauthorized,
        cause: error,
      });
    }
    if (status >= 500) {
      return new AppError({
        code: AppErrorCode.ServerError,
        status,
        i18nKey: LocaleKeys.common.errors.server,
        cause: error,
      });
    }
    return new AppError({
      code: AppErrorCode.BadRequest,
      status,
      i18nKey: LocaleKeys.common.errors.unknown,
      cause: error,
    });
  }

  return new AppError({
    code: AppErrorCode.Unknown,
    i18nKey: LocaleKeys.common.errors.unknown,
    cause: error,
  });
}
