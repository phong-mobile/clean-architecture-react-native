import * as Application from 'expo-application';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

export const deviceInfo = {
  platform: Platform.OS,
  isPhysicalDevice: Device.isDevice,
  osVersion: Device.osVersion ?? 'unknown',
  modelName: Device.modelName ?? 'unknown',
  appVersion: Application.nativeApplicationVersion ?? '1.0.0',
  buildVersion: Application.nativeBuildVersion ?? '1',
};
