import { useState } from 'react';

/** Runs a save and remembers whether it failed, so the screen can say so and stay open. */
export function useSave() {
  const [failed, setFailed] = useState(false);

  const save = (action: () => void) => {
    setFailed(false);
    try {
      action();
    } catch (error) {
      // TODO(M9): report to Sentry.
      console.error('Failed to save', error);
      setFailed(true);
    }
  };

  return { failed, save };
}
