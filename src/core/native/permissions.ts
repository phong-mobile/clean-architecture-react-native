import { Linking } from 'react-native';
import { PermissionStatus, type PermissionAdapter } from '@/types/native.types';

export { PermissionStatus, type PermissionAdapter };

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
