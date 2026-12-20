import { BASIS_POINT_DIGITS, formatDecimal, MILLI_DIGITS } from '@/domain/decimal';

/** 1400 → "$14.00" */
export function formatCents(cents: number) {
  const value = Math.abs(cents);
  const fraction = String(value % 100).padStart(2, '0');
  return `${cents < 0 ? '-' : ''}$${Math.floor(value / 100)}.${fraction}`;
}

/** 12000 → "12 ml" */
export const formatMl = (volumeMilli: number) => `${formatDecimal(volumeMilli, MILLI_DIGITS)} ml`;

/** 10000 → "100%" */
export const formatPercent = (basisPoints: number) =>
  `${formatDecimal(basisPoints, BASIS_POINT_DIGITS)}%`;
