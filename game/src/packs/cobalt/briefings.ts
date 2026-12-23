// What the commander tells you before each mission, and the grease-pencil marks on the briefing map.
// Marks are in map pixels (the same as the mission's size). Olive marks are red, khaki marks blue.
// Only write what khaki intel could know: guesses and hunches, never exact wave counts or timings.
import type { Pt } from '../../sim/geom'

export type MarkSide = 'khaki' | 'olive'
export type Mark =
  /** A pencil arrow through 2 to 4 points; the head is at the last one. */
  | { k: 'arrow'; side: MarkSide; pts: Pt[] }
  /** A ring around something. dash: 'dash' for a guess, 'dot' for a loose patrol. */
  | { k: 'ring'; side: MarkSide; x: number; y: number; rx: number; ry: number; dash?: 'dash' | 'dot' }
  /** A box around something (usually ours). */
  | { k: 'box'; side: MarkSide; x: number; y: number; w: number; h: number }
  /** A scribbled note. size in map px (default 54), rot in degrees, align 'end' writes leftwards from x. */
  | { k: 'note'; side: MarkSide; x: number; y: number; text: string; size?: number; rot?: number; align?: 'end' }

export interface Briefing {
  marks: Mark[]
}

export const BRIEFINGS: Record<string, Briefing> = {
  'c-landfall': {
    marks: [
      { k: 'box', side: 'khaki', x: 90, y: 940, w: 300, h: 220 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 400, y: 960 }, { x: 640, y: 800 }, { x: 830, y: 690 }] },
      { k: 'ring', side: 'khaki', x: 940, y: 620, rx: 130, ry: 100 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1080, y: 560 }, { x: 1320, y: 430 }, { x: 1540, y: 320 }] },
      { k: 'ring', side: 'olive', x: 1640, y: 270, rx: 150, ry: 120 },
      { k: 'arrow', side: 'olive', pts: [{ x: 1880, y: 640 }, { x: 1500, y: 660 }, { x: 1130, y: 640 }] },
      { k: 'note', side: 'olive', x: 1860, y: 760, text: 'they march here', size: 50, rot: -4, align: 'end' },
      { k: 'note', side: 'khaki', x: 820, y: 500, text: 'TAKE FIRST', size: 50, rot: -4 },
    ],
  },
  'c-meteor': {
    marks: [
      { k: 'box', side: 'khaki', x: 80, y: 230, w: 330, h: 250 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 440, y: 400 }, { x: 740, y: 560 }, { x: 950, y: 620 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1000, y: 790 }, { x: 900, y: 1030 }, { x: 780, y: 1190 }] },
      { k: 'ring', side: 'olive', x: 1990, y: 330, rx: 170, ry: 140 },
      { k: 'note', side: 'khaki', x: 1720, y: 170, text: 'DROP HERE', size: 60, rot: -5, align: 'end' },
      { k: 'arrow', side: 'olive', pts: [{ x: 2260, y: 1190 }, { x: 1840, y: 1090 }, { x: 1440, y: 840 }] },
      { k: 'note', side: 'olive', x: 2280, y: 1340, text: 'they march here', size: 56, rot: -3, align: 'end' },
    ],
  },
  'c-breaker': {
    marks: [
      { k: 'box', side: 'khaki', x: 2030, y: 1040, w: 330, h: 240 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1990, y: 1080 }, { x: 1700, y: 760 }, { x: 1520, y: 470 }] },
      { k: 'ring', side: 'olive', x: 1420, y: 330, rx: 130, ry: 100 },
      { k: 'ring', side: 'olive', x: 850, y: 1330, rx: 130, ry: 100 },
      { k: 'ring', side: 'olive', x: 460, y: 550, rx: 170, ry: 130 },
      { k: 'note', side: 'khaki', x: 1660, y: 400, text: 'START HERE', size: 56, rot: -4 },
      { k: 'note', side: 'olive', x: 420, y: 780, text: 'Juggernauts', size: 60, rot: -4 },
    ],
  },
  'c-nightwatch': {
    marks: [
      { k: 'box', side: 'khaki', x: 1040, y: 710, w: 320, h: 220 },
      { k: 'arrow', side: 'olive', pts: [{ x: 160, y: 850 }, { x: 520, y: 820 }, { x: 900, y: 800 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 2260, y: 830 }, { x: 1880, y: 840 }, { x: 1500, y: 800 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 1200, y: 120 }, { x: 1230, y: 330 }, { x: 1220, y: 560 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 1210, y: 1500 }, { x: 1180, y: 1300 }, { x: 1160, y: 1080 }] },
      { k: 'note', side: 'khaki', x: 1440, y: 1000, text: 'STAY TOGETHER', size: 56, rot: -4 },
    ],
  },
}

/** The campaign, in play order: chapters (any number), each a list of operations (any number, any biome).
 *  A slot is a mission id with the place it's fought, or a name still in planning. Set in the campaign
 *  lab (/campaign/), which sends this whole list. A mission sits in at most one slot. */
/** `finale: true` marks the campaign's last mission: winning it plays the ending (set in the campaign lab). */
export type CampaignSlot = { mission: string; where: string; finale?: true } | { plan: string }
/** `unlocks`: the Skirmish words (Light/Normal/Heavy = easy/medium/hard, hold/destroy/escort/survive) that clearing this chapter opens; set in the campaign lab. */
/** `opening`: a film from data/cinematics.ts that plays before the briefing of the chapter's first operation (set in the campaign lab). */
export interface Campaign { tab: string; title: string; line: string; slots: CampaignSlot[]; unlocks?: string[]; opening?: string }
export const CAMPAIGNS: Campaign[] = [
  { tab: 'Red desert', title: 'Landfall', line: 'The machines took the planet. We are taking it back.',
    slots: [{ mission: 'c-landfall', where: 'Relay station' }, { mission: 'c-meteor', where: 'Gun mesa' }, { mission: 'c-breaker', where: 'War foundries' }, { mission: 'c-nightwatch', where: 'Last beacon' }] },
]
