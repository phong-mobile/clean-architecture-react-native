import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import {
  clearPrefetchCache,
  clearTokenRefresh,
  removeAllFromAutoprefetch,
} from 'react-native-nitro-fetch';
import { AppError, AppErrorCode } from '@/core/network/apiError';
import { clearQueryCache } from '@/core/network/queryClient';
import { biometric } from '@/core/native/biometric';
import { tokenStorage } from '@/core/storage/tokenStorage';
import {
  SessionStatus,
  type RestoreSessionPayload,
  type SessionState,
  type SessionVerifier,
} from '@/types/store.types';

export { SessionStatus, type RestoreSessionPayload, type SessionState, type SessionVerifier };

let sessionVerifier: SessionVerifier | null = null;

export function registerSessionVerifier(verifier: SessionVerifier): void {
  sessionVerifier = verifier;
}

const initialState: SessionState = {
  status: SessionStatus.Checking,
  isRestoring: false,
};

export const restoreSessionThunk = createAsyncThunk<SessionStatus, RestoreSessionPayload>(
  'session/restore',
  async ({ requireBiometric, biometricPrompt, allowOfflineAccess = true }, { dispatch }) => {
    const accessToken = await tokenStorage.getAccessToken();
    const refreshToken = await tokenStorage.getRefreshToken();

    if (!accessToken && !refreshToken) {
      return SessionStatus.Unauthenticated;
    }

    if (requireBiometric) {
      const bio = await biometric.verify(biometricPrompt);
      if (!bio.success) {
        return SessionStatus.Locked;
      }
    }

    if (sessionVerifier) {
      // Offline-first: enter app immediately to show MMKV cache, verify in background.
      if (allowOfflineAccess) {
        void sessionVerifier().catch(async (error: unknown) => {
          if (error instanceof AppError && error.code === AppErrorCode.Unauthorized) {
            await dispatch(clearSessionThunk());
          }
          // Preserve session & cached UI when offline or experiencing transient server errors.
        });
        return SessionStatus.Authenticated;
      }

      // Strict gate (Banking/Fintech): require server confirmation before entering MainNavigator.
      try {
        await sessionVerifier();
      } catch (error) {
        if (error instanceof AppError && error.code === AppErrorCode.Unauthorized) {
          await dispatch(clearSessionThunk());
          return SessionStatus.Unauthenticated;
        }
        // Preserve tokens on network/server failure so users are not logged out while offline.
        return SessionStatus.NetworkError;
      }
    }

    return SessionStatus.Authenticated;
  },
);

export const clearSessionThunk = createAsyncThunk('session/clear', async () => {
  try {
    clearQueryCache();
    clearPrefetchCache();
    clearTokenRefresh('all');
    await removeAllFromAutoprefetch();
  } catch {
    // Never block logout if cache/prefetch cleanup fails.
  }
  await tokenStorage.clear();
});

const sessionSlice = createSlice({
  name: 'session',
  initialState,
  reducers: {
    markAuthenticated(state) {
      state.status = SessionStatus.Authenticated;
    },
    forceUnauthenticated(state) {
      state.status = SessionStatus.Unauthenticated;
    },
    lockSession(state) {
      if (state.status === SessionStatus.Authenticated) {
        state.status = SessionStatus.Locked;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(restoreSessionThunk.pending, (state) => {
        state.isRestoring = true;
      })
      .addCase(restoreSessionThunk.fulfilled, (state, action) => {
        state.isRestoring = false;
        state.status = action.payload;
      })
      .addCase(restoreSessionThunk.rejected, (state) => {
        state.isRestoring = false;
        state.status = SessionStatus.NetworkError;
      })
      .addCase(clearSessionThunk.fulfilled, (state) => {
        state.isRestoring = false;
        state.status = SessionStatus.Unauthenticated;
      });
  },
});

export const { markAuthenticated, forceUnauthenticated, lockSession } = sessionSlice.actions;
export default sessionSlice.reducer;
