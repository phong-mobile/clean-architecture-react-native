jest.mock('react-native-mmkv', () => {
  const store = new Map<string, string | number | boolean>();
  return {
    createMMKV: () => ({
      getString: (k: string) => {
        const v = store.get(k);
        return typeof v === 'string' ? v : undefined;
      },
      set: (k: string, v: string | number | boolean) => store.set(k, v),
      remove: (k: string) => store.delete(k),
      clearAll: () => store.clear(),
    }),
  };
});

jest.mock('expo-secure-store', () => {
  const secure = new Map<string, string>();
  return {
    getItemAsync: jest.fn(async (k: string) => secure.get(k) ?? null),
    setItemAsync: jest.fn(async (k: string, v: string) => {
      secure.set(k, v);
    }),
    deleteItemAsync: jest.fn(async (k: string) => {
      secure.delete(k);
    }),
  };
});

jest.mock('expo-local-authentication', () => ({
  hasHardwareAsync: jest.fn(async () => true),
  isEnrolledAsync: jest.fn(async () => true),
  authenticateAsync: jest.fn(async () => ({ success: true })),
}));

jest.mock('expo-splash-screen', () => ({
  preventAutoHideAsync: jest.fn(async () => true),
  hideAsync: jest.fn(async () => true),
}));

jest.mock('@react-native-community/netinfo', () => ({
  addEventListener: jest.fn(() => jest.fn()),
}));
