/**
 * Color tokens — SPEC §7.2.
 * Components must use these tokens only; never hard-code a color value.
 */
export const lightColors = {
  /** Primary buttons, active elements, the Sell button */
  primary: '#6E1423',
  primaryPressed: '#56101B',
  /** Selected items and chip backgrounds (Blush) */
  primarySoft: '#F1E3DC',
  /** Screen background (Cream) */
  background: '#FAF5F0',
  /** Cards and bottom sheets */
  surface: '#FFFFFF',
  border: '#E6D9D2',
  text: '#2B1B1B',
  textMuted: '#6B5A57',
  onPrimary: '#FFFFFF',
  /** Decoration ONLY (logo, thin lines). Never use for text: contrast is too low. */
  accent: '#B8935A',
  success: '#2E7D4F',
  warning: '#A15C00',
  danger: '#C62828',
  info: '#2F5D8A',
  /** Disabled controls */
  disabled: '#E9E1DC',
  onDisabled: '#9C8C88',
  /** Shadow base color (Dark Text) */
  shadow: '#2B1B1B',
} as const;

export type ColorToken = keyof typeof lightColors;
export type Colors = Record<ColorToken, string>;
