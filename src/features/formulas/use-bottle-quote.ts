import type { FormulaWithLines } from '@/db/repositories';
import type { Shop } from '@/db/schema';
import { quoteBottle } from '@/domain/pricing';
import { useMaterials } from '@/features/inventory/use-inventory';
import { useBottleSizes } from '@/features/shop/use-shop';

import { toRecipe, useRecipeMaterials } from './use-formulas';

export type BottleQuote = ReturnType<typeof useBottleQuote>;

/** Quantities, cost and price of a formula at one size, with the bottle linked to that size. */
export function useBottleQuote(shop: Shop, formula: FormulaWithLines, volumeMilli: number) {
  const materials = useMaterials(shop.id);
  const recipeMaterials = useRecipeMaterials(shop.id);
  const sizes = useBottleSizes(shop.id);

  const bottleId = sizes.find((size) => size.volumeMlMilli === volumeMilli)?.packagingMaterialId;
  const bottle = materials.find((material) => material.id === bottleId) ?? null;
  const marginBp = formula.marginBpOverride ?? shop.defaultMarginBp;

  const quote = quoteBottle({
    formula: toRecipe(formula, recipeMaterials),
    volumeMilli,
    packagingCostMicros: bottle ? bottle.unitCostMicros : 0,
    rule: { marginBp, stepCents: shop.roundingStepCents, mode: shop.roundingMode },
  });

  // The recipe's own volume can always be shown, even when the shop does not sell that size.
  const volumes = [
    ...new Set([formula.referenceVolumeMlMilli, ...sizes.map((size) => size.volumeMlMilli)]),
  ].sort((a, b) => a - b);

  return { ...quote, bottle, marginBp, volumes };
}
