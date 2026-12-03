import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { AppLanguage } from '@/core/i18n';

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

const initialState: SettingsState = {
  themeMode: ThemeMode.System,
  language: AppLanguage.Vi,
  biometricLockEnabled: false,
};

const settingsSlice = createSlice({
  name: 'settings',
  initialState,
  reducers: {
    setThemeMode(state, action: PayloadAction<ThemeMode>) {
      state.themeMode = action.payload;
    },
    setLanguage(state, action: PayloadAction<AppLanguage>) {
      state.language = action.payload;
    },
    setBiometricLockEnabled(state, action: PayloadAction<boolean>) {
      state.biometricLockEnabled = action.payload;
    },
  },
});

export const { setThemeMode, setLanguage, setBiometricLockEnabled } = settingsSlice.actions;
export default settingsSlice.reducer;
