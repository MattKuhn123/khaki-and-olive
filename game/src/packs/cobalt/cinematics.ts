// COBALT & CRIMSON's films: one opens each chapter (briefings.ts says which), and the finale ones play one after another
// when the last mission is won (ending.ts). Same rules as the army men game's (src/data/cinematics.ts); the scenes
// are painted in film-scenes.ts. Tune them in this pack's title lab.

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
    name: 'Landfall (ships over the red desert)',
    scene: 'desert',
    music: 'drunkenSailor',
    lines: [
      { at: 1.4, from: 'HQ', text: 'Lieutenant, this is HQ. We built every one of those machines.' },
      { at: 4.8, from: 'HQ', text: 'They were very well made. That is the problem.' },
      { at: 8.4, from: 'HQ', text: 'You are clear to land. Go and take our planet back!' },
    ],
    chapterAt: 11.4,
    seconds: 16,
    typing: 32,
    fade: 1.2,
    slam: { seconds: 0.42, from: 2.4, shake: 1, size: 1, colour: '#bfeaff' },
    camera: { sweep: 0.9, push: 1.07, horizon: 0.46, horizonPhone: 0.4 },
    depth: { sky: 0.04, spires: 0.1, ridge: 0.2, landing: 0.36, charge: 0.6, lens: 1.1 },
    colours: { skyTop: '#120c24', skyMid: '#4a1d3e', skyLow: '#a63f3a', horizon: '#f29a5c', sun: '#ffe8c8', rockFar: '#6a2b38', rockFarShade: '#4c1e30', ridge: '#a8503a', ridgeShade: '#7e3630', sand: '#c96f48', sandShade: '#8e4232', near: '#94472f', nearShade: '#5c2624', lens: '#2a1420' },
    look: { nearSize: 1, midSize: 1, flashes: 1, grain: 0.6, vignette: 0.6, smoke: true },
  },
  alpine: {
    name: 'Cold front (the wall of ice)',
    scene: 'alpine',
    music: 'boney',
    lines: [
      { at: 1.4, from: 'HQ', text: 'Lieutenant, this is HQ. The desert is ours.' },
      { at: 4.6, from: 'HQ', text: 'The machines went north. It has been getting colder ever since.' },
      { at: 8.6, from: 'HQ', text: 'Pack a coat, lieutenant. This one will not be quick!' },
    ],
    chapterAt: 11.4,
    seconds: 16,
    typing: 32,
    fade: 1.2,
    slam: { seconds: 0.42, from: 2.4, shake: 1, size: 1, colour: '#bfeaff' },
    camera: { sweep: 0.9, push: 1.07, horizon: 0.46, horizonPhone: 0.4 },
    depth: { sky: 0.04, peaks: 0.1, wall: 0.2, field: 0.36, slope: 0.6, squall: 1.0, lens: 1.3 },
    colours: { skyTop: '#0a1030', skyMid: '#1d3a74', horizon: '#7fb8e8', peaksFar: '#4a78b8', peaksFarShade: '#345c9c', peaks: '#8fc4ea', peaksShade: '#5a90c8', snow: '#e4f4ff', snowShade: '#9cc0e6', near: '#c4e2f8', nearShade: '#6d98cc', lens: '#3c7ab0' },
    look: { nearSize: 1, midSize: 1, flashes: 1, grain: 0.6, vignette: 0.6, snow: 1 },
  },
  swamp: {
    name: 'Afterglow (the glowing jungle)',
    scene: 'swamp',
    music: 'aRoving',
    lines: [
      { at: 1.4, from: 'HQ', text: 'Lieutenant, this is HQ. Heat is back on in the north.' },
      { at: 4.6, from: 'HQ', text: 'The machines are hiding in the jungle. It glows in the dark. So do they.' },
      { at: 8.8, from: 'HQ', text: 'Go in after them. Do not eat anything!' },
    ],
    chapterAt: 11.4,
    seconds: 16,
    typing: 32,
    fade: 1.2,
    slam: { seconds: 0.42, from: 2.4, shake: 1, size: 0.92, colour: '#bfeaff' },
    camera: { sweep: 0.9, push: 1.07, horizon: 0.46, horizonPhone: 0.4 },
    depth: { sky: 0.04, far: 0.1, causeway: 0.2, water: 0.36, spores: 0.5, shore: 0.62, lens: 1.2 },
    colours: { skyTop: '#0c0a2c', skyMid: '#3a1a5e', horizon: '#c2508e', far: '#24225a', capA: '#a03a92', capB: '#1f8f94', stem: '#4a3a78', waterFar: '#2fb8ac', water: '#1a7a88', waterNear: '#14304e', near: '#3a2a5c', nearShade: '#180f30', lens: '#1c1238' },
    look: { nearSize: 1, midSize: 1, flashes: 1, grain: 0.6, vignette: 0.6, mist: 1 },
  },
  urban: {
    name: 'Homecoming (the Core over the city)',
    scene: 'urban',
    music: 'blowTheManDown',
    lines: [
      { at: 1.4, from: 'HQ', text: 'Lieutenant, this is HQ. That is the colony down there.' },
      { at: 4.6, from: 'HQ', text: 'The big ugly thing at the end of the street is the Core. It is not on our maps.' },
      { at: 9.0, from: 'HQ', text: 'Keep it that way!' },
    ],
    chapterAt: 11.4,
    seconds: 16,
    typing: 32,
    fade: 1.2,
    slam: { seconds: 0.42, from: 2.4, shake: 1, size: 0.84, colour: '#bfeaff' },
    camera: { sweep: 0.9, push: 1.07, horizon: 0.46, horizonPhone: 0.4 },
    depth: { sky: 0.04, skyline: 0.1, avenue: 0.2, street: 0.36, front: 0.6, lens: 1.2 },
    colours: { skyTop: '#080a20', skyMid: '#1e2450', horizon: '#8a3a58', cityFar: '#242a50', city: '#181c3a', street: '#3a3d58', streetShade: '#1c1e34', near: '#33364f', nearShade: '#12142a', lens: '#0b0c18' },
    look: { nearSize: 1, midSize: 1, flashes: 1, grain: 0.6, vignette: 0.6 },
  },
  finaleCore: {
    name: 'Finale 1 (the Core cracks)',
    scene: 'core',
    title: '',
    music: 'leaveHerJohnny',
    lines: [
      { at: 0.9, from: 'HQ', text: 'It is cracking! Everyone, on the eye!' },
      { at: 4.2, from: 'HQ', text: 'Again!' },
    ],
    chapterAt: 11.4,
    seconds: 7.5,
    typing: 32,
    fade: 0.35,
    slam: { seconds: 0.42, from: 2.4, shake: 1, size: 1, colour: '#bfeaff' },
    camera: { sweep: 0.3, push: 1.16, horizon: 0.5, horizonPhone: 0.48 },
    depth: { sky: 0.04, city: 0.1, tower: 0.18, front: 0.4 },
    colours: { skyTop: '#140a22', skyMid: '#47203e', horizon: '#d8604a', city: '#201a38', near: '#2c2a44', nearShade: '#100f22' },
    look: { nearSize: 1, midSize: 1, flashes: 1, grain: 0.6, vignette: 0.6 },
  },
  finaleSilence: {
    name: 'Finale 2 (every machine stops)',
    scene: 'silence',
    title: '',
    music: 'leaveHerJohnny',
    lines: [
      { at: 1.6, from: 'HQ', text: 'HQ to all squads. Every machine on the planet just stopped.' },
      { at: 5.8, from: 'Falcon Squad', text: 'Ours fell over.' },
    ],
    chapterAt: 11.4,
    seconds: 9.5,
    typing: 32,
    fade: 0.6,
    slam: { seconds: 0.42, from: 2.4, shake: 1, size: 1, colour: '#bfeaff' },
    camera: { sweep: 0.5, push: 1.04, horizon: 0.44, horizonPhone: 0.4 },
    depth: { sky: 0.03, far: 0.08, ranks: 0.18, front: 0.4 },
    colours: { skyTop: '#070b22', skyMid: '#1c2c5c', horizon: '#6c88c0', rock: '#2e3c6c', rockShade: '#202b54', ground: '#5a6fa4', groundShade: '#27325c', near: '#3c4a7c', nearShade: '#161d3c' },
    look: { nearSize: 1, midSize: 1, flashes: 1, grain: 0.6, vignette: 0.6 },
  },
  finaleDawn: {
    name: 'Finale 3 (the ships come home)',
    scene: 'dawn',
    title: '',
    music: 'leaveHerJohnny',
    lines: [
      { at: 1.4, from: 'HQ', text: 'Ships coming in, lieutenant. All of them.' },
      { at: 5.0, from: 'HQ', text: 'That is everybody. You can put the rifle down now.' },
    ],
    chapterAt: 11.4,
    seconds: 10,
    typing: 32,
    fade: 0.6,
    slam: { seconds: 0.42, from: 2.4, shake: 1, size: 1, colour: '#bfeaff' },
    camera: { sweep: 0.7, push: 1.05, horizon: 0.46, horizonPhone: 0.42 },
    depth: { sky: 0.04, city: 0.1, pads: 0.24, front: 0.5 },
    colours: { skyTop: '#2f62ac', skyMid: '#79b0dc', skyLow: '#ffd9a4', horizon: '#ffb27a', sun: '#fffbe8', city: '#5a7eaa', ground: '#a9b8c8', groundShade: '#5f7490', near: '#7d93ad', nearShade: '#3f5470' },
    look: { nearSize: 1, midSize: 1, flashes: 1, grain: 0.6, vignette: 0.35 },
  },
  finaleHall: {
    name: 'Finale 4 (the Old Earth collection)',
    scene: 'hall',
    title: '',
    music: 'leaveHerJohnny',
    lines: [
      { at: 1.4, from: 'HQ', text: 'The Old Earth collection is now open to the public.' },
      { at: 5.2, from: 'HQ', text: 'Everything you found is on display. We know exactly what all of it is.' },
    ],
    chapterAt: 11.4,
    seconds: 11,
    typing: 32,
    fade: 0.6,
    slam: { seconds: 0.42, from: 2.4, shake: 1, size: 1, colour: '#bfeaff' },
    camera: { sweep: 0.9, push: 1.03, horizon: 0.46, horizonPhone: 0.42 },
    depth: { hall: 0.12, plinths: 0.3, guests: 0.5 },
    colours: { skyTop: '#1c1838', wall: '#4a4272', wallLow: '#6a5c8c', floor: '#5a4e7c', floorShade: '#231d40' },
    look: { nearSize: 1, midSize: 1, flashes: 1, grain: 0.6, vignette: 0.45 },
  },
  finaleWait: {
    name: 'Finale 5 (the double hatch)',
    scene: 'wait',
    title: '',
    music: 'leaveHerJohnny',
    lines: [
      { at: 1.0, from: 'HQ', text: 'The double hatch has not opened in two hundred years.' },
      { at: 4.8, from: 'HQ', text: 'We do not expect that to change.' },
    ],
    chapterAt: 11.4,
    seconds: 9,
    typing: 32,
    fade: 0.05,
    slam: { seconds: 0.42, from: 2.4, shake: 1, size: 1, colour: '#bfeaff' },
    camera: { sweep: 0, push: 1.1, horizon: 0.46, horizonPhone: 0.42 },
    depth: { hall: 0, plinths: 0 },
    colours: { skyTop: '#1c1838', wall: '#4a4272', wallLow: '#6a5c8c', floor: '#5a4e7c', floorShade: '#231d40' },
    look: { nearSize: 1, midSize: 1, flashes: 1, grain: 0.6, vignette: 0.6 },
  },
  finaleToast: {
    name: 'Finale 6 (the hatch opens)',
    scene: 'toast',
    title: 'Cobalt & Crimson',
    music: 'leaveHerJohnny',
    lines: [],
    chapterAt: 2.2,
    seconds: 9,
    typing: 32,
    fade: 2.4,
    slam: { seconds: 0.42, from: 2.4, shake: 1, size: 0.6, colour: '#bfeaff' },
    camera: { sweep: 0, push: 1.02, horizon: 0.46, horizonPhone: 0.42 },
    depth: { hall: 0, plinths: 0 },
    colours: { skyTop: '#1c1838', wall: '#4a4272', wallLow: '#6a5c8c', floor: '#5a4e7c', floorShade: '#231d40' },
    look: { nearSize: 1, midSize: 1, flashes: 1, grain: 0.6, vignette: 0.6 },
  },
}

/** The film ids, for the campaign lab's picker and the title lab. */
export const cineIds = () => Object.keys(CINEMATICS)
