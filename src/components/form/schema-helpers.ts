import { z } from 'zod';

import type { ErrorKey } from './use-field-error';

/** A text input turned into a stored value; `parse` returns null when it is invalid. */
export const parsed = <T>(message: ErrorKey, parse: (input: string) => T | null) =>
  z.string().transform((input, ctx) => {
    const value = parse(input);
    if (value === null) {
      ctx.addIssue({ code: 'custom', message });
      return z.NEVER;
    }
    return value;
  });

export const between = (value: number | null, min: number, max: number) =>
  value !== null && value >= min && value <= max ? value : null;

export const optionalText = (max = 200) =>
  z
    .string()
    .trim()
    .max(max, 'textTooLong' satisfies ErrorKey)
    .transform((text) => text || null);
