import type { FormulaMaterial, ScaledLine } from './formula';
import { multiply, ratio, roundTo, type RoundingMode } from './ratio';

const MICROS_PER_CENT = 10_000;
const FULL_BP = 10_000;

export type Purchase = { quantityMilli: number; totalCostMicros: number };

/**
 * Weighted average cost of one unit, in micro-dollars — SPEC §5.6.
 * Falls back to the manual cost; null means the cost is unknown.
 */
export function averageUnitCost(
  purchases: Purchase[],
  defaultUnitCostMicros: number | null,
): number | null {
  const quantity = purchases.reduce((sum, purchase) => sum + purchase.quantityMilli, 0);
  if (quantity <= 0) return defaultUnitCostMicros;

  const cost = purchases.reduce((sum, purchase) => sum + purchase.totalCostMicros, 0);
  return roundTo(multiply(ratio(cost), ratio(1000, quantity)));
}

/** Null when the material's cost is unknown. */
export function lineCost(quantityMilli: number, unitCostMicros: number | null): number | null {
  if (quantityMilli === 0) return 0;
  if (unitCostMicros === null) return null;
  return roundTo(multiply(ratio(quantityMilli, 1000), ratio(unitCostMicros)));
}

export type BottleCost = {
  materialsCostMicros: number | null;
  packagingCostMicros: number | null;
  totalCostMicros: number | null;
};

const sumKnown = (values: (number | null)[]): number | null =>
  values.reduce<number | null>(
    (sum, value) => (sum === null || value === null ? null : sum + value),
    0,
  );

/**
 * Cost of a filled bottle. Pass 0 as the packaging cost when the size has no linked bottle,
 * and null when it has one whose cost is unknown.
 */
export function bottleCost(
  lines: ScaledLine<FormulaMaterial & { unitCostMicros: number | null }>[],
  packagingCostMicros: number | null,
): BottleCost {
  const materialsCostMicros = sumKnown(
    lines.map((line) => lineCost(line.quantityMilli, line.material.unitCostMicros)),
  );
  return {
    materialsCostMicros,
    packagingCostMicros,
    totalCostMicros: sumKnown([materialsCostMicros, packagingCostMicros]),
  };
}

export type PriceRule = { marginBp: number; stepCents: number; mode: RoundingMode };

/** Suggested price — SPEC §5.7. `rawCents` is the price before rounding, for display. */
export function priceFromCost(costMicros: number, { marginBp, stepCents, mode }: PriceRule) {
  const rawPrice = multiply(ratio(costMicros, MICROS_PER_CENT), ratio(FULL_BP + marginBp, FULL_BP));
  return { rawCents: roundTo(rawPrice), finalCents: roundTo(rawPrice, stepCents, mode) };
}

/** Profit in micro-dollars; null when the cost is unknown. */
export const profit = (finalPriceCents: number, costMicros: number | null): number | null =>
  costMicros === null ? null : finalPriceCents * MICROS_PER_CENT - costMicros;
