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
    orders: 'Lieutenant, the enemy holds the wadi crossing. Take the Radio Mast and the Well. Expect heavy resistance from the north. HQ out.',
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
    orders: 'Troops. Our engineers sowed a belt of mines down the middle of the flats last night, and the junta has no idea. The Pump House is on our side of it. The Signal Mast is out on theirs. Take both. When they come, let them come to you, across the belt.',
    marks: [
      { k: 'arrow', side: 'khaki', pts: [{ x: 300, y: 780 }, { x: 650, y: 680 }, { x: 900, y: 600 }] },
      { k: 'arrow', side: 'khaki', pts: [{ x: 1000, y: 560 }, { x: 1500, y: 200 }, { x: 1900, y: 900 }] },
      { k: 'arrow', side: 'olive', pts: [{ x: 2420, y: 620 }, { x: 2000, y: 640 }, { x: 1750, y: 660 }] },
      { k: 'ring', side: 'khaki', x: 1560, y: 840, rx: 160, ry: 560, dash: 'dash' },
      { k: 'note', side: 'khaki', x: 1250, y: 1460, text: 'OUR MINES', size: 50, rot: -4 },
      { k: 'note', side: 'khaki', x: 1520, y: 150, text: 'lane', size: 42, rot: -5 },
      { k: 'ring', side: 'olive', x: 1960, y: 1000, rx: 110, ry: 90 },
      { k: 'box', side: 'khaki', x: 30, y: 700, w: 340, h: 190 },
    ],
  },

  'c-lantern': {
    orders: 'Troops. Two phases. First, take the Crossroads, the Chapel and the Mill on the edge of the village, and hold them. When Command gives the word, go in and take the Town Hall. They will have filled the houses by then. Bring the roofs down.',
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
    orders: 'Troops. Four trucks, one bayou road, north-east to the Landing Stage. Their armor comes down from the north over two bridges. Both are wired, and both are guarded. Clear a bridge and blow it. Blow both, and their tanks have no way across.',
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
    orders: 'Troops. Cliffs and wire wall off the west of the valley, with a gun park and a fuel dump behind them. Our tanks roll wire flat. The road gap is the easy way, and two rocket pillboxes are waiting there for anyone who takes it. Do not take it.',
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
    orders: 'Troops. The depot sits inside the old steel ring, with cliffs and a lake closing the rest. One gap is left, by the north road. Their men can walk through steel. Their tanks cannot. Fresh squads come up the supply track and walk in across the open. Hold the depot for seven minutes. Stay inside the steel.',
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
    orders: 'Troops. Two phases. One dry road crosses the great marsh: the causeway. Take the Pumping Station at its east end and the Boathouse, and hold them. When Command gives the word, drop the paratroopers behind their Fish Camp and go over the causeway for it. Heron team is cut off in a hut to the north. Bring them home if you can.',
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
      { k: 'note', side: 'khaki', x: 2000, y: 220, text: 'HERON', rot: -4 },
    ],
  },

  'c-stopwatch': {
    orders: 'Troops. Three trucks down the pass to the Pass Station. Halfway, the junta has dropped steel across the road from cliff to cliff, and their tanks sit behind it. Blow a gap and the road is open, both ways. Get the rockets in place first.',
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
    orders: 'Troops. A ravine runs down from the north to the foot of the mesa, and there is one ford. Their tanks will come through it at us, one at a time. Make that lane a graveyard. Then cross it and blow both batteries.',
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
    orders: 'Troops. The junta holds the town, house by house. Men in every window, tanks and bazookas in the squares. Take the Market, the Telegraph Office and the Rail Yard, and hold them. Walls stop bullets. They do not stop fire. Flamethrowers lead.',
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
    orders: 'Troops. Two junta barges on the far bank, both behind machine-gun pillboxes. Only armor goes through those, and the main bridge is the only crossing a tank can use. Their sappers will come for it. Keep a squad on that bridge.',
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
    orders: 'Troops. The junta has bolted its objects into one rig at the far end of the field. When the ring wakes it burns a line across the ground. Watch the wedge, stay out of it. Olive will pour through the gaps in the rock walls without end. Gunships are cleared. Hold the gaps, then break the lens.',
    marks: [
      { k: 'arrow', side: 'khaki', pts: [{ x: 300, y: 800 }, { x: 900, y: 800 }, { x: 1300, y: 780 }] },
      { k: 'ring', side: 'olive', x: 2000, y: 800, rx: 200, ry: 260 },
      { k: 'note', side: 'olive', x: 1900, y: 520, text: 'the ring', size: 50, rot: -4 },
      { k: 'ring', side: 'olive', x: 1350, y: 520, rx: 70, ry: 90, dash: 'dash' },
      { k: 'ring', side: 'olive', x: 1350, y: 1080, rx: 70, ry: 90, dash: 'dash' },
      { k: 'note', side: 'khaki', x: 1300, y: 700, text: 'gaps', size: 46, rot: -5, align: 'end' },
    ],
  },
  'c-stampede': {
    orders: 'Troops. The Lancers are going up the Narrows, wave after wave, and they will not stop. Junta pillboxes hold the pass. Blind them with smoke, or rebuild the bridge and hit them from behind. Get the Lancers through and they will take the command post.',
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
export interface Campaign { tab: string; title: string; line: string; slots: CampaignSlot[] }
export const CAMPAIGNS: Campaign[] = [
  { tab: 'Desert', title: 'The dry country', line: 'The junta holds every road out of the desert. We break out, we regroup, we push north.',
    slots: [
      { mission: 'sandbox', where: 'Wadi crossing' },
      { mission: 'c-wellhead', where: 'Oil fields' },
      { mission: 'c-turnstile', where: 'Steel ring' },
      { mission: 'c-gully', where: 'Ravine ford' },
      { mission: 'c-tripwire', where: 'Minefield' },
    ] },
  { tab: 'Swamp', title: 'The bayou', line: 'They think the swamp will slow us down. It will not.',
    slots: [
      { mission: 'c-mudlark', where: 'Bayou depots' },
      { mission: 'c-boardwalk', where: 'Causeway' },
      { mission: 'c-kingfisher', where: 'Main bridge' },
      { mission: 'c-undertow', where: 'Bayou bridge' },
      { mission: 'c-spillway', where: 'River barges' },
    ] },
  { tab: 'Alpine', title: 'The high pass', line: 'The mountain road is the only way north. We take it, ridge by ridge.',
    slots: [
      { mission: 'frost', where: 'Convoy over the pass' },
      { mission: 'c-breakwire', where: 'Wire belt' },
      { mission: 'c-stampede', where: 'The Narrows' },
      { mission: 'c-stopwatch', where: 'Steel in the pass' },
    ] },
  { tab: 'Capital', title: 'The capital', line: 'This is where it ends. We take back the capital, street by street.',
    slots: [
      { mission: 'c-brickyard', where: 'Canal town' },
      { mission: 'c-lantern', where: 'Village' },
      { mission: 'c-alleycat', where: 'House to house' },
    ] },
]
