import type { Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { PRESETS, type Preset } from '../state/presets.ts';

interface Props {
  /** The preset that sounds like the current mix, if there is one. */
  current: Preset | undefined;
  onChoose: (preset: Preset) => void;
  ref: Ref<HTMLElement>;
}

export function PresetPicker({ current, onChoose, ref }: Props) {
  const { t } = useTranslation();
  return (
    <section ref={ref} aria-label={t('presets.title')} className="flex flex-wrap gap-2">
      {PRESETS.map((preset) => (
        <button
          key={preset.id}
          type="button"
          aria-pressed={preset === current}
          onClick={() => onChoose(preset)}
          className={`chip focus-ring ${preset === current ? 'chip-on' : ''}`}
        >
          {t(`presets.${preset.id}`)}
        </button>
      ))}
    </section>
  );
}
