import type { Random } from '../random.ts';

export interface CrackleEvent {
  /** Seconds after the start of the flurry. */
  offset: number;
  level: number;
}

/** Seconds until the next flurry: random, 0.5 on average. */
export function flurryGap(random: Random): number {
  return -Math.log(1 - random()) * 0.5;
}

/** A small group of crackles. Most groups are short and quiet. */
export function createFlurry(random: Random): CrackleEvent[] {
  const count = 1 + Math.floor(6 * random() ** 2);
  const loudness = 0.15 + 0.85 * random() ** 3;
  const events: CrackleEvent[] = [];
  let offset = 0;
  for (let i = 0; i < count; i++) {
    events.push({ offset, level: loudness * (0.3 + 0.7 * random()) });
    offset += 0.01 + 0.09 * random();
  }
  return events;
}
