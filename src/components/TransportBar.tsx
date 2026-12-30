import { clock, percent } from './format.ts';
import { MuteButton } from './MuteButton.tsx';
import { Slider } from './Slider.tsx';

interface Props {
  playing: boolean;
  /** The preset's name, or "Your mix" */
  title: string;
  /** null without a sleep timer */
  sleepRemainingSec: number | null;
  volume: number;
  muted: boolean;
  onTogglePlay: () => void;
  onVolumeChange: (volume: number) => void;
  onToggleMute: () => void;
}

export function TransportBar(props: Props) {
  const { playing, title, sleepRemainingSec, volume, muted } = props;
  const { onTogglePlay, onVolumeChange, onToggleMute } = props;
  return (
    <section
      aria-label="Playback"
      className="panel flex flex-wrap items-center gap-x-3 gap-y-1 rounded-3xl p-3 sm:gap-x-4 sm:px-6"
    >
      {/* With the button, this shows whether the sounds are playing. Nothing moves, to spare the battery. */}
      <p className={`w-full truncate px-1 text-sm ${playing ? '' : 'text-dim'}`}>
        {playing ? (
          <>
            <span className="font-semibold text-accent">Playing</span> · {title}
          </>
        ) : (
          'Paused'
        )}
      </p>
      <button
        type="button"
        onClick={onTogglePlay}
        className={`focus-ring min-h-12 w-24 shrink-0 rounded-full border font-medium ${
          playing
            ? 'border-accent bg-accent text-night hover:border-ink hover:bg-ink'
            : 'border-line text-ink hover:bg-white/10'
        }`}
      >
        <span className="flex items-center justify-center gap-1.5">
          <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true">
            <path d={playing ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4v16l13-8z'} />
          </svg>
          {playing ? 'Pause' : 'Play'}
        </span>
        {sleepRemainingSec !== null && (
          // Hidden from screen readers, so the button's name doesn't change every second.
          <span aria-hidden="true" className="block text-xs tabular-nums">
            {clock(sleepRemainingSec)}
          </span>
        )}
      </button>
      <div className={`min-w-0 flex-1 ${muted ? 'text-dim' : ''}`}>
        <div className="flex justify-between text-sm">
          <span>Master</span>
          <span className="tabular-nums">{percent(volume)}</span>
        </div>
        <Slider
          label="Master volume"
          value={volume}
          valueText={percent(volume)}
          dimmed={muted}
          onChange={onVolumeChange}
        />
      </div>
      <MuteButton label="Mute everything" muted={muted} onToggle={onToggleMute} />
    </section>
  );
}
