import { shopRepository } from '@/db/repositories';
import { useLiveQuery } from '@/db/use-live-query';

/** The current shop: undefined while loading, null before setup. */
export function useCurrentShop() {
  const { data, error, updatedAt } = useLiveQuery(shopRepository.currentShopQuery());
  return { shop: updatedAt ? (data[0] ?? null) : undefined, error };
}

export function useBottleSizes(shopId: string) {
  const { data } = useLiveQuery(shopRepository.bottleSizesQuery(shopId), [shopId]);
  return data;
}
