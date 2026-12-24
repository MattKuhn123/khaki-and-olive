// Chapter openings (Matt 2026-12-19): a short painted film that plays before the briefing of a chapter's
// first operation, in the title screen's style (shape-drawn scene, slow camera, music, garbled radio).
// Which chapter gets which film is set in the campaign lab (a chapter's `opening`, data/briefings.ts).
// Tune the films in the title lab (/title/, pick a film at the top) and press Send to game.
// Tap anywhere (or Skip) jumps straight to the briefing. Nothing here changes how a battle plays.

export interface CineLine {
  /** seconds from the start when the line is spoken */
  at: number
  /** who is speaking (shown above the words) */
  from: string
  text: string
}
export interface Cinematic {
  /** shown in the campaign lab */
  name: string
  /** which painted scene (src/ui/cinematic.ts draws each one, and a pack can bring its own: data/film-scenes.ts) */
  scene: string
  /** the words that slam in; left out: the chapter's number and title. '' = none: a shot that only cuts to the next (ENDING.reel) */
  title?: string
  /** the song under it, an id from data/songs.ts; it plays at full strength and fades out at the end */
  music: string
  /** the radio lines, typed out as they're spoken */
  lines: CineLine[]
  /** milliseconds per letter as a line types out */
  typing: number
  /** when the chapter's number and title slam in, seconds */
  chapterAt: number
  /** the whole film, seconds */
  seconds: number
  /** the last seconds, fading to black (picture and music) */
  fade: number
  /** the chapter title's slam: how long, how big it starts, the screen shake (0 = none), its size (1 = today) and colour */
  slam: { seconds: number; from: number; shake: number; size: number; colour: string }
  /** the camera: how far it travels (screen widths), how much it pushes in (1 = not at all), where the
   *  horizon sits on a laptop and on an upright phone (share of the picture's height) */
  camera: { sweep: number; push: number; horizon: number; horizonPhone: number }
  /** how far each layer slides, far to near, as a share of the sweep (each scene has its own layers) */
  depth: Record<string, number>
  /** the scene's main colours */
  colours: Record<string, string>
  /** what's in the picture: near and middle figure size (1 = today), muzzle flash size (0 = none), film grain
   *  (0 = none), dark edges (0 = none), and where the scene has them: smoke columns, how much mist or snow */
  look: { nearSize: number; midSize: number; flashes: number; grain: number; vignette: number; smoke?: boolean; mist?: number; snow?: number }
}

export const CINEMATICS: Record<string, Cinematic> = {
  desert: {
    name: 'Desert (breakout from the outpost)',
    scene: 'desert',
    music: 'filmDesert',
    lines: [
      { at: 1.4, from: 'HQ', text: 'Lieutenant, this is HQ. The enemy hit every outpost in the badlands at dawn.' },
      { at: 5.0, from: 'HQ', text: 'They hold the road and the oil fields. Yours is the last outpost standing.' },
      { at: 8.7, from: 'HQ', text: 'So we start with you. Hit them back!' },
    ],
    chapterAt: 11.4,
    seconds: 16,
    typing: 32,
    fade: 1.2,
    slam: { seconds: 0.42, from: 2.4, shake: 1, size: 1, colour: '#e6d39e' },
    camera: { sweep: 0.9, push: 1.07, horizon: 0.46, horizonPhone: 0.4 },
    depth: { sky: 0.04, mesas: 0.09, oilfield: 0.18, sand: 0.32, dust: 0.45, outpost: 0.55, cactus: 0.85 },
    colours: {
      skyTop: '#2f7f97', skyMid: '#74b3b4', skyLow: '#d9dcb4', horizon: '#fbe6b4', sun: '#fffbe8',
      mesaFar: '#c08a74', mesaNear: '#a9512f',
      flat: '#dcae74', flatShade: '#c08a50', road: '#86705c',
      sand: '#e0ae6c', sandShade: '#bd7c40', outpost: '#b9743c', outpostShade: '#6e3d1c', cactus: '#23261a',
    },
    look: { nearSize: 1, midSize: 1, flashes: 1, grain: 1, vignette: 0.55, smoke: true, mist: 1 },
  },
  swamp: {
    name: 'Swamp (dawn on the bayou)',
    scene: 'swamp',
    music: 'filmSwamp',
    lines: [
      { at: 1.4, from: 'HQ', text: 'Lieutenant, this is HQ. The badlands are ours.' },
      { at: 4.8, from: 'HQ', text: 'The enemy ran for the bayou. They are moving something heavy downriver.' },
      { at: 8.6, from: 'HQ', text: 'We go in at first light. Take back the bayou!' },
    ],
    chapterAt: 11.4,
    seconds: 16,
    typing: 32,
    fade: 1.2,
    slam: { seconds: 0.42, from: 2.4, shake: 1, size: 1, colour: '#e6d39e' },
    camera: { sweep: 0.9, push: 1.07, horizon: 0.48, horizonPhone: 0.4 },
    depth: { sky: 0.04, trees: 0.09, bank: 0.18, water: 0.32, mist: 0.5, shore: 0.55, reeds: 0.8 },
    colours: {
      skyTop: '#18222b', skyMid: '#35444a', skyLow: '#9a6a54', horizon: '#dc9e6e', sun: '#f4dcae',
      treesFar: '#56605a', treesNear: '#333d37',
      water: '#5d6b64', waterMid: '#3c4a46', waterLow: '#26302d',
      shore: '#4d4430', shoreShade: '#2c2619', reeds: '#1b2116',
    },
    look: { nearSize: 1, midSize: 1, flashes: 1, grain: 1, vignette: 0.72, smoke: true, mist: 1 },
  },
  alpine: {
    name: 'Alpine (squall on the high pass)',
    scene: 'alpine',
    music: 'filmAlpine',
    lines: [
      { at: 1.4, from: 'HQ', text: 'Lieutenant, this is HQ. The bayou is clear.' },
      { at: 4.8, from: 'HQ', text: 'The enemy is hauling its cargo over the high pass. Every ridge is dug in.' },
      { at: 8.6, from: 'HQ', text: 'Climb hard, lieutenant. Take the pass!' },
    ],
    chapterAt: 11.4,
    seconds: 16,
    typing: 32,
    fade: 1.2,
    slam: { seconds: 0.42, from: 2.4, shake: 1, size: 1, colour: '#e6d39e' },
    camera: { sweep: 0.9, push: 1.07, horizon: 0.46, horizonPhone: 0.38 },
    depth: { sky: 0.04, peaks: 0.08, ridge: 0.17, snowfield: 0.32, slope: 0.55, pines: 0.8, squall: 1.3 },
    colours: {
      skyTop: '#46546a', skyMid: '#8a97a6', horizon: '#d9d2cc', sun: '#fffcf0',
      peaksFar: '#7d8794', peaksNear: '#5c6672', ridgeSnow: '#c9d1d8', ridgePines: '#3d4a44',
      snow: '#eef2f5', snowShade: '#aab6c2', slope: '#f2f5f7', slopeShade: '#b5c1cc', pines: '#1d2622',
    },
    look: { nearSize: 1, midSize: 1, flashes: 1, grain: 1, vignette: 0.72, snow: 1 },
  },
  urban: {
    name: 'Urban (the capital at dusk)',
    scene: 'urban',
    music: 'filmUrban',
    lines: [
      { at: 1.4, from: 'HQ', text: 'Lieutenant, this is HQ. The pass is open. The capital is in sight.' },
      { at: 5.2, from: 'HQ', text: 'The enemy holds every street and every window.' },
      { at: 8.6, from: 'HQ', text: 'This is the big one. Take back the capital!' },
    ],
    chapterAt: 11.4,
    seconds: 16,
    typing: 32,
    fade: 1.2,
    slam: { seconds: 0.42, from: 2.4, shake: 1, size: 1, colour: '#e6d39e' },
    camera: { sweep: 0.9, push: 1.07, horizon: 0.52, horizonPhone: 0.44 },
    depth: { sky: 0.04, skyline: 0.09, avenue: 0.18, street: 0.32, rubble: 0.55, ruins: 0.8 },
    colours: {
      skyTop: '#1d1624', skyMid: '#4b2a3a', skyLow: '#b4533a', horizon: '#e48a4a',
      cityFar: '#3a2a30', palace: '#2c2026', cityNear: '#24191f',
      avenue: '#4a3c38', buildings: '#3d2e2c', street: '#5a4a44', streetShade: '#2e2624',
      rubble: '#5c4c45', rubbleShade: '#2a2220', ruins: '#1a1414',
    },
    look: { nearSize: 1, midSize: 1, flashes: 1, grain: 1, vignette: 0.72, smoke: true },
  },
}

/** The film ids, for the campaign lab's picker and the title lab. */
export const cineIds = () => Object.keys(CINEMATICS)
