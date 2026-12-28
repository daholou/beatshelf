import { useRef, useState, type PointerEvent } from 'react';
import { LAYER_NAMES, type LayerId, type LayerState } from '../state/mix.ts';
import { depthText, panText } from './format.ts';
import { LayerIcon } from './LayerIcon.tsx';
import { padPosition, placeAfterDrag, type Place } from './padDrag.ts';
import { Slider } from './Slider.tsx';

const DRAG_AFTER_PX = 4;

interface Props {
  layers: LayerState[];
  onChange: (id: LayerId, change: Partial<Place>) => void;
}

const isSilent = ({ volume, muted }: LayerState) => volume === 0 || muted;

export function SpatialPad({ layers, onChange }: Props) {
  const [chosenId, setChosenId] = useState<LayerId>(
    () => (layers.find((layer) => !isSilent(layer)) ?? layers[0]).id,
  );
  const chosen = layers.find(({ id }) => id === chosenId) ?? layers[0];
  const name = LAYER_NAMES[chosen.id];

  return (
    <section aria-labelledby="pad" className="panel rounded-3xl p-4 sm:p-6">
      <h2 id="pad" className="text-lg font-medium">
        Placement
      </h2>
      {/* For pointers only: the choices and sliders below do the same by keyboard. */}
      <div
        aria-hidden="true"
        className="relative mx-auto mt-3 aspect-square w-full max-w-md rounded-2xl border border-line bg-night/60 text-sm text-dim select-none"
      >
        <div className="absolute inset-x-0 top-1/2 border-t border-white/10" />
        <div className="absolute inset-y-0 left-1/2 border-l border-white/10" />
        <span className="absolute top-2 left-1/2 -translate-x-1/2">Near</span>
        <span className="absolute bottom-2 left-1/2 -translate-x-1/2">Far</span>
        <span className="absolute top-1/2 left-3 -translate-y-1/2">Left</span>
        <span className="absolute top-1/2 right-3 -translate-y-1/2">Right</span>
        {/* Inset by half a handle, so handles stay inside the pad. */}
        <div className="absolute inset-[1.375rem]">
          {layers.map((layer) => (
            <Handle
              key={layer.id}
              layer={layer}
              chosen={layer.id === chosen.id}
              onChoose={() => setChosenId(layer.id)}
              onMove={(place) => onChange(layer.id, place)}
            />
          ))}
        </div>
      </div>

      <fieldset className="mt-4">
        <legend className="text-sm text-dim">Sound to place</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {layers.map((layer) => (
            <label
              key={layer.id}
              className={`relative flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 outline-offset-3 outline-ink has-focus-visible:outline-3 ${
                layer.id === chosen.id
                  ? 'border-accent bg-accent text-night'
                  : `border-line hover:bg-white/10 ${isSilent(layer) ? 'text-dim' : ''}`
              }`}
            >
              <input
                type="radio"
                name="sound-to-place"
                checked={layer.id === chosen.id}
                onChange={() => setChosenId(layer.id)}
                className="absolute inset-0 cursor-pointer appearance-none outline-none"
              />
              <LayerIcon id={layer.id} />
              {LAYER_NAMES[layer.id]}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2">
        <div>
          <div className="flex justify-between text-sm">
            <span>Left / right</span>
            <span className="tabular-nums">{panText(chosen.pan)}</span>
          </div>
          <Slider
            label={`${name}, left to right`}
            value={chosen.pan}
            valueText={panText(chosen.pan)}
            min={-1}
            centered
            dimmed={isSilent(chosen)}
            onChange={(pan) => onChange(chosen.id, { pan })}
          />
        </div>
        <div>
          <div className="flex justify-between text-sm">
            <span>Far / near</span>
            <span className="tabular-nums">{depthText(chosen.depth)}</span>
          </div>
          <Slider
            label={`${name}, far to near`}
            value={chosen.depth}
            valueText={depthText(chosen.depth)}
            dimmed={isSilent(chosen)}
            onChange={(depth) => onChange(chosen.id, { depth })}
          />
        </div>
      </div>
    </section>
  );
}

interface HandleProps {
  layer: LayerState;
  chosen: boolean;
  onChoose: () => void;
  onMove: (place: Place) => void;
}

function Handle({ layer, chosen, onChoose, onMove }: HandleProps) {
  const drag = useRef<{ x: number; y: number; place: Place; moving: boolean }>(undefined);
  const { x, y } = padPosition(layer);
  const silent = isSilent(layer);
  const end = () => (drag.current = undefined);

  function handleDown(event: PointerEvent) {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const { pan, depth } = layer;
    drag.current = { x: event.clientX, y: event.clientY, place: { pan, depth }, moving: false };
    onChoose();
  }

  function handleMove(event: PointerEvent) {
    const now = drag.current;
    const area = event.currentTarget.parentElement;
    if (!now || !area) return;
    if (!now.moving) {
      // A tap only chooses the sound, even if the finger trembles.
      if (Math.hypot(event.clientX - now.x, event.clientY - now.y) < DRAG_AFTER_PX) return;
      now.moving = true;
    }
    const { clientWidth, clientHeight } = area;
    onMove(
      placeAfterDrag(now.place, event.clientX - now.x, event.clientY - now.y, clientWidth, clientHeight),
    );
  }

  return (
    <div
      data-handle={layer.id}
      title={LAYER_NAMES[layer.id]}
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={end}
      onPointerCancel={end}
      className={`absolute grid size-11 -translate-1/2 cursor-grab touch-none place-items-center rounded-full border-2 active:cursor-grabbing ${
        silent ? 'border-line bg-panel text-dim' : 'border-night bg-accent text-night'
      } ${chosen ? 'z-20 outline-3 outline-ink' : silent ? '' : 'z-10'}`}
      style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
    >
      <LayerIcon id={layer.id} />
    </div>
  );
}
