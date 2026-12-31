import { createMix, type MixState } from './mix.ts';

export interface Preset {
  name: string;
  mix: MixState;
}

/** Library Rain, the default preset. */
export const DEFAULT_MIX = createMix('midnight', { rain: 0.6, brown: 0.35 });

export const PRESETS: readonly Preset[] = [
  { name: 'Library Rain', mix: DEFAULT_MIX },
  { name: 'Midnight Train', mix: createMix('midnight', { brown: 0.5, wind: 0.2, drone: 0.25, train: 0.5 }) },
  { name: 'Campfire', mix: createMix('ember', { crackle: 0.7, wind: 0.35, brown: 0.45 }) },
  { name: 'Night Shore', mix: createMix('moss', { ocean: 0.65, wind: 0.15, brown: 0.2 }) },
  { name: 'Summer Night', mix: createMix('moss', { crickets: 0.45, wind: 0.3, brown: 0.3 }) },
  { name: 'Palm Breeze', mix: createMix('moss', { palm: 0.6, wind: 0.35 }) },
];

/** The preset that sounds exactly like this mix. The theme doesn't matter: it makes no sound. */
export function matchingPreset(mix: MixState): Preset | undefined {
  const sound = ({ masterVolume, layers }: MixState) => JSON.stringify([masterVolume, layers]);
  return PRESETS.find((preset) => sound(preset.mix) === sound(mix));
}
