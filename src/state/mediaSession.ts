import type { AudioEngine } from '../audio/types.ts';

/** Minimal lock-screen play and pause, where the browser offers them. */
export function connectMediaSession(engine: AudioEngine): void {
  if (!('mediaSession' in navigator)) return;
  const { mediaSession } = navigator;
  mediaSession.setActionHandler('play', () => void engine.play());
  mediaSession.setActionHandler('pause', () => engine.pause());
  engine.subscribe(() => {
    mediaSession.playbackState = engine.getStatus().playing ? 'playing' : 'paused';
  });
}

/** Shows what is playing on the lock screen. */
export function showOnLockScreen(title: string): void {
  if (!('mediaSession' in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({
    title,
    artist: 'BeatShelf',
    artwork: [{ src: '/icon-512.png', sizes: '512x512', type: 'image/png' }],
  });
}
