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
  'c-thinice': {
    marks: [
      { k: 'box', side: 'khaki', x: 1040, y: 560, w: 320, h: 230 },
      { k: 'ring', side: 'khaki', x: 620, y: 750, rx: 90, ry: 80 },
      { k: 'ring', side: 'khaki', x: 1800, y: 770, rx: 90, ry: 80 },
      { k: 'note', side: 'khaki', x: 420, y: 640, text: 'BLOW IT', size: 56, rot: -4, align: 'end' },
      { k: 'note', side: 'khaki', x: 1930, y: 700, text: 'BLOW IT', size: 56, rot: -4 },
      { k: 'arrow', side: 'olive', pts: [{ x: 1230, y: 1480 }, { x: 1215, y: 1280 }, { x: 1200, y: 1120 }] },
      { k: 'note', side: 'olive', x: 1300, y: 1400, text: 'then they wade here', size: 56, rot: -4 },
      { k: 'arrow', side: 'olive', pts: [{ x: 120, y: 1090 }, { x: 380, y: 1080 }, { x: 560, y: 870 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 2280, y: 1110 }, { x: 2030, y: 1080 }, { x: 1860, y: 880 }] },
    ],
  },
  'c-overlook': {
    marks: [
      { k: 'box', side: 'khaki', x: 90, y: 150, w: 320, h: 240 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 440, y: 390 }, { x: 900, y: 300 }, { x: 1280, y: 390 }] },
      { k: 'ring', side: 'khaki', x: 1300, y: 660, rx: 130, ry: 120 },
      { k: 'note', side: 'khaki', x: 1420, y: 470, text: 'WAY UP', size: 56, rot: -4 },
      { k: 'arrow', side: 'olive', pts: [{ x: 2280, y: 1200 }, { x: 1900, y: 1130 }, { x: 1500, y: 1060 }] },
      { k: 'note', side: 'olive', x: 2280, y: 1330, text: 'they march here', size: 56, rot: -3, align: 'end' },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1300, y: 870 }, { x: 1310, y: 980 }] },
      { k: 'ring', side: 'olive', x: 640, y: 1115, rx: 140, ry: 110 },
    ],
  },
  'c-pipeline': {
    marks: [
      { k: 'box', side: 'khaki', x: 2030, y: 1320, w: 330, h: 230 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 2000, y: 1230 }, { x: 1720, y: 1140 }, { x: 1460, y: 1010 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1120, y: 780 }, { x: 880, y: 670 }, { x: 560, y: 430 }] },
      { k: 'ring', side: 'olive', x: 1430, y: 690, rx: 190, ry: 130 },
      { k: 'note', side: 'olive', x: 1560, y: 600, text: 'guns on the cliff', size: 56, rot: -4 },
      { k: 'ring', side: 'khaki', x: 1260, y: 840, rx: 120, ry: 80, dash: 'dash' },
      { k: 'note', side: 'khaki', x: 1080, y: 980, text: 'DOME HERE', size: 56, rot: -4, align: 'end' },
      { k: 'ring', side: 'olive', x: 420, y: 300, rx: 130, ry: 100 },
    ],
  },
  'c-whiteout': {
    marks: [
      { k: 'box', side: 'khaki', x: 480, y: 1300, w: 330, h: 240 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1840, y: 1300 }, { x: 1990, y: 900 }, { x: 1960, y: 420 }] },
      { k: 'note', side: 'khaki', x: 2020, y: 240, text: 'DROP HERE', size: 60, rot: -4 },
      { k: 'ring', side: 'olive', x: 830, y: 420, rx: 480, ry: 260, dash: 'dash' },
      { k: 'note', side: 'olive', x: 620, y: 130, text: 'flak', size: 56, rot: -4 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1800, y: 420 }, { x: 1620, y: 480 }, { x: 1520, y: 560 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 760, y: 680 }, { x: 750, y: 880 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 1480, y: 680 }, { x: 1480, y: 860 }] },
    ],
  },
  'c-longline': {
    marks: [
      { k: 'box', side: 'khaki', x: 1820, y: 640, w: 320, h: 270 },
      { k: 'arrow', side: 'olive', pts: [{ x: 100, y: 380 }, { x: 700, y: 390 }, { x: 1400, y: 390 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 100, y: 770 }, { x: 700, y: 780 }, { x: 1500, y: 780 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 100, y: 1180 }, { x: 700, y: 1190 }, { x: 1500, y: 1210 }] },
      { k: 'note', side: 'khaki', x: 820, y: 680, text: 'SWEEP ALONG', size: 60, rot: -1 },
      { k: 'note', side: 'olive', x: 300, y: 980, text: 'single file', size: 56, rot: -3 },
    ],
  },
  'c-decoy': {
    marks: [
      { k: 'box', side: 'khaki', x: 1000, y: 1325, w: 330, h: 230 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 960, y: 1320 }, { x: 600, y: 1100 }, { x: 380, y: 520 }] },
      { k: 'note', side: 'khaki', x: 480, y: 640, text: 'BAIT', size: 66, rot: -4 },
      { k: 'arrow', side: 'olive', pts: [{ x: 1640, y: 480 }, { x: 1100, y: 390 }, { x: 480, y: 350 }] },
      { k: 'note', side: 'olive', x: 900, y: 260, text: 'the guard runs west', size: 56, rot: -4 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1300, y: 1320 }, { x: 1560, y: 1160 }, { x: 1720, y: 900 }] },
      { k: 'note', side: 'khaki', x: 1900, y: 1010, text: 'THEN STRIKE', size: 56, rot: -4 },
      { k: 'ring', side: 'olive', x: 1760, y: 700, rx: 190, ry: 190 },
    ],
  },
  'c-lifeline': {
    marks: [
      { k: 'box', side: 'khaki', x: 90, y: 700, w: 320, h: 250 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 440, y: 760 }, { x: 680, y: 640 }, { x: 840, y: 400 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 440, y: 900 }, { x: 680, y: 1040 }, { x: 900, y: 1200 }] },
      { k: 'ring', side: 'khaki', x: 900, y: 330, rx: 120, ry: 90 },
      { k: 'ring', side: 'khaki', x: 980, y: 1270, rx: 120, ry: 90 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1040, y: 270 }, { x: 1400, y: 260 }, { x: 1780, y: 680 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1200, y: 1340 }, { x: 1500, y: 1280 }, { x: 1780, y: 930 }] },
      { k: 'ring', side: 'olive', x: 1870, y: 800, rx: 170, ry: 150 },
      { k: 'note', side: 'khaki', x: 940, y: 170, text: 'FREE THEM FIRST', size: 56, rot: -4 },
    ],
  },
  'c-keystone': {
    marks: [
      { k: 'box', side: 'khaki', x: 2000, y: 190, w: 330, h: 270 },
      { k: 'arrow', side: 'olive', pts: [{ x: 860, y: 770 }, { x: 1000, y: 770 }, { x: 1250, y: 765 }] },
      { k: 'note', side: 'olive', x: 1300, y: 620, text: 'every gun points here', size: 56, rot: -4 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 2000, y: 480 }, { x: 1660, y: 900 }, { x: 1450, y: 1170 }, { x: 1120, y: 1290 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1010, y: 1290 }, { x: 800, y: 1180 }, { x: 680, y: 940 }] },
      { k: 'note', side: 'khaki', x: 1150, y: 1430, text: 'BACK DOOR', size: 56, rot: -4 },
      { k: 'ring', side: 'olive', x: 690, y: 800, rx: 160, ry: 140 },
    ],
  },
  'c-doorstep': {
    marks: [
      { k: 'box', side: 'khaki', x: 80, y: 1080, w: 340, h: 260 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 440, y: 1130 }, { x: 650, y: 1140 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 760, y: 1020 }, { x: 800, y: 760 }, { x: 1050, y: 730 }] },
      { k: 'ring', side: 'khaki', x: 1220, y: 725, rx: 330, ry: 290 },
      { k: 'note', side: 'khaki', x: 1520, y: 440, text: 'HOLD THE HOUSES', size: 56, rot: -4 },
      { k: 'arrow', side: 'olive', pts: [{ x: 2280, y: 690 }, { x: 1900, y: 730 }, { x: 1560, y: 740 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 1220, y: 60 }, { x: 1230, y: 360 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 1240, y: 1540 }, { x: 1220, y: 1180 }] },
    ],
  },
  'c-blackout': {
    marks: [
      { k: 'box', side: 'khaki', x: 2020, y: 690, w: 310, h: 270 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1990, y: 780 }, { x: 1780, y: 740 }, { x: 1640, y: 460 }] },
      { k: 'ring', side: 'olive', x: 1600, y: 320, rx: 130, ry: 150 },
      { k: 'ring', side: 'olive', x: 1130, y: 1290, rx: 170, ry: 130 },
      { k: 'ring', side: 'olive', x: 620, y: 720, rx: 190, ry: 140 },
      { k: 'note', side: 'olive', x: 1760, y: 240, text: 'two Juggernauts', size: 56, rot: -4 },
      { k: 'note', side: 'olive', x: 1330, y: 1420, text: 'two more', size: 56, rot: -4 },
      { k: 'note', side: 'olive', x: 380, y: 540, text: 'and two more', size: 56, rot: -4 },
      { k: 'note', side: 'khaki', x: 1400, y: 130, text: 'EMP FIRST', size: 56, rot: -4, align: 'end' },
    ],
  },
  'c-exodus': {
    marks: [
      { k: 'box', side: 'khaki', x: 1110, y: 80, w: 330, h: 270 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1180, y: 360 }, { x: 1180, y: 520 }, { x: 860, y: 730 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 640, y: 880 }, { x: 700, y: 1100 }, { x: 980, y: 1300 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1120, y: 1330 }, { x: 1420, y: 1390 }, { x: 1690, y: 1350 }] },
      { k: 'ring', side: 'khaki', x: 1200, y: 480, rx: 90, ry: 70 },
      { k: 'ring', side: 'khaki', x: 660, y: 820, rx: 90, ry: 70 },
      { k: 'ring', side: 'khaki', x: 700, y: 1060, rx: 90, ry: 70 },
      { k: 'note', side: 'khaki', x: 520, y: 1010, text: 'TURRETS HERE', size: 56, rot: -4, align: 'end' },
      { k: 'arrow', side: 'olive', pts: [{ x: 2280, y: 410 }, { x: 1800, y: 420 }, { x: 1360, y: 470 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 80, y: 620 }, { x: 360, y: 640 }, { x: 560, y: 750 }] },
      { k: 'ring', side: 'olive', x: 1800, y: 1310, rx: 140, ry: 120 },
    ],
  },
  'c-daybreak': {
    marks: [
      { k: 'box', side: 'khaki', x: 1030, y: 1290, w: 340, h: 260 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1040, y: 1240 }, { x: 820, y: 1000 }, { x: 620, y: 780 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1370, y: 1240 }, { x: 1580, y: 1000 }, { x: 1800, y: 790 }] },
      { k: 'ring', side: 'olive', x: 1200, y: 300, rx: 200, ry: 170 },
      { k: 'ring', side: 'olive', x: 560, y: 640, rx: 140, ry: 110 },
      { k: 'ring', side: 'olive', x: 1860, y: 650, rx: 140, ry: 110 },
      { k: 'note', side: 'khaki', x: 1000, y: 1160, text: 'WALL TO WALL', size: 56, rot: -4, align: 'end' },
      { k: 'note', side: 'olive', x: 1440, y: 250, text: 'it burns what it sees', size: 56, rot: -4 },
      { k: 'note', side: 'khaki', x: 1260, y: 1210, text: 'SAFE BEHIND', size: 50, rot: -3 },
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
  { tab: 'Red desert', title: 'Landfall', line: 'The machines took the planet. We are taking it back.', opening: 'desert',
    slots: [{ mission: 'c-landfall', where: 'Relay station' }, { mission: 'c-meteor', where: 'Gun mesa' }, { mission: 'c-breaker', where: 'War foundries' }, { mission: 'c-nightwatch', where: 'Last beacon' }] },
  { tab: 'Ice fields', title: 'Cold front', line: 'The machines went north, and the cold came down.', opening: 'alpine',
    slots: [{ mission: 'c-thinice', where: 'Frozen crossing' }, { mission: 'c-overlook', where: 'Pass road' }, { mission: 'c-pipeline', where: 'Pump road' }, { mission: 'c-whiteout', where: 'Ice wall' }] },
  { tab: 'Glowing jungle', title: 'Afterglow', line: 'Everything here shines, and some of it shoots.', opening: 'swamp',
    slots: [{ mission: 'c-longline', where: 'Three causeways' }, { mission: 'c-decoy', where: 'Spore works' }, { mission: 'c-lifeline', where: 'Lost squads' }, { mission: 'c-keystone', where: 'River fortress' }] },
  { tab: 'Colony city', title: 'Homecoming', line: 'The first streets we built. The Core sits at the end of them.', opening: 'urban',
    slots: [{ mission: 'c-doorstep', where: 'Colony plaza' }, { mission: 'c-blackout', where: 'Power district' }, { mission: 'c-exodus', where: 'Evacuation route' }, { mission: 'c-daybreak', where: 'The Core', finale: true }] },
]
