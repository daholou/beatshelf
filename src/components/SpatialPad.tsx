import { useRef, type PointerEvent } from 'react';
import { panFromX } from '../audio/params.ts';
import { isSilent, LAYER_NAMES, type LayerId, type LayerState } from '../state/mix.ts';
import { sceneFor } from '../state/scene.ts';
import { depthText, panText } from './format.ts';
import { LayerIcon } from './LayerIcon.tsx';
import { fanOut, handleSize, padPosition, placeAfterDrag, type Place } from './padDrag.ts';
import { SceneArt } from './SceneArt.tsx';
import { Slider } from './Slider.tsx';

const DRAG_AFTER_PX = 4;

interface Props {
  layers: LayerState[];
  chosenId: LayerId;
  onChoose: (id: LayerId) => void;
  onChange: (id: LayerId, change: Partial<Place>) => void;
}

/** A still scene with the sounds in it: far on the horizon, near at the bottom. */
export function SpatialPad({ layers, chosenId, onChoose, onChange }: Props) {
  const chosen = layers.find(({ id }) => id === chosenId) ?? layers[0];
  const name = LAYER_NAMES[chosen.id];
  const shown = layers.filter((layer) => !isSilent(layer) || layer === chosen);
  const fan = fanOut(shown);

  return (
    <section aria-labelledby="pad">
      {/* For pointers only: the shelf and the sliders below do the same by keyboard. */}
      <div
        aria-hidden="true"
        className="relative aspect-square overflow-hidden rounded-[1.125rem] bg-sky text-sm select-none sm:aspect-6/5"
      >
        <SceneArt scene={sceneFor(layers)} />
        <span className="scene-label top-1/4 left-1/2 -translate-x-1/2">Far</span>
        <span className="scene-label bottom-2.5 left-1/2 -translate-x-1/2">Near</span>
        <span className="scene-label top-[58%] left-2.5">Left</span>
        <span className="scene-label top-[58%] right-2.5">Right</span>
        {/* The ground, from the horizon down. Inset, so that handles stay inside the scene. */}
        <div className="absolute inset-x-8.5 top-[31%] bottom-[12%]">
          {shown.map((layer, i) => (
            <Handle
              key={layer.id}
              layer={layer}
              {...fan[i]}
              chosen={layer === chosen}
              onChoose={() => onChoose(layer.id)}
              onMove={(place) => onChange(layer.id, place)}
            />
          ))}
        </div>
      </div>

      <h2 id="pad" className="mt-4 text-xl">
        Place {name}
      </h2>
      <div className="mt-1.5 grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
        <div>
          <div className="flex justify-between">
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
          <div className="flex justify-between">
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
  /** How many handles share this spot, and which of them this is. */
  count: number;
  index: number;
  chosen: boolean;
  onChoose: () => void;
  onMove: (place: Place) => void;
}

function Handle({ layer, count, index, chosen, onChoose, onMove }: HandleProps) {
  const drag = useRef<{ x: number; y: number; place: Place; moving: boolean }>(undefined);
  const { x, y } = padPosition(layer);
  const silent = isSilent(layer);
  const size = handleSize(layer.depth);
  const end = () => (drag.current = undefined);

  // Handles in the same spot stand side by side, all of them inside the scene.
  const step = `min(4.125rem, ${100 / count}%)`;
  const reach = `${(count - 1) / 2} * ${step}`;
  const left = `calc(clamp(${reach}, ${x * 100}%, 100% - ${reach}) + ${index - (count - 1) / 2} * ${step})`;

  function handleDown(event: PointerEvent<HTMLElement>) {
    const { currentTarget: handle, clientX, clientY } = event;
    const area = handle.parentElement;
    if (event.button !== 0 || !area) return;
    handle.setPointerCapture(event.pointerId);
    // Start from where the handle is seen, so that it doesn't jump out of a fan.
    const pan = count > 1 ? panFromX(handle.offsetLeft / area.clientWidth) : layer.pan;
    drag.current = { x: clientX, y: clientY, place: { pan, depth: layer.depth }, moving: false };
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
      title={LAYER_NAMES[layer.id]}
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={end}
      onPointerCancel={end}
      className={`absolute grid -translate-1/2 cursor-grab touch-none place-items-center active:cursor-grabbing ${
        chosen ? 'z-10' : ''
      }`}
      // Far handles look smaller, but stay easy to touch.
      style={{ left, top: `${y * 100}%`, width: Math.max(44, size), height: Math.max(44, size) }}
    >
      <div
        className={`grid place-items-center rounded-full border-2 ${
          silent ? 'border-edge bg-land text-dim' : 'border-land bg-accent text-land'
        } ${chosen ? 'outline-3 outline-ink' : ''}`}
        style={{ width: size, height: size }}
      >
        <LayerIcon id={layer.id} />
      </div>
      {chosen && (
        <span
          className="absolute rounded-md bg-land px-1.5 font-semibold whitespace-nowrap"
          style={{ top: `calc(50% + ${size / 2 + 7}px)` }}
        >
          {LAYER_NAMES[layer.id]}
        </span>
      )}
    </div>
  );
}
