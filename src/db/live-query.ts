import { getTableName } from 'drizzle-orm';
import type { SQLiteTable } from 'drizzle-orm/sqlite-core';

/** A read that screens can keep up to date. Repositories create these; see `useLiveQuery`. */
export type LiveQuery<T> = {
  /** Changes whenever the parameters of the query change. */
  key: string;
  /** Names of every table the result depends on. */
  tables: string[];
  run: () => T;
};

export function liveQuery<T>(key: string, tables: SQLiteTable[], run: () => T): LiveQuery<T> {
  return { key, tables: tables.map((table) => getTableName(table)), run };
}
