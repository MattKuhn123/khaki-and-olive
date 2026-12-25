// Every mission's ground plan and olive plan as plain data: where things are, what olive has
// and when it comes. src/missions/custom.ts plays every map in MAPS.custom, and the map and mission lab (/maps/) edits them: its Send to game
// button writes changed sections back in here (scripts/lab-patch.ts).
// Map units: x to the east, y to the south; this pack has one battle so far.
import type { PowerId, UnitKind } from './stats'
import type { Pt } from '../../sim/geom'
import type { ObstacleSpec, PointSpec } from '../../missions/types'
import type { Tier } from '../../sim/difficulty'
import type { TimeOfDay } from '../../data/biomes'

/** One soldier in a starting olive squad (dropped on the nearest open ground). */
export interface ManSpec { k: UnitKind; x: number; y: number }
/** An olive squad on the map at the start. route: a patrol, walking from stop to stop and round
 *  again until it meets khaki (without one, the squad digs in where it stands). */
/** A squad on the map: olive, or (ally) a khaki squad you don't command, scripted like olive.
 *  route: an olive patrol walks its stops round and round; an ally pushes through them once, fighting
 *  as it goes, and holds the last. cut (allies): cut off, it holds until your men reach it.
 *  at (allies): turns up this many seconds in, where it's placed (left out: there from the start).
 *  every (allies, not cut off): keeps coming: a fresh squad like it turns up there every this many seconds. */
export interface GarrisonSpec { name: string; key: string; men: ManSpec[]; route?: Pt[]; ally?: boolean; cut?: boolean; at?: number; every?: number }
export interface Medals { speed: [number, number]; carnage: [number, number, number]; thrift: [number, number, number] }

/** What every mission's map has. */
export interface MapBase {
  /** x of each line between sector columns, y of each line between rows */
  sectors: { xs: number[]; ys: number[] }
  obstacles: ObstacleSpec[]
  points: PointSpec[]
  /** rally: where fresh squads gather; rifles1/2: where the first rifle squads start; arrive (optional):
   *  where reinforcements for the start area turn up, if not at the start area itself */
  anchors: Record<string, Pt>
  /** dashed tape around the khaki start area */
  tape: { x: number; y: number; w: number; h: number }
  garrisons: GarrisonSpec[]
  /** speed: gold and silver times in seconds; carnage: olive melted for gold/silver/bronze; thrift: reserves left at the end for gold/silver/bronze */
  medals: Medals
  /** powers the quartermaster offers, and the ones picked by Standard issue (and the bots) */
  powers: PowerId[]
  standardPowers: PowerId[]
  /** which specials the command post offers (keys of STATS.specials); leave out for every one.
   *  Engineers only ever come on a map with engineer jobs. */
  specials?: string[]
  /** the squads (up to 6): each a rifle squad or a special, on the field at the start or arriving later. Leave out for two rifle squads that start plus `specials` arriving later. */
  roster?: { id: string; start?: boolean }[]
  /** what arrivals are paid from; leave out for STATS.reserves.start */
  reserves?: number
  /** how hard it's meant to be (see src/sim/difficulty.ts); the bots measure what it really is */
  tier?: Tier
}

/** Every mission's map is made in the map lab. Ground: what the map is painted with. */
export type Biome = 'desert' | 'alpine' | 'swamp' | 'urban'
/** A painted line through its points: a road (convoys drive them), a deep river,
 *  a ravine (a rocky cut: blocks everyone like a river, crossed at fords and bridges the same way)
 *  a wadi (a dry wash: looks only) or a cliff (a rock face: nobody crosses it anywhere, but men see and
 *  shoot across; the high side is on the left going from the first dot to the last, and its edge is high ground) or barbed wire (men
 *  can't get through it; tanks and trucks roll over it and flatten a gap; engineers cut gaps) or tank traps
 *  (steel hedgehogs: tanks and trucks can't get through, men walk through; engineers blow gaps). w: width in px. */
/** How far a cliff's rock face hangs down the screen below its lip, in widths (it blocks all of it). */
export const CLIFF_DROP = 1.5
export interface PaintLine { k: 'road' | 'river' | 'ravine' | 'wadi' | 'cliff' | 'wire' | 'traps'; w: number; pts: Pt[] }
/** A painted outline: marsh (bogs everyone down, tanks nearly stop), water (deep: blocks like a
 *  river), wood (thick trees: nobody gets in, sees or shoots through),
 *  hill (high ground anyone can climb, tanks too: STATS.highGround) or paved (town ground, looks only). */
export interface PaintArea { k: 'marsh' | 'water' | 'hill' | 'paved' | 'wood'; pts: Pt[] }
/** A way over a river, a ravine or water: a ford (wade across, slow like marsh; over a ravine it's a
 *  rough track down and up, no slower) or a bridge. r: its half width.
 *  A bridge can be marked for engineers: blow (they can blow it up) or broken (it starts down, and they rebuild it).
 *  sappers: olive sapper teams come for the bridge at these times (seconds in), walking in at wave entry
 *  `from`. Olive standing on it with no khaki near sets a charge; heavy shelling can bring it down too. */
export interface Crossing { k: 'ford' | 'bridge'; x: number; y: number; r: number; blow?: boolean; broken?: boolean; sappers?: { at: number[]; from: number } }
/** Scenery painted into the ground (looks only); the kinds and how they look are in data/props.ts. */
/** A prop's kind: a key of PROPS in data/props.ts (each pack has its own list). */
export type PropKind = string
/** One everyday object: r is its size in map px (half its length for a match or a groove), a its turn in degrees. */
export interface Prop { k: PropKind; x: number; y: number; r: number; a: number }
/** Something khaki has to blow up (the destroy goal). */
export interface TargetSpec { name: string; x: number; y: number }
/** How the map is won.
 *  hold: take every objective, then hold them all until the last wave is beaten.
 *  escort: get `need` of `trucks` trucks down road number `road` (a road line, counted from 0) to its end.
 *    detour: another road the trucks take instead if a bridge on their road goes down (it starts on the
 *    same dots, then goes round). tankAt / tankFrom: an olive tank comes in at wave entry `tankFrom` once
 *    the lead truck is `tankAt` of the way (0 to 1). speed: the trucks' px per second (left out: STATS.convoy.speed).
 *  destroy: blow up every target (blasts, or men standing at one with no olive near).
 *  survive: keep the khaki base for `survive` seconds. */
export interface Goal { type: 'hold' | 'escort' | 'destroy' | 'survive'; survive: number; road: number; trucks: number; need: number; targets: TargetSpec[]; detour?: number; tankAt?: number; tankFrom?: number; speed?: number }
/** An olive wave: it walks in at entry number `from`, tanks with it.
 *  truck: the men ride in on trucks, five to a truck (only from an entry on the north edge).
 *  mortars: olive mortars land on what the wave is going for as it comes in.
 *  banner: the big headline when it comes (left out: the game picks one). */
export interface CustomWave { at: number; rifles: number; mg: number; bazooka: number; tanks: number; from: number; truck?: boolean; mortars?: boolean; banner?: [string, string] }

/** Olive steps: what olive does on a map, and when (the map lab's Olive tab). A step waits for its
 *  moment (when), then gives its order (do) once, to the olive it names (who).
 *  Every map's old wave list turned into steps "at a time · a fresh force from an entry · go for the goal". */
export type OliveWhen =
  | { k: 'time'; t: number }
  /** a set time after another step (by index) has gone */
  | { k: 'after'; step: number; wait: number }
  /** khaki takes this objective */
  | { k: 'captured'; id: string }
  /** khaki men walk into this sector */
  | { k: 'entered'; i: number; j: number }
  /** this many of the map's targets are blown up */
  | { k: 'targets'; n: number }
  /** every man another step's order went to is dead (that step must have gone) */
  | { k: 'wiped'; step: number }
/** One kind of unit in a fresh force, and how many (the map lab's Olive tab offers every unit the game has). */
export interface ForceMen { k: UnitKind; n: number }
/** A fresh force walking (or riding) in at an entry, as the old waves did. Its men walk in as squads: one of the
 *  first kind in front, then all of the second kind, then the rest of the first, then the others. Armored units
 *  (tanks) come behind them, one squad each. */
export interface OliveForce { k: 'new'; from: number; men: ForceMen[]; truck?: boolean }
/** An old-style force's men (rifles, mg, bazooka and tanks numbers, as old map lab drafts and waves hold them), in the old order. */
export function legacyMen(o: { rifles?: number; mg?: number; bazooka?: number; tanks?: number }): ForceMen[] {
  return [{ k: 'rifle', n: o.rifles ?? 0 }, { k: 'mg', n: o.mg ?? 0 }, { k: 'bazooka', n: o.bazooka ?? 0 }, { k: 'tank', n: o.tanks ?? 0 }]
}
/** A fresh force's men, however it was written (an old draft may still hold the four numbers). */
export function forceMen(w: OliveForce): ForceMen[] { return Array.isArray(w.men) ? w.men : legacyMen(w as unknown as Parameters<typeof legacyMen>[0]) }
export type OliveWho =
  | OliveForce
  /** olive squads placed on the map, by name (every one with that name) */
  | { k: 'squad'; name: string }
  /** every olive squad placed on the map (patrols too) */
  | { k: 'garrisons' }
  /** whoever another step's order went to (the fresh force it brought, say) */
  | { k: 'step'; step: number }
export type OliveDo =
  /** what olive waves always went for: the convoy, the nearest target still standing, or what khaki holds */
  | { k: 'goal' }
  /** Attack hunts the sector down, then holds it; Defend holds it and never leaves (khaki's own sector orders) */
  | { k: 'attack' | 'defend'; i: number; j: number }
  /** olive mortars on a sector (no sector: on the goal) */
  | { k: 'mortar'; i?: number; j?: number }
export interface OliveStep {
  when: OliveWhen
  /** left out for a mortar step */
  who?: OliveWho
  do: OliveDo
  /** a fresh force: olive mortars land on what it's going for as it comes in */
  mortars?: boolean
  /** the big headline when it goes (left out: a fresh force gets one picked by the game, others none) */
  banner?: [string, string]
}
/** A light rig (the finale's super weapon): one of the destroy targets (by its number in goal.targets) is a
 *  lens on a turntable. Every `gap` seconds it swings toward the khaki force, glows for `windup` seconds
 *  (the sweep's wedge, its start line and arrows for its turn show on the map), then a burn line sweeps `arc`
 *  degrees over `sweep` seconds. The line reaches `len` px (a cliff face stops it short, so cliffs cast a safe shadow), is `width` px wide and burns khaki only (`dps` damage a second).
 *  It stops for good when the rig is destroyed. */
export interface BeamSpec { target: number; firstAt: number; gap: number; windup: number; sweep: number; arc: number; len: number; width: number; dps: number }
export interface CustomMap extends MapBase {
  /** a short name ('c-' and a name for maps made in the lab); it is how the lab, "Play this", the
   *  campaign and saved progress find the map */
  id: string
  name: string
  sub: string
  biome: Biome
  /** when it's fought, looks only (left out: sunset) */
  time?: TimeOfDay
  /** the song behind the mission: an id from data/songs.ts (left out: the ground's usual song) */
  music?: string
  /** the intel (an id from data/intel.ts) this map can unlock: win it with all three medals */
  intel?: string
  size: { w: number; h: number }
  lines: PaintLine[]
  areas: PaintArea[]
  crossings: Crossing[]
  /** everyday objects painted into the ground (see Prop); left out: none */
  props?: Prop[]
  goal: Goal
  /** what olive does and when (see OliveStep). Maps from before steps have `waves` instead: oliveSteps() reads either. */
  olive?: OliveStep[]
  /** a sweeping light beam from one of the targets (see BeamSpec); left out: none */
  beam?: BeamSpec
  /** the old wave list (only maps saved before olive steps): read through oliveSteps() */
  waves?: CustomWave[]
  /** map-edge spots where fresh olive forces walk in */
  entries: Pt[]
  /** olive mortars range on the convoy (or what khaki holds) from this many seconds in, every 80 to 110 s */
  barrage?: number
  /** a wave that walks in splits into squads of this many men (left out: 6) */
  waveSquad?: number
  briefing: { intro: string; tip: string }
  /** the random seeds for the rocks' shapes and the painted ground (left out: from the map's place in the list) */
  seeds?: { map: number; ground: number }
}

/** A map's olive steps: its own list, or (a map saved before steps) its old waves read as steps. */
export function oliveSteps(m: { olive?: OliveStep[]; waves?: CustomWave[] }): OliveStep[] {
  return m.olive ?? (m.waves ?? []).map(wavesStep)
}
/** One old wave as a step: at its time, a fresh force from its entry goes for the goal. */
export function wavesStep(w: CustomWave): OliveStep {
  const st: OliveStep = { when: { k: 'time', t: w.at }, who: { k: 'new', from: w.from, men: legacyMen(w), ...(w.truck ? { truck: true } : {}) }, do: { k: 'goal' } }
  if (w.mortars) st.mortars = true
  if (w.banner) st.banner = w.banner
  return st
}

export const MAPS: { custom: CustomMap[] } = {
  custom: [
    {
      id: 'c-millbrook',
      name: 'Millbrook',
      sub: 'Farms and a mill',
      biome: 'desert',
      time: 'sunset',
      music: 'fortress',
      intel: 'grater',
      size: { w: 2000, h: 1300 },
      sectors: { xs: [480, 900, 1300, 1580], ys: [370, 790] },
      lines: [
        { k: 'river', w: 34, pts: [{ x: 1060, y: -20 }, { x: 1030, y: 150 }, { x: 1060, y: 330 }, { x: 1000, y: 500 }, { x: 985, y: 680 }, { x: 1010, y: 860 }, { x: 950, y: 1040 }, { x: 960, y: 1320 }] },
        { k: 'road', w: 20, pts: [{ x: -10, y: 1010 }, { x: 250, y: 985 }, { x: 500, y: 850 }, { x: 740, y: 700 }, { x: 990, y: 655 }, { x: 1230, y: 640 }, { x: 1460, y: 560 }, { x: 1720, y: 520 }, { x: 2010, y: 500 }] },
        { k: 'road', w: 13, pts: [{ x: 740, y: 700 }, { x: 690, y: 560 }, { x: 630, y: 400 }, { x: 640, y: 215 }, { x: 830, y: 200 }, { x: 1040, y: 215 }, { x: 1400, y: 200 }, { x: 1700, y: 180 }, { x: 1720, y: -10 }] },
        { k: 'road', w: 13, pts: [{ x: 370, y: 920 }, { x: 460, y: 1080 }, { x: 700, y: 1090 }, { x: 958, y: 1070 }, { x: 1240, y: 1080 }, { x: 1510, y: 1040 }] },
        { k: 'road', w: 13, pts: [{ x: 1460, y: 560 }, { x: 1440, y: 800 }, { x: 1500, y: 1010 }, { x: 1620, y: 1310 }] },
      ],
      areas: [
        // the wood between the north lane and the middle one
        { k: 'wood', pts: [{ x: 250, y: 345 }, { x: 500, y: 335 }, { x: 560, y: 430 }, { x: 600, y: 570 }, { x: 560, y: 680 }, { x: 420, y: 765 }, { x: 270, y: 815 }] },
        { k: 'wood', pts: [{ x: 690, y: 335 }, { x: 970, y: 330 }, { x: 955, y: 500 }, { x: 925, y: 575 }, { x: 790, y: 590 }, { x: 745, y: 500 }] },
        { k: 'wood', pts: [{ x: 1105, y: 335 }, { x: 1335, y: 320 }, { x: 1350, y: 430 }, { x: 1335, y: 540 }, { x: 1100, y: 535 }] },
        { k: 'wood', pts: [{ x: 1460, y: 325 }, { x: 1560, y: 330 }, { x: 1560, y: 430 }, { x: 1470, y: 470 }] },
        // between the middle and the south
        { k: 'wood', pts: [{ x: 530, y: 935 }, { x: 700, y: 805 }, { x: 885, y: 790 }, { x: 890, y: 955 }, { x: 700, y: 985 }, { x: 545, y: 990 }] },
        { k: 'wood', pts: [{ x: 1070, y: 790 }, { x: 1275, y: 780 }, { x: 1300, y: 870 }, { x: 1290, y: 955 }, { x: 1065, y: 960 }] },
        { k: 'wood', pts: [{ x: 1530, y: 740 }, { x: 1760, y: 730 }, { x: 1800, y: 850 }, { x: 1780, y: 960 }, { x: 1590, y: 975 }, { x: 1545, y: 860 }] },
        // along the north and south edges
        { k: 'wood', pts: [{ x: 240, y: -12 }, { x: 1000, y: -12 }, { x: 985, y: 72 }, { x: 700, y: 60 }, { x: 480, y: 78 }, { x: 260, y: 62 }] },
        { k: 'wood', pts: [{ x: 1095, y: -12 }, { x: 1600, y: -12 }, { x: 1590, y: 70 }, { x: 1350, y: 84 }, { x: 1110, y: 66 }] },
        { k: 'wood', pts: [{ x: 420, y: 1312 }, { x: 430, y: 1205 }, { x: 660, y: 1190 }, { x: 870, y: 1205 }, { x: 880, y: 1312 }] },
        { k: 'wood', pts: [{ x: 1030, y: 1312 }, { x: 1035, y: 1200 }, { x: 1260, y: 1215 }, { x: 1470, y: 1195 }, { x: 1530, y: 1312 }] },
      ],
      crossings: [
        { k: 'bridge', x: 988, y: 655, r: 26 },
        { k: 'ford', x: 1040, y: 215, r: 46 },
        { k: 'ford', x: 958, y: 1070, r: 52 },
      ],
      obstacles: [
        // the farm, in the north lane
        { k: 'bld', x: 540, y: 95, w: 74, h: 50 },
        { k: 'bld', x: 735, y: 90, w: 60, h: 62 },
        { k: 'bags', x: 760, y: 235, w: 10, h: 60 },
        { k: 'bags', x: 560, y: 285, w: 60, h: 10 },
        // the mill, on the far side of the bridge
        { k: 'bld', x: 1056, y: 556, w: 54, h: 46 },
        { k: 'bld', x: 1250, y: 720, w: 50, h: 40 },
        { k: 'bags', x: 1062, y: 690, w: 10, h: 60 },
        // the chapel, in the south lane
        { k: 'bld', x: 1190, y: 975, w: 88, h: 44 },
        { k: 'bags', x: 1110, y: 1095, w: 10, h: 60 },
        { k: 'bags', x: 1200, y: 1165, w: 80, h: 10 },
        // the manor
        { k: 'bld', x: 1700, y: 340, w: 110, h: 60 },
        { k: 'bld', x: 1820, y: 420, w: 50, h: 70 },
        { k: 'bld', x: 1640, y: 650, w: 64, h: 44 },
        { k: 'bags', x: 1590, y: 420, w: 10, h: 60 },
        { k: 'bags', x: 1590, y: 590, w: 10, h: 60 },
        // hedges and boulders
        { k: 'scrub', x: 120, y: 400, r: 34 }, { k: 'scrub', x: 90, y: 250, r: 30 }, { k: 'scrub', x: 400, y: 150, r: 28 }, { k: 'scrub', x: 900, y: 270, r: 28 },
        { k: 'scrub', x: 1260, y: 130, r: 28 }, { k: 'scrub', x: 1450, y: 270, r: 28 }, { k: 'scrub', x: 860, y: 740, r: 26 }, { k: 'scrub', x: 1400, y: 470, r: 26 },
        { k: 'scrub', x: 640, y: 1150, r: 28 }, { k: 'scrub', x: 860, y: 1010, r: 26 }, { k: 'scrub', x: 1390, y: 1130, r: 28 }, { k: 'scrub', x: 1880, y: 900, r: 32 }, { k: 'scrub', x: 1850, y: 200, r: 30 },
        { k: 'rock', x: 330, y: 260, r: 20 }, { k: 'rock', x: 1390, y: 760, r: 20 }, { k: 'rock', x: 1700, y: 1080, r: 24 },
      ],
      points: [
        { id: 'start', name: 'Camp', x: 215, y: 960, r: 65, owner: 'khaki', base: true },
        { id: 'farm', name: 'Farm', x: 660, y: 215, r: 78, owner: 'olive' },
        { id: 'mill', name: 'Mill', x: 1170, y: 660, r: 78, owner: 'olive' },
        { id: 'chapel', name: 'Chapel', x: 1230, y: 1090, r: 78, owner: 'olive' },
        { id: 'manor', name: 'Manor', x: 1720, y: 510, r: 85, owner: 'olive' },
      ],
      garrisons: [
        { name: 'Farm guard', key: 'F', men: [{ k: 'rifle', x: 620, y: 180 }, { k: 'rifle', x: 646, y: 180 }, { k: 'rifle', x: 672, y: 180 }, { k: 'rifle', x: 620, y: 206 }, { k: 'rifle', x: 646, y: 206 }] },
        { name: 'Farm pikes', key: 'P', men: [{ k: 'bazooka', x: 670, y: 235 }, { k: 'bazooka', x: 696, y: 235 }, { k: 'bazooka', x: 670, y: 261 }, { k: 'bazooka', x: 696, y: 261 }] },
        { name: 'Bridge archers', key: 'A', men: [{ k: 'mg', x: 1080, y: 630 }, { k: 'mg', x: 1106, y: 630 }, { k: 'mg', x: 1080, y: 656 }, { k: 'mg', x: 1106, y: 656 }] },
        { name: 'Mill guard', key: 'M', men: [{ k: 'rifle', x: 1160, y: 630 }, { k: 'rifle', x: 1186, y: 630 }, { k: 'rifle', x: 1212, y: 630 }, { k: 'rifle', x: 1160, y: 656 }, { k: 'rifle', x: 1186, y: 656 }] },
        { name: 'Mill pikes', key: 'I', men: [{ k: 'bazooka', x: 1200, y: 690 }, { k: 'bazooka', x: 1226, y: 690 }, { k: 'bazooka', x: 1200, y: 716 }, { k: 'bazooka', x: 1226, y: 716 }] },
        { name: 'Chapel guard', key: 'C', men: [{ k: 'rifle', x: 1190, y: 1070 }, { k: 'rifle', x: 1216, y: 1070 }, { k: 'rifle', x: 1242, y: 1070 }, { k: 'rifle', x: 1190, y: 1096 }, { k: 'rifle', x: 1216, y: 1096 }] },
        { name: 'Chapel archers', key: 'H', men: [{ k: 'mg', x: 1240, y: 1040 }, { k: 'mg', x: 1266, y: 1040 }, { k: 'mg', x: 1240, y: 1066 }, { k: 'mg', x: 1266, y: 1066 }] },
        { name: 'Outriders', key: 'O', men: [{ k: 'tank', x: 1400, y: 640 }, { k: 'tank', x: 1430, y: 640 }], route: [{ x: 1410, y: 640 }, { x: 1400, y: 220 }, { x: 1410, y: 640 }, { x: 1420, y: 1060 }] },
        { name: 'Manor guard', key: 'G', men: [{ k: 'rifle', x: 1680, y: 520 }, { k: 'rifle', x: 1706, y: 520 }, { k: 'rifle', x: 1732, y: 520 }, { k: 'rifle', x: 1680, y: 546 }, { k: 'rifle', x: 1706, y: 546 }, { k: 'rifle', x: 1732, y: 546 }] },
        { name: 'Manor archers', key: 'R', men: [{ k: 'mg', x: 1640, y: 460 }, { k: 'mg', x: 1666, y: 460 }, { k: 'mg', x: 1692, y: 460 }, { k: 'mg', x: 1640, y: 486 }, { k: 'mg', x: 1666, y: 486 }] },
      ],
      props: [{ k: 'grater', x: 845, y: 745, r: 48, a: 6 }, { k: 'field', x: 120, y: 560, r: 85, a: 84 }, { k: 'field', x: 330, y: 1190, r: 80, a: -8 }, { k: 'field', x: 910, y: 150, r: 70, a: 4 }, { k: 'field', x: 1230, y: 250, r: 70, a: -4 }, { k: 'field', x: 1890, y: 760, r: 85, a: 80 }, { k: 'field', x: 740, y: 1140, r: 70, a: 3 }, { k: 'field', x: 1800, y: 1180, r: 95, a: -6 }, { k: 'hay', x: 820, y: 130, r: 15, a: 0 }, { k: 'hay', x: 510, y: 160, r: 14, a: 40 }, { k: 'hay', x: 1310, y: 700, r: 13, a: 0 }, { k: 'hay', x: 1640, y: 620, r: 14, a: 20 }, { k: 'tent', x: 130, y: 900, r: 24, a: 0 }, { k: 'tent', x: 330, y: 1040, r: 22, a: 0 }, { k: 'banner', x: 165, y: 1000, r: 20, a: 0 }, { k: 'banner', x: 285, y: 905, r: 20, a: 0 }, { k: 'wheel', x: 1040, y: 580, r: 24, a: 90 }, { k: 'fence', x: 480, y: 270, r: 46, a: 4 }, { k: 'fence', x: 1110, y: 1160, r: 46, a: 2 }, { k: 'fence', x: 1890, y: 640, r: 50, a: 4 }, { k: 'cart', x: 600, y: 275, r: 16, a: 20 }],
      olive: [
        // each force comes down one lane: 0 the middle, 1 the north, 2 the south
        { when: { k: 'time', t: 75 }, who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 6 }] }, do: { k: 'goal' } },
        { when: { k: 'captured', id: 'farm' }, who: { k: 'new', from: 1, men: [{ k: 'tank', n: 3 }] }, do: { k: 'goal' }, banner: ['Riders', 'Knights in the north lane. Pikes forward!'] },
        { when: { k: 'captured', id: 'chapel' }, who: { k: 'new', from: 2, men: [{ k: 'bazooka', n: 5 }, { k: 'mg', n: 4 }] }, do: { k: 'goal' }, banner: ['They want the chapel', 'Pikes and bows in the south lane.'] },
        { when: { k: 'captured', id: 'mill' }, who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 7 }, { k: 'mg', n: 4 }] }, do: { k: 'goal' }, banner: ['They want the mill', 'Swords and bows on the high road.'] },
        { when: { k: 'after', step: 3, wait: 40 }, who: { k: 'new', from: 2, men: [{ k: 'tank', n: 3 }] }, do: { k: 'goal' } },
        { when: { k: 'captured', id: 'manor' }, who: { k: 'new', from: 2, men: [{ k: 'rifle', n: 7 }, { k: 'bazooka', n: 4 }] }, do: { k: 'goal' }, banner: ['They want it back', 'The violet host gathers. Hold every place!'] },
        { when: { k: 'after', step: 5, wait: 40 }, who: { k: 'new', from: 1, men: [{ k: 'bazooka', n: 5 }, { k: 'mg', n: 5 }] }, do: { k: 'goal' } },
        { when: { k: 'after', step: 5, wait: 85 }, who: { k: 'new', from: 0, men: [{ k: 'tank', n: 4 }, { k: 'rifle', n: 6 }] }, do: { k: 'goal' }, banner: ['The last charge', 'Everyone they have left is coming.'] },
        { when: { k: 'after', step: 5, wait: 95 }, who: { k: 'new', from: 2, men: [{ k: 'tank', n: 3 }, { k: 'mg', n: 4 }] }, do: { k: 'goal' } },
      ],
      anchors: { rally: { x: 225, y: 985 }, rifles1: { x: 330, y: 890 }, rifles2: { x: 250, y: 860 } },
      tape: { x: 80, y: 850, w: 290, h: 230 },
      entries: [{ x: 1975, y: 500 }, { x: 1720, y: 25 }, { x: 1610, y: 1275 }],
      goal: { type: 'hold', survive: 600, road: 0, trucks: 3, need: 2, targets: [] },
      briefing: {
        intro: 'My lord, the violet host sits in our fields and eats our bread. Millbrook is ours by right. Let us take it back.\n- Three lanes run east: Farm (B1) in the north, Mill (C2) on the road, Chapel (C3) in the south. They meet at the Manor (E2).\n- Take all four.\n- Hold them all until the last charge is broken.',
        tip: 'Archers beat pikes. Pikes beat knights. Knights beat archers. Men-at-arms stand against anyone.',
      },
      medals: { speed: [580, 660], carnage: [2850, 2700, 2300], thrift: [34, 22, 8] },
      reserves: 60,
      powers: ['smoke', 'supply', 'arty', 'napalm', 'air'],
      standardPowers: ['smoke', 'supply', 'arty', 'napalm', 'air'],
      specials: ['mg', 'bazooka', 'tank'],
      tier: 'easy',
      roster: [
        { id: 'rifles', start: true },
        { id: 'rifles', start: true },
        { id: 'mg', start: true },
        { id: 'bazooka', start: true },
        { id: 'tank', start: true },
        { id: 'mg' },
      ],
      seeds: { map: 4100, ground: 4100 },
    },
    {
      id: 'c-thornwick',
      name: 'Thornwick',
      sub: 'A fort of logs',
      biome: 'desert',
      time: 'noon',
      music: 'leoni',
      intel: 'peg',
      size: { w: 2080, h: 1300 },
      sectors: { xs: [460, 900, 1390, 1760], ys: [370, 925] },
      lines: [
        { k: 'road', w: 20, pts: [{ x: -10, y: 660 }, { x: 260, y: 660 }, { x: 620, y: 640 }, { x: 980, y: 660 }, { x: 1395, y: 650 }, { x: 1700, y: 650 }, { x: 2090, y: 650 }] },
        { k: 'road', w: 13, pts: [{ x: 260, y: 660 }, { x: 330, y: 430 }, { x: 420, y: 230 }, { x: 760, y: 190 }, { x: 1180, y: 205 }, { x: 1480, y: 215 }, { x: 1700, y: 190 }, { x: 1720, y: -10 }] },
        { k: 'road', w: 13, pts: [{ x: 260, y: 660 }, { x: 330, y: 880 }, { x: 420, y: 1075 }, { x: 760, y: 1110 }, { x: 1180, y: 1090 }, { x: 1480, y: 1085 }, { x: 1700, y: 1110 }, { x: 1720, y: 1310 }] },
        { k: 'road', w: 13, pts: [{ x: 1250, y: 215 }, { x: 1290, y: 430 }, { x: 1280, y: 650 }, { x: 1290, y: 870 }, { x: 1250, y: 1085 }] },
      ],
      areas: [
        // between the north lane and the road, and between the road and the south lane, each with a way through half way along
        { k: 'wood', pts: [{ x: 430, y: 345 }, { x: 640, y: 315 }, { x: 760, y: 330 }, { x: 750, y: 520 }, { x: 600, y: 535 }, { x: 420, y: 550 }, { x: 395, y: 440 }] },
        { k: 'wood', pts: [{ x: 870, y: 330 }, { x: 1010, y: 312 }, { x: 1160, y: 330 }, { x: 1180, y: 440 }, { x: 1165, y: 545 }, { x: 1000, y: 552 }, { x: 860, y: 525 }] },
        { k: 'wood', pts: [{ x: 420, y: 760 }, { x: 600, y: 750 }, { x: 750, y: 770 }, { x: 760, y: 970 }, { x: 620, y: 990 }, { x: 440, y: 960 }, { x: 395, y: 860 }] },
        { k: 'wood', pts: [{ x: 860, y: 780 }, { x: 1010, y: 765 }, { x: 1165, y: 775 }, { x: 1180, y: 870 }, { x: 1160, y: 975 }, { x: 1000, y: 985 }, { x: 870, y: 965 }] },
        // round the edges, and against the fort's back
        { k: 'wood', pts: [{ x: 480, y: -12 }, { x: 1560, y: -12 }, { x: 1550, y: 62 }, { x: 1200, y: 78 }, { x: 860, y: 58 }, { x: 490, y: 72 }] },
        { k: 'wood', pts: [{ x: 480, y: 1312 }, { x: 490, y: 1222 }, { x: 860, y: 1240 }, { x: 1200, y: 1216 }, { x: 1550, y: 1235 }, { x: 1560, y: 1312 }] },
        { k: 'wood', pts: [{ x: 1850, y: -12 }, { x: 2092, y: -12 }, { x: 2092, y: 545 }, { x: 1960, y: 530 }, { x: 1890, y: 400 }, { x: 1860, y: 250 }] },
        { k: 'wood', pts: [{ x: 1890, y: 905 }, { x: 1960, y: 770 }, { x: 2092, y: 755 }, { x: 2092, y: 1312 }, { x: 1850, y: 1312 }, { x: 1865, y: 1060 }] },
      ],
      crossings: [],
      obstacles: [
        // the fort: three walls and a gate; the wood guards its back
        { k: 'palisade', x: 1400, y: 380, w: 10, h: 230 },
        { k: 'palisade', x: 1400, y: 610, w: 12, h: 84, gate: true },
        { k: 'palisade', x: 1400, y: 694, w: 10, h: 226 },
        { k: 'palisade', x: 1400, y: 370, w: 500, h: 10 },
        { k: 'palisade', x: 1400, y: 920, w: 500, h: 10 },
        // archers' towers: two over the gate, two on the north side, one on the south corner
        { k: 'pill', x: 1420, y: 545, w: 42, h: 32, crew: 'mg' },
        { k: 'pill', x: 1420, y: 730, w: 42, h: 32, crew: 'mg' },
        { k: 'pill', x: 1420, y: 400, w: 42, h: 32, crew: 'mg' },
        { k: 'pill', x: 1660, y: 400, w: 42, h: 32, crew: 'mg' },
        { k: 'pill', x: 1420, y: 875, w: 42, h: 32, crew: 'mg' },
        { k: 'bld', x: 1730, y: 500, w: 120, h: 58 },
        { k: 'bld', x: 1600, y: 800, w: 66, h: 46 },
        { k: 'bld', x: 1790, y: 800, w: 60, h: 56 },
        // the sawpit and the quarry
        { k: 'bld', x: 1090, y: 110, w: 70, h: 46 },
        { k: 'bags', x: 1150, y: 230, w: 10, h: 60 },
        { k: 'rock', x: 1130, y: 1165, r: 26 }, { k: 'rock', x: 1180, y: 1180, r: 18 }, { k: 'rock', x: 1320, y: 1160, r: 22 },
        { k: 'bags', x: 1150, y: 1040, w: 10, h: 60 },
        { k: 'scrub', x: 130, y: 330, r: 34 }, { k: 'scrub', x: 90, y: 980, r: 32 }, { k: 'scrub', x: 640, y: 140, r: 26 }, { k: 'scrub', x: 660, y: 1160, r: 26 }, { k: 'scrub', x: 960, y: 260, r: 26 }, { k: 'scrub', x: 950, y: 1030, r: 26 },
        { k: 'scrub', x: 1330, y: 540, r: 24 }, { k: 'scrub', x: 1330, y: 790, r: 24 }, { k: 'scrub', x: 1500, y: 140, r: 26 }, { k: 'scrub', x: 1520, y: 1170, r: 28 }, { k: 'rock', x: 300, y: 300, r: 20 }, { k: 'rock', x: 820, y: 720, r: 18 },
      ],
      points: [
        { id: 'start', name: 'Camp', x: 200, y: 660, r: 65, owner: 'khaki', base: true },
        { id: 'sawpit', name: 'Sawpit', x: 1240, y: 200, r: 78, owner: 'olive' },
        { id: 'quarry', name: 'Quarry', x: 1240, y: 1090, r: 78, owner: 'olive' },
        { id: 'fort', name: 'Fort', x: 1690, y: 650, r: 90, owner: 'olive' },
      ],
      garrisons: [
        { name: 'Sawpit guard', key: 'S', men: [{ k: 'rifle', x: 1210, y: 180 }, { k: 'rifle', x: 1236, y: 180 }, { k: 'rifle', x: 1262, y: 180 }, { k: 'rifle', x: 1210, y: 206 }, { k: 'rifle', x: 1236, y: 206 }] },
        { name: 'Sawpit archers', key: 'A', men: [{ k: 'mg', x: 1250, y: 230 }, { k: 'mg', x: 1276, y: 230 }, { k: 'mg', x: 1250, y: 256 }] },
        { name: 'Quarry pikes', key: 'Q', men: [{ k: 'bazooka', x: 1210, y: 1070 }, { k: 'bazooka', x: 1236, y: 1070 }, { k: 'bazooka', x: 1262, y: 1070 }, { k: 'bazooka', x: 1210, y: 1096 }, { k: 'bazooka', x: 1236, y: 1096 }] },
        { name: 'Quarry guard', key: 'U', men: [{ k: 'rifle', x: 1270, y: 1110 }, { k: 'rifle', x: 1296, y: 1110 }, { k: 'rifle', x: 1270, y: 1136 }] },
        { name: 'Road watch', key: 'W', men: [{ k: 'rifle', x: 1220, y: 630 }, { k: 'rifle', x: 1246, y: 630 }, { k: 'rifle', x: 1220, y: 656 }, { k: 'rifle', x: 1246, y: 656 }] },
        { name: 'Gate pikes', key: 'P', men: [{ k: 'bazooka', x: 1500, y: 620 }, { k: 'bazooka', x: 1500, y: 646 }, { k: 'bazooka', x: 1500, y: 672 }, { k: 'bazooka', x: 1526, y: 633 }, { k: 'bazooka', x: 1526, y: 659 }] },
        { name: 'Fort guard', key: 'G', men: [{ k: 'rifle', x: 1640, y: 620 }, { k: 'rifle', x: 1666, y: 620 }, { k: 'rifle', x: 1692, y: 620 }, { k: 'rifle', x: 1640, y: 646 }, { k: 'rifle', x: 1666, y: 646 }, { k: 'rifle', x: 1692, y: 646 }] },
        { name: 'Fort archers', key: 'F', men: [{ k: 'mg', x: 1700, y: 700 }, { k: 'mg', x: 1726, y: 700 }, { k: 'mg', x: 1752, y: 700 }, { k: 'mg', x: 1700, y: 726 }] },
        { name: 'Yard guard', key: 'Y', men: [{ k: 'rifle', x: 1560, y: 520 }, { k: 'rifle', x: 1586, y: 520 }, { k: 'rifle', x: 1612, y: 520 }, { k: 'rifle', x: 1560, y: 546 }, { k: 'rifle', x: 1586, y: 546 }] },
        { name: 'Fort riders', key: 'K', men: [{ k: 'tank', x: 1800, y: 620 }, { k: 'tank', x: 1830, y: 620 }] },
      ],
      props: [{ k: 'peg', x: 770, y: 575, r: 44, a: -14 }, { k: 'tent', x: 110, y: 590, r: 24, a: 0 }, { k: 'tent', x: 120, y: 760, r: 22, a: 0 }, { k: 'field', x: 120, y: 160, r: 85, a: 84 }, { k: 'field', x: 180, y: 1160, r: 85, a: -4 }, { k: 'hay', x: 1540, y: 470, r: 14, a: 10 }, { k: 'hay', x: 1560, y: 860, r: 14, a: 40 }],
      olive: [
        // 0 the fort's own back road, 1 the north, 2 the south: riders come round for whatever stands before the walls
        { when: { k: 'time', t: 110 }, who: { k: 'new', from: 1, men: [{ k: 'rifle', n: 5 }] }, do: { k: 'goal' } },
        { when: { k: 'entered', i: 2, j: 1 }, who: { k: 'new', from: 2, men: [{ k: 'tank', n: 3 }] }, do: { k: 'attack', i: 2, j: 1 }, banner: ['Riders', 'Knights ride for our engines. Pikes, stand by them!'] },
        { when: { k: 'captured', id: 'sawpit' }, who: { k: 'new', from: 2, men: [{ k: 'rifle', n: 6 }] }, do: { k: 'goal' }, banner: ['They want the sawpit', 'Swords from the south.'] },
        { when: { k: 'captured', id: 'quarry' }, who: { k: 'new', from: 1, men: [{ k: 'bazooka', n: 5 }, { k: 'mg', n: 3 }] }, do: { k: 'goal' }, banner: ['They want the quarry', 'Pikes and bows from the north.'] },
        { when: { k: 'captured', id: 'fort' }, who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 7 }, { k: 'mg', n: 4 }] }, do: { k: 'goal' }, banner: ['They want it back', 'The violet host gathers. Hold every place!'] },
        { when: { k: 'after', step: 4, wait: 40 }, who: { k: 'new', from: 1, men: [{ k: 'tank', n: 4 }] }, do: { k: 'goal' } },
        { when: { k: 'after', step: 4, wait: 55 }, who: { k: 'new', from: 2, men: [{ k: 'bazooka', n: 5 }, { k: 'rifle', n: 5 }] }, do: { k: 'goal' }, banner: ['The last charge', 'Everyone they have left is coming.'] },
        { when: { k: 'entered', i: 3, j: 1 }, who: { k: 'new', from: 0, men: [{ k: 'tank', n: 2 }, { k: 'rifle', n: 5 }] }, do: { k: 'attack', i: 3, j: 1 }, banner: ['We are inside', 'They throw in all they have. Hold the breach!'] },
      ],
      anchors: { rally: { x: 240, y: 690 }, rifles1: { x: 320, y: 610 }, rifles2: { x: 320, y: 720 } },
      tape: { x: 60, y: 550, w: 300, h: 230 },
      entries: [{ x: 2055, y: 650 }, { x: 1720, y: 25 }, { x: 1720, y: 1275 }],
      goal: { type: 'hold', survive: 600, road: 0, trucks: 3, need: 2, targets: [] },
      briefing: {
        intro: 'My lord, the violet host has shut itself up in Thornwick, behind a wall of logs. We have brought what opens walls.\n- The ram breaks the gate (D2). It is slow, so walk men beside it.\n- The catapult breaks any wall from afar. The Sawpit (C1) and the Quarry (C3) are good ground for it.\n- Take both and the Fort (D2). Hold them until the last charge is broken.',
        tip: 'Pick the ram or the catapult, then press the wall you want down.',
      },
      medals: { speed: [430, 500], carnage: [2550, 2350, 2000], thrift: [40, 28, 10] },
      reserves: 70,
      powers: ['smoke', 'supply', 'arty', 'napalm', 'air'],
      standardPowers: ['smoke', 'supply', 'arty', 'napalm', 'air'],
      specials: ['mg', 'bazooka', 'tank', 'ram', 'catapult'],
      tier: 'easy',
      roster: [
        { id: 'rifles', start: true },
        { id: 'mg', start: true },
        { id: 'bazooka', start: true },
        { id: 'tank', start: true },
        { id: 'ram', start: true },
        { id: 'catapult', start: true },
      ],
      seeds: { map: 4200, ground: 4200 },
    },
    {
      id: 'c-barleyrun',
      name: 'Barleyrun',
      sub: 'The grain wagons',
      biome: 'desert',
      time: 'noon',
      music: 'greensleeves',
      intel: 'whisk',
      size: { w: 2400, h: 1300 },
      sectors: { xs: [480, 960, 1440, 1920], ys: [400, 860] },
      lines: [
        { k: 'road', w: 20, pts: [{ x: -10, y: 650 }, { x: 200, y: 650 }, { x: 520, y: 620 }, { x: 860, y: 650 }, { x: 1200, y: 690 }, { x: 1560, y: 650 }, { x: 1900, y: 630 }, { x: 2230, y: 650 }, { x: 2410, y: 650 }] },
        { k: 'road', w: 13, pts: [{ x: 200, y: 650 }, { x: 300, y: 430 }, { x: 420, y: 240 }, { x: 760, y: 205 }, { x: 1200, y: 235 }, { x: 1640, y: 200 }, { x: 1960, y: 240 }, { x: 2130, y: 430 }, { x: 2200, y: 640 }] },
        { k: 'road', w: 13, pts: [{ x: 200, y: 650 }, { x: 300, y: 870 }, { x: 430, y: 1060 }, { x: 780, y: 1100 }, { x: 1200, y: 1070 }, { x: 1640, y: 1105 }, { x: 1960, y: 1060 }, { x: 2130, y: 870 }, { x: 2200, y: 650 }] },
        { k: 'road', w: 13, pts: [{ x: 960, y: 215 }, { x: 985, y: 420 }, { x: 960, y: 655 }, { x: 985, y: 880 }, { x: 960, y: 1090 }] },
        { k: 'road', w: 13, pts: [{ x: 1560, y: 205 }, { x: 1585, y: 420 }, { x: 1560, y: 650 }, { x: 1585, y: 880 }, { x: 1560, y: 1100 }] },
      ],
      areas: [
        // between the north lane and the road, with a cut through at each third
        { k: 'wood', pts: [{ x: 420, y: 348 }, { x: 587, y: 334 }, { x: 730, y: 339 }, { x: 884, y: 347 }, { x: 869, y: 519 }, { x: 739, y: 528 }, { x: 587, y: 518 }, { x: 428, y: 535 }] },
        { k: 'wood', pts: [{ x: 1083, y: 351 }, { x: 1263, y: 330 }, { x: 1489, y: 346 }, { x: 1485, y: 555 }, { x: 1278, y: 563 }, { x: 1072, y: 552 }] },
        { k: 'wood', pts: [{ x: 1663, y: 331 }, { x: 1836, y: 332 }, { x: 2014, y: 320 }, { x: 1996, y: 528 }, { x: 1833, y: 514 }, { x: 1684, y: 519 }] },
        // between the road and the south lane
        { k: 'wood', pts: [{ x: 423, y: 750 }, { x: 577, y: 752 }, { x: 718, y: 758 }, { x: 892, y: 767 }, { x: 887, y: 963 }, { x: 731, y: 965 }, { x: 571, y: 961 }, { x: 422, y: 980 }] },
        { k: 'wood', pts: [{ x: 1073, y: 816 }, { x: 1283, y: 821 }, { x: 1487, y: 820 }, { x: 1467, y: 959 }, { x: 1287, y: 964 }, { x: 1081, y: 951 }] },
        { k: 'wood', pts: [{ x: 1678, y: 768 }, { x: 1840, y: 754 }, { x: 1996, y: 764 }, { x: 2009, y: 966 }, { x: 1836, y: 966 }, { x: 1664, y: 967 }] },
        // along the edges
        { k: 'wood', pts: [{ x: 415, y: -18 }, { x: 584, y: -20 }, { x: 741, y: -13 }, { x: 888, y: -10 }, { x: 887, y: 73 }, { x: 728, y: 65 }, { x: 578, y: 83 }, { x: 409, y: 68 }] },
        { k: 'wood', pts: [{ x: 1032, y: 1 }, { x: 1183, y: -5 }, { x: 1335, y: -16 }, { x: 1514, y: -17 }, { x: 1504, y: 79 }, { x: 1345, y: 80 }, { x: 1185, y: 88 }, { x: 1029, y: 74 }] },
        { k: 'wood', pts: [{ x: 1639, y: -13 }, { x: 1783, y: -1 }, { x: 1933, y: -10 }, { x: 2111, y: -20 }, { x: 2102, y: 73 }, { x: 1934, y: 67 }, { x: 1799, y: 69 }, { x: 1646, y: 62 }] },
        { k: 'wood', pts: [{ x: 422, y: 1223 }, { x: 582, y: 1218 }, { x: 749, y: 1233 }, { x: 904, y: 1217 }, { x: 901, y: 1306 }, { x: 733, y: 1321 }, { x: 594, y: 1299 }, { x: 430, y: 1312 }] },
        { k: 'wood', pts: [{ x: 1039, y: 1221 }, { x: 1205, y: 1219 }, { x: 1347, y: 1222 }, { x: 1491, y: 1220 }, { x: 1504, y: 1317 }, { x: 1335, y: 1305 }, { x: 1182, y: 1317 }, { x: 1045, y: 1299 }] },
        { k: 'wood', pts: [{ x: 1639, y: 1229 }, { x: 1798, y: 1216 }, { x: 1933, y: 1222 }, { x: 2094, y: 1232 }, { x: 2105, y: 1312 }, { x: 1948, y: 1314 }, { x: 1783, y: 1309 }, { x: 1631, y: 1320 }] },
      ],
      crossings: [],
      obstacles: [
        // the barley farm the wagons leave from
        { k: 'bld', x: 60, y: 480, w: 96, h: 60 }, { k: 'bld', x: 70, y: 790, w: 74, h: 54 },
        // the crossroads inn, and the gates of the hall
        { k: 'bld', x: 1010, y: 560, w: 74, h: 50 }, { k: 'bags', x: 1040, y: 740, w: 60, h: 10 }, { k: 'bags', x: 905, y: 560, w: 10, h: 50 },
        { k: 'bld', x: 2280, y: 500, w: 92, h: 64 }, { k: 'bld', x: 2280, y: 740, w: 92, h: 64 }, { k: 'bags', x: 2090, y: 560, w: 10, h: 60 }, { k: 'bags', x: 2090, y: 690, w: 10, h: 60 },
        // north and south lanes
        { k: 'bld', x: 1240, y: 120, w: 70, h: 46 }, { k: 'bags', x: 1150, y: 250, w: 10, h: 60 }, { k: 'bld', x: 1260, y: 1130, w: 66, h: 48 }, { k: 'bags', x: 1150, y: 1035, w: 10, h: 60 },
        { k: 'scrub', x: 640, y: 150, r: 26 }, { k: 'scrub', x: 660, y: 1160, r: 28 }, { k: 'scrub', x: 1340, y: 270, r: 26 }, { k: 'scrub', x: 1780, y: 150, r: 28 }, { k: 'scrub', x: 1760, y: 1160, r: 26 }, { k: 'scrub', x: 310, y: 250, r: 30 }, { k: 'scrub', x: 300, y: 1080, r: 30 }, { k: 'scrub', x: 2250, y: 250, r: 34 }, { k: 'scrub', x: 2260, y: 1050, r: 34 },
        { k: 'rock', x: 700, y: 720, r: 18 }, { k: 'rock', x: 1300, y: 600, r: 20 }, { k: 'rock', x: 1790, y: 720, r: 18 },
      ],
      points: [
        { id: 'start', name: 'Barley farm', x: 200, y: 650, r: 65, owner: 'khaki', base: true },
        { id: 'inn', name: 'Inn', x: 975, y: 665, r: 80, owner: 'olive' },
        { id: 'hall', name: 'Hall road', x: 2160, y: 645, r: 85, owner: 'olive' },
      ],
      garrisons: [
        { name: 'Inn guard', key: 'G', men: [{ k: 'rifle', x: 950, y: 620 }, { k: 'rifle', x: 976, y: 620 }, { k: 'rifle', x: 1002, y: 620 }, { k: 'rifle', x: 950, y: 646 }, { k: 'rifle', x: 976, y: 646 }] },
        { name: 'Inn archers', key: 'A', men: [{ k: 'mg', x: 1020, y: 650 }, { k: 'mg', x: 1046, y: 650 }, { k: 'mg', x: 1072, y: 650 }] },
        { name: 'North raiders', key: 'N', men: [{ k: 'horse', x: 1180, y: 190 }, { k: 'horse', x: 1206, y: 190 }, { k: 'horse', x: 1232, y: 190 }], route: [{ x: 1200, y: 230 }, { x: 1560, y: 210 }, { x: 1570, y: 420 }, { x: 1560, y: 210 }] },
        { name: 'North bows', key: 'B', men: [{ k: 'mg', x: 1240, y: 215 }, { k: 'mg', x: 1266, y: 215 }, { k: 'mg', x: 1292, y: 215 }] },
        { name: 'South raiders', key: 'S', men: [{ k: 'horse', x: 1180, y: 1070 }, { k: 'horse', x: 1206, y: 1070 }, { k: 'horse', x: 1232, y: 1070 }], route: [{ x: 1200, y: 1080 }, { x: 970, y: 1080 }, { x: 975, y: 900 }, { x: 970, y: 1080 }] },
        { name: 'South pikes', key: 'P', men: [{ k: 'bazooka', x: 1250, y: 1080 }, { k: 'bazooka', x: 1276, y: 1080 }, { k: 'bazooka', x: 1302, y: 1080 }, { k: 'bazooka', x: 1250, y: 1106 }] },
        { name: 'Cut guard', key: 'C', men: [{ k: 'rifle', x: 1555, y: 620 }, { k: 'rifle', x: 1581, y: 620 }, { k: 'rifle', x: 1607, y: 620 }, { k: 'rifle', x: 1555, y: 646 }, { k: 'rifle', x: 1581, y: 646 }] },
        { name: 'Hall pikes', key: 'I', men: [{ k: 'bazooka', x: 2130, y: 600 }, { k: 'bazooka', x: 2156, y: 600 }, { k: 'bazooka', x: 2182, y: 600 }, { k: 'bazooka', x: 2130, y: 626 }] },
        { name: 'Hall guard', key: 'H', men: [{ k: 'rifle', x: 2150, y: 660 }, { k: 'rifle', x: 2176, y: 660 }, { k: 'rifle', x: 2202, y: 660 }, { k: 'rifle', x: 2150, y: 686 }, { k: 'rifle', x: 2176, y: 686 }, { k: 'rifle', x: 2202, y: 686 }] },
        { name: 'Hall archers', key: 'R', men: [{ k: 'mg', x: 2220, y: 620 }, { k: 'mg', x: 2246, y: 620 }, { k: 'mg', x: 2272, y: 620 }, { k: 'mg', x: 2220, y: 646 }] },
      ],
      props: [{ k: 'field', x: 100, y: 200, r: 90, a: 86 }, { k: 'field', x: 230, y: 1200, r: 90, a: -4 }, { k: 'field', x: 610, y: 260, r: 70, a: 3 }, { k: 'field', x: 640, y: 1060, r: 70, a: -5 }, { k: 'field', x: 1400, y: 1040, r: 60, a: 6 }, { k: 'field', x: 2270, y: 130, r: 90, a: -5 }, { k: 'field', x: 2280, y: 1180, r: 90, a: 4 }, { k: 'hay', x: 170, y: 560, r: 15, a: 0 }, { k: 'hay', x: 60, y: 720, r: 14, a: 30 }, { k: 'hay', x: 200, y: 780, r: 15, a: 50 }, { k: 'cart', x: 90, y: 590, r: 17, a: 20 }, { k: 'fence', x: 330, y: 560, r: 46, a: 8 }, { k: 'fence', x: 330, y: 745, r: 46, a: -8 }, { k: 'banner', x: 2110, y: 540, r: 20, a: 0 }, { k: 'whisk', x: 1390, y: 150, r: 34, a: 24 }],
      olive: [
        // 0 the hall road's far end, 1 north, 2 south: everything comes for the wagons
        { when: { k: 'time', t: 70 }, who: { k: 'new', from: 1, men: [{ k: 'horse', n: 4 }] }, do: { k: 'goal' }, banner: ['Raiders', 'Light horse from the north lane. Guard the wagons!'] },
        { when: { k: 'entered', i: 1, j: 1 }, who: { k: 'new', from: 2, men: [{ k: 'rifle', n: 6 }] }, do: { k: 'goal' }, banner: ['From the trees', 'Swords from the south. They want the grain.'] },
        { when: { k: 'captured', id: 'inn' }, who: { k: 'new', from: 1, men: [{ k: 'tank', n: 3 }] }, do: { k: 'goal' }, banner: ['Riders', 'Knights in the north lane. Pikes forward!'] },
        { when: { k: 'after', step: 2, wait: 35 }, who: { k: 'new', from: 2, men: [{ k: 'horse', n: 4 }, { k: 'mg', n: 3 }] }, do: { k: 'goal' } },
        { when: { k: 'entered', i: 2, j: 1 }, who: { k: 'new', from: 2, men: [{ k: 'bazooka', n: 5 }, { k: 'mg', n: 3 }] }, do: { k: 'goal' } },
        { when: { k: 'entered', i: 3, j: 1 }, who: { k: 'new', from: 1, men: [{ k: 'horse', n: 5 }] }, do: { k: 'goal' }, banner: ['Raiders', 'Light horse again, my lord. Fast ones.'] },
        { when: { k: 'after', step: 5, wait: 30 }, who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 7 }] }, do: { k: 'goal' } },
        { when: { k: 'captured', id: 'hall' }, who: { k: 'new', from: 1, men: [{ k: 'tank', n: 3 }, { k: 'rifle', n: 5 }] }, do: { k: 'goal' }, banner: ['The last of them', 'They throw in everyone. Bring the wagons home!'] },
      ],
      anchors: { rally: { x: 230, y: 690 }, rifles1: { x: 330, y: 610 }, rifles2: { x: 330, y: 700 } },
      tape: { x: 40, y: 545, w: 310, h: 220 },
      entries: [{ x: 2375, y: 650 }, { x: 1560, y: 25 }, { x: 1560, y: 1275 }],
      goal: { type: 'escort', survive: 600, road: 0, trucks: 4, need: 2, targets: [], speed: 9 },
      briefing: {
        intro: 'My lord, the barley is cut and four wagons stand loaded. The people of Harrow Hall have eaten their last sack. Let us bring them bread.\n- Bring at least two wagons down the high road to the Hall road (E2).\n- They roll only with your men beside them and no enemy in sight.\n- Raiders wait in the lanes on both sides. Clear the lanes ahead of the wagons, not beside them.',
        tip: 'Light horse are fast but thinly clad. Swords and pikes stop them.',
      },
      medals: { speed: [380, 440], carnage: [2150, 2000, 1650], thrift: [54, 44, 25] },
      reserves: 70,
      powers: ['smoke', 'supply', 'arty', 'napalm', 'air'],
      standardPowers: ['smoke', 'supply', 'arty', 'napalm', 'air'],
      specials: ['mg', 'bazooka', 'tank', 'horse'],
      tier: 'medium',
      roster: [
        { id: 'rifles', start: true },
        { id: 'rifles', start: true },
        { id: 'mg', start: true },
        { id: 'bazooka', start: true },
        { id: 'horse', start: true },
        { id: 'tank' },
      ],
      seeds: { map: 4300, ground: 4300 },
    },
    {
      id: 'c-harrow',
      name: 'Harrow Hall',
      sub: 'Our own walls',
      biome: 'desert',
      time: 'dusk',
      music: 'passion',
      intel: 'bottlecap',
      size: { w: 2100, h: 1300 },
      sectors: { xs: [420, 900, 1360, 1740], ys: [360, 940] },
      lines: [
        { k: 'road', w: 20, pts: [{ x: -10, y: 655 }, { x: 420, y: 655 }, { x: 900, y: 655 }, { x: 1240, y: 652 }, { x: 1560, y: 640 }, { x: 1860, y: 660 }, { x: 2110, y: 650 }] },
        { k: 'road', w: 13, pts: [{ x: 900, y: 655 }, { x: 902, y: 380 }, { x: 900, y: 200 }, { x: 1300, y: 190 }, { x: 1700, y: 215 }, { x: 1760, y: -10 }] },
        { k: 'road', w: 13, pts: [{ x: 900, y: 655 }, { x: 902, y: 935 }, { x: 900, y: 1100 }, { x: 1300, y: 1115 }, { x: 1700, y: 1090 }, { x: 1760, y: 1310 }] },
        { k: 'road', w: 13, pts: [{ x: 1560, y: 640 }, { x: 1540, y: 420 }, { x: 1560, y: 200 }] },
        { k: 'road', w: 13, pts: [{ x: 1560, y: 640 }, { x: 1540, y: 880 }, { x: 1560, y: 1105 }] },
      ],
      areas: [
        { k: 'wood', pts: [{ x: 1321, y: 305 }, { x: 1409, y: 299 }, { x: 1472, y: 307 }, { x: 1489, y: 420 }, { x: 1480, y: 534 }, { x: 1391, y: 537 }, { x: 1332, y: 530 }, { x: 1338, y: 414 }] },
        { k: 'wood', pts: [{ x: 1343, y: 761 }, { x: 1392, y: 782 }, { x: 1471, y: 761 }, { x: 1484, y: 881 }, { x: 1491, y: 994 }, { x: 1418, y: 996 }, { x: 1333, y: 1010 }, { x: 1335, y: 895 }] },
        { k: 'wood', pts: [{ x: 1642, y: 321 }, { x: 1756, y: 300 }, { x: 1863, y: 308 }, { x: 1861, y: 416 }, { x: 1851, y: 539 }, { x: 1737, y: 539 }, { x: 1617, y: 530 }, { x: 1636, y: 423 }] },
        { k: 'wood', pts: [{ x: 1636, y: 778 }, { x: 1736, y: 782 }, { x: 1851, y: 774 }, { x: 1849, y: 996 }, { x: 1735, y: 995 }, { x: 1636, y: 996 }] },
        { k: 'wood', pts: [{ x: 997, y: 0 }, { x: 1160, y: -17 }, { x: 1310, y: -7 }, { x: 1437, y: 1 }, { x: 1593, y: -15 }, { x: 1598, y: 82 }, { x: 1439, y: 84 }, { x: 1309, y: 80 }, { x: 1158, y: 83 }, { x: 1009, y: 72 }] },
        { k: 'wood', pts: [{ x: 1007, y: 1208 }, { x: 1142, y: 1217 }, { x: 1288, y: 1222 }, { x: 1457, y: 1204 }, { x: 1605, y: 1215 }, { x: 1604, y: 1321 }, { x: 1464, y: 1308 }, { x: 1310, y: 1317 }, { x: 1163, y: 1299 }, { x: 1012, y: 1303 }] },
        { k: 'wood', pts: [{ x: -6, y: -5 }, { x: 193, y: -17 }, { x: 358, y: -2 }, { x: 555, y: -13 }, { x: 569, y: 112 }, { x: 571, y: 250 }, { x: 358, y: 260 }, { x: 182, y: 240 }, { x: -1, y: 257 }, { x: -3, y: 124 }] },
        { k: 'wood', pts: [{ x: -21, y: 1051 }, { x: 183, y: 1052 }, { x: 360, y: 1059 }, { x: 558, y: 1053 }, { x: 557, y: 1193 }, { x: 550, y: 1303 }, { x: 357, y: 1304 }, { x: 169, y: 1322 }, { x: -15, y: 1322 }, { x: -20, y: 1195 }] },
        { k: 'wood', pts: [{ x: -9, y: 246 }, { x: 170, y: 245 }, { x: 330, y: 246 }, { x: 328, y: 416 }, { x: 319, y: 559 }, { x: 152, y: 556 }, { x: 4, y: 556 }, { x: -7, y: 403 }] },
        { k: 'wood', pts: [{ x: -9, y: 745 }, { x: 147, y: 754 }, { x: 322, y: 744 }, { x: 327, y: 908 }, { x: 344, y: 1059 }, { x: 174, y: 1072 }, { x: -17, y: 1050 }, { x: -20, y: 913 }] },
        { k: 'wood', pts: [{ x: 1916, y: -19 }, { x: 2017, y: -6 }, { x: 2100, y: -19 }, { x: 2102, y: 160 }, { x: 2100, y: 322 }, { x: 2115, y: 471 }, { x: 2021, y: 479 }, { x: 1928, y: 492 }, { x: 1919, y: 305 }, { x: 1942, y: 151 }] },
        { k: 'wood', pts: [{ x: 1918, y: 813 }, { x: 2014, y: 830 }, { x: 2110, y: 825 }, { x: 2099, y: 984 }, { x: 2120, y: 1147 }, { x: 2122, y: 1319 }, { x: 2016, y: 1298 }, { x: 1937, y: 1301 }, { x: 1916, y: 1152 }, { x: 1940, y: 991 }] },
      ],
      crossings: [],
      obstacles: [
        // our own fort, with a gate in every wall but the west one. Our men walk through; theirs have to break in
        { k: 'palisade', x: 560, y: 376, w: 300, h: 10, own: true },
        { k: 'palisade', x: 860, y: 375, w: 84, h: 12, gate: true, own: true },
        { k: 'palisade', x: 944, y: 376, w: 296, h: 10, own: true },
        { k: 'palisade', x: 560, y: 924, w: 300, h: 10, own: true },
        { k: 'palisade', x: 860, y: 923, w: 84, h: 12, gate: true, own: true },
        { k: 'palisade', x: 944, y: 924, w: 296, h: 10, own: true },
        { k: 'palisade', x: 1230, y: 386, w: 10, h: 224, own: true },
        { k: 'palisade', x: 1229, y: 610, w: 12, h: 84, gate: true, own: true },
        { k: 'palisade', x: 1230, y: 694, w: 10, h: 230, own: true },
        { k: 'palisade', x: 560, y: 386, w: 10, h: 538, own: true },
        // towers for our archers: empty until somebody goes up
        { k: 'pill', x: 1180, y: 545, w: 42, h: 32, crew: 'mg', own: true },
        { k: 'pill', x: 1180, y: 722, w: 42, h: 32, crew: 'mg', own: true },
        { k: 'pill', x: 800, y: 400, w: 42, h: 32, crew: 'mg', own: true },
        { k: 'pill', x: 962, y: 400, w: 42, h: 32, crew: 'mg', own: true },
        { k: 'pill', x: 800, y: 884, w: 42, h: 32, crew: 'mg', own: true },
        { k: 'pill', x: 962, y: 884, w: 42, h: 32, crew: 'mg', own: true },
        // the hall itself
        { k: 'bld', x: 640, y: 560, w: 130, h: 70 }, { k: 'bld', x: 650, y: 760, w: 70, h: 54 }, { k: 'bld', x: 1050, y: 800, w: 70, h: 50 }, { k: 'bld', x: 1050, y: 450, w: 66, h: 50 },
        { k: 'scrub', x: 700, y: 270, r: 28 }, { k: 'scrub', x: 680, y: 1040, r: 28 }, { k: 'scrub', x: 1110, y: 270, r: 26 }, { k: 'scrub', x: 1120, y: 1020, r: 26 }, { k: 'rock', x: 1400, y: 610, r: 20 }, { k: 'rock', x: 1720, y: 600, r: 18 }, { k: 'rock', x: 1180, y: 160, r: 20 }, { k: 'rock', x: 1190, y: 1140, r: 20 },
      ],
      points: [
        { id: 'start', name: 'Hall', x: 880, y: 655, r: 75, owner: 'khaki', base: true },
      ],
      garrisons: [
        { name: 'Far guard', key: 'G', men: [{ k: 'rifle', x: 1800, y: 630 }, { k: 'rifle', x: 1826, y: 630 }, { k: 'rifle', x: 1852, y: 630 }, { k: 'rifle', x: 1800, y: 656 }, { k: 'rifle', x: 1826, y: 656 }] },
        { name: 'North watch', key: 'N', men: [{ k: 'mg', x: 1540, y: 180 }, { k: 'mg', x: 1566, y: 180 }, { k: 'mg', x: 1592, y: 180 }] },
        { name: 'South watch', key: 'S', men: [{ k: 'bazooka', x: 1540, y: 1090 }, { k: 'bazooka', x: 1566, y: 1090 }, { k: 'bazooka', x: 1592, y: 1090 }, { k: 'bazooka', x: 1540, y: 1116 }] },
      ],
      props: [{ k: 'banner', x: 830, y: 610, r: 20, a: 0 }, { k: 'banner', x: 935, y: 610, r: 20, a: 0 }, { k: 'cart', x: 620, y: 700, r: 17, a: 0 }, { k: 'cart', x: 620, y: 850, r: 17, a: 12 }, { k: 'hay', x: 1010, y: 880, r: 14, a: 0 }, { k: 'hay', x: 1130, y: 420, r: 14, a: 40 }, { k: 'field', x: 740, y: 180, r: 70, a: 4 }, { k: 'field', x: 740, y: 1140, r: 70, a: -4 }, { k: 'field', x: 1690, y: 660, r: 50, a: 3 }, { k: 'bottlecap', x: 1290, y: 1160, r: 24, a: 0 }],
      olive: [
        // 0 the east road, 1 the north, 2 the south. Rams and catapults come with every rush: ride out and wreck them
        { when: { k: 'time', t: 25 }, who: { k: 'new', from: 0, men: [{ k: 'ram', n: 1 }] }, do: { k: 'goal' }, banner: ['The siege', 'They bring a ram up the east road. Ride out and wreck it!'] },
        { when: { k: 'time', t: 28 }, who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 6 }, { k: 'mg', n: 3 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 85 }, who: { k: 'new', from: 1, men: [{ k: 'catapult', n: 1 }] }, do: { k: 'goal' }, banner: ['Stones', 'A catapult in the north lane, my lord. It must not reach the wall.'] },
        { when: { k: 'time', t: 88 }, who: { k: 'new', from: 1, men: [{ k: 'bazooka', n: 4 }, { k: 'rifle', n: 5 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 150 }, who: { k: 'new', from: 2, men: [{ k: 'ram', n: 1 }] }, do: { k: 'goal' }, banner: ['From the south', 'Another ram, my lord, and knights with it.'] },
        { when: { k: 'time', t: 152 }, who: { k: 'new', from: 2, men: [{ k: 'tank', n: 3 }, { k: 'rifle', n: 5 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 205 }, who: { k: 'new', from: 0, men: [{ k: 'catapult', n: 1 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 208 }, who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 8 }, { k: 'mg', n: 5 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 262 }, who: { k: 'new', from: 1, men: [{ k: 'ram', n: 1 }] }, do: { k: 'goal' }, banner: ['Both sides', 'They come from the north and the south at once!'] },
        { when: { k: 'time', t: 264 }, who: { k: 'new', from: 1, men: [{ k: 'rifle', n: 7 }, { k: 'horse', n: 3 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 270 }, who: { k: 'new', from: 2, men: [{ k: 'catapult', n: 1 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 272 }, who: { k: 'new', from: 2, men: [{ k: 'bazooka', n: 6 }, { k: 'mg', n: 3 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 330 }, who: { k: 'new', from: 0, men: [{ k: 'ram', n: 1 }] }, do: { k: 'goal' }, banner: ['The last push', 'The sun is nearly down, my lord. One more!'] },
        { when: { k: 'time', t: 331 }, who: { k: 'new', from: 1, men: [{ k: 'catapult', n: 1 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 332 }, who: { k: 'new', from: 0, men: [{ k: 'tank', n: 4 }, { k: 'rifle', n: 8 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 345 }, who: { k: 'new', from: 1, men: [{ k: 'mg', n: 5 }, { k: 'rifle', n: 8 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 350 }, who: { k: 'new', from: 2, men: [{ k: 'tank', n: 3 }, { k: 'bazooka', n: 5 }] }, do: { k: 'goal' } },
      ],
      anchors: { rally: { x: 880, y: 700 }, rifles1: { x: 1090, y: 650 }, rifles2: { x: 900, y: 500 } },
      tape: { x: 780, y: 560, w: 200, h: 190 },
      entries: [{ x: 2075, y: 650 }, { x: 1755, y: 25 }, { x: 1755, y: 1275 }],
      goal: { type: 'survive', survive: 420, road: 0, trucks: 3, need: 2, targets: [] },
      briefing: {
        intro: 'My lord, now the wall is ours, and they are the ones who must get over it. Harrow Hall is fed. Hold it until dark.\n- Keep them out of the Hall (C2).\n- Rams go for the gates. Catapults break the wall from afar.\n- Our own men can walk out through our gates. Ride out and wreck the engines before they reach the wall.',
        tip: 'Light horse wreck a ram or a catapult faster than anyone. Archers can stand on the towers.',
      },
      medals: { speed: [425, 450], carnage: [2510, 2400, 2000], thrift: [50, 40, 20] },
      reserves: 70,
      powers: ['smoke', 'supply', 'arty', 'napalm', 'air'],
      standardPowers: ['smoke', 'supply', 'arty', 'napalm', 'air'],
      specials: ['mg', 'bazooka', 'tank', 'horse'],
      tier: 'medium',
      roster: [
        { id: 'rifles', start: true },
        { id: 'rifles', start: true },
        { id: 'mg', start: true },
        { id: 'mg', start: true },
        { id: 'horse', start: true },
        { id: 'bazooka', start: true },
      ],
      seeds: { map: 4400, ground: 4400 },
    },
  ],
}
