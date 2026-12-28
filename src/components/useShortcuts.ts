import { useEffect, useEffectEvent } from 'react';
import { shortcutFor, type Shortcut } from './shortcuts.ts';

const CONTROLS = 'a, button, input, select, textarea';

/** Keyboard shortcuts for the whole page. */
export function useShortcuts(actions: Record<Shortcut, () => void>) {
  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    const onControl = document.activeElement?.matches(CONTROLS) ?? false;
    const shortcut = shortcutFor(event, onControl);
    if (!shortcut) return;
    event.preventDefault(); // Space would scroll
    actions[shortcut]();
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => handleKey(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);
}
