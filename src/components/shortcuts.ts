export type Shortcut = 'togglePlay' | 'toggleMute';

interface KeyPress {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  repeat: boolean;
}

/** What a key press should do. `onControl` is whether a button, slider or other control has focus. */
export function shortcutFor(press: KeyPress, onControl: boolean): Shortcut | undefined {
  if (press.ctrlKey || press.metaKey || press.altKey || press.repeat) return undefined;
  if (press.key === ' ') return onControl ? undefined : 'togglePlay'; // Space already presses the control
  return press.key.toLowerCase() === 'm' ? 'toggleMute' : undefined;
}
