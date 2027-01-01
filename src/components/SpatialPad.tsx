import { useRef, useState, type PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { panFromX } from '../audio/params.ts';
import { isSilent, type LayerId, type LayerState } from '../state/mix.ts';
import { sceneFor } from '../state/scene.ts';
import { depthText, panText } from './format.ts';
import { LayerIcon } from './LayerIcon.tsx';
import {
  handleSize,
  padPosition,
  placeAfterDrag,
  seatHandles,
  seatLeft,
  type Place,
  type Seat,
} from './padDrag.ts';
import { SceneArt } from './SceneArt.tsx';
import { Slider } from './Slider.tsx';

const DRAG_AFTER_PX = 4;

interface Props {
  layers: LayerState[];
  /** Changes when the whole mix is replaced. The handles are then arranged anew. */
  arrangement: unknown;
  chosenId: LayerId;
  onChoose: (id: LayerId) => void;
  onChange: (id: LayerId, change: Partial<Place>) => void;
}

/** A still scene with the sounds in it: far on the horizon, near at the bottom. */
export function SpatialPad({ layers, arrangement, chosenId, onChoose, onChange }: Props) {
  const { t } = useTranslation();
  const chosen = layers.find(({ id }) => id === chosenId) ?? layers[0];
  const name = t(`layers.${chosen.id}`);
  const shown = layers.filter((layer) => !isSilent(layer) || layer === chosen);

  // Seats depend on the previous ones, so they are updated here only when something changed.
  const [last, setLast] = useState<{ layers: LayerState[]; chosen: LayerState; arrangement: unknown; seats: Seat[] }>();
  let seats = last?.seats ?? [];
  if (last?.layers !== layers || last.chosen !== chosen || last.arrangement !== arrangement) {
    seats = seatHandles(shown, last?.arrangement === arrangement ? seats : []);
    setLast({ layers, chosen, arrangement, seats });
  }

  return (
    <section aria-labelledby="pad">
      {/* For pointers only: the shelf and the sliders below do the same by keyboard. */}
      <div
        aria-hidden="true"
        className="relative aspect-square overflow-hidden rounded-[1.125rem] bg-sky text-sm select-none sm:aspect-6/5"
      >
        <SceneArt scene={sceneFor(layers)} />
        <span className="scene-label top-1/4 left-1/2 -translate-x-1/2">{t('scene.far')}</span>
        <span className="scene-label bottom-2.5 left-1/2 -translate-x-1/2">{t('scene.near')}</span>
        <span className="scene-label top-[58%] left-2.5">{t('scene.left')}</span>
        <span className="scene-label top-[58%] right-2.5">{t('scene.right')}</span>
        {/* The ground, from the horizon down. Inset, so that handles stay inside the scene. */}
        <div className="absolute inset-x-8.5 top-[31%] bottom-[12%]">
          {shown.map((layer, i) => (
            <Handle
              key={layer.id}
              layer={layer}
              seat={seats[i]}
              chosen={layer === chosen}
              onChoose={() => onChoose(layer.id)}
              onMove={(place) => onChange(layer.id, place)}
            />
          ))}
        </div>
      </div>

      <h2 id="pad" className="mt-4 text-xl">
        {t('scene.title', { name })}
      </h2>
      <div className="mt-1.5 grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
        <div>
          <div className="flex justify-between">
            <span>{t('scene.pan')}</span>
            <span className="tabular-nums">{panText(t, chosen.pan)}</span>
          </div>
          <Slider
            label={t('scene.panOf', { name })}
            value={chosen.pan}
            valueText={panText(t, chosen.pan)}
            min={-1}
            centered
            dimmed={isSilent(chosen)}
            onChange={(pan) => onChange(chosen.id, { pan })}
          />
        </div>
        <div>
          <div className="flex justify-between">
            <span>{t('scene.depth')}</span>
            <span className="tabular-nums">{depthText(t, chosen.depth)}</span>
          </div>
          <Slider
            label={t('scene.depthOf', { name })}
            value={chosen.depth}
            valueText={depthText(t, chosen.depth)}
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
  seat: Seat;
  chosen: boolean;
  onChoose: () => void;
  onMove: (place: Place) => void;
}

function Handle({ layer, seat, chosen, onChoose, onMove }: HandleProps) {
  const { t } = useTranslation();
  const name = t(`layers.${layer.id}`);
  const drag = useRef<{ x: number; y: number; place: Place; moving: boolean }>(undefined);
  const [held, setHeld] = useState(false);
  const { x, y } = padPosition(layer);
  const silent = isSilent(layer);
  const size = handleSize(layer.depth);
  const end = () => {
    drag.current = undefined;
    setHeld(false);
  };

  function handleDown(event: PointerEvent<HTMLElement>) {
    const { currentTarget: handle, clientX, clientY } = event;
    const area = handle.parentElement;
    if (event.button !== 0 || !area) return;
    handle.setPointerCapture(event.pointerId);
    // Start from where the handle is seen, so that it doesn't jump out of a row.
    const pan = seat.first < seat.last ? panFromX(handle.offsetLeft / area.clientWidth) : layer.pan;
    drag.current = { x: clientX, y: clientY, place: { pan, depth: layer.depth }, moving: false };
    setHeld(true);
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
      title={name}
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={end}
      onPointerCancel={end}
      className={`absolute grid -translate-1/2 cursor-grab touch-none place-items-center active:cursor-grabbing ${
        chosen ? 'z-10' : ''
      } ${held ? '' : 'glide'}`}
      // Far handles look smaller, but stay easy to touch.
      style={{ left: seatLeft(x, seat), top: `${y * 100}%`, width: Math.max(44, size), height: Math.max(44, size) }}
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
          {name}
        </span>
      )}
    </div>
  );
}
