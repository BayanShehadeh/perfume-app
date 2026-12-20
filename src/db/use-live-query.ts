import { addDatabaseChangeListener } from 'expo-sqlite';
import { useEffect, useMemo, useReducer } from 'react';

import type { LiveQuery } from './live-query';

type Result<T> = { data: T; error?: undefined } | { data?: undefined; error: unknown };

/**
 * Reads a query and reads it again when one of its tables changes.
 * Local reads take about a millisecond, so the data is there on the first render
 * and screens need no loading state.
 */
export function useLiveQuery<T>(query: LiveQuery<T>): Result<T> {
  const [version, refresh] = useReducer((count: number) => count + 1, 0);
  const tables = query.tables.join();

  useEffect(() => {
    const watched = new Set(tables.split(','));
    let timer: ReturnType<typeof setTimeout> | undefined;

    const subscription = addDatabaseChangeListener(({ tableName }) => {
      if (!watched.has(tableName)) return;
      // One transaction reports every row it touches; refresh once for all of them.
      clearTimeout(timer);
      timer = setTimeout(refresh);
    });

    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [tables]);

  return useMemo<Result<T>>(() => {
    try {
      return { data: query.run() };
    } catch (error) {
      console.error(`Failed to read ${query.key}`, error);
      return { error };
    }
    // `key` stands for the query and its parameters; `version` forces a new read.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query.key, version]);
}
