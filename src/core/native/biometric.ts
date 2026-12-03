import * as LocalAuthentication from 'expo-local-authentication';

export enum BiometricFailureReason {
  Unavailable = 'unavailable',
  NotEnrolled = 'not_enrolled',
  Cancelled = 'cancelled',
  Failed = 'failed',
}

export type BiometricResult =
  { success: true } | { success: false; reason: BiometricFailureReason };

/**
 * Native adapter for FaceID / TouchID / Android Biometrics.
 * All features must call this wrapper rather than importing native modules directly.
 */
export const biometric = {
  async isAvailable(): Promise<boolean> {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      return hasHardware && isEnrolled;
    } catch {
      return false;
    }
  },

  async verify(promptMessage: string): Promise<BiometricResult> {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      if (!hasHardware) return { success: false, reason: BiometricFailureReason.Unavailable };

      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      if (!isEnrolled) return { success: false, reason: BiometricFailureReason.NotEnrolled };

      const res = await LocalAuthentication.authenticateAsync({
        promptMessage,
        disableDeviceFallback: false,
      });

      if (res.success) return { success: true };
      if (res.error === 'user_cancel' || res.error === 'system_cancel') {
        return { success: false, reason: BiometricFailureReason.Cancelled };
      }
      return { success: false, reason: BiometricFailureReason.Failed };
    } catch {
      return { success: false, reason: BiometricFailureReason.Failed };
    }
  },
};
