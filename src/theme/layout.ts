/** Spacing scale on a 4pt grid; 8 is the base step — SPEC §7.4. */
export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 40,
  xxxl: 48,
} as const;

/** Corner radii — SPEC §7.4. */
export const radii = {
  /** Text fields */
  sm: 8,
  /** Chips */
  md: 12,
  /** Cards */
  lg: 16,
  /** Bottom sheets */
  xl: 24,
  full: 999,
} as const;

/** Minimum touch target size (accessibility) — SPEC §7.4. */
export const minTouchTarget = 48;

/** Layout breakpoints in dp — SPEC §7.6. */
export const breakpoints = {
  medium: 600,
  expanded: 840,
} as const;

export type Spacing = keyof typeof spacing;
export type Radius = keyof typeof radii;
