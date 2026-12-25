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
      { k: 'arrow', side: 'khaki', pts: [{ x: 150, y: 830 }, { x: 150, y: 330 }, { x: 510, y: 220 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 390, y: 880 }, { x: 720, y: 710 }, { x: 960, y: 665 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 390, y: 1050 }, { x: 700, y: 1095 }, { x: 1080, y: 1085 }] },
      { k: 'ring', side: 'olive', x: 660, y: 215, rx: 120, ry: 95 },
      { k: 'ring', side: 'olive', x: 1170, y: 660, rx: 120, ry: 95 },
      { k: 'ring', side: 'olive', x: 1230, y: 1085, rx: 120, ry: 95 },
      { k: 'ring', side: 'olive', x: 1720, y: 505, rx: 150, ry: 125 },
      { k: 'arrow', side: 'olive', pts: [{ x: 1690, y: 190 }, { x: 1400, y: 190 }, { x: 1120, y: 205 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 1690, y: 1200 }, { x: 1560, y: 1090 }, { x: 1390, y: 1085 }] },
    ],
  },
  'c-thornwick': {
    marks: [
      { k: 'box', side: 'khaki', x: 60, y: 550, w: 300, h: 230 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 390, y: 655 }, { x: 800, y: 650 }, { x: 1360, y: 652 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 300, y: 520 }, { x: 390, y: 260 }, { x: 1080, y: 195 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 300, y: 810 }, { x: 400, y: 1050 }, { x: 1080, y: 1095 }] },
      { k: 'ring', side: 'olive', x: 1240, y: 205, rx: 120, ry: 95 },
      { k: 'ring', side: 'olive', x: 1240, y: 1090, rx: 120, ry: 95 },
      { k: 'ring', side: 'olive', x: 1690, y: 650, rx: 140, ry: 115 },
      { k: 'arrow', side: 'olive', pts: [{ x: 1720, y: 1250 }, { x: 1620, y: 1080 }, { x: 1400, y: 1000 }] },
    ],
  },
  'c-barleyrun': {
    marks: [
      { k: 'box', side: 'khaki', x: 40, y: 545, w: 310, h: 220 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 370, y: 650 }, { x: 640, y: 650 }, { x: 860, y: 655 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 480, y: 610 }, { x: 640, y: 380 }, { x: 1060, y: 215 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 480, y: 700 }, { x: 640, y: 940 }, { x: 1040, y: 1080 }] },
      { k: 'ring', side: 'olive', x: 985, y: 650, rx: 130, ry: 95 },
      { k: 'ring', side: 'olive', x: 1235, y: 205, rx: 130, ry: 85, dash: 'dot' },
      { k: 'ring', side: 'olive', x: 1240, y: 1085, rx: 130, ry: 85, dash: 'dot' },
      { k: 'ring', side: 'olive', x: 2190, y: 645, rx: 150, ry: 115 },
      { k: 'arrow', side: 'olive', pts: [{ x: 1560, y: 60 }, { x: 1560, y: 250 }, { x: 1560, y: 520 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 1560, y: 1240 }, { x: 1560, y: 1040 }, { x: 1560, y: 780 }] },
    ],
  },
  'c-harrow': {
    marks: [
      { k: 'box', side: 'khaki', x: 550, y: 366, w: 700, h: 578 },
      { k: 'arrow', side: 'olive', pts: [{ x: 2040, y: 650 }, { x: 1700, y: 650 }, { x: 1300, y: 650 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 1755, y: 60 }, { x: 1300, y: 190 }, { x: 910, y: 320 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 1755, y: 1240 }, { x: 1300, y: 1120 }, { x: 910, y: 985 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1270, y: 560 }, { x: 1420, y: 480 }, { x: 1560, y: 470 }] },
      { k: 'ring', side: 'olive', x: 1830, y: 640, rx: 120, ry: 95, dash: 'dash' },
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
  { tab: 'Farmland', title: 'The bread war', line: 'The violet host is in our fields.', opening: 'desert',
    slots: [
      { mission: 'c-millbrook', where: 'Farms and a mill' }, { mission: 'c-thornwick', where: 'A fort of logs' },
      { mission: 'c-barleyrun', where: 'The wagon road' }, { mission: 'c-harrow', where: 'Our own walls' },
    ] },
]
