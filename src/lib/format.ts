import { BASIS_POINT_DIGITS, formatDecimal, MICRO_DIGITS, MILLI_DIGITS } from '@/domain/decimal';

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

/** 20000 → "$0.02", 1250 → "$0.00125": unit costs keep the digits they need, at least two. */
export function formatMicros(micros: number) {
  const [whole, fraction = ''] = formatDecimal(Math.abs(micros), MICRO_DIGITS).split('.');
  return `${micros < 0 ? '-' : ''}$${whole}.${fraction.padEnd(2, '0')}`;
}

/** 6814000 → "$6.81": totals are shown to the cent, like prices. */
export const formatMicrosToCents = (micros: number) => formatCents(Math.round(micros / 10_000));

/** "Dec 20, 2026" */
export const formatDate = (date: Date) =>
  date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
