import { useWindowDimensions } from 'react-native';

import { lightColors, type Colors } from './colors';
import { durations, shadows } from './effects';
import { fontFamilies } from './fonts';
import { breakpoints, minTouchTarget, radii, spacing } from './layout';
import { typography } from './typography';

export const lightTheme = {
  colors: lightColors as Colors,
  typography,
  fonts: fontFamilies,
  spacing,
  radii,
  shadows,
  durations,
  minTouchTarget,
} as const;

export type Theme = typeof lightTheme;

/**
 * Access the current theme from components.
 * v1 ships light mode only; dark mode (later) will be added here without
 * touching any component — that is why components never import tokens directly.
 */
export function useTheme(): Theme {
  return lightTheme;
}

export type WindowClass = 'compact' | 'medium' | 'expanded';

/** Current window size class — SPEC §7.6. */
export function useWindowClass(): WindowClass {
  const { width } = useWindowDimensions();
  if (width >= breakpoints.expanded) return 'expanded';
  if (width >= breakpoints.medium) return 'medium';
  return 'compact';
}

export { fontAssets } from './fonts';
export type { ColorToken } from './colors';
export type { TypographyVariant } from './typography';
export type { Spacing, Radius } from './layout';
