import { and, desc, eq, isNull, ne, sql } from 'drizzle-orm';

import { averageUnitCost } from '@/domain/pricing';
import type { Unit } from '@/domain/units';
import { uuid } from '@/lib/uuid';

import { liveQuery } from '../live-query';
import { formulaLines, formulas, materials, stockMovements, type Material } from '../schema';
import type { AppDatabase } from '../types';

export type MaterialInput = Pick<
  Material,
  | 'name'
  | 'kind'
  | 'unit'
  | 'dropsPerMl'
  | 'densityGPerMlMilli'
  | 'lowStockThresholdMilli'
  | 'defaultUnitCostMicros'
>;

export type MaterialWithStock = Material & {
  onHandMilli: number;
  /** Weighted purchase average or the manual cost; null when unknown — SPEC §5.6. */
  unitCostMicros: number | null;
};

export type PurchaseInput = {
  materialId: string;
  quantityMilli: number;
  totalCostMicros: number;
  supplier: string | null;
  note: string | null;
  occurredAt: Date;
};

export type AdjustmentInput = {
  materialId: string;
  type: 'adjustment' | 'waste';
  quantityMilli: number;
  note: string | null;
};

const HISTORY_LIMIT = 100;

export function createInventoryRepository(db: AppDatabase) {
  const withStock = () =>
    db
      .select({
        material: materials,
        onHandMilli: sql<number>`coalesce(sum(${stockMovements.quantityMilli}), 0)`,
        // Only purchases and their cancellations have a cost, so a cancelled one adds up to nothing.
        purchasedMilli: sql<number>`coalesce(sum(case when ${stockMovements.totalCostMicros} is not null then ${stockMovements.quantityMilli} end), 0)`,
        purchasedMicros: sql<number>`coalesce(sum(${stockMovements.totalCostMicros}), 0)`,
      })
      .from(materials)
      .leftJoin(stockMovements, eq(stockMovements.materialId, materials.id))
      .groupBy(materials.id)
      .$dynamic();

  type Row = ReturnType<ReturnType<typeof withStock>['all']>[number];

  const toMaterial = (row: Row): MaterialWithStock => ({
    ...row.material,
    onHandMilli: row.onHandMilli,
    unitCostMicros: averageUnitCost(
      [{ quantityMilli: row.purchasedMilli, totalCostMicros: row.purchasedMicros }],
      row.material.defaultUnitCostMicros,
    ),
  });

  const getUnit = (materialId: string): { shopId: string; unit: Unit } => {
    const material = db
      .select({ shopId: materials.shopId, unit: materials.unit })
      .from(materials)
      .where(eq(materials.id, materialId))
      .get();
    if (!material) throw new Error('Material not found');
    return material;
  };

  /** Stored amounts are in the material's unit, so it is fixed once something uses it. */
  const isUnitLocked = (materialId: string) => {
    const used = (table: typeof stockMovements | typeof formulaLines) =>
      db.select({ id: table.id }).from(table).where(eq(table.materialId, materialId)).limit(1).all()
        .length > 0;
    return used(stockMovements) || used(formulaLines);
  };

  return {
    isUnitLocked,

    materials: (shopId: string) =>
      liveQuery(`materials:${shopId}`, [materials, stockMovements], () =>
        withStock()
          .where(eq(materials.shopId, shopId))
          .orderBy(sql`${materials.name} collate nocase`)
          .all()
          .map(toMaterial),
      ),

    material: (id: string) =>
      liveQuery(`material:${id}`, [materials, stockMovements], () => {
        const [row] = withStock().where(eq(materials.id, id)).all();
        return row ? toMaterial(row) : null;
      }),

    /** Latest movements first. */
    movements: (materialId: string) =>
      liveQuery(`movements:${materialId}`, [stockMovements], () =>
        db
          .select()
          .from(stockMovements)
          .where(eq(stockMovements.materialId, materialId))
          .orderBy(desc(stockMovements.occurredAt), desc(stockMovements.createdAt))
          .limit(HISTORY_LIMIT)
          .all(),
      ),

    /** Active formulas that contain the material. */
    formulaCount: (materialId: string) =>
      liveQuery(`formulaCount:${materialId}`, [formulas, formulaLines], () => {
        const [row] = db
          .select({ count: sql<number>`count(distinct ${formulas.id})` })
          .from(formulaLines)
          .innerJoin(formulas, eq(formulaLines.formulaId, formulas.id))
          .where(and(eq(formulaLines.materialId, materialId), isNull(formulas.archivedAt)))
          .all();
        return row.count;
      }),

    /** Two active materials with one name could not be told apart in a formula. */
    isNameTaken(shopId: string, name: string, exceptId = ''): boolean {
      const wanted = name.trim().toLocaleLowerCase();
      return db
        .select({ name: materials.name })
        .from(materials)
        .where(
          and(
            eq(materials.shopId, shopId),
            isNull(materials.archivedAt),
            ne(materials.id, exceptId),
          ),
        )
        .all()
        .some((material) => material.name.toLocaleLowerCase() === wanted);
    },

    createMaterial(shopId: string, input: MaterialInput): string {
      const id = uuid();
      db.insert(materials)
        .values({ id, shopId, ...input })
        .run();
      return id;
    },

    updateMaterial(id: string, input: MaterialInput) {
      if (input.unit !== getUnit(id).unit && isUnitLocked(id)) {
        throw new Error('The unit of a used material cannot change');
      }
      db.update(materials).set(input).where(eq(materials.id, id)).run();
    },

    setArchived(id: string, archived: boolean) {
      db.update(materials)
        .set({ archivedAt: archived ? new Date() : null })
        .where(eq(materials.id, id))
        .run();
    },

    recordPurchase(input: PurchaseInput) {
      if (input.quantityMilli <= 0) throw new Error('A purchase must add stock');
      const { shopId } = getUnit(input.materialId);
      db.insert(stockMovements)
        .values({ id: uuid(), shopId, type: 'purchase', ...input })
        .run();
    },

    /** Keeps the purchase in the history and adds the movement that undoes it. */
    cancelPurchase(movementId: string) {
      db.transaction((tx) => {
        const purchase = tx
          .select()
          .from(stockMovements)
          .where(eq(stockMovements.id, movementId))
          .get();
        if (purchase?.type !== 'purchase' || purchase.totalCostMicros === null) {
          throw new Error('Only a purchase can be cancelled');
        }
        tx.insert(stockMovements)
          .values({
            id: uuid(),
            shopId: purchase.shopId,
            materialId: purchase.materialId,
            type: 'void',
            quantityMilli: -purchase.quantityMilli,
            totalCostMicros: -purchase.totalCostMicros,
            reversesMovementId: purchase.id,
            occurredAt: new Date(),
          })
          .run();
      });
    },

    adjustStock(input: AdjustmentInput) {
      if (input.quantityMilli === 0) throw new Error('An adjustment must change the stock');
      const { shopId } = getUnit(input.materialId);
      db.insert(stockMovements)
        .values({ id: uuid(), shopId, occurredAt: new Date(), ...input })
        .run();
    },
  };
}
