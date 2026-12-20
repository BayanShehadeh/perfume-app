import { z } from 'zod';

import { parsed } from '@/components/form/schema-helpers';
import { BASIS_POINT_DIGITS, MILLI_DIGITS, parseDecimal } from '@/domain/decimal';

const MAX_MARGIN_BP = 100_000; // 1000%
const MAX_VOLUME_MILLI = 500_000; // 500 ml

/** Price rounding steps in cents — SPEC §5.7. */
export const roundingSteps = [25, 50, 100, 500] as const;

/** Reads a typed bottle size; null when it is not above 0 and up to 500 ml. */
export function parseBottleSize(input: string): number | null {
  const volume = parseDecimal(input, MILLI_DIGITS);
  return volume !== null && volume > 0 && volume <= MAX_VOLUME_MILLI ? volume : null;
}

/** Reads a typed profit margin as basis points; null when it is not between 0 and 1000%. */
export function parseMargin(input: string): number | null {
  const margin = parseDecimal(input, BASIS_POINT_DIGITS);
  return margin !== null && margin <= MAX_MARGIN_BP ? margin : null;
}

/** Error messages are keys under `errors` in the translation file. */
export const shopSetupSchema = z.object({
  name: z.string().trim().min(1, 'nameRequired').max(60, 'nameTooLong'),
  /** Temporary file returned by the image picker. */
  logo: z.string().nullable(),
  margin: parsed('marginInvalid', parseMargin),
  roundingStepCents: z.literal(roundingSteps),
  roundingMode: z.enum(['up', 'nearest']),
  bottleVolumesMilli: z.array(z.number().int().positive()).min(1, 'sizesRequired'),
});

export type ShopSetupForm = z.input<typeof shopSetupSchema>;
export type ShopSetupValues = z.output<typeof shopSetupSchema>;

export const shopSetupDefaults: ShopSetupForm = {
  name: '',
  logo: null,
  margin: '100',
  roundingStepCents: 50,
  roundingMode: 'up',
  bottleVolumesMilli: [30_000, 50_000, 100_000],
};
