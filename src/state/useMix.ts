import { useEffect, useState } from 'react';
import type { AudioEngine } from '../audio/types.ts';
import { changeLayer, type LayerId, type LayerState, type MixState } from './mix.ts';

/** Holds the mix and passes every change to the engine. */
export function useMix(engine: AudioEngine, initialMix: MixState) {
  const [mix, setMix] = useState(initialMix);
  useEffect(() => engine.applyMix(mix), [engine, mix]);

  return {
    mix,
    setMasterVolume: (masterVolume: number) => setMix((now) => ({ ...now, masterVolume })),
    changeLayer: (id: LayerId, change: Partial<Omit<LayerState, 'id'>>) =>
      setMix((now) => changeLayer(now, id, change)),
  };
}
