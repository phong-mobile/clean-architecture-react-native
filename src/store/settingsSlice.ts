import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { AppLanguage } from '@/types/i18n.types';
import { ThemeMode, type SettingsState } from '@/types/store.types';

export { ThemeMode, type SettingsState };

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
