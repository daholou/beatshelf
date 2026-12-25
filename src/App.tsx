import { useState, useSyncExternalStore } from 'react';
import type { AudioEngine } from './audio/types.ts';

export function App({ engine }: { engine: AudioEngine }) {
  const { playing } = useSyncExternalStore(engine.subscribe, engine.getStatus);
  const [failed, setFailed] = useState(false);

  async function toggle() {
    if (playing) {
      engine.pause();
      return;
    }
    try {
      await engine.play();
      setFailed(false);
    } catch (error) {
      console.error(error);
      setFailed(true);
    }
  }

  return (
    <main className="grid min-h-dvh place-content-center justify-items-center gap-6 bg-slate-950 text-slate-100">
      <h1 className="text-3xl font-semibold">BeatShelf</h1>
      <button
        type="button"
        onClick={() => void toggle()}
        className="min-h-12 min-w-32 rounded-full bg-slate-100 px-8 font-medium text-slate-950 hover:bg-white focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-amber-300"
      >
        {playing ? 'Pause' : 'Play'}
      </button>
      {failed && <p role="alert">Your browser could not start the sound. Please try again.</p>}
    </main>
  );
}
