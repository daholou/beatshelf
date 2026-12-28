import { useRef, type PointerEvent } from 'react';
import { touchIntent, valueAfterDrag } from './touchDrag.ts';

interface Drag {
  intent: 'slide' | 'scroll' | undefined;
  x: number;
  y: number;
  value: number;
}

interface Options {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

/**
 * Replaces the browser's own touch handling of a slider. That one moves the thumb to the finger as
 * soon as it touches, so starting to scroll the page there would change the value.
 */
export function useTouchDrag({ value, min, max, onChange }: Options) {
  const drag = useRef<Drag>(undefined);
  const end = () => (drag.current = undefined);

  return {
    /** While true, ignore the changes the browser makes itself. */
    isTouching: () => drag.current !== undefined,
    handlers: {
      onPointerDown(event: PointerEvent) {
        if (event.pointerType !== 'touch' || !event.isPrimary) return;
        drag.current = { intent: undefined, x: event.clientX, y: event.clientY, value };
      },
      onPointerMove(event: PointerEvent) {
        const now = drag.current;
        if (!now || event.pointerType !== 'touch' || !event.isPrimary) return;
        if (now.intent === undefined) {
          now.intent = touchIntent(event.clientX - now.x, event.clientY - now.y);
          if (now.intent) now.x = event.clientX; // slide from here, so the value doesn't jump
        } else if (now.intent === 'slide') {
          const { clientWidth, clientHeight } = event.currentTarget;
          // The thumb is as wide as the slider is high, and stays inside the track.
          const trackPx = clientWidth - clientHeight;
          onChange(valueAfterDrag(now.value, event.clientX - now.x, trackPx, min, max));
        }
      },
      onPointerCancel() {
        if (drag.current) drag.current.intent = 'scroll';
      },
      // Not on pointer up or cancel: the browser's slider keeps following the finger until here.
      onTouchEnd: end,
      onTouchCancel: end,
    },
  };
}
