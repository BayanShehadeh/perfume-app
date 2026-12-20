import { multiply, ratio, roundTo, type Ratio } from './ratio';

/** Units a formula can measure. Packaging is counted in pieces and never part of a formula. */
export type MeasuredUnit = 'ml' | 'g' | 'drop';

export type UnitConversion = {
  unit: MeasuredUnit;
  dropsPerMl: number;
  densityGPerMlMilli: number;
};

/** How much of the material's unit fills one ml. */
function unitsPerMl({ unit, dropsPerMl, densityGPerMlMilli }: UnitConversion): Ratio {
  switch (unit) {
    case 'ml':
      return ratio(1);
    case 'g':
      return ratio(densityGPerMlMilli, 1000);
    case 'drop':
      return ratio(dropsPerMl);
  }
}

/** Milli-units of the material → milli-ml — SPEC §5.2. */
export function toMl(amountMilli: number, material: UnitConversion): Ratio {
  const { n, d } = unitsPerMl(material);
  return multiply(ratio(amountMilli), { n: d, d: n });
}

/** Milli-ml → milli-units of the material. */
export const fromMl = (mlMilli: Ratio, material: UnitConversion): Ratio =>
  multiply(mlMilli, unitsPerMl(material));

/** What can really be measured: 0.1 ml, 0.1 g or one whole drop — SPEC §5.4. */
export const roundQuantity = (quantityMilli: Ratio, unit: MeasuredUnit): number =>
  roundTo(quantityMilli, unit === 'drop' ? 1000 : 100);
