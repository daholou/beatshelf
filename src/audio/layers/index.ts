import { LAYER_NAMES, type LayerId } from '../../state/mix.ts';
import type { Random } from '../random.ts';
import type { LayerFactory, LayerGenerator, SharedBuffers } from '../types.ts';
import { createBrown } from './brown.ts';
import { createCrackle } from './crackle.ts';
import { createDrone } from './drone.ts';
import { createOcean } from './ocean.ts';
import { createPalm } from './palm.ts';
import { createRain } from './rain.ts';
import { createStream } from './stream.ts';
import { createTrain } from './train.ts';
import { createWind } from './wind.ts';

export interface LayerDefinition {
  id: LayerId;
  name: string;
  /** Fixed gain that makes all layers sound equally loud at the same slider position. */
  trim: number;
  create: LayerFactory;
}

/** Trims balanced by ear on the listening page (2026-12-26, Ocean Waves 2026-12-29, Train Tracks 2026-12-30). Campfire was raised and Palm Leaves set from measurements on 2026-12-31, and Forest Stream on 2027-01-01. */
export const LAYERS: readonly LayerDefinition[] = [
  { id: 'rain', name: LAYER_NAMES.rain, trim: 0.8, create: createRain },
  { id: 'brown', name: LAYER_NAMES.brown, trim: 0.365, create: createBrown },
  { id: 'wind', name: LAYER_NAMES.wind, trim: 0.692, create: createWind },
  { id: 'crackle', name: LAYER_NAMES.crackle, trim: 2.6, create: createCrackle },
  { id: 'drone', name: LAYER_NAMES.drone, trim: 0.191, create: createDrone },
  { id: 'ocean', name: LAYER_NAMES.ocean, trim: 0.9, create: createOcean },
  { id: 'train', name: LAYER_NAMES.train, trim: 1, create: createTrain },
  { id: 'palm', name: LAYER_NAMES.palm, trim: 1, create: createPalm },
  { id: 'stream', name: LAYER_NAMES.stream, trim: 1, create: createStream },
];

/** Builds a layer and adds its trim as the last stage. */
export function createLayer(
  { create, trim }: LayerDefinition,
  ctx: BaseAudioContext,
  buffers: SharedBuffers,
  random: Random,
): LayerGenerator {
  const generator = create(ctx, buffers, random);
  const output = new GainNode(ctx, { gain: trim });
  generator.output.connect(output);
  return {
    ...generator,
    output,
    dispose() {
      generator.dispose();
      output.disconnect();
    },
  };
}
