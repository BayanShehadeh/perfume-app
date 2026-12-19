import type { ViewStyle } from 'react-native';

/**
 * Elevation — two soft, warm levels only (SPEC §7.4).
 * Uses the cross-platform `boxShadow` style prop (New Architecture).
 * The rgba base is the Dark Text token (#2B1B1B = 43, 27, 27).
 */
export const shadows = {
  none: {},
  /** Cards */
  low: { boxShadow: '0px 1px 2px rgba(43, 27, 27, 0.06), 0px 2px 8px rgba(43, 27, 27, 0.05)' },
  /** Bottom sheets, dialogs, floating buttons */
  high: { boxShadow: '0px 4px 12px rgba(43, 27, 27, 0.10), 0px 12px 32px rgba(43, 27, 27, 0.08)' },
} as const satisfies Record<string, ViewStyle>;

/** Animation durations in ms — SPEC §7.5. */
export const durations = {
  /** Small interactions: press, toggle */
  fast: 150,
  /** Element transitions, sheets appearing */
  normal: 250,
  /** Screen transitions */
  slow: 350,
} as const;

export type ShadowLevel = keyof typeof shadows;
