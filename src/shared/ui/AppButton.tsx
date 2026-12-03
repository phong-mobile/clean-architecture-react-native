import React from 'react';
import { Button, Spinner } from 'tamagui';
import { useAppTranslation, type LocaleKey, type TranslateParams } from '@/core/i18n';

export enum AppButtonVariant {
  Primary = 'primary',
  Outline = 'outline',
  Danger = 'danger',
}

export interface AppButtonProps {
  variant?: AppButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  /** Type-safe i18n key for button label. */
  tx?: LocaleKey;
  txParams?: TranslateParams;
  onPress?: () => void;
  children?: React.ReactNode;
}

function TranslatedLabel({ tx, txParams }: { tx: LocaleKey; txParams?: TranslateParams }) {
  const { t } = useAppTranslation();
  return <>{t(tx, txParams)}</>;
}

export function AppButton({
  variant = AppButtonVariant.Primary,
  loading = false,
  disabled = false,
  tx,
  txParams,
  onPress,
  children,
}: AppButtonProps) {
  const isDisabled = disabled || loading;

  const variantProps =
    variant === AppButtonVariant.Outline
      ? {
          backgroundColor: 'transparent' as const,
          borderWidth: 1,
          borderColor: 'primary' as const,
          color: 'primary' as const,
        }
      : variant === AppButtonVariant.Danger
        ? {
            backgroundColor: 'danger' as const,
            color: 'onPrimary' as const,
          }
        : {
            backgroundColor: 'primary' as const,
            color: 'onPrimary' as const,
          };

  return (
    <Button
      height={48}
      borderRadius="md"
      fontWeight="600"
      disabled={isDisabled}
      opacity={isDisabled ? 0.6 : 1}
      onPress={onPress}
      {...variantProps}
    >
      {loading ? (
        <Spinner color={variant === AppButtonVariant.Outline ? 'primary' : 'onPrimary'} />
      ) : tx ? (
        <TranslatedLabel tx={tx} txParams={txParams} />
      ) : (
        children
      )}
    </Button>
  );
}
