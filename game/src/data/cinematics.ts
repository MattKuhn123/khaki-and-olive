// Chapter openings (Matt 2026-12-19): a short painted film that plays before the briefing of a chapter's
// first operation, in the title screen's style (shape-drawn scene, slow camera, music, garbled radio).
// Which chapter gets which film is set in the campaign lab (a chapter's `opening`, data/briefings.ts).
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
  /** which painted scene (src/ui/cinematic.ts draws each one) */
  scene: 'swamp' | 'alpine' | 'urban'
  /** the song under it, an id from data/songs.ts; it plays at full strength and fades out at the end */
  music: string
  /** the radio lines, typed out as they're spoken */
  lines: CineLine[]
  /** when the chapter's number and title slam in */
  chapterAt: number
  /** the whole film, seconds (the last second fades to black) */
  seconds: number
}

export const CINEMATICS: Record<string, Cinematic> = {
  swamp: {
    name: 'Swamp (dawn on the bayou)',
    scene: 'swamp',
    music: 'ironColumn',
    lines: [
      { at: 1.4, from: 'Command', text: 'All units, this is Command. The badlands are ours.' },
      { at: 4.8, from: 'Command', text: 'The junta ran for the bayou. They are moving something heavy downriver.' },
      { at: 8.6, from: 'Command', text: 'We go in at first light. Take back the bayou!' },
    ],
    chapterAt: 11.4,
    seconds: 16,
  },
  alpine: {
    name: 'Alpine (squall on the high pass)',
    scene: 'alpine',
    music: 'theme2',
    lines: [
      { at: 1.4, from: 'Command', text: 'All units, this is Command. The bayou is clear.' },
      { at: 4.8, from: 'Command', text: 'The junta is hauling its cargo over the high pass. Every ridge is dug in.' },
      { at: 8.6, from: 'Command', text: 'Climb hard, troops. Take the pass!' },
    ],
    chapterAt: 11.4,
    seconds: 16,
  },
  urban: {
    name: 'Urban (the capital at dusk)',
    scene: 'urban',
    music: 'theme4',
    lines: [
      { at: 1.4, from: 'Command', text: 'All units, this is Command. The pass is open. The capital is in sight.' },
      { at: 5.2, from: 'Command', text: 'The junta holds every street and every window.' },
      { at: 8.6, from: 'Command', text: 'This is the big one. Take back the capital!' },
    ],
    chapterAt: 11.4,
    seconds: 16,
  },
}

/** The film ids, for the campaign lab's picker. */
export const cineIds = () => Object.keys(CINEMATICS)
