import type { MixState } from './mix.ts';
import { decodeMix, encodeMix, hasLink, type LoadedMix } from './urlState.ts';

// The app's first name. Changing it would lose what people have saved.
const KEY = 'beatshelf.mix';

/** The mix to open: the link's if there is one, otherwise the last one saved, or the default. */
export function chooseMix(hash: string, saved: string | null): LoadedMix {
  if (!hasLink(hash) && saved) {
    const last = decodeMix(saved);
    if (!last.damaged) return last;
  }
  return decodeMix(hash);
}

/** Reads the address and this device's storage. */
export function loadMix(): LoadedMix {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch {
    // Storage can be blocked. The app then works without remembering.
  }
  return chooseMix(location.hash, saved);
}

/** Remembers the mix on this device, in the same form as a link. */
export function saveMix(mix: MixState): void {
  try {
    localStorage.setItem(KEY, encodeMix(mix));
  } catch {
    // Blocked or full: see above.
  }
}
