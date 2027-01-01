# BeatShelf: Project Guide for Claude Code

BeatShelf is an installable, offline-first ambient soundscape mixer. All sound is synthesized in the browser with the Web Audio API, and a mix is shared through the URL hash. There is no backend.

## Where things are written

- **This file:** how to work in the repo.
- **[SPEC.md](SPEC.md):** what to build. It owns every number, formula, type, name and milestone. Read the relevant section before writing code.
- **[docs/AUDIO-PRIMER.md](docs/AUDIO-PRIMER.md):** audio terms in plain language.

State each fact in one file only and link to it from the others. If code and SPEC.md disagree, stop and ask which is right, then fix both in the same change.

## Working with the maintainer

The maintainer is a software engineer without an audio background. When discussing sound, say what will be heard, not only which parameter changes. If you introduce a new audio term, add it to the primer.

You cannot hear the output. Never report that something sounds right: say what to listen for and ask the maintainer to check.

When something sounds wrong, run the listening page checks first (SPEC.md section 4). A failed check is a bug: fix the code. If they all pass, it is taste: offer versions to compare, and let the maintainer choose. Never change a recipe chosen by ear without asking.

## Tech stack

- React 19, Vite, TypeScript (strict)
- Tailwind CSS
- Native Web Audio API: no audio libraries, no audio files
- `i18next` and `react-i18next` for the French and English texts
- `vite-plugin-pwa`
- Vitest, Oxlint

## Commands

- `npm run dev`: start the dev server
- `npm run build`: type-check and build for production
- `npm run test`: run the unit tests once
- `npm run lint`: run Oxlint

Before calling a change done, run build, test and lint.

**Publishing is automatic:** Cloudflare builds and publishes `main` each time it changes, so merging a pull request makes it public. Never run `npx wrangler deploy` by hand, and never publish a feature branch.

## Hard rules

1. **Audio stays in `src/audio/`.** React never creates or touches an `AudioContext` or `AudioNode`. It only uses the `AudioEngine` interface. The one exception is the development-only listening page, whose audio code stays in the non-React files of `src/audition/`.
2. **Generators only make sound.** Volume, mute, pan and depth belong to the channel strip.
3. **Spare the battery.** The app plays for hours. Nothing animates continuously, and only layers that can be heard are generated.
4. **No clicks.** Once a node is running, never assign an `AudioParam`'s `.value`. Use the smoothing methods in SPEC.md section 5. Setting initial values before a node starts is fine.
5. **User gesture first.** Create or resume the `AudioContext` only inside a click, pointer or key handler.
6. **Time sound on the audio clock.** Schedule with `ctx.currentTime`. JavaScript timers may only queue upcoming sound or do non-audible work.
7. **URL data is untrusted.** Sanitize it before it reaches the state or the engine.
8. **Links keep working.** Never break an existing shared link without changing the version field.
9. **Accessible controls.** Every control has a label, works by keyboard and shows a clear focus ring. Respect `prefers-reduced-motion`.

## Conventions

- Named exports only, except where a tool requires a default export (such as `vite.config.ts`).
- Never write a text for the user in a component: add it to both files in `src/i18n/`.
- Put math in small pure functions and unit-test them: parameter mapping, URL encoding and decoding, sanitizing, buffer generation.
- Don't unit-test the audio graph with mocks. Use the listening page: its checks for the math, the maintainer's ears for the sound.
- Work through the milestones in SPEC.md in order, without building ahead.
