import { useState, useSyncExternalStore } from 'react';
import type { AudioEngine } from './audio/types.ts';
import { MixerPanel } from './components/MixerPanel.tsx';
import { TransportBar } from './components/TransportBar.tsx';
import type { MixState } from './state/mix.ts';
import { useMix } from './state/useMix.ts';

export function App({ engine, initialMix }: { engine: AudioEngine; initialMix: MixState }) {
  const { playing, masterMuted } = useSyncExternalStore(engine.subscribe, engine.getStatus);
  const { mix, setMasterVolume, changeLayer } = useMix(engine, initialMix);
  const [failed, setFailed] = useState(false);

  async function togglePlay() {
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
    <div className="bg-linear-to-b from-panel to-night text-ink">
      <main className="mx-auto flex min-h-dvh max-w-2xl flex-col gap-4 px-4 pt-6 sm:pt-12">
        <h1 className="text-3xl font-semibold">BeatShelf</h1>
        {/* First in keyboard order, so Play is one Tab away, but shown at the bottom. */}
        <div className="sticky bottom-0 order-last mt-auto grid gap-2 pb-4">
          {failed && (
            <p role="alert" className="panel rounded-2xl p-3">
              Your browser could not start the sound. Please try again.
            </p>
          )}
          <TransportBar
            playing={playing}
            volume={mix.masterVolume}
            muted={masterMuted}
            onTogglePlay={() => void togglePlay()}
            onVolumeChange={setMasterVolume}
            onToggleMute={() => engine.setMasterMuted(!masterMuted)}
          />
        </div>
        <MixerPanel layers={mix.layers} onChange={changeLayer} />
      </main>
    </div>
  );
}
