import type { AppLanguage } from './i18n.types';

export enum SessionStatus {
  Checking = 'checking',
  Authenticated = 'authenticated',
  Unauthenticated = 'unauthenticated',
  Locked = 'locked',
  NetworkError = 'network_error',
}

export interface SessionState {
  status: SessionStatus;
  isRestoring: boolean;
}

export interface RestoreSessionPayload {
  requireBiometric: boolean;
  biometricPrompt: string;
  /**
   * `true` (default — Facebook/Shopee style): enter app immediately when tokens exist so cached
   * TanStack Query/MMKV data is usable offline, while verifying the session in the background.
   * `false` (Banking/Fintech strict gate): block on RetryConnectionScreen until server verifies.
   */
  allowOfflineAccess?: boolean;
}

/**
 * Optional hook for projects to plug their own session validation call (e.g. GET /auth/me).
 * Throw AppError(AppErrorCode.Unauthorized) if the session is revoked; throw network errors to preserve tokens.
 */
export type SessionVerifier = () => Promise<void>;

export enum ThemeMode {
  System = 'system',
  Light = 'light',
  Dark = 'dark',
}

export interface SettingsState {
  themeMode: ThemeMode;
  language: AppLanguage;
  biometricLockEnabled: boolean;
}
