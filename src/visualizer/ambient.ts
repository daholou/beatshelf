import type { AudioEngine } from '../audio/types.ts';
import { glowFromSound } from './bands.ts';
import { emberAt, presence, streakAt } from './particles.ts';

const FRAME_MS = 1000 / 30;
const MAX_PIXEL_RATIO = 2;
const FADE_SEC = 0.5;
const GLOW_SEC = 0.5; // how slowly the glow follows the sound, so it never flashes
const LEVEL_SEC = 0.3;

export interface Levels {
  /** 0..1 */
  rain: number;
  /** 0..1 */
  embers: number;
}

export interface Ambient {
  setLevels(levels: Levels): void;
  /** Call when the theme has changed. */
  readColors(): void;
  dispose(): void;
}

/**
 * Draws the moving background, and runs no loop at all unless there is something to move: not when
 * paused, in a hidden tab, or for people who prefer reduced motion.
 */
export function createAmbient(canvas: HTMLCanvasElement, engine: AudioEngine): Ambient {
  const context = canvas.getContext('2d');
  if (!context) return { setLevels() {}, readColors() {}, dispose() {} };
  const g = context;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let target: Levels = { rain: 0, embers: 0 };
  const shown = { rain: 0, embers: 0, glow: 0, all: 0 };
  let colors = readColors();
  let frame: number | undefined;
  let last = 0;
  let seconds = 0;

  function readColors() {
    const style = getComputedStyle(canvas);
    const color = (name: string) => style.getPropertyValue(`--color-${name}`).trim();
    return { glow: color('accent'), rain: color('ink'), embers: color('ember') };
  }

  /** Starts or stops the loop, whichever the current situation calls for. */
  function update() {
    const { playing } = engine.getStatus();
    if (reducedMotion.matches || document.hidden) {
      stop();
      if (!playing || reducedMotion.matches) clear();
    } else if (frame === undefined && (playing || shown.all > 0)) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  function stop() {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
  }

  function clear() {
    shown.all = 0;
    g.clearRect(0, 0, canvas.width, canvas.height);
  }

  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    const elapsed = now - last;
    if (elapsed < FRAME_MS - 4) return; // the screen refreshes faster than we need to draw
    last = now;
    const step = Math.min(elapsed / 1000, 0.1);
    const { playing } = engine.getStatus();
    shown.all = Math.min(1, Math.max(0, shown.all + (playing ? step : -step) / FADE_SEC));
    if (shown.all === 0 && !playing) {
      stop();
      clear();
      return;
    }
    const follow = (value: number, goal: number, sec: number) =>
      value + (goal - value) * (1 - Math.exp(-step / sec));
    if (playing) shown.glow = follow(shown.glow, glowFromSound(engine.getAnalyserData()), GLOW_SEC);
    shown.rain = follow(shown.rain, target.rain, LEVEL_SEC);
    shown.embers = follow(shown.embers, target.embers, LEVEL_SEC);
    seconds += step;
    draw();
  }

  function draw() {
    const { width, height } = canvas;
    const unit = Math.min(devicePixelRatio, MAX_PIXEL_RATIO);
    const area = (width * height) / unit ** 2;
    g.clearRect(0, 0, width, height);
    drawGlow(width, height);
    drawRain(width, height, unit, Math.min(180, Math.max(50, area / 6000)));
    drawEmbers(width, height, unit, Math.min(90, Math.max(30, area / 11000)));
    g.globalAlpha = 1;
  }

  function drawGlow(width: number, height: number) {
    // A circle stretched to the width of the screen, centered on the bottom edge.
    g.save();
    g.translate(width / 2, height);
    g.scale(width * 0.75, height * 0.8);
    const light = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    light.addColorStop(0, colors.glow);
    light.addColorStop(1, 'transparent');
    g.fillStyle = light;
    g.globalAlpha = 0.45 * shown.glow * shown.all;
    g.fillRect(-1, -1, 2, 1);
    g.restore();
  }

  function drawRain(width: number, height: number, unit: number, count: number) {
    g.strokeStyle = colors.rain;
    g.lineWidth = 1.25 * unit;
    g.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const visible = presence(i, count, shown.rain);
      if (visible === 0) break;
      const { x, y, alpha } = streakAt(i, seconds);
      const length = (14 + 16 * alpha) * unit;
      g.globalAlpha = 0.4 * alpha * visible * shown.all;
      g.beginPath();
      g.moveTo(x * width, y * height);
      g.lineTo(x * width - length * 0.08, y * height + length);
      g.stroke();
    }
  }

  function drawEmbers(width: number, height: number, unit: number, count: number) {
    g.fillStyle = colors.embers;
    for (let i = 0; i < count; i++) {
      const visible = presence(i, count, shown.embers);
      if (visible === 0) break;
      const { x, y, alpha } = emberAt(i, seconds);
      const radius = (1.2 + (i % 4) * 0.4) * unit;
      // A faint halo, then the spark itself.
      for (const [size, strength] of [[3, 0.15], [1, 0.85]]) {
        g.globalAlpha = strength * alpha * visible * shown.all;
        g.beginPath();
        g.arc(x * width, y * height, radius * size, 0, 2 * Math.PI);
        g.fill();
      }
    }
  }

  const resizing = new ResizeObserver(() => {
    const ratio = Math.min(devicePixelRatio, MAX_PIXEL_RATIO);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    if (frame !== undefined) draw(); // resizing empties the canvas
  });
  resizing.observe(canvas);
  const unsubscribe = engine.subscribe(update);
  document.addEventListener('visibilitychange', update);
  reducedMotion.addEventListener('change', update);
  update();

  return {
    setLevels(levels) {
      target = levels;
    },
    readColors() {
      colors = readColors();
    },
    dispose() {
      stop();
      resizing.disconnect();
      unsubscribe();
      document.removeEventListener('visibilitychange', update);
      reducedMotion.removeEventListener('change', update);
    },
  };
}
