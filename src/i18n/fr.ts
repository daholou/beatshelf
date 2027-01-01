import type { Texts } from './en.ts';

/** French puts a space before % and :, which must not break across two lines. */
const _ = '\u00a0';

export const fr: Texts = {
  app: {
    yourMix: 'Votre mix',
    undo: 'Annuler',
    undoPreset: 'Annuler le préréglage',
    damagedLink: `Ce lien est illisible. Voici plutôt le préréglage «${_}{{preset}}${_}».`,
    soundFailed: 'Votre navigateur n’a pas pu lancer le son. Veuillez réessayer.',
  },
  language: {
    button: `Langue${_}: {{name}}`,
    menu: 'Langue',
  },
  share: {
    button: 'Partager',
    copied: 'Lien copié',
    copyByHand: 'Copiez ce lien pour partager votre mix',
    done: 'Terminé',
  },
  playback: {
    label: 'Lecture',
    play: 'Écouter',
    pause: 'Pause',
    playing: 'En lecture',
    paused: 'En pause',
    master: 'Général',
    masterVolume: 'Volume général',
    muteAll: 'Couper tous les sons',
  },
  shelf: {
    title: 'Étagère',
    hint: 'Choisissez un son pour le placer dans la scène.',
    place: `Placer${_}: {{name}}`,
    volume: `Volume${_}: {{name}}`,
    mute: `Couper le son${_}: {{name}}`,
    muted: 'Coupé',
  },
  scene: {
    far: 'Loin',
    near: 'Près',
    left: 'Gauche',
    right: 'Droite',
    title: `Placer${_}: {{name}}`,
    pan: 'Gauche / droite',
    panOf: '{{name}}, de gauche à droite',
    depth: 'Loin / près',
    depthOf: '{{name}}, de loin à près',
  },
  value: {
    percent: `{{amount}}${_}%`,
    center: 'Centre',
    left: `{{amount}}${_}% à gauche`,
    right: `{{amount}}${_}% à droite`,
    near: `{{amount}}${_}% près`,
  },
  sleep: {
    title: 'Minuterie de sommeil',
    off: 'Désactivée',
    minutes: `{{amount}}${_}min`,
    running: 'Le son baisse, puis se met en pause dans {{time}}',
    ready: 'Le son baisse, puis se met en pause',
    playFirst: 'Appuyez sur Écouter pour régler une minuterie',
  },
  presets: {
    title: 'Préréglages',
    library: 'Pluie à la bibliothèque',
    train: 'Train de minuit',
    campfire: 'Feu de camp',
    shore: 'Rivage nocturne',
    palms: 'Brise dans les palmiers',
    brook: 'Ruisseau en forêt',
  },
  themes: {
    title: 'Thème',
    midnight: 'Minuit',
    ember: 'Braise',
    moss: 'Mousse',
  },
  layers: {
    rain: 'Pluie douce',
    brown: 'Grondement sourd',
    wind: 'Vent nocturne',
    crackle: 'Feu de camp',
    drone: 'Bourdon chaleureux',
    ocean: 'Vagues',
    train: 'Train sur rails',
    palm: 'Feuilles de palmier',
    stream: 'Ruisseau',
  },
};
