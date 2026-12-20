import { scaleFormula, type Formula, type FormulaMaterial, type ScaledLine } from './formula';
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

export type PricedMaterial = FormulaMaterial & { unitCostMicros: number | null };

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
  lines: ScaledLine<PricedMaterial>[],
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

export type BottleQuoteInput<M extends PricedMaterial> = {
  formula: Formula<M>;
  volumeMilli: number;
  /** See `bottleCost`. */
  packagingCostMicros: number | null;
  rule: PriceRule;
};

/** Everything shown for a formula at one bottle size. Price and profit are null without a cost. */
export function quoteBottle<M extends PricedMaterial>({
  formula,
  volumeMilli,
  packagingCostMicros,
  rule,
}: BottleQuoteInput<M>) {
  const lines = scaleFormula(formula, volumeMilli);
  const cost = bottleCost(lines, packagingCostMicros);
  const priceCents =
    cost.totalCostMicros === null ? null : priceFromCost(cost.totalCostMicros, rule).finalCents;
  return {
    lines,
    ...cost,
    priceCents,
    profitMicros: priceCents === null ? null : profit(priceCents, cost.totalCostMicros),
  };
}
