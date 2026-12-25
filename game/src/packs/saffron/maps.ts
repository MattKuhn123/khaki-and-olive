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
      props: [{ k: 'field', x: 120, y: 560, r: 85, a: 84 }, { k: 'field', x: 330, y: 1190, r: 80, a: -8 }, { k: 'field', x: 910, y: 150, r: 70, a: 4 }, { k: 'field', x: 1230, y: 250, r: 70, a: -4 }, { k: 'field', x: 1890, y: 760, r: 85, a: 80 }, { k: 'field', x: 740, y: 1140, r: 70, a: 3 }, { k: 'field', x: 1800, y: 1180, r: 95, a: -6 }, { k: 'hay', x: 820, y: 130, r: 15, a: 0 }, { k: 'hay', x: 510, y: 160, r: 14, a: 40 }, { k: 'hay', x: 1310, y: 700, r: 13, a: 0 }, { k: 'hay', x: 1640, y: 620, r: 14, a: 20 }, { k: 'tent', x: 130, y: 900, r: 24, a: 0 }, { k: 'tent', x: 330, y: 1040, r: 22, a: 0 }, { k: 'banner', x: 165, y: 1000, r: 20, a: 0 }, { k: 'banner', x: 285, y: 905, r: 20, a: 0 }, { k: 'wheel', x: 1040, y: 580, r: 24, a: 90 }, { k: 'fence', x: 480, y: 270, r: 46, a: 4 }, { k: 'fence', x: 1110, y: 1160, r: 46, a: 2 }, { k: 'fence', x: 1890, y: 640, r: 50, a: 4 }, { k: 'cart', x: 600, y: 275, r: 16, a: 20 }],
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
      medals: { speed: [400, 480], carnage: [1140, 1080, 900], thrift: [30, 18, 6] },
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
      music: 'fortress',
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
      props: [{ k: 'tent', x: 110, y: 590, r: 24, a: 0 }, { k: 'tent', x: 120, y: 760, r: 22, a: 0 }, { k: 'field', x: 120, y: 160, r: 85, a: 84 }, { k: 'field', x: 180, y: 1160, r: 85, a: -4 }, { k: 'hay', x: 1540, y: 470, r: 14, a: 10 }, { k: 'hay', x: 1560, y: 860, r: 14, a: 40 }],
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
      medals: { speed: [340, 430], carnage: [1060, 1000, 850], thrift: [26, 15, 5] },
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
  ],
}
