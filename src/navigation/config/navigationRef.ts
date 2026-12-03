import { createNavigationContainerRef } from '@react-navigation/native';
import type { RootParamList } from './types';

export const navigationRef = createNavigationContainerRef<RootParamList>();

export function goBackSafely(): void {
  if (navigationRef.isReady() && navigationRef.canGoBack()) {
    navigationRef.goBack();
  }
}
