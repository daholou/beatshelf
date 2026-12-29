import type { Random } from './random.ts';
import type { SharedBuffers } from './types.ts';

export type Samples = Float32Array<ArrayBuffer>;

export const SAMPLE_RATE = 48000;
/** Movement changes slowly, so it needs far fewer samples per second. */
export const MOVEMENT_RATE = 8000;

const PEAK = 0.9;

function peakOf(samples: Samples): number {
  let peak = 0;
  for (const value of samples) peak = Math.max(peak, Math.abs(value));
  return peak;
}

function scaleToPeak(samples: Samples, target: number): Samples {
  const factor = target / (peakOf(samples) || 1);
  return samples.map((value) => value * factor);
}

function rawNoise(color: 'pink' | 'brown', length: number, random: Random): Samples {
  const out = new Float32Array(length);
  const settle = 20000; // discard the start, while the filters below settle
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  let last = 0;
  for (let i = -settle; i < length; i++) {
    const white = random() * 2 - 1;
    let value: number;
    if (color === 'pink') {
      // Paul Kellet's filter: white noise with less energy towards high frequencies.
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      value = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      b6 = white * 0.115926;
    } else {
      last = (last + 0.02 * white) / 1.02;
      value = last;
    }
    if (i >= 0) out[i] = value;
  }
  return out;
}

/** Noise that loops without an audible join: extra noise past the end is blended into the start. */
export function noiseLoop(color: 'pink' | 'brown', seconds: number, random: Random): Samples {
  const length = Math.round(seconds * SAMPLE_RATE);
  const blend = Math.round(0.5 * SAMPLE_RATE);
  const source = rawNoise(color, length + blend, random);
  const out = source.slice(0, length);
  for (let i = 0; i < blend; i++) {
    const angle = ((i / blend) * Math.PI) / 2;
    out[i] = source[length + i] * Math.cos(angle) + source[i] * Math.sin(angle);
  }
  return scaleToPeak(out, PEAK);
}

/** One rain tap: a tiny, dull burst of noise. It has no pitch, so it doesn't sound like a dripping pipe. */
export function tap(random: Random): Samples {
  const smoothing = (frequency: number) => 1 - Math.exp((-2 * Math.PI * frequency) / SAMPLE_RATE);
  const dull = smoothing(900 * (2200 / 900) ** random());
  const deep = smoothing(250);
  const decay = 0.002 + random() * 0.005;
  const out = new Float32Array(Math.floor(decay * 8 * SAMPLE_RATE));
  let once = 0;
  let twice = 0;
  let thump = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / SAMPLE_RATE;
    const burst = (random() * 2 - 1) * (1 - Math.exp(-t / 0.0008)) * Math.exp(-t / decay);
    once += dull * (burst - once);
    twice += dull * (once - twice);
    thump += deep * (twice - thump);
    out[i] = (twice - thump) * Math.min(1, (out.length - i) / 200); // always end at silence
  }
  return scaleToPeak(out, 1);
}

/**
 * Taps at random times, fairly even in level: a few loud ones would sound like a crackling fire.
 * Taps that run past the end wrap to the start.
 * Not scaled to a peak: one chance overlap would then make all the other taps fainter.
 */
export function tapLoop(seconds: number, perSecond: number, random: Random): Samples {
  const out = new Float32Array(Math.round(seconds * SAMPLE_RATE));
  for (let count = 0; count < seconds * perSecond; count++) {
    const start = Math.floor(random() * out.length);
    const level = 0.4 + 0.6 * random() ** 3;
    tap(random).forEach((value, i) => (out[(start + i) % out.length] += value * level));
  }
  return out;
}

interface Point {
  time: number;
  value: number;
}

/** Glides smoothly from point to point. The first is at 0 seconds and the last at the end. */
function glideThrough(points: readonly Point[]): Samples {
  const seconds = points[points.length - 1].time;
  const out = new Float32Array(Math.round(seconds * MOVEMENT_RATE));
  let index = 0;
  for (let i = 0; i < out.length; i++) {
    const now = i / MOVEMENT_RATE;
    while (points[index + 1].time <= now) index++;
    const from = points[index];
    const to = points[index + 1];
    const progress = (now - from.time) / (to.time - from.time);
    out[i] = from.value + (to.value - from.value) * (0.5 - 0.5 * Math.cos(Math.PI * progress));
  }
  return out;
}

/** Smooth, irregular change between -1 and 1, with a new target every `min`..`max` seconds. */
export function movementLoop(seconds: number, min: number, max: number, random: Random): Samples {
  const points: Point[] = [{ time: 0, value: 0 }];
  let time = min + random() * (max - min);
  while (time <= seconds - min) {
    points.push({ time, value: random() * 2 - 1 });
    time += min + random() * (max - min);
  }
  points.push({ time: seconds, value: 0 });
  return glideThrough(points);
}

/** Ocean waves between 0 and 1, one every 7 to 13 seconds. Each rises faster than it falls. */
export function swellLoop(seconds: number, random: Random): Samples {
  const points: Point[] = [{ time: 0, value: 0 }];
  let start = 0;
  while (start < seconds) {
    let end = start + 7 + random() * 6;
    if (seconds - end < 7) end = seconds; // no room for another wave
    const crest = start + (end - start) * (0.3 + 0.1 * random());
    points.push({ time: crest, value: 0.45 + 0.55 * random() });
    points.push({ time: end, value: end === seconds ? 0 : 0.12 * random() });
    start = end;
  }
  return glideThrough(points);
}

/** One campfire crackle: a tiny burst of noise that rings briefly at a random pitch. */
export function crackle(random: Random): Samples {
  const pitch = 700 * (3200 / 700) ** random();
  const decay = 0.001 + random() * 0.005;
  const omega = (2 * Math.PI * pitch) / SAMPLE_RATE;
  const pole = Math.exp(-omega / (2 * 1.5)); // Q 1.5
  const a1 = 2 * pole * Math.cos(omega);
  const a2 = -pole * pole;
  const out = new Float32Array(Math.floor(decay * 8 * SAMPLE_RATE));
  let previous = 0;
  let beforeThat = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / SAMPLE_RATE;
    const burst = (random() * 2 - 1) * (1 - Math.exp(-t / 0.0003)) * Math.exp(-t / decay);
    const value = burst + a1 * previous + a2 * beforeThat;
    beforeThat = previous;
    previous = value;
    out[i] = value * Math.min(1, (out.length - i) / 200); // always end at silence
  }
  return scaleToPeak(out, 1);
}

function toBuffer(samples: Samples, sampleRate: number): AudioBuffer {
  const buffer = new AudioBuffer({ length: samples.length, sampleRate, numberOfChannels: 1 });
  buffer.copyToChannel(samples, 0);
  return buffer;
}

/** Generates every raw sound. Needs no AudioContext, so it can run before the first user gesture. */
export function createSharedBuffers(random: Random): SharedBuffers {
  return {
    pink: toBuffer(noiseLoop('pink', 10, random), SAMPLE_RATE),
    brown: toBuffer(noiseLoop('brown', 10, random), SAMPLE_RATE),
    taps: toBuffer(tapLoop(20, 60, random), SAMPLE_RATE),
    gust: toBuffer(movementLoop(120, 2, 7, random), MOVEMENT_RATE),
    drift: toBuffer(movementLoop(120, 4, 14, random), MOVEMENT_RATE),
    flicker: toBuffer(movementLoop(60, 0.3, 1.6, random), MOVEMENT_RATE),
    snaps: Array.from({ length: 64 }, () => toBuffer(crackle(random), SAMPLE_RATE)),
    // Last, so that a seed still gives the same sounds above as before.
    swell: toBuffer(swellLoop(120, random), MOVEMENT_RATE),
  };
}
