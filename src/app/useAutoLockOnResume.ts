import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useAppDispatch } from '@/store/hooks';
import { lockSession } from '@/store/sessionSlice';

enum AppLifecycleState {
  Active = 'active',
  Background = 'background',
}

const DEFAULT_LOCK_AFTER_MS = 2 * 60 * 1000;

export function useAutoLockOnResume(enabled: boolean, lockAfterMs = DEFAULT_LOCK_AFTER_MS) {
  const dispatch = useAppDispatch();
  const backgroundAtRef = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled) {
      backgroundAtRef.current = null;
      return;
    }

    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === AppLifecycleState.Background) {
        backgroundAtRef.current = Date.now();
      } else if (nextState === AppLifecycleState.Active && backgroundAtRef.current !== null) {
        if (Date.now() - backgroundAtRef.current >= lockAfterMs) {
          dispatch(lockSession());
        }
        backgroundAtRef.current = null;
      }
    });

    return () => subscription.remove();
  }, [enabled, lockAfterMs, dispatch]);
}
