import { useState } from 'react';
import { ChoiceChips } from './ChoiceChips.tsx';
import { clock } from './format.ts';

const OFF = 0;
const CHOICES = [
  { id: OFF, label: 'Off' },
  ...[15, 30, 60].map((minutes) => ({ id: minutes, label: `${minutes} min` })),
];

interface Props {
  playing: boolean;
  /** null without a timer */
  remainingSec: number | null;
  onStart: (minutes: number) => void;
  onCancel: () => void;
}

export function SleepTimer({ playing, remainingSec, onStart, onCancel }: Props) {
  const [minutes, setMinutes] = useState(OFF);
  const running = remainingSec !== null;

  function choose(next: number) {
    setMinutes(next);
    if (next === OFF) onCancel();
    else onStart(next);
  }

  return (
    <div>
      <ChoiceChips
        legend="Sleep timer"
        name="sleep"
        choices={CHOICES}
        chosen={running ? minutes : OFF}
        disabled={!playing}
        onChoose={choose}
      />
      <p className="mt-2 text-[0.9375rem] text-dim tabular-nums">
        {running
          ? `Fades out and pauses in ${clock(remainingSec)}`
          : playing
            ? 'Fades out, then pauses'
            : 'Press Play to set a timer'}
      </p>
    </div>
  );
}
