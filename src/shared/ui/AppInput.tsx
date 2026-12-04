import React from 'react';
import { Input, type InputProps, YStack } from 'tamagui';
import { useAppTranslation, type LocaleKey } from '@/core/i18n';
import { AppInputPreset, type AppInputRef } from '@/types/ui.types';
import { AppText, AppTextVariant } from './AppText';

export { AppInputPreset, type AppInputRef };

export interface AppInputProps {
  ref?: React.Ref<AppInputRef>;
  /** Preset configuring keyboardType, iOS textContentType & Android autoComplete for AutoFill/OTP/Password Manager. */
  preset?: AppInputPreset;
  /** Pass the next input's ref to auto-enable `returnKeyType="next"` and jump focus without dismissing keyboard. */
  nextRef?: React.RefObject<AppInputRef | null>;
  label?: string;
  labelTx?: LocaleKey;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  placeholderTx?: LocaleKey;
  error?: string;
  errorTx?: LocaleKey;
  secureTextEntry?: boolean;
  keyboardType?: InputProps['keyboardType'];
  autoCapitalize?: InputProps['autoCapitalize'];
  autoCorrect?: boolean;
  autoComplete?: InputProps['autoComplete'];
  textContentType?: InputProps['textContentType'];
  returnKeyType?: InputProps['returnKeyType'];
  submitBehavior?: InputProps['submitBehavior'];
  onSubmitEditing?: InputProps['onSubmitEditing'];
  maxLength?: number;
  editable?: boolean;
  testID?: string;
}

type PresetConfig = Pick<
  InputProps,
  | 'keyboardType'
  | 'autoCapitalize'
  | 'autoCorrect'
  | 'textContentType'
  | 'autoComplete'
  | 'secureTextEntry'
>;

const PRESET_CONFIG: Record<AppInputPreset, PresetConfig> = {
  [AppInputPreset.Text]: {
    autoCapitalize: 'sentences',
    autoCorrect: true,
  },
  [AppInputPreset.Email]: {
    keyboardType: 'email-address',
    autoCapitalize: 'none',
    autoCorrect: false,
    textContentType: 'emailAddress',
    autoComplete: 'email',
  },
  [AppInputPreset.Username]: {
    autoCapitalize: 'none',
    autoCorrect: false,
    textContentType: 'username',
    autoComplete: 'username',
  },
  [AppInputPreset.Password]: {
    secureTextEntry: true,
    autoCapitalize: 'none',
    autoCorrect: false,
    textContentType: 'password',
    autoComplete: 'current-password',
  },
  [AppInputPreset.NewPassword]: {
    secureTextEntry: true,
    autoCapitalize: 'none',
    autoCorrect: false,
    textContentType: 'newPassword',
    autoComplete: 'new-password',
  },
  [AppInputPreset.Otp]: {
    keyboardType: 'number-pad',
    autoCapitalize: 'none',
    autoCorrect: false,
    textContentType: 'oneTimeCode',
    autoComplete: 'sms-otp',
  },
  [AppInputPreset.Phone]: {
    keyboardType: 'phone-pad',
    autoCapitalize: 'none',
    autoCorrect: false,
    textContentType: 'telephoneNumber',
    autoComplete: 'tel',
  },
};

export function AppInput({
  ref,
  preset = AppInputPreset.Text,
  nextRef,
  label,
  labelTx,
  value,
  onChangeText,
  placeholder,
  placeholderTx,
  error,
  errorTx,
  secureTextEntry,
  keyboardType,
  autoCapitalize,
  autoCorrect,
  autoComplete,
  textContentType,
  returnKeyType,
  submitBehavior,
  onSubmitEditing,
  maxLength,
  editable = true,
  testID,
}: AppInputProps) {
  const { t } = useAppTranslation();
  const defaults = PRESET_CONFIG[preset];

  const resolvedLabel = labelTx ? t(labelTx) : label;
  const resolvedPlaceholder = placeholderTx ? t(placeholderTx) : placeholder;
  const resolvedError = errorTx ? t(errorTx) : error;

  const resolvedReturnKeyType = returnKeyType ?? (nextRef ? 'next' : 'done');
  const resolvedSubmitBehavior = submitBehavior ?? (nextRef ? 'submit' : 'blurAndSubmit');

  const handleSubmitEditing: NonNullable<InputProps['onSubmitEditing']> = (event) => {
    nextRef?.current?.focus();
    onSubmitEditing?.(event);
  };

  return (
    <YStack gap="xs">
      {resolvedLabel ? <AppText variant={AppTextVariant.Caption}>{resolvedLabel}</AppText> : null}
      <Input
        ref={ref}
        testID={testID}
        height={48}
        borderRadius="md"
        borderWidth={1}
        borderColor={resolvedError ? 'danger' : 'borderColor'}
        backgroundColor="surface"
        color="color"
        value={value}
        onChangeText={onChangeText}
        placeholder={resolvedPlaceholder}
        disabled={!editable}
        maxLength={maxLength}
        secureTextEntry={secureTextEntry ?? defaults.secureTextEntry}
        keyboardType={keyboardType ?? defaults.keyboardType}
        autoCapitalize={autoCapitalize ?? defaults.autoCapitalize ?? 'none'}
        autoCorrect={autoCorrect ?? defaults.autoCorrect}
        autoComplete={autoComplete ?? defaults.autoComplete}
        textContentType={textContentType ?? defaults.textContentType}
        returnKeyType={resolvedReturnKeyType}
        submitBehavior={resolvedSubmitBehavior}
        onSubmitEditing={handleSubmitEditing}
      />
      {resolvedError ? <AppText variant={AppTextVariant.Error}>{resolvedError}</AppText> : null}
    </YStack>
  );
}
