import type { FormulaLine, FormulaMaterial } from '@/domain/formula';

/** Worked example from SPEC §5.8. */
const material = (
  id: string,
  unit: FormulaMaterial['unit'],
  unitCostMicros: number | null,
): FormulaMaterial & { unitCostMicros: number | null } => ({
  id,
  unit,
  dropsPerMl: 20,
  densityGPerMlMilli: 1000,
  unitCostMicros,
});

export const oud = material('oud', 'ml', 2_000_000);
export const musk = material('musk', 'ml', 800_000);
export const alcohol = material('alcohol', 'ml', 20_000);
export const fixative = material('fixative', 'g', 500_000);
export const amber = material('amber', 'drop', 50_000);

export const layali = {
  referenceVolumeMilli: 50_000,
  lines: [
    { material: oud, mode: 'percent', value: 2_000 },
    { material: musk, mode: 'percent', value: 1_000 },
    { material: alcohol, mode: 'percent', value: 6_400 },
    { material: fixative, mode: 'amount', value: 2_000 },
    { material: amber, mode: 'amount', value: 20_000 },
  ] satisfies FormulaLine<typeof oud>[],
};
