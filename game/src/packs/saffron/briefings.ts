// What the commander tells you before each mission, and the grease-pencil marks on the briefing map.
// Marks are in map pixels (the same as the mission's size). Olive marks are red, khaki marks blue.
// Only write what our own scouts could know: guesses and hunches, never exact wave counts or timings.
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
  'c-millbrook': {
    marks: [
      { k: 'box', side: 'khaki', x: 80, y: 850, w: 290, h: 230 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 380, y: 890 }, { x: 520, y: 790 }, { x: 610, y: 660 }] },
      { k: 'ring', side: 'khaki', x: 690, y: 570, rx: 130, ry: 105 },
      { k: 'note', side: 'khaki', x: 500, y: 400, text: 'FARM FIRST', size: 52, rot: -4 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 830, y: 640 }, { x: 980, y: 620 }, { x: 1080, y: 540 }] },
      { k: 'ring', side: 'olive', x: 1160, y: 470, rx: 125, ry: 105 },
      { k: 'ring', side: 'olive', x: 1720, y: 500, rx: 150, ry: 125 },
      { k: 'ring', side: 'olive', x: 1240, y: 900, rx: 200, ry: 150, dash: 'dot' },
      { k: 'note', side: 'olive', x: 1130, y: 1120, text: 'knights roam here', size: 50, rot: -3 },
      { k: 'arrow', side: 'olive', pts: [{ x: 580, y: 60 }, { x: 570, y: 200 }, { x: 610, y: 340 }] },
      { k: 'note', side: 'olive', x: 640, y: 150, text: 'more from the north?', size: 48, rot: -3 },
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
  { tab: 'Farmland', title: 'The bread war', line: 'The violet host is in our fields.',
    slots: [{ mission: 'c-millbrook', where: 'Farms and a mill' }] },
]
