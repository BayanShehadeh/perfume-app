import { db } from '../client';
import { createShopRepository } from './shop-repository';

/** Repositories bound to the on-device database. The only entry point features may use. */
export const shopRepository = createShopRepository(db);
