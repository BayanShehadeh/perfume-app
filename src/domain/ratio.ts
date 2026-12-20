/**
 * Exact fractions for the calculation engine. Floats would turn 1.15 into 1.1499…
 * and round the wrong way, so nothing is rounded until the very last step.
 */
export type Ratio = { n: bigint; d: bigint };

export type RoundingMode = 'up' | 'nearest';

export const ratio = (n: number, d = 1): Ratio => ({ n: BigInt(n), d: BigInt(d) });

export const add = (a: Ratio, b: Ratio): Ratio => ({ n: a.n * b.d + b.n * a.d, d: a.d * b.d });

export const multiply = (a: Ratio, b: Ratio): Ratio => ({ n: a.n * b.n, d: a.d * b.d });

export const toNumber = ({ n, d }: Ratio): number => Number(n) / Number(d);

/** Rounds a non-negative ratio to a multiple of `step`; `nearest` rounds exact halves up. */
export function roundTo({ n, d }: Ratio, step = 1, mode: RoundingMode = 'nearest'): number {
  const divisor = d * BigInt(step);
  const steps = mode === 'up' ? (n + divisor - 1n) / divisor : (2n * n + divisor) / (2n * divisor);
  return Number(steps) * step;
}
