import React from 'react';
import { View } from 'react-native';

const mockCreateElement = React.createElement;
const mockView = View;

function MockExpoUIHost({ children, ...props }: { children?: React.ReactNode }) {
  return mockCreateElement(mockView, props, children);
}

function MockExpoUIControl(props: Record<string, unknown>) {
  return mockCreateElement(mockView, props);
}

function MockExpoUIPickerItem() {
  return null;
}

const mockExpoUIPicker = Object.assign(
  function MockExpoUIPicker({ children, ...props }: { children?: React.ReactNode }) {
    return mockCreateElement(mockView, props, children);
  },
  { Item: MockExpoUIPickerItem },
);

jest.mock('react-native-mmkv', () => {
  const stores = new Map<string, Map<string, string | number | boolean>>();
  return {
    createMMKV: (config?: { id?: string }) => {
      const id = config?.id ?? 'default';
      if (!stores.has(id)) {
        stores.set(id, new Map());
      }
      const store = stores.get(id)!;
      return {
        getString: (k: string) => {
          const v = store.get(k);
          return typeof v === 'string' ? v : undefined;
        },
        set: (k: string, v: string | number | boolean) => store.set(k, v),
        remove: (k: string) => store.delete(k),
        clearAll: () => store.clear(),
      };
    },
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

jest.mock('react-native-nitro-fetch', () => ({
  fetch: jest.fn(),
  prefetch: jest.fn(async () => undefined),
  prefetchOnAppStart: jest.fn(async () => undefined),
  clearPrefetchCache: jest.fn(),
  removeAllFromAutoprefetch: jest.fn(async () => undefined),
  clearTokenRefresh: jest.fn(),
}));

jest.mock('@expo/ui', () => ({
  Host: MockExpoUIHost,
  Picker: mockExpoUIPicker,
  Switch: MockExpoUIControl,
  Slider: MockExpoUIControl,
}));

jest.mock('@expo/ui/community/datetime-picker', () => ({
  __esModule: true,
  default: MockExpoUIControl,
  DateTimePicker: MockExpoUIControl,
}));

jest.mock('@expo/ui/community/slider', () => ({
  __esModule: true,
  default: MockExpoUIControl,
  Slider: MockExpoUIControl,
}));

jest.mock('@expo/ui/community/segmented-control', () => ({
  __esModule: true,
  default: MockExpoUIControl,
  SegmentedControl: MockExpoUIControl,
}));

jest.mock('@expo/ui/community/menu', () => ({
  __esModule: true,
  default: MockExpoUIHost,
  MenuView: MockExpoUIHost,
}));
