// Every mission's ground plan and olive plan as plain data: where things are, what olive has
// and when it comes. The missions in src/missions read these, and the map and mission lab
// (/maps/) edits them: its Send to game button writes changed sections back in here (scripts/lab-patch.ts).
// Map units: Sandbox and Frostbite are 1500 x 950, x to the east, y to the south.
import type { PowerId, UnitKind } from './stats'
import type { Pt } from '../sim/geom'
import type { ObstacleSpec, PointSpec } from '../missions/types'

/** One soldier in a starting olive squad (dropped on the nearest open ground). */
export interface ManSpec { k: UnitKind; x: number; y: number }
/** An olive squad on the map at the start. */
export interface GarrisonSpec { name: string; key: string; men: ManSpec[] }
export interface Medals { speed: [number, number]; carnage: [number, number, number]; thrift: [number, number, number] }

/** What every mission's map has. */
export interface MapBase {
  /** x of each line between sector columns, y of each line between rows */
  sectors: { xs: number[]; ys: number[] }
  obstacles: ObstacleSpec[]
  points: PointSpec[]
  /** rally: where fresh squads gather; rifles1/2: where the first rifle squads start */
  anchors: Record<string, Pt>
  /** dashed tape around the khaki start area */
  tape: { x: number; y: number; w: number; h: number }
  garrisons: GarrisonSpec[]
  /** speed: gold and silver times in seconds; carnage: olive melted for gold/silver/bronze; thrift: specials lost */
  medals: Medals
  /** powers the quartermaster offers, and the ones picked by Standard issue (and the bots) */
  powers: PowerId[]
  standardPowers: PowerId[]
}

/** A Sandbox wave: trucks bring the men down the north road lanes (5 a truck), tanks drive in. */
export interface SandboxWave { at: number; rifles: number; mg: number; bazooka: number; tanks: number; mortars: boolean; banner?: [string, string] }
export interface SandboxMap extends MapBase {
  waves: SandboxWave[]
  /** x of each north-edge lane the wave trucks and tanks come down */
  lanes: number[]
  patrol: { men: ManSpec[]; route: Pt[] }
  /** seconds every olive soldier shows after khaki takes the Mast */
  mastReveal: number
}

/** A Frostbite ski wave, over the east ridge, the north ridge or the west slope. */
export interface SkiWave { at: number; rifles: number; mg: number; bazooka: number; from: 'east' | 'north' | 'west' }
export interface FrostMap extends MapBase {
  ski: SkiWave[]
  /** seconds in when sapper teams come for the bridge */
  sappers: number[]
  /** the olive tank comes once the lead truck is this far along the road (0 to 1) */
  armorAt: number
  armorFrom: Pt
  /** seconds in when olive mortars start ranging on the convoy */
  mortarsFrom: number
}

export const MAPS: { sandbox: SandboxMap; frost: FrostMap } = {
  sandbox: {
    sectors: { xs: [495, 985, 1280], ys: [360, 610, 800] },
    obstacles: [
      // Radio Mast ridge (west)
      { k: 'rock', x: 250, y: 300, r: 30 },
      { k: 'rock', x: 300, y: 200, r: 22 },
      { k: 'rock', x: 475, y: 300, r: 26 },
      { k: 'rock', x: 455, y: 198, r: 20 },
      { k: 'rock', x: 205, y: 235, r: 18 },
      { k: 'rock', x: 525, y: 250, r: 16 },
      { k: 'post', post: 'mast', x: 362, y: 240, r: 9 },
      { k: 'bags', x: 306, y: 300, w: 52, h: 10 },
      { k: 'bags', x: 376, y: 300, w: 52, h: 10 },
      { k: 'bags', x: 296, y: 252, w: 10, h: 58 },
      { k: 'bags', x: 428, y: 252, w: 10, h: 58 },
      // Well village (east)
      { k: 'bld', x: 1015, y: 385, w: 70, h: 55 },
      { k: 'bld', x: 1165, y: 375, w: 80, h: 50 },
      { k: 'bld', x: 1005, y: 520, w: 62, h: 70 },
      { k: 'bld', x: 1180, y: 525, w: 75, h: 62 },
      { k: 'post', post: 'well', x: 1122, y: 470, r: 11 },
      { k: 'bags', x: 1088, y: 568, w: 64, h: 10 },
      { k: 'bags', x: 1242, y: 445, w: 10, h: 50 },
      // scrub along the dry wadi, plus brush
      { k: 'scrub', x: 170, y: 660, r: 26 },
      { k: 'scrub', x: 250, y: 628, r: 24 },
      { k: 'scrub', x: 330, y: 600, r: 28 },
      { k: 'scrub', x: 410, y: 578, r: 24 },
      { k: 'scrub', x: 482, y: 552, r: 27 },
      { k: 'scrub', x: 552, y: 518, r: 25 },
      { k: 'scrub', x: 612, y: 478, r: 28 },
      { k: 'scrub', x: 672, y: 440, r: 24 },
      { k: 'scrub', x: 732, y: 400, r: 27 },
      { k: 'scrub', x: 792, y: 362, r: 24 },
      { k: 'scrub', x: 852, y: 322, r: 26 },
      { k: 'scrub', x: 906, y: 282, r: 24 },
      { k: 'scrub', x: 962, y: 242, r: 26 },
      { k: 'scrub', x: 1015, y: 205, r: 22 },
      { k: 'scrub', x: 975, y: 470, r: 22 },
      { k: 'scrub', x: 1272, y: 520, r: 20 },
      { k: 'scrub', x: 1215, y: 645, r: 24 },
      { k: 'scrub', x: 1040, y: 642, r: 22 },
      { k: 'scrub', x: 180, y: 400, r: 24 },
      { k: 'scrub', x: 215, y: 458, r: 22 },
      { k: 'scrub', x: 150, y: 350, r: 20 },
      { k: 'scrub', x: 1335, y: 560, r: 24 },
      { k: 'scrub', x: 1385, y: 420, r: 22 },
      { k: 'scrub', x: 1302, y: 380, r: 20 },
      { k: 'scrub', x: 560, y: 820, r: 20 },
      { k: 'scrub', x: 880, y: 790, r: 22 },
      { k: 'rock', x: 600, y: 710, r: 22 },
      { k: 'rock', x: 720, y: 640, r: 18 },
      { k: 'rock', x: 905, y: 660, r: 26 },
      { k: 'rock', x: 1010, y: 770, r: 20 },
      { k: 'rock', x: 455, y: 505, r: 20 },
      { k: 'rock', x: 830, y: 520, r: 16 },
      { k: 'rock', x: 1310, y: 290, r: 26 },
      { k: 'rock', x: 1360, y: 700, r: 24 },
      { k: 'rock', x: 150, y: 560, r: 18 },
      { k: 'rock', x: 610, y: 300, r: 24 },
      { k: 'rock', x: 680, y: 190, r: 20 },
      { k: 'rock', x: 1150, y: 250, r: 18 },
      { k: 'rock', x: 1270, y: 810, r: 22 },
      { k: 'rock', x: 380, y: 720, r: 18 },
      { k: 'rock', x: 760, y: 770, r: 16 },
      { k: 'rock', x: 1000, y: 345, r: 14 },
      { k: 'rock', x: 1225, y: 700, r: 16 },
      { k: 'rock', x: 540, y: 400, r: 16 },
      { k: 'rock', x: 260, y: 780, r: 20 },
      { k: 'rock', x: 1440, y: 560, r: 18 },
      { k: 'rock', x: 100, y: 150, r: 20 },
    ],
    points: [
      { id: 'mast', name: 'Radio Mast', x: 366, y: 272, r: 75, owner: 'olive' },
      { id: 'well', name: 'Well', x: 1122, y: 478, r: 80, owner: 'olive' },
      { id: 'rally', name: 'Trucks', x: 580, y: 885, r: 70, owner: 'khaki', base: true },
    ],
    anchors: { rally: { x: 580, y: 880 }, rifles1: { x: 470, y: 890 }, rifles2: { x: 690, y: 890 } },
    tape: { x: 240, y: 840, w: 680, h: 100 },
    garrisons: [
      { name: 'Mast garrison', key: 'M', men: [{ k: 'rifle', x: 322, y: 289 }, { k: 'rifle', x: 345, y: 289 }, { k: 'mg', x: 392, y: 289 }, { k: 'rifle', x: 415, y: 289 }, { k: 'rifle', x: 316, y: 268 }, { k: 'mg', x: 366, y: 262 }] },
      { name: 'Well garrison', key: 'W', men: [{ k: 'rifle', x: 1092, y: 447 }, { k: 'rifle', x: 1158, y: 440 }, { k: 'rifle', x: 1075, y: 515 }, { k: 'rifle', x: 1172, y: 512 }, { k: 'mg', x: 1105, y: 557 }, { k: 'rifle', x: 1135, y: 557 }, { k: 'bazooka', x: 1150, y: 490 }] },
    ],
    patrol: { men: [{ k: 'rifle', x: 640, y: 470 }, { k: 'rifle', x: 625, y: 480 }, { k: 'rifle', x: 655, y: 482 }], route: [{ x: 640, y: 470 }, { x: 900, y: 430 }, { x: 860, y: 580 }] },
    waves: [
      { at: 75, rifles: 5, mg: 0, bazooka: 0, tanks: 0, mortars: false, banner: ['Olive counterattack', 'Trucks on the north road, and more behind them.'] },
      { at: 142, rifles: 6, mg: 1, bazooka: 0, tanks: 0, mortars: false },
      { at: 206, rifles: 5, mg: 0, bazooka: 0, tanks: 1, mortars: true, banner: ['Olive armor', 'A tank is coming. Call in bazookas.'] },
      { at: 267, rifles: 7, mg: 0, bazooka: 2, tanks: 0, mortars: false },
      { at: 325, rifles: 7, mg: 2, bazooka: 0, tanks: 0, mortars: true },
      { at: 380, rifles: 8, mg: 0, bazooka: 2, tanks: 1, mortars: false },
      { at: 432, rifles: 9, mg: 0, bazooka: 0, tanks: 2, mortars: true },
      { at: 481, rifles: 10, mg: 2, bazooka: 2, tanks: 1, mortars: true, banner: ['Final wave', 'Everything olive has left is coming. Hold both points.'] },
    ],
    lanes: [740, 1050, 1290],
    mastReveal: 12,
    medals: { speed: [660, 840], carnage: [1300, 1000, 700], thrift: [1, 3, 5] },
    powers: ['uav', 'smoke', 'supply', 'arty', 'napalm', 'para', 'air'],
    standardPowers: ['uav', 'arty', 'air'],
  },
  frost: {
    sectors: { xs: [270, 540, 815, 1140], ys: [260, 570, 780] },
    // the ravine, the bridge and the road are drawn from code in src/missions/frostbite.ts
    obstacles: [
      { k: 'bld', x: 1262, y: 72, w: 52, h: 38 },
      { k: 'bld', x: 1368, y: 88, w: 46, h: 42 },
      { k: 'post', post: 'flag', x: 1330, y: 128, r: 7 },
      { k: 'bags', x: 1290, y: 200, w: 58, h: 10 },
      { k: 'bags', x: 1372, y: 160, w: 10, h: 46 },
      { k: 'bags', x: 1250, y: 130, w: 10, h: 46 },
      { k: 'rock', x: 360, y: 712, r: 20 },
      { k: 'rock', x: 412, y: 706, r: 17 },
      { k: 'rock', x: 842, y: 622, r: 22 },
      { k: 'rock', x: 892, y: 616, r: 18 },
      { k: 'rock', x: 1060, y: 502, r: 20 },
      { k: 'rock', x: 1106, y: 506, r: 16 },
      { k: 'rock', x: 1170, y: 432, r: 20 },
      { k: 'rock', x: 690, y: 440, r: 17 },
      { k: 'rock', x: 560, y: 560, r: 18 },
      { k: 'rock', x: 1000, y: 300, r: 22 },
      { k: 'rock', x: 1220, y: 330, r: 18 },
      { k: 'scrub', x: 396, y: 670, r: 24 },
      { k: 'scrub', x: 876, y: 645, r: 24 },
      { k: 'scrub', x: 1090, y: 462, r: 22 },
      { k: 'scrub', x: 1202, y: 396, r: 22 },
      { k: 'scrub', x: 722, y: 410, r: 22 },
      { k: 'scrub', x: 520, y: 600, r: 22 },
      { k: 'scrub', x: 600, y: 760, r: 22 },
      { k: 'scrub', x: 1199, y: 663, r: 25 },
      { k: 'scrub', x: 549, y: 171, r: 23 },
      { k: 'scrub', x: 1041, y: 614, r: 26 },
      { k: 'scrub', x: 719, y: 107, r: 23 },
      { k: 'scrub', x: 36, y: 549, r: 28 },
      { k: 'scrub', x: 1336, y: 282, r: 27 },
      { k: 'scrub', x: 49, y: 342, r: 22 },
      { k: 'scrub', x: 153, y: 607, r: 25 },
      { k: 'scrub', x: 430, y: 366, r: 25 },
      { k: 'scrub', x: 301, y: 440, r: 23 },
      { k: 'scrub', x: 197, y: 197, r: 24 },
      { k: 'scrub', x: 1312, y: 886, r: 27 },
      { k: 'scrub', x: 906, y: 748, r: 20 },
      { k: 'scrub', x: 308, y: 590, r: 19 },
      { k: 'scrub', x: 1110, y: 670, r: 21 },
      { k: 'scrub', x: 155, y: 736, r: 22 },
      { k: 'scrub', x: 83, y: 229, r: 22 },
      { k: 'scrub', x: 1327, y: 700, r: 26 },
      { k: 'scrub', x: 873, y: 45, r: 21 },
      { k: 'scrub', x: 297, y: 744, r: 19 },
      { k: 'scrub', x: 987, y: 696, r: 20 },
      { k: 'scrub', x: 67, y: 41, r: 21 },
      { k: 'scrub', x: 454, y: 478, r: 19 },
      { k: 'scrub', x: 421, y: 532, r: 21 },
      { k: 'scrub', x: 676, y: 269, r: 19 },
      { k: 'scrub', x: 1101, y: 762, r: 20 },
      { k: 'scrub', x: 91, y: 457, r: 21 },
      { k: 'scrub', x: 818, y: 896, r: 22 },
      { k: 'scrub', x: 1427, y: 52, r: 19 },
      { k: 'scrub', x: 1452, y: 380, r: 27 },
      { k: 'scrub', x: 1465, y: 894, r: 18 },
      { k: 'scrub', x: 1432, y: 286, r: 20 },
      { k: 'scrub', x: 1039, y: 726, r: 22 },
      { k: 'scrub', x: 1202, y: 560, r: 23 },
      { k: 'scrub', x: 957, y: 374, r: 21 },
      { k: 'scrub', x: 389, y: 97, r: 25 },
      { k: 'scrub', x: 972, y: 558, r: 27 },
      { k: 'scrub', x: 1273, y: 583, r: 20 },
      { k: 'scrub', x: 420, y: 596, r: 25 },
      { k: 'scrub', x: 948, y: 827, r: 21 },
      { k: 'scrub', x: 1343, y: 535, r: 22 },
      { k: 'scrub', x: 1174, y: 492, r: 19 },
      { k: 'scrub', x: 746, y: 204, r: 20 },
      { k: 'scrub', x: 1304, y: 817, r: 21 },
      { k: 'scrub', x: 823, y: 90, r: 25 },
      { k: 'scrub', x: 536, y: 803, r: 23 },
      { k: 'rock', x: 422, y: 151, r: 17 },
      { k: 'rock', x: 1144, y: 115, r: 21 },
      { k: 'rock', x: 1351, y: 764, r: 23 },
      { k: 'rock', x: 558, y: 499, r: 19 },
      { k: 'rock', x: 481, y: 436, r: 15 },
      { k: 'rock', x: 377, y: 199, r: 21 },
      { k: 'rock', x: 473, y: 264, r: 25 },
      { k: 'rock', x: 1123, y: 886, r: 17 },
      { k: 'rock', x: 1460, y: 756, r: 22 },
      { k: 'rock', x: 1467, y: 669, r: 25 },
      { k: 'rock', x: 1209, y: 746, r: 15 },
      { k: 'rock', x: 263, y: 181, r: 16 },
      { k: 'rock', x: 1112, y: 257, r: 16 },
      { k: 'rock', x: 356, y: 371, r: 24 },
      { k: 'rock', x: 305, y: 62, r: 25 },
      { k: 'rock', x: 1289, y: 344, r: 25 },
      { k: 'rock', x: 992, y: 758, r: 16 },
      { k: 'rock', x: 1357, y: 604, r: 22 },
      { k: 'rock', x: 118, y: 84, r: 20 },
      { k: 'rock', x: 280, y: 640, r: 17 },
      { k: 'rock', x: 1401, y: 572, r: 18 },
      { k: 'rock', x: 1043, y: 836, r: 18 },
      { k: 'rock', x: 235, y: 113, r: 16 },
      { k: 'rock', x: 231, y: 502, r: 17 },
      { k: 'rock', x: 827, y: 151, r: 17 },
      { k: 'rock', x: 603, y: 138, r: 20 },
      { k: 'rock', x: 575, y: 295, r: 22 },
      { k: 'rock', x: 162, y: 366, r: 21 },
      { k: 'rock', x: 1239, y: 459, r: 17 },
      { k: 'rock', x: 780, y: 793, r: 20 },

    ],
    points: [{ id: 'outpost', name: 'Outpost', x: 1330, y: 140, r: 82, owner: 'olive' }],
    anchors: { rally: { x: 330, y: 880 }, rifles1: { x: 230, y: 900 }, rifles2: { x: 450, y: 880 } },
    tape: { x: 30, y: 830, w: 700, h: 105 },
    garrisons: [
      { name: 'Outpost garrison', key: 'O', men: [{ k: 'rifle', x: 1300, y: 120 }, { k: 'rifle', x: 1350, y: 112 }, { k: 'mg', x: 1312, y: 176 }, { k: 'rifle', x: 1360, y: 170 }, { k: 'rifle', x: 1330, y: 150 }, { k: 'mg', x: 1285, y: 150 }] },
      { name: 'Ridge ambush 1', key: 'X', men: [{ k: 'rifle', x: 372, y: 690 }, { k: 'rifle', x: 398, y: 692 }, { k: 'rifle', x: 420, y: 684 }, { k: 'rifle', x: 388, y: 660 }] },
      { name: 'Bridge ambush', key: 'X', men: [{ k: 'rifle', x: 850, y: 600 }, { k: 'mg', x: 880, y: 598 }, { k: 'rifle', x: 905, y: 600 }, { k: 'rifle', x: 870, y: 628 }, { k: 'rifle', x: 895, y: 630 }] },
      { name: 'Ridge ambush 2', key: 'X', men: [{ k: 'rifle', x: 1062, y: 482 }, { k: 'rifle', x: 1090, y: 486 }, { k: 'mg', x: 1110, y: 484 }, { k: 'rifle', x: 1085, y: 450 }] },
      { name: 'Ridge ambush 3', key: 'X', men: [{ k: 'rifle', x: 1170, y: 412 }, { k: 'rifle', x: 1196, y: 418 }, { k: 'rifle', x: 1210, y: 380 }, { k: 'rifle', x: 1180, y: 384 }] },
      { name: 'Track ambush', key: 'X', men: [{ k: 'rifle', x: 690, y: 420 }, { k: 'mg', x: 714, y: 424 }, { k: 'rifle', x: 728, y: 394 }] },
    ],
    ski: [
      { at: 55, rifles: 4, mg: 0, bazooka: 0, from: 'north' },
      { at: 115, rifles: 4, mg: 1, bazooka: 0, from: 'west' },
      { at: 173, rifles: 5, mg: 1, bazooka: 2, from: 'east' },
      { at: 229, rifles: 6, mg: 1, bazooka: 0, from: 'north' },
      { at: 283, rifles: 7, mg: 1, bazooka: 0, from: 'west' },
      { at: 335, rifles: 8, mg: 1, bazooka: 2, from: 'east' },
      { at: 385, rifles: 8, mg: 1, bazooka: 0, from: 'north' },
      { at: 433, rifles: 8, mg: 1, bazooka: 0, from: 'west' },
      { at: 479, rifles: 8, mg: 1, bazooka: 2, from: 'east' },
      { at: 523, rifles: 8, mg: 1, bazooka: 0, from: 'north' },
      { at: 565, rifles: 8, mg: 1, bazooka: 0, from: 'west' },
      { at: 607, rifles: 8, mg: 1, bazooka: 2, from: 'east' },
    ],
    sappers: [120, 340],
    armorAt: 0.62,
    armorFrom: { x: 1460, y: 30 },
    mortarsFrom: 150,
    medals: { speed: [540, 720], carnage: [1200, 900, 600], thrift: [1, 3, 5] },
    powers: ['uav', 'smoke', 'supply', 'arty', 'para'],
    standardPowers: ['smoke', 'arty', 'supply'],
  },
}
