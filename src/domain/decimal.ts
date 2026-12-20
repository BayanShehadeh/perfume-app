/**
 * Conversion between typed decimals and the integers we store — SPEC §5.1.
 * Works on digits, never on floats, so `0.1 + 0.2` style errors cannot appear.
 */

/** Digits after the decimal point kept by each stored scale. */
export const MILLI_DIGITS = 3;
export const BASIS_POINT_DIGITS = 2;
export const MICRO_DIGITS = 6;

/** Parses "2.5" into 2500 for 3 digits. Returns null if it is not a valid positive decimal. */
export function parseDecimal(input: string, digits: number): number | null {
  const match = /^(\d+)(?:[.,](\d+))?$/.exec(input.trim());
  if (!match) return null;

  const [, whole, fraction = ''] = match;
  if (fraction.length > digits) return null;

  const value = Number(whole + fraction.padEnd(digits, '0'));
  return Number.isSafeInteger(value) ? value : null;
}

/** Formats 2500 as "2.5" for 3 digits, without trailing zeros. */
export function formatDecimal(value: number, digits: number): string {
  const padded = String(Math.abs(value)).padStart(digits + 1, '0');
  const whole = padded.slice(0, -digits);
  const fraction = padded.slice(-digits).replace(/0+$/, '');
  return `${value < 0 ? '-' : ''}${whole}${fraction && `.${fraction}`}`;
}
