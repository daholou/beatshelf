import type { Random } from '../random.ts';

/** Seconds until the next pop: random, 0.25 on average. */
export function popGap(random: Random): number {
  return -Math.log(1 - random()) * 0.25;
}

/** Most pops are faint and a few are loud. The loudest are held back, so none is startling. */
export function popLevel(random: Random): number {
  const above = -Math.log(1 - random()) * 6;
  const held = above > 5 ? 5 + (above - 5) * 0.4 : above;
  return 10 ** ((Math.min(held, 10) - 10) / 20);
}
