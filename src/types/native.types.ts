export enum BiometricFailureReason {
  Unavailable = 'unavailable',
  NotEnrolled = 'not_enrolled',
  Cancelled = 'cancelled',
  Failed = 'failed',
}

export type BiometricResult =
  { success: true } | { success: false; reason: BiometricFailureReason };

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
