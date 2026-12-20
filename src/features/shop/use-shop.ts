import { shopRepository } from '@/db/repositories';
import { useLiveQuery } from '@/db/use-live-query';

/** The current shop; null before setup. */
export function useCurrentShop() {
  const { data: shop, error } = useLiveQuery(shopRepository.currentShop());
  return { shop, error };
}

export function useBottleSizes(shopId: string) {
  return useLiveQuery(shopRepository.bottleSizes(shopId)).data ?? [];
}
