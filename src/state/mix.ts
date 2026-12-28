export const LAYER_IDS = ['rain', 'brown', 'wind', 'crackle', 'drone'] as const;

export type LayerId = (typeof LAYER_IDS)[number];
export const LAYER_NAMES: Record<LayerId, string> = {
  rain: 'Soft Rain',
  brown: 'Deep Rumble',
  wind: 'Night Wind',
  crackle: 'Campfire',
  drone: 'Warm Drone',
};

export type ThemeId = 'midnight' | 'ember' | 'moss';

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

export function createMix(
  theme: ThemeId,
  volumes: Partial<Record<LayerId, number>>,
  masterVolume = 0.8,
): MixState {
  return {
    v: 1,
    masterVolume,
    theme,
    layers: LAYER_IDS.map((id) => ({
      id,
      volume: volumes[id] ?? 0,
      pan: 0,
      depth: 0.7,
      muted: false,
    })),
  };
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
