import { add, multiply, ratio, roundTo, type Ratio } from './ratio';
import { fromMl, roundQuantity, toMl, type UnitConversion } from './units';

const FULL_BP = 10_000;
/** A formula may miss 100% by up to 0.5% — SPEC §5.5. */
const TOLERANCE_BP = 50;

export type FormulaMaterial = UnitConversion & { id: string; archivedAt?: Date | null };

export type FormulaLine<M extends FormulaMaterial = FormulaMaterial> = {
  material: M;
  mode: 'percent' | 'amount';
  /** Basis points for `percent`; milli-units of the material for `amount`. */
  value: number;
};

export type Formula<M extends FormulaMaterial = FormulaMaterial> = {
  referenceVolumeMilli: number;
  lines: FormulaLine<M>[];
};

export type ScaledLine<M extends FormulaMaterial = FormulaMaterial> = {
  material: M;
  /** The measurable amount: shown while pouring, taken from stock and used for the cost. */
  quantityMilli: number;
  /** Too little to measure at this size; the user must be warned. */
  roundsToZero: boolean;
};

/** The part of the bottle a line fills — SPEC §5.3. */
function share({ material, mode, value }: FormulaLine, referenceVolumeMilli: number): Ratio {
  return mode === 'percent'
    ? ratio(value, FULL_BP)
    : multiply(toMl(value, material), ratio(1, referenceVolumeMilli));
}

/** Each line with its share of the bottle in basis points, for display. Expects a valid formula. */
export function formulaShares<M extends FormulaMaterial>({
  referenceVolumeMilli,
  lines,
}: Formula<M>) {
  return lines.map((line) => ({
    ...line,
    shareBp: roundTo(multiply(share(line, referenceVolumeMilli), ratio(FULL_BP))),
  }));
}

export type FormulaChange<M extends FormulaMaterial = FormulaMaterial> = {
  material: M;
  /** Null when the material was added. */
  fromBp: number | null;
  /** Null when the material was removed. */
  toBp: number | null;
};

/**
 * What a customer's version changed. Shares are compared, so the same recipe written
 * in other units or for another reference volume has no changes.
 */
export function compareFormulas<M extends FormulaMaterial>(
  original: Formula<M>,
  version: Formula<M>,
): FormulaChange<M>[] {
  const before = formulaShares(original);
  const after = formulaShares(version);
  const shareOf = (lines: typeof before, id: string) =>
    lines.find((line) => line.material.id === id)?.shareBp ?? null;

  return [
    ...after.map(({ material, shareBp }) => ({
      material,
      fromBp: shareOf(before, material.id),
      toBp: shareBp,
    })),
    ...before
      .filter(({ material }) => shareOf(after, material.id) === null)
      .map(({ material, shareBp }) => ({ material, fromBp: shareBp, toBp: null })),
  ].filter(({ fromBp, toBp }) => fromBp !== toBp);
}

/** Amount of every material for a bottle of `volumeMilli` — SPEC §5.4. Expects a valid formula. */
export function scaleFormula<M extends FormulaMaterial>(
  { referenceVolumeMilli, lines }: Formula<M>,
  volumeMilli: number,
): ScaledLine<M>[] {
  return lines.map((line) => {
    const ml = multiply(share(line, referenceVolumeMilli), ratio(volumeMilli));
    const quantityMilli = roundQuantity(fromMl(ml, line.material), line.material.unit);
    return { material: line.material, quantityMilli, roundsToZero: quantityMilli === 0 };
  });
}

export type FormulaIssue =
  | { type: 'referenceVolume' | 'total' }
  | { type: 'value' | 'duplicate' | 'archived'; materialId: string };

export type FormulaCheck = {
  /** For the live total bar; null until the reference volume is valid. */
  totalBp: number | null;
  /** The formula can be saved only when this is empty. */
  issues: FormulaIssue[];
};

const isPositiveInteger = (value: number) => Number.isSafeInteger(value) && value > 0;

/** Validation rules — SPEC §5.5. */
export function checkFormula({ referenceVolumeMilli, lines }: Formula): FormulaCheck {
  const issues: FormulaIssue[] = [];
  const ids = lines.map((line) => line.material.id);

  lines.forEach(({ material, value }, index) => {
    const materialId = material.id;
    if (!isPositiveInteger(value)) issues.push({ type: 'value', materialId });
    if (material.archivedAt) issues.push({ type: 'archived', materialId });
    // Report a repeated material once, at its second appearance.
    if (ids.slice(0, index).filter((id) => id === materialId).length === 1) {
      issues.push({ type: 'duplicate', materialId });
    }
  });

  if (!isPositiveInteger(referenceVolumeMilli)) {
    return { totalBp: null, issues: [{ type: 'referenceVolume' }, ...issues] };
  }

  const total = lines
    .filter((line) => isPositiveInteger(line.value))
    .reduce((sum, line) => add(sum, share(line, referenceVolumeMilli)), ratio(0));
  const { n, d } = multiply(total, ratio(FULL_BP));

  // Compared exactly: 99.498% is rejected although it is displayed as 99.5%.
  if (n < BigInt(FULL_BP - TOLERANCE_BP) * d || n > BigInt(FULL_BP + TOLERANCE_BP) * d) {
    issues.push({ type: 'total' });
  }

  return { totalBp: roundTo({ n, d }), issues };
}
