import { createChannelStrip } from '../audio/channelStrip.ts';
import { createLayer, type LayerDefinition } from '../audio/layers/index.ts';
import { createRandom } from '../audio/random.ts';
import type { LayerGenerator, SharedBuffers } from '../audio/types.ts';
import { loudness } from './analysis.ts';
import { VARIANTS } from './variants.ts';

export const FINISHED = 'Finished layer';
export const IN_THE_APP = 'As in the app';

export const STRIP_DEFAULTS = { volume: 1, pan: 0, depth: 0.7, muted: false };

const MATCHED_LEVEL = 0.05;
const MEASURE_SEC = 20;
const MEASURE_RATE = 48000;

export interface Views {
  generators: LayerGenerator[];
  nodes: Record<string, AudioNode>;
}

/** Every way to listen to one layer: its stages, the finished layer, and other versions. */
export function createViews(
  layer: LayerDefinition,
  ctx: BaseAudioContext,
  buffers: SharedBuffers,
  seed: number,
): Views {
  const main = createLayer(layer, ctx, buffers, createRandom(seed));
  const strip = createChannelStrip(ctx, STRIP_DEFAULTS);
  main.output.connect(strip.input);
  const nodes: Record<string, AudioNode> = {
    ...main.stages,
    [FINISHED]: main.output,
    [IN_THE_APP]: strip.output,
  };
  const generators = [main];
  for (const [name, create] of Object.entries(VARIANTS[layer.id] ?? {})) {
    const variant = create(ctx, buffers, createRandom(seed));
    generators.push(variant);
    const variantStrip = createChannelStrip(ctx, STRIP_DEFAULTS); // compare like with like
    variant.output.connect(variantStrip.input);
    nodes[name] = variantStrip.output;
  }
  return { generators, nodes };
}

/** Rough model of hearing: very deep sound counts less, bright sound counts a little more. */
export function connectHearingFilter(ctx: BaseAudioContext, input: AudioNode): AudioNode {
  return input
    .connect(new BiquadFilterNode(ctx, { type: 'highpass', frequency: 38, Q: 0 }))
    .connect(new BiquadFilterNode(ctx, { type: 'highshelf', frequency: 1500, gain: 4 }));
}

/** The gain each view needs so that all of them sound about equally loud. */
export async function measureMatchingGains(
  layer: LayerDefinition,
  buffers: SharedBuffers,
  seed: number,
): Promise<Record<string, number>> {
  const names = viewNames(layer, buffers);
  const ctx = new OfflineAudioContext(names.length, MEASURE_SEC * MEASURE_RATE, MEASURE_RATE);
  const merger = new ChannelMergerNode(ctx, { numberOfInputs: names.length });
  merger.connect(ctx.destination);
  const { generators, nodes } = createViews(layer, ctx, buffers, seed);
  names.forEach((name, i) => connectHearingFilter(ctx, nodes[name]).connect(merger, 0, i));
  for (const generator of generators) generator.start(0);
  const rendered = await ctx.startRendering();
  return Object.fromEntries(
    names.map((name, i) => [name, MATCHED_LEVEL / (loudness(rendered.getChannelData(i), MEASURE_RATE) || 1)]),
  );
}

export function viewNames(layer: LayerDefinition, buffers: SharedBuffers): string[] {
  const probe = new OfflineAudioContext(1, 1, MEASURE_RATE);
  return Object.keys(createViews(layer, probe, buffers, 1).nodes);
}
