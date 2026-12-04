import { ResponsiveMode } from '@/types/theme.types';

export { ResponsiveMode };

export function resolveResponsiveMode(width: number): ResponsiveMode {
  if (width >= 1024) return ResponsiveMode.Desktop;
  if (width >= 768) return ResponsiveMode.Tablet;
  return ResponsiveMode.Mobile;
}
