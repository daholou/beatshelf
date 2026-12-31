import { createChannelStrip } from '../audio/channelStrip.ts';
import { createLayer, type LayerDefinition } from '../audio/layers/index.ts';
import { createRandom } from '../audio/random.ts';
import type { LayerGenerator, SharedBuffers } from '../audio/types.ts';
import { loudness } from './analysis.ts';
import { VARIANTS } from './variants.ts';

const FINISHED = 'Finished layer';
const IN_THE_APP = 'As in the app';

export const STRIP_DEFAULTS = { volume: 1, pan: 0, depth: 0.7, muted: false };

const MATCHED_LEVEL = 0.05;
const MEASURE_SEC = 60; // long enough for several slow gusts
const MEASURE_RATE = 48000;

interface Views {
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
function connectHearingFilter(ctx: BaseAudioContext, input: AudioNode): AudioNode {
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
  // Two channels per view: adding the ears together would make wide sounds seem quieter than they are.
  const channels = names.length * 2;
  const ctx = new OfflineAudioContext(channels, MEASURE_SEC * MEASURE_RATE, MEASURE_RATE);
  const merger = new ChannelMergerNode(ctx, { numberOfInputs: channels });
  merger.connect(ctx.destination);
  const { generators, nodes } = createViews(layer, ctx, buffers, seed);
  names.forEach((name, i) => {
    const stereo = new GainNode(ctx, { channelCount: 2, channelCountMode: 'explicit' });
    const ears = new ChannelSplitterNode(ctx, { numberOfOutputs: 2 });
    connectHearingFilter(ctx, nodes[name]).connect(stereo).connect(ears);
    ears.connect(merger, 0, i * 2);
    ears.connect(merger, 1, i * 2 + 1);
  });
  for (const generator of generators) generator.start(0);
  const rendered = await ctx.startRendering();
  const levelOf = (channel: number) => loudness(rendered.getChannelData(channel), MEASURE_RATE);
  return Object.fromEntries(
    names.map((name, i) => {
      const bothEars = Math.hypot(levelOf(i * 2), levelOf(i * 2 + 1)) / Math.SQRT2;
      return [name, MATCHED_LEVEL / (bothEars || 1)];
    }),
  );
}

export function viewNames(layer: LayerDefinition, buffers: SharedBuffers): string[] {
  const probe = new OfflineAudioContext(1, 1, MEASURE_RATE);
  return Object.keys(createViews(layer, probe, buffers, 1).nodes);
}
