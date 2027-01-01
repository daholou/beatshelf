# BeatShelf: Specification

What we build. This file owns every number, formula, type and name. How to work in the repo is in [CLAUDE.md](CLAUDE.md). Audio terms are explained in plain language in [docs/AUDIO-PRIMER.md](docs/AUDIO-PRIMER.md).

Values marked *(tune)* are starting points to adjust by ear. When one changes, update it here too.

## 1. Product

BeatShelf is an ambient soundscape mixer that runs entirely in the browser. The user blends nine generated sounds, places each one left/right and near/far, and shares the result as a link. The interface is in French and English. It is installable and works offline.

- No backend, no accounts, no recorded audio files.
- Nothing plays until the user presses play, including when opening a shared link: browsers require a user gesture.

## 2. Signal graph

```text
 per layer (x9)
 ┌──────────────────────────────────────────────┐
 │ Generator          makes the sound           │
 │    ▼                                         │
 │ Channel strip                                │
 │    BiquadFilterNode (lowpass)   ← depth      │
 │    StereoPannerNode             ← pan        │
 │    GainNode                     ← volume,    │
 │                                   mute, depth│
 └────┬─────────────────────────────────────────┘
      ▼
 Master GainNode          ← master volume, master mute
      ▼
 Fade GainNode            ← play/pause fade, sleep fade
      ▼
 DynamicsCompressorNode   ← safety limiter
      ▼
 AudioContext.destination
```

- **Generators only make sound.** Volume, mute, pan and depth belong to the channel strip, which is the same code for every layer.
- **Master and Fade are separate nodes** so a fade never fights with the volume slider.
- Pausing cancels the sleep timer, so the Fade node only ever has one job at a time.
- Only layers that can be heard are generated, to spare the battery. A generator is created when its layer's volume rises above 0 or it is unmuted, and removed after 5 s at volume 0 or muted. The channel strip stays, so its fade hides both. The generator starts again at a random point.

The master gain includes a fixed boost of 3.4 *(tune)*. Layers leave headroom for sudden peaks such as crackles, and the boost brings the mix back to a normal level.

The depth filter uses Q −3, which adds no resonance.

Limiter settings *(tune)*: `threshold -17`, `knee 6`, `ratio 20`, `attack 0.001`, `release 0.25`. With every layer at full volume, they keep peaks below 1, but only just (0.95 at most over 24 random seeds) when all are near and on the same side. A slower attack let crackles through at 1.2, which distorts.

## 3. Audio engine

### Interfaces

```ts
export interface LayerGenerator {
  readonly output: AudioNode;
  readonly stages: Readonly<Record<string, AudioNode>>; // points the listening page can play
  start(when: number): void;
  stop(when: number): void;
  dispose(): void;
}

export type LayerFactory = (
  ctx: BaseAudioContext,   // also accepts an OfflineAudioContext, for the checks
  buffers: SharedBuffers,  // see "Shared buffers" below
  random: () => number,    // Math.random in the app, seeded on the listening page
) => LayerGenerator;

export interface ChannelStrip {
  readonly input: AudioNode;
  readonly output: AudioNode;
  setVolume(volume: number): void; // 0..1
  setMuted(muted: boolean): void;
  setPan(pan: number): void;       // -1..1
  setDepth(depth: number): void;   // 0..1
}

export interface EngineStatus {
  playing: boolean;
  masterMuted: boolean;
  sleepRemainingSec: number | null; // null = no timer; updated once per second
}

export interface AudioEngine {
  play(): Promise<void>;           // must be called from a user gesture
  pause(): void;
  applyMix(mix: MixState): void;   // safe before the first play()
  setMasterMuted(muted: boolean): void;
  startSleepTimer(minutes: number): void; // only works while playing; replaces a running timer
  cancelSleepTimer(): void;
  getStatus(): EngineStatus;       // stable reference until something changes
  subscribe(listener: () => void): () => void;
}
```

React reads status with `useSyncExternalStore(engine.subscribe, engine.getStatus)`.

### Play and pause

- `play()` creates the `AudioContext` on first use, resumes it, then fades in.
- `pause()` fades out, then suspends the context 300 ms later. Playing again within that time cancels the suspend.
- An inaudible looping `<audio>` element plays and pauses along with the engine, because Chrome shows no media controls for Web Audio alone. It is generated at runtime and lasts 10 s: under 5 s, Chrome treats a sound as a brief notification. If the system pauses or resumes that element, the engine follows.
- The engine listens to the context's `statechange`. If the system stops the audio (a phone call, for example), `playing` becomes `false`.

### Shared buffers

```ts
export interface SharedBuffers {
  pink: AudioBuffer;
  brown: AudioBuffer;
  drops: AudioBuffer;
  gust: AudioBuffer;
  drift: AudioBuffer;
  swell: AudioBuffer;
  knocks: AudioBuffer;
  embers: AudioBuffer;
  pops: AudioBuffer[];
  leaves: AudioBuffer;
  bubbles: AudioBuffer;
}
```

All are mono, except `swell`, `drops`, `embers`, `pops`, `leaves` and `bubbles`, and generated once before the first sound. All loop except `pops`.

- **Noise** (`pink`, `brown`): 10 s each, scaled to a peak of 0.9. Extra noise generated past the end is crossfaded (equal-power, 0.5 s) into the start, so the loop has no audible join.
- **Drops** (`drops`): 30 s in stereo at 24000 Hz, 430 drops per second at random times. The values started from measurements of a free-license recording made behind a window (Freesound 648529), which is not in the repository. Drops that run past the end wrap to the start, and the loop is not scaled to a peak.
  - **Drop:** white noise that fades in, dies away, and passes through a bandpass filter.
  - **Tick**, on every drop: 900–2200 Hz, Q 0.85, fading in over 0.4 ms, with a 1.75–5.25 ms time constant. Each ear gets its own noise, which makes the pane sound wide.
  - **Knock**, on 16% of drops: 270–560 Hz, Q 1.6, fading in over 1 ms, with a 20–50 ms time constant, at 0.32 times the level of the tick. Both ears get the same noise.
  - **Level:** varies from drop to drop by about ±2.5 dB, and by up to ±3 dB with a movement that changes every 0.12–0.9 s, so the patter swells and thins.
  - **Place:** a random pan between −0.5 and 0.5. Knocks follow it only slightly.
- **Movement** (`gust`, `drift`): slow, irregular change between −1 and 1. They control settings and are never heard directly. Each glides smoothly to a new random value every 2–7 s (`gust`) or 4–14 s (`drift`). Both last 120 s. They start and end at 0, and a sample rate of 8000 Hz is enough.
- **Waves** (`swell`): a movement between 0 (quiet water) and 1 (the biggest wave), 120 s long, in stereo at 8000 Hz: one side per ear. It starts and ends at 0.
  - **Timing:** one wave every 7.5–16 s. It rises for 3 s (±20%), stays near its crest for 1.2 s (±30%), and falls for 4 s (±15%). A wave that would reach the next one is shortened to fit.
  - **Height:** random, between 0.7 and 1. Between waves, the level rests at 0–0.08.
  - **Along the beach:** each wave has a random side. It comes up to 0.4 s sooner and 13% higher in that ear, and as much later and lower in the other, but never above 1.
  - **Calm:** when more than 1.6 s of quiet water remains, it stirs once, up to 0.1–0.35.
- **Knocks** (`knocks`): 120 s at 8000 Hz, of train wheels crossing rail joints. The rhythm and pitch started from a free-license recording made in a sleeping car (Freesound 324926), which is not in the repository.
  - **Joints:** one every 2.2 s on average. The speed drifts by ±5% and each gap varies by ±4%. After every 5 to 9 joints, there is a pause: a further 0.6–1.6 s of silence. The whole is stretched slightly to fill the loop exactly.
  - **Wheels:** four knocks per joint, at 0, 0.165, 1.05 and 1.215 s, with pitch factors 1.12, 0.92, 0.9 and 0.75, and levels 0.7, 1, 0.25 and 0.35. Each joint has a random strength of 0.65–1, and the timing and level of each knock vary slightly.
  - **Knock:** five bursts of noise, each through a resonator (Q 1.5) at 95, 170, 270, 400 and 600 Hz (±5%), with peaks of 0.55, 0.8, 1, 0.6 and 0.22, and decay time constants of 70, 50, 40, 30 and 20 ms. They fade in over about 6 ms. The sum is scaled to a peak of 1.
  - Knocks that run past the end wrap to the start.
- **Crackles** (`embers`, `pops`): both in stereo at 24000 Hz. The values started from measurements of a free-license recording made close to a campfire (Freesound 729396), which is not in the repository.
  - **Crackle:** white noise that fades in over 0.1 ms and dies away with a 1–7 ms time constant, passed through a bandpass filter (Q 0.5) at a random frequency between 1400 and 5000 Hz. Both ranges are evenly spread on a logarithmic scale.
  - **Place:** random between left and right. The nearer ear hears it up to 3 dB louder and 0.3 ms sooner, the other up to 3 dB quieter.
  - **`embers`:** a 30 s loop of faint crackles, 9 per second at random times. Their level is `12 * r ** 1.4 - 22` dB, where `r` is a new random number from 0 to 1. Those that run past the end wrap to the start.
  - **`pops`:** 96 separate one-shot sounds. Each is a crackle plus a small thump at 0.3 times its level: the same kind of noise at 220–700 Hz, Q 0.8, fading in over 0.4 ms, with a 6 ms time constant.
- **Leaves** (`leaves`): 40 s in stereo at 24000 Hz, of palm fronds moving in a light breeze. The tone started from a free-license recording (Freesound 423800), and the calm movement from gentler ones (mainly Freesound 577336). None is in the repository.
  - **Swishes:** 7.9 per second, evenly spread but each up to 1.5 places late. About 20 overlap at any time, so none stands out as a beat, and the breeze has no breaths that come and go like waves.
  - **Swish:** white noise through a bandpass filter, Q 0.7, for 1.5–3.8 s. It swells for 30–50% of its length, then dies away. With `s` as the swell from 0 to 1, its level follows `s ** 1.3`.
  - **Brightness:** the filter is at 1300–3600 Hz at the strongest moment, and at `0.55 + 0.45 * s` times that otherwise, so louder is brighter. The level is divided by the square root of the frequency, so that bright swishes are not louder.
  - **Flutter:** an irregular movement, with a new target 2.1–5.3 times per second (give or take 40%), lowers the level by up to 40%.
  - **Place:** each swish is up to 7 dB quieter than the strongest, and up to 4 dB louder in one ear and quieter in the other. Half of the noise is the same in both ears.
  - The swishes share 12 s of noise, each from a random place, because fresh noise for each would slow the start of the app. Swishes that run past the end wrap to the start.
- **Bubbles** (`bubbles`): 40 s in stereo at 24000 Hz, of water running over stones. The values started from measurements of a free-license recording of a small stream (Freesound 333987), which is not in the repository.
  - **Gurgles:** 18 per second at random times. Each is a bunch of 2 to 10 bubbles, more often few than many, within 30–250 ms and around one center pitch between 500 and 2600 Hz.
  - **Bubble:** a tone at 0.72–1.4 times the center pitch. It fades in over 1.2 periods, at most 3 ms, and dies away with a time constant of 2.2–9 ms, multiplied by `(1000 / pitch) ** 0.8`. That is too short to sound like a note. Its pitch never slides, because a rising one sounds like a leaky pipe.
  - **Level:** a gurgle is up to 20 dB quieter than the strongest, and 0.8 dB louder per octave of pitch. Each of its bubbles is up to 8 dB quieter still.
  - **Place:** each gurgle is up to 3 dB louder in one ear, where it comes up to 0.25 ms sooner, and quieter in the other.
  - Bubbles that run past the end wrap to the start.

**Doubled loop.** Where section 4 says "doubled", play the buffer through two looping sources at speeds 1 and 0.83, from different offsets, each at gain 0.7. The exact combination takes about 17 minutes to return. Each loop still repeats on its own, so this hides the repetition rather than removing it. If a loop is ever noticeable, use a longer buffer.

Each layer starts its loops at random offsets, so two layers sharing a buffer don't sound identical.

## 4. Layers

The recipes were chosen by ear in side-by-side comparisons on 2026-12-25, except Train Tracks, chosen on 2026-12-30, and Soft Rain, Campfire, Night Wind, Palm Leaves and Ocean Waves, chosen on 2026-12-31, and Forest Stream, chosen on 2027-01-01. The first comparison pages are kept in `docs/listening/` as a reference; new comparisons use the listening page below. Don't change the recipes without a new comparison.

| ID | Name | How it is made |
| --- | --- | --- |
| `rain` | Soft Rain | Rain on a window, heard from inside: a dense, soft patter over a faint wash. Details below. |
| `brown` | Deep Rumble | Brown noise (doubled) → lowpass at 220 Hz. |
| `wind` | Night Wind | Soft, deep air with long, calm gusts. Details below. |
| `crackle` | Campfire | Soft crackles with a few gentle pops. Details below. |
| `drone` | Warm Drone | Sines at 110 Hz and 55 Hz, plus a triangle at 110 Hz with gain 0.2 → lowpass at 400 Hz. The triangle is detuned by 5 cents, and `drift` moves that by ±4 cents. |
| `ocean` | Ocean Waves | Long, calm waves of noise that break along the beach, with quiet water between them. Details below. |
| `train` | Train Tracks | `knocks` → lowpass at 700 Hz, Q −3 → gain 0.63. |
| `palm` | Palm Leaves | `leaves` (doubled) → lowpass at 4000 Hz, Q −3 → gain 0.104, moved by ±0.031 with `drift`. |
| `stream` | Forest Stream | Soft bubbles in quick bunches, over a dull, steady flow. Details below. |

**Soft Rain** mixes two parts:

- **Drops:** `drops` (doubled) → lowpass at 2400 Hz, Q −3 → gain 0.153.
- **Wash:** pink noise, at speed 1 in the left ear and 0.91 in the right → lowpass at 1100 Hz, Q −4 → highpass at 270 Hz, Q −3 → gain 0.107, moved by ±0.027 with `drift`.

It was chosen by ear on 2026-12-31 over two other versions: one closer to the recording, brighter and less even, and one with a faint ring of the glass. It is as loud as the rain it replaced. Earlier versions showed what to avoid: pitched droplets sounded like a leaky pipe, and few, uneven taps sounded like the campfire.

Web Audio reads Q in decibels for lowpass and highpass filters, so negative values are valid there. For bandpass it is a plain ratio. Filters listed without a Q use 1.

**Campfire.** `embers` (doubled) and scheduled `pops` → lowpass at 4500 Hz, Q −3 → gain 0.258.

- About 4 pops per second, at random times (exponential gaps, average 0.25 s).
- Pop level: a random number of decibels above the faintest pop (exponential, average 6 dB). Only 40% of what exceeds 5 dB counts, and it stops at 10 dB, which is a gain of 1. So most pops are faint, a few are loud, and none is startling.
- The faint crackles are in a loop because scheduling each one would waste battery.

The crackles were chosen by ear on 2026-12-31 over two other versions: one closer to the recording, with brighter crackles and stronger pops, and one with the crackles further back. All three also had the low roar and faint hiss of the recording. The roar hid Deep Rumble and Night Wind so well that muting them in the preset made no audible difference. Both were therefore removed on the same day: in the preset, Deep Rumble makes the roar and Night Wind the air around the fire. A version that kept a very faint, flickering roar was rejected.

**Warm Drone.** Keep the triangle quiet. At equal levels the two 110 Hz tones almost cancel each other every few seconds, which makes a tiring pulse.

**Removed.** Night Crickets and its preset, Summer Night, were removed on 2027-01-01, because after many versions they still did not feel the way the maintainer envisioned. Several versions sounded electronic, mainly those made of pure tones. Old links and saved mixes can still contain the ID `crickets`: it is ignored like any unknown ID, so their other sounds still play. Never use that ID for another sound.

**Train Tracks.** Soft, dull knocks heard from inside a sleeper carriage: "ta-dum", then a fainter one, as if from the next carriage. The pattern was chosen by ear on 2026-12-30 over a plain "ta-dum", a double one, and a single thud. The pauses were then halved. The knocks are lower and start more gently than in the recording, which felt a little aggressive. There is no rolling noise in it, because Deep Rumble already makes that.

**Night Wind** mixes two parts, both made from the same stereo noise → gain 0.71:

- **Noise:** each ear gets pink noise at speed 1 and gain 0.6, the same in both, plus its own at gain 0.8, at speed 0.93 (left) or 0.81 (right). So the wind is wide, but still one wind.
- **Air**, always there: highpass at 110 Hz, Q −3 → lowpass at 380 Hz, Q −3 → gain 0.33.
- **Gusts:** highpass at 190 Hz, Q −3 → lowpass at 560 Hz, Q −3 → a gain moved by the breeze.
- **Breeze:** `m` = `drift` at speed 0.55, plus 0.22 times `gust`. It moves the lowpass by ±500 cents, so stronger gusts are also brighter, and sets the gain to `11 * (m - 1) / 2` dB, with `m` kept between −1 and 1.

The slow, long gusts, the width and the tone started from measurements of a free-license recording of a backyard at night (Freesound 380781), which is not in the repository. Its high part was left out, because it is the rustle of trees. The version was chosen by ear on 2026-12-31 over the earlier wind (one band of noise, the same in both ears, with shorter gusts), one closer to the recording with stronger gusts, and a lighter one with little deep sound. It is as loud as the wind it replaced.

**Palm Leaves.** A light breeze in palm leaves: a soft, slow rustle. It was chosen by ear on 2026-12-31, after several rounds that showed what to avoid:

- Separate leaf taps sounded like rain.
- A breeze that rose and fell every few seconds sounded like waves on a shore.
- Bright, separate swishes sounded like a brush on a microphone.
- Fewer or faster swishes gave a noticeable beat.

It contains no wind, because Night Wind already makes that.

**Ocean Waves** is one noise moved by `swell` → gain 0.645. Each ear has its own chain, driven by its own side of `swell`:

- **Noise:** pink noise at speed 1 and gain 0.88, the same in both ears, plus its own at gain 0.47, at speed 0.93 (left) or 0.81 (right).
- **Tone:** highpass at 110 Hz, Q −3 → lowpass at 1200 Hz, Q −3. A full wave raises the lowpass by 400 cents, so bigger waves are also a little brighter.
- **Wave:** a gain of `17 * (s - 1)` dB, with `s` as the swell from 0 to 1.

The shape, tone and width started from measurements of a free-license recording of a beach (Freesound 531015), which is not in the repository. Its low rumble was left out. The version was chosen by ear on 2026-12-31 over the earlier waves (the same in both ears, with a separate hiss of foam after each wave), one closer to the recording, with a brighter, quicker wave every 3.5–8.5 s, and a softer, duller one. It is about as loud as the waves it replaced.

**Forest Stream** mixes two parts → gain 0.38:

- **Bubbles:** `bubbles` (doubled) → lowpass at 4000 Hz, Q −3.
- **Flow**, always there: pink noise at speed 1 and gain 0.5, the same in both ears, plus its own at gain 0.87, at speed 0.93 (left) or 0.81 (right) → highpass at 500 Hz, Q −3 → lowpass at 1500 Hz, Q −3 → gain 0.66.

It was chosen by ear on 2027-01-01, for its calm: it has fewer bubbles than the recording. One closer to the recording and a softer one were rejected. A flow that reached higher (lowpass at 3500 Hz or more) was heard as a hiss behind the bubbles, so it was made duller. Two versions whose flow was made of tiny bubbles instead of noise were not kept.

Each layer ends in a fixed **trim** gain, set in the layer list, so all layers sound about equally loud at the same slider position. The trims were set by ear on 2026-12-26, that of Ocean Waves on 2026-12-29, that of Train Tracks on 2026-12-30, and that of Campfire on 2026-12-31, raised from measurements after its roar was removed. That of Palm Leaves was set from measurements on the same day, to match Soft Rain, and that of Forest Stream in the same way on 2027-01-01: don't change them without a new comparison. If a layer has to get louder than its peaks allow, lower all the trims together, then restore the overall level with the boost or the limiter's threshold, and recheck the full-volume peak with several random seeds.

**Campfire scheduling.** The pops are scheduled live, so their pattern never repeats. They are scheduled ahead on the audio clock: a timer runs every 500 ms and fills the next 2.5 s. Browsers normally leave a tab alone while it is audibly playing, but they can slow timers to one per second when it is quiet. The margin covers that. After a delay, continue from the current time and never replay missed pops.

**Adding a layer later** takes one generator file, one entry in the layer list, and its trim. It must not need changes to the engine, the strip, or the URL version (see section 6).

### Listening page

A development-only page, `audition.html`, for telling a bug from a matter of taste. `npm run dev` serves it, and the production build leaves it out.

- **Isolate:** play one layer alone, at each stage: raw source, parts of the recipe, finished layer, and as in the app (through the channel strip).
- **Compare:** switch between two versions of a recipe while they play, matched in loudness, measured in each ear. Near-silent moments don't count, or a sound with long gaps would be made too loud. The louder version always seems better, so an unmatched comparison misleads. Other versions are listed in `src/audition/variants.ts`; remove them once decided.
- **Balance:** play all layers together at the same volume setting and adjust each one, to find the trims.
- **Repeat:** use a fixed random seed, so a problem can be reproduced exactly.
- **Check:** render each layer with `OfflineAudioContext` and report pass or fail:
  - every value is a finite number
  - the peak stays below 1
  - no jump at a loop join larger than those within the noise itself
  - at least 80% of the energy lies in the layer's expected frequency range
  - every layer together at full volume, near and on the same side, stays at or below 1 after the limiter

**Reading the result:** a failed check is a bug, so fix the code. If every check passes but it sounds wrong, it is taste, so adjust the recipe.

## 5. Parameter mapping

All of these are pure functions in `src/audio/params.ts`. They clamp their input first.

| Function | Formula |
| --- | --- |
| `gainFromVolume(v)` | `v ** 2.2` |
| `gainFromDepth(depth)` | `0.5 + 0.5 * depth` |
| `cutoffFromDepth(depth)` | `350 * (18000 / 350) ** depth` (Hz) |
| `panFromX(x)` / `xFromPan(pan)` | `x * 2 - 1` / `(pan + 1) / 2` |

- **Layer gain** = `gainFromVolume(volume) * gainFromDepth(depth) * (muted ? 0 : 1)`
- **Master gain** = `gainFromVolume(masterVolume) * (masterMuted ? 0 : 1) * boost` (section 2)
- `gainFromDepth` makes "far" quieter as well as duller. Without it the depth control would do almost nothing on `brown` and `drone`, which contain little sound above 350 Hz.

### Smoothing

- **Control changes and play/pause:** `setTargetAtTime(target, ctx.currentTime, 0.04)`.
- **Sleep fade:** a chain of `setTargetAtTime()` glides, one every 0.25 s with a time constant of 0.25 s, that together follow a straight line to 0.
- **Interrupting the sleep fade:** `cancelScheduledValues(now)` drops the glides still to come, then apply the new change. Don't use one long `linearRampToValueAtTime()`: removing it while it runs lets the volume jump to its starting point for an instant, which was recorded as a click. `cancelAndHoldAtTime()` would avoid that, but not every browser supports it.

## 6. State and sharing

```ts
export type LayerId = 'rain' | 'brown' | 'wind' | 'crackle' | 'drone' | 'ocean' | 'train' | 'palm' | 'stream';
export type ThemeId = 'midnight' | 'ember' | 'moss';

export interface LayerState {
  id: LayerId;
  volume: number; // 0..1
  pan: number;    // -1 (left) .. 1 (right)
  depth: number;  // 0 (far) .. 1 (near)
  muted: boolean;
}

export interface MixState {
  v: 1;
  masterVolume: number; // 0..1
  theme: ThemeId;
  layers: LayerState[]; // in the app: always every layer, in a fixed order
}
```

`MixState` is exactly what a link shares. **Not shared:** whether it is playing, master mute, the sleep timer, and the language.

React owns `MixState` and passes each change to `engine.applyMix()`.

### Writing the URL

1. Round numbers to 2 decimals, `JSON.stringify`, then base64url without padding.
2. Write `#s=<encoded>` with `history.replaceState()`, 300 ms after the last change. Assigning `location.hash` would add a Back-button entry each time.
3. The Share button writes any pending change first, then opens the browser's share window with the URL. Closing that window does nothing more. Where there is none, it copies the URL and says so for 4 s. Where the browser doesn't allow copying either (both need https or localhost), it shows the URL selected in a box instead.

The address stays plain until the first change.

### Remembering the last mix

Whenever the URL is written, the same text is saved on the device (`localStorage`, key `beatshelf.mix`). The plain address, which is also what the installed app opens, gives the saved mix, or the default preset the first time. A link always wins, and opening one doesn't replace the saved mix until the first change. Saved data goes through the same checks as a link. If it is damaged or storage is blocked, the default preset opens without a message.

### Reading the URL

Read on load and on `hashchange` (a link pasted into an open tab). Treat the content as untrusted:

- Missing: use the saved mix, or the default preset.
- Longer than 4096 characters, unreadable, without a list of layers, or an unknown `v`: use the default preset, and say that the link could not be read until the mix changes.
- Numbers: clamp to range. Missing or not finite: use the layer defaults, or 0.8 for the master volume.
- Unknown theme: use the default preset's theme.
- Unknown layer ID: ignore it. Duplicate: keep the first.
- Missing layer: add it at volume 0.

The last two rules let the layer list grow without breaking links, so adding a layer does not change `v`. Change `v` only when an existing field changes meaning.

### Defaults and presets

Layer defaults: `volume 0`, `pan 0`, `depth 0.7`, `muted false`. Every preset uses `masterVolume 0.8`. The volumes of Library Rain, Campfire and Midnight Train were set on 2026-12-31, so that the three are about equally loud on headphones. Those of Palm Breeze, as loud as Library Rain, were approved by ear on the same day. With the new Night Wind, the wind was then raised in Campfire (from 0.3) and Palm Breeze (from 0.2), where it could hardly be heard, and both were approved by ear. With the new Ocean Waves, the wind (from 0.15) and the rumble (from 0.2) were raised in Night Shore, because the waves hid them, to volumes chosen by the maintainer on 2027-01-01. Those of Forest Brook were approved by ear on the same day. Don't change any of these volumes without asking.

| Preset | Theme | Layer volumes |
| --- | --- | --- |
| Library Rain **(default)** | `midnight` | `rain 0.6`, `brown 0.35` |
| Midnight Train | `midnight` | `brown 0.5`, `wind 0.2`, `drone 0.25`, `train 0.5` |
| Campfire | `ember` | `crackle 0.7`, `wind 0.35`, `brown 0.45` |
| Night Shore | `moss` | `ocean 0.65`, `wind 0.35`, `brown 0.3` |
| Palm Breeze | `moss` | `palm 0.6`, `wind 0.35` |
| Forest Brook | `moss` | `stream 0.6`, `wind 0.35` |

Choosing a preset replaces the whole mix, theme included. Until the next change, Undo brings back the mix from before, even after trying several presets. A preset is marked as active when the mix sounds exactly like it, whatever the theme.

## 7. Interface

- **Look:** a still night scene with the sounds in it, on a plain dark background, mobile first. From 900 px wide, the shelf stands beside the scene. Three themes with a theme picker, defined in `src/index.css`: each sets four colors (sky, land, text, accent), and the others are mixed from those. The accent marks only what is playing or chosen. Text keeps a contrast of at least 4.5 in each. Headings use Young Serif and all other text uses Atkinson Hyperlegible Next; both ship with the app.
- **Steady layout:** choosing something never moves the controls around it. An active choice changes only its colors.
- **Shelf:** the mixer, with an icon, volume and mute for each layer. Muting keeps the volume, and moving the slider of a muted layer or of the muted master doesn't unmute it.
- **Sliders** (volumes, and pan and depth under the scene): steps of 0.01, shown as a percentage. On touch screens only the thumb responds, and only once the finger has moved at least 8 px, more sideways than up or down. It then follows the finger without a jump. Scrolling over a slider never changes its value.
- **Keyboard order:** the transport bar comes first, although it sits at the bottom of the screen, so Play is one Tab away.
- **Scrolling:** only the area above the transport bar scrolls, not the page, so that phone browsers keep their toolbar still and the transport bar doesn't jump.
- **Spatial pad:** the scene, with a handle for each layer that can be heard, and for the chosen one. X is pan. Y is depth: far is on the horizon (top) and near is at the bottom, by the listener. Nearer handles look larger (34–52 px), but the touch area is at least 44 px. The handle of a silent or muted layer is dimmed.
- **Overlaps:** all layers start at the same place. Handles in exactly the same spot are drawn side by side, up to 66 px apart. This changes only the drawing, until one is dragged: it then starts from where it is seen. The others keep their seats, and the empty one stays free for the next sound that joins the spot. The row is centered on the spot only when the whole mix is replaced: at the start, by a link, a preset or Undo. Handles that are not being dragged glide to a new position in 0.15 s, or move at once with `prefers-reduced-motion`.
- **Choosing a layer:** its row on the shelf chooses it, which brings its handle to the front. Touching a handle chooses it too, and it moves only once dragged at least 4 px. Swiping over the rest of the scene scrolls. A preset chooses the sound that decides the scene.
- **Scenes:** seven still drawings. The loudest sound that can be heard among these decides: `rain` library window, `train` carriage, `crackle` campfire, `ocean` shore, `palm` palm grove, `stream` forest brook. Without any of them, it is the open field. Links therefore don't store it. A new scene fades in once, in 0.3 s, or appears at once with `prefers-reduced-motion`.
- **Transport bar:** play/pause, master volume, master mute, and the time left on the sleep timer. It also shows whether the sounds are playing (section 8).
- **Language menu:** at the top right, a button with the current language that opens a list of both. The arrow keys move in the list, Enter chooses, Escape closes. It works like the menu of a desktop app, so Tab leaves it.
- **Undo button:** at the top, beside the language menu, only when there is a preset to undo. Below 640 px it is an icon, because the word doesn't fit beside the title.
- **Share button:** an icon in the transport bar. On a phone it is on the first line, beside "Playing", so that the master volume keeps its width. Its messages appear just above the bar, over the page, so nothing moves.
- **Sleep timer:** under the shelf, because the transport bar has no room on a small phone. It is available only while playing: 15, 30 or 60 minutes. The last 30 s fade to silence, then the app pauses. The whole fade is scheduled on the audio clock when the timer starts. Pausing or cancelling clears it; cancelling mid-fade returns to normal level.
- **Shortcuts:** `Space` plays/pauses, `M` toggles master mute. `Space` is ignored while a button or other control has focus, because it already activates that control.
- **Accessibility:** two labelled range inputs (pan, depth) move the chosen layer, so the pad works by keyboard and screen reader. The pad itself is hidden from screen readers.

### Languages

- Every text is in `src/i18n/en.ts` and `src/i18n/fr.ts`, the names of sounds, presets and themes included. This file uses the English ones. Both languages are part of the app, so they work offline, and the build fails if one lacks a text.
- **First visit:** the first of the browser's preferred languages that we have, or else English. Choosing one in the menu saves it in `localStorage` under `beatshelf.language`. Links don't include it.
- Changing the language changes only texts: the sound and the mix stay as they are. The page's `lang` and the lock screen's title follow.
- French addresses the user as "vous", and puts a non-breaking space before `%` and `:`.
- Only in English: the listening page, and the description in `index.html` and in the installed app's manifest, which can't follow the menu.

### Installed app

- `vite-plugin-pwa` stores the whole app on the device, so it opens and plays without a network.
- A new version waits until the app is closed and opened again. Reloading by itself would cut the sound.
- The lock screen shows the preset's name, or "Your mix".
- Hosting: Cloudflare serves `dist` as static files, set up in `wrangler.jsonc`. Installing needs `https`, which it provides. Publishing is described in CLAUDE.md.

## 8. Playing cue

The transport bar, always visible, shows whether the sounds are playing. The words and icons say it too, so it never depends on color alone.

- **Playing:** the button is filled with `accent` and shows a pause icon. Above it, or beside it on wide screens, "Playing" in `accent`, then the preset's name, or "Your mix".
- **Paused:** the button is an outline with a play icon, and the text says "Paused" in `dim`.

Nothing moves continuously and nothing is drawn per frame: the app runs for hours, often on a phone.

## 9. Phones and lock screens

This is the main technical risk. iPhones may stop Web Audio when the screen locks, and the behaviour has changed between iOS versions. Some browsers may also show no lock-screen controls for a page that uses only Web Audio.

**Open risk:** no iPhone is available for testing, so iPhone playback is untested. Don't claim iPhone support until someone has run the test below on one. As a precaution, the engine already applies the first fallback.

Test on a real Android phone at the end of milestone 1, over Wi-Fi with `npm run dev -- --host`:

1. Does sound continue with the screen locked?
2. Does it continue when you switch to another app?
3. Do lock-screen controls appear, and do they work?

Repeat the test as an installed app in milestone 5. On an iPhone, also check that it plays in silent mode.

**Android results, 2026-12-26 (browser tab, over Wi-Fi):**

- Sound continues with the screen locked: yes.
- Sound continues in another app: yes.
- Lock-screen controls: they appear, on the lock screen and in the notification shade, with fallback 2 below in place. Pressing one asks for the phone's unlock code first; a podcast site in the same browser does the same, so this comes from the phone.
- Android 10 shows these controls as a notification, so they stay hidden when the browser's notifications are off. They were off during the test with Web Audio alone, so that test doesn't tell us whether the `<audio>` element is needed. We keep it because Chrome's documentation says it is.

**Android results, 2026-12-29 (installed app, from the published address):**

- Installs, opens and plays in airplane mode: yes.
- Lock-screen test above (screen locked, another app, controls): passed.
- Sleep timer: works.

If something fails, try in this order:

1. `navigator.audioSession.type = 'playback'`, where it exists.
2. A looping, near-silent `<audio>` element whose sound is generated at runtime (still no audio file).
3. Sending the mix to an `<audio>` element through `MediaStreamAudioDestinationNode`. This is only for sound that stops: developers report that Chrome never shows media controls for such live streams.

If none works, document the limit in the app and carry on. Record the results in this section.

## 10. Directory layout

```text
beatshelf/
├── CLAUDE.md
├── SPEC.md
├── docs/
│   ├── AUDIO-PRIMER.md
│   └── listening/             # comparison pages the recipes were chosen from
├── index.html
├── audition.html              # listening page (development only)
├── vite.config.ts             # also the installed app's name, colors and icons
├── wrangler.jsonc             # hosting
├── public/                    # icons
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── audio/
    │   ├── engine.ts          # AudioContext, play/pause, connects everything
    │   ├── mediaElement.ts    # inaudible <audio> element, for lock-screen controls
    │   ├── wav.ts             # the sound file it plays, generated at runtime (tested)
    │   ├── master.ts          # master volume, fade, limiter
    │   ├── channelStrip.ts    # depth filter, pan, gain
    │   ├── buffers.ts         # noise, raindrops, leaves and movement (tested)
    │   ├── params.ts          # mapping formulas (tested)
    │   ├── random.ts          # repeatable random numbers
    │   ├── smoothing.ts       # click-free changes
    │   ├── sources.ts         # loops, doubled loops, oscillators
    │   ├── types.ts           # LayerGenerator, ChannelStrip, AudioEngine
    │   └── layers/            # rain, brown, wind, crackle, drone, ocean, train, palm, stream, index (the list and trims)
    ├── audition/              # listening page (development only)
    │   ├── Audition.tsx       # the page
    │   ├── player.ts          # plays stages, versions and the balance mix
    │   ├── views.ts           # what can be played for each layer, matched in loudness
    │   ├── variants.ts        # other versions of a recipe
    │   ├── checks.ts          # the automatic checks
    │   └── analysis.ts        # peak, loudness, energy by frequency (tested)
    ├── state/
    │   ├── mix.ts             # MixState types, defaults, changes, sanitizing (tested)
    │   ├── presets.ts         # (tested)
    │   ├── scene.ts           # which scene belongs to a mix (tested)
    │   ├── savedMix.ts        # the last mix, kept on the device (tested)
    │   ├── mediaSession.ts    # lock-screen play and pause
    │   ├── urlState.ts        # encode/decode (tested)
    │   └── useMix.ts          # React state, connected to engine and URL
    ├── i18n/
    │   ├── en.ts              # every text, in English
    │   ├── fr.ts              # the same in French
    │   ├── language.ts        # which language to start in, and saving it (tested)
    │   └── i18n.ts            # sets up i18next (tested)
    └── components/
        ├── Shelf.tsx          # volume, mute and choice of each sound
        ├── Slider.tsx         # shared by the shelf, the transport bar and the pad
        ├── MuteButton.tsx     # shared by the shelf and the transport bar
        ├── useTouchDrag.ts    # tells a drag from a scroll on touch screens
        ├── touchDrag.ts       # the math behind it (tested)
        ├── SpatialPad.tsx     # the scene, its handles, pan and depth
        ├── SceneArt.tsx       # the six drawings
        ├── padDrag.ts         # the math behind it (tested)
        ├── LayerIcon.tsx
        ├── format.ts          # values in words (tested)
        ├── TransportBar.tsx
        ├── LanguageMenu.tsx
        ├── ShareNote.tsx      # "Link copied", or the link to copy by hand
        ├── useShare.ts
        ├── shareLink.ts       # share window, copy, or by hand (tested)
        ├── PresetPicker.tsx
        ├── SleepTimer.tsx
        ├── ChoiceChips.tsx    # a row of choices: sleep timer, themes
        ├── useShortcuts.ts
        ├── shortcuts.ts       # which key does what (tested)
        └── ThemePicker.tsx
```

## 11. Milestones

Finish each one before starting the next.

- **0. Scaffold.** Vite, React, TypeScript, Tailwind, Oxlint, Vitest. *Done when* every command in CLAUDE.md runs.
- **1. Sound.** Engine, five layers, `MixState` and the default preset, on a bare page with a play button. Then the listening page, and only after that the trims. *Done when* mapping tests and listening-page checks pass, the scheduled campfire has been approved by ear, play/pause has no clicks, trims are set, the 30-minute test in the primer is done, and the Android phone test in section 9 is recorded.
- **2. Mixer.** Transport bar (play/pause, master volume and mute) and per-layer volume and mute. *Done when* it is fully usable by keyboard.
- **3. Space and sharing.** Spatial pad and URL state. *Done when* a copied link restores the same mix in another browser, and damaged links fall back safely.
- **4. Visualizer.** Built, then removed on 2026-12-29 to save power: the app is for listening. The playing cue in section 8 replaces it.
- **5. Finish.** All presets, theme picker, sleep timer, shortcuts, Media Session, remembering the last mix, PWA, hosting. *Done when* the installed app starts and plays with no network, and the phone test in section 9 is repeated with it.
- **6. More sounds.** One at a time, starting with Ocean Waves and its preset, Night Shore, then Night Crickets and its preset, Summer Night (both removed since), then Train Tracks, which joins Midnight Train, then Palm Leaves and its preset, Palm Breeze, then Forest Stream and its preset, Forest Brook. *Done when* its recipe, trim and preset have been approved by ear, the listening-page checks pass with several random seeds, and the phone test in section 9 is repeated.
