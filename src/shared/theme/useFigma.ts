import { useWindowDimensions } from 'react-native';
import {
  FigmaColor,
  FigmaDimension,
  FigmaRadius,
  FigmaSpacing,
  FigmaTypography,
} from './generated/figmaTokens.gen';
import { resolveResponsiveMode, ResponsiveMode } from './responsive';
import { getAppStyle } from './useAppStyle';
import { useResolvedThemeMode } from './useResolvedThemeMode';

export { resolveResponsiveMode, ResponsiveMode };

/**
 * Responsive + theme-aware accessor for generated Figma tokens & fluent text styles.
 * Equivalent to Flutter's `context.style`, `context.colors`, `context.dimension`, `context.radius`, `context.spacing`.
 */
export function useFigma() {
  const { width } = useWindowDimensions();
  const themeMode = useResolvedThemeMode();
  const mode = resolveResponsiveMode(width);
  const palette = FigmaColor[themeMode];

  return {
    mode,
    themeMode,
    dimension: FigmaDimension[mode],
    radius: FigmaRadius[mode],
    spacing: FigmaSpacing[mode],
    typography: FigmaTypography[mode],
    color: palette,
    colors: palette,
    style: getAppStyle(themeMode, mode),
  };
}
