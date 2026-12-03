import { Linking } from 'react-native';

export enum PermissionStatus {
  Granted = 'granted',
  Denied = 'denied',
  Blocked = 'blocked',
  Unavailable = 'unavailable',
}

export interface PermissionAdapter {
  check(): Promise<PermissionStatus>;
  request(): Promise<PermissionStatus>;
}

/**
 * Unified native permission helper.
 * Register concrete adapters (camera, location, notifications...) here per project.
 */
export const permissions = {
  async openAppSettings(): Promise<void> {
    await Linking.openSettings();
  },

  async ensure(adapter: PermissionAdapter): Promise<PermissionStatus> {
    const current = await adapter.check();
    if (current === PermissionStatus.Granted) return PermissionStatus.Granted;
    return adapter.request();
  },
};
