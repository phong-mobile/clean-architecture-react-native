type EventParams = Record<string, string | number | boolean | null | undefined>;

/**
 * Analytics adapter.
 * Plug Firebase Analytics / Mixpanel / Amplitude in this single file when needed.
 */
export const analytics = {
  trackEvent(eventName: string, params?: EventParams) {
    if (__DEV__) {
      console.log(`[ANALYTICS] event=${eventName}`, params ?? '');
    }
  },
  trackScreen(screenName: string, params?: EventParams) {
    if (__DEV__) {
      console.log(`[ANALYTICS] screen=${screenName}`, params ?? '');
    }
  },
  setUserId(userId: string | null) {
    if (__DEV__) {
      console.log(`[ANALYTICS] userId=${userId}`);
    }
  },
};
