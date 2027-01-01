import { createMix, type MixState } from './mix.ts';

export type PresetId = 'library' | 'train' | 'campfire' | 'shore' | 'palms' | 'brook';

export interface Preset {
  /** Its name is among the texts of each language. */
  id: PresetId;
  mix: MixState;
}

/** Library Rain, the default preset. */
export const DEFAULT_MIX = createMix('midnight', { rain: 0.6, brown: 0.35 });

export const PRESETS: readonly Preset[] = [
  { id: 'library', mix: DEFAULT_MIX },
  { id: 'train', mix: createMix('midnight', { brown: 0.5, wind: 0.2, drone: 0.25, train: 0.5 }) },
  { id: 'campfire', mix: createMix('ember', { crackle: 0.7, wind: 0.35, brown: 0.45 }) },
  { id: 'shore', mix: createMix('moss', { ocean: 0.65, wind: 0.35, brown: 0.3 }) },
  { id: 'palms', mix: createMix('moss', { palm: 0.6, wind: 0.35 }) },
  { id: 'brook', mix: createMix('moss', { stream: 0.6, wind: 0.35 }) },
];

/** The preset that sounds exactly like this mix. The theme doesn't matter: it makes no sound. */
export function matchingPreset(mix: MixState): Preset | undefined {
  const sound = ({ masterVolume, layers }: MixState) => JSON.stringify([masterVolume, layers]);
  return PRESETS.find((preset) => sound(preset.mix) === sound(mix));
}
