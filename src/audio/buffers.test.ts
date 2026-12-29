import { describe, expect, test } from 'vitest';
import { crackle, MOVEMENT_RATE, movementLoop, noiseLoop, swellLoop, tap, tapLoop, type Samples } from './buffers.ts';
import { createRandom } from './random.ts';

const peak = (samples: Samples) => samples.reduce((max, v) => Math.max(max, Math.abs(v)), 0);
const rms = (samples: Samples) => Math.sqrt(samples.reduce((sum, v) => sum + v * v, 0) / samples.length);
const largestStep = (samples: Samples) => {
  let step = 0;
  for (let i = 1; i < samples.length; i++) step = Math.max(step, Math.abs(samples[i] - samples[i - 1]));
  return step;
};
const joinStep = (samples: Samples) => Math.abs(samples[0] - samples[samples.length - 1]);

const loops = {
  pink: noiseLoop('pink', 2, createRandom(1)),
  brown: noiseLoop('brown', 2, createRandom(2)),
  taps: tapLoop(2, 60, createRandom(5)),
  movement: movementLoop(20, 0.3, 1.6, createRandom(4)),
  swell: swellLoop(60, createRandom(6)),
};

describe.each(Object.entries(loops))('%s loop', (_name, samples) => {
  test('contains only finite numbers', () => expect(samples.every(Number.isFinite)).toBe(true));
  test('joins its end to its start without a jump', () =>
    expect(joinStep(samples)).toBeLessThanOrEqual(largestStep(samples)));
});

test('noise is scaled to a peak of 0.9', () => {
  for (const samples of [loops.pink, loops.brown]) expect(peak(samples)).toBeCloseTo(0.9, 5);
});

test('every random draw of rain taps is about equally loud', () => {
  const levels = Array.from({ length: 12 }, (_, seed) => rms(tapLoop(20, 60, createRandom(seed))));
  expect(Math.max(...levels) / Math.min(...levels)).toBeLessThan(1.25);
});

test('the noise blend keeps a steady loudness', () => {
  const ratio = rms(loops.pink.slice(0, 24000)) / rms(loops.pink.slice(24000));
  expect(ratio).toBeGreaterThan(0.8);
  expect(ratio).toBeLessThan(1.25);
});

test('movement stays between -1 and 1 and starts at 0', () => {
  expect(peak(loops.movement)).toBeLessThanOrEqual(1);
  expect(loops.movement[0]).toBe(0);
});

test('swell stays between 0 and 1, and its waves are well apart', () => {
  for (let seed = 0; seed < 20; seed++) {
    const samples = swellLoop(120, createRandom(seed));
    expect(samples.length).toBe(120 * MOVEMENT_RATE);
    const rises: number[] = [];
    let valid = true;
    for (let i = 0; i < samples.length; i++) {
      if (!(samples[i] >= 0 && samples[i] <= 1)) valid = false;
      if (samples[i - 1] < 0.3 && samples[i] >= 0.3) rises.push(i);
    }
    expect(valid).toBe(true);
    expect(rises.length).toBeGreaterThanOrEqual(120 / 13 - 1);
    for (let i = 1; i < rises.length; i++) {
      expect(rises[i] - rises[i - 1]).toBeGreaterThan(4 * MOVEMENT_RATE);
    }
  }
});

test.each([['crackle', crackle], ['rain tap', tap]])('a %s peaks at 1, fades in, and ends in silence', (_name, make) => {
  for (let seed = 0; seed < 20; seed++) {
    const samples = make(createRandom(seed));
    expect(peak(samples)).toBeCloseTo(1, 5);
    expect(Math.abs(samples[0])).toBe(0);
    expect(Math.abs(samples[samples.length - 1])).toBeLessThan(0.01);
  }
});

test('the same seed gives the same sound, another seed does not', () => {
  expect(crackle(createRandom(7))).toEqual(crackle(createRandom(7)));
  expect(crackle(createRandom(7))).not.toEqual(crackle(createRandom(8)));
});
