import { useState } from 'react';

/** Runs a save and remembers whether it failed, so the screen can say so and stay open. */
export function useSave() {
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const save = async (action: () => void | Promise<void>) => {
    setFailed(false);
    setSaving(true);
    try {
      await action();
    } catch (error) {
      // TODO(M9): report to Sentry.
      console.error('Failed to save', error);
      setFailed(true);
    } finally {
      setSaving(false);
    }
  };

  return { saving, failed, save };
}
