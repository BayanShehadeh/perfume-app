import { and, eq, isNull, sql } from 'drizzle-orm';

import { uuid } from '@/lib/uuid';

import { liveQuery } from '../live-query';
import { customers } from '../schema';
import type { AppDatabase } from '../types';

/** The customer screens come in M5; formulas only need to choose or add a customer. */
export function createCustomerRepository(db: AppDatabase) {
  return {
    customers: (shopId: string) =>
      liveQuery(`customers:${shopId}`, [customers], () =>
        db
          .select()
          .from(customers)
          .where(and(eq(customers.shopId, shopId), isNull(customers.archivedAt)))
          .orderBy(sql`${customers.name} collate nocase`)
          .all(),
      ),

    createCustomer(shopId: string, name: string): string {
      const id = uuid();
      db.insert(customers).values({ id, shopId, name }).run();
      return id;
    },
  };
}
