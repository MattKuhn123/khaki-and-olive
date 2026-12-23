// The title screen: the painted dusk battle behind the big stencil title, the slam, the words and
// the music. Tune it in the title lab (/title/) and press Send to game.
// Nothing here changes how the battle plays.

export const TITLE = {
  // The camera pans slowly back and forth across the frozen battle.
  pan: {
    seconds: 38,        // one sweep, one way
    sweep: 1,           // how far it travels (1 = about a screen width for the nearest layers' share)
    ease: 'ease-in-out' as 'ease-in-out' | 'linear', // slows at each end, or a steady glide
  },
  // How far each layer slides, as a share of the sweep: far layers barely move, near ones a lot.
  depth: {
    sky: 0.03,
    mesas: 0.08,        // far mesas, smoke columns, bombers
    ridge: 0.16,        // the olive ridge: tanks, sandbags, riflemen
    dune: 0.3,          // mid dune: khaki working forward, tracers
    charge: 0.5,        // the near charge: big khaki figures
    wire: 0.75,         // foreground wire and stones close to the lens
  },
  // The dusk sky, top to horizon, and the sun.
  sky: {
    top: '#0b0a1c',
    mid: '#3a1838',
    low: '#8f3436',
    horizon: '#e07a4c',
    sun: '#ffe2c0',
    sunSize: 46,        // radius, in scene units
    sunGlow: 0.55,      // 0 = no glow around it
    sunHeight: 40,      // scene units above the horizon
    sunAcross: 0.64,    // across the sky layer, 0 = left edge, 1 = right
  },
  // The ground: where the horizon sits and the sand colours of each layer (light at the top of a dune, shade below).
  ground: {
    horizon: 0.56,      // share of the screen height, laptop
    horizonPhone: 0.5,  // ...phone (upright screen)
    mesaFar: '#4a1f30',
    mesaNear: '#6a2d32',
    ridgeSand: '#94452f',
    ridgeShade: '#74322a',
    duneSand: '#b9603f',
    duneShade: '#8a4030',
    chargeSand: '#8a4030',
    chargeShade: '#642a28',
  },
  // What's in the picture.
  scene: {
    chargeSize: 1,      // the near charge figures (1 = today)
    duneSize: 1,        // the middle-distance khaki
    smoke: true,        // smoke columns rising from the far fighting
    bombers: true,      // bombers hanging over the mesas
    grain: 1,           // film grain (0 = none)
    vignette: 0.7,      // dark frame around the edges (0 = none)
  },
  // COBALT & CRIMSON.
  logo: {
    first: 'Cobalt',     // the top word (shown in capitals)
    and: '&',           // the small line between them (empty hides it)
    second: 'Crimson',    // the bottom word
    size: 1,            // 1 = today's size
    khaki: '#5fb4ff',
    olive: '#ff4b3e',
    top: 9,             // gap above the title, % of the screen height
    faint: 0.18,        // how visible the title is before the first press (0 = hidden)
  },
  // The first press: the title slams in and the screen shakes.
  slam: {
    seconds: 0.42,      // how long the slam takes
    from: 2.4,          // how big the title starts (it shrinks onto the screen)
    shake: 1,           // screen shake strength (0 = none)
    startDelay: 0.35,   // seconds before the Start button rises in
  },
  // The words.
  words: {
    press: 'Press anywhere',
    start: 'Start',
    blink: 1.2,         // seconds per blink of "Press anywhere"
  },
  // The music: the first press starts the theme, Start fades it out along with the picture.
  music: {
    theme: 'haulAwayJoe' as string, // the id of a song in data/songs.ts
    fade: 1.6,         // seconds the music (and the picture) fade out when Start is pressed
  },
}

export type TitleSettings = typeof TITLE
export const titleDefaults = (): TitleSettings => JSON.parse(JSON.stringify(TITLE))
