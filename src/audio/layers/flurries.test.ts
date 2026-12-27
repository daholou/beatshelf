import { expect, test } from 'vitest';
import { createRandom } from '../random.ts';
import { createFlurry, flurryGap } from './flurries.ts';

const random = createRandom(1);
const flurries = Array.from({ length: 5000 }, () => createFlurry(random));

test('gaps are positive and average half a second', () => {
  const gaps = Array.from({ length: 20000 }, () => flurryGap(random));
  expect(gaps.every((gap) => gap >= 0 && Number.isFinite(gap))).toBe(true);
  expect(gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length).toBeCloseTo(0.5, 1);
});

test('a flurry has 1 to 6 crackles', () => {
  const sizes = flurries.map((flurry) => flurry.length);
  expect(Math.min(...sizes)).toBe(1);
  expect(Math.max(...sizes)).toBe(6);
});

test('crackles stay within level 0..1 and are 10 to 100 ms apart', () => {
  for (const flurry of flurries) {
    flurry.forEach(({ level, offset }, i) => {
      expect(level).toBeGreaterThan(0);
      expect(level).toBeLessThanOrEqual(1);
      if (i === 0) return;
      const gap = offset - flurry[i - 1].offset;
      expect(gap).toBeGreaterThanOrEqual(0.0099);
      expect(gap).toBeLessThanOrEqual(0.1001);
    });
  }
});
