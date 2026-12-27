import { expect, test } from 'vitest';
import { countInvalid, energyShare, loopJoin, peak, rms } from './analysis.ts';

const RATE = 48000;
const sine = (frequency: number, level = 1) =>
  Float32Array.from({ length: RATE }, (_, i) => level * Math.sin((2 * Math.PI * frequency * i) / RATE));

test('peak and rms of a sine', () => {
  expect(peak(sine(440, 0.5))).toBeCloseTo(0.5, 3);
  expect(rms(sine(440, 0.5))).toBeCloseTo(0.5 / Math.SQRT2, 3);
});

test('counts invalid values', () => {
  expect(countInvalid(Float32Array.of(0, NaN, 1, Infinity))).toBe(2);
  expect(countInvalid(sine(100))).toBe(0);
});

test('energy lands in the right frequency range', () => {
  expect(energyShare(sine(1000), RATE, [900, 1100])).toBeGreaterThan(0.99);
  expect(energyShare(sine(1000), RATE, [2000, 4000])).toBeLessThan(0.01);
});

test('energy is split between two equal tones', () => {
  const low = sine(200);
  const both = sine(3000).map((value, i) => value + low[i]);
  expect(energyShare(both, RATE, [100, 300])).toBeCloseTo(0.5, 1);
});

test('silence has no energy anywhere', () =>
  expect(energyShare(new Float32Array(8192), RATE, [20, 20000])).toBe(0));

test('a whole number of cycles loops cleanly, a cut one does not', () => {
  const clean = loopJoin(sine(10));
  expect(clean.jump).toBeLessThanOrEqual(clean.largestInside);
  const cut = loopJoin(sine(10).slice(0, 1200)); // a quarter cycle: ends at the top
  expect(cut.jump).toBeGreaterThan(cut.largestInside);
});
