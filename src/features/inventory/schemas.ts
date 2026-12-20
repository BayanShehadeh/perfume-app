import { z } from 'zod';

import type { ErrorKey } from '@/components/form/use-field-error';
import { formatDecimal, MICRO_DIGITS, MILLI_DIGITS, parseDecimal } from '@/domain/decimal';
import { parseQuantity, type Unit } from '@/domain/units';
import type { Material, MaterialKind } from '@/db/schema';

/** Far above any real shop, and low enough that every total stays an exact integer. */
const MAX_QUANTITY_MILLI = 1_000_000_000; // one million units
const MAX_COST_MICROS = 1_000_000_000_000; // one million dollars
const CENT_DIGITS = 2;
const MICROS_PER_CENT = 10_000;

export const isWholeUnit = (unit: Unit) => unit === 'drop' || unit === 'piece';

/** A text input turned into a stored integer; `parse` returns null when it is invalid. */
const parsed = <T>(message: ErrorKey, parse: (input: string) => T | null) =>
  z.string().transform((input, ctx) => {
    const value = parse(input);
    if (value === null) {
      ctx.addIssue({ code: 'custom', message });
      return z.NEVER;
    }
    return value;
  });

const between = (value: number | null, min: number, max: number) =>
  value !== null && value >= min && value <= max ? value : null;

const optionalText = z
  .string()
  .trim()
  .max(200, 'textTooLong' satisfies ErrorKey)
  .transform((text) => text || null);

export const materialSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'materialNameRequired' satisfies ErrorKey)
      .max(60, 'nameTooLong' satisfies ErrorKey),
    kind: z.enum(['oil', 'alcohol', 'fixative', 'other', 'packaging']),
    unit: z.enum(['ml', 'g', 'drop', 'piece']),
    dropsPerMl: parsed('dropsInvalid', (input) => between(parseDecimal(input, 0), 1, 100)),
    density: parsed('densityInvalid', (input) =>
      between(parseDecimal(input, MILLI_DIGITS), 100, 5_000),
    ),
    threshold: z.string(),
    cost: parsed('costInvalid', (input) =>
      input.trim() === ''
        ? { micros: null }
        : wrapMicros(between(parseDecimal(input, MICRO_DIGITS), 0, MAX_COST_MICROS)),
    ),
  })
  .transform(({ density, threshold, cost, ...material }, ctx) => {
    const thresholdMilli = between(parseQuantity(threshold, material.unit), 0, MAX_QUANTITY_MILLI);
    if (thresholdMilli === null) {
      ctx.addIssue({
        code: 'custom',
        path: ['threshold'],
        message: (isWholeUnit(material.unit)
          ? 'wholeCount'
          : 'thresholdInvalid') satisfies ErrorKey,
      });
      return z.NEVER;
    }
    return {
      ...material,
      densityGPerMlMilli: density,
      lowStockThresholdMilli: thresholdMilli,
      defaultUnitCostMicros: cost.micros,
    };
  });

function wrapMicros(micros: number | null) {
  return micros === null ? null : { micros };
}

export type MaterialForm = z.input<typeof materialSchema>;
export type MaterialValues = z.output<typeof materialSchema>;

export const newMaterialForm = (isPackaging: boolean): MaterialForm => {
  const kind: MaterialKind = isPackaging ? 'packaging' : 'oil';
  const unit: Unit = isPackaging ? 'piece' : 'ml';
  return { name: '', kind, unit, dropsPerMl: '20', density: '1', threshold: '0', cost: '' };
};

export const toMaterialForm = (material: Material): MaterialForm => ({
  name: material.name,
  kind: material.kind,
  unit: material.unit,
  dropsPerMl: String(material.dropsPerMl),
  density: formatDecimal(material.densityGPerMlMilli, MILLI_DIGITS),
  threshold: formatDecimal(material.lowStockThresholdMilli, MILLI_DIGITS),
  cost:
    material.defaultUnitCostMicros === null
      ? ''
      : formatDecimal(material.defaultUnitCostMicros, MICRO_DIGITS),
});

export const purchaseSchema = (unit: Unit) =>
  z.object({
    quantity: parsed(isWholeUnit(unit) ? 'wholeQuantity' : 'quantityInvalid', (input) =>
      between(parseQuantity(input, unit), 1, MAX_QUANTITY_MILLI),
    ),
    totalCost: parsed('costInvalid', (input) => {
      const cents = between(parseDecimal(input, CENT_DIGITS), 0, MAX_COST_MICROS / MICROS_PER_CENT);
      return cents === null ? null : cents * MICROS_PER_CENT;
    }),
    occurredAt: z.date(),
    supplier: optionalText,
    note: optionalText,
  });

export type PurchaseForm = z.input<ReturnType<typeof purchaseSchema>>;
export type PurchaseValues = z.output<ReturnType<typeof purchaseSchema>>;

/**
 * `count` sets the stock to the amount really on the shelf; `waste` removes a lost amount.
 * Both become the signed change that is added to the ledger.
 */
export const adjustmentSchema = (unit: Unit, onHandMilli: number) =>
  z
    .object({ mode: z.enum(['count', 'waste']), amount: z.string(), note: optionalText })
    .transform(({ mode, amount, note }, ctx) => {
      const fail = (message: ErrorKey) => {
        ctx.addIssue({ code: 'custom', path: ['amount'], message });
        return z.NEVER;
      };
      const whole = isWholeUnit(unit);
      const amountMilli = parseQuantity(amount, unit);

      if (mode === 'waste') {
        const lost = between(amountMilli, 1, MAX_QUANTITY_MILLI);
        if (lost === null) return fail(whole ? 'wholeQuantity' : 'quantityInvalid');
        return { type: 'waste' as const, quantityMilli: -lost, note };
      }

      const counted = between(amountMilli, 0, MAX_QUANTITY_MILLI);
      if (counted === null) return fail(whole ? 'wholeCount' : 'countInvalid');
      if (counted === onHandMilli) return fail('countUnchanged');
      return { type: 'adjustment' as const, quantityMilli: counted - onHandMilli, note };
    });

export type AdjustmentForm = z.input<ReturnType<typeof adjustmentSchema>>;
export type AdjustmentValues = z.output<ReturnType<typeof adjustmentSchema>>;
