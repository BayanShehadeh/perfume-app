import { useMemo } from 'react';

import {
  customerRepository,
  formulaRepository,
  type FormulaLineInput,
  type MaterialWithStock,
} from '@/db/repositories';
import { useLiveQuery } from '@/db/use-live-query';
import type { Formula } from '@/domain/formula';
import type { MeasuredUnit } from '@/domain/units';
import { useMaterials } from '@/features/inventory/use-inventory';

/** A material a formula can contain: everything except packaging. */
export type RecipeMaterial = MaterialWithStock & { unit: MeasuredUnit };
export type RecipeMaterials = ReadonlyMap<string, RecipeMaterial>;

const isRecipeMaterial = (material: MaterialWithStock): material is RecipeMaterial =>
  material.unit !== 'piece';

/** Every formula of the shop, archived ones included. */
export const useFormulas = (shopId: string) =>
  useLiveQuery(formulaRepository.formulas(shopId)).data ?? [];

export const useCustomers = (shopId: string) =>
  useLiveQuery(customerRepository.customers(shopId)).data ?? [];

export function useRecipeMaterials(shopId: string): RecipeMaterials {
  const materials = useMaterials(shopId);
  return useMemo(
    () => new Map(materials.filter(isRecipeMaterial).map((material) => [material.id, material])),
    [materials],
  );
}

/** Joins saved lines with their materials, ready for the calculation engine. */
export function toRecipe(
  formula: { referenceVolumeMlMilli: number; lines: FormulaLineInput[] },
  materials: RecipeMaterials,
): Formula<RecipeMaterial> {
  return {
    referenceVolumeMilli: formula.referenceVolumeMlMilli,
    lines: formula.lines.flatMap(({ materialId, mode, value }) => {
      const material = materials.get(materialId);
      return material ? [{ material, mode, value }] : [];
    }),
  };
}
