import { configureStore } from '@reduxjs/toolkit';
import { LocaleKeys } from '@/core/i18n';
import { biometric, BiometricFailureReason } from '@/core/native/biometric';
import { AppError, AppErrorCode } from '@/core/network/apiError';
import { tokenStorage } from '@/core/storage/tokenStorage';
import sessionReducer, {
  registerSessionVerifier,
  restoreSessionThunk,
  SessionStatus,
} from '../sessionSlice';

function createTestStore() {
  return configureStore({
    reducer: { session: sessionReducer },
  });
}

describe('sessionSlice auto-auth bootstrap', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await tokenStorage.clear();
    registerSessionVerifier(async () => undefined);
  });

  it('transitions to unauthenticated when no token is stored', async () => {
    const store = createTestStore();
    await store.dispatch(
      restoreSessionThunk({ requireBiometric: false, biometricPrompt: 'Unlock' }),
    );
    expect(store.getState().session.status).toBe(SessionStatus.Unauthenticated);
  });

  it('transitions to authenticated when token exists and verifier passes', async () => {
    await tokenStorage.setTokens({ accessToken: 'valid-token', refreshToken: 'valid-refresh' });
    const store = createTestStore();
    await store.dispatch(
      restoreSessionThunk({ requireBiometric: false, biometricPrompt: 'Unlock' }),
    );
    expect(store.getState().session.status).toBe(SessionStatus.Authenticated);
  });

  it('transitions to locked when biometric verification fails', async () => {
    await tokenStorage.setTokens({ accessToken: 'valid-token' });
    jest
      .spyOn(biometric, 'verify')
      .mockResolvedValueOnce({ success: false, reason: BiometricFailureReason.Cancelled });

    const store = createTestStore();
    await store.dispatch(
      restoreSessionThunk({ requireBiometric: true, biometricPrompt: 'Unlock' }),
    );
    expect(store.getState().session.status).toBe(SessionStatus.Locked);
  });

  it('enters authenticated immediately in offline-first mode when verifier fails due to network', async () => {
    await tokenStorage.setTokens({ accessToken: 'valid-token', refreshToken: 'valid-refresh' });
    registerSessionVerifier(async () => {
      throw new AppError({
        code: AppErrorCode.NetworkUnavailable,
        i18nKey: LocaleKeys.common.errors.network,
      });
    });

    const store = createTestStore();
    await store.dispatch(
      restoreSessionThunk({ requireBiometric: false, biometricPrompt: 'Unlock' }),
    );
    expect(store.getState().session.status).toBe(SessionStatus.Authenticated);
    expect(await tokenStorage.getAccessToken()).toBe('valid-token');
  });

  it('revokes session in background during offline-first mode if server returns UNAUTHORIZED', async () => {
    await tokenStorage.setTokens({ accessToken: 'revoked-token', refreshToken: 'revoked-refresh' });
    registerSessionVerifier(async () => {
      throw new AppError({
        code: AppErrorCode.Unauthorized,
        status: 401,
        i18nKey: LocaleKeys.common.errors.unauthorized,
      });
    });

    const store = createTestStore();
    await store.dispatch(
      restoreSessionThunk({ requireBiometric: false, biometricPrompt: 'Unlock' }),
    );
    // Flush background verifier rejection + clearSessionThunk microtasks
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(store.getState().session.status).toBe(SessionStatus.Unauthenticated);
    expect(await tokenStorage.getAccessToken()).toBeNull();
  });

  it('preserves tokens and sets network_error in strict mode when verifier fails due to network', async () => {
    await tokenStorage.setTokens({ accessToken: 'valid-token', refreshToken: 'valid-refresh' });
    registerSessionVerifier(async () => {
      throw new AppError({
        code: AppErrorCode.NetworkUnavailable,
        i18nKey: LocaleKeys.common.errors.network,
      });
    });

    const store = createTestStore();
    await store.dispatch(
      restoreSessionThunk({
        requireBiometric: false,
        biometricPrompt: 'Unlock',
        allowOfflineAccess: false,
      }),
    );
    expect(store.getState().session.status).toBe(SessionStatus.NetworkError);
    expect(await tokenStorage.getAccessToken()).toBe('valid-token');
  });

  it('clears tokens and sets unauthenticated in strict mode when verifier rejects with UNAUTHORIZED', async () => {
    await tokenStorage.setTokens({ accessToken: 'expired-token', refreshToken: 'expired-refresh' });
    registerSessionVerifier(async () => {
      throw new AppError({
        code: AppErrorCode.Unauthorized,
        status: 401,
        i18nKey: LocaleKeys.common.errors.unauthorized,
      });
    });

    const store = createTestStore();
    await store.dispatch(
      restoreSessionThunk({
        requireBiometric: false,
        biometricPrompt: 'Unlock',
        allowOfflineAccess: false,
      }),
    );
    expect(store.getState().session.status).toBe(SessionStatus.Unauthenticated);
    expect(await tokenStorage.getAccessToken()).toBeNull();
  });

  it('keeps current gate status and toggles isRestoring during strict retry (no blank screen flash)', async () => {
    await tokenStorage.setTokens({ accessToken: 'valid-token' });
    let resolveVerifier!: () => void;
    const verifierPromise = new Promise<void>((resolve) => {
      resolveVerifier = resolve;
    });
    registerSessionVerifier(() => verifierPromise);

    const store = createTestStore();
    // Simulate previous network error state
    store.dispatch({ type: restoreSessionThunk.rejected.type });
    expect(store.getState().session.status).toBe(SessionStatus.NetworkError);

    const promise = store.dispatch(
      restoreSessionThunk({
        requireBiometric: false,
        biometricPrompt: 'Unlock',
        allowOfflineAccess: false,
      }),
    );
    expect(store.getState().session.status).toBe(SessionStatus.NetworkError);
    expect(store.getState().session.isRestoring).toBe(true);

    resolveVerifier();
    await promise;
    expect(store.getState().session.status).toBe(SessionStatus.Authenticated);
    expect(store.getState().session.isRestoring).toBe(false);
  });
});
