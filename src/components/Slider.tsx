import type { CSSProperties } from 'react';
import { useTouchDrag } from './useTouchDrag.ts';

interface Props {
  label: string;
  value: number;
  /** The value in words, for screen readers. */
  valueText: string;
  min?: number;
  max?: number;
  /** Color the track from its center instead of from its left end. */
  centered?: boolean;
  dimmed: boolean;
  onChange: (value: number) => void;
}

export function Slider(props: Props) {
  const { label, value, valueText, min = 0, max = 1, centered, dimmed, onChange } = props;
  const { isTouching, handlers } = useTouchDrag({ value, min, max, onChange });
  return (
    <input
      type="range"
      aria-label={label}
      aria-valuetext={valueText}
      min={min}
      max={max}
      step={0.01}
      value={value}
      {...handlers}
      onChange={(event) => {
        if (!isTouching()) onChange(Number(event.target.value));
      }}
      data-centered={centered}
      className={`slider focus-ring ${dimmed ? 'text-dim' : 'text-accent'}`}
      style={{ '--value': (value - min) / (max - min) } as CSSProperties}
    />
  );
}
