import type { Random } from './random.ts';
import type { SharedBuffers } from './types.ts';

export type Samples = Float32Array<ArrayBuffer>;

export const SAMPLE_RATE = 48000;
/** Movement changes slowly, so it needs far fewer samples per second. */
export const MOVEMENT_RATE = 8000;
/** Chirps are low and stereo, so a lower rate saves memory. */
export const CHIRP_RATE = 16000;
/** Raindrops, crackles and leaves are dull and stereo, so half the usual rate saves memory. */
export const BURST_RATE = 24000;
/** Train knocks are dull, so a low rate is enough. */
export const KNOCK_RATE = 8000;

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

/** A random value, evenly spread on a logarithmic scale, as we hear pitch and length. */
const between = (low: number, high: number, random: Random) => low * (high / low) ** random();

const fromDecibels = (value: number) => 10 ** (value / 20);

interface Burst {
  frequency: number;
  q: number;
  /** Seconds to fade in, then to die away to about a third. */
  attack: number;
  decay: number;
}

/** Part of a raindrop or a crackle: a tiny burst of noise around one frequency, too rough to have a clear pitch. */
export function burst({ frequency, q, attack, decay }: Burst, random: Random): Samples {
  const out = new Float32Array(Math.ceil((attack + decay * 5) * BURST_RATE));
  const angle = (2 * Math.PI * frequency) / BURST_RATE;
  const alpha = Math.sin(angle) / (2 * q);
  const pass = alpha / (1 + alpha);
  const back1 = (2 * Math.cos(angle)) / (1 + alpha);
  const back2 = (1 - alpha) / (1 + alpha);
  const gain = 1 / Math.sqrt(2 * pass); // equally loud whatever the width
  const attackStep = Math.exp(-1 / (attack * BURST_RATE));
  const decayStep = Math.exp(-1 / (decay * BURST_RATE));
  let missing = 1; // share of the fade-in still to come
  let level = 1;
  let in1 = 0;
  let in2 = 0;
  let out1 = 0;
  let out2 = 0;
  for (let i = 0; i < out.length; i++) {
    const input = (random() * 2 - 1) * (1 - missing) * level;
    const value = pass * (input - in2) + back1 * out1 - back2 * out2;
    in2 = in1;
    in1 = input;
    out2 = out1;
    out1 = value;
    missing *= attackStep;
    level *= decayStep;
    out[i] = value * gain * Math.min(1, (out.length - 1 - i) / 48); // always end at silence
  }
  return out;
}

/**
 * Rain on a window, heard from inside: many soft drops at random times and places on the pane.
 * Drops that run past the end wrap to the start.
 */
export function dropLoop(seconds: number, perSecond: number, random: Random): { left: Samples; right: Samples } {
  const length = Math.round(seconds * BURST_RATE);
  const left = new Float32Array(length);
  const right = new Float32Array(length);
  const add = (out: Samples, start: number, samples: Samples, level: number) => {
    for (let i = 0; i < samples.length; i++) out[(start + i) % length] += samples[i] * level;
  };
  const flutter = movementLoop(seconds, 0.12, 0.9, random);

  for (let count = 0; count < seconds * perSecond; count++) {
    const start = Math.floor(random() * length);
    const bell = (random() + random() + random() - 1.5) * 2; // mostly near 0, rarely beyond ±2
    const swell = flutter[Math.floor((start / BURST_RATE) * MOVEMENT_RATE)];
    const level = fromDecibels(2.5 * bell + 3 * swell);
    const place = random() - 0.5;
    const tick = { frequency: between(900, 2200, random), q: 0.85, attack: 0.0004, decay: 0.0035 * (0.5 + random()) };
    // Separate noise in each ear makes the pane sound wide.
    add(left, start, burst(tick, random), level * Math.sqrt((1 - place) / 2));
    add(right, start, burst(tick, random), level * Math.sqrt((1 + place) / 2));
    if (random() < 0.16) {
      const knock = burst({ frequency: between(270, 560, random), q: 1.6, attack: 0.001, decay: 0.02 + random() * 0.03 }, random);
      add(left, start, knock, level * 0.32 * (1 - place * 0.4));
      add(right, start, knock, level * 0.32 * (1 + place * 0.4));
    }
  }
  return { left, right };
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

/**
 * Slow ocean waves between 0 (quiet water) and 1 (the biggest wave), one every 7.5 to 16 seconds, as each ear
 * hears them. A wave breaks along the beach, so it comes sooner and a little stronger in one ear.
 */
export function swellLoop(seconds: number, random: Random): Stereo {
  const vary = (value: number, by: number) => value * (1 - by + 2 * by * random());
  const left: Point[] = [{ time: 0, value: 0 }];
  const right: Point[] = [{ time: 0, value: 0 }];
  let start = 0;
  while (start < seconds) {
    let end = start + 7.5 + 8.5 * random();
    if (seconds - end < 7.5) end = seconds; // no room for another wave
    const rise = vary(3, 0.2);
    const crest = vary(1.2, 0.3);
    const fall = vary(4, 0.15);
    const fit = Math.min(1, (end - start - 1) / (rise + crest + fall)); // shorten a wave that would reach the next one
    const height = 0.7 + 0.3 * random();
    const side = random() * 2 - 1;
    const stir = 0.1 + 0.25 * random();
    const rest = start === 0 ? 0 : 0.08 * random();
    const add = (points: Point[], near: number) => {
      const from = start + 0.45 - 0.4 * near;
      const top = from + rise * fit;
      const drop = top + crest * fit;
      const calm = drop + fall * fit;
      const peak = Math.min(1, height * (1 + 0.13 * near));
      points.push({ time: from, value: rest });
      points.push({ time: top, value: peak * 0.94 });
      points.push({ time: (top + drop) / 2, value: peak * 0.98 });
      points.push({ time: drop, value: peak * 0.9 });
      points.push({ time: calm, value: rest });
      // The water stirs a little during a long calm.
      if (end - calm > 1.6) points.push({ time: (calm + end) / 2, value: stir });
      if (end === seconds) points.push({ time: end, value: 0 });
    };
    add(left, -side);
    add(right, side);
    start = end;
  }
  return { left: glideThrough(left), right: glideThrough(right) };
}

/** A filter that rings briefly around one pitch. `omega` is that pitch in radians per sample. */
function resonator(omega: number): (input: number) => number {
  const pole = Math.exp(-omega / (2 * 1.5)); // Q 1.5: low enough not to ring like a drum
  const a1 = 2 * pole * Math.cos(omega);
  const a2 = -pole * pole;
  let previous = 0;
  let beforeThat = 0;
  return (input) => {
    const value = input + a1 * previous + a2 * beforeThat;
    beforeThat = previous;
    previous = value;
    return value;
  };
}

interface Stereo {
  left: Samples;
  right: Samples;
}

/** Adds a crackle somewhere between left and right: a little louder and sooner in the nearer ear. */
function placeCrackle({ left, right }: Stereo, start: number, crackle: Samples, level: number, random: Random): void {
  const side = random() * 2 - 1;
  const add = (out: Samples, delay: number, gain: number) => {
    for (let i = 0; i < crackle.length; i++) out[(start + delay + i) % out.length] += crackle[i] * gain;
  };
  add(left, Math.round(Math.max(0, side) * 7), level * fromDecibels(-3 * side));
  add(right, Math.round(Math.max(0, -side) * 7), level * fromDecibels(3 * side));
}

function crackle(random: Random): Samples {
  const frequency = between(1400, 5000, random);
  return burst({ frequency, q: 0.5, attack: 0.0001, decay: between(0.001, 0.007, random) }, random);
}

/**
 * The faint, constant ticking of a fire. There are too many ticks to schedule one by one without wasting battery.
 * Ticks that run past the end wrap to the start.
 */
export function emberLoop(seconds: number, perSecond: number, random: Random): Stereo {
  const length = Math.round(seconds * BURST_RATE);
  const out = { left: new Float32Array(length), right: new Float32Array(length) };
  for (let count = 0; count < seconds * perSecond; count++) {
    const start = Math.floor(random() * length);
    placeCrackle(out, start, crackle(random), fromDecibels(12 * random() ** 1.4 - 22), random);
  }
  return out;
}

/** A crackle loud enough to stand out, with a small thump under it. */
export function pop(random: Random): Stereo {
  const length = Math.ceil(0.07 * BURST_RATE);
  const out = { left: new Float32Array(length), right: new Float32Array(length) };
  const thump = burst({ frequency: between(220, 700, random), q: 0.8, attack: 0.0004, decay: 0.006 }, random);
  const snap = crackle(random);
  const mixed = new Float32Array(Math.max(thump.length, snap.length));
  snap.forEach((value, i) => (mixed[i] += value));
  thump.forEach((value, i) => (mixed[i] += value * 0.3));
  placeCrackle(out, 0, mixed, 1, random);
  return out;
}

/** White noise in stereo, half of it shared by both ears, so that a swish is wide but still one thing. */
function stereoNoise(length: number, random: Random): Stereo {
  const left = new Float32Array(length);
  const right = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const shared = random() - 0.5;
    left[i] = 1.4 * (shared + random() - 0.5);
    right[i] = 1.4 * (shared + random() - 0.5);
  }
  return { left, right };
}

/** A swish changes slowly, so its filter and level are worked out once per this many samples. */
const SWISH_STEP = 32;

/**
 * One palm frond moving in the breeze: noise that swells and dies away, with no sharp start, brighter as it
 * gets louder. Its leaflets flutter irregularly. The noise is only read from, starting at a random place.
 */
export function swish(noise: Stereo, random: Random): Stereo {
  const steps = Math.round((between(1.5, 3.8, random) * BURST_RATE) / SWISH_STEP);
  const crest = 0.3 + 0.2 * random();
  const pitch = between(1300, 3600, random);
  const flutterRate = between(2.1, 5.3, random);
  const tunings = new Float64Array(steps);
  const levels = new Float64Array(steps + 1); // the last one stays at 0
  let from = random();
  let to = random();
  let progress = 0;
  let pace = flutterRate;
  for (let step = 0; step < steps; step++) {
    const time = step / steps;
    const swell = 0.5 - 0.5 * Math.cos(Math.PI * (time < crest ? time / crest : (1 - time) / (1 - crest)));
    const frequency = pitch * (0.55 + 0.45 * swell);
    tunings[step] = Math.tan((Math.PI * frequency) / BURST_RATE);
    const flutter = from + (to - from) * (0.5 - 0.5 * Math.cos(Math.PI * progress));
    levels[step] = (swell ** 1.3 / Math.sqrt(frequency / 2000)) * (1 - 0.4 * flutter);
    progress += (pace * SWISH_STEP) / BURST_RATE;
    if (progress >= 1) {
      progress = 0;
      from = to;
      to = random();
      pace = flutterRate * (0.6 + 0.8 * random());
    }
  }

  const offset = Math.floor(random() * noise.left.length);
  const shape = (input: Samples): Samples => {
    const out = new Float32Array(steps * SWISH_STEP);
    // A bandpass whose frequency can move while it runs (a state-variable filter, Q 0.7).
    const damping = 1 / 0.7;
    let state1 = 0;
    let state2 = 0;
    let read = offset;
    for (let step = 0; step < steps; step++) {
      const g = tunings[step];
      const pass = 1 / (1 + g * (g + damping));
      const change = (levels[step + 1] - levels[step]) / SWISH_STEP;
      let level = levels[step];
      const end = (step + 1) * SWISH_STEP;
      for (let i = end - SWISH_STEP; i < end; i++) {
        const band = pass * (state1 + g * (input[read] - state2));
        const low = state2 + g * band;
        state1 = 2 * band - state1;
        state2 = 2 * low - state2;
        out[i] = band * level;
        level += change;
        if (++read === input.length) read = 0;
      }
    }
    return out;
  };
  return { left: shape(noise.left), right: shape(noise.right) };
}

/**
 * A light breeze in palm leaves: many soft swishes that overlap, so that none stands out as a beat.
 * They are evenly spread but never regular, or the breeze would come and go like waves on a shore.
 * Swishes that run past the end wrap to the start.
 */
export function leafLoop(seconds: number, perSecond: number, random: Random): Stereo {
  const length = Math.round(seconds * BURST_RATE);
  const out = { left: new Float32Array(length), right: new Float32Array(length) };
  const noise = stereoNoise(12 * BURST_RATE, random);
  const add = (channel: Samples, start: number, samples: Samples, level: number) => {
    for (let i = 0, at = start % length; i < samples.length; i++) {
      channel[at] += samples[i] * level;
      if (++at === length) at = 0;
    }
  };
  for (let count = 0; count < seconds * perSecond; count++) {
    const start = Math.floor(((count + 1.5 * random()) / perSecond) * BURST_RATE);
    const level = -7 * random();
    const side = random() * 2 - 1;
    const { left, right } = swish(noise, random);
    add(out.left, start, left, fromDecibels(level - 4 * side));
    add(out.right, start, right, fromDecibels(level + 4 * side));
  }
  return out;
}

/** The pulses of a snowy tree cricket, averaged over 37 chirps of a recording: 2, then 3, then 3. */
const CHIRP_PULSES = [
  { start: 0, length: 0.0175, level: 0.8 },
  { start: 0.0245, length: 0.023, level: 0.92 },
  { start: 0.06, length: 0.0185, level: 0.9 },
  { start: 0.085, length: 0.02, level: 0.95 },
  { start: 0.11, length: 0.0235, level: 1 },
  { start: 0.147, length: 0.0195, level: 0.96 },
  { start: 0.172, length: 0.02, level: 1 },
  { start: 0.1965, length: 0.024, level: 0.99 },
];

/**
 * One chirp of a snowy tree cricket: low, soft and almost a pure tone. Now and then the last group is missing.
 * A lower `speed` makes another cricket, slower and lower, and a higher one the opposite.
 */
export function chirp(speed: number, random: Random): Samples {
  const pulses = random() < 0.05 ? CHIRP_PULSES.slice(0, 5) : CHIRP_PULSES;
  const out = new Float32Array(Math.round((0.225 / speed) * CHIRP_RATE));
  for (const pulse of pulses) {
    const start = Math.round(((pulse.start + 0.0015 * random()) / speed) * CHIRP_RATE);
    const length = Math.round(((pulse.length * (0.95 + 0.1 * random())) / speed) * CHIRP_RATE);
    const level = pulse.level * (0.92 + 0.08 * random());
    const pitch = speed * (2215 + 10 * (random() - 0.5));
    let phase = 2 * Math.PI * random();
    for (let i = 0; i < length; i++) {
      const progress = i / length;
      phase += (2 * Math.PI * (pitch - speed * 120 * progress)) / CHIRP_RATE; // each pulse slides down a little
      const tone = Math.sin(phase) + 0.03 * Math.sin(2 * phase) + 0.015 * Math.sin(3 * phase);
      out[start + i] = level * Math.sin(Math.PI * progress ** 0.85) * tone;
    }
  }
  return out;
}

/** Adds very faint, scattered echoes, as from leaves. They wrap, so a loop stays seamless. */
function outdoors(samples: Samples, random: Random): Samples {
  const out = samples.slice();
  for (let echo = 0; echo < 12; echo++) {
    const delay = 0.005 + 0.25 * random() ** 2;
    const gain = (random() < 0.5 ? -0.07 : 0.07) * Math.exp(-delay / 0.04);
    const shift = Math.round(delay * CHIRP_RATE);
    for (let i = 0; i < out.length; i++) {
      out[i] += gain * samples[i < shift ? i - shift + out.length : i - shift];
    }
  }
  return out;
}

interface Cricket {
  /** Changes both the pitch and the pace, so that each cricket is recognizable. */
  speed: number;
  level: number;
  /** -1 (left) .. 1 (right) */
  pan: number;
}

const CRICKETS: readonly Cricket[] = [
  { speed: 1, level: 1, pan: 0 },
  { speed: 0.93, level: 0.6, pan: -0.7 },
  { speed: 1.07, level: 0.5, pan: 0.7 },
];

/**
 * Three snowy tree crickets, in stereo. Any of them calls with 6 to 10 slightly uneven chirps.
 * Then up to two others reply in a random order, and another one calls.
 * They never overlap: that makes a rough clash.
 */
export function chirpLoop(seconds: number, random: Random): { left: Samples; right: Samples } {
  const left = new Float32Array(Math.round(seconds * CHIRP_RATE));
  const right = new Float32Array(left.length);
  let time = 0;
  const sing = ({ speed, level, pan }: Cricket, chirps: number) => {
    const angle = ((pan + 1) * Math.PI) / 4;
    // Stop early enough that the last chirp and the first don't run together across the join.
    for (let count = 0; count < chirps && time < seconds - 0.5; count++) {
      const start = Math.floor(time * CHIRP_RATE);
      chirp(speed, random).forEach((value, i) => {
        left[start + i] = value * level * Math.cos(angle);
        right[start + i] = value * level * Math.sin(angle);
      });
      time += (0.564 / speed) * (0.92 + 0.16 * random());
    }
  };
  const rest = (min: number, max: number) => {
    time += min + random() * (max - min);
  };
  let last: Cricket | undefined;
  while (time < seconds - 0.5) {
    // Never the one that sang last: it would seem to go on instead of calling.
    const callers = CRICKETS.filter((cricket) => cricket !== last);
    const caller = callers[Math.floor(random() * callers.length)];
    sing(caller, 6 + Math.floor(5 * random()));
    last = caller;

    const others = CRICKETS.filter((cricket) => cricket !== caller);
    if (random() < 0.5) others.reverse();
    const chance = random();
    const replies = chance < 0.25 ? 0 : chance < 0.75 ? 1 : 2;
    for (const cricket of others.slice(0, replies)) {
      rest(0.4, 1.2);
      sing(cricket, 3 + Math.floor(4 * random()));
      last = cricket;
    }
    if (replies === 0) rest(1.5, 4.5);
    else rest(0.4, 1.2);
  }
  return { left: outdoors(left, random), right: outdoors(right, random) };
}

/** What a knock is made of: a burst of noise around each frequency. Higher parts fade sooner, as through a carriage floor. */
const KNOCK_PARTS = [
  { frequency: 95, level: 0.55, decay: 0.07 },
  { frequency: 170, level: 0.8, decay: 0.05 },
  { frequency: 270, level: 1, decay: 0.04 },
  { frequency: 400, level: 0.6, decay: 0.03 },
  { frequency: 600, level: 0.22, decay: 0.02 },
];

/** One wheel crossing a rail joint: a dull thud with a soft start. A higher `pitch` makes a lighter wheel. */
export function knock(pitch: number, random: Random): Samples {
  const out = new Float32Array(Math.round(0.35 * KNOCK_RATE));
  for (const { frequency, level, decay } of KNOCK_PARTS) {
    const ring = resonator((2 * Math.PI * frequency * pitch * (0.95 + 0.1 * random())) / KNOCK_RATE);
    const part = new Float32Array(out.length);
    for (let i = 0; i < part.length; i++) {
      const t = i / KNOCK_RATE;
      const burst = (random() * 2 - 1) * (1 - Math.exp(-t / 0.006)) * Math.exp(-t / decay);
      part[i] = ring(burst) * Math.min(1, (part.length - 1 - i) / 200); // always end at silence
    }
    scaleToPeak(part, level).forEach((value, i) => (out[i] += value));
  }
  return scaleToPeak(out, 1);
}

/** The wheels that cross each rail joint: a pair, then a faint, deeper pair, as if from the next carriage. */
const WHEELS = [
  { time: 0, pitch: 1.12, level: 0.7 },
  { time: 0.165, pitch: 0.92, level: 1 },
  { time: 1.05, pitch: 0.9, level: 0.25 },
  { time: 1.215, pitch: 0.75, level: 0.35 },
];
/** Average time from one rail joint to the next, in seconds. */
const JOINT_EVERY = 2.2;

/**
 * Wheels crossing rail joints: "ta-dum ... (ta-dum)". The train's speed and the rails' length vary a little.
 * After every 5 to 9 joints, there is a short pause. Knocks that run past the end wrap to the start.
 */
export function trackLoop(seconds: number, random: Random): Samples {
  const untilRest = () => 5 + Math.floor(5 * random());
  const joints: number[] = [];
  let time = 0;
  let left = untilRest();
  while (time < seconds - JOINT_EVERY / 2) {
    joints.push(time);
    const pace = 1 + 0.05 * Math.sin((4 * Math.PI * time) / seconds);
    time += JOINT_EVERY * pace * (0.96 + 0.08 * random());
    if (--left === 0) {
      time += 0.6 + random();
      left = untilRest();
    }
  }
  const fit = seconds / time; // so that the last gap is as long as the others
  const out = new Float32Array(Math.round(seconds * KNOCK_RATE));
  for (const joint of joints) {
    const strength = 0.65 + 0.35 * random();
    for (const wheel of WHEELS) {
      const start = Math.floor((joint * fit + wheel.time * (0.97 + 0.06 * random())) * KNOCK_RATE);
      const level = strength * wheel.level * (0.85 + 0.15 * random());
      knock(wheel.pitch, random).forEach((value, i) => (out[(start + i) % out.length] += value * level));
    }
  }
  return out;
}

function toBuffer(sampleRate: number, ...channels: Samples[]): AudioBuffer {
  const buffer = new AudioBuffer({ length: channels[0].length, sampleRate, numberOfChannels: channels.length });
  channels.forEach((samples, channel) => buffer.copyToChannel(samples, channel));
  return buffer;
}

/** Generates every raw sound. Needs no AudioContext, so it can run before the first user gesture. */
export function createSharedBuffers(random: Random): SharedBuffers {
  const rain = dropLoop(30, 430, random);
  const fire = emberLoop(30, 9, random);
  const buffers = {
    pink: toBuffer(SAMPLE_RATE, noiseLoop('pink', 10, random)),
    brown: toBuffer(SAMPLE_RATE, noiseLoop('brown', 10, random)),
    drops: toBuffer(BURST_RATE, rain.left, rain.right),
    gust: toBuffer(MOVEMENT_RATE, movementLoop(120, 2, 7, random)),
    drift: toBuffer(MOVEMENT_RATE, movementLoop(120, 4, 14, random)),
    embers: toBuffer(BURST_RATE, fire.left, fire.right),
    pops: Array.from({ length: 96 }, () => {
      const { left, right } = pop(random);
      return toBuffer(BURST_RATE, left, right);
    }),
  };
  const waves = swellLoop(120, random);
  const { left, right } = chirpLoop(120, random);
  const chirps = toBuffer(CHIRP_RATE, left, right);
  const knocks = toBuffer(KNOCK_RATE, trackLoop(120, random));
  const breeze = leafLoop(40, 7.9, random);
  const swell = toBuffer(MOVEMENT_RATE, waves.left, waves.right);
  return { ...buffers, swell, chirps, knocks, leaves: toBuffer(BURST_RATE, breeze.left, breeze.right) };
}
