import { createMMKV } from 'react-native-mmkv';
import type { Storage } from 'redux-persist';

const mmkv = createMMKV({ id: 'app-storage' });
const queryCacheMmkv = createMMKV({ id: 'query-cache' });

export const appStorage = {
  getString(key: string): string | undefined {
    return mmkv.getString(key);
  },
  set(key: string, value: string | number | boolean): void {
    mmkv.set(key, value);
  },
  remove(key: string): void {
    mmkv.remove(key);
  },
  clearAll(): void {
    mmkv.clearAll();
  },
};

/**
 * Isolated MMKV instance for TanStack Query persisted server-state cache.
 * Cleared on logout without wiping app settings (theme, language, biometric flag).
 */
export const queryCacheStorage = {
  getItem(key: string): string | null {
    return queryCacheMmkv.getString(key) ?? null;
  },
  setItem(key: string, value: string): void {
    queryCacheMmkv.set(key, value);
  },
  removeItem(key: string): void {
    queryCacheMmkv.remove(key);
  },
  clearAll(): void {
    queryCacheMmkv.clearAll();
  },
};

/**
 * Storage adapter for redux-persist (non-sensitive slices only, e.g. settings).
 */
export const reduxPersistStorage: Storage = {
  setItem: (key, value) => {
    mmkv.set(key, value);
    return Promise.resolve(true);
  },
  getItem: (key) => {
    const value = mmkv.getString(key);
    return Promise.resolve(value ?? null);
  },
  removeItem: (key) => {
    mmkv.remove(key);
    return Promise.resolve();
  },
};
