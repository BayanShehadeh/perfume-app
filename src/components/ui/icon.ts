import type { ComponentType } from 'react';

/** Any icon component from `lucide-react-native` (or one with the same props). */
export type IconComponent = ComponentType<{
  size?: number;
  color?: string;
  strokeWidth?: number;
}>;

/** Icon defaults — SPEC §7.4. */
export const iconSizes = { sm: 16, md: 20, lg: 24 } as const;
export const iconStrokeWidth = 1.75;
