import { useMemo, useState, useSyncExternalStore, type ComponentProps } from 'react';
import { LAYERS, type LayerDefinition } from '../audio/layers/index.ts';
import { en } from '../i18n/en.ts';
import type { LayerId } from '../state/mix.ts';
import type { CheckResult } from './checks.ts';
import type { AuditionPlayer, NowPlaying } from './player.ts';

const LISTEN_FOR: Record<LayerId, string> = {
  rain: 'Soft rain on a window, heard from inside: a dense, wide patter that gently swells and thins. Not a leaky pipe, not a crackling fire, and no hiss.',
  brown: 'A deep, even rumble. No bump that comes back regularly.',
  wind: 'Soft, deep air outside, with long, calm gusts. Not a whistle or a pipe, not waves, and not a passing car.',
  crackle: 'Soft crackles and a few gentle pops, with no pattern that comes back. No roar: Deep Rumble makes that. Not rain, and no static.',
  drone: 'A warm, steady hum. It may breathe a little, but should not pulse.',
  ocean: 'Long, calm waves that rise, break along the beach and run back, with quiet water between them. No regular rhythm, not wind or passing cars, and no harsh hiss.',
  train: 'Soft, dull knocks from under the floor of a sleeper carriage. Not a drum, not a heartbeat, and nothing sharp.',
  palm: 'A light breeze in dry, stiff palm leaves: a soft, slow rustle. Not rain, no waves that come and go, and not a plain hiss.',
  stream: 'A small stream over stones: soft bubbles, now and then in quick bunches, over a dull, steady flow. Not a leaky pipe, not rain, no hiss, and no clear notes.',
};

const card = 'rounded-xl border border-slate-700 bg-slate-900 p-5';
const focus = 'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-amber-300';

function Button({ pressed, ...props }: ComponentProps<'button'> & { pressed?: boolean }) {
  const colors = pressed
    ? 'border-amber-300 bg-amber-300 text-slate-950'
    : 'border-slate-600 bg-slate-800 hover:border-slate-400';
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={`min-h-11 rounded-lg border px-4 disabled:opacity-50 ${colors} ${focus}`}
      {...props}
    />
  );
}

function describe(now: NowPlaying): string {
  if (!now) return 'Nothing playing';
  if (now.kind === 'balance') return 'Playing: all layers together';
  return `Playing: ${en.layers[now.id]}, ${now.view.toLowerCase()}`;
}

function LayerCard({ player, layer, now }: { player: AuditionPlayer; layer: LayerDefinition; now: NowPlaying }) {
  const views = useMemo(() => player.viewNames(layer), [player, layer]);
  return (
    <section className={card} aria-labelledby={`layer-${layer.id}`}>
      <h2 id={`layer-${layer.id}`} className="text-lg font-semibold">
        {en.layers[layer.id]}
      </h2>
      <p className="mt-1 text-slate-300">{LISTEN_FOR[layer.id]}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {views.map((view) => (
          <Button
            key={view}
            pressed={now?.kind === 'layer' && now.id === layer.id && now.view === view}
            onClick={() => void player.playLayer(layer, view)}
          >
            {view}
          </Button>
        ))}
      </div>
    </section>
  );
}

function BalanceCard({ player, now }: { player: AuditionPlayer; now: NowPlaying }) {
  const [balance, setBalance] = useState(() => structuredClone(player.balance));
  const playing = now?.kind === 'balance';

  function change(id: LayerId, next: Partial<(typeof balance)[LayerId]>) {
    player.setBalance(id, next);
    setBalance(structuredClone(player.balance));
  }

  const summary = LAYERS.map(({ id }) => {
    const name = en.layers[id];
    const { decibels } = balance[id];
    return `${name}: ${decibels > 0 ? '+' : ''}${decibels} dB`;
  }).join('\n');

  return (
    <section className={card} aria-labelledby="balance">
      <h2 id="balance" className="text-lg font-semibold">
        Balance
      </h2>
      <p className="mt-1 text-slate-300">
        Every layer plays at the same volume setting. Move the sliders until none stands out, then
        send me the result. Untick a layer to silence it for a moment.
      </p>
      <div className="mt-3">
        <Button pressed={playing} onClick={() => (playing ? player.stop() : player.playBalance())}>
          {playing ? 'Stop all layers' : 'Play all layers'}
        </Button>
      </div>
      <ul className="mt-4 grid gap-3">
        {LAYERS.map(({ id }) => (
          <li key={id} className="grid grid-cols-[9rem_1fr_4.5rem] items-center gap-3">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                className={`size-5 accent-amber-300 ${focus}`}
                checked={balance[id].on}
                onChange={(event) => change(id, { on: event.target.checked })}
              />
              {en.layers[id]}
            </label>
            <input
              type="range"
              aria-label={`${en.layers[id]} level`}
              className={`w-full accent-amber-300 ${focus}`}
              min={-12}
              max={12}
              step={0.5}
              value={balance[id].decibels}
              onChange={(event) => change(id, { decibels: Number(event.target.value) })}
            />
            <span className="text-right tabular-nums">{balance[id].decibels.toFixed(1)} dB</span>
          </li>
        ))}
      </ul>
      <label className="mt-4 block">
        Your balance, to copy into our chat
        <textarea
          readOnly
          rows={LAYERS.length}
          value={summary}
          onFocus={(event) => event.target.select()}
          className={`mt-1 block w-full rounded-lg border border-slate-600 bg-slate-800 p-3 ${focus}`}
        />
      </label>
    </section>
  );
}

function ChecksCard({ player }: { player: AuditionPlayer }) {
  const [state, setState] = useState<'idle' | 'running' | 'failed' | CheckResult[]>('idle');
  const results = Array.isArray(state) ? state : [];
  const failures = results.filter(({ passed }) => !passed).length;

  async function run() {
    setState('running');
    try {
      setState(await player.runChecks());
    } catch (error) {
      console.error(error);
      setState('failed');
    }
  }

  return (
    <section className={card} aria-labelledby="checks">
      <h2 id="checks" className="text-lg font-semibold">
        Automatic checks
      </h2>
      <p className="mt-1 text-slate-300">
        If a check fails, it is a bug. If they all pass and a layer still sounds wrong, it is a
        matter of taste.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <Button disabled={state === 'running'} onClick={() => void run()}>
          Run checks
        </Button>
        <output>
          {state === 'running' && 'Running…'}
          {state === 'failed' && 'The checks could not run. See the browser console.'}
          {results.length > 0 &&
            (failures === 0 ? `All ${results.length} passed` : `${failures} of ${results.length} failed`)}
        </output>
      </div>
      <ul className="mt-3 grid gap-1 text-sm">
        {results.map(({ name, passed, detail }) => (
          <li key={name} className={passed ? 'text-slate-300' : 'font-semibold text-red-300'}>
            {passed ? 'Pass' : 'Fail'}: {name} ({detail})
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Audition({ player }: { player: AuditionPlayer }) {
  const now = useSyncExternalStore(player.subscribe, player.getNow);
  const [volume, setVolume] = useState(0.5);
  const [seed, setSeed] = useState(1);

  return (
    <div className="min-h-dvh bg-slate-950 text-slate-100">
      <main className="mx-auto grid max-w-3xl gap-5 px-4 py-8">
        <header>
          <h1 className="text-2xl font-semibold">BeatShelf listening page</h1>
          <p className="mt-2 text-slate-300">
            Use headphones and start quietly. Within a layer, every button is matched to about the
            same loudness, so you can switch while it plays.
          </p>
        </header>
        <div className="sticky top-0 z-10 flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-slate-700 bg-slate-950 py-3">
          <Button disabled={!now} onClick={() => player.stop()}>
            Stop
          </Button>
          <label className="flex items-center gap-3">
            Volume
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={volume}
              className={`accent-amber-300 ${focus}`}
              onChange={(event) => {
                const next = Number(event.target.value);
                setVolume(next);
                player.setVolume(next);
              }}
            />
          </label>
          <label className="flex items-center gap-3">
            Random seed
            <input
              type="number"
              min={1}
              step={1}
              value={seed}
              className={`w-20 rounded-lg border border-slate-600 bg-slate-800 p-2 ${focus}`}
              onChange={(event) => {
                const next = Math.max(1, Math.floor(Number(event.target.value) || 1));
                setSeed(next);
                player.setSeed(next);
              }}
            />
          </label>
          <output className="text-slate-300">
            {describe(now)}
          </output>
        </div>
        {LAYERS.map((layer) => (
          <LayerCard key={layer.id} player={player} layer={layer} now={now} />
        ))}
        <BalanceCard player={player} now={now} />
        <ChecksCard player={player} />
      </main>
    </div>
  );
}
