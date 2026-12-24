// What the commander tells you before each mission, and the grease-pencil marks on the briefing map.
// Marks are in map pixels (the same as the mission's size). Olive marks are red, khaki marks blue.
// Only write what khaki intel could know: guesses and hunches, never exact wave counts or timings.
import type { Pt } from '../sim/geom'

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
  sandbox: {
    marks: [
      { k: 'arrow', side: 'olive', pts: [{ x: 689, y: -7 }, { x: 689, y: 688 }, { x: 674, y: 1303 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 814, y: 6 }, { x: 796, y: 858 }, { x: 727, y: 1395 }] },
      { k: 'box', side: 'khaki', x: 254, y: 2749, w: 220, h: 110 },
      {
        k: 'note',
        side: 'olive',
        x: 897,
        y: 1403,
        text: 'Reinforcements',
        size: 50,
        rot: -6,
        align: 'end',
      },
      { k: 'note', side: 'khaki', x: 500, y: 149, text: 'TAKE', size: 50, rot: -4 },
      { k: 'box', side: 'olive', x: 161, y: 2274, w: 569, h: 314 },
      { k: 'ring', side: 'olive', x: 663, y: 1472, rx: 220, ry: 174, dash: 'dash' },
      { k: 'note', side: 'olive', x: 487, y: 2431, text: 'Garrison', size: 50, rot: -4 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 436, y: 2774 }, { x: 555, y: 206 }] },
      { k: 'ring', side: 'khaki', x: 568, y: 174, rx: 187, ry: 164 },
    ],
  },
  frost: {
    marks: [
      { k: 'arrow', side: 'khaki', pts: [{ x: 200, y: 890 }, { x: 520, y: 700 }, { x: 690, y: 520 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 800, y: 560 }, { x: 1060, y: 410 }, { x: 1270, y: 200 }] },
      { k: 'ring', side: 'olive', x: 395, y: 680, rx: 90, ry: 60, dash: 'dash' },
      { k: 'ring', side: 'olive', x: 880, y: 612, rx: 90, ry: 60, dash: 'dash' },
      { k: 'ring', side: 'olive', x: 1140, y: 440, rx: 120, ry: 70, dash: 'dash' },
      { k: 'ring', side: 'olive', x: 1330, y: 140, rx: 140, ry: 105 },
      { k: 'box', side: 'khaki', x: 680, y: 480, w: 130, h: 100 },
      { k: 'note', side: 'olive', x: 250, y: 600, text: 'ridges held?', size: 48, rot: -4 },
      { k: 'note', side: 'olive', x: 1490, y: 300, text: 'OUTPOST', align: 'end' },
      { k: 'note', side: 'khaki', x: 560, y: 470, text: 'keep it standing', size: 46, rot: -6 },
      { k: 'note', side: 'khaki', x: 60, y: 820, text: 'CONVOY', rot: -4 },
    ],
  },
  'c-reveille': {
    marks: [
      { k: 'box', side: 'khaki', x: 90, y: 740, w: 280, h: 220 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 380, y: 770 }, { x: 640, y: 620 }, { x: 960, y: 370 }] },
      { k: 'ring', side: 'olive', x: 1150, y: 260, rx: 170, ry: 150 },
      { k: 'note', side: 'olive', x: 900, y: 560, text: 'TANK' },
      { k: 'note', side: 'khaki', x: 1060, y: 500, text: 'TAKE', rot: -4 },
    ],
  },
  'c-mudlark': {
    marks: [
      { k: 'arrow', side: 'khaki', pts: [{ x: 730, y: 820 }, { x: 560, y: 600 }, { x: 440, y: 300 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 810, y: 820 }, { x: 1000, y: 600 }, { x: 1110, y: 320 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 770, y: 800 }, { x: 790, y: 520 }, { x: 710, y: 160 }] },
      { k: 'ring', side: 'olive', x: 410, y: 235, rx: 110, ry: 85 },
      { k: 'ring', side: 'olive', x: 1130, y: 255, rx: 110, ry: 85 },
      { k: 'ring', side: 'olive', x: 690, y: 95, rx: 110, ry: 75 },
      { k: 'ring', side: 'olive', x: 790, y: 370, rx: 80, ry: 50, dash: 'dash' },
      { k: 'box', side: 'khaki', x: 660, y: 800, w: 220, h: 130 },
      { k: 'note', side: 'olive', x: 150, y: 140, text: 'FUEL' },
      { k: 'note', side: 'olive', x: 1260, y: 150, text: 'RADIO' },
      { k: 'note', side: 'olive', x: 830, y: 70, text: 'BARGE' },
      { k: 'note', side: 'olive', x: 880, y: 370, text: 'guarded?', size: 44 },
      { k: 'note', side: 'khaki', x: 900, y: 900, text: 'hold the landing!', size: 48, rot: -4 },
    ],
  },
  'c-highwater': {
    marks: [
      { k: 'arrow', side: 'khaki', pts: [{ x: 1080, y: 1330 }, { x: 1075, y: 1100 }, { x: 1080, y: 930 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1300, y: 1350 }, { x: 2440, y: 1480 }, { x: 2440, y: 480 }, { x: 1500, y: 290 }] },
      { k: 'ring', side: 'olive', x: 1075, y: 690, rx: 270, ry: 70 },
      { k: 'note', side: 'olive', x: 790, y: 740, text: 'GUNS', align: 'end', rot: -4 },
      { k: 'note', side: 'khaki', x: 1190, y: 960, text: 'short, deadly', size: 46, rot: -4 },
      { k: 'note', side: 'khaki', x: 1560, y: 1420, text: 'long, quiet', size: 46, rot: -4 },
      { k: 'ring', side: 'olive', x: 660, y: 260, rx: 120, ry: 90, dash: 'dash' },
      { k: 'box', side: 'khaki', x: 910, y: 1300, w: 340, h: 200 },
    ],
  },
  'c-brickyard': {
    marks: [
      { k: 'arrow', side: 'khaki', pts: [{ x: 760, y: 820 }, { x: 760, y: 620 }, { x: 752, y: 500 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 700, y: 820 }, { x: 560, y: 600 }, { x: 565, y: 370 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 750, y: -20 }, { x: 750, y: 220 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: -20, y: 430 }, { x: 240, y: 430 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 1520, y: 430 }, { x: 1260, y: 430 }] },
      { k: 'ring', side: 'olive', x: 750, y: 430, rx: 110, ry: 85 },
      { k: 'ring', side: 'olive', x: 565, y: 300, rx: 100, ry: 80 },
      { k: 'ring', side: 'olive', x: 1190, y: 240, rx: 90, ry: 70, dash: 'dot' },
      { k: 'box', side: 'khaki', x: 640, y: 815, w: 220, h: 125 },
      { k: 'note', side: 'olive', x: 1490, y: 140, text: 'snipers?', align: 'end', rot: -4 },
      { k: 'note', side: 'olive', x: 960, y: 560, text: 'from every side', size: 46, rot: -5 },
      { k: 'note', side: 'khaki', x: 900, y: 900, text: 'keep the motor pool', size: 44, rot: -3 },
      { k: 'note', side: 'olive', x: 26, y: 389, text: 'Armor', size: 50, rot: -4 },
      { k: 'note', side: 'olive', x: 762, y: 77, text: 'Infantry', size: 50, rot: -4 },
      { k: 'note', side: 'olive', x: 1291, y: 388, text: 'Infantry', size: 50, rot: -4 },
    ],
  },
  'c-wellhead': {
    marks: [
      { k: 'arrow', side: 'khaki', pts: [{ x: 1200, y: 1380 }, { x: 760, y: 1300 }, { x: 480, y: 900 }] },
      { k: 'note', side: 'khaki', x: 820, y: 1000, text: 'cliffs', size: 44, rot: -6 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1340, y: 1330 }, { x: 1360, y: 1000 }, { x: 1340, y: 640 }] },
      { k: 'ring', side: 'khaki', x: 270, y: 720, rx: 170, ry: 150 },
      { k: 'ring', side: 'olive', x: 360, y: 720, rx: 290, ry: 260, dash: 'dash' },
      { k: 'ring', side: 'olive', x: 1330, y: 260, rx: 280, ry: 170 },
      { k: 'ring', side: 'olive', x: 2040, y: 330, rx: 150, ry: 120 },
      { k: 'ring', side: 'olive', x: 1130, y: 560, rx: 140, ry: 120, dash: 'dot' },
      { k: 'ring', side: 'olive', x: 1560, y: 560, rx: 140, ry: 120, dash: 'dot' },
      { k: 'box', side: 'khaki', x: 1150, y: 1330, w: 340, h: 200 },
      { k: 'note', side: 'khaki', x: 60, y: 1080, text: 'HATCHET 2', rot: -4 },
      { k: 'ring', side: 'khaki', x: 1110, y: 1156, rx: 70, ry: 60 },
      { k: 'note', side: 'khaki', x: 880, y: 1120, text: 'HATCHET 1', size: 44, rot: -4, align: 'end' },
      { k: 'note', side: 'olive', x: 60, y: 400, text: 'guard camp', size: 46, rot: -5 },
      { k: 'note', side: 'olive', x: 900, y: 90, text: 'PUMPS', rot: -3 },
      { k: 'note', side: 'olive', x: 2370, y: 560, text: 'RACK', align: 'end', rot: -4 },
      { k: 'note', side: 'olive', x: 1680, y: 800, text: '5 tanks?', size: 50, rot: -5 },
    ],
  },
  'c-tripwire': {
    marks: [
      { k: 'arrow', side: 'khaki', pts: [{ x: 300, y: 780 }, { x: 650, y: 680 }, { x: 900, y: 600 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1000, y: 560 }, { x: 1606, y: 244 }, { x: 1900, y: 900 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 2420, y: 620 }, { x: 2000, y: 640 }, { x: 1750, y: 660 }] },
      { k: 'ring', side: 'khaki', x: 1560, y: 840, rx: 160, ry: 560, dash: 'dash' },
      { k: 'note', side: 'khaki', x: 1250, y: 1460, text: 'OUR MINES', size: 50, rot: -4 },
      { k: 'note', side: 'khaki', x: 1520, y: 150, text: 'lane', size: 42, rot: -5 },
      { k: 'ring', side: 'olive', x: 1960, y: 1000, rx: 110, ry: 90 },
      { k: 'box', side: 'khaki', x: 30, y: 700, w: 340, h: 190 },
    ],
  },

  'c-lantern': {
    marks: [
      { k: 'arrow', side: 'khaki', pts: [{ x: 2150, y: 800 }, { x: 1550, y: 800 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 2150, y: 760 }, { x: 1700, y: 500 }, { x: 1420, y: 400 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 2150, y: 850 }, { x: 1700, y: 1100 }, { x: 1470, y: 1220 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1350, y: 800 }, { x: 870, y: 800 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: -20, y: 800 }, { x: 450, y: 800 }] },
      { k: 'ring', side: 'olive', x: 790, y: 810, rx: 320, ry: 380, dash: 'dash' },
      { k: 'note', side: 'olive', x: 790, y: 380, text: 'houses fill up', size: 50, rot: -4 },
      { k: 'note', side: 'khaki', x: 1060, y: 1300, text: 'phase two', size: 46, rot: -6 },
    ],
  },

  'c-undertow': {
    marks: [
      { k: 'arrow', side: 'khaki', pts: [{ x: 300, y: 1400 }, { x: 900, y: 1100 }, { x: 1450, y: 750 }, { x: 1880, y: 440 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 600, y: -20 }, { x: 580, y: 300 }, { x: 555, y: 600 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 1700, y: -20 }, { x: 1680, y: 200 }, { x: 1625, y: 360 }] },
      { k: 'ring', side: 'khaki', x: 550, y: 655, rx: 90, ry: 70 },
      { k: 'ring', side: 'khaki', x: 1620, y: 406, rx: 90, ry: 70 },
      { k: 'note', side: 'khaki', x: 420, y: 820, text: 'blow it!', size: 50, rot: -5, align: 'end' },
      { k: 'note', side: 'khaki', x: 1400, y: 560, text: 'and this one', size: 42, rot: -5, align: 'end' },
      { k: 'note', side: 'olive', x: 640, y: 200, text: 'armor', rot: -4 },
      { k: 'ring', side: 'olive', x: 1900, y: 420, rx: 130, ry: 110 },
    ],
  },

  'c-breakwire': {
    marks: [
      { k: 'ring', side: 'olive', x: 1120, y: 830, rx: 130, ry: 120 },
      { k: 'note', side: 'olive', x: 1120, y: 700, text: 'ROCKETS', size: 50, rot: -4, align: 'end' },
      { k: 'arrow', side: 'khaki', pts: [{ x: 2050, y: 1350 }, { x: 1600, y: 600 }, { x: 1330, y: 520 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 2050, y: 1420 }, { x: 1500, y: 1350 }, { x: 1200, y: 1350 }] },
      { k: 'note', side: 'khaki', x: 1520, y: 1500, text: 'roll the wire flat', size: 44, rot: -6 },
      { k: 'note', side: 'khaki', x: 1880, y: 560, text: 'box canyon', size: 40, rot: -4 },
      { k: 'ring', side: 'olive', x: 560, y: 380, rx: 200, ry: 200 },
      { k: 'ring', side: 'olive', x: 440, y: 1240, rx: 150, ry: 110 },
    ],
  },
  'c-turnstile': {
    marks: [
      { k: 'ring', side: 'khaki', x: 1430, y: 320, rx: 120, ry: 90 },
      { k: 'note', side: 'khaki', x: 1580, y: 230, text: 'the gap', size: 50, rot: -5 },
      { k: 'arrow', side: 'olive', pts: [{ x: 2420, y: 300 }, { x: 1800, y: 250 }, { x: 1480, y: 280 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: -20, y: 300 }, { x: 700, y: 180 }, { x: 1300, y: 260 }] },
      { k: 'note', side: 'olive', x: 600, y: 120, text: 'tanks', size: 46, rot: -4 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1960, y: 1480 }, { x: 1600, y: 1260 }, { x: 1280, y: 920 }] },
      { k: 'note', side: 'khaki', x: 2000, y: 1380, text: 'reinforcements', size: 40, rot: -4, align: 'end' },
      { k: 'note', side: 'olive', x: 1900, y: 820, text: 'killzone', size: 44, rot: -6 },
      { k: 'box', side: 'khaki', x: 1050, y: 800, w: 300, h: 150 },
    ],
  },

  'c-boardwalk': {
    marks: [
      { k: 'arrow', side: 'khaki', pts: [{ x: 2100, y: 1000 }, { x: 1700, y: 800 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 2100, y: 1100 }, { x: 1800, y: 1250 }, { x: 1640, y: 1280 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1450, y: 800 }, { x: 900, y: 790 }, { x: 500, y: 730 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: -20, y: 1250 }, { x: 900, y: 1210 }, { x: 1350, y: 1050 }] },
      { k: 'note', side: 'khaki', x: 900, y: 690, text: 'causeway', size: 48, rot: -4 },
      { k: 'note', side: 'khaki', x: 700, y: 1000, text: 'MARSH', size: 54, rot: -3 },
      { k: 'ring', side: 'olive', x: 380, y: 715, rx: 130, ry: 110, dash: 'dash' },
      { k: 'note', side: 'olive', x: 380, y: 560, text: 'phase two', size: 44, rot: -4 },
      { k: 'ring', side: 'khaki', x: 1855, y: 330, rx: 90, ry: 70 },
      { k: 'note', side: 'khaki', x: 2000, y: 220, text: 'Allies', rot: -4 },
    ],
  },

  'c-stopwatch': {
    marks: [
      { k: 'arrow', side: 'khaki', pts: [{ x: 300, y: 280 }, { x: 750, y: 560 }, { x: 1150, y: 850 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1300, y: 960 }, { x: 1600, y: 1150 }, { x: 1850, y: 1310 }] },
      { k: 'ring', side: 'olive', x: 1450, y: 990, rx: 110, ry: 90 },
      { k: 'note', side: 'olive', x: 1580, y: 830, text: 'tanks waiting', size: 46, rot: -4 },
      { k: 'note', side: 'khaki', x: 1200, y: 600, text: 'STEEL', size: 52, rot: -6, align: 'end' },
      { k: 'ring', side: 'olive', x: 1880, y: 1330, rx: 140, ry: 110 },
    ],
  },
  'c-gully': {
    marks: [
      { k: 'ring', side: 'khaki', x: 1250, y: 760, rx: 110, ry: 80 },
      { k: 'note', side: 'khaki', x: 1400, y: 960, text: 'one ford', size: 50, rot: -5 },
      { k: 'arrow', side: 'olive', pts: [{ x: -20, y: 700 }, { x: 800, y: 700 }, { x: 1250, y: 760 }, { x: 1900, y: 790 }] },
      { k: 'ring', side: 'olive', x: 470, y: 440, rx: 150, ry: 110 },
      { k: 'ring', side: 'olive', x: 530, y: 1180, rx: 150, ry: 110 },
      { k: 'note', side: 'olive', x: 300, y: 1360, text: 'guns', size: 46, rot: -4 },
      { k: 'note', side: 'khaki', x: 1420, y: 1400, text: 'mesa', size: 44, rot: -4 },
      { k: 'box', side: 'khaki', x: 2050, y: 700, w: 340, h: 190 },
    ],
  },
  'c-alleycat': {
    marks: [
      { k: 'arrow', side: 'khaki', pts: [{ x: 300, y: 1400 }, { x: 500, y: 1150 }, { x: 900, y: 760 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1000, y: 700 }, { x: 1400, y: 500 }, { x: 1800, y: 340 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1000, y: 760 }, { x: 1400, y: 1000 }, { x: 1800, y: 1080 }] },
      { k: 'ring', side: 'olive', x: 1330, y: 700, rx: 980, ry: 590, dash: 'dash' },
      { k: 'note', side: 'olive', x: 1330, y: 90, text: 'every house', size: 48, rot: -4 },
      { k: 'note', side: 'khaki', x: 600, y: 1360, text: 'burn them out', size: 46, rot: -5 },
      { k: 'box', side: 'khaki', x: 50, y: 1340, w: 340, h: 190 },
    ],
  },

  'c-kingfisher': {
    marks: [
      { k: 'arrow', side: 'khaki', pts: [{ x: 300, y: 1100 }, { x: 700, y: 1040 }, { x: 980, y: 1010 }] },
      { k: 'ring', side: 'khaki', x: 1030, y: 1010, rx: 90, ry: 70 },
      { k: 'note', side: 'khaki', x: 900, y: 880, text: 'hold the bridge', size: 46, rot: -5, align: 'end' },
      { k: 'arrow', side: 'olive', pts: [{ x: 600, y: 1620 }, { x: 800, y: 1300 }, { x: 980, y: 1080 }] },
      { k: 'note', side: 'olive', x: 640, y: 1500, text: 'sappers', size: 46, rot: -4 },
      { k: 'ring', side: 'olive', x: 1880, y: 450, rx: 170, ry: 130 },
      { k: 'ring', side: 'olive', x: 2040, y: 1260, rx: 170, ry: 130 },
      { k: 'note', side: 'khaki', x: 1100, y: 1560, text: 'fords: men only', size: 40, rot: -4 },
    ],
  },
  'c-lastlight': {
    marks: [
      { k: 'arrow', side: 'khaki', pts: [{ x: 300, y: 800 }, { x: 900, y: 800 }, { x: 1300, y: 780 }] },
      { k: 'ring', side: 'olive', x: 2000, y: 800, rx: 200, ry: 260 },
      { k: 'note', side: 'olive', x: 1900, y: 520, text: 'the ring', size: 50, rot: -4 },
      { k: 'ring', side: 'olive', x: 1350, y: 520, rx: 70, ry: 90, dash: 'dash' },
      { k: 'ring', side: 'olive', x: 1350, y: 1080, rx: 70, ry: 90, dash: 'dash' },
      { k: 'note', side: 'khaki', x: 1300, y: 700, text: 'gaps', size: 46, rot: -5, align: 'end' },
    ],
  },
  'c-quickstep': {
    marks: [
      { k: 'arrow', side: 'khaki', pts: [{ x: 960, y: 300 }, { x: 760, y: 620 }, { x: 660, y: 900 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1140, y: 300 }, { x: 1260, y: 560 }, { x: 1330, y: 800 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 2390, y: 1410 }, { x: 2100, y: 1380 }, { x: 2230, y: 600 }, { x: 1720, y: 610 }] },
      { k: 'ring', side: 'olive', x: 640, y: 1010, rx: 160, ry: 130 },
      { k: 'note', side: 'khaki', x: 480, y: 780, text: 'beat them here', size: 46, rot: -4 },
      { k: 'note', side: 'khaki', x: 1180, y: 780, text: 'or hide', size: 46, rot: -5, align: 'end' },
      { k: 'note', side: 'olive', x: 2020, y: 1340, text: 'columns', size: 50, rot: -4, align: 'end' },
    ],
  },
  'c-kingpin': {
    marks: [
      { k: 'arrow', side: 'khaki', pts: [{ x: 420, y: 1290 }, { x: 680, y: 1000 }, { x: 930, y: 840 }] },
      { k: 'ring', side: 'khaki', x: 1190, y: 770, rx: 300, ry: 230, dash: 'dash' },
      { k: 'note', side: 'khaki', x: 1010, y: 800, text: 'THE HILL', size: 60, rot: -4 },
      { k: 'ring', side: 'olive', x: 1210, y: 400, rx: 170, ry: 110 },
      { k: 'ring', side: 'olive', x: 1580, y: 1150, rx: 170, ry: 120 },
      { k: 'arrow', side: 'olive', pts: [{ x: 2390, y: 180 }, { x: 1900, y: 300 }, { x: 1510, y: 620 }] },
      { k: 'note', side: 'olive', x: 1900, y: 420, text: 'they want it too', size: 46, rot: -5 },
      { k: 'box', side: 'khaki', x: 130, y: 1290, w: 340, h: 190 },
    ],
  },
  'c-stampede': {
    marks: [
      { k: 'arrow', side: 'khaki', pts: [{ x: 1150, y: 1560 }, { x: 1150, y: 1100 }, { x: 1150, y: 720 }] },
      { k: 'note', side: 'khaki', x: 1250, y: 1300, text: 'Lancers', size: 46, rot: -4 },
      { k: 'ring', side: 'olive', x: 1150, y: 640, rx: 260, ry: 80 },
      { k: 'note', side: 'olive', x: 880, y: 780, text: 'killzone', size: 46, rot: -5, align: 'end' },
      { k: 'arrow', side: 'khaki', pts: [{ x: 2150, y: 1100 }, { x: 1900, y: 700 }, { x: 1600, y: 240 }] },
      { k: 'ring', side: 'khaki', x: 1555, y: 220, rx: 80, ry: 60 },
      { k: 'note', side: 'khaki', x: 1700, y: 120, text: 'rebuild it', size: 44, rot: -4 },
      { k: 'ring', side: 'olive', x: 760, y: 215, rx: 150, ry: 110 },
      { k: 'note', side: 'olive', x: 560, y: 420, text: 'light tanks', size: 42, rot: -4 },
      { k: 'box', side: 'khaki', x: 2020, y: 1080, w: 340, h: 170 },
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
  { tab: 'Desert', title: 'The badlands', line: 'We need to drive the enemy out of this remote region.',
    slots: [
      { mission: 'c-reveille', where: 'Road outpost' },
      { mission: 'c-wellhead', where: 'Oil fields' },
      { mission: 'c-turnstile', where: 'Steel ring' },
      { mission: 'sandbox', where: 'Armored Fury' },
      { mission: 'c-quickstep', where: 'Road race' },
      { mission: 'c-gully', where: 'Ravine ford' },
      { mission: 'c-tripwire', where: 'Minefield' },
    ] },
  { tab: 'Swamp', title: 'The bayou', line: 'Clear this swamp of hostile forces.', opening: 'swamp',
    slots: [
      { mission: 'c-mudlark', where: 'Bayou depots' },
      { mission: 'c-boardwalk', where: 'Causeway' },
      { mission: 'c-kingfisher', where: 'Main bridge' },
      { mission: 'c-undertow', where: 'Bayou bridge' },
      { mission: 'c-highwater', where: 'The ford' },
    ] },
  { tab: 'Alpine', title: 'The high pass', line: 'The mountain road is the only way through. We take it, ridge by ridge.', opening: 'alpine',
    slots: [
      { mission: 'frost', where: 'Convoy over the pass' },
      { mission: 'c-kingpin', where: 'King of the hill' },
      { mission: 'c-breakwire', where: 'Wire belt' },
      { mission: 'c-stampede', where: 'The Narrows' },
      { mission: 'c-stopwatch', where: 'Steel in the pass' },
    ] },
  { tab: 'Capital', title: 'Urban combat', line: 'We need to take this city, street by street.', opening: 'urban',
    slots: [
      { mission: 'c-brickyard', where: 'Canal town' },
      { mission: 'c-lantern', where: 'Village' },
      { mission: 'c-alleycat', where: 'House to house' },
      { mission: 'c-lastlight', where: 'The Field', finale: true },
    ] },
]
