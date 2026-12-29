import { useEffect, useState } from 'react';
import type { AudioEngine } from '../audio/types.ts';
import { changeLayer, type LayerId, type LayerState, type MixState, type ThemeId } from './mix.ts';
import { loadMix, saveMix } from './savedMix.ts';
import { writeLink, type LoadedMix } from './urlState.ts';

const WRITE_AFTER_MS = 300;

/** Holds the mix, passes every change to the engine, and keeps the address and storage up to date. */
export function useMix(engine: AudioEngine, initial: LoadedMix) {
  const [loaded, setLoaded] = useState(initial);
  const [mix, setMix] = useState(initial.mix);
  const changed = mix !== loaded.mix;
  const [replaced, setReplaced] = useState<{ by: MixState; mix: MixState }>();
  const canUndo = replaced?.by === mix; // only until the next change

  useEffect(() => engine.applyMix(mix), [engine, mix]);

  useEffect(() => {
    if (!changed) return;
    const timer = setTimeout(() => {
      writeLink(mix);
      saveMix(mix);
    }, WRITE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [mix, changed]);

  // A link pasted into the open tab. Writing the address ourselves doesn't trigger this.
  useEffect(() => {
    const load = () => {
      const next = loadMix();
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
    /** Replaces the whole mix, theme included. */
    choosePreset(preset: MixState) {
      const next = { ...preset }; // a copy, so that it counts as a change
      setReplaced({ by: next, mix: canUndo ? replaced.mix : mix });
      setMix(next);
    },
    /** Brings back the mix from before the last presets. Undefined when there is none. */
    undoPreset: canUndo ? () => setMix({ ...replaced.mix }) : undefined,
    setTheme: (theme: ThemeId) => setMix((now) => ({ ...now, theme })),
    setMasterVolume: (masterVolume: number) => setMix((now) => ({ ...now, masterVolume })),
    changeLayer: (id: LayerId, change: Partial<Omit<LayerState, 'id'>>) =>
      setMix((now) => changeLayer(now, id, change)),
  };
}
