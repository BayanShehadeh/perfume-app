import { and, asc, eq, isNull } from 'drizzle-orm';

import { uuid } from '@/lib/uuid';

import { liveQuery } from '../live-query';
import { bottleSizes, shops, type RoundingMode } from '../schema';
import type { AppDatabase } from '../types';

export type SetUpShopInput = {
  name: string;
  logoUri: string | null;
  defaultMarginBp: number;
  roundingStepCents: number;
  roundingMode: RoundingMode;
  bottleVolumesMilli: number[];
};

export function createShopRepository(db: AppDatabase) {
  return {
    /** v1 has a single shop, created by the setup screen. */
    currentShop: () =>
      liveQuery('shop', [shops], () => db.select().from(shops).limit(1).all().at(0) ?? null),

    bottleSizes: (shopId: string) =>
      liveQuery(`bottleSizes:${shopId}`, [bottleSizes], () =>
        db
          .select()
          .from(bottleSizes)
          .where(and(eq(bottleSizes.shopId, shopId), isNull(bottleSizes.archivedAt)))
          .orderBy(asc(bottleSizes.sortOrder))
          .all(),
      ),

    /** Sets the bottle whose cost and stock a size uses; null removes the link. */
    linkBottle(sizeId: string, packagingMaterialId: string | null) {
      db.update(bottleSizes).set({ packagingMaterialId }).where(eq(bottleSizes.id, sizeId)).run();
    },

    /** Creates the shop with its bottle sizes; either everything is saved or nothing is. */
    setUp({ bottleVolumesMilli, ...shop }: SetUpShopInput): string {
      return db.transaction((tx) => {
        if (tx.select({ id: shops.id }).from(shops).limit(1).all().length > 0) {
          throw new Error('A shop already exists');
        }

        const shopId = uuid();
        tx.insert(shops)
          .values({ id: shopId, ...shop })
          .run();

        const volumes = [...new Set(bottleVolumesMilli)].sort((a, b) => a - b);
        for (const [sortOrder, volumeMlMilli] of volumes.entries()) {
          tx.insert(bottleSizes).values({ id: uuid(), shopId, volumeMlMilli, sortOrder }).run();
        }

        return shopId;
      });
    },
  };
}
