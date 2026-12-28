import { sanitizeMix, type MixState } from './mix.ts';
import { DEFAULT_MIX } from './presets.ts';

const PREFIX = '#s=';
const MAX_LENGTH = 4096;

export interface LoadedMix {
  mix: MixState;
  /** The address held a link that could not be read, so this is the default mix. */
  damaged: boolean;
}

/** The mix as the part of the address after the page: `#s=...` */
export function encodeMix(mix: MixState): string {
  const json = JSON.stringify(mix, (_key, value: unknown) =>
    typeof value === 'number' ? Math.round(value * 100) / 100 : value,
  );
  return PREFIX + btoa(json).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

/** Whether the address holds a mix, readable or not. */
export function hasLink(hash: string): boolean {
  return hash.startsWith(PREFIX);
}

/** Reads `location.hash`, which anyone can have written. Never throws. */
export function decodeMix(hash: string): LoadedMix {
  if (!hasLink(hash)) return { mix: DEFAULT_MIX, damaged: false };
  const mix = hash.length <= MAX_LENGTH ? parse(hash.slice(PREFIX.length)) : undefined;
  return { mix: mix ?? DEFAULT_MIX, damaged: mix === undefined };
}

function parse(encoded: string): MixState | undefined {
  try {
    const json = atob(encoded.replaceAll('-', '+').replaceAll('_', '/'));
    return sanitizeMix(JSON.parse(json), DEFAULT_MIX.theme);
  } catch {
    return undefined;
  }
}

/** Puts the mix in the address without adding a Back-button step, and returns the full link. */
export function writeLink(mix: MixState): string {
  history.replaceState(history.state, '', encodeMix(mix));
  return location.href;
}
