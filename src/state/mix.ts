export const LAYER_IDS = ['rain', 'brown', 'wind', 'crackle', 'drone'] as const;

export type LayerId = (typeof LAYER_IDS)[number];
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
