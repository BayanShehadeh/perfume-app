import {
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
  type AnySQLiteColumn,
} from 'drizzle-orm/sqlite-core';

/**
 * Database schema — SPEC §8.4.
 *
 * Numbers are always integers (SPEC §5.1); the column suffix gives the scale:
 * `_milli` = 1/1000 of a unit, `_bp` = basis points, `_micros` = micro-dollars, `_cents` = cents.
 *
 * Never edit a published migration: change this file, then run `npm run db:generate`.
 */

const timestamp = (name: string) => integer(name, { mode: 'timestamp_ms' });

const timestamps = () => ({
  createdAt: timestamp('created_at')
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: timestamp('updated_at')
    .notNull()
    .$defaultFn(() => new Date())
    .$onUpdateFn(() => new Date()),
});

export const shops = sqliteTable('shops', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  /** Path relative to the documents folder: the absolute path can change between app updates. */
  logoUri: text('logo_uri'),
  currency: text('currency', { enum: ['USD'] })
    .notNull()
    .default('USD'),
  defaultMarginBp: integer('default_margin_bp').notNull(),
  roundingStepCents: integer('rounding_step_cents').notNull(),
  roundingMode: text('rounding_mode', { enum: ['up', 'nearest'] }).notNull(),
  isDemo: integer('is_demo', { mode: 'boolean' }).notNull().default(false),
  lastBackupAt: timestamp('last_backup_at'),
  ...timestamps(),
});

/** Columns shared by every table that belongs to a shop — SPEC §8.3. */
const shopOwned = () => ({
  id: text('id').primaryKey(),
  shopId: text('shop_id')
    .notNull()
    .references(() => shops.id),
  ...timestamps(),
});

export const materials = sqliteTable(
  'materials',
  {
    ...shopOwned(),
    name: text('name').notNull(),
    kind: text('kind', { enum: ['oil', 'alcohol', 'fixative', 'other', 'packaging'] }).notNull(),
    unit: text('unit', { enum: ['ml', 'g', 'drop', 'piece'] }).notNull(),
    dropsPerMl: integer('drops_per_ml').notNull().default(20),
    densityGPerMlMilli: integer('density_g_per_ml_milli').notNull().default(1000),
    lowStockThresholdMilli: integer('low_stock_threshold_milli').notNull().default(0),
    defaultUnitCostMicros: integer('default_unit_cost_micros'),
    archivedAt: timestamp('archived_at'),
  },
  (table) => [index('materials_shop_idx').on(table.shopId)],
);

export const bottleSizes = sqliteTable(
  'bottle_sizes',
  {
    ...shopOwned(),
    volumeMlMilli: integer('volume_ml_milli').notNull(),
    packagingMaterialId: text('packaging_material_id').references(() => materials.id),
    sortOrder: integer('sort_order').notNull(),
    archivedAt: timestamp('archived_at'),
  },
  (table) => [index('bottle_sizes_shop_idx').on(table.shopId)],
);

export const customers = sqliteTable(
  'customers',
  {
    ...shopOwned(),
    name: text('name').notNull(),
    phoneE164: text('phone_e164'),
    notes: text('notes'),
    archivedAt: timestamp('archived_at'),
  },
  (table) => [index('customers_shop_idx').on(table.shopId)],
);

export const formulas = sqliteTable(
  'formulas',
  {
    ...shopOwned(),
    name: text('name').notNull(),
    type: text('type', { enum: ['house', 'custom'] }).notNull(),
    customerId: text('customer_id').references(() => customers.id),
    parentFormulaId: text('parent_formula_id').references((): AnySQLiteColumn => formulas.id),
    referenceVolumeMlMilli: integer('reference_volume_ml_milli').notNull(),
    marginBpOverride: integer('margin_bp_override'),
    /** Path relative to the documents folder, like `shops.logo_uri`. */
    imageUri: text('image_uri'),
    notes: text('notes'),
    archivedAt: timestamp('archived_at'),
  },
  (table) => [
    index('formulas_shop_idx').on(table.shopId),
    index('formulas_customer_idx').on(table.customerId),
    index('formulas_parent_idx').on(table.parentFormulaId),
  ],
);

export const formulaLines = sqliteTable(
  'formula_lines',
  {
    ...shopOwned(),
    formulaId: text('formula_id')
      .notNull()
      .references(() => formulas.id),
    materialId: text('material_id')
      .notNull()
      .references(() => materials.id),
    mode: text('mode', { enum: ['percent', 'amount'] }).notNull(),
    /** Basis points when `mode` is `percent`, milli-units when it is `amount`. */
    value: integer('value').notNull(),
    sortOrder: integer('sort_order').notNull(),
  },
  (table) => [
    // A material appears at most once per formula — SPEC §5.5.
    uniqueIndex('formula_lines_formula_material_unique').on(table.formulaId, table.materialId),
    index('formula_lines_material_idx').on(table.materialId),
  ],
);

export const sales = sqliteTable(
  'sales',
  {
    ...shopOwned(),
    code: text('code').notNull(),
    customerId: text('customer_id').references(() => customers.id),
    formulaId: text('formula_id')
      .notNull()
      .references(() => formulas.id),
    formulaNameSnapshot: text('formula_name_snapshot').notNull(),
    volumeMlMilli: integer('volume_ml_milli').notNull(),
    /** Costs and the computed price are null when a material's cost is unknown — SPEC §5.6. */
    materialsCostMicros: integer('materials_cost_micros'),
    packagingCostMicros: integer('packaging_cost_micros'),
    marginBp: integer('margin_bp').notNull(),
    computedPriceCents: integer('computed_price_cents'),
    finalPriceCents: integer('final_price_cents').notNull(),
    occurredAt: timestamp('occurred_at').notNull(),
    voidedAt: timestamp('voided_at'),
    note: text('note'),
  },
  (table) => [
    index('sales_shop_occurred_idx').on(table.shopId, table.occurredAt),
    index('sales_customer_idx').on(table.customerId),
    index('sales_formula_idx').on(table.formulaId),
  ],
);

export const saleLines = sqliteTable(
  'sale_lines',
  {
    ...shopOwned(),
    saleId: text('sale_id')
      .notNull()
      .references(() => sales.id),
    materialId: text('material_id')
      .notNull()
      .references(() => materials.id),
    materialNameSnapshot: text('material_name_snapshot').notNull(),
    unit: text('unit', { enum: ['ml', 'g', 'drop', 'piece'] }).notNull(),
    quantityMilli: integer('quantity_milli').notNull(),
    unitCostMicros: integer('unit_cost_micros'),
    costMicros: integer('cost_micros'),
  },
  (table) => [
    index('sale_lines_sale_idx').on(table.saleId),
    index('sale_lines_material_idx').on(table.materialId),
  ],
);

/** Append-only ledger: stock on hand is always the sum of these rows — SPEC §5.9. */
export const stockMovements = sqliteTable(
  'stock_movements',
  {
    ...shopOwned(),
    materialId: text('material_id')
      .notNull()
      .references(() => materials.id),
    type: text('type', { enum: ['purchase', 'sale', 'adjustment', 'waste', 'void'] }).notNull(),
    /** Positive adds stock, negative removes it. */
    quantityMilli: integer('quantity_milli').notNull(),
    /** Purchases, and negative when a purchase is cancelled. */
    totalCostMicros: integer('total_cost_micros'),
    supplier: text('supplier'),
    saleId: text('sale_id').references(() => sales.id),
    /** The purchase that this `void` movement cancels. */
    reversesMovementId: text('reverses_movement_id').references(
      (): AnySQLiteColumn => stockMovements.id,
    ),
    note: text('note'),
    occurredAt: timestamp('occurred_at').notNull(),
  },
  (table) => [
    index('stock_movements_material_idx').on(table.materialId, table.occurredAt),
    index('stock_movements_sale_idx').on(table.saleId),
    // A purchase can be cancelled only once.
    uniqueIndex('stock_movements_reverses_unique').on(table.reversesMovementId),
  ],
);

export type Shop = typeof shops.$inferSelect;
export type RoundingMode = Shop['roundingMode'];
export type Material = typeof materials.$inferSelect;
export type MaterialKind = Material['kind'];
export type StockMovement = typeof stockMovements.$inferSelect;
export type BottleSize = typeof bottleSizes.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type Formula = typeof formulas.$inferSelect;
export type FormulaLine = typeof formulaLines.$inferSelect;
