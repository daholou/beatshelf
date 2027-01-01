import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import type { AudioEngine } from './audio/types.ts';
import { LanguageMenu } from './components/LanguageMenu.tsx';
import { PresetPicker } from './components/PresetPicker.tsx';
import { ShareNote } from './components/ShareNote.tsx';
import { Shelf } from './components/Shelf.tsx';
import { SleepTimer } from './components/SleepTimer.tsx';
import { SpatialPad } from './components/SpatialPad.tsx';
import { ThemePicker } from './components/ThemePicker.tsx';
import { TransportBar } from './components/TransportBar.tsx';
import { useShare } from './components/useShare.ts';
import { useShortcuts } from './components/useShortcuts.ts';
import { showOnLockScreen } from './state/mediaSession.ts';
import { matchingPreset, type Preset } from './state/presets.ts';
import { layerToPlace } from './state/scene.ts';
import type { LoadedMix } from './state/urlState.ts';
import { useMix } from './state/useMix.ts';

export function App({ engine, initial }: { engine: AudioEngine; initial: LoadedMix }) {
  const { t, i18n } = useTranslation();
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
  const title = preset ? t(`presets.${preset.id}`) : t('app.yourMix');
  useEffect(() => showOnLockScreen(title), [title]);
  useEffect(() => {
    document.documentElement.lang = i18n.language; // screen readers choose their voice by it
  }, [i18n.language]);
  const { notice, share, dismiss, button: shareButton } = useShare(mix);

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
      <div className="relative order-last">
        <div className="overflow-hidden border-t border-rule bg-bar [scrollbar-gutter:stable_both-edges]">
          <div className="mx-auto grid max-w-2xl gap-2 px-4 py-2.5 wide:max-w-6xl wide:px-8">
            {damagedLink && <p role="alert">{t('app.damagedLink', { preset: t('presets.library') })}</p>}
            {failed && <p role="alert">{t('app.soundFailed')}</p>}
            <TransportBar
              playing={playing}
              title={title}
              sleepRemainingSec={sleepRemainingSec}
              volume={mix.masterVolume}
              muted={masterMuted}
              onTogglePlay={() => void togglePlay()}
              onVolumeChange={setMasterVolume}
              onToggleMute={toggleMute}
              onShare={() => void share()}
              shareButton={shareButton}
            />
          </div>
        </div>
        <ShareNote notice={notice} onDone={dismiss} />
      </div>
      {/* The space kept on both sides for a scrollbar lines the content up with the bar. */}
      <div className="min-h-0 flex-1 scroll-py-4 overflow-y-auto [scrollbar-gutter:stable_both-edges]">
        <div className="mx-auto grid max-w-2xl gap-5.5 px-4 pt-5 pb-7 wide:max-w-6xl wide:px-8 wide:pt-8">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="mr-auto text-[1.75rem] sm:text-[2rem] wide:text-[2.5rem]">BeatShelf</h1>
            <button
              type="button"
              aria-label={t('app.undoPreset')}
              disabled={!undoPreset}
              onClick={() => {
                undoPreset?.();
                presets.current?.querySelector('button')?.focus(); // this button is about to disappear
              }}
              title={t('app.undoPreset')}
              className="chip focus-ring px-3 disabled:invisible sm:px-3.5"
            >
              {/* An icon on a phone, where the word doesn't fit beside the title. */}
              <svg
                viewBox="0 0 24 24"
                className="size-5 fill-none stroke-current stroke-2 sm:hidden"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M8 4 4 8l4 4M4 8h10a5.5 5.5 0 0 1 0 11H8" />
              </svg>
              <span className="hidden sm:inline">{t('app.undo')}</span>
            </button>
            <LanguageMenu />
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
