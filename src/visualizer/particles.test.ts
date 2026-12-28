import { expect, test } from 'vitest';
import { changeLayer } from '../state/mix.ts';
import { DEFAULT_MIX } from '../state/presets.ts';
import { emberAt, layerLevel, presence, streakAt } from './particles.ts';

const MOMENTS = Array.from({ length: 400 }, (_, i) => i * 0.05);

test('streaks fall and embers rise, without jumping between two frames', () => {
  for (const [at, direction] of [
    [streakAt, 1],
    [emberAt, -1],
  ] as const) {
    let restarts = 0;
    for (const time of MOMENTS) {
      const move = (at(3, time + 0.01).y - at(3, time).y) * direction;
      if (move < 0) restarts++;
      else expect(move).toBeLessThan(0.02);
    }
    expect(restarts).toBeLessThan(MOMENTS.length / 20);
  }
});

test('particles start and end out of sight', () => {
  for (const time of MOMENTS) {
    const streak = streakAt(5, time);
    expect(streak.y).toBeGreaterThanOrEqual(-0.1);
    expect(streak.y).toBeLessThanOrEqual(1.1);
    const ember = emberAt(5, time);
    expect(ember.alpha).toBeGreaterThanOrEqual(0);
    expect(ember.alpha).toBeLessThanOrEqual(1);
  }
});

test('particles spread over the whole width', () => {
  const xs = Array.from({ length: 200 }, (_, i) => streakAt(i, 0).x);
  for (const quarter of [0, 0.25, 0.5, 0.75]) {
    const inside = xs.filter((x) => x >= quarter && x < quarter + 0.25).length;
    expect(inside).toBeGreaterThan(30);
  }
});

test('particles appear one by one as the level rises', () => {
  const visible = (level: number) =>
    Array.from({ length: 10 }, (_, i) => presence(i, 10, level)).filter((alpha) => alpha > 0).length;
  expect([0, 0.1, 0.5, 1].map(visible)).toEqual([0, 1, 5, 10]);
  expect(presence(5, 10, 0.55)).toBeCloseTo(0.5);
});

test('a layer shows as loudly as it sounds, and not at all when muted', () => {
  expect(layerLevel(DEFAULT_MIX, 'rain', false)).toBeCloseTo(0.48);
  expect(layerLevel(DEFAULT_MIX, 'crackle', false)).toBe(0);
  expect(layerLevel(DEFAULT_MIX, 'rain', true)).toBe(0);
  expect(layerLevel(changeLayer(DEFAULT_MIX, 'rain', { muted: true }), 'rain', false)).toBe(0);
});
