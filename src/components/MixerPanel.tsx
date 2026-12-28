import { LAYER_NAMES, type LayerId, type LayerState } from '../state/mix.ts';
import { percent } from './format.ts';
import { MuteButton } from './MuteButton.tsx';
import { Slider } from './Slider.tsx';

interface Props {
  layers: LayerState[];
  onChange: (id: LayerId, change: Partial<Pick<LayerState, 'volume' | 'muted'>>) => void;
}

export function MixerPanel({ layers, onChange }: Props) {
  return (
    <section aria-labelledby="mixer" className="panel rounded-3xl p-4 sm:p-6">
      <h2 id="mixer" className="text-lg font-medium">
        Mixer
      </h2>
      <ul className="mt-2 divide-y divide-line">
        {layers.map(({ id, volume, muted }) => {
          const name = LAYER_NAMES[id];
          return (
            <li
              key={id}
              className={`grid grid-cols-[1fr_auto_auto] items-center gap-x-4 py-3 sm:grid-cols-[8rem_1fr_3rem_auto] ${
                muted ? 'text-dim' : ''
              }`}
            >
              <span>{name}</span>
              <span className="text-right tabular-nums sm:order-1">{percent(volume)}</span>
              <div className="col-span-2 sm:col-span-1">
                <Slider
                  label={`${name} volume`}
                  value={volume}
                  valueText={percent(volume)}
                  dimmed={muted}
                  onChange={(next) => onChange(id, { volume: next })}
                />
              </div>
              <div className="col-start-3 row-span-2 row-start-1 sm:order-2 sm:col-start-auto sm:row-span-1 sm:row-start-auto">
                <MuteButton
                  label={`Mute ${name}`}
                  muted={muted}
                  onToggle={() => onChange(id, { muted: !muted })}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
