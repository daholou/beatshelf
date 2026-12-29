import { isSilent, type LayerState, type MixState } from '../state/mix.ts';
import { createSharedBuffers } from './buffers.ts';
import { createChannelStrip } from './channelStrip.ts';
import { createLayer, LAYERS, type LayerDefinition } from './layers/index.ts';
import { createMediaElement, type MediaElement } from './mediaElement.ts';
import { createMasterChain, type MasterChain } from './master.ts';
import type {
  AudioEngine,
  ChannelStrip,
  EngineStatus,
  LayerGenerator,
  SharedBuffers,
} from './types.ts';

const SUSPEND_AFTER_MS = 300;
const SLEEP_FADE_SEC = 30;
/** Long enough that moving a slider or toggling mute doesn't restart the sound each time. */
const STOP_SILENT_AFTER_MS = 5000;

interface Graph {
  ctx: AudioContext;
  master: MasterChain;
  layers: Map<string, Layer>;
}

interface Layer {
  definition: LayerDefinition;
  strip: ChannelStrip;
  /** Only exists while the layer can be heard, to spare the battery. */
  generator?: LayerGenerator;
  /** Set while a silent layer waits to be stopped. */
  stopTimer?: ReturnType<typeof setTimeout>;
}

/** Tells phones this is media playback, where the browser supports it (iOS Safari). */
function requestPlaybackSession(): void {
  const { audioSession } = navigator as Navigator & { audioSession?: { type: string } };
  if (audioSession) audioSession.type = 'playback';
}

export function createAudioEngine(initialMix: MixState): AudioEngine {
  let mix = initialMix;
  let status: EngineStatus = { playing: false, masterMuted: false, sleepRemainingSec: null };
  let graph: Graph | undefined;
  let buffers: SharedBuffers | undefined;
  /** What the user last asked for. `status.playing` is what is really happening. */
  let wanted = false;
  let media: MediaElement | undefined;
  let suspendTimer: ReturnType<typeof setTimeout> | undefined;
  /** Set while a sleep timer runs. It only updates the time left: the fade itself is already planned. */
  let sleepTicker: ReturnType<typeof setInterval> | undefined;
  const listeners = new Set<() => void>();

  // Prepare the sounds once the page has loaded, so the first play() is immediate.
  const prepareTimer = setTimeout(() => (buffers ??= createSharedBuffers(Math.random)));

  function setStatus(change: Partial<EngineStatus>) {
    status = { ...status, ...change };
    for (const listener of listeners) listener();
  }

  function handleStateChange(ctx: AudioContext, master: MasterChain) {
    if (ctx.state !== 'running' && status.playing) {
      // The system stopped the sound, for example for a phone call.
      wanted = false;
      media?.pause();
      dropSleepTimer(master);
      master.fadeTo(0);
      setStatus({ playing: false, sleepRemainingSec: null });
    } else if (ctx.state === 'running' && !wanted && suspendTimer === undefined) {
      void ctx.suspend(); // The system resumed it, but the user has not.
    }
  }

  function buildGraph(): Graph {
    requestPlaybackSession();
    const ctx = new AudioContext({ latencyHint: 'playback' });
    const sounds = (buffers ??= createSharedBuffers(Math.random));
    const master = createMasterChain(ctx, {
      volume: mix.masterVolume,
      muted: status.masterMuted,
      fade: 0,
    });
    const layers = new Map<string, Layer>();
    for (const definition of LAYERS) {
      const state = mix.layers.find(({ id }) => id === definition.id);
      if (!state) throw new Error(`Missing layer in the mix: ${definition.id}`);
      const layer: Layer = { definition, strip: createChannelStrip(ctx, state) };
      layer.strip.output.connect(master.input);
      layers.set(definition.id, layer);
      if (!isSilent(state)) startLayer(layer, ctx, sounds);
    }
    ctx.onstatechange = () => handleStateChange(ctx, master);
    return { ctx, master, layers };
  }

  function startLayer(layer: Layer, ctx: AudioContext, sounds: SharedBuffers) {
    const generator = createLayer(layer.definition, ctx, sounds, Math.random);
    generator.output.connect(layer.strip.input);
    generator.start(ctx.currentTime);
    layer.generator = generator;
  }

  function stopLayer(layer: Layer, ctx: AudioContext) {
    layer.stopTimer = undefined;
    layer.generator?.stop(ctx.currentTime);
    layer.generator?.dispose();
    layer.generator = undefined;
  }

  /** Generates only what can be heard. The channel strip does the fading, so neither change clicks. */
  function startOrStop(layer: Layer, silent: boolean, ctx: AudioContext) {
    if (!silent) {
      clearTimeout(layer.stopTimer);
      layer.stopTimer = undefined;
      if (!layer.generator) startLayer(layer, ctx, (buffers ??= createSharedBuffers(Math.random)));
    } else if (layer.generator && layer.stopTimer === undefined) {
      layer.stopTimer = setTimeout(() => stopLayer(layer, ctx), STOP_SILENT_AFTER_MS);
    }
  }

  function applyStrip(strip: ChannelStrip, before: LayerState | undefined, after: LayerState) {
    if (before?.volume !== after.volume) strip.setVolume(after.volume);
    if (before?.muted !== after.muted) strip.setMuted(after.muted);
    if (before?.pan !== after.pan) strip.setPan(after.pan);
    if (before?.depth !== after.depth) strip.setDepth(after.depth);
  }

  /** Fades out, then stops the audio clock once the fade is inaudible. */
  function fadeOutAndSuspend({ ctx, master }: Graph) {
    master.fadeTo(0);
    clearTimeout(suspendTimer);
    suspendTimer = setTimeout(() => {
      suspendTimer = undefined;
      void ctx.suspend();
    }, SUSPEND_AFTER_MS);
  }

  function pause() {
    wanted = false;
    media?.pause();
    if (!graph || !status.playing) return;
    dropSleepTimer(graph.master);
    fadeOutAndSuspend(graph);
    setStatus({ playing: false, sleepRemainingSec: null });
  }

  function dropSleepTimer(master: MasterChain) {
    if (sleepTicker === undefined) return;
    clearInterval(sleepTicker);
    sleepTicker = undefined;
    master.dropPlannedFade();
  }

  function startSleepTimer(minutes: number) {
    if (!graph || !status.playing) return;
    const { ctx, master } = graph;
    if (sleepTicker !== undefined) {
      dropSleepTimer(master);
      master.fadeTo(1);
    }
    const endsAt = ctx.currentTime + minutes * 60;
    master.planFadeOut(endsAt - SLEEP_FADE_SEC, endsAt);
    const tick = () => {
      const sleepRemainingSec = Math.ceil(endsAt - ctx.currentTime);
      if (sleepRemainingSec <= 0) pause();
      else setStatus({ sleepRemainingSec });
    };
    sleepTicker = setInterval(tick, 1000);
    tick();
  }

  async function play() {
    wanted = true;
    clearTimeout(suspendTimer);
    suspendTimer = undefined;
    media ??= createMediaElement(handleMediaChange);
    media.play(); // before any await, so it still counts as part of the user's gesture
    graph ??= buildGraph();
    await graph.ctx.resume();
    if (!wanted) {
      fadeOutAndSuspend(graph); // paused again while the sound was starting
      return;
    }
    graph.master.fadeTo(1);
    if (!status.playing) setStatus({ playing: true });
  }

  /** Follows the system, for example when another app takes over the sound. */
  function handleMediaChange(playing: boolean) {
    if (playing) play().catch(console.error);
    else pause();
  }

  return {
    play,
    pause,
    applyMix(next) {
      const previous = mix;
      mix = next;
      if (!graph) return;
      if (previous.masterVolume !== next.masterVolume) {
        graph.master.setLevel(next.masterVolume, status.masterMuted);
      }
      for (const state of next.layers) {
        const layer = graph.layers.get(state.id);
        if (!layer) continue;
        startOrStop(layer, isSilent(state), graph.ctx);
        applyStrip(layer.strip, previous.layers.find(({ id }) => id === state.id), state);
      }
    },
    setMasterMuted(masterMuted) {
      setStatus({ masterMuted });
      graph?.master.setLevel(mix.masterVolume, masterMuted);
    },
    startSleepTimer,
    cancelSleepTimer() {
      if (!graph || sleepTicker === undefined) return;
      dropSleepTimer(graph.master);
      graph.master.fadeTo(1);
      setStatus({ sleepRemainingSec: null });
    },
    getStatus: () => status,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    dispose() {
      wanted = false;
      clearTimeout(prepareTimer);
      clearTimeout(suspendTimer);
      clearInterval(sleepTicker);
      listeners.clear();
      media?.dispose();
      media = undefined;
      if (!graph) return;
      graph.ctx.onstatechange = null;
      for (const layer of graph.layers.values()) {
        clearTimeout(layer.stopTimer);
        stopLayer(layer, graph.ctx);
      }
      void graph.ctx.close();
      graph = undefined;
    },
  };
}
