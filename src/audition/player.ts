import { createSharedBuffers } from '../audio/buffers.ts';
import { createChannelStrip } from '../audio/channelStrip.ts';
import { createLayer, LAYERS, type LayerDefinition } from '../audio/layers/index.ts';
import { createMasterChain, type MasterChain } from '../audio/master.ts';
import { createRandom } from '../audio/random.ts';
import { glide } from '../audio/smoothing.ts';
import type { LayerGenerator, SharedBuffers } from '../audio/types.ts';
import type { LayerId } from '../state/mix.ts';
import { runChecks, type CheckResult } from './checks.ts';
import { createViews, measureMatchingGains, STRIP_DEFAULTS, viewNames } from './views.ts';

const BALANCE_VOLUME = 0.6;

export type NowPlaying =
  | { kind: 'layer'; id: LayerId; view: string }
  | { kind: 'balance' }
  | null;

interface Voice {
  gates: Map<string, GainNode>;
  generators: LayerGenerator[];
  output: GainNode;
}

export interface Balance {
  /** Change to the layer's trim, in decibels. */
  decibels: number;
  on: boolean;
}

const toGain = ({ decibels, on }: Balance) => (on ? 10 ** (decibels / 20) : 0);

/** Plays layers for the listening page. Kept apart from the app's engine on purpose. */
export class AuditionPlayer {
  private buffers: SharedBuffers;
  private seed: number;
  private volume: number;
  private audio: { ctx: AudioContext; master: MasterChain } | undefined;
  private voice: Voice | undefined;
  private now: NowPlaying = null;
  /** Increases with each request, so a slow measurement cannot start an outdated sound. */
  private request = 0;
  private readonly matching = new Map<LayerId, Promise<Record<string, number>>>();
  private readonly listeners = new Set<() => void>();
  readonly balance: Record<LayerId, Balance>;

  constructor(seed: number, volume: number) {
    this.seed = seed;
    this.volume = volume;
    this.buffers = createSharedBuffers(createRandom(seed));
    this.balance = Object.fromEntries(
      LAYERS.map(({ id }) => [id, { decibels: 0, on: true }]),
    ) as Record<LayerId, Balance>;
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getNow = () => this.now;

  viewNames(layer: LayerDefinition): string[] {
    return viewNames(layer, this.buffers);
  }

  setSeed(seed: number): void {
    this.stop();
    this.seed = seed;
    this.buffers = createSharedBuffers(createRandom(seed));
    this.matching.clear();
  }

  setVolume(volume: number): void {
    this.volume = volume;
    this.audio?.master.setLevel(volume, false);
  }

  async playLayer(layer: LayerDefinition, view: string): Promise<void> {
    const { ctx, master } = this.wake();
    const request = ++this.request;
    if (this.now?.kind === 'layer' && this.now.id === layer.id && this.voice) {
      for (const [name, gate] of this.voice.gates) glide(ctx, gate.gain, name === view ? 1 : 0);
      this.setNow({ kind: 'layer', id: layer.id, view });
      return;
    }

    let matching = this.matching.get(layer.id);
    if (!matching) {
      matching = measureMatchingGains(layer, this.buffers, this.seed);
      this.matching.set(layer.id, matching);
    }
    const gains = await matching;
    if (request !== this.request) return;

    this.release();
    const { generators, nodes } = createViews(layer, ctx, this.buffers, this.seed);
    const output = new GainNode(ctx, { gain: 0 });
    const gates = new Map<string, GainNode>();
    for (const [name, node] of Object.entries(nodes)) {
      const gate = new GainNode(ctx, { gain: name === view ? 1 : 0 });
      node.connect(new GainNode(ctx, { gain: gains[name] })).connect(gate).connect(output);
      gates.set(name, gate);
    }
    this.begin({ generators, gates, output }, ctx, master);
    this.setNow({ kind: 'layer', id: layer.id, view });
  }

  playBalance(): void {
    const { ctx, master } = this.wake();
    this.request++;
    this.release();
    const output = new GainNode(ctx, { gain: 0 });
    const gates = new Map<string, GainNode>();
    const generators = LAYERS.map((definition, i) => {
      const layer = createLayer(definition, ctx, this.buffers, createRandom(this.seed + i));
      const strip = createChannelStrip(ctx, { ...STRIP_DEFAULTS, volume: BALANCE_VOLUME });
      const gate = new GainNode(ctx, { gain: toGain(this.balance[definition.id]) });
      layer.output.connect(strip.input);
      strip.output.connect(gate).connect(output);
      gates.set(definition.id, gate);
      return layer;
    });
    this.begin({ generators, gates, output }, ctx, master);
    this.setNow({ kind: 'balance' });
  }

  setBalance(id: LayerId, change: Partial<Balance>): void {
    Object.assign(this.balance[id], change);
    if (this.now?.kind !== 'balance' || !this.audio) return;
    const gate = this.voice?.gates.get(id);
    if (gate) glide(this.audio.ctx, gate.gain, toGain(this.balance[id]));
  }

  stop(): void {
    this.request++;
    this.release();
    this.setNow(null);
  }

  runChecks(): Promise<CheckResult[]> {
    return runChecks(this.buffers, this.seed);
  }

  private wake() {
    if (!this.audio) {
      const ctx = new AudioContext();
      const master = createMasterChain(ctx, { volume: this.volume, muted: false, fade: 1 });
      this.audio = { ctx, master };
    }
    void this.audio.ctx.resume();
    return this.audio;
  }

  private begin(voice: Voice, ctx: AudioContext, master: MasterChain) {
    voice.output.connect(master.input);
    for (const generator of voice.generators) generator.start(ctx.currentTime);
    glide(ctx, voice.output.gain, 1);
    this.voice = voice;
  }

  /** Fades the current sound out, then frees it. */
  private release() {
    const { voice, audio } = this;
    if (!voice || !audio) return;
    this.voice = undefined;
    glide(audio.ctx, voice.output.gain, 0);
    for (const generator of voice.generators) generator.stop(audio.ctx.currentTime + 0.4);
    setTimeout(() => {
      for (const generator of voice.generators) generator.dispose();
      voice.output.disconnect();
    }, 600);
  }

  private setNow(now: NowPlaying) {
    this.now = now;
    for (const listener of this.listeners) listener();
  }
}
