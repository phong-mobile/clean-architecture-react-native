import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { YStack } from 'tamagui';
import { AppColors, useAppStyle } from '@/shared/theme';
import { AppText } from './AppText';

export enum ToastType {
  Info = 'info',
  Success = 'success',
  Error = 'error',
}

interface ToastState {
  message: string;
  type: ToastType;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType, durationMs?: number) => void;
}

const ToastContext = createContext<ToastContextValue>({
  showToast: () => undefined,
});

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const insets = useSafeAreaInsets();
  const style = useAppStyle();

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = ToastType.Info, durationMs = 2500) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      setToast({ message, type });
      timerRef.current = setTimeout(() => setToast(null), durationMs);
    },
    [],
  );

  const bgColor =
    toast?.type === ToastType.Error
      ? ('danger' as const)
      : toast?.type === ToastType.Success
        ? ('success' as const)
        : ('primary' as const);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toast ? (
        <YStack
          pointerEvents="none"
          position="absolute"
          bottom={Math.max(insets.bottom, 16) + 16}
          left={16}
          right={16}
          backgroundColor={bgColor}
          paddingVertical="sm"
          paddingHorizontal="md"
          borderRadius="md"
          alignItems="center"
        >
          <AppText style={style.bodySmall.semiBold.copyWith({ color: AppColors.white })}>
            {toast.message}
          </AppText>
        </YStack>
      ) : null}
    </ToastContext.Provider>
  );
}
