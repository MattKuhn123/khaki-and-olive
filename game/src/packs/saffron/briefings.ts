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
  'c-hollowoak': {
    marks: [
      { k: 'box', side: 'khaki', x: 60, y: 620, w: 300, h: 230 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 380, y: 740 }, { x: 700, y: 750 }, { x: 1010, y: 740 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 600, y: 660 }, { x: 740, y: 500 }, { x: 1110, y: 300 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 600, y: 850 }, { x: 800, y: 1030 }, { x: 1290, y: 1165 }] },
      { k: 'ring', side: 'olive', x: 1130, y: 740, rx: 130, ry: 105 },
      { k: 'ring', side: 'olive', x: 1245, y: 275, rx: 130, ry: 95 },
      { k: 'ring', side: 'olive', x: 1425, y: 1165, rx: 130, ry: 95 },
      { k: 'arrow', side: 'olive', pts: [{ x: 2220, y: 710 }, { x: 1900, y: 700 }, { x: 1560, y: 760 }] },
      { k: 'note', side: 'khaki', x: 900, y: 470, text: 'hide here', rot: -6 },
    ],
  },
  'c-lantern': {
    marks: [
      { k: 'box', side: 'khaki', x: 60, y: 590, w: 310, h: 220 },
      { k: 'ring', side: 'khaki', x: 1035, y: 285, rx: 120, ry: 90, dash: 'dash' },
      { k: 'ring', side: 'khaki', x: 1065, y: 1110, rx: 120, ry: 90, dash: 'dash' },
      { k: 'arrow', side: 'khaki', pts: [{ x: 340, y: 560 }, { x: 460, y: 410 }, { x: 760, y: 305 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 340, y: 840 }, { x: 470, y: 980 }, { x: 760, y: 1105 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1200, y: 310 }, { x: 1430, y: 390 }, { x: 1590, y: 540 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1220, y: 1110 }, { x: 1430, y: 1020 }, { x: 1590, y: 870 }] },
      { k: 'ring', side: 'olive', x: 1700, y: 695, rx: 160, ry: 125 },
    ],
  },
  'c-bowyer': {
    marks: [
      { k: 'box', side: 'khaki', x: 60, y: 620, w: 300, h: 230 },
      { k: 'ring', side: 'olive', x: 1240, y: 290, rx: 140, ry: 100 },
      { k: 'ring', side: 'olive', x: 2090, y: 745, rx: 130, ry: 110 },
      { k: 'ring', side: 'olive', x: 1255, y: 1150, rx: 140, ry: 100 },
      { k: 'arrow', side: 'olive', pts: [{ x: 1690, y: 640 }, { x: 1650, y: 430 }, { x: 1420, y: 300 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 1690, y: 810 }, { x: 1640, y: 1010 }, { x: 1430, y: 1130 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 640, y: 650 }, { x: 760, y: 440 }, { x: 1080, y: 285 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 640, y: 780 }, { x: 780, y: 990 }, { x: 1090, y: 1150 }] },
    ],
  },
  'c-wolfpit': {
    marks: [
      { k: 'box', side: 'khaki', x: 60, y: 640, w: 300, h: 230 },
      { k: 'ring', side: 'olive', x: 1410, y: 750, rx: 150, ry: 175 },
      { k: 'note', side: 'olive', x: 1080, y: 690, text: 'a trap', rot: -8 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 640, y: 560 }, { x: 860, y: 280 }, { x: 1560, y: 240 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1700, y: 250 }, { x: 2070, y: 330 }, { x: 1960, y: 650 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 640, y: 960 }, { x: 860, y: 1230 }, { x: 1560, y: 1265 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1700, y: 1255 }, { x: 2070, y: 1160 }, { x: 1960, y: 860 }] },
      { k: 'ring', side: 'olive', x: 1710, y: 750, rx: 120, ry: 100, dash: 'dash' },
    ],
  },
  'c-goatstair': {
    marks: [
      { k: 'box', side: 'khaki', x: 60, y: 740, w: 300, h: 230 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 560, y: 820 }, { x: 630, y: 560 }, { x: 830, y: 480 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 900, y: 480 }, { x: 1100, y: 470 }, { x: 1330, y: 500 }] },
      { k: 'note', side: 'khaki', x: 1000, y: 400, text: 'archers up here', rot: -4 },
      { k: 'ring', side: 'olive', x: 1390, y: 800, rx: 190, ry: 110 },
      { k: 'ring', side: 'olive', x: 2010, y: 800, rx: 150, ry: 120 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 620, y: 890 }, { x: 860, y: 870 }, { x: 1130, y: 825 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 2230, y: 780 }, { x: 2200, y: 790 }, { x: 2140, y: 795 }] },
    ],
  },
  'c-twobridges': {
    marks: [
      { k: 'box', side: 'khaki', x: 400, y: 550, w: 320, h: 300 },
      { k: 'arrow', side: 'olive', pts: [{ x: 2220, y: 380 }, { x: 1900, y: 385 }, { x: 1290, y: 400 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 2220, y: 1020 }, { x: 1900, y: 1025 }, { x: 1290, y: 1000 }] },
      { k: 'note', side: 'khaki', x: 1000, y: 300, text: 'cut this one', rot: -6 },
      { k: 'ring', side: 'khaki', x: 1180, y: 400, rx: 75, ry: 65 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 720, y: 820 }, { x: 860, y: 930 }, { x: 1050, y: 990 }] },
      { k: 'ring', side: 'khaki', x: 1000, y: 1000, rx: 120, ry: 100, dash: 'dash' },
    ],
  },
  'c-beacons': {
    marks: [
      { k: 'box', side: 'khaki', x: 60, y: 670, w: 300, h: 230 },
      { k: 'ring', side: 'olive', x: 1090, y: 340, rx: 130, ry: 100 },
      { k: 'ring', side: 'olive', x: 1130, y: 1250, rx: 130, ry: 100 },
      { k: 'ring', side: 'olive', x: 1730, y: 700, rx: 170, ry: 125 },
      { k: 'arrow', side: 'olive', pts: [{ x: 1375, y: 60 }, { x: 1385, y: 170 }, { x: 1330, y: 270 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 1485, y: 1440 }, { x: 1490, y: 1310 }, { x: 1400, y: 1190 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 2320, y: 735 }, { x: 2120, y: 740 }, { x: 1930, y: 735 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 580, y: 680 }, { x: 690, y: 430 }, { x: 900, y: 320 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 600, y: 900 }, { x: 780, y: 1110 }, { x: 970, y: 1190 }] },
    ],
  },
  'c-eaglesgate': {
    marks: [
      { k: 'box', side: 'khaki', x: 60, y: 660, w: 300, h: 230 },
      { k: 'ring', side: 'olive', x: 1640, y: 755, rx: 140, ry: 120 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 570, y: 660 }, { x: 650, y: 420 }, { x: 800, y: 270 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 900, y: 250 }, { x: 1100, y: 250 }, { x: 1330, y: 270 }] },
      { k: 'note', side: 'khaki', x: 1080, y: 190, text: 'catapult', rot: -4 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 620, y: 775 }, { x: 900, y: 760 }, { x: 1230, y: 750 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 838, y: 1420 }, { x: 870, y: 1150 }, { x: 1000, y: 880 }] },
      { k: 'ring', side: 'olive', x: 1350, y: 750, rx: 60, ry: 330, dash: 'dash' },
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
  'c-threegates': {
    marks: [
      { k: 'arrow', side: 'khaki', pts: [{ x: 420, y: 640 }, { x: 760, y: 340 }, { x: 1280, y: 300 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 420, y: 880 }, { x: 760, y: 1170 }, { x: 1280, y: 1200 }, { x: 1700, y: 1050 }, { x: 1840, y: 860 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 1660, y: 690 }, { x: 1610, y: 500 }, { x: 1480, y: 330 }] },
      { k: 'ring', side: 'khaki', x: 1900, y: 750, rx: 130, ry: 110 },
      { k: 'note', side: 'olive', x: 1650, y: 620, text: 'one guard', size: 46, rot: -4 },
    ],
  },
  'c-marketcross': {
    marks: [
      { k: 'ring', side: 'khaki', x: 1150, y: 720, rx: 130, ry: 110 }, { k: 'ring', side: 'khaki', x: 1680, y: 300, rx: 110, ry: 95 }, { k: 'ring', side: 'khaki', x: 1680, y: 1140, rx: 110, ry: 95 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 420, y: 720 }, { x: 700, y: 700 }, { x: 990, y: 720 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 2250, y: 730 }, { x: 1800, y: 730 }, { x: 1420, y: 720 }] },
      { k: 'note', side: 'khaki', x: 1010, y: 385, text: 'open doors', size: 46, rot: -3 },
    ],
  },
  'c-longnight': {
    marks: [
      { k: 'ring', side: 'khaki', x: 1280, y: 740, rx: 150, ry: 120 },
      { k: 'arrow', side: 'olive', pts: [{ x: 60, y: 520 }, { x: 450, y: 520 }, { x: 880, y: 520 }] }, { k: 'arrow', side: 'olive', pts: [{ x: 60, y: 1070 }, { x: 450, y: 1080 }, { x: 880, y: 1060 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 2280, y: 730 }, { x: 1950, y: 730 }, { x: 1560, y: 740 }] },
      { k: 'note', side: 'olive', x: 700, y: 990, text: 'the breach', size: 46, rot: -4 },
    ],
  },
  'c-crownkeep': {
    marks: [
      { k: 'ring', side: 'khaki', x: 1120, y: 800, rx: 120, ry: 110 }, { k: 'ring', side: 'khaki', x: 1650, y: 800, rx: 120, ry: 110 }, { k: 'ring', side: 'khaki', x: 2140, y: 800, rx: 120, ry: 110 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 420, y: 720 }, { x: 620, y: 470 }, { x: 960, y: 430 }] }, { k: 'arrow', side: 'khaki', pts: [{ x: 420, y: 880 }, { x: 620, y: 1130 }, { x: 960, y: 1170 }] },
      { k: 'ring', side: 'olive', x: 2490, y: 800, rx: 180, ry: 110, dash: 'dash' },
      { k: 'note', side: 'olive', x: 2430, y: 660, text: 'it is up here', size: 48, rot: -4 },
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
  { tab: 'Deep forest', title: 'Under the leaves', line: 'They have gone into the trees.', opening: 'swamp',
    slots: [
      { mission: 'c-hollowoak', where: 'Three clearings' }, { mission: 'c-lantern', where: 'Lights in the wood' },
      { mission: 'c-bowyer', where: 'Where arrows are made' }, { mission: 'c-wolfpit', where: 'The forest fort' },
    ] },
  { tab: 'Mountains', title: 'The high road', line: 'The only way to their king is up.', opening: 'alpine',
    slots: [
      { mission: 'c-goatstair', where: 'The narrow pass' }, { mission: 'c-twobridges', where: 'Two ways across' },
      { mission: 'c-beacons', where: 'Three fires' }, { mission: 'c-eaglesgate', where: 'The stone fort' },
    ] },
  { tab: 'Castle town', title: 'The violet crown', line: 'Their town, their walls, their king.', opening: 'urban',
    slots: [
      { mission: 'c-threegates', where: 'The outer wall' }, { mission: 'c-marketcross', where: 'House by house' },
      { mission: 'c-longnight', where: 'Both sides of the wall' }, { mission: 'c-crownkeep', where: 'Three walls', finale: true },
    ] },
]
