import { useEffect, useRef } from 'react';
import type { AudioEngine } from '../audio/types.ts';
import type { ThemeId } from '../state/mix.ts';
import { createAmbient, type Ambient } from './ambient.ts';

interface Props {
  engine: AudioEngine;
  theme: ThemeId;
  /** 0..1 */
  rain: number;
  /** 0..1 */
  embers: number;
}

/** The moving background. It draws itself, so React never renders a frame. */
export function AmbientCanvas({ engine, theme, rain, embers }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const ambient = useRef<Ambient>(undefined);

  useEffect(() => {
    if (!canvas.current) return;
    const created = createAmbient(canvas.current, engine);
    ambient.current = created;
    return () => created.dispose();
  }, [engine]);

  useEffect(() => ambient.current?.setLevels({ rain, embers }), [engine, rain, embers]);

  useEffect(() => ambient.current?.readColors(), [engine, theme]);

  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 size-full"
    />
  );
}
