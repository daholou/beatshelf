import { useState, useSyncExternalStore } from 'react';
import type { AudioEngine } from './audio/types.ts';
import { MixerPanel } from './components/MixerPanel.tsx';
import { ShareButton } from './components/ShareButton.tsx';
import { SpatialPad } from './components/SpatialPad.tsx';
import { TransportBar } from './components/TransportBar.tsx';
import type { LoadedMix } from './state/urlState.ts';
import { useMix } from './state/useMix.ts';
import { AmbientCanvas } from './visualizer/AmbientCanvas.tsx';
import { layerLevel } from './visualizer/particles.ts';

export function App({ engine, initial }: { engine: AudioEngine; initial: LoadedMix }) {
  const { playing, masterMuted } = useSyncExternalStore(engine.subscribe, engine.getStatus);
  const { mix, damagedLink, setMasterVolume, changeLayer } = useMix(engine, initial);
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
    // Only the mixer area scrolls. If the page did, phone browsers would slide their toolbar in and
    // out, and the transport bar would jump.
    <main className="relative isolate flex h-dvh flex-col bg-linear-to-b from-panel to-night text-ink">
      <AmbientCanvas
        engine={engine}
        rain={layerLevel(mix, 'rain', masterMuted)}
        embers={layerLevel(mix, 'crackle', masterMuted)}
      />
      {/* First in keyboard order, so Play is one Tab away, but shown at the bottom. */}
      <div className="order-last mx-auto grid w-full max-w-2xl gap-2 px-4 pt-2 pb-4">
        {damagedLink && (
          <p role="alert" className="panel rounded-2xl p-3">
            This link could not be read, so here is Library Rain instead.
          </p>
        )}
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
      {/* The space kept on both sides for a scrollbar lines the panels up with the bar. */}
      <div className="min-h-0 flex-1 scroll-py-4 overflow-y-auto [scrollbar-gutter:stable_both-edges]">
        <div className="mx-auto grid max-w-2xl gap-4 px-4 pt-6 pb-2 sm:pt-12">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-3xl font-semibold">BeatShelf</h1>
            <ShareButton mix={mix} />
          </div>
          <MixerPanel layers={mix.layers} onChange={changeLayer} />
          <SpatialPad layers={mix.layers} onChange={changeLayer} />
        </div>
      </div>
    </main>
  );
}
