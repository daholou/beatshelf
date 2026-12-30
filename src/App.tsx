import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { AudioEngine } from './audio/types.ts';
import { PresetPicker } from './components/PresetPicker.tsx';
import { ShareButton } from './components/ShareButton.tsx';
import { Shelf } from './components/Shelf.tsx';
import { SleepTimer } from './components/SleepTimer.tsx';
import { SpatialPad } from './components/SpatialPad.tsx';
import { ThemePicker } from './components/ThemePicker.tsx';
import { TransportBar } from './components/TransportBar.tsx';
import { useShortcuts } from './components/useShortcuts.ts';
import { showOnLockScreen } from './state/mediaSession.ts';
import { matchingPreset, type Preset } from './state/presets.ts';
import { layerToPlace } from './state/scene.ts';
import type { LoadedMix } from './state/urlState.ts';
import { useMix } from './state/useMix.ts';

export function App({ engine, initial }: { engine: AudioEngine; initial: LoadedMix }) {
  const { playing, masterMuted, sleepRemainingSec } = useSyncExternalStore(
    engine.subscribe,
    engine.getStatus,
  );
  const { mix, replacement, damagedLink, setMasterVolume, changeLayer, setTheme, choosePreset, undoPreset } =
    useMix(engine, initial);
  const [failed, setFailed] = useState(false);
  const [chosenId, setChosenId] = useState(() => layerToPlace(initial.mix.layers).id);
  const presets = useRef<HTMLElement>(null);

  const preset = matchingPreset(mix);
  const title = preset?.name ?? 'Your mix';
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

  function openPreset({ mix: next }: Preset) {
    choosePreset(next);
    setChosenId(layerToPlace(next.layers).id);
  }

  return (
    // Only the area above the bar scrolls. If the page did, phone browsers would slide their toolbar
    // in and out, and the transport bar would jump.
    <main data-theme={mix.theme} className="flex h-dvh flex-col bg-land text-ink">
      {/* First in keyboard order, so Play is one Tab away, but shown at the bottom. */}
      <div className="order-last overflow-hidden border-t border-rule bg-bar [scrollbar-gutter:stable_both-edges]">
        <div className="mx-auto grid max-w-2xl gap-2 px-4 py-2.5 wide:max-w-6xl wide:px-8">
          {damagedLink && <p role="alert">This link could not be read, so here is Library Rain instead.</p>}
          {failed && <p role="alert">Your browser could not start the sound. Please try again.</p>}
          <TransportBar
            playing={playing}
            title={title}
            sleepRemainingSec={sleepRemainingSec}
            volume={mix.masterVolume}
            muted={masterMuted}
            onTogglePlay={() => void togglePlay()}
            onVolumeChange={setMasterVolume}
            onToggleMute={toggleMute}
          />
        </div>
      </div>
      {/* The space kept on both sides for a scrollbar lines the content up with the bar. */}
      <div className="min-h-0 flex-1 scroll-py-4 overflow-y-auto [scrollbar-gutter:stable_both-edges]">
        <div className="mx-auto grid max-w-2xl gap-5.5 px-4 pt-5 pb-7 wide:max-w-6xl wide:px-8 wide:pt-8">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="mr-auto text-[1.75rem] sm:text-[2rem] wide:text-[2.5rem]">BeatShelf</h1>
            <button
              type="button"
              aria-label="Undo preset"
              disabled={!undoPreset}
              onClick={() => {
                undoPreset?.();
                presets.current?.querySelector('button')?.focus(); // this button is about to disappear
              }}
              className="chip focus-ring disabled:invisible"
            >
              Undo
            </button>
            <ShareButton mix={mix} />
          </div>
          <PresetPicker ref={presets} current={preset} onChoose={openPreset} />
          <div className="grid gap-7 wide:grid-cols-[minmax(0,1fr)_25rem] wide:items-start wide:gap-11">
            <SpatialPad
              layers={mix.layers}
              arrangement={replacement}
              chosenId={chosenId}
              onChoose={setChosenId}
              onChange={changeLayer}
            />
            <div className="grid gap-6.5">
              <Shelf layers={mix.layers} chosenId={chosenId} onChoose={setChosenId} onChange={changeLayer} />
              <SleepTimer
                playing={playing}
                remainingSec={sleepRemainingSec}
                onStart={engine.startSleepTimer}
                onCancel={engine.cancelSleepTimer}
              />
              <ThemePicker theme={mix.theme} onChoose={setTheme} />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
