# Audio Primer for Software Engineers

Every audio term used in [SPEC.md](../SPEC.md), with no music background assumed. Analogies are approximate on purpose. Exact values are in the spec.

## The one-minute version

Sound is a stream of numbers, tens of thousands per second, that tells a speaker how to move. BeatShelf generates those numbers instead of playing a recording.

Think of a Unix pipeline: a **source** produces a stream, **filters** transform it, and the result goes to the speakers.

```text
make noise | shape its tone | place it left/right | set its volume | mix | speakers
```

Most nature sounds start as **noise**, the hiss of an untuned radio. Keep only the deep part and you get a rumble. Keep the middle and you get rain. Slowly change which part you keep, and how loud it is, and you get wind.

## Web Audio building blocks

**AudioContext**
- *Like:* the runtime that hosts and executes the pipeline.
- *Hear:* nothing plays without it. Suspending it freezes all sound.
- *Here:* one for the whole app, owned by the engine.

**Audio node, signal graph**
- *Like:* a node is one stage of a pipeline; the graph is how they are wired.
- *Here:* section 2 of the spec is the full graph.

**AudioParam**
- *Like:* a setting that can be animated over time, similar to a CSS property with a transition.
- *Here:* every volume, pan and filter setting.

**Audio clock (`ctx.currentTime`)**
- *Like:* a precise scheduler running apart from the JavaScript event loop.
- *Hear:* sounds timed with `setTimeout` alone can stutter; sounds scheduled on this clock don't.
- *Here:* campfire pops and the sleep fade.

**Scheduling ahead (lookahead)**
- *Like:* filling a queue early so a slow producer never starves the consumer.
- *Here:* campfire pops are queued a few seconds in advance.

**Audio buffer**
- *Like:* an array of samples held in memory.
- *Here:* our pre-generated noises, raindrops, crackles and movement curves.

**Sample rate (such as 48 kHz)**
- *Like:* the resolution of the stream, in numbers per second.
- *Here:* 48 kHz for the noises. The slow movement curves need far fewer.

**Mono, stereo**
- *Like:* one stream, or a pair for left and right.
- *Here:* most sounds are mono, and panning turns them into stereo. The crickets, the rain, the campfire, the palm leaves and the wind are stereo from the start: the crickets sit in different places, the raindrops land all over the window, the crackles come from all over the fire, and the leaves and the wind surround you.

## Loudness

**Gain**
- *Like:* multiplying every number in the stream. 0 is silent, 1 is unchanged, 0.5 is halved.
- *Here:* every volume control. The slider value is curved first, because hearing isn't linear: without the curve, most of the change would be crammed at the bottom of the slider.

**Decibel (dB)**
- *Like:* a logarithmic unit. −6 dB is about half the gain.
- *Here:* the limiter's threshold.

**Peak**
- *Like:* the maximum absolute value in the array.
- *Here:* noise buffers are scaled to a known peak.

**Trim**
- *Like:* a per-source calibration constant.
- *Hear:* without it, one layer at 50% could drown out another at 50%.
- *Here:* the last stage of each generator.

**Clipping**
- *Like:* numeric overflow. Values beyond the maximum are cut off.
- *Hear:* harsh, crunchy distortion.
- *Here:* a risk when all the layers add up.

**Compressor, limiter**
- *Like:* automatic back-pressure: when the signal gets too loud, turn it down.
- *Hear:* ideally nothing. Set too strongly, the volume seems to "pump" up and down.
- *Here:* the safety stage at the end. Web Audio's compressor acts as a gentle limiter, not an absolute guarantee. Its settings:
  - *threshold:* the level at which it starts acting
  - *ratio:* how strongly it reduces what is above that level
  - *knee:* how gradually it begins to act
  - *attack, release:* how fast it reacts, and how fast it lets go

## Tone

**Frequency (Hz)**
- *Like:* how many times per second a wave repeats.
- *Hear:* low numbers are deep (55 Hz is a bass hum), high numbers are bright (above 5,000 Hz is hiss). People hear roughly 20 to 20,000 Hz.

**Filter**
- *Like:* `grep` for frequencies: some pass, the others are reduced. The boundary is gradual, not sharp.
- *Lowpass:* keeps the low part. Sounds muffled, like music through a wall.
- *Highpass:* keeps the high part. Sounds thin and crisp.
- *Bandpass:* keeps a range in the middle.
- *Here:* `BiquadFilterNode`, in most layers and in the depth control.

**Cutoff**
- *Like:* the threshold in the filter's condition.
- *Here:* the depth control moves a lowpass cutoff.

**Q, resonance, resonator**
- *Like:* how selective the filter is.
- *Hear:* a low Q is broad and natural; a high Q starts to whistle. A resonator is a filter that rings briefly at its own pitch, like a tapped piece of wood.
- *Here:* low everywhere. A first version of the wind used a higher Q and was replaced by a broader, more natural one.

## Sound sources

**White, pink and brown noise**
- *Like:* random number streams with different distributions across frequencies.
- *Hear:* white is a bright hiss, pink is softer like steady rain, brown is a deep rumble like a distant waterfall.
- *Here:* pink and brown are the raw material of every layer except the drone. White is only used to make short sounds, such as raindrops and campfire crackles.

**Oscillator (sine, triangle)**
- *Like:* a generator function producing a repeating wave.
- *Hear:* a steady tone. Sine is pure and smooth; triangle is slightly richer.
- *Here:* the drone.

**Drone**
- *Hear:* a long, unchanging note, like the hum of a large machine or a held organ key.

**Two nearly equal tones (for example 110 and 110.4 Hz)**
- *Like:* two timers with slightly different periods, drifting in and out of step.
- *Hear:* one note that slowly swells, about once every 2.5 seconds. If both tones are equally loud, the swell is strong and becomes tiring.
- *Here:* the drone keeps its second tone quiet and lets its pitch wander, so there is a little life but no regular pulse.

**Detune, cent**
- *Like:* a tiny offset to a frequency. 100 cents is the gap between two neighbouring piano keys.
- *Here:* the drone's second tone is a few cents off.

**Drops**
- *Like:* many tiny events scattered at random over a timeline.
- *Hear:* the patter of rain on a window. Each drop is a short *tick*, sometimes with a duller *knock* of the pane. A rising pitch makes them sound like a leaky pipe; a few loud ones among faint ones sound like a crackling fire.
- *Here:* the rain layer. The steady noise underneath is called the *wash*.

**Body and foam**
- *Hear:* the two parts of an ocean wave: the deep roar as it rises and breaks, then the soft hiss as the water runs back.
- *Here:* the ocean layer. The foam follows the body a moment later.

**Burst**
- *Like:* a very short event, a few milliseconds long.
- *Hear:* a single pop or crackle.
- *Here:* each campfire crackle. The faint, constant ones are called *embers*, and the louder ones *pops*.

**Swish, flutter**
- *Like:* many slow, overlapping tasks: each starts and ends gently, so only the steady total is noticed.
- *Hear:* one palm frond brushing past, getting louder and brighter, then fading. The *flutter* is the slight trembling of its leaflets. Too few swishes at once make a beat, and swishes that swell together sound like waves.
- *Here:* the palm leaves layer.

**Chirp, pulse**
- *Like:* a short group of near-identical events. Each chirp is eight quick pulses, one per wing stroke.
- *Hear:* one "crrick" of a cricket. The low pitch, the grouping of the pulses and their slight slide down keep it from sounding like an electronic beep.
- *Here:* the cricket layer.

**Movement (`gust`, `drift`, `swell`)**
- *Like:* an animation that eases between random keyframes. It drives a setting and is never heard itself.
- *Hear:* gusts of wind, or rain that gets slightly heavier and lighter.
- *Here:* wind, rain, the drone's pitch, the ocean waves (`swell`) and the breeze in the palm leaves.
- *Also known:* many recipes online use an LFO (low-frequency oscillator), a slow regular wave. We avoid it because the ear soon picks up a regular pattern.

## Position

**Pan**
- *Like:* an `x` coordinate from −1 (left) to 1 (right).
- *Here:* the horizontal axis of the pad. Best heard with headphones.

**Depth**
- *Like:* a `z` coordinate, from far to near.
- *Hear:* distant sounds are duller and quieter, so we lower both the brightness and the volume.
- *Here:* the vertical axis of the pad: far is on the horizon, near is at the bottom.

## Mixing

**Layer**
- *Like:* one independent source in the mix, with its own settings.

**Channel strip**
- *Like:* middleware applied identically to every layer.
- *Here:* depth, then pan, then volume.

**Master**
- *Like:* the reducer that adds all layers into one stream.
- *Here:* where the overall volume applies.

## Avoiding ugly noises

**Click**
- *Like:* a discontinuity: the stream jumps from one value to a distant one.
- *Hear:* a short tick or pop.
- *Here:* why we never change a running setting instantly.

**Smoothing, time constant**
- *Like:* easing. Each time constant covers about 63% of the remaining distance.
- *Hear:* the change feels immediate, without a click. After three time constants it is 95% complete.
- *Here:* every slider, mute and pan change.

**Ramp, fade**
- *Like:* a linear animation with a fixed end time.
- *Here:* the sleep timer's fade to silence.

**Loop join, crossfade**
- *Like:* blending the end of an array into its start so it can repeat seamlessly.
- *Hear:* without it, a tick or bump at every repeat.
- *Here:* the noise buffers. "Equal-power" means the blend keeps a steady loudness throughout.

**Doubled loop**
- *Like:* two timers with different periods: each repeats, but they rarely line up the same way.
- *Hear:* the repetition of a short loop is harder to notice.
- *Here:* the noise and the raindrops.

## Phone terms

**Media Session**
- *Like:* an API that registers your app with the system's media controls.
- *See:* play/pause on the lock screen.
- *Here:* phones offer it only for a page that plays an `<audio>` element, so the app also plays an inaudible one.

**Audio session**
- *Like:* telling the phone what kind of audio you are, so it applies the right policy.
- *Here:* one of the things to try if an iPhone stops the sound on lock.

## Bug or taste?

**Loudness matching**
- *Like:* controlling a variable in an experiment.
- *Hear:* the louder of two versions nearly always seems better, so we level them before comparing.

The listening page runs automatic checks on each layer. If a check fails, it is a bug. If they all pass and you still don't like the sound, it is taste, and your opinion is the one that counts.

## Listening checklist

Use headphones, at a moderate volume.

1. Press play and pause repeatedly: no ticks.
2. Drag a volume slider quickly: smooth, with no crackling or stepping.
3. Play one noise layer for a minute: no regular bump or repeating pattern.
4. Set every layer to the same volume: none dominates. If one does, its trim needs adjusting.
5. Turn everything up: louder, but not crunchy.
6. Move a handle from top to bottom: the sound gets duller and quieter, as if moving away.
7. Leave a preset on for 30 minutes while you work: nothing starts to pulse, repeat or annoy you.
