import { useEffect, useState, useSyncExternalStore } from 'react';
import type { AudioEngine } from './audio/types.ts';
import { MixerPanel } from './components/MixerPanel.tsx';
import { PresetPicker } from './components/PresetPicker.tsx';
import { ShareButton } from './components/ShareButton.tsx';
import { SleepTimer } from './components/SleepTimer.tsx';
import { SpatialPad } from './components/SpatialPad.tsx';
import { ThemePicker } from './components/ThemePicker.tsx';
import { TransportBar } from './components/TransportBar.tsx';
import { useShortcuts } from './components/useShortcuts.ts';
import { showOnLockScreen } from './state/mediaSession.ts';
import { matchingPreset } from './state/presets.ts';
import type { LoadedMix } from './state/urlState.ts';
import { useMix } from './state/useMix.ts';
import { AmbientCanvas } from './visualizer/AmbientCanvas.tsx';
import { layerLevel } from './visualizer/particles.ts';

export function App({ engine, initial }: { engine: AudioEngine; initial: LoadedMix }) {
  const { playing, masterMuted, sleepRemainingSec } = useSyncExternalStore(
    engine.subscribe,
    engine.getStatus,
  );
  const { mix, damagedLink, setMasterVolume, changeLayer, setTheme, choosePreset, undoPreset } =
    useMix(engine, initial);
  const [failed, setFailed] = useState(false);

  const title = matchingPreset(mix)?.name ?? 'Your mix';
  useEffect(() => showOnLockScreen(title), [title]);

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

  const toggleMute = () => engine.setMasterMuted(!masterMuted);
  useShortcuts({ togglePlay: () => void togglePlay(), toggleMute });

  return (
    // Only the mixer area scrolls. If the page did, phone browsers would slide their toolbar in and
    // out, and the transport bar would jump.
    <main
      data-theme={mix.theme}
      className="relative isolate flex h-dvh flex-col bg-linear-to-b from-panel to-night text-ink"
    >
      <AmbientCanvas
        engine={engine}
        theme={mix.theme}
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
          sleepRemainingSec={sleepRemainingSec}
          volume={mix.masterVolume}
          muted={masterMuted}
          onTogglePlay={() => void togglePlay()}
          onVolumeChange={setMasterVolume}
          onToggleMute={toggleMute}
        />
      </div>
      {/* The space kept on both sides for a scrollbar lines the panels up with the bar. */}
      <div className="min-h-0 flex-1 scroll-py-4 overflow-y-auto [scrollbar-gutter:stable_both-edges]">
        <div className="mx-auto grid max-w-2xl gap-4 px-4 pt-6 pb-2 sm:pt-12">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-3xl font-semibold">BeatShelf</h1>
            <ShareButton mix={mix} />
          </div>
          <section aria-labelledby="presets" className="panel grid gap-4 rounded-3xl p-4 sm:p-6">
            <PresetPicker mix={mix} onChoose={choosePreset} onUndo={undoPreset} />
            <SleepTimer
              playing={playing}
              remainingSec={sleepRemainingSec}
              onStart={engine.startSleepTimer}
              onCancel={engine.cancelSleepTimer}
            />
          </section>
          <MixerPanel layers={mix.layers} onChange={changeLayer} />
          <SpatialPad layers={mix.layers} onChange={changeLayer} />
          <ThemePicker theme={mix.theme} onChoose={setTheme} />
        </div>
      </div>
    </main>
  );
}
