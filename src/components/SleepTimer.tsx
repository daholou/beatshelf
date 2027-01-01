import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChoiceChips } from './ChoiceChips.tsx';
import { clock } from './format.ts';

const OFF = 0;
const MINUTES = [15, 30, 60];

interface Props {
  playing: boolean;
  /** null without a timer */
  remainingSec: number | null;
  onStart: (minutes: number) => void;
  onCancel: () => void;
}

export function SleepTimer({ playing, remainingSec, onStart, onCancel }: Props) {
  const { t } = useTranslation();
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
        legend={t('sleep.title')}
        name="sleep"
        choices={[
          { id: OFF, label: t('sleep.off') },
          ...MINUTES.map((amount) => ({ id: amount, label: t('sleep.minutes', { amount }) })),
        ]}
        chosen={running ? minutes : OFF}
        disabled={!playing}
        onChoose={choose}
      />
      <p className="mt-2 text-[0.9375rem] text-dim tabular-nums">
        {running
          ? t('sleep.running', { time: clock(remainingSec) })
          : playing
            ? t('sleep.ready')
            : t('sleep.playFirst')}
      </p>
    </div>
  );
}
