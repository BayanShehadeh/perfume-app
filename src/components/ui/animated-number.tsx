import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

import { useTheme } from '@/theme';

export type AnimatedNumberProps = {
  /** A whole number, such as cents. */
  value: number;
  format: (value: number) => string;
};

/** Counts from the old value to the new one — SPEC §7.5. Use it inside `Text`. */
export function AnimatedNumber({ value, format }: AnimatedNumberProps) {
  const { durations } = useTheme();
  const reducedMotion = useReducedMotion();
  const [shown, setShown] = useState(value);
  // A new change continues from the number on the screen.
  const current = useRef(value);

  useEffect(() => {
    const from = current.current;
    if (from === value) return;

    let start: number | undefined;
    let frame = requestAnimationFrame(function step(now) {
      start ??= now;
      const progress = reducedMotion ? 1 : Math.min((now - start) / durations.slow, 1);
      const eased = 1 - (1 - progress) ** 3;
      current.current = Math.round(from + (value - from) * eased);
      setShown(current.current);
      if (progress < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value, reducedMotion, durations]);

  return format(reducedMotion ? value : shown);
}
