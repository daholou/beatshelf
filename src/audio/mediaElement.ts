import { quietWav } from './wav.ts';

/** Shorter sounds count as brief notifications, and get no media controls. */
const SECONDS = 10;

export interface MediaElement {
  /** Must be called directly in a user gesture. */
  play(): void;
  pause(): void;
  dispose(): void;
}

/**
 * Browsers show media controls only for audio or video elements, not for Web Audio alone.
 * This plays an inaudible loop next to the real sound, so the lock screen offers play and pause.
 * `onChange` reports when the system, not the app, pauses or resumes it.
 */
export function createMediaElement(onChange: (playing: boolean) => void): MediaElement {
  const url = URL.createObjectURL(new Blob([quietWav(SECONDS)], { type: 'audio/wav' }));
  const element = new Audio(url);
  element.loop = true;
  let wanted = false;
  // Events arrive late, so compare the element's real state with what the app last asked for.
  const report = () => {
    if (element.paused === !wanted) return;
    wanted = !element.paused;
    onChange(wanted);
  };
  element.addEventListener('pause', report);
  element.addEventListener('play', report);

  return {
    play() {
      wanted = true;
      // Without it the sound still plays, only the controls are missing.
      element.play().catch((error: unknown) => {
        if (wanted) console.warn('No media controls:', error);
      });
    },
    pause() {
      wanted = false;
      element.pause();
    },
    dispose() {
      wanted = false;
      element.removeEventListener('pause', report);
      element.removeEventListener('play', report);
      element.pause();
      element.removeAttribute('src');
      URL.revokeObjectURL(url);
    },
  };
}
