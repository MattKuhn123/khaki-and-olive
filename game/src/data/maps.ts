// Every mission's ground plan and olive plan as plain data: where things are, what olive has
// and when it comes. The missions in src/missions read these, and the map and mission lab
// (/maps/) edits them: its Send to game button writes changed sections back in here (scripts/lab-patch.ts).
// Map units: Sandbox and Frostbite are 1500 x 950, x to the east, y to the south.
import type { PowerId, UnitKind } from './stats'
import type { Pt } from '../sim/geom'
import type { ObstacleSpec, PointSpec } from '../missions/types'
import type { Tier } from '../sim/difficulty'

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
  /** which specials the command post offers (keys of STATS.specials); leave out for every one.
   *  Engineers only ever come on a map with engineer jobs. */
  specials?: string[]
  /** how hard it's meant to be (see src/sim/difficulty.ts); the bots measure what it really is */
  tier?: Tier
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

/** Maps made in the map lab. Ground: what the map is painted with. */
export type Biome = 'desert' | 'alpine' | 'swamp' | 'urban'
/** A painted line through its points: a road (a street in town; convoys drive them) or a deep river.
 *  w: width in px. */
export interface PaintLine { k: 'road' | 'river'; w: number; pts: Pt[] }
/** A painted outline: marsh (bogs everyone down, tanks nearly stop), water (deep: blocks like a
 *  river) or paved (town ground, looks only). */
export interface PaintArea { k: 'marsh' | 'water' | 'paved'; pts: Pt[] }
/** A way over a river or water: a ford (wade across, slow like marsh) or a bridge. r: its half width.
 *  A bridge can be marked for engineers: blow (they can blow it up) or broken (it starts down, and they rebuild it). */
export interface Crossing { k: 'ford' | 'bridge'; x: number; y: number; r: number; blow?: boolean; broken?: boolean }
/** Something khaki has to blow up (the destroy goal). */
export interface TargetSpec { name: string; x: number; y: number }
/** How the map is won.
 *  hold: take every objective, then hold them all until the last wave is beaten.
 *  escort: get `need` of `trucks` trucks down road number `road` (a road line, counted from 0) to its end.
 *  destroy: blow up every target (blasts, or men standing at one with no olive near).
 *  survive: keep the khaki base for `survive` seconds. */
export interface Goal { type: 'hold' | 'escort' | 'destroy' | 'survive'; survive: number; road: number; trucks: number; need: number; targets: TargetSpec[] }
/** An olive wave: one squad walks in at entry number `from`, tanks with it. */
export interface CustomWave { at: number; rifles: number; mg: number; bazooka: number; tanks: number; from: number }
export interface CustomMap extends MapBase {
  /** 'c-' and a short name; it is how the lab and "Play this" find the map */
  id: string
  name: string
  sub: string
  biome: Biome
  size: { w: number; h: number }
  lines: PaintLine[]
  areas: PaintArea[]
  crossings: Crossing[]
  goal: Goal
  waves: CustomWave[]
  /** map-edge spots where olive waves walk in */
  entries: Pt[]
  briefing: { pitch: string; intro: string; tip: string }
}

/** What a boot camp drill teaches (src/missions/bootcamp.ts says when each one is done). */
export type BootKind = 'attack' | 'rifles' | 'tank' | 'engineer' | 'nest' | 'flare' | 'air' | 'defend' | 'fallback'
/** One boot camp drill. Text can use {sector} (where the drill's olive, or the gate, is),
 *  {squad} (the squad it's about), {secs} (seconds left), and {Tap} / {Hold} (the right words for
 *  a phone or a mouse). */
export interface BootDrill {
  k: BootKind
  /** the drill's olive squad, placed when the drill starts (attack, tank, nest, flare and air drills) */
  name: string
  men: ManSpec[]
  /** they start dug in, as if they'd sat there a while */
  dug: boolean
  /** command points topped up to this when the drill starts (0: left alone) */
  cp: number
  /** Command's order on the radio when the drill starts */
  say: string
  /** Command's line once it's done ('' for none) */
  after: string
  /** the hint on the radio strip at each moment of the drill (the lab names each moment) */
  tips: Record<string, string>
}
/** Boot camp, the tutorial: its own copy of the Sandbox ground, and its drills in order. */
export interface BootMap extends MapBase {
  sub: string
  /** Command's first line, and the seconds until the first drill */
  hello: string
  first: number
  /** seconds between one drill ending and the next starting */
  gap: number
  drills: BootDrill[]
  /** the last radio line, the banner with it, and the end screen's title and text */
  bye: string
  banner: [string, string]
  end: [string, string]
  /** plain text: the one-liner on the mission list, the short and full briefing, the tip, the rules */
  briefing: { pitch: string; short: string; intro: string; tip: string; rules: string[] }
}

export const MAPS: { sandbox: SandboxMap; frost: FrostMap; bootcamp: BootMap; custom: CustomMap[] } = {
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
      { k: 'scrub', x: 268, y: 630, r: 24 },
      { k: 'scrub', x: 340, y: 594, r: 28 },
      { k: 'scrub', x: 415, y: 560, r: 24 },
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
      { k: 'pill', x: 878, y: 75, w: 42, h: 32, crew: 'mg' },
      { k: 'pill', x: 1165, y: 76, w: 42, h: 32, crew: 'mg' },
    ],
    points: [
      { id: 'mast', name: 'Radio Mast', x: 366, y: 272, r: 75, owner: 'olive' },
      { id: 'well', name: 'Well', x: 1122, y: 478, r: 80, owner: 'olive' },
      { id: 'rally', name: 'Trucks', x: 580, y: 885, r: 70, owner: 'khaki', base: true },
    ],
    anchors: { rally: { x: 580, y: 880 }, rifles1: { x: 470, y: 890 }, rifles2: { x: 690, y: 890 } },
    tape: { x: 240, y: 840, w: 680, h: 100 },
    garrisons: [
      { name: 'Mast garrison', key: 'M', men: [{ k: 'rifle', x: 322, y: 289 }, { k: 'rifle', x: 345, y: 289 }, { k: 'mg', x: 392, y: 289 }, { k: 'rifle', x: 415, y: 289 }, { k: 'rifle', x: 316, y: 268 }, { k: 'mg', x: 366, y: 262 }, { k: 'rifle', x: 347, y: 308 }] },
      { name: 'Well garrison', key: 'W', men: [{ k: 'rifle', x: 1092, y: 447 }, { k: 'rifle', x: 1158, y: 440 }, { k: 'rifle', x: 1075, y: 515 }, { k: 'rifle', x: 1172, y: 512 }, { k: 'mg', x: 1105, y: 557 }, { k: 'rifle', x: 1135, y: 557 }, { k: 'bazooka', x: 1150, y: 490 }] },
    ],
    patrol: { men: [
      { k: 'rifle', x: 640, y: 470 },
      { k: 'rifle', x: 625, y: 480 },
      { k: 'rifle', x: 655, y: 482 },
      { k: 'mg', x: 661, y: 494 },
      { k: 'rifle', x: 608, y: 478 },
      { k: 'rifle', x: 673, y: 467 },
    ], route: [{ x: 640, y: 470 }, { x: 900, y: 430 }, { x: 860, y: 580 }] },
    waves: [
      {
        at: 75,
        rifles: 6,
        mg: 2,
        bazooka: 0,
        tanks: 0,
        mortars: false,
        banner: ['Olive counterattack', 'Trucks on the north road, and more behind them.'],
      },
      { at: 142, rifles: 6, mg: 2, bazooka: 0, tanks: 0, mortars: true },
      {
        at: 206,
        rifles: 6,
        mg: 0,
        bazooka: 0,
        tanks: 1,
        mortars: false,
        banner: ['Olive armor', 'A tank is coming. Call in bazookas.'],
      },
    ],
    lanes: [740, 1050, 1290],
    mastReveal: 12,
    medals: { speed: [660, 840], carnage: [1300, 1000, 700], thrift: [1, 3, 5] },
    powers: ['uav', 'smoke', 'supply', 'arty', 'napalm', 'para', 'air', 'heli'],
    standardPowers: ['uav', 'arty', 'air'],
    tier: 'easy',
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
  // Maps made in the map lab (/maps/): Mission 3 on.
  // Boot camp: a copy of the Sandbox ground (the gate on the east track is the engineers' drill),
  // then the drills in the order they run.
  bootcamp: {
    sub: 'Learn the ropes',
    sectors: { xs: [495, 985, 1280], ys: [360, 610, 800] },
    obstacles: [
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
      { k: 'bld', x: 1015, y: 385, w: 70, h: 55 },
      { k: 'bld', x: 1165, y: 375, w: 80, h: 50 },
      { k: 'bld', x: 1005, y: 520, w: 62, h: 70 },
      { k: 'bld', x: 1180, y: 525, w: 75, h: 62 },
      { k: 'post', post: 'well', x: 1122, y: 470, r: 11 },
      { k: 'bags', x: 1088, y: 568, w: 64, h: 10 },
      { k: 'bags', x: 1242, y: 445, w: 10, h: 50 },
      { k: 'scrub', x: 170, y: 660, r: 26 },
      { k: 'scrub', x: 268, y: 630, r: 24 },
      { k: 'scrub', x: 340, y: 594, r: 28 },
      { k: 'scrub', x: 415, y: 560, r: 24 },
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
      { k: 'gate', x: 872, y: 680, w: 16, h: 52 },
    ],
    points: [{ id: 'rally', name: 'Trucks', x: 580, y: 885, r: 70, owner: 'khaki', base: true }],
    anchors: { rally: { x: 580, y: 880 }, rifles1: { x: 470, y: 890 }, rifles2: { x: 690, y: 890 } },
    tape: { x: 240, y: 840, w: 680, h: 100 },
    garrisons: [],
    medals: { speed: [300, 600], carnage: [999, 999, 999], thrift: [0, 0, 0] },
    powers: ['arty', 'napalm', 'air'],
    standardPowers: ['arty', 'napalm', 'air'],
    hello: 'Listen up, troops. This is boot camp. Do what I say, when I say it.',
    first: 1.5,
    gap: 2.5,
    drills: [
      {
        k: 'attack',
        name: 'Olive scouts',
        men: [
          { k: 'rifle', x: 730, y: 660 },
          { k: 'rifle', x: 760, y: 672 },
          { k: 'rifle', x: 790, y: 660 },
        ],
        dug: false,
        cp: 0,
        say: 'Welcome to boot camp, troops. Olive scouts in {sector}. Pick Rifles 1 and attack that sector!',
        after: 'Sector clear. They hold it now. Attack hunts, then holds.',
        tips: {
          pick: '{Tap} Rifles 1 to pick it.',
          order: '{Hold} sector {sector}, then Attack.',
          going: 'Rifles 1 is on its way. Clear {sector}.',
        },
      },
      {
        k: 'rifles',
        name: '',
        men: [],
        dug: false,
        cp: 0,
        say: 'Riflemen never run out. The dead stay dead, but you can always call a fresh squad. Call one now!',
        after: '',
        tips: { call: '{Tap} the rifle button for a fresh squad.' },
      },
      {
        k: 'tank',
        name: 'Olive tank',
        men: [{ k: 'tank', x: 1110, y: 690 }],
        dug: false,
        cp: 0,
        say: 'Olive tank in {sector}! Bullets bounce off it. Call in bazookas and send them at it!',
        after: 'Tank brewed up! Machine guns beat bazookas, bazookas beat tanks, tanks beat machine guns.',
        tips: {
          call: '{Tap} Bazookas to call them in.',
          pick: '{Tap} the bazooka card to pick it.',
          order: '{Hold} the tank, then Attack.',
          going: 'Bazookas going in. Kill that tank!',
        },
      },
      {
        k: 'engineer',
        name: '',
        men: [],
        dug: false,
        cp: 0,
        say: 'Roadblock on the track in {sector}. That\'s a job for engineers. Call them in and send them at the gate!',
        after: 'Gate open! Engineers also blow bridges, rig buildings, fix bridges and clear minefields.',
        tips: {
          call: '{Tap} Engineers to call them in.',
          pick: '{Tap} the engineer card to pick it.',
          order: '{Hold} the gate to send them to work.',
          working: 'Engineers at work. Cover them!',
        },
      },
      {
        k: 'nest',
        name: 'Olive nest',
        men: [
          { k: 'rifle', x: 300, y: 670 },
          { k: 'mg', x: 325, y: 660 },
          { k: 'rifle', x: 350, y: 672 },
        ],
        dug: true,
        cp: 4,
        say: 'MG nest in {sector}, dug in deep. Foxholes stop bullets, not fire. Napalm it!',
        after: 'Burned out! Remember: fire, artillery and bombs ignore foxholes.',
        tips: {
          arm: '{Tap} Napalm, then aim at the nest.',
          aim: 'Press by the nest, drag the way the plane flies.',
        },
      },
      {
        k: 'flare',
        name: 'Olive patrol',
        men: [
          { k: 'rifle', x: 720, y: 470 },
          { k: 'rifle', x: 745, y: 480 },
          { k: 'rifle', x: 770, y: 470 },
          { k: 'rifle', x: 745, y: 455 },
        ],
        dug: false,
        cp: 3,
        say: 'Flare up! Olive patrol in {sector}, we need artillery!',
        after: 'On target! Squads in trouble pop flares. Two taps answers them.',
        tips: {
          arm: '{Tap} the flashing button twice.',
          aim: '{Tap} Artillery again to hit the flare.',
        },
      },
      {
        k: 'air',
        name: 'Olive column',
        men: [
          { k: 'rifle', x: 1040, y: 470 },
          { k: 'rifle', x: 1068, y: 470 },
          { k: 'rifle', x: 1096, y: 470 },
          { k: 'rifle', x: 1124, y: 470 },
          { k: 'rifle', x: 1152, y: 470 },
          { k: 'rifle', x: 1180, y: 470 },
        ],
        dug: false,
        cp: 5,
        say: 'Olive column lined up in {sector}. Bomber\'s yours: drag along their line so every bomb counts!',
        after: 'Good run! Big booms cost command points. Kills, captures and waves earn them.',
        tips: {
          arm: '{Tap} Airstrike, then drag along the column.',
          aim: 'Press one end of the column, drag along it.',
          gone: 'Bombs away!',
        },
      },
      {
        k: 'defend',
        name: '',
        men: [],
        dug: false,
        cp: 0,
        say: 'Now hold ground. Pick a squad and Defend a sector. Men who sit still dig in: harder to kill, harder to pin.',
        after: 'Dug in. That squad will hold that sector and never leave it.',
        tips: {
          pick: '{Tap} a squad to pick it.',
          order: '{Hold} any sector, then Defend.',
          digging: '{squad} digging in: {secs} s.',
        },
      },
      {
        k: 'fallback',
        name: '',
        men: [],
        dug: false,
        cp: 0,
        say: 'Last drill. Fall back sends a squad running home, and specials that make it back go back in reserve, ready to call again. Fall back {squad}!',
        after: '',
        tips: {
          alone: 'Last drill. When a squad is in over its head, Fall back sends it running home. Try it!',
          pick: '{Tap} a squad to pick it.',
          order: '{Tap} ↩ Fall back to send it home.',
          going: '{squad} heading home. Back in reserve when they arrive.',
        },
      },
    ],
    bye: 'That\'s boot camp, troops. You\'re ready for the real thing. Dismissed!',
    banner: ['Boot camp complete', 'The campaigns are waiting.'],
    end: ['Boot camp complete', 'You know the drill. The campaigns are waiting.'],
    briefing: {
      pitch: 'A live-fire drill. Command walks you through every order, call-in and power, one at a time.',
      short: 'A short live-fire drill. Command talks you through it on the radio, one step at a time. The lit-up button or map spot is your next move.',
      intro: 'A short live-fire drill. Command talks you through orders, call-ins, support powers and flares. Each step waits until you have done it.',
      tip: 'You cannot lose boot camp. Take your time.',
      rules: [
        'Follow the radio. The glowing button or map ring shows where to press next.',
        'You cannot lose here.',
      ],
    },
  },
  custom: [
    {
      id: 'c-mudlark',
      name: 'Operation Mudlark',
      sub: 'Bayou crossing',
      biome: 'swamp',
      size: { w: 1500, h: 950 },
      sectors: { xs: [300, 600, 900, 1200], ys: [240, 460, 710] },
      lines: [
        { k: 'river', w: 44, pts: [{ x: -10, y: 440 }, { x: 260, y: 475 }, { x: 520, y: 425 }, { x: 800, y: 470 }, { x: 1080, y: 430 }, { x: 1510, y: 465 }] },
        { k: 'road', w: 18, pts: [{ x: 760, y: 960 }, { x: 770, y: 760 }, { x: 800, y: 600 }, { x: 800, y: 470 }, { x: 790, y: 330 }, { x: 770, y: 160 }, { x: 760, y: -10 }] },
      ],
      areas: [
        { k: 'marsh', pts: [{ x: 60, y: 560 }, { x: 380, y: 545 }, { x: 470, y: 640 }, { x: 400, y: 790 }, { x: 150, y: 810 }, { x: 40, y: 700 }] },
        { k: 'marsh', pts: [{ x: 30, y: 90 }, { x: 250, y: 70 }, { x: 300, y: 180 }, { x: 200, y: 300 }, { x: 30, y: 280 }] },
        { k: 'marsh', pts: [{ x: 1250, y: 110 }, { x: 1470, y: 100 }, { x: 1480, y: 330 }, { x: 1300, y: 360 }, { x: 1220, y: 250 }] },
        { k: 'marsh', pts: [{ x: 950, y: 560 }, { x: 1200, y: 560 }, { x: 1260, y: 700 }, { x: 1100, y: 770 }, { x: 940, y: 690 }] },
        { k: 'water', pts: [{ x: 560, y: 600 }, { x: 660, y: 585 }, { x: 700, y: 660 }, { x: 620, y: 720 }, { x: 540, y: 680 }] },
      ],
      crossings: [{ k: 'ford', x: 260, y: 475, r: 40 }, { k: 'bridge', x: 800, y: 470, r: 36 }, { k: 'ford', x: 1300, y: 448, r: 40 }],
      obstacles: [
        { k: 'bld', x: 460, y: 180, w: 64, h: 48, enter: true },
        { k: 'bld', x: 330, y: 300, w: 56, h: 40 },
        { k: 'bld', x: 1040, y: 170, w: 70, h: 50 },
        { k: 'bld', x: 1170, y: 290, w: 64, h: 50, enter: true },
        { k: 'bags', x: 722, y: 392, w: 44, h: 10 },
        { k: 'bags', x: 836, y: 392, w: 44, h: 10 },
        { k: 'bags', x: 190, y: 400, w: 40, h: 10 },
        { k: 'bags', x: 1340, y: 380, w: 40, h: 10 },
        { k: 'rock', x: 600, y: 300, r: 20 },
        { k: 'rock', x: 950, y: 330, r: 22 },
        { k: 'rock', x: 880, y: 620, r: 20 },
        { k: 'rock', x: 560, y: 820, r: 18 },
        { k: 'rock', x: 1350, y: 700, r: 24 },
        { k: 'rock', x: 120, y: 420, r: 18 },
        { k: 'scrub', x: 300, y: 560, r: 24 },
        { k: 'scrub', x: 200, y: 640, r: 26 },
        { k: 'scrub', x: 420, y: 700, r: 22 },
        { k: 'scrub', x: 110, y: 180, r: 24 },
        { k: 'scrub', x: 230, y: 230, r: 22 },
        { k: 'scrub', x: 1300, y: 200, r: 24 },
        { k: 'scrub', x: 1400, y: 260, r: 22 },
        { k: 'scrub', x: 1050, y: 620, r: 24 },
        { k: 'scrub', x: 1150, y: 700, r: 22 },
        { k: 'scrub', x: 640, y: 380, r: 22 },
        { k: 'scrub', x: 900, y: 380, r: 24 },
        { k: 'scrub', x: 1000, y: 520, r: 22 },
        { k: 'scrub', x: 480, y: 520, r: 24 },
        { k: 'scrub', x: 650, y: 520, r: 22 },
        { k: 'scrub', x: 1420, y: 600, r: 26 },
        { k: 'scrub', x: 1250, y: 820, r: 22 },
        { k: 'scrub', x: 350, y: 860, r: 24 },
        { k: 'scrub', x: 980, y: 860, r: 22 },
        { k: 'scrub', x: 560, y: 140, r: 24 },
        { k: 'scrub', x: 900, y: 120, r: 22 },
        { k: 'scrub', x: 700, y: 250, r: 20 },
        { k: 'scrub', x: 860, y: 250, r: 20 },
      ],
      points: [
        { id: 'start', name: 'Landing', x: 770, y: 860, r: 60, owner: 'khaki', base: true },
      ],
      garrisons: [
        { name: 'Fuel guard', key: 'F', men: [{ k: 'rifle', x: 380, y: 260 }, { k: 'mg', x: 440, y: 250 }, { k: 'rifle', x: 475, y: 200 }, { k: 'rifle', x: 505, y: 210 }, { k: 'rifle', x: 360, y: 220 }] },
        { name: 'Radio guard', key: 'R', men: [{ k: 'rifle', x: 1100, y: 280 }, { k: 'mg', x: 1160, y: 250 }, { k: 'rifle', x: 1190, y: 310 }, { k: 'rifle', x: 1210, y: 320 }, { k: 'bazooka', x: 1080, y: 240 }] },
        { name: 'Bridge post', key: 'B', men: [{ k: 'rifle', x: 760, y: 375 }, { k: 'mg', x: 790, y: 372 }, { k: 'rifle', x: 820, y: 375 }, { k: 'rifle', x: 800, y: 340 }] },
        { name: 'Barge crew', key: 'A', men: [{ k: 'rifle', x: 650, y: 120 }, { k: 'mg', x: 700, y: 130 }, { k: 'rifle', x: 730, y: 110 }, { k: 'bazooka', x: 670, y: 70 }, { k: 'rifle', x: 620, y: 90 }, { k: 'rifle', x: 740, y: 70 }] },
        { name: 'Fuel pickets', key: 'P', men: [{ k: 'rifle', x: 330, y: 360 }, { k: 'rifle', x: 360, y: 365 }, { k: 'mg', x: 520, y: 300 }, { k: 'rifle', x: 545, y: 305 }] },
        { name: 'Radio pickets', key: 'Q', men: [{ k: 'rifle', x: 1050, y: 330 }, { k: 'rifle', x: 1075, y: 335 }, { k: 'mg', x: 1240, y: 260 }, { k: 'rifle', x: 1000, y: 250 }] },
        { name: 'West ford watch', key: 'W', men: [{ k: 'rifle', x: 240, y: 390 }, { k: 'rifle', x: 265, y: 388 }, { k: 'rifle', x: 290, y: 392 }] },
        { name: 'East ford watch', key: 'E', men: [{ k: 'rifle', x: 1280, y: 370 }, { k: 'rifle', x: 1305, y: 368 }, { k: 'mg', x: 1330, y: 372 }] },
      ],
      waves: [
        { at: 45, rifles: 5, mg: 1, bazooka: 0, tanks: 0, from: 0 },
        { at: 100, rifles: 5, mg: 1, bazooka: 0, tanks: 0, from: 1 },
        { at: 160, rifles: 6, mg: 0, bazooka: 1, tanks: 0, from: 2 },
        { at: 220, rifles: 6, mg: 1, bazooka: 0, tanks: 1, from: 0 },
        { at: 280, rifles: 6, mg: 1, bazooka: 1, tanks: 0, from: 1 },
        { at: 340, rifles: 7, mg: 1, bazooka: 1, tanks: 0, from: 2 },
        { at: 400, rifles: 7, mg: 1, bazooka: 1, tanks: 1, from: 0 },
        { at: 460, rifles: 8, mg: 1, bazooka: 1, tanks: 0, from: 1 },
      ],
      anchors: { rally: { x: 770, y: 880 }, rifles1: { x: 690, y: 870 }, rifles2: { x: 850, y: 870 } },
      tape: { x: 620, y: 800, w: 300, h: 140 },
      entries: [{ x: 760, y: 15 }, { x: 15, y: 300 }, { x: 1485, y: 300 }],
      goal: { type: 'destroy', survive: 600, road: 0, trucks: 3, need: 2, targets: [{ name: 'Fuel dump', x: 410, y: 235 }, { name: 'Radio truck', x: 1130, y: 255 }, { name: 'Ammo barge', x: 690, y: 95 }] },
      briefing: { pitch: 'Cross the bayou and blow up the olive fuel dump, radio truck and ammo barge.', intro: 'Olive runs this stretch of bayou from a fuel dump in the west, a radio truck in the east and an ammo barge up the road. Get over the river at the bridge or the fords and destroy all three. Hold on to the landing: if olive takes it, you lose.', tip: 'Shell the targets, or put men on them with no olive close and they set charges.' },
      medals: { speed: [360, 540], carnage: [1000, 700, 400], thrift: [1, 3, 5] },
      powers: ['uav', 'smoke', 'supply', 'arty', 'napalm', 'air', 'heli'],
      standardPowers: ['uav', 'arty', 'air'],
    },
    {
      id: 'c-spillway',
      name: 'Operation Spillway',
      sub: 'River barges',
      biome: 'swamp',
      size: { w: 1500, h: 950 },
      sectors: { xs: [300, 600, 920, 1200], ys: [300, 470, 700] },
      lines: [
        { k: 'river', w: 44, pts: [{ x: -10, y: 480 }, { x: 300, y: 452 }, { x: 620, y: 490 }, { x: 900, y: 462 }, { x: 1200, y: 492 }, { x: 1510, y: 468 }] },
        { k: 'road', w: 18, pts: [{ x: 760, y: 960 }, { x: 765, y: 760 }, { x: 760, y: 600 }, { x: 760, y: 476 }, { x: 760, y: 330 }, { x: 760, y: 150 }] },
        { k: 'road', w: 16, pts: [{ x: 1510, y: 700 }, { x: 1330, y: 640 }, { x: 1200, y: 560 }, { x: 1200, y: 492 }, { x: 1190, y: 380 }, { x: 1000, y: 300 }, { x: 800, y: 300 }] },
      ],
      areas: [
        { k: 'marsh', pts: [{ x: 60, y: 560 }, { x: 380, y: 545 }, { x: 470, y: 640 }, { x: 400, y: 790 }, { x: 150, y: 810 }, { x: 40, y: 700 }] },
        { k: 'marsh', pts: [{ x: 1250, y: 110 }, { x: 1470, y: 100 }, { x: 1480, y: 330 }, { x: 1300, y: 360 }, { x: 1220, y: 250 }] },
        { k: 'marsh', pts: [{ x: 950, y: 600 }, { x: 1120, y: 590 }, { x: 1150, y: 720 }, { x: 1000, y: 780 }, { x: 930, y: 700 }] },
        { k: 'water', pts: [{ x: 60, y: 110 }, { x: 230, y: 90 }, { x: 280, y: 200 }, { x: 180, y: 260 }, { x: 70, y: 220 }] },
      ],
      crossings: [{ k: 'ford', x: 300, y: 452, r: 40 }, { k: 'bridge', x: 760, y: 477, r: 34, broken: true }, { k: 'bridge', x: 1200, y: 492, r: 34, blow: true }],
      obstacles: [
        // the depot compound: sandbag walls all round, one gate on the road
        { k: 'bags', x: 600, y: 30, w: 320, h: 12 },
        { k: 'bags', x: 600, y: 30, w: 12, h: 250 },
        { k: 'bags', x: 908, y: 30, w: 12, h: 250 },
        { k: 'bags', x: 600, y: 268, w: 130, h: 12 },
        { k: 'bags', x: 790, y: 268, w: 130, h: 12 },
        { k: 'gate', x: 730, y: 267, w: 60, h: 14 },
        { k: 'bld', x: 640, y: 60, w: 60, h: 40 },
        { k: 'bld', x: 830, y: 190, w: 56, h: 44, enter: true },
        // the pillbox watching the broken bridge
        { k: 'bld', x: 560, y: 330, w: 56, h: 44, enter: true, blow: true },
        // mines on the far bank of the west ford
        { k: 'mines', x: 300, y: 378, r: 62 },
        { k: 'bags', x: 700, y: 560, w: 44, h: 10 },
        { k: 'bags', x: 800, y: 560, w: 44, h: 10 },
        { k: 'bags', x: 1150, y: 560, w: 40, h: 10 },
        { k: 'rock', x: 600, y: 620, r: 22 },
        { k: 'rock', x: 900, y: 650, r: 20 },
        { k: 'rock', x: 470, y: 400, r: 18 },
        { k: 'rock', x: 1000, y: 400, r: 22 },
        { k: 'rock', x: 1350, y: 780, r: 24 },
        { k: 'rock', x: 120, y: 420, r: 18 },
        { k: 'scrub', x: 300, y: 600, r: 24 },
        { k: 'scrub', x: 520, y: 700, r: 24 },
        { k: 'scrub', x: 1050, y: 840, r: 22 },
        { k: 'scrub', x: 450, y: 250, r: 24 },
        { k: 'scrub', x: 1080, y: 200, r: 24 },
        { k: 'scrub', x: 1400, y: 420, r: 22 },
        { k: 'scrub', x: 640, y: 420, r: 22 },
        { k: 'scrub', x: 880, y: 400, r: 22 },
        { k: 'scrub', x: 1300, y: 600, r: 24 },
        { k: 'scrub', x: 200, y: 860, r: 22 },
        { k: 'scrub', x: 980, y: 520, r: 20 },
        { k: 'scrub', x: 560, y: 520, r: 20 },
      ],
      points: [
        { id: 'start', name: 'Landing', x: 760, y: 860, r: 60, owner: 'khaki', base: true },
      ],
      garrisons: [
        { name: 'Pillbox crew', key: 'P', men: [{ k: 'mg', x: 580, y: 345 }, { k: 'rifle', x: 600, y: 355 }, { k: 'rifle', x: 575, y: 362 }] },
        { name: 'Gate guard', key: 'G', men: [{ k: 'rifle', x: 730, y: 235 }, { k: 'mg', x: 760, y: 230 }, { k: 'rifle', x: 790, y: 235 }, { k: 'rifle', x: 760, y: 200 }] },
        { name: 'Depot crew', key: 'D', men: [{ k: 'rifle', x: 690, y: 160 }, { k: 'bazooka', x: 720, y: 130 }, { k: 'rifle', x: 850, y: 130 }, { k: 'rifle', x: 855, y: 210 }, { k: 'mg', x: 870, y: 220 }] },
        { name: 'Ford watch', key: 'F', men: [{ k: 'rifle', x: 270, y: 290 }, { k: 'rifle', x: 300, y: 285 }, { k: 'mg', x: 330, y: 292 }] },
        { name: 'East bridge post', key: 'E', men: [{ k: 'rifle', x: 1170, y: 420 }, { k: 'rifle', x: 1200, y: 415 }, { k: 'rifle', x: 1230, y: 420 }] },
      ],
      waves: [
        { at: 60, rifles: 5, mg: 1, bazooka: 0, tanks: 0, from: 0 },
        { at: 130, rifles: 5, mg: 0, bazooka: 1, tanks: 0, from: 1 },
        { at: 200, rifles: 5, mg: 1, bazooka: 0, tanks: 1, from: 2 },
        { at: 270, rifles: 6, mg: 1, bazooka: 1, tanks: 0, from: 0 },
        { at: 340, rifles: 6, mg: 1, bazooka: 0, tanks: 1, from: 2 },
        { at: 410, rifles: 7, mg: 1, bazooka: 1, tanks: 0, from: 1 },
      ],
      anchors: { rally: { x: 760, y: 880 }, rifles1: { x: 680, y: 870 }, rifles2: { x: 840, y: 870 } },
      tape: { x: 610, y: 800, w: 300, h: 140 },
      entries: [{ x: 400, y: 15 }, { x: 1485, y: 250 }, { x: 1485, y: 700 }],
      goal: { type: 'destroy', survive: 600, road: 0, trucks: 3, need: 2, targets: [{ name: 'Fuel barge', x: 680, y: 160 }, { name: 'Ammo barge', x: 840, y: 120 }] },
      briefing: { pitch: 'Get engineers over the river and blow the olive fuel and ammo barges in their walled depot.', intro: 'Olive has blown the road bridge and walled in its barge depot behind a gate. The west ford is mined, and the east bridge is the only way olive armor gets at you from the south-east. Bring engineers: rebuild the road bridge, clear the mines, open the gate, or blow the east bridge out from under them. Keep the landing: if olive takes it, you lose.', tip: 'Pick the engineers and hold on a bridge, gate or minefield. Keep riflemen round them: they only have pistols.' },
      medals: { speed: [480, 720], carnage: [900, 600, 350], thrift: [1, 3, 5] },
      powers: ['uav', 'smoke', 'supply', 'arty', 'napalm', 'air', 'heli'],
      standardPowers: ['uav', 'smoke', 'arty'],
    },
    {
      id: 'c-brickyard',
      name: 'Operation Brickyard',
      sub: 'Canal town',
      biome: 'urban',
      size: { w: 1500, h: 950 },
      sectors: { xs: [380, 750, 1120], ys: [300, 560, 780] },
      lines: [
        { k: 'river', w: 40, pts: [{ x: 190, y: -10 }, { x: 205, y: 300 }, { x: 190, y: 600 }, { x: 205, y: 960 }] },
        { k: 'road', w: 22, pts: [{ x: 750, y: 960 }, { x: 750, y: -10 }] },
        { k: 'road', w: 22, pts: [{ x: -10, y: 430 }, { x: 1510, y: 430 }] },
        { k: 'road', w: 20, pts: [{ x: 380, y: 120 }, { x: 380, y: 800 }] },
        { k: 'road', w: 20, pts: [{ x: 1120, y: 120 }, { x: 1120, y: 800 }] },
        { k: 'road', w: 20, pts: [{ x: 240, y: 170 }, { x: 1260, y: 170 }] },
        { k: 'road', w: 20, pts: [{ x: -10, y: 690 }, { x: 1260, y: 690 }] },
      ],
      areas: [
        { k: 'paved', pts: [{ x: 240, y: 96 }, { x: 1258, y: 96 }, { x: 1258, y: 768 }, { x: 240, y: 768 }] },
      ],
      crossings: [{ k: 'bridge', x: 199, y: 430, r: 36 }, { k: 'bridge', x: 194, y: 690, r: 36 }],
      obstacles: [
        { k: 'bld', x: 262, y: 192, w: 46, h: 70, enter: true },
        { k: 'bld', x: 312, y: 192, w: 48, h: 52 },
        { k: 'bld', x: 262, y: 346, w: 96, h: 60 },
        { k: 'bld', x: 262, y: 452, w: 46, h: 70, enter: true },
        { k: 'bld', x: 312, y: 452, w: 48, h: 52 },
        { k: 'bld', x: 262, y: 606, w: 96, h: 60 },
        { k: 'bld', x: 402, y: 192, w: 90, h: 56 },
        { k: 'bld', x: 640, y: 192, w: 88, h: 60, enter: true },
        { k: 'bld', x: 402, y: 350, w: 70, h: 58, enter: true },
        { k: 'bld', x: 660, y: 346, w: 68, h: 62 },
        { k: 'bld', x: 772, y: 192, w: 80, h: 60, enter: true },
        { k: 'bld', x: 870, y: 192, w: 110, h: 50 },
        { k: 'bld', x: 1000, y: 196, w: 98, h: 64, enter: true },
        { k: 'bld', x: 772, y: 330, w: 70, h: 78 },
        { k: 'bld', x: 870, y: 300, w: 120, h: 60 },
        { k: 'bld', x: 1010, y: 340, w: 88, h: 68, enter: true },
        { k: 'bld', x: 1142, y: 192, w: 96, h: 90, enter: true },
        { k: 'bld', x: 1142, y: 300, w: 96, h: 108 },
        { k: 'bld', x: 402, y: 452, w: 96, h: 70, enter: true },
        { k: 'bld', x: 520, y: 452, w: 90, h: 60 },
        { k: 'bld', x: 640, y: 452, w: 88, h: 66, enter: true },
        { k: 'bld', x: 402, y: 560, w: 120, h: 108 },
        { k: 'bld', x: 560, y: 600, w: 80, h: 68, enter: true },
        { k: 'bld', x: 660, y: 570, w: 68, h: 98 },
        { k: 'bld', x: 772, y: 452, w: 90, h: 62, enter: true },
        { k: 'bld', x: 880, y: 452, w: 100, h: 72 },
        { k: 'bld', x: 1000, y: 452, w: 98, h: 60, enter: true },
        { k: 'bld', x: 772, y: 560, w: 110, h: 108 },
        { k: 'bld', x: 900, y: 590, w: 80, h: 78, enter: true },
        { k: 'bld', x: 1000, y: 560, w: 98, h: 108 },
        { k: 'bld', x: 1142, y: 452, w: 96, h: 100 },
        { k: 'bld', x: 1142, y: 570, w: 96, h: 98, enter: true },
        { k: 'bld', x: 402, y: 108, w: 155, h: 40 },
        { k: 'bld', x: 573, y: 108, w: 155, h: 40, enter: true },
        { k: 'bld', x: 772, y: 108, w: 155, h: 40 },
        { k: 'bld', x: 943, y: 108, w: 155, h: 40, enter: true },
        { k: 'bld', x: 402, y: 712, w: 326, h: 40 },
        { k: 'bld', x: 772, y: 712, w: 326, h: 40 },
        { k: 'bags', x: 700, y: 500, w: 10, h: 40 },
        { k: 'bags', x: 790, y: 500, w: 10, h: 40 },
        { k: 'bags', x: 530, y: 270, w: 70, h: 10 },
        { k: 'rock', x: 560, y: 330, r: 14 },
        { k: 'rock', x: 120, y: 250, r: 20 },
        { k: 'rock', x: 1380, y: 600, r: 22 },
        { k: 'rock', x: 600, y: 850, r: 18 },
        { k: 'rock', x: 950, y: 830, r: 20 },
        { k: 'scrub', x: 90, y: 560, r: 24 },
        { k: 'scrub', x: 110, y: 780, r: 22 },
        { k: 'scrub', x: 1360, y: 250, r: 24 },
        { k: 'scrub', x: 1420, y: 780, r: 24 },
        { k: 'scrub', x: 1320, y: 880, r: 22 },
        { k: 'scrub', x: 470, y: 860, r: 22 },
        { k: 'scrub', x: 1040, y: 880, r: 24 },
        { k: 'scrub', x: 300, y: 880, r: 22 },
        { k: 'scrub', x: 1400, y: 120, r: 22 },
        { k: 'scrub', x: 80, y: 100, r: 22 },
        { k: 'scrub', x: 600, y: 310, r: 16 },
      ],
      points: [
        { id: 'square', name: 'Town Square', x: 750, y: 430, r: 60, owner: 'olive' },
        { id: 'works', name: 'Brickworks', x: 565, y: 300, r: 55, owner: 'olive' },
        { id: 'start', name: 'Motor pool', x: 750, y: 870, r: 60, owner: 'khaki', base: true },
      ],
      garrisons: [
        { name: 'Square guard', key: 'S', men: [{ k: 'rifle', x: 790, y: 475 }, { k: 'mg', x: 815, y: 470 }, { k: 'rifle', x: 700, y: 480 }, { k: 'rifle', x: 680, y: 490 }, { k: 'rifle', x: 800, y: 380 }, { k: 'rifle', x: 700, y: 385 }] },
        { name: 'Brickworks crew', key: 'W', men: [{ k: 'rifle', x: 660, y: 220 }, { k: 'mg', x: 690, y: 230 }, { k: 'rifle', x: 430, y: 380 }, { k: 'rifle', x: 450, y: 390 }, { k: 'bazooka', x: 560, y: 260 }] },
        { name: 'Church snipers', key: 'C', men: [{ k: 'rifle', x: 1170, y: 220 }, { k: 'rifle', x: 1200, y: 240 }, { k: 'mg', x: 1190, y: 260 }] },
      ],
      waves: [
        { at: 150, rifles: 4, mg: 1, bazooka: 0, tanks: 0, from: 0 },
        { at: 220, rifles: 5, mg: 0, bazooka: 1, tanks: 0, from: 2 },
        { at: 290, rifles: 5, mg: 1, bazooka: 0, tanks: 1, from: 1 },
        { at: 360, rifles: 6, mg: 1, bazooka: 1, tanks: 0, from: 0 },
        { at: 430, rifles: 6, mg: 1, bazooka: 0, tanks: 1, from: 2 },
        { at: 500, rifles: 7, mg: 1, bazooka: 1, tanks: 0, from: 1 },
        { at: 570, rifles: 7, mg: 1, bazooka: 1, tanks: 1, from: 0 },
      ],
      anchors: { rally: { x: 750, y: 890 }, rifles1: { x: 660, y: 880 }, rifles2: { x: 840, y: 880 } },
      tape: { x: 600, y: 820, w: 300, h: 125 },
      entries: [{ x: 750, y: 15 }, { x: 15, y: 430 }, { x: 1485, y: 430 }],
      goal: { type: 'hold', survive: 600, road: 0, trucks: 3, need: 2, targets: [] },
      briefing: { pitch: 'Take the Town Square and the Brickworks, then hold both through seven olive waves.', intro: 'Olive has fortified a canal town. Take the Town Square and the Brickworks yard, then hold them while olive counter-attacks down the streets from the north, the east, and over the canal bridges. Keep the motor pool: if olive takes it, you lose.', tip: 'Olive hides in the open buildings. Flamers and tanks burn and blast them out.' },
      medals: { speed: [720, 960], carnage: [1200, 900, 600], thrift: [1, 3, 5] },
      powers: ['uav', 'smoke', 'supply', 'arty', 'napalm', 'para', 'air', 'heli'],
      standardPowers: ['uav', 'smoke', 'arty'],
    },
  ],
}
