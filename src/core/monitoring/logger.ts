type LogMeta = Record<string, unknown>;

/**
 * Logging adapter.
 * Plug Sentry / Firebase Crashlytics / Datadog in this single file when ready for production.
 */
export const logger = {
  debug(message: string, meta?: LogMeta) {
    if (__DEV__) {
      console.log(`[DEBUG] ${message}`, meta ?? '');
    }
  },
  info(message: string, meta?: LogMeta) {
    if (__DEV__) {
      console.info(`[INFO] ${message}`, meta ?? '');
    }
  },
  warn(message: string, meta?: LogMeta) {
    console.warn(`[WARN] ${message}`, meta ?? '');
  },
  error(message: string, error?: unknown, meta?: LogMeta) {
    console.error(`[ERROR] ${message}`, error ?? '', meta ?? '');
    // Production hook: Sentry.captureException(error, { extra: { message, ...meta } });
  },
};
