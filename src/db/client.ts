import { drizzle } from 'drizzle-orm/expo-sqlite';
import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import { openDatabaseSync } from 'expo-sqlite';

import migrations from './migrations/migrations';
import * as schema from './schema';

// The change listener is what makes live queries refresh screens.
const sqlite = openDatabaseSync('tarkeeb.db', { enableChangeListener: true });

export const db = drizzle(sqlite, { schema });

/** Brings the database up to date. Runs on every launch, before any screen is shown. */
export async function prepareDatabase() {
  sqlite.execSync('PRAGMA journal_mode = WAL;');
  // Off while migrating: some schema changes have to rebuild a referenced table.
  sqlite.execSync('PRAGMA foreign_keys = OFF;');
  await migrate(db, migrations);
  sqlite.execSync('PRAGMA foreign_keys = ON;');
}
