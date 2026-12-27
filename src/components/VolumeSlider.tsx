import { useRef, type CSSProperties } from 'react';

interface Props {
  label: string;
  /** 0..1 */
  volume: number;
  muted: boolean;
  onChange: (volume: number) => void;
}

export function VolumeSlider({ label, volume, muted, onChange }: Props) {
  const volumeBeforeTouch = useRef(volume);
  const percent = `${Math.round(volume * 100)}%`;
  return (
    <input
      type="range"
      aria-label={label}
      aria-valuetext={percent}
      min={0}
      max={1}
      step={0.01}
      value={volume}
      onPointerDown={() => (volumeBeforeTouch.current = volume)}
      // The browser took over the gesture to scroll the page, so undo what it changed.
      onPointerCancel={() => onChange(volumeBeforeTouch.current)}
      onChange={(event) => onChange(Number(event.target.value))}
      className={`slider focus-ring ${muted ? 'text-dim' : 'text-accent'}`}
      style={{ '--value': volume } as CSSProperties}
    />
  );
}
