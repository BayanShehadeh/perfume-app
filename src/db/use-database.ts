import { useCallback, useEffect, useState } from 'react';

import { prepareDatabase } from './client';

type Status = 'loading' | 'ready' | 'error';

/** Runs the migrations on launch; `retry` runs them again after a failure. */
export function useDatabase() {
  const [status, setStatus] = useState<Status>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    prepareDatabase().then(
      () => active && setStatus('ready'),
      (error) => {
        // TODO(M9): report to Sentry.
        console.error('Failed to prepare the database', error);
        if (active) setStatus('error');
      },
    );
    return () => {
      active = false;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setStatus('loading');
    setAttempt((count) => count + 1);
  }, []);

  return { status, retry };
}
