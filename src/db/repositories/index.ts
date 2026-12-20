import { db } from '../client';
import { createCustomerRepository } from './customer-repository';
import { createFormulaRepository } from './formula-repository';
import { createInventoryRepository } from './inventory-repository';
import { createShopRepository } from './shop-repository';

/** Repositories bound to the on-device database. The only entry point features may use. */
export const shopRepository = createShopRepository(db);
export const inventoryRepository = createInventoryRepository(db);
export const formulaRepository = createFormulaRepository(db);
export const customerRepository = createCustomerRepository(db);

export type { FormulaInput, FormulaLineInput, FormulaWithLines } from './formula-repository';
export type { MaterialWithStock } from './inventory-repository';
