import { useRef } from 'react';
import type { MixState } from '../state/mix.ts';
import { PRESETS, type Preset } from '../state/presets.ts';

interface Props {
  /** The preset that sounds like the current mix, if there is one. */
  current: Preset | undefined;
  onChoose: (preset: MixState) => void;
  /** Undefined when there is nothing to undo. */
  onUndo: (() => void) | undefined;
}

export function PresetPicker({ current, onChoose, onUndo }: Props) {
  const row = useRef<HTMLDivElement>(null);
  return (
    <div>
      <div className="flex min-h-11 items-center justify-between">
        <h2 id="presets" className="text-lg font-medium">
          Presets
        </h2>
        <button
          type="button"
          disabled={!onUndo}
          onClick={() => {
            onUndo?.();
            row.current?.querySelector('button')?.focus(); // this button is about to disappear
          }}
          className="focus-ring min-h-11 rounded-full px-4 underline underline-offset-4 hover:bg-white/10 disabled:invisible"
        >
          Undo
        </button>
      </div>
      <div ref={row} className="mt-1 flex flex-wrap gap-2">
        {PRESETS.map((preset) => (
          <button
            key={preset.name}
            type="button"
            aria-pressed={preset === current}
            onClick={() => onChoose(preset.mix)}
            className={`focus-ring min-h-11 rounded-full border px-4 ${
              preset === current
                ? 'border-accent bg-accent text-night'
                : 'border-line hover:bg-white/10'
            }`}
          >
            {preset.name}
          </button>
        ))}
      </div>
    </div>
  );
}
