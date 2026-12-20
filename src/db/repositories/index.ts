import { db } from '../client';
import { createInventoryRepository } from './inventory-repository';
import { createShopRepository } from './shop-repository';

/** Repositories bound to the on-device database. The only entry point features may use. */
export const shopRepository = createShopRepository(db);
export const inventoryRepository = createInventoryRepository(db);

export type { MaterialWithStock } from './inventory-repository';
