import type { AudioEngine } from '../audio/types.ts';

/** Minimal lock-screen play and pause, where the browser offers them. */
export function connectMediaSession(engine: AudioEngine): void {
  if (!('mediaSession' in navigator)) return;
  const { mediaSession } = navigator;
  mediaSession.metadata = new MediaMetadata({ title: 'BeatShelf' });
  mediaSession.setActionHandler('play', () => void engine.play());
  mediaSession.setActionHandler('pause', () => engine.pause());
  engine.subscribe(() => {
    mediaSession.playbackState = engine.getStatus().playing ? 'playing' : 'paused';
  });
}
