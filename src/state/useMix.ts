import { useEffect, useState } from 'react';
import type { AudioEngine } from '../audio/types.ts';
import { changeLayer, type LayerId, type LayerState } from './mix.ts';
import { decodeMix, writeLink, type LoadedMix } from './urlState.ts';

const WRITE_AFTER_MS = 300;

/** Holds the mix, passes every change to the engine, and keeps the address up to date. */
export function useMix(engine: AudioEngine, initial: LoadedMix) {
  const [loaded, setLoaded] = useState(initial);
  const [mix, setMix] = useState(initial.mix);
  const changed = mix !== loaded.mix;

  useEffect(() => engine.applyMix(mix), [engine, mix]);

  useEffect(() => {
    if (!changed) return;
    const timer = setTimeout(() => writeLink(mix), WRITE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [mix, changed]);

  // A link pasted into the open tab. Writing the address ourselves doesn't trigger this.
  useEffect(() => {
    const load = () => {
      const next = decodeMix(location.hash);
      setLoaded(next);
      setMix(next.mix);
    };
    window.addEventListener('hashchange', load);
    return () => window.removeEventListener('hashchange', load);
  }, []);

  return {
    mix,
    /** The link could not be read. False again after the first change. */
    damagedLink: loaded.damaged && !changed,
    setMasterVolume: (masterVolume: number) => setMix((now) => ({ ...now, masterVolume })),
    changeLayer: (id: LayerId, change: Partial<Omit<LayerState, 'id'>>) =>
      setMix((now) => changeLayer(now, id, change)),
  };
}
