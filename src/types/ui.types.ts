import type { PickerItemValue } from '@expo/ui';
import type { MenuAction, MenuComponentRef } from '@expo/ui/community/menu';
import type { TamaguiElement } from 'tamagui';
import type { LocaleKey } from '@/core/i18n/localeKeys';

export enum AvatarSize {
  Sm = 'sm',
  Md = 'md',
  Lg = 'lg',
  Xl = 'xl',
  Xxl = 'xxl',
}

export enum BadgeTone {
  Primary = 'primary',
  Success = 'success',
  Danger = 'danger',
  Neutral = 'neutral',
}

export enum AppButtonVariant {
  Primary = 'primary',
  Outline = 'outline',
  Danger = 'danger',
}

export enum AppInputPreset {
  Text = 'text',
  Email = 'email',
  Username = 'username',
  Password = 'password',
  NewPassword = 'new_password',
  Otp = 'otp',
  Phone = 'phone',
}

export type AppInputRef = TamaguiElement;

export enum AppTextVariant {
  H1 = 'h1',
  H2 = 'h2',
  Body = 'body',
  Caption = 'caption',
  Error = 'error',
}

export enum ToastType {
  Info = 'info',
  Success = 'success',
  Error = 'error',
}

export enum AppDateTimePickerMode {
  Date = 'date',
  Time = 'time',
  DateTime = 'datetime',
}

export enum AppDateTimePickerDisplay {
  Default = 'default',
  Spinner = 'spinner',
  Compact = 'compact',
  Inline = 'inline',
  Calendar = 'calendar',
  Clock = 'clock',
}

export enum AppDateTimePickerPresentation {
  Inline = 'inline',
  Dialog = 'dialog',
}

export enum AppPickerAppearance {
  Menu = 'menu',
  Wheel = 'wheel',
}

export interface AppPickerOption<T extends PickerItemValue = string> {
  label?: string;
  labelTx?: LocaleKey;
  value: T;
}

export type AppContextMenuAction = Omit<MenuAction, 'title' | 'subactions'> & {
  title?: string;
  titleTx?: LocaleKey;
  subactions?: AppContextMenuAction[];
};

export type AppContextMenuRef = MenuComponentRef;
