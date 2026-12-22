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
    slots: [{ mission: 'c-landfall', where: 'Relay station' }, { plan: '' }] },
]
