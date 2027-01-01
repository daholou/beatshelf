import type { Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { clock, percent } from './format.ts';
import { MuteButton } from './MuteButton.tsx';
import { Slider } from './Slider.tsx';

interface Props {
  playing: boolean;
  /** What is playing, in words */
  title: string;
  /** null without a sleep timer */
  sleepRemainingSec: number | null;
  volume: number;
  muted: boolean;
  onTogglePlay: () => void;
  onVolumeChange: (volume: number) => void;
  onToggleMute: () => void;
  onShare: () => void;
  shareButton: Ref<HTMLButtonElement>;
}

export function TransportBar(props: Props) {
  const { t } = useTranslation();
  const { playing, title, sleepRemainingSec, volume, muted } = props;
  const { onTogglePlay, onVolumeChange, onToggleMute, onShare, shareButton } = props;
  return (
    <section
      aria-label={t('playback.label')}
      className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3.5 wide:grid-cols-[16rem_auto_1fr_auto_auto] wide:gap-x-5"
    >
      {/* With the button, this shows whether the sounds are playing. Nothing moves, to spare the battery. */}
      <p className={`col-span-2 row-start-1 truncate wide:col-span-1 ${playing ? '' : 'text-dim'}`}>
        {playing ? (
          <>
            <span className="font-bold text-accent">{t('playback.playing')}</span> {title}
          </>
        ) : (
          t('playback.paused')
        )}
      </p>
      <button
        type="button"
        onClick={onTogglePlay}
        className={`focus-ring min-h-12 w-26 rounded-xl border font-semibold ${
          playing
            ? 'border-accent bg-accent text-land hover:border-ink hover:bg-ink'
            : 'border-edge text-ink hover:bg-hover'
        }`}
      >
        <span className="flex items-center justify-center gap-1.5">
          <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true">
            <path d={playing ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4v16l13-8z'} />
          </svg>
          {t(playing ? 'playback.pause' : 'playback.play')}
        </span>
        {sleepRemainingSec !== null && (
          // Hidden from screen readers, so the button's name doesn't change every second.
          <span aria-hidden="true" className="block text-xs tabular-nums">
            {clock(sleepRemainingSec)}
          </span>
        )}
      </button>
      <div className={`min-w-0 ${muted ? 'text-dim' : ''}`}>
        <div className="flex justify-between text-sm">
          <span>{t('playback.master')}</span>
          <span className="tabular-nums">{percent(t, volume)}</span>
        </div>
        <Slider
          label={t('playback.masterVolume')}
          value={volume}
          valueText={percent(t, volume)}
          dimmed={muted}
          onChange={onVolumeChange}
        />
      </div>
      <MuteButton label={t('playback.muteAll')} muted={muted} onToggle={onToggleMute} />
      {/* On a phone, on the first line, so that the volume keeps its width. */}
      <button
        ref={shareButton}
        type="button"
        aria-label={t('share.button')}
        title={t('share.button')}
        onClick={onShare}
        className="focus-ring col-start-3 row-start-1 -my-1.5 grid size-11 place-items-center rounded-full text-ink hover:bg-hover wide:col-start-5 wide:my-0 wide:-ml-3"
      >
        <svg
          viewBox="0 0 24 24"
          className="size-5 fill-none stroke-current stroke-2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M8 10H5v11h14V10h-3M12 15V3M8 7l4-4 4 4" />
        </svg>
      </button>
    </section>
  );
}
