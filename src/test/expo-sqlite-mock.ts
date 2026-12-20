import Database from 'better-sqlite3';

type Listener = (event: { tableName: string }) => void;
const listeners = new Set<Listener>();

/** Tests only: the part of expo-sqlite that Drizzle uses, backed by a real in-memory SQLite. */
export function openDatabaseSync() {
  const sqlite = new Database(':memory:');

  return {
    execSync: (source: string) => void sqlite.exec(source),
    prepareSync(source: string) {
      const statement = sqlite.prepare(source);
      return {
        executeSync(params: unknown[]) {
          if (statement.reader) {
            const rows = statement.all(...params);
            return { changes: 0, lastInsertRowId: 0, getAllSync: () => rows };
          }
          const { changes, lastInsertRowid } = statement.run(...params);
          const tableName = /^(?:insert into|update|delete from) "(\w+)"/i.exec(source)?.[1];
          // Like the native module, listeners hear about a change after the current call stack.
          if (tableName) setTimeout(() => listeners.forEach((notify) => notify({ tableName })));
          return { changes, lastInsertRowId: Number(lastInsertRowid), getAllSync: () => [] };
        },
        executeForRawResultSync(params: unknown[]) {
          const rows = statement.raw().all(...params);
          return { getAllSync: () => rows, getFirstSync: () => rows[0] ?? null };
        },
      };
    },
  };
}

export function addDatabaseChangeListener(listener: Listener) {
  listeners.add(listener);
  return { remove: () => listeners.delete(listener) };
}
