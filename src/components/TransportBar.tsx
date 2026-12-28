import { clock, percent } from './format.ts';
import { MuteButton } from './MuteButton.tsx';
import { Slider } from './Slider.tsx';

interface Props {
  playing: boolean;
  /** null without a sleep timer */
  sleepRemainingSec: number | null;
  volume: number;
  muted: boolean;
  onTogglePlay: () => void;
  onVolumeChange: (volume: number) => void;
  onToggleMute: () => void;
}

export function TransportBar(props: Props) {
  const { playing, sleepRemainingSec, volume, muted } = props;
  const { onTogglePlay, onVolumeChange, onToggleMute } = props;
  return (
    <section
      aria-label="Playback"
      className="panel flex items-center gap-3 rounded-3xl p-3 sm:gap-4 sm:px-6"
    >
      <button
        type="button"
        onClick={onTogglePlay}
        className="focus-ring min-h-12 w-24 shrink-0 rounded-full bg-accent font-medium text-night hover:bg-ink"
      >
        {playing ? 'Pause' : 'Play'}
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
