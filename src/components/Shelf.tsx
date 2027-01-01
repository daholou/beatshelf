import { useTranslation } from 'react-i18next';
import { isSilent, type LayerId, type LayerState } from '../state/mix.ts';
import { percent } from './format.ts';
import { LayerIcon } from './LayerIcon.tsx';
import { MuteButton } from './MuteButton.tsx';
import { Slider } from './Slider.tsx';

interface Props {
  layers: LayerState[];
  /** The sound to place in the scene. */
  chosenId: LayerId;
  onChoose: (id: LayerId) => void;
  onChange: (id: LayerId, change: Partial<Pick<LayerState, 'volume' | 'muted'>>) => void;
}

/** Every sound, with its volume and mute. Choosing one selects it in the scene. */
export function Shelf({ layers, chosenId, onChoose, onChange }: Props) {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="shelf">
      <h2 id="shelf" className="text-xl">
        {t('shelf.title')}
      </h2>
      <p className="mt-1.5 text-[0.9375rem] text-dim">{t('shelf.hint')}</p>
      <ul className="mt-2">
        {layers.map((layer) => {
          const { id, volume, muted } = layer;
          const name = t(`layers.${id}`);
          const chosen = id === chosenId;
          return (
            <li
              key={id}
              className={`grid grid-cols-[8.75rem_1fr_auto] items-center gap-2.5 border-b border-rule py-1 sm:grid-cols-[12rem_1fr_auto] wide:grid-cols-[9.25rem_1fr_auto] ${
                chosen ? 'text-accent' : isSilent(layer) ? 'text-dim' : ''
              }`}
            >
              <label className="relative flex min-h-12 cursor-pointer items-center gap-2.5 rounded-lg outline-offset-3 outline-ink has-focus-visible:outline-3">
                <input
                  type="radio"
                  name="sound-to-place"
                  aria-label={t('shelf.place', { name })}
                  checked={chosen}
                  onChange={() => onChoose(id)}
                  className="absolute inset-0 cursor-[inherit] appearance-none outline-none"
                />
                <LayerIcon id={id} />
                <span className={`leading-tight ${chosen ? 'font-bold' : ''}`}>
                  {name}
                  <span className="block text-sm font-normal text-dim tabular-nums">
                    {muted ? t('shelf.muted') : percent(t, volume)}
                  </span>
                </span>
              </label>
              <Slider
                label={t('shelf.volume', { name })}
                value={volume}
                valueText={percent(t, volume)}
                dimmed={muted}
                onChange={(next) => onChange(id, { volume: next })}
              />
              <MuteButton
                label={t('shelf.mute', { name })}
                muted={muted}
                onToggle={() => onChange(id, { muted: !muted })}
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
