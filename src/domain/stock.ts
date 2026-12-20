export type StockChange = { materialId: string; quantityMilli: number };

const ONE_PIECE_MILLI = 1000;

/** Stock is never stored: it is the sum of all movements, and may be negative — SPEC §5.9. */
export const onHand = (movements: Pick<StockChange, 'quantityMilli'>[]): number =>
  movements.reduce((sum, movement) => sum + movement.quantityMilli, 0);

const negate = ({ materialId, quantityMilli }: StockChange): StockChange => ({
  materialId,
  quantityMilli: -quantityMilli,
});

/** Movements created by selling one bottle. */
export function saleMovements(
  lines: StockChange[],
  packagingMaterialId: string | null,
): StockChange[] {
  const used = lines.filter((line) => line.quantityMilli > 0);
  const bottle = packagingMaterialId
    ? [{ materialId: packagingMaterialId, quantityMilli: ONE_PIECE_MILLI }]
    : [];
  return [...used, ...bottle].map(negate);
}

/** Opposite movements: voiding a sale puts back exactly what it took — SPEC §5.10. */
export const voidMovements = (movements: StockChange[]): StockChange[] => movements.map(negate);

export type StockStatus = 'ok' | 'low' | 'negative';

export function stockStatus(onHandMilli: number, lowStockThresholdMilli: number): StockStatus {
  if (onHandMilli < 0) return 'negative';
  return onHandMilli <= lowStockThresholdMilli ? 'low' : 'ok';
}
