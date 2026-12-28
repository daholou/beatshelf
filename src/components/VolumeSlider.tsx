import type { CSSProperties } from 'react';
import { useTouchDrag } from './useTouchDrag.ts';

interface Props {
  label: string;
  /** 0..1 */
  volume: number;
  muted: boolean;
  onChange: (volume: number) => void;
}

export function VolumeSlider({ label, volume, muted, onChange }: Props) {
  const { isTouching, handlers } = useTouchDrag(volume, onChange);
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
      {...handlers}
      onChange={(event) => {
        if (!isTouching()) onChange(Number(event.target.value));
      }}
      className={`slider focus-ring ${muted ? 'text-dim' : 'text-accent'}`}
      style={{ '--value': volume } as CSSProperties}
    />
  );
}
