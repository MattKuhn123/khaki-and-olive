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
  /** The commander's orders: short, punchy, in character. Plain text. */
  orders: string
  marks: Mark[]
}

export const BRIEFINGS: Record<string, Briefing> = {
  sandbox: {
    orders: 'Lieutenant, the enemy holds the wadi crossing. Take control of the control points in sectors A1 and C2. Expect heavy resistance from the north. HQ out.',
    marks: [
      {
        k: 'arrow',
        side: 'olive',
        pts: [{ x: 1160, y: -20 }, { x: 1160, y: 200 }, { x: 1135, y: 395 }],
      },
      {
        k: 'arrow',
        side: 'olive',
        pts: [{ x: 1330, y: -20 }, { x: 1300, y: 250 }, { x: 1185, y: 420 }],
      },
      { k: 'arrow', side: 'khaki', pts: [{ x: 560, y: 840 }, { x: 420, y: 560 }, { x: 385, y: 330 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 650, y: 845 }, { x: 900, y: 640 }, { x: 1060, y: 530 }] },
      { k: 'ring', side: 'olive', x: 1122, y: 478, rx: 150, ry: 125, dash: 'dash' },
      { k: 'ring', side: 'olive', x: 760, y: 500, rx: 160, ry: 75, dash: 'dot' },
      { k: 'box', side: 'khaki', x: 470, y: 830, w: 220, h: 110 },
      {
        k: 'note',
        side: 'olive',
        x: 1114,
        y: 94,
        text: 'Reinforcements',
        size: 50,
        rot: -6,
        align: 'end',
      },
      { k: 'note', side: 'olive', x: 1012, y: 666, text: 'Artillery?', rot: -4, size: 46 },
      { k: 'note', side: 'olive', x: 687, y: 518, text: 'patrol', size: 46 },
    ],
  },
  frost: {
    orders: 'Troops. Four trucks, one mountain road, and the junta on the ridges above it. Clear the ridges ahead of the convoy. Keep that bridge standing. Get two trucks to the outpost and the pass is ours.',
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
  'c-mudlark': {
    orders: 'Troops. The junta runs this bayou on a fuel dump, a radio truck and an ammo barge. Get across the water. Burn all three. And do not lose the landing.',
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
  'c-spillway': {
    orders: 'Troops. The junta blew the road bridge and walled in its barges behind a gate. Engineers go with you. Fix the bridge, open the gate, burn the barges. And watch the ford: it is mined.',
    marks: [
      { k: 'arrow', side: 'khaki', pts: [{ x: 760, y: 820 }, { x: 765, y: 600 }, { x: 760, y: 330 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 700, y: 820 }, { x: 420, y: 620 }, { x: 300, y: 470 }] },
      { k: 'ring', side: 'olive', x: 760, y: 150, rx: 190, ry: 130 },
      { k: 'ring', side: 'olive', x: 300, y: 378, rx: 80, ry: 70, dash: 'dash' },
      { k: 'ring', side: 'olive', x: 588, y: 352, rx: 60, ry: 45 },
      { k: 'box', side: 'khaki', x: 610, y: 800, w: 300, h: 140 },
      { k: 'note', side: 'olive', x: 980, y: 90, text: 'BARGES' },
      { k: 'note', side: 'olive', x: 150, y: 330, text: 'MINES', rot: -4 },
      { k: 'note', side: 'khaki', x: 900, y: 520, text: 'fix it!', size: 46, rot: -6 },
      { k: 'note', side: 'khaki', x: 1280, y: 540, text: 'blow it?', size: 44, rot: 4 },
    ],
  },
  'c-brickyard': {
    orders: 'Troops. The junta has dug into a canal town on the road to the capital. Take the Square. Take the Brickworks. Then hold, because they will come at us from every side.',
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
    ],
  },
  'c-wellhead': {
    orders: 'Troops. The junta fuels its armor from these oil fields, and five tanks stand guard. We have no bazookas to send you. Two Hatchet teams do. Hatchet One is pinned down by the road, right in front of you. Hatchet Two is penned behind wire at a camp far out west, and the junta guards them well. Then burn the pumps, the fuel farm and the loading rack.',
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
    orders: 'Troops. Our engineers mined the flats north of the pumps last night. They left lanes, and the junta knows where. Take the Pump House. Take the Signal Mast. Then make them walk through our mines.',
    marks: [
      { k: 'arrow', side: 'khaki', pts: [{ x: 1150, y: 1380 }, { x: 1000, y: 1100 }, { x: 880, y: 880 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1260, y: 1380 }, { x: 1500, y: 1050 }, { x: 1680, y: 820 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 1200, y: -20 }, { x: 1200, y: 300 }, { x: 1200, y: 560 }] },
      { k: 'ring', side: 'khaki', x: 1200, y: 515, rx: 820, ry: 110, dash: 'dash' },
      { k: 'note', side: 'khaki', x: 2000, y: 640, text: 'OUR MINES', size: 50, rot: -4, align: 'end' },
      { k: 'note', side: 'olive', x: 1260, y: 260, text: 'the lane', size: 46, rot: -5 },
      { k: 'box', side: 'khaki', x: 1030, y: 1350, w: 340, h: 190 },
    ],
  },
  'c-lantern': {
    orders: 'Troops. A market village on the north road, and the junta wants it. Take the Crossroads, the Chapel and the Mill. They will fill the houses before every push. Let them. Then bring the roof down.',
    marks: [
      { k: 'arrow', side: 'khaki', pts: [{ x: 1200, y: 1380 }, { x: 1200, y: 1080 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1100, y: 1400 }, { x: 700, y: 1250 }, { x: 470, y: 1120 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1300, y: 1400 }, { x: 1700, y: 1250 }, { x: 1940, y: 1120 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 1200, y: -20 }, { x: 1200, y: 400 }] },
      { k: 'ring', side: 'olive', x: 1200, y: 560, rx: 520, ry: 150, dash: 'dash' },
      { k: 'note', side: 'olive', x: 1200, y: 340, text: 'houses fill up', size: 50, rot: -4 },
      { k: 'note', side: 'khaki', x: 1780, y: 760, text: 'shell them!', size: 46, rot: -6 },
    ],
  },
  'c-undertow': {
    orders: 'Troops. Four trucks, one bayou road, east to the Landing Stage. Their armor has one way down to us: the bridge. Our engineers have it wired. Wait for the tanks to get on it. Then let the river have them.',
    marks: [
      { k: 'arrow', side: 'khaki', pts: [{ x: 420, y: 1380 }, { x: 1050, y: 1180 }, { x: 1750, y: 1130 }, { x: 2020, y: 1040 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 1300, y: -20 }, { x: 1320, y: 400 }, { x: 1300, y: 700 }] },
      { k: 'ring', side: 'khaki', x: 1300, y: 740, rx: 90, ry: 70 },
      { k: 'note', side: 'khaki', x: 1420, y: 700, text: 'blow it!', size: 50, rot: -5 },
      { k: 'note', side: 'olive', x: 1260, y: 260, text: 'armor', rot: -4, align: 'end' },
      { k: 'ring', side: 'olive', x: 2040, y: 1000, rx: 130, ry: 110 },
    ],
  },
  'c-breakwire': {
    orders: 'Troops. Wire across the whole valley, and a gun park and a fuel dump behind it. Our tanks roll wire flat. The road gap is the easy way, and two rocket pillboxes are waiting there for anyone who takes it. Do not take it.',
    marks: [
      { k: 'ring', side: 'olive', x: 1200, y: 780, rx: 160, ry: 80 },
      { k: 'note', side: 'olive', x: 1200, y: 690, text: 'ROCKETS', size: 50, rot: -4 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1100, y: 1380 }, { x: 700, y: 1150 }, { x: 400, y: 900 }, { x: 500, y: 450 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1300, y: 1380 }, { x: 1700, y: 1150 }, { x: 2050, y: 900 }, { x: 1900, y: 420 }] },
      { k: 'note', side: 'khaki', x: 160, y: 1000, text: 'roll it flat', size: 44, rot: -6 },
      { k: 'ring', side: 'olive', x: 560, y: 320, rx: 150, ry: 110 },
      { k: 'ring', side: 'olive', x: 1870, y: 290, rx: 150, ry: 110 },
    ],
  },
  'c-turnstile': {
    orders: 'Troops. The old steel line still runs across the flats, with one gap by the road. Their men can walk through it anywhere. Their tanks cannot. Hold the depot for seven minutes, and make that gap a turnstile with no way out.',
    marks: [
      { k: 'ring', side: 'khaki', x: 890, y: 760, rx: 120, ry: 90 },
      { k: 'note', side: 'khaki', x: 760, y: 640, text: 'the gap', size: 50, rot: -5, align: 'end' },
      { k: 'arrow', side: 'olive', pts: [{ x: 2400, y: 300 }, { x: 1600, y: 450 }, { x: 1000, y: 600 }, { x: 900, y: 720 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 1200, y: -20 }, { x: 1000, y: 400 }, { x: 900, y: 700 }] },
      { k: 'note', side: 'olive', x: 1700, y: 640, text: 'tanks', size: 46, rot: -4 },
      { k: 'box', side: 'khaki', x: 1030, y: 1280, w: 340, h: 190 },
    ],
  },
  'c-boardwalk': {
    orders: 'Troops. One dry road crosses the bayou: the causeway. The Pumping Station sits at its south end. Take it, take the Boathouse, and hold. Their tanks have nowhere else to drive. Heron team is cut off in a hut to the east. Bring them home if you can.',
    marks: [
      { k: 'arrow', side: 'khaki', pts: [{ x: 1300, y: 1380 }, { x: 1300, y: 1150 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1200, y: 1400 }, { x: 900, y: 1250 }, { x: 640, y: 1150 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 1300, y: -20 }, { x: 1300, y: 500 }, { x: 1300, y: 950 }] },
      { k: 'note', side: 'olive', x: 1360, y: 640, text: 'causeway', size: 48, rot: -4 },
      { k: 'note', side: 'khaki', x: 600, y: 760, text: 'MARSH', size: 54, rot: -3 },
      { k: 'ring', side: 'khaki', x: 2085, y: 1120, rx: 90, ry: 70 },
      { k: 'note', side: 'khaki', x: 2330, y: 1260, text: 'HERON', rot: -4, align: 'end' },
    ],
  },
  'c-stopwatch': {
    orders: 'Troops. Three trucks over the pass to the Pass Station. Halfway up, the junta has dropped steel across the road, and their tanks sit behind it. Blow a gap and the road is open, both ways. Get the rockets in place first.',
    marks: [
      { k: 'arrow', side: 'khaki', pts: [{ x: 300, y: 1400 }, { x: 850, y: 1080 }, { x: 1300, y: 840 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1400, y: 780 }, { x: 1650, y: 640 }, { x: 1880, y: 510 }] },
      { k: 'ring', side: 'olive', x: 1540, y: 800, rx: 110, ry: 90 },
      { k: 'note', side: 'olive', x: 1680, y: 900, text: 'tanks waiting', size: 46, rot: -4 },
      { k: 'note', side: 'khaki', x: 1200, y: 640, text: 'STEEL', size: 52, rot: -6, align: 'end' },
      { k: 'ring', side: 'olive', x: 1910, y: 490, rx: 140, ry: 110 },
    ],
  },
  'c-gully': {
    orders: 'Troops. A ravine cuts the flats in two, and there is one ford. Their tanks will come through it at us, one at a time. Make that lane a graveyard. Then cross it and blow both batteries.',
    marks: [
      { k: 'ring', side: 'khaki', x: 1500, y: 790, rx: 110, ry: 80 },
      { k: 'note', side: 'khaki', x: 1650, y: 960, text: 'one ford', size: 50, rot: -5 },
      { k: 'arrow', side: 'olive', pts: [{ x: 1700, y: -20 }, { x: 1600, y: 450 }, { x: 1500, y: 740 }, { x: 1200, y: 1150 }] },
      { k: 'ring', side: 'olive', x: 690, y: 320, rx: 150, ry: 110 },
      { k: 'ring', side: 'olive', x: 1970, y: 340, rx: 150, ry: 110 },
      { k: 'note', side: 'olive', x: 1970, y: 190, text: 'guns', size: 46, rot: -4 },
      { k: 'box', side: 'khaki', x: 730, y: 1360, w: 340, h: 190 },
    ],
  },
  'c-alleycat': {
    orders: 'Troops. Hold the telegraph office for seven minutes. Tanks are coming down the high street. No rockets, no armor. You have riflemen, grenades, and a street full of houses. Tanks cannot go in a house. You can.',
    marks: [
      { k: 'arrow', side: 'olive', pts: [{ x: 1200, y: -20 }, { x: 1200, y: 600 }, { x: 1200, y: 1150 }] },
      { k: 'ring', side: 'khaki', x: 1200, y: 700, rx: 140, ry: 460, dash: 'dash' },
      { k: 'note', side: 'khaki', x: 1060, y: 720, text: 'windows', size: 48, rot: -6, align: 'end' },
      { k: 'note', side: 'olive', x: 1260, y: 160, text: 'tanks', size: 48, rot: -4 },
      { k: 'box', side: 'khaki', x: 1030, y: 1320, w: 340, h: 190 },
    ],
  },
  'c-kingfisher': {
    orders: 'Troops. Two junta barges up the far bank, both behind machine-gun pillboxes. Only armor goes through those, and the main bridge is the only crossing a tank can use. Their sappers will come for it. Keep a squad on that bridge.',
    marks: [
      { k: 'arrow', side: 'khaki', pts: [{ x: 1200, y: 1380 }, { x: 1200, y: 900 }, { x: 1190, y: 600 }] },
      { k: 'ring', side: 'khaki', x: 1200, y: 800, rx: 90, ry: 70 },
      { k: 'note', side: 'khaki', x: 1330, y: 960, text: 'hold the bridge', size: 46, rot: -5 },
      { k: 'arrow', side: 'olive', pts: [{ x: 2400, y: 1100 }, { x: 1800, y: 1000 }, { x: 1300, y: 860 }] },
      { k: 'note', side: 'olive', x: 2300, y: 1180, text: 'sappers', size: 46, rot: -4, align: 'end' },
      { k: 'ring', side: 'olive', x: 540, y: 330, rx: 160, ry: 120 },
      { k: 'ring', side: 'olive', x: 1860, y: 300, rx: 160, ry: 120 },
      { k: 'note', side: 'khaki', x: 300, y: 780, text: 'fords: men only', size: 44, rot: -4 },
    ],
  },
}

/** The campaign, in play order: chapters (any number), each a list of operations (any number, any biome).
 *  A slot is a mission id with the place it's fought, or a name still in planning. Set in the campaign
 *  lab (/campaign/), which sends this whole list. A mission sits in at most one slot. */
export type CampaignSlot = { mission: string; where: string } | { plan: string }
export interface Campaign { tab: string; title: string; line: string; slots: CampaignSlot[] }
export const CAMPAIGNS: Campaign[] = [
  { tab: 'Desert', title: 'The dry country', line: 'The junta holds every road out of the desert. We break out, we regroup, we push north.',
    slots: [{ mission: 'sandbox', where: 'Wadi crossing' }, { mission: 'c-wellhead', where: 'Oil fields' }, { plan: 'Desert airfield' }] },
  { tab: 'Swamp', title: 'The bayou', line: 'They think the swamp will slow us down. It will not.',
    slots: [{ mission: 'c-mudlark', where: 'Bayou depots' }, { plan: 'Stilt village' }, { mission: 'c-spillway', where: 'River barges' }] },
  { tab: 'Alpine', title: 'The high pass', line: 'The mountain road is the only way north. We take it, ridge by ridge.',
    slots: [{ mission: 'frost', where: 'Convoy over the pass' }, { plan: 'Cable car line' }, { plan: 'Pine ridge' }] },
  { tab: 'Capital', title: 'The capital', line: 'This is where it ends. We take back the capital, street by street.',
    slots: [{ mission: 'c-brickyard', where: 'Canal town' }, { plan: 'Government quarter' }, { plan: 'The plaza' }] },
]
