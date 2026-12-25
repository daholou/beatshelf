import type { LayerId } from '../../state/mix.ts';
import type { Random } from '../random.ts';
import type { LayerFactory, LayerGenerator, SharedBuffers } from '../types.ts';
import { createBrown } from './brown.ts';
import { createCrackle } from './crackle.ts';
import { createDrone } from './drone.ts';
import { createRain } from './rain.ts';
import { createWind } from './wind.ts';

export interface LayerDefinition {
  id: LayerId;
  name: string;
  /** Fixed gain that makes all layers sound equally loud at the same slider position. */
  trim: number;
  create: LayerFactory;
}

export const LAYERS: readonly LayerDefinition[] = [
  { id: 'rain', name: 'Soft Rain', trim: 0.85, create: createRain },
  { id: 'brown', name: 'Deep Rumble', trim: 0.46, create: createBrown },
  { id: 'wind', name: 'Night Wind', trim: 1.23, create: createWind },
  { id: 'crackle', name: 'Campfire', trim: 1.3, create: createCrackle },
  { id: 'drone', name: 'Warm Drone', trim: 0.24, create: createDrone },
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
