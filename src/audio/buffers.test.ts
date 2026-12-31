import { describe, expect, test } from 'vitest';
import { loopJoin, peak, rms } from '../audition/analysis.ts';
import { BURST_RATE, CHIRP_RATE, burst, chirp, chirpLoop, dropLoop, emberLoop, MOVEMENT_RATE, KNOCK_RATE, knock, leafLoop, movementLoop, noiseLoop, pop, swellLoop, trackLoop } from './buffers.ts';
import { createRandom } from './random.ts';

const crickets = chirpLoop(20, createRandom(7));
const rain = dropLoop(2, 430, createRandom(5));
const fire = emberLoop(5, 9, createRandom(9));
const breeze = leafLoop(20, 7.9, createRandom(10));
const waves = swellLoop(60, createRandom(6));

const loops = {
  pink: noiseLoop('pink', 2, createRandom(1)),
  brown: noiseLoop('brown', 2, createRandom(2)),
  dropsLeft: rain.left,
  dropsRight: rain.right,
  embersLeft: fire.left,
  embersRight: fire.right,
  movement: movementLoop(20, 0.3, 1.6, createRandom(4)),
  swellLeft: waves.left,
  swellRight: waves.right,
  chirpsLeft: crickets.left,
  chirpsRight: crickets.right,
  knocks: trackLoop(20, createRandom(8)),
  leavesLeft: breeze.left,
  leavesRight: breeze.right,
};

describe.each(Object.entries(loops))('%s loop', (_name, samples) => {
  test('contains only finite numbers', () => expect(samples.every(Number.isFinite)).toBe(true));
  test('joins its end to its start without a jump', () => {
    const { jump, largestInside } = loopJoin(samples);
    expect(jump).toBeLessThanOrEqual(largestInside);
  });
});

test('noise is scaled to a peak of 0.9', () => {
  for (const samples of [loops.pink, loops.brown]) expect(peak(samples)).toBeCloseTo(0.9, 5);
});

test('every random draw of rain is about equally loud, in both ears', () => {
  const levels = Array.from({ length: 12 }, (_, seed) => dropLoop(10, 430, createRandom(seed))).flatMap(
    ({ left, right }) => [rms(left), rms(right)],
  );
  expect(Math.max(...levels) / Math.min(...levels)).toBeLessThan(1.25);
});

test('the breeze never stops or surges, in either ear, also across the loop join', () => {
  for (let seed = 0; seed < 3; seed++) {
    for (const samples of Object.values(leafLoop(20, 7.9, createRandom(seed)))) {
      const seconds = Array.from({ length: 20 }, (_, i) => rms(samples.slice(i * BURST_RATE, (i + 1) * BURST_RATE)));
      expect(Math.max(...seconds) / Math.min(...seconds)).toBeLessThan(3);
    }
  }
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

test('waves stay between 0 and 1, are well apart, and never jump, in either ear', () => {
  for (let seed = 0; seed < 20; seed++) {
    for (const samples of Object.values(swellLoop(120, createRandom(seed)))) {
      expect(samples.length).toBe(120 * MOVEMENT_RATE);
      const rises: number[] = [];
      let lowest = 0;
      let highest = 0;
      let largestStep = 0;
      for (let i = 1; i < samples.length; i++) {
        lowest = Math.min(lowest, samples[i]);
        highest = Math.max(highest, samples[i]);
        largestStep = Math.max(largestStep, Math.abs(samples[i] - samples[i - 1]));
        if (samples[i - 1] < 0.5 && samples[i] >= 0.5) rises.push(i);
      }
      expect(lowest).toBeGreaterThanOrEqual(0);
      expect(highest).toBeLessThanOrEqual(1);
      expect(largestStep * MOVEMENT_RATE).toBeLessThan(1.5); // no wave rises in less than about a second
      expect(rises.length).toBeGreaterThanOrEqual(120 / 16 - 1);
      for (let i = 1; i < rises.length; i++) {
        expect(rises[i] - rises[i - 1]).toBeGreaterThan(6 * MOVEMENT_RATE);
      }
    }
  }
});

test('a chirp stays below 1.05, and starts and ends in silence', () => {
  for (let seed = 0; seed < 50; seed++) {
    const samples = chirp(1, createRandom(seed));
    expect(samples.every(Number.isFinite)).toBe(true);
    expect(peak(samples)).toBeGreaterThan(0.85);
    expect(peak(samples)).toBeLessThan(1.05);
    expect(Math.abs(samples[0])).toBe(0);
    expect(samples[samples.length - 1]).toBe(0);
  }
});

test('crickets take turns without overlapping, also across the loop join', () => {
  for (let seed = 0; seed < 5; seed++) {
    const { left, right } = chirpLoop(120, createRandom(seed));
    const chirps: { start: number; left: number; right: number }[] = [];
    let lastSound = -Infinity;
    for (let i = 0; i < left.length * 2; i++) {
      const l = Math.abs(left[i % left.length]);
      const r = Math.abs(right[i % left.length]);
      if (Math.max(l, r) < 0.2) continue;
      if (i - lastSound > 0.1 * CHIRP_RATE) chirps.push({ start: i / CHIRP_RATE, left: 0, right: 0 });
      lastSound = i;
      const current = chirps[chirps.length - 1];
      current.left = Math.max(current.left, l);
      current.right = Math.max(current.right, r);
    }
    const gaps = chirps.slice(1).map(({ start }, i) => start - chirps[i].start);
    expect(Math.min(...gaps)).toBeGreaterThan(0.44);
    expect(Math.max(...gaps)).toBeLessThan(6);

    // One pass only, without the last turn, which the end of the loop may cut short.
    const turns: { place: string; chirps: number }[] = [];
    for (const c of chirps.filter(({ start }) => start < 120)) {
      const place = c.left > 2 * c.right ? 'left' : c.right > 2 * c.left ? 'right' : 'middle';
      if (turns.at(-1)?.place !== place) turns.push({ place, chirps: 0 });
      turns[turns.length - 1].chirps++;
    }
    const lengths = turns.slice(0, -1).map((turn) => turn.chirps);
    expect(Math.min(...lengths)).toBeGreaterThanOrEqual(3);
    expect(Math.max(...lengths)).toBeLessThanOrEqual(10);
    for (const place of ['left', 'middle', 'right']) {
      expect(turns.filter((turn) => turn.place === place).length).toBeGreaterThanOrEqual(3);
    }
  }
});

const heavyKnock = (random: () => number) => knock(1, random);

test('a knock peaks at 1, fades in, and ends in silence', () => {
  for (let seed = 0; seed < 20; seed++) {
    const samples = heavyKnock(createRandom(seed));
    expect(peak(samples)).toBeCloseTo(1, 5);
    expect(Math.abs(samples[0])).toBe(0);
    expect(Math.abs(samples[samples.length - 1])).toBeLessThan(0.01);
  }
});

test('a pop starts and ends in silence, in both ears', () => {
  for (let seed = 0; seed < 20; seed++) {
    for (const samples of Object.values(pop(createRandom(seed)))) {
      expect(samples.every(Number.isFinite)).toBe(true);
      expect(peak(samples)).toBeGreaterThan(0.1);
      expect(samples[0]).toBe(0);
      expect(samples[samples.length - 1]).toBe(0);
    }
  }
});

test('a burst starts and ends in silence, at any pitch and length', () => {
  for (const frequency of [270, 900, 2200]) {
    for (const decay of [0.002, 0.05]) {
      const samples = burst({ frequency, q: 1.6, attack: 0.001, decay }, createRandom(1));
      expect(samples.every(Number.isFinite)).toBe(true);
      expect(peak(samples)).toBeGreaterThan(0.05);
      expect(Math.abs(samples[0])).toBe(0);
      expect(Math.abs(samples[samples.length - 1])).toBe(0);
    }
  }
});

test('strong train knocks are evenly spaced, with short pauses, also across the loop join', () => {
  for (let seed = 0; seed < 5; seed++) {
    const samples = trackLoop(120, createRandom(seed));
    const joints: number[] = [];
    let lastJoint = -Infinity;
    for (let i = 0; i < samples.length * 2; i++) {
      // Loud enough to leave out the faint pair, which reaches 0.35.
      if (Math.abs(samples[i % samples.length]) < 0.37 || i - lastJoint < KNOCK_RATE) continue;
      joints.push(i / KNOCK_RATE);
      lastJoint = i;
    }
    const gaps = joints.slice(1).map((joint, i) => joint - joints[i]);
    expect(Math.min(...gaps)).toBeGreaterThan(1.7);
    expect(Math.max(...gaps)).toBeLessThan(4.4);
    const pauses = gaps.filter((gap) => gap > 2.75).length;
    expect(pauses).toBeGreaterThanOrEqual(8);
    expect(pauses).toBeLessThan(gaps.length / 4);
    expect(peak(samples)).toBeLessThan(1.05);
  }
});

test('the same seed gives the same sound, another seed does not', () => {
  expect(pop(createRandom(7))).toEqual(pop(createRandom(7)));
  expect(pop(createRandom(7))).not.toEqual(pop(createRandom(8)));
});
