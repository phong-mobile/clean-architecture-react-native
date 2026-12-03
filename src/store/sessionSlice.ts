import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { AppError, AppErrorCode } from '@/core/network/apiError';
import { biometric } from '@/core/native/biometric';
import { tokenStorage } from '@/core/storage/tokenStorage';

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

/**
 * Optional hook for projects to plug their own session validation call (e.g. GET /auth/me).
 * Throw AppError(AppErrorCode.Unauthorized) if the session is revoked; throw network errors to preserve tokens.
 */
export type SessionVerifier = () => Promise<void>;

let sessionVerifier: SessionVerifier | null = null;

export function registerSessionVerifier(verifier: SessionVerifier): void {
  sessionVerifier = verifier;
}

const initialState: SessionState = {
  status: SessionStatus.Checking,
  isRestoring: false,
};

export const restoreSessionThunk = createAsyncThunk<
  SessionStatus,
  { requireBiometric: boolean; biometricPrompt: string }
>('session/restore', async ({ requireBiometric, biometricPrompt }) => {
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
    try {
      await sessionVerifier();
    } catch (error) {
      if (error instanceof AppError && error.code === AppErrorCode.Unauthorized) {
        await tokenStorage.clear();
        return SessionStatus.Unauthenticated;
      }
      // Preserve tokens on network/server failure so users are not logged out while offline.
      return SessionStatus.NetworkError;
    }
  }

  return SessionStatus.Authenticated;
});

export const clearSessionThunk = createAsyncThunk('session/clear', async () => {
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
