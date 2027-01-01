import type { SharedBuffers } from '../audio/types.ts';
import { createChannelStrip } from '../audio/channelStrip.ts';
import { createLayer, LAYERS } from '../audio/layers/index.ts';
import { createMasterChain } from '../audio/master.ts';
import { createRandom } from '../audio/random.ts';
import { en } from '../i18n/en.ts';
import type { LayerId } from '../state/mix.ts';
import { countInvalid, energyShare, loopJoin, peak } from './analysis.ts';

const RATE = 48000;
const RENDER_SEC = 30;
const MIN_ENERGY_SHARE = 0.8;

/** Where most of each layer's energy should lie, in Hz. */
const EXPECTED_RANGE: Record<LayerId, readonly [number, number]> = {
  rain: [80, 3000],
  brown: [20, 400],
  wind: [80, 2000],
  crackle: [200, 6000],
  drone: [40, 300],
  ocean: [40, 4000],
  train: [50, 800],
  palm: [300, 9000],
  stream: [300, 9000],
};

export interface CheckResult {
  name: string;
  passed: boolean;
  detail: string;
}

const percent = (share: number) => `${Math.round(share * 100)}%`;

export async function runChecks(buffers: SharedBuffers, seed: number): Promise<CheckResult[]> {
  const results: CheckResult[] = [];
  const add = (name: string, passed: boolean, detail: string) => results.push({ name, passed, detail });

  const { pops: _oneShots, ...loops } = buffers;
  for (const [name, buffer] of Object.entries(loops)) {
    const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) => loopJoin(buffer.getChannelData(i)));
    const { jump, largestInside } = channels.reduce((a, b) => (b.jump / b.largestInside > a.jump / a.largestInside ? b : a));
    add(
      `Loop "${name}" joins without a jump`,
      jump <= largestInside,
      `${jump.toFixed(4)} at the join, up to ${largestInside.toFixed(4)} inside`,
    );
  }

  for (const definition of LAYERS) {
    const ctx = new OfflineAudioContext(1, RENDER_SEC * RATE, RATE);
    const layer = createLayer(definition, ctx, buffers, createRandom(seed));
    layer.output.connect(ctx.destination);
    layer.start(0);
    const samples = (await ctx.startRendering()).getChannelData(0);
    const name = en.layers[definition.id];
    const invalid = countInvalid(samples);
    const highest = peak(samples);
    const range = EXPECTED_RANGE[definition.id];
    const share = energyShare(samples, RATE, range);
    add(`${name}: only valid numbers`, invalid === 0, `${invalid} invalid`);
    add(
      `${name}: audible, with a peak below 1`,
      highest > 0.01 && highest < 1,
      `peak ${highest.toFixed(2)}`,
    );
    add(
      `${name}: energy between ${range[0]} and ${range[1]} Hz`,
      share >= MIN_ENERGY_SHARE,
      `${percent(share)}, needs ${percent(MIN_ENERGY_SHARE)}`,
    );
  }

  const highest = await peakOfFullMix(buffers, seed);
  add('Everything at full volume: speakers not overloaded', highest <= 1, `peak ${highest.toFixed(2)}`);
  return results;
}

/** The worst case: every layer, near, on the same side, at full volume, after the limiter. */
async function peakOfFullMix(buffers: SharedBuffers, seed: number): Promise<number> {
  const ctx = new OfflineAudioContext(2, RENDER_SEC * RATE, RATE);
  const master = createMasterChain(ctx, { volume: 1, muted: false, fade: 1 });
  for (const definition of LAYERS) {
    const layer = createLayer(definition, ctx, buffers, createRandom(seed));
    const strip = createChannelStrip(ctx, { volume: 1, pan: -1, depth: 1, muted: false });
    layer.output.connect(strip.input);
    strip.output.connect(master.input);
    layer.start(0);
  }
  const rendered = await ctx.startRendering();
  return Math.max(peak(rendered.getChannelData(0)), peak(rendered.getChannelData(1)));
}
