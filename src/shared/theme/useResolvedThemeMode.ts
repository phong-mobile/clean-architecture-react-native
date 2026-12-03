import { useColorScheme, type ColorSchemeName } from 'react-native';
import { useAppSelector } from '@/store/hooks';
import { ThemeMode } from '@/store/settingsSlice';

export type ResolvedThemeMode = 'light' | 'dark';

export function resolveThemeMode(
  themeMode: ThemeMode,
  systemScheme: ColorSchemeName | null | undefined,
): ResolvedThemeMode {
  if (themeMode === ThemeMode.Dark) return 'dark';
  if (themeMode === ThemeMode.Light) return 'light';
  return systemScheme === 'dark' ? 'dark' : 'light';
}

export function useResolvedThemeMode(): ResolvedThemeMode {
  const themeMode = useAppSelector((s) => s.settings.themeMode);
  const systemScheme = useColorScheme();
  return resolveThemeMode(themeMode, systemScheme);
}
