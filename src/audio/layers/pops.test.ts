import { expect, test } from 'vitest';
import { createRandom } from '../random.ts';
import { popGap, popLevel } from './pops.ts';

const random = createRandom(1);

test('gaps are positive and average a quarter of a second', () => {
  const gaps = Array.from({ length: 20000 }, () => popGap(random));
  expect(gaps.every((gap) => gap >= 0 && Number.isFinite(gap))).toBe(true);
  expect(gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length).toBeCloseTo(0.25, 1);
});

test('most pops are faint, and none is louder than 1', () => {
  const levels = Array.from({ length: 20000 }, () => popLevel(random)).sort((a, b) => a - b);
  expect(levels[0]).toBeGreaterThan(0.3);
  expect(levels[levels.length / 2]).toBeLessThan(0.6);
  expect(levels[levels.length - 1]).toBeLessThanOrEqual(1);
});
