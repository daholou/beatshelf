import { clamp } from '../audio/params.ts';

/** Old links may still contain `crickets`, a sound that was removed. Never use that id for another one. */
export const LAYER_IDS = ['rain', 'brown', 'wind', 'crackle', 'drone', 'ocean', 'train', 'palm', 'stream'] as const;

export type LayerId = (typeof LAYER_IDS)[number];
export const LAYER_NAMES: Record<LayerId, string> = {
  rain: 'Soft Rain',
  brown: 'Deep Rumble',
  wind: 'Night Wind',
  crackle: 'Campfire',
  drone: 'Warm Drone',
  ocean: 'Ocean Waves',
  train: 'Train Tracks',
  palm: 'Palm Leaves',
  stream: 'Forest Stream',
};

export const THEME_IDS = ['midnight', 'ember', 'moss'] as const;
export type ThemeId = (typeof THEME_IDS)[number];
export const THEME_NAMES: Record<ThemeId, string> = {
  midnight: 'Midnight',
  ember: 'Ember',
  moss: 'Moss',
};

export interface LayerState {
  id: LayerId;
  /** 0..1 */
  volume: number;
  /** -1 (left) .. 1 (right) */
  pan: number;
  /** 0 (far) .. 1 (near) */
  depth: number;
  muted: boolean;
}

export interface MixState {
  v: 1;
  /** 0..1 */
  masterVolume: number;
  theme: ThemeId;
  /** Always every layer, in the order of LAYER_IDS. */
  layers: LayerState[];
}

const DEFAULT_MASTER_VOLUME = 0.8;
const LAYER_DEFAULTS = { volume: 0, pan: 0, depth: 0.7, muted: false };

export function createMix(theme: ThemeId, volumes: Partial<Record<LayerId, number>>): MixState {
  return {
    v: 1,
    masterVolume: DEFAULT_MASTER_VOLUME,
    theme,
    layers: LAYER_IDS.map((id) => ({
      id,
      ...LAYER_DEFAULTS,
      volume: volumes[id] ?? LAYER_DEFAULTS.volume,
    })),
  };
}

/** Nothing of this layer can be heard, so the engine doesn't generate it. */
export function isSilent({ volume, muted }: LayerState): boolean {
  return volume === 0 || muted;
}

/** A copy of the mix with one layer changed. The other layers keep their identity. */
export function changeLayer(
  mix: MixState,
  id: LayerId,
  change: Partial<Omit<LayerState, 'id'>>,
): MixState {
  return {
    ...mix,
    layers: mix.layers.map((layer) => (layer.id === id ? { ...layer, ...change } : layer)),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function numberOr(fallback: number, value: unknown, min: number, max: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? clamp(value, min, max) : fallback;
}

/**
 * Turns untrusted data into a valid mix: repairs what it can, ignores what it doesn't know.
 * Returns undefined if the data is not a mix at all, or comes from an unknown version.
 */
export function sanitizeMix(data: unknown, defaultTheme: ThemeId): MixState | undefined {
  if (!isRecord(data) || data.v !== 1 || !Array.isArray(data.layers)) return undefined;
  const layers = data.layers.filter(isRecord);
  return {
    v: 1,
    masterVolume: numberOr(DEFAULT_MASTER_VOLUME, data.masterVolume, 0, 1),
    theme: THEME_IDS.find((id) => id === data.theme) ?? defaultTheme,
    layers: LAYER_IDS.map((id) => {
      const layer = layers.find((candidate) => candidate.id === id);
      return {
        id,
        volume: numberOr(LAYER_DEFAULTS.volume, layer?.volume, 0, 1),
        pan: numberOr(LAYER_DEFAULTS.pan, layer?.pan, -1, 1),
        depth: numberOr(LAYER_DEFAULTS.depth, layer?.depth, 0, 1),
        muted: layer?.muted === true,
      };
    }),
  };
}
