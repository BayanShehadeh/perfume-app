import { inventoryRepository } from '@/db/repositories';
import { useLiveQuery } from '@/db/use-live-query';

export const useMaterials = (shopId: string) =>
  useLiveQuery(inventoryRepository.materials(shopId)).data ?? [];

/** Null when the material does not exist. */
export const useMaterial = (id: string) =>
  useLiveQuery(inventoryRepository.material(id)).data ?? null;

export const useMovements = (materialId: string) =>
  useLiveQuery(inventoryRepository.movements(materialId)).data ?? [];

export const useFormulaCount = (materialId: string) =>
  useLiveQuery(inventoryRepository.formulaCount(materialId)).data ?? 0;
