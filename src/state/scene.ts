import { isSilent, type LayerId, type LayerState } from './mix.ts';

export type SceneId = 'library' | 'train' | 'fire' | 'shore' | 'field' | 'palms' | 'brook';

/** The sounds that belong to a place. The others (rumble, wind, drone) fit anywhere. */
const SCENES: Partial<Record<LayerId, SceneId>> = {
  rain: 'library',
  train: 'train',
  crackle: 'fire',
  ocean: 'shore',
  palm: 'palms',
  stream: 'brook',
};

/** The loudest sound that belongs to a place, if any can be heard. */
function mainLayer(layers: readonly LayerState[]): LayerState | undefined {
  let main: LayerState | undefined;
  for (const layer of layers) {
    if (!SCENES[layer.id] || isSilent(layer)) continue;
    if (!main || layer.volume > main.volume) main = layer;
  }
  return main;
}

/** The sound to select first: the one the scene is about, or else the first that can be heard. */
export function layerToPlace(layers: readonly LayerState[]): LayerState {
  return mainLayer(layers) ?? layers.find((layer) => !isSilent(layer)) ?? layers[0];
}

/** The scene to draw. It follows from the mix, so links don't need to store it. */
export function sceneFor(layers: readonly LayerState[]): SceneId {
  const main = mainLayer(layers);
  return (main && SCENES[main.id]) ?? 'field';
}
