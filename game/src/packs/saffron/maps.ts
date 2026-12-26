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
export interface Crossing { k: 'ford' | 'bridge'; x: number; y: number; r: number; blow?: boolean; broken?: boolean; sappers?: { at: number[]; from: number }; /** looks only: a stone bridge */ stone?: boolean }
/** Scenery painted into the ground (looks only); the kinds and how they look are in data/props.ts. */
/** A prop's kind: a key of PROPS in data/props.ts (each pack has its own list). */
export type PropKind = string
/** One everyday object: r is its size in map px (half its length for a match or a groove), a its turn in degrees. */
export interface Prop { k: PropKind; x: number; y: number; r: number; a: number }
/** Something khaki has to blow up (the destroy goal). */
export interface TargetSpec { name: string; x: number; y: number }
/** What the radio and the screen say about a map's targets where the usual words don't fit (goal.words; goal.look picks how they are drawn). */
export interface TargetWords { charges: string; burning: string; last: string; gone: string; one: string; many: string; chip: string; won: string; wonText: string }
/** How the map is won.
 *  hold: take every objective, then hold them all until the last wave is beaten.
 *  escort: get `need` of `trucks` trucks down road number `road` (a road line, counted from 0) to its end.
 *    detour: another road the trucks take instead if a bridge on their road goes down (it starts on the
 *    same dots, then goes round). tankAt / tankFrom: an olive tank comes in at wave entry `tankFrom` once
 *    the lead truck is `tankAt` of the way (0 to 1). speed: the trucks' px per second (left out: STATS.convoy.speed).
 *  destroy: blow up every target (blasts, or men standing at one with no olive near).
 *  survive: keep the khaki base for `survive` seconds. */
export interface Goal { type: 'hold' | 'escort' | 'destroy' | 'survive'; survive: number; road: number; trucks: number; need: number; targets: TargetSpec[]; detour?: number; tankAt?: number; tankFrom?: number; speed?: number; look?: 'beacon'; words?: TargetWords }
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
  /** only while this target (by its number in goal.targets) still stands: with it down, the step never comes */
  while?: number
  /** the big headline when it goes (left out: a fresh force gets one picked by the game, others none) */
  banner?: [string, string]
}
/** A light rig (the finale's super weapon): one of the destroy targets (by its number in goal.targets) is a
 *  lens on a turntable. Every `gap` seconds it swings toward the khaki force, glows for `windup` seconds
 *  (the sweep's wedge, its start line and arrows for its turn show on the map), then a burn line sweeps `arc`
 *  degrees over `sweep` seconds. The line reaches `len` px (a cliff face stops it short, so cliffs cast a safe shadow), is `width` px wide and burns khaki only (`dps` damage a second).
 *  It stops for good when the rig is destroyed. */
export interface BeamSpec { target: number; firstAt: number; gap: number; windup: number; sweep: number; arc: number; len: number; width: number; dps: number }
/** A great siege engine at one spot (src/missions/great.ts): from `firstAt` seconds on, every `gap` seconds, it marks the player's
 *  thickest crowd `warn` seconds ahead, then throws. The landing is `r` px wide and does up to `dmg`; what lands rolls on for up
 *  to `roll` px. `wall`: what it does to a fort's wall. until: it stops for good once the player holds this objective. near: it cannot reach closer than this. */
export interface GreatSpec { x: number; y: number; firstAt: number; gap: number; warn: number; r: number; dmg: number; roll: number; wall: number; until?: string; near?: number }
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
  /** a great siege engine that throws at the player's crowds (see GreatSpec); left out: none */
  great?: GreatSpec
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
        { when: { k: 'time', t: 120 }, who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 6 }] }, do: { k: 'goal' } },
        { when: { k: 'captured', id: 'farm' }, who: { k: 'new', from: 1, men: [{ k: 'tank', n: 3 }] }, do: { k: 'goal' }, banner: ['Riders', 'Knights in the north lane. Pikes forward!'] },
        { when: { k: 'captured', id: 'chapel' }, who: { k: 'new', from: 2, men: [{ k: 'bazooka', n: 4 }, { k: 'mg', n: 3 }] }, do: { k: 'goal' }, banner: ['They want the chapel', 'Pikes and bows in the south lane.'] },
        { when: { k: 'captured', id: 'mill' }, who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 5 }, { k: 'mg', n: 3 }] }, do: { k: 'goal' }, banner: ['They want the mill', 'Swords and bows on the high road.'] },
        { when: { k: 'after', step: 3, wait: 40 }, who: { k: 'new', from: 2, men: [{ k: 'tank', n: 2 }] }, do: { k: 'goal' } },
        { when: { k: 'captured', id: 'manor' }, who: { k: 'new', from: 2, men: [{ k: 'rifle', n: 5 }, { k: 'bazooka', n: 3 }] }, do: { k: 'goal' }, banner: ['They want it back', 'The violet host gathers. Hold every place!'] },
        { when: { k: 'after', step: 5, wait: 40 }, who: { k: 'new', from: 1, men: [{ k: 'bazooka', n: 4 }, { k: 'mg', n: 3 }] }, do: { k: 'goal' } },
        { when: { k: 'after', step: 5, wait: 85 }, who: { k: 'new', from: 0, men: [{ k: 'tank', n: 3 }, { k: 'rifle', n: 5 }] }, do: { k: 'goal' }, banner: ['The last charge', 'Everyone they have left is coming.'] },
      ],
      anchors: { rally: { x: 225, y: 985 }, rifles1: { x: 330, y: 890 }, rifles2: { x: 250, y: 860 } },
      tape: { x: 80, y: 850, w: 290, h: 230 },
      entries: [{ x: 1975, y: 500 }, { x: 1720, y: 25 }, { x: 1610, y: 1275 }],
      goal: { type: 'hold', survive: 600, road: 0, trucks: 3, need: 2, targets: [] },
      briefing: {
        intro: 'My lord, the violet host sits in our fields and eats our bread. Millbrook is ours by right. Let us take it back.\n- Three lanes run east: Farm (B1) in the north, Mill (C2) on the road, Chapel (C3) in the south. They meet at the Manor (E2).\n- Take all four.\n- Hold them all until the last charge is broken.',
        tip: 'Archers beat pikes. Pikes beat knights. Knights beat archers. Men-at-arms stand against anyone.',
      },
      medals: { speed: [720, 840], carnage: [1750, 1650, 1400], thrift: [36, 28, 12] },
      reserves: 40,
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
        { when: { k: 'time', t: 170 }, who: { k: 'new', from: 1, men: [{ k: 'rifle', n: 5 }] }, do: { k: 'goal' } },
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
      medals: { speed: [600, 720], carnage: [1950, 1840, 1500], thrift: [42, 32, 12] },
      reserves: 50,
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
        { when: { k: 'time', t: 100 }, who: { k: 'new', from: 1, men: [{ k: 'horse', n: 4 }] }, do: { k: 'goal' }, banner: ['Raiders', 'Light horse from the north lane. Guard the wagons!'] },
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
      medals: { speed: [550, 630], carnage: [1620, 1540, 1250], thrift: [32, 26, 12] },
      reserves: 40,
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
      medals: { speed: [425, 450], carnage: [1550, 1450, 1150], thrift: [40, 32, 15] },
      reserves: 50,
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
    {
      id: 'c-hollowoak',
      name: 'Hollow Oak',
      sub: 'Three clearings',
      biome: 'swamp',
      time: 'sunset',
      music: 'neumark',
      intel: 'strainer',
      size: { w: 2300, h: 1450 },
      sectors: { xs: [420, 860, 1330, 1800], ys: [480, 970] },
      lines: [
        { k: 'road', w: 16, pts: [{ x: -10, y: 730 }, { x: 220, y: 730 }, { x: 560, y: 760 }, { x: 860, y: 700 }, { x: 1130, y: 730 }, { x: 1500, y: 770 }, { x: 1840, y: 700 }, { x: 2310, y: 720 }] },
        { k: 'road', w: 12, pts: [{ x: 560, y: 760 }, { x: 740, y: 520 }, { x: 1000, y: 330 }, { x: 1250, y: 260 }, { x: 1600, y: 240 }, { x: 1900, y: 300 }, { x: 2080, y: 480 }, { x: 2010, y: 700 }] },
        { k: 'road', w: 12, pts: [{ x: 560, y: 760 }, { x: 760, y: 980 }, { x: 1050, y: 1140 }, { x: 1420, y: 1180 }, { x: 1760, y: 1120 }, { x: 2000, y: 960 }, { x: 2010, y: 710 }] },
      ],
      areas: [
        { k: 'wood', pts: [{ x: 300, y: -14 }, { x: 454, y: -14 }, { x: 608, y: -14 }, { x: 762, y: -14 }, { x: 915, y: -14 }, { x: 1069, y: -14 }, { x: 1223, y: -14 }, { x: 1377, y: -14 }, { x: 1531, y: -14 }, { x: 1685, y: -14 }, { x: 1838, y: -14 }, { x: 1992, y: -14 }, { x: 2146, y: -14 }, { x: 2300, y: -14 }, { x: 2300, y: 54 }, { x: 2146, y: 66 }, { x: 1992, y: 47 }, { x: 1838, y: 89 }, { x: 1685, y: 75 }, { x: 1531, y: 91 }, { x: 1377, y: 66 }, { x: 1223, y: 43 }, { x: 1069, y: 90 }, { x: 915, y: 80 }, { x: 762, y: 91 }, { x: 608, y: 83 }, { x: 454, y: 80 }, { x: 300, y: 74 }] },
        { k: 'wood', pts: [{ x: 300, y: 1464 }, { x: 454, y: 1464 }, { x: 608, y: 1464 }, { x: 762, y: 1464 }, { x: 915, y: 1464 }, { x: 1069, y: 1464 }, { x: 1223, y: 1464 }, { x: 1377, y: 1464 }, { x: 1531, y: 1464 }, { x: 1685, y: 1464 }, { x: 1838, y: 1464 }, { x: 1992, y: 1464 }, { x: 2146, y: 1464 }, { x: 2300, y: 1464 }, { x: 2300, y: 1363 }, { x: 2146, y: 1409 }, { x: 1992, y: 1402 }, { x: 1838, y: 1376 }, { x: 1685, y: 1401 }, { x: 1531, y: 1367 }, { x: 1377, y: 1400 }, { x: 1223, y: 1369 }, { x: 1069, y: 1361 }, { x: 915, y: 1394 }, { x: 762, y: 1397 }, { x: 608, y: 1408 }, { x: 454, y: 1379 }, { x: 300, y: 1380 }] },
        { k: 'wood', pts: [{ x: -14, y: 0 }, { x: -14, y: 143 }, { x: -14, y: 287 }, { x: -14, y: 430 }, { x: 186, y: 430 }, { x: 198, y: 287 }, { x: 112, y: 143 }, { x: 111, y: 0 }] },
        { k: 'wood', pts: [{ x: -14, y: 1030 }, { x: -14, y: 1170 }, { x: -14, y: 1310 }, { x: -14, y: 1450 }, { x: 164, y: 1450 }, { x: 148, y: 1310 }, { x: 196, y: 1170 }, { x: 120, y: 1030 }] },
        { k: 'wood', pts: [{ x: 2314, y: 0 }, { x: 2314, y: 167 }, { x: 2314, y: 333 }, { x: 2314, y: 500 }, { x: 2202, y: 500 }, { x: 2217, y: 333 }, { x: 2203, y: 167 }, { x: 2245, y: 0 }] },
        { k: 'wood', pts: [{ x: 2314, y: 950 }, { x: 2314, y: 1117 }, { x: 2314, y: 1283 }, { x: 2314, y: 1450 }, { x: 2247, y: 1450 }, { x: 2236, y: 1283 }, { x: 2239, y: 1117 }, { x: 2206, y: 950 }] },
        { k: 'wood', pts: [{ x: 949, y: 619 }, { x: 864, y: 639 }, { x: 776, y: 612 }, { x: 769, y: 551 }, { x: 799, y: 491 }, { x: 896, y: 481 }, { x: 976, y: 512 }, { x: 1016, y: 572 }] },
        { k: 'wood', pts: [{ x: 728, y: 909 }, { x: 745, y: 855 }, { x: 816, y: 823 }, { x: 889, y: 848 }, { x: 949, y: 890 }, { x: 905, y: 940 }, { x: 844, y: 977 }, { x: 758, y: 963 }] },
        { k: 'wood', pts: [{ x: 1466, y: 491 }, { x: 1407, y: 547 }, { x: 1315, y: 569 }, { x: 1242, y: 528 }, { x: 1217, y: 471 }, { x: 1257, y: 416 }, { x: 1346, y: 383 }, { x: 1422, y: 429 }] },
        { k: 'wood', pts: [{ x: 1565, y: 879 }, { x: 1679, y: 904 }, { x: 1701, y: 962 }, { x: 1657, y: 1012 }, { x: 1555, y: 1034 }, { x: 1445, y: 1014 }, { x: 1427, y: 958 }, { x: 1454, y: 903 }] },
        { k: 'wood', pts: [{ x: 1737, y: 383 }, { x: 1792, y: 441 }, { x: 1825, y: 510 }, { x: 1750, y: 554 }, { x: 1667, y: 566 }, { x: 1593, y: 525 }, { x: 1576, y: 450 }, { x: 1647, y: 401 }] },
        { k: 'wood', pts: [{ x: 1324, y: 928 }, { x: 1325, y: 972 }, { x: 1281, y: 1005 }, { x: 1214, y: 1007 }, { x: 1166, y: 979 }, { x: 1159, y: 939 }, { x: 1195, y: 900 }, { x: 1271, y: 892 }] },
        { k: 'wood', pts: [{ x: 475, y: 417 }, { x: 390, y: 446 }, { x: 319, y: 397 }, { x: 308, y: 330 }, { x: 362, y: 280 }, { x: 447, y: 262 }, { x: 528, y: 300 }, { x: 533, y: 370 }] },
        { k: 'wood', pts: [{ x: 348, y: 1147 }, { x: 316, y: 1082 }, { x: 391, y: 1041 }, { x: 474, y: 1026 }, { x: 552, y: 1065 }, { x: 542, y: 1133 }, { x: 499, y: 1192 }, { x: 402, y: 1204 }] },
        { k: 'wood', pts: [{ x: 1127, y: 609 }, { x: 1158, y: 605 }, { x: 1187, y: 609 }, { x: 1200, y: 632 }, { x: 1204, y: 659 }, { x: 1177, y: 674 }, { x: 1147, y: 677 }, { x: 1118, y: 664 }, { x: 1111, y: 635 }] },
        { k: 'wood', pts: [{ x: 1939, y: 1226 }, { x: 1968, y: 1232 }, { x: 1982, y: 1255 }, { x: 1973, y: 1279 }, { x: 1948, y: 1294 }, { x: 1919, y: 1285 }, { x: 1906, y: 1263 }, { x: 1911, y: 1237 }] },
        { k: 'wood', pts: [{ x: 725, y: 397 }, { x: 725, y: 434 }, { x: 691, y: 452 }, { x: 654, y: 456 }, { x: 629, y: 432 }, { x: 623, y: 399 }, { x: 654, y: 377 }, { x: 694, y: 370 }] },
        { k: 'wood', pts: [{ x: 1888, y: 902 }, { x: 1855, y: 912 }, { x: 1821, y: 907 }, { x: 1807, y: 879 }, { x: 1821, y: 853 }, { x: 1849, y: 838 }, { x: 1883, y: 845 }, { x: 1901, y: 873 }] },
        { k: 'wood', pts: [{ x: 768, y: 1081 }, { x: 791, y: 1070 }, { x: 818, y: 1076 }, { x: 824, y: 1098 }, { x: 820, y: 1120 }, { x: 795, y: 1132 }, { x: 769, y: 1123 }, { x: 757, y: 1102 }] },
        { k: 'wood', pts: [{ x: 2054, y: 242 }, { x: 2027, y: 255 }, { x: 1998, y: 248 }, { x: 1982, y: 226 }, { x: 1995, y: 203 }, { x: 2017, y: 187 }, { x: 2044, y: 197 }, { x: 2062, y: 216 }] },
        { k: 'wood', pts: [{ x: 521, y: 907 }, { x: 492, y: 914 }, { x: 466, y: 904 }, { x: 452, y: 882 }, { x: 463, y: 857 }, { x: 492, y: 850 }, { x: 517, y: 861 }, { x: 526, y: 882 }] },
        { k: 'wood', pts: [{ x: 2111, y: 1130 }, { x: 2133, y: 1149 }, { x: 2134, y: 1175 }, { x: 2115, y: 1194 }, { x: 2084, y: 1203 }, { x: 2061, y: 1182 }, { x: 2056, y: 1154 }, { x: 2080, y: 1136 }] },
        { k: 'wood', pts: [{ x: 238, y: 566 }, { x: 213, y: 582 }, { x: 183, y: 574 }, { x: 162, y: 555 }, { x: 170, y: 530 }, { x: 194, y: 513 }, { x: 222, y: 521 }, { x: 244, y: 539 }] },
        { k: 'wood', pts: [{ x: 685, y: 184 }, { x: 699, y: 206 }, { x: 685, y: 228 }, { x: 659, y: 237 }, { x: 633, y: 228 }, { x: 617, y: 206 }, { x: 628, y: 180 }, { x: 659, y: 176 }] },
        { k: 'wood', pts: [{ x: 441, y: 615 }, { x: 466, y: 585 }, { x: 508, y: 578 }, { x: 548, y: 596 }, { x: 556, y: 636 }, { x: 524, y: 662 }, { x: 485, y: 669 }, { x: 445, y: 654 }] },
        { k: 'wood', pts: [{ x: 640, y: 1222 }, { x: 671, y: 1237 }, { x: 680, y: 1265 }, { x: 664, y: 1289 }, { x: 634, y: 1297 }, { x: 604, y: 1288 }, { x: 597, y: 1261 }, { x: 606, y: 1232 }] },
        { k: 'wood', pts: [{ x: 962, y: 1219 }, { x: 992, y: 1232 }, { x: 1007, y: 1258 }, { x: 991, y: 1283 }, { x: 962, y: 1293 }, { x: 930, y: 1286 }, { x: 921, y: 1258 }, { x: 931, y: 1232 }] },
        { k: 'wood', pts: [{ x: 903, y: 264 }, { x: 923, y: 289 }, { x: 922, y: 319 }, { x: 895, y: 339 }, { x: 858, y: 337 }, { x: 836, y: 312 }, { x: 841, y: 282 }, { x: 867, y: 260 }] },
        { k: 'wood', pts: [{ x: 2094, y: 627 }, { x: 2104, y: 604 }, { x: 2130, y: 593 }, { x: 2157, y: 603 }, { x: 2168, y: 625 }, { x: 2157, y: 648 }, { x: 2132, y: 657 }, { x: 2104, y: 650 }] },
        { k: 'wood', pts: [{ x: 1865, y: 231 }, { x: 1838, y: 234 }, { x: 1817, y: 219 }, { x: 1816, y: 197 }, { x: 1831, y: 178 }, { x: 1857, y: 179 }, { x: 1882, y: 189 }, { x: 1880, y: 213 }] },
        { k: 'wood', pts: [{ x: 1634, y: 1230 }, { x: 1669, y: 1218 }, { x: 1694, y: 1242 }, { x: 1703, y: 1271 }, { x: 1683, y: 1300 }, { x: 1645, y: 1298 }, { x: 1614, y: 1282 }, { x: 1614, y: 1252 }] },
      ],
      crossings: [],
      obstacles: [
        { k: 'scrub', x: 1052, y: 856, r: 30 }, { k: 'scrub', x: 1025, y: 858, r: 27 }, { k: 'scrub', x: 989, y: 833, r: 29 }, { k: 'scrub', x: 1054, y: 895, r: 32 }, { k: 'scrub', x: 1000, y: 848, r: 25 }, { k: 'scrub', x: 975, y: 882, r: 34 },
        { k: 'scrub', x: 1315, y: 662, r: 33 }, { k: 'scrub', x: 1351, y: 653, r: 33 }, { k: 'scrub', x: 1315, y: 656, r: 27 }, { k: 'scrub', x: 1328, y: 661, r: 32 }, { k: 'scrub', x: 1307, y: 674, r: 32 }, { k: 'scrub', x: 1339, y: 602, r: 31 },
        { k: 'scrub', x: 1033, y: 473, r: 30 }, { k: 'scrub', x: 1095, y: 471, r: 34 }, { k: 'scrub', x: 1043, y: 471, r: 33 }, { k: 'scrub', x: 1096, y: 448, r: 34 }, { k: 'scrub', x: 1101, y: 475, r: 36 }, { k: 'scrub', x: 1110, y: 461, r: 30 },
        { k: 'scrub', x: 1440, y: 388, r: 35 }, { k: 'scrub', x: 1477, y: 376, r: 33 }, { k: 'scrub', x: 1508, y: 332, r: 33 }, { k: 'scrub', x: 1490, y: 374, r: 29 }, { k: 'scrub', x: 1495, y: 383, r: 32 }, { k: 'scrub', x: 1506, y: 320, r: 26 },
        { k: 'scrub', x: 1224, y: 1072, r: 27 }, { k: 'scrub', x: 1250, y: 1070, r: 25 }, { k: 'scrub', x: 1227, y: 1039, r: 25 }, { k: 'scrub', x: 1190, y: 1046, r: 26 }, { k: 'scrub', x: 1196, y: 1024, r: 30 }, { k: 'scrub', x: 1217, y: 1069, r: 31 },
        { k: 'scrub', x: 1619, y: 1094, r: 24 }, { k: 'scrub', x: 1639, y: 1041, r: 29 }, { k: 'scrub', x: 1604, y: 1088, r: 28 }, { k: 'scrub', x: 1594, y: 1070, r: 25 }, { k: 'scrub', x: 1655, y: 1047, r: 31 }, { k: 'scrub', x: 1705, y: 1087, r: 29 },
        { k: 'scrub', x: 1594, y: 651, r: 28 }, { k: 'scrub', x: 1521, y: 647, r: 31 }, { k: 'scrub', x: 1610, y: 676, r: 31 }, { k: 'scrub', x: 1544, y: 670, r: 24 }, { k: 'scrub', x: 1517, y: 645, r: 31 },
        { k: 'scrub', x: 668, y: 648, r: 35 }, { k: 'scrub', x: 689, y: 636, r: 27 }, { k: 'scrub', x: 681, y: 670, r: 29 }, { k: 'scrub', x: 742, y: 666, r: 31 },
        { k: 'scrub', x: 1876, y: 574, r: 30 }, { k: 'scrub', x: 1892, y: 527, r: 36 }, { k: 'scrub', x: 1899, y: 525, r: 30 }, { k: 'scrub', x: 1862, y: 549, r: 29 }, { k: 'scrub', x: 1879, y: 560, r: 34 },
        { k: 'bld', x: 1190, y: 160, w: 62, h: 44 }, { k: 'rock', x: 1330, y: 1240, r: 20 }, { k: 'rock', x: 610, y: 860, r: 18 }, { k: 'rock', x: 1760, y: 800, r: 22 },
      ],
      points: [
        { id: 'start', name: 'Camp', x: 200, y: 730, r: 65, owner: 'khaki', base: true },
        { id: 'pit', name: 'Charcoal pit', x: 1240, y: 280, r: 82, owner: 'olive' },
        { id: 'oak', name: 'Hollow Oak', x: 1130, y: 745, r: 85, owner: 'olive' },
        { id: 'lawn', name: 'Deer lawn', x: 1420, y: 1165, r: 82, owner: 'olive' },
      ],
      garrisons: [
        { name: 'Oak guard', key: 'O', men: [{ k: 'rifle', x: 1090, y: 740 }, { k: 'rifle', x: 1116, y: 740 }, { k: 'rifle', x: 1142, y: 740 }, { k: 'rifle', x: 1168, y: 740 }, { k: 'rifle', x: 1194, y: 740 }, { k: 'rifle', x: 1220, y: 740 }] },
        { name: 'Oak archers', key: 'B', men: [{ k: 'mg', x: 1200, y: 720 }, { k: 'mg', x: 1226, y: 720 }, { k: 'mg', x: 1252, y: 720 }, { k: 'mg', x: 1278, y: 720 }] },
        { name: 'Pit pikes', key: 'P', men: [{ k: 'bazooka', x: 1200, y: 270 }, { k: 'bazooka', x: 1226, y: 270 }, { k: 'bazooka', x: 1252, y: 270 }, { k: 'bazooka', x: 1278, y: 270 }, { k: 'bazooka', x: 1304, y: 270 }] },
        { name: 'Pit archers', key: 'A', men: [{ k: 'mg', x: 1300, y: 250 }, { k: 'mg', x: 1326, y: 250 }, { k: 'mg', x: 1352, y: 250 }, { k: 'mg', x: 1378, y: 250 }] },
        { name: 'Lawn riders', key: 'L', men: [{ k: 'tank', x: 1430, y: 1150 }, { k: 'tank', x: 1464, y: 1150 }, { k: 'tank', x: 1498, y: 1150 }] },
        { name: 'Lawn guard', key: 'G', men: [{ k: 'rifle', x: 1370, y: 1180 }, { k: 'rifle', x: 1396, y: 1180 }, { k: 'rifle', x: 1422, y: 1180 }, { k: 'rifle', x: 1448, y: 1180 }, { k: 'rifle', x: 1474, y: 1180 }] },
        { name: 'Forest watch', key: 'W', men: [{ k: 'rifle', x: 900, y: 740 }, { k: 'rifle', x: 926, y: 740 }, { k: 'rifle', x: 952, y: 740 }, { k: 'rifle', x: 978, y: 740 }], route: [{ x: 900, y: 740 }, { x: 1000, y: 360 }, { x: 900, y: 740 }, { x: 960, y: 1080 }] },
      ],
      props: [{ k: 'oak', x: 1160, y: 640, r: 70, a: 0 }, { k: 'strainer', x: 760, y: 330, r: 40, a: 24 }, { k: 'logs', x: 1330, y: 200, r: 26, a: 8 }, { k: 'logs', x: 1090, y: 200, r: 24, a: -16 }, { k: 'stump', x: 1400, y: 320, r: 13, a: 0 }, { k: 'stump', x: 1150, y: 340, r: 12, a: 0 }, { k: 'stump', x: 1010, y: 790, r: 14, a: 0 }, { k: 'toadstools', x: 1500, y: 1230, r: 14, a: 0 }, { k: 'toadstools', x: 820, y: 640, r: 13, a: 30 }, { k: 'tent', x: 110, y: 650, r: 24, a: 0 }, { k: 'tent', x: 120, y: 820, r: 22, a: 0 }, { k: 'banner', x: 290, y: 650, r: 20, a: 0 }, { k: 'toadstools', x: 1300, y: 820, r: 13, a: 60 }],
      olive: [
        { when: { k: 'time', t: 130 }, who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 6 }] }, do: { k: 'goal' }, banner: ['Footsteps', 'Swords on the forest road, my lord. Nobody sees into the thickets. Wait there!'] },
        { when: { k: 'captured', id: 'oak' }, who: { k: 'new', from: 0, men: [{ k: 'bazooka', n: 5 }, { k: 'mg', n: 4 }] }, do: { k: 'goal' }, banner: ['They want the oak', 'Pikes and bows from the east. Let them come close.'] },
        { when: { k: 'captured', id: 'pit' }, who: { k: 'new', from: 1, men: [{ k: 'tank', n: 4 }] }, do: { k: 'goal' }, banner: ['Riders', 'Knights on the north road. Hide the pikes beside it!'] },
        { when: { k: 'captured', id: 'lawn' }, who: { k: 'new', from: 2, men: [{ k: 'rifle', n: 7 }, { k: 'mg', n: 3 }] }, do: { k: 'goal' }, banner: ['They want the lawn', 'Swords and bows from the south.'] },
        { when: { k: 'after', step: 1, wait: 75 }, who: { k: 'new', from: 1, men: [{ k: 'rifle', n: 6 }, { k: 'horse', n: 4 }] }, do: { k: 'goal' } },
        { when: { k: 'after', step: 3, wait: 60 }, who: { k: 'new', from: 0, men: [{ k: 'tank', n: 4 }, { k: 'bazooka', n: 4 }] }, do: { k: 'goal' }, banner: ['Both roads', 'Knights and pikes from the east, my lord.'] },
        { when: { k: 'after', step: 5, wait: 30 }, who: { k: 'new', from: 1, men: [{ k: 'rifle', n: 7 }, { k: 'mg', n: 4 }] }, do: { k: 'goal' } },
        { when: { k: 'after', step: 5, wait: 55 }, who: { k: 'new', from: 2, men: [{ k: 'rifle', n: 6 }, { k: 'tank', n: 3 }] }, do: { k: 'goal' }, banner: ['The last of them', 'They send everyone they have left. Stand fast!'] },
      ],
      anchors: { rally: { x: 240, y: 760 }, rifles1: { x: 330, y: 690 }, rifles2: { x: 330, y: 790 } },
      tape: { x: 60, y: 620, w: 300, h: 230 },
      entries: [{ x: 2275, y: 720 }, { x: 1900, y: 40 }, { x: 1900, y: 1410 }],
      goal: { type: 'hold', survive: 600, road: 0, trucks: 3, need: 2, targets: [] },
      briefing: {
        intro: 'My lord, this is their forest, and they think nobody else can hide in it.\n- Take the Hollow Oak (C2), the Charcoal pit (C1) and the Deer lawn (D3), and hold all three.\n- Men in a thicket cannot be seen until the enemy is on top of them. Wait there, and let them walk in.\n- They come by the roads. The wood between is too thick for anyone.',
        tip: 'Put archers in one thicket and swords in the next. Pikes belong beside a road.',
      },
      medals: { speed: [600, 720], carnage: [1860, 1750, 1400], thrift: [36, 28, 12] },
      reserves: 46,
      powers: ['smoke', 'supply', 'arty', 'napalm', 'air'],
      standardPowers: ['smoke', 'supply', 'arty', 'napalm', 'air'],
      specials: ['mg', 'bazooka', 'tank'],
      tier: 'medium',
      roster: [
        { id: 'rifles', start: true },
        { id: 'rifles', start: true },
        { id: 'mg', start: true },
        { id: 'bazooka', start: true },
        { id: 'tank', start: true },
        { id: 'mg' },
      ],
      seeds: { map: 4500, ground: 4500 },
    },
    {
      id: 'c-lantern',
      name: 'Lantern Dell',
      sub: 'Two bands cut off',
      biome: 'swamp',
      time: 'night',
      music: 'jesu',
      intel: 'thimble',
      size: { w: 2300, h: 1400 },
      sectors: { xs: [430, 900, 1400, 1880], ys: [460, 930] },
      lines: [
        { k: 'road', w: 16, pts: [{ x: -10, y: 700 }, { x: 240, y: 700 }, { x: 640, y: 680 }, { x: 1100, y: 720 }, { x: 1500, y: 690 }, { x: 1700, y: 700 }, { x: 2310, y: 690 }] },
        { k: 'road', w: 12, pts: [{ x: 240, y: 700 }, { x: 420, y: 460 }, { x: 700, y: 310 }, { x: 1050, y: 290 }, { x: 1420, y: 380 }, { x: 1640, y: 600 }] },
        { k: 'road', w: 12, pts: [{ x: 240, y: 700 }, { x: 430, y: 930 }, { x: 720, y: 1100 }, { x: 1100, y: 1130 }, { x: 1450, y: 1020 }, { x: 1650, y: 800 }] },
        { k: 'road', w: 12, pts: [{ x: 1700, y: 700 }, { x: 1880, y: 420 }, { x: 1860, y: 200 }, { x: 1900, y: -10 }] },
        { k: 'road', w: 12, pts: [{ x: 1700, y: 700 }, { x: 1890, y: 960 }, { x: 1880, y: 1180 }, { x: 1910, y: 1410 }] },
      ],
      areas: [
        { k: 'wood', pts: [{ x: 0, y: -14 }, { x: 158, y: -14 }, { x: 316, y: -14 }, { x: 475, y: -14 }, { x: 633, y: -14 }, { x: 791, y: -14 }, { x: 949, y: -14 }, { x: 1107, y: -14 }, { x: 1265, y: -14 }, { x: 1424, y: -14 }, { x: 1582, y: -14 }, { x: 1740, y: -14 }, { x: 1740, y: 66 }, { x: 1582, y: 73 }, { x: 1424, y: 57 }, { x: 1265, y: 93 }, { x: 1107, y: 49 }, { x: 949, y: 55 }, { x: 791, y: 54 }, { x: 633, y: 82 }, { x: 475, y: 90 }, { x: 316, y: 56 }, { x: 158, y: 69 }, { x: 0, y: 42 }] },
        { k: 'wood', pts: [{ x: 2040, y: -14 }, { x: 2127, y: -14 }, { x: 2213, y: -14 }, { x: 2300, y: -14 }, { x: 2300, y: 47 }, { x: 2213, y: 80 }, { x: 2127, y: 73 }, { x: 2040, y: 75 }] },
        { k: 'wood', pts: [{ x: 0, y: 1414 }, { x: 159, y: 1414 }, { x: 318, y: 1414 }, { x: 477, y: 1414 }, { x: 636, y: 1414 }, { x: 795, y: 1414 }, { x: 955, y: 1414 }, { x: 1114, y: 1414 }, { x: 1273, y: 1414 }, { x: 1432, y: 1414 }, { x: 1591, y: 1414 }, { x: 1750, y: 1414 }, { x: 1750, y: 1345 }, { x: 1591, y: 1357 }, { x: 1432, y: 1328 }, { x: 1273, y: 1320 }, { x: 1114, y: 1340 }, { x: 955, y: 1334 }, { x: 795, y: 1331 }, { x: 636, y: 1343 }, { x: 477, y: 1341 }, { x: 318, y: 1331 }, { x: 159, y: 1343 }, { x: 0, y: 1319 }] },
        { k: 'wood', pts: [{ x: 2050, y: 1414 }, { x: 2133, y: 1414 }, { x: 2217, y: 1414 }, { x: 2300, y: 1414 }, { x: 2300, y: 1330 }, { x: 2217, y: 1312 }, { x: 2133, y: 1311 }, { x: 2050, y: 1335 }] },
        { k: 'wood', pts: [{ x: -14, y: 0 }, { x: -14, y: 147 }, { x: -14, y: 293 }, { x: -14, y: 440 }, { x: 114, y: 440 }, { x: 102, y: 293 }, { x: 131, y: 147 }, { x: 67, y: 0 }] },
        { k: 'wood', pts: [{ x: -14, y: 960 }, { x: -14, y: 1107 }, { x: -14, y: 1253 }, { x: -14, y: 1400 }, { x: 143, y: 1400 }, { x: 106, y: 1253 }, { x: 119, y: 1107 }, { x: 125, y: 960 }] },
        { k: 'wood', pts: [{ x: 2314, y: 0 }, { x: 2314, y: 173 }, { x: 2314, y: 347 }, { x: 2314, y: 520 }, { x: 2224, y: 520 }, { x: 2174, y: 347 }, { x: 2209, y: 173 }, { x: 2210, y: 0 }] },
        { k: 'wood', pts: [{ x: 2314, y: 880 }, { x: 2314, y: 1053 }, { x: 2314, y: 1227 }, { x: 2314, y: 1400 }, { x: 2175, y: 1400 }, { x: 2234, y: 1227 }, { x: 2176, y: 1053 }, { x: 2217, y: 880 }] },
        { k: 'wood', pts: [{ x: 580, y: 432 }, { x: 667, y: 437 }, { x: 738, y: 473 }, { x: 737, y: 534 }, { x: 657, y: 563 }, { x: 571, y: 566 }, { x: 508, y: 526 }, { x: 513, y: 469 }] },
        { k: 'wood', pts: [{ x: 588, y: 953 }, { x: 525, y: 912 }, { x: 529, y: 849 }, { x: 611, y: 823 }, { x: 693, y: 826 }, { x: 762, y: 867 }, { x: 750, y: 931 }, { x: 674, y: 968 }] },
        { k: 'wood', pts: [{ x: 1193, y: 512 }, { x: 1136, y: 567 }, { x: 1014, y: 581 }, { x: 915, y: 545 }, { x: 911, y: 490 }, { x: 947, y: 435 }, { x: 1062, y: 432 }, { x: 1163, y: 455 }] },
        { k: 'wood', pts: [{ x: 1168, y: 895 }, { x: 1139, y: 953 }, { x: 1062, y: 991 }, { x: 945, y: 997 }, { x: 892, y: 941 }, { x: 886, y: 883 }, { x: 977, y: 847 }, { x: 1083, y: 856 }] },
        { k: 'wood', pts: [{ x: 1255, y: 159 }, { x: 1328, y: 142 }, { x: 1409, y: 154 }, { x: 1435, y: 194 }, { x: 1405, y: 231 }, { x: 1332, y: 255 }, { x: 1244, y: 240 }, { x: 1202, y: 196 }] },
        { k: 'wood', pts: [{ x: 1413, y: 1278 }, { x: 1323, y: 1291 }, { x: 1232, y: 1275 }, { x: 1203, y: 1232 }, { x: 1236, y: 1186 }, { x: 1337, y: 1178 }, { x: 1415, y: 1200 }, { x: 1463, y: 1239 }] },
        { k: 'wood', pts: [{ x: 2104, y: 529 }, { x: 2048, y: 538 }, { x: 1994, y: 518 }, { x: 1987, y: 470 }, { x: 2016, y: 431 }, { x: 2071, y: 425 }, { x: 2120, y: 445 }, { x: 2128, y: 489 }] },
        { k: 'wood', pts: [{ x: 2070, y: 861 }, { x: 2117, y: 886 }, { x: 2139, y: 930 }, { x: 2120, y: 977 }, { x: 2070, y: 1003 }, { x: 2022, y: 975 }, { x: 1993, y: 930 }, { x: 2016, y: 880 }] },
        { k: 'hill', pts: [{ x: 1541, y: 596 }, { x: 1480, y: 617 }, { x: 1418, y: 621 }, { x: 1353, y: 606 }, { x: 1335, y: 566 }, { x: 1334, y: 522 }, { x: 1396, y: 497 }, { x: 1464, y: 496 }, { x: 1531, y: 511 }, { x: 1539, y: 554 }] },
        { k: 'hill', pts: [{ x: 1434, y: 800 }, { x: 1497, y: 804 }, { x: 1561, y: 825 }, { x: 1566, y: 871 }, { x: 1524, y: 905 }, { x: 1466, y: 921 }, { x: 1393, y: 928 }, { x: 1346, y: 893 }, { x: 1330, y: 849 }, { x: 1377, y: 816 }] },
        { k: 'wood', pts: [{ x: 347, y: 1069 }, { x: 308, y: 1061 }, { x: 291, y: 1030 }, { x: 300, y: 1000 }, { x: 331, y: 978 }, { x: 369, y: 989 }, { x: 392, y: 1017 }, { x: 379, y: 1049 }] },
        { k: 'wood', pts: [{ x: 501, y: 232 }, { x: 528, y: 237 }, { x: 555, y: 253 }, { x: 550, y: 283 }, { x: 523, y: 300 }, { x: 492, y: 293 }, { x: 476, y: 273 }, { x: 477, y: 248 }] },
        { k: 'wood', pts: [{ x: 229, y: 218 }, { x: 247, y: 194 }, { x: 279, y: 188 }, { x: 309, y: 201 }, { x: 313, y: 229 }, { x: 302, y: 257 }, { x: 266, y: 264 }, { x: 233, y: 249 }] },
        { k: 'wood', pts: [{ x: 298, y: 1191 }, { x: 304, y: 1217 }, { x: 279, y: 1233 }, { x: 250, y: 1235 }, { x: 222, y: 1220 }, { x: 222, y: 1190 }, { x: 246, y: 1168 }, { x: 278, y: 1173 }] },
        { k: 'wood', pts: [{ x: 1667, y: 1077 }, { x: 1644, y: 1065 }, { x: 1634, y: 1042 }, { x: 1647, y: 1018 }, { x: 1677, y: 1015 }, { x: 1705, y: 1026 }, { x: 1714, y: 1052 }, { x: 1694, y: 1072 }] },
        { k: 'wood', pts: [{ x: 2042, y: 282 }, { x: 2017, y: 276 }, { x: 2007, y: 253 }, { x: 2020, y: 234 }, { x: 2044, y: 227 }, { x: 2065, y: 236 }, { x: 2075, y: 255 }, { x: 2064, y: 273 }] },
        { k: 'wood', pts: [{ x: 565, y: 1237 }, { x: 544, y: 1223 }, { x: 540, y: 1199 }, { x: 559, y: 1182 }, { x: 587, y: 1176 }, { x: 607, y: 1195 }, { x: 608, y: 1218 }, { x: 593, y: 1238 }] },
        { k: 'wood', pts: [{ x: 300, y: 418 }, { x: 324, y: 416 }, { x: 348, y: 428 }, { x: 346, y: 451 }, { x: 333, y: 472 }, { x: 304, y: 474 }, { x: 288, y: 456 }, { x: 282, y: 435 }] },
        { k: 'wood', pts: [{ x: 1502, y: 282 }, { x: 1520, y: 252 }, { x: 1553, y: 237 }, { x: 1589, y: 249 }, { x: 1604, y: 279 }, { x: 1587, y: 306 }, { x: 1556, y: 318 }, { x: 1519, y: 313 }] },
        { k: 'wood', pts: [{ x: 1928, y: 1177 }, { x: 1935, y: 1148 }, { x: 1964, y: 1134 }, { x: 1998, y: 1138 }, { x: 2017, y: 1163 }, { x: 2010, y: 1192 }, { x: 1979, y: 1203 }, { x: 1948, y: 1201 }] },
        { k: 'wood', pts: [{ x: 1777, y: 342 }, { x: 1749, y: 326 }, { x: 1741, y: 299 }, { x: 1755, y: 274 }, { x: 1786, y: 268 }, { x: 1815, y: 280 }, { x: 1825, y: 307 }, { x: 1808, y: 331 }] },
        { k: 'wood', pts: [{ x: 1589, y: 1248 }, { x: 1585, y: 1222 }, { x: 1599, y: 1199 }, { x: 1629, y: 1196 }, { x: 1654, y: 1208 }, { x: 1668, y: 1233 }, { x: 1645, y: 1252 }, { x: 1617, y: 1261 }] },
        { k: 'wood', pts: [{ x: 723, y: 189 }, { x: 723, y: 212 }, { x: 703, y: 229 }, { x: 675, y: 225 }, { x: 662, y: 206 }, { x: 661, y: 185 }, { x: 680, y: 169 }, { x: 708, y: 169 }] },
        { k: 'wood', pts: [{ x: 1938, y: 785 }, { x: 1920, y: 805 }, { x: 1894, y: 810 }, { x: 1865, y: 801 }, { x: 1861, y: 774 }, { x: 1877, y: 752 }, { x: 1907, y: 746 }, { x: 1930, y: 761 }] },
      ],
      crossings: [],
      obstacles: [
        { k: 'scrub', x: 842, y: 410, r: 27 }, { k: 'scrub', x: 813, y: 428, r: 28 }, { k: 'scrub', x: 819, y: 395, r: 34 }, { k: 'scrub', x: 845, y: 441, r: 29 }, { k: 'scrub', x: 865, y: 421, r: 31 },
        { k: 'scrub', x: 847, y: 1017, r: 29 }, { k: 'scrub', x: 800, y: 967, r: 26 }, { k: 'scrub', x: 794, y: 1027, r: 30 }, { k: 'scrub', x: 866, y: 965, r: 30 }, { k: 'scrub', x: 879, y: 1008, r: 29 },
        { k: 'scrub', x: 1327, y: 678, r: 26 }, { k: 'scrub', x: 1303, y: 693, r: 29 }, { k: 'scrub', x: 1360, y: 681, r: 27 }, { k: 'scrub', x: 1312, y: 681, r: 27 },
        { k: 'scrub', x: 1694, y: 469, r: 24 }, { k: 'scrub', x: 1762, y: 461, r: 35 }, { k: 'scrub', x: 1739, y: 482, r: 30 }, { k: 'scrub', x: 1765, y: 443, r: 32 }, { k: 'scrub', x: 1699, y: 482, r: 33 },
        { k: 'scrub', x: 1696, y: 909, r: 24 }, { k: 'scrub', x: 1703, y: 900, r: 29 }, { k: 'scrub', x: 1777, y: 920, r: 28 }, { k: 'scrub', x: 1727, y: 915, r: 33 }, { k: 'scrub', x: 1752, y: 906, r: 27 },
        { k: 'scrub', x: 475, y: 628, r: 32 }, { k: 'scrub', x: 454, y: 630, r: 24 }, { k: 'scrub', x: 420, y: 618, r: 29 }, { k: 'scrub', x: 419, y: 603, r: 36 },
        { k: 'bags', x: 960, y: 250, w: 10, h: 70 }, { k: 'bags', x: 1100, y: 250, w: 10, h: 70 }, { k: 'bags', x: 1000, y: 1080, w: 10, h: 70 }, { k: 'bags', x: 1130, y: 1080, w: 10, h: 70 },
        { k: 'bld', x: 1790, y: 585, w: 74, h: 50 }, { k: 'bld', x: 1790, y: 770, w: 66, h: 48 }, { k: 'bags', x: 1580, y: 640, w: 10, h: 50 }, { k: 'bags', x: 1580, y: 740, w: 10, h: 50 }, { k: 'rock', x: 1240, y: 640, r: 20 }, { k: 'rock', x: 560, y: 740, r: 18 },
      ],
      points: [
        { id: 'start', name: 'Camp', x: 220, y: 700, r: 65, owner: 'khaki', base: true },
        { id: 'dell', name: 'Lantern Dell', x: 1690, y: 700, r: 95, owner: 'olive' },
      ],
      garrisons: [
        { name: 'Alder\'s men', key: 'R', ally: true, cut: true, men: [{ k: 'rifle', x: 1010, y: 270 }, { k: 'rifle', x: 1036, y: 270 }, { k: 'rifle', x: 1062, y: 270 }, { k: 'rifle', x: 1088, y: 270 }, { k: 'rifle', x: 1114, y: 270 }, { k: 'mg', x: 1020, y: 300 }, { k: 'mg', x: 1046, y: 300 }, { k: 'mg', x: 1072, y: 300 }], route: [{ x: 1400, y: 380 }, { x: 1620, y: 600 }] },
        { name: 'Rowan\'s men', key: 'D', ally: true, cut: true, men: [{ k: 'bazooka', x: 1040, y: 1100 }, { k: 'bazooka', x: 1066, y: 1100 }, { k: 'bazooka', x: 1092, y: 1100 }, { k: 'bazooka', x: 1118, y: 1100 }, { k: 'bazooka', x: 1144, y: 1100 }, { k: 'rifle', x: 1050, y: 1126 }, { k: 'rifle', x: 1076, y: 1126 }, { k: 'rifle', x: 1102, y: 1126 }], route: [{ x: 1440, y: 1020 }, { x: 1640, y: 800 }] },
        { name: 'North ring', key: 'N', men: [{ k: 'rifle', x: 820, y: 300 }, { k: 'rifle', x: 846, y: 300 }, { k: 'rifle', x: 872, y: 300 }, { k: 'rifle', x: 898, y: 300 }, { k: 'rifle', x: 924, y: 300 }, { k: 'rifle', x: 950, y: 300 }] },
        { name: 'North bows', key: 'B', men: [{ k: 'mg', x: 1190, y: 300 }, { k: 'mg', x: 1216, y: 300 }, { k: 'mg', x: 1242, y: 300 }, { k: 'mg', x: 1268, y: 300 }] },
        { name: 'South ring', key: 'S', men: [{ k: 'bazooka', x: 820, y: 1120 }, { k: 'bazooka', x: 846, y: 1120 }, { k: 'bazooka', x: 872, y: 1120 }, { k: 'bazooka', x: 898, y: 1120 }, { k: 'bazooka', x: 924, y: 1120 }] },
        { name: 'South riders', key: 'K', men: [{ k: 'tank', x: 1230, y: 1110 }, { k: 'tank', x: 1264, y: 1110 }] },
        { name: 'Road guard', key: 'G', men: [{ k: 'rifle', x: 1080, y: 700 }, { k: 'rifle', x: 1106, y: 700 }, { k: 'rifle', x: 1132, y: 700 }, { k: 'rifle', x: 1158, y: 700 }, { k: 'rifle', x: 1184, y: 700 }] },
        { name: 'Dell guard', key: 'E', men: [{ k: 'rifle', x: 1640, y: 670 }, { k: 'rifle', x: 1666, y: 670 }, { k: 'rifle', x: 1692, y: 670 }, { k: 'rifle', x: 1718, y: 670 }, { k: 'rifle', x: 1744, y: 670 }, { k: 'rifle', x: 1770, y: 670 }, { k: 'rifle', x: 1640, y: 696 }, { k: 'rifle', x: 1666, y: 696 }] },
        { name: 'Dell pots', key: 'F', men: [{ k: 'firepot', x: 1720, y: 720 }, { k: 'firepot', x: 1746, y: 720 }, { k: 'firepot', x: 1772, y: 720 }, { k: 'firepot', x: 1798, y: 720 }] },
        { name: 'Dell archers', key: 'A', men: [{ k: 'mg', x: 1700, y: 640 }, { k: 'mg', x: 1726, y: 640 }, { k: 'mg', x: 1752, y: 640 }, { k: 'mg', x: 1778, y: 640 }, { k: 'mg', x: 1804, y: 640 }] },
        { name: 'Dell pikes', key: 'P', men: [{ k: 'bazooka', x: 1640, y: 740 }, { k: 'bazooka', x: 1666, y: 740 }, { k: 'bazooka', x: 1692, y: 740 }, { k: 'bazooka', x: 1718, y: 740 }, { k: 'bazooka', x: 1744, y: 740 }, { k: 'bazooka', x: 1770, y: 740 }] },
        { name: 'Dell knights', key: 'Q', men: [{ k: 'tank', x: 1790, y: 680 }, { k: 'tank', x: 1824, y: 680 }, { k: 'tank', x: 1858, y: 680 }] },
      ],
      props: [{ k: 'lantern', x: 1600, y: 600, r: 12, a: 0 }, { k: 'lantern', x: 1650, y: 800, r: 12, a: 0 }, { k: 'lantern', x: 1760, y: 560, r: 12, a: 0 }, { k: 'lantern', x: 1880, y: 700, r: 12, a: 0 }, { k: 'lantern', x: 1500, y: 690, r: 12, a: 0 }, { k: 'lantern', x: 1010, y: 220, r: 11, a: 0 }, { k: 'lantern', x: 1070, y: 1180, r: 11, a: 0 }, { k: 'lantern', x: 290, y: 640, r: 11, a: 0 }, { k: 'thimble', x: 1270, y: 1010, r: 34, a: 0 }, { k: 'logs', x: 1830, y: 860, r: 24, a: 30 }, { k: 'stump', x: 780, y: 220, r: 13, a: 0 }, { k: 'stump', x: 760, y: 1180, r: 13, a: 0 }, { k: 'toadstools', x: 1130, y: 820, r: 13, a: 0 }, { k: 'toadstools', x: 560, y: 360, r: 13, a: 0 }, { k: 'tent', x: 120, y: 620, r: 24, a: 0 }, { k: 'tent', x: 120, y: 790, r: 22, a: 0 }, { k: 'banner', x: 300, y: 770, r: 20, a: 0 }],
      olive: [
        { when: { k: 'time', t: 120 }, who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 5 }] }, do: { k: 'goal' } },
        { when: { k: 'entered', i: 3, j: 1 }, who: { k: 'new', from: 1, men: [{ k: 'tank', n: 3 }] }, do: { k: 'goal' }, banner: ['Riders', 'Knights from the north road, my lord. Pikes!'] },
        { when: { k: 'captured', id: 'dell' }, who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 7 }, { k: 'mg', n: 4 }] }, do: { k: 'goal' }, banner: ['They want it back', 'Swords and bows from the east. Hold the dell!'] },
        { when: { k: 'after', step: 2, wait: 40 }, who: { k: 'new', from: 2, men: [{ k: 'bazooka', n: 5 }, { k: 'firepot', n: 3 }] }, do: { k: 'goal' }, banner: ['Fire', 'Fire-pots from the south. Do not stand close together!'] },
        { when: { k: 'after', step: 2, wait: 85 }, who: { k: 'new', from: 1, men: [{ k: 'rifle', n: 7 }, { k: 'tank', n: 4 }] }, do: { k: 'goal' } },
        { when: { k: 'after', step: 2, wait: 135 }, who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 8 }, { k: 'firepot', n: 4 }] }, do: { k: 'goal' }, banner: ['Fire again', 'Swords and fire-pots on the east road.'] },
        { when: { k: 'after', step: 2, wait: 190 }, who: { k: 'new', from: 0, men: [{ k: 'tank', n: 5 }, { k: 'horse', n: 4 }] }, do: { k: 'goal' } },
        { when: { k: 'after', step: 2, wait: 196 }, who: { k: 'new', from: 1, men: [{ k: 'rifle', n: 8 }, { k: 'mg', n: 4 }] }, do: { k: 'goal' }, banner: ['The last of them', 'From three sides, my lord. One more time!'] },
        { when: { k: 'after', step: 2, wait: 202 }, who: { k: 'new', from: 2, men: [{ k: 'bazooka', n: 7 }, { k: 'rifle', n: 5 }] }, do: { k: 'goal' } },
      ],
      anchors: { rally: { x: 260, y: 730 }, rifles1: { x: 340, y: 650 }, rifles2: { x: 340, y: 760 } },
      tape: { x: 60, y: 590, w: 310, h: 220 },
      entries: [{ x: 2275, y: 690 }, { x: 1890, y: 40 }, { x: 1895, y: 1360 }],
      goal: { type: 'hold', survive: 600, road: 0, trucks: 3, need: 2, targets: [] },
      briefing: {
        intro: 'My lord, two of our bands went after the lights in the wood, and now they are ringed in. Fetch them out first, then take the dell together.\n- Sir Alder holds out in the north (C1), Dame Rowan in the south (C3). Reach them and they will march with you.\n- Take Lantern Dell (D2) and hold it.\n- We have fire-pots at last. They burn a crowd, and they burn men behind a rampart just as well.',
        tip: 'Throw fire-pots where men stand close together. Keep riders away from your throwers.',
      },
      medals: { speed: [500, 600], carnage: [2400, 2250, 1800], thrift: [36, 28, 12] },
      reserves: 46,
      powers: ['smoke', 'supply', 'arty', 'napalm', 'air'],
      standardPowers: ['smoke', 'supply', 'arty', 'napalm', 'air'],
      specials: ['mg', 'firepot', 'bazooka', 'tank'],
      tier: 'medium',
      roster: [
        { id: 'rifles', start: true },
        { id: 'rifles', start: true },
        { id: 'mg', start: true },
        { id: 'firepot', start: true },
        { id: 'bazooka', start: true },
        { id: 'tank' },
      ],
      seeds: { map: 4600, ground: 4600 },
    },
    {
      id: 'c-bowyer',
      name: 'Bowyer\'s Yard',
      sub: 'Three workshops',
      biome: 'swamp',
      time: 'noon',
      music: 'vater',
      intel: 'safetypin',
      size: { w: 2400, h: 1450 },
      sectors: { xs: [440, 950, 1480, 1960], ys: [480, 970] },
      lines: [
        { k: 'road', w: 16, pts: [{ x: -10, y: 730 }, { x: 230, y: 730 }, { x: 620, y: 710 }, { x: 1000, y: 740 }, { x: 1380, y: 710 }, { x: 1720, y: 730 }, { x: 2060, y: 720 }, { x: 2410, y: 730 }] },
        { k: 'road', w: 12, pts: [{ x: 620, y: 710 }, { x: 740, y: 450 }, { x: 960, y: 300 }, { x: 1240, y: 270 }, { x: 1560, y: 330 }, { x: 1720, y: 560 }, { x: 1720, y: 730 }] },
        { k: 'road', w: 12, pts: [{ x: 620, y: 710 }, { x: 760, y: 980 }, { x: 980, y: 1130 }, { x: 1250, y: 1170 }, { x: 1560, y: 1100 }, { x: 1710, y: 900 }, { x: 1720, y: 730 }] },
        { k: 'road', w: 12, pts: [{ x: 1240, y: 270 }, { x: 1230, y: 120 }, { x: 1260, y: -10 }] },
        { k: 'road', w: 12, pts: [{ x: 1250, y: 1170 }, { x: 1240, y: 1310 }, { x: 1260, y: 1460 }] },
      ],
      areas: [
        { k: 'wood', pts: [{ x: 0, y: -14 }, { x: 160, y: -14 }, { x: 320, y: -14 }, { x: 480, y: -14 }, { x: 640, y: -14 }, { x: 800, y: -14 }, { x: 960, y: -14 }, { x: 1120, y: -14 }, { x: 1120, y: 44 }, { x: 960, y: 90 }, { x: 800, y: 67 }, { x: 640, y: 88 }, { x: 480, y: 45 }, { x: 320, y: 46 }, { x: 160, y: 60 }, { x: 0, y: 68 }] },
        { k: 'wood', pts: [{ x: 1390, y: -14 }, { x: 1558, y: -14 }, { x: 1727, y: -14 }, { x: 1895, y: -14 }, { x: 2063, y: -14 }, { x: 2232, y: -14 }, { x: 2400, y: -14 }, { x: 2400, y: 57 }, { x: 2232, y: 63 }, { x: 2063, y: 55 }, { x: 1895, y: 44 }, { x: 1727, y: 62 }, { x: 1558, y: 44 }, { x: 1390, y: 54 }] },
        { k: 'wood', pts: [{ x: 0, y: 1464 }, { x: 160, y: 1464 }, { x: 320, y: 1464 }, { x: 480, y: 1464 }, { x: 640, y: 1464 }, { x: 800, y: 1464 }, { x: 960, y: 1464 }, { x: 1120, y: 1464 }, { x: 1120, y: 1404 }, { x: 960, y: 1381 }, { x: 800, y: 1388 }, { x: 640, y: 1382 }, { x: 480, y: 1399 }, { x: 320, y: 1358 }, { x: 160, y: 1407 }, { x: 0, y: 1406 }] },
        { k: 'wood', pts: [{ x: 1390, y: 1464 }, { x: 1558, y: 1464 }, { x: 1727, y: 1464 }, { x: 1895, y: 1464 }, { x: 2063, y: 1464 }, { x: 2232, y: 1464 }, { x: 2400, y: 1464 }, { x: 2400, y: 1397 }, { x: 2232, y: 1364 }, { x: 2063, y: 1377 }, { x: 1895, y: 1360 }, { x: 1727, y: 1380 }, { x: 1558, y: 1403 }, { x: 1390, y: 1392 }] },
        { k: 'wood', pts: [{ x: -14, y: 0 }, { x: -14, y: 160 }, { x: -14, y: 320 }, { x: -14, y: 480 }, { x: 123, y: 480 }, { x: 116, y: 320 }, { x: 121, y: 160 }, { x: 73, y: 0 }] },
        { k: 'wood', pts: [{ x: -14, y: 980 }, { x: -14, y: 1137 }, { x: -14, y: 1293 }, { x: -14, y: 1450 }, { x: 155, y: 1450 }, { x: 138, y: 1293 }, { x: 128, y: 1137 }, { x: 106, y: 980 }] },
        { k: 'wood', pts: [{ x: 2414, y: 0 }, { x: 2414, y: 187 }, { x: 2414, y: 373 }, { x: 2414, y: 560 }, { x: 2336, y: 560 }, { x: 2298, y: 373 }, { x: 2322, y: 187 }, { x: 2331, y: 0 }] },
        { k: 'wood', pts: [{ x: 2414, y: 900 }, { x: 2414, y: 1083 }, { x: 2414, y: 1267 }, { x: 2414, y: 1450 }, { x: 2302, y: 1450 }, { x: 2345, y: 1267 }, { x: 2331, y: 1083 }, { x: 2343, y: 900 }] },
        { k: 'wood', pts: [{ x: 1069, y: 448 }, { x: 1135, y: 494 }, { x: 1130, y: 551 }, { x: 1057, y: 593 }, { x: 955, y: 588 }, { x: 874, y: 548 }, { x: 874, y: 484 }, { x: 963, y: 447 }] },
        { k: 'wood', pts: [{ x: 1163, y: 971 }, { x: 1071, y: 1004 }, { x: 969, y: 1007 }, { x: 892, y: 969 }, { x: 888, y: 911 }, { x: 968, y: 875 }, { x: 1074, y: 869 }, { x: 1149, y: 911 }] },
        { k: 'wood', pts: [{ x: 1421, y: 445 }, { x: 1512, y: 464 }, { x: 1542, y: 521 }, { x: 1507, y: 576 }, { x: 1419, y: 595 }, { x: 1337, y: 571 }, { x: 1293, y: 519 }, { x: 1335, y: 465 }] },
        { k: 'wood', pts: [{ x: 1539, y: 898 }, { x: 1528, y: 957 }, { x: 1451, y: 986 }, { x: 1360, y: 990 }, { x: 1310, y: 940 }, { x: 1326, y: 888 }, { x: 1390, y: 857 }, { x: 1472, y: 861 }] },
        { k: 'wood', pts: [{ x: 410, y: 492 }, { x: 335, y: 454 }, { x: 315, y: 394 }, { x: 339, y: 329 }, { x: 429, y: 311 }, { x: 499, y: 349 }, { x: 524, y: 406 }, { x: 489, y: 461 }] },
        { k: 'wood', pts: [{ x: 344, y: 1155 }, { x: 289, y: 1091 }, { x: 328, y: 1024 }, { x: 417, y: 998 }, { x: 508, y: 1012 }, { x: 552, y: 1070 }, { x: 526, y: 1133 }, { x: 443, y: 1157 }] },
        { k: 'wood', pts: [{ x: 1832, y: 377 }, { x: 1923, y: 330 }, { x: 2022, y: 354 }, { x: 2094, y: 405 }, { x: 2069, y: 475 }, { x: 1997, y: 530 }, { x: 1892, y: 514 }, { x: 1813, y: 458 }] },
        { k: 'wood', pts: [{ x: 1994, y: 945 }, { x: 2075, y: 985 }, { x: 2105, y: 1060 }, { x: 2026, y: 1115 }, { x: 1923, y: 1123 }, { x: 1842, y: 1077 }, { x: 1819, y: 1001 }, { x: 1886, y: 935 }] },
        { k: 'wood', pts: [{ x: 1893, y: 157 }, { x: 1945, y: 120 }, { x: 2018, y: 118 }, { x: 2088, y: 135 }, { x: 2094, y: 182 }, { x: 2048, y: 214 }, { x: 1978, y: 234 }, { x: 1928, y: 199 }] },
        { k: 'wood', pts: [{ x: 1904, y: 1263 }, { x: 1958, y: 1229 }, { x: 2034, y: 1239 }, { x: 2077, y: 1274 }, { x: 2072, y: 1316 }, { x: 2017, y: 1342 }, { x: 1944, y: 1343 }, { x: 1900, y: 1307 }] },
        { k: 'wood', pts: [{ x: 1744, y: 332 }, { x: 1707, y: 340 }, { x: 1679, y: 318 }, { x: 1671, y: 285 }, { x: 1698, y: 262 }, { x: 1735, y: 254 }, { x: 1762, y: 277 }, { x: 1766, y: 308 }] },
        { k: 'wood', pts: [{ x: 597, y: 1193 }, { x: 631, y: 1174 }, { x: 669, y: 1183 }, { x: 697, y: 1210 }, { x: 681, y: 1242 }, { x: 650, y: 1258 }, { x: 614, y: 1253 }, { x: 586, y: 1228 }] },
        { k: 'wood', pts: [{ x: 2185, y: 531 }, { x: 2184, y: 511 }, { x: 2199, y: 492 }, { x: 2225, y: 495 }, { x: 2247, y: 508 }, { x: 2244, y: 532 }, { x: 2227, y: 549 }, { x: 2201, y: 546 }] },
        { k: 'wood', pts: [{ x: 589, y: 885 }, { x: 611, y: 871 }, { x: 637, y: 872 }, { x: 657, y: 886 }, { x: 656, y: 910 }, { x: 636, y: 924 }, { x: 610, y: 927 }, { x: 594, y: 908 }] },
        { k: 'wood', pts: [{ x: 1721, y: 1277 }, { x: 1691, y: 1249 }, { x: 1697, y: 1213 }, { x: 1727, y: 1193 }, { x: 1767, y: 1186 }, { x: 1792, y: 1215 }, { x: 1788, y: 1248 }, { x: 1762, y: 1270 }] },
        { k: 'wood', pts: [{ x: 504, y: 146 }, { x: 538, y: 153 }, { x: 543, y: 182 }, { x: 537, y: 213 }, { x: 500, y: 220 }, { x: 467, y: 209 }, { x: 461, y: 180 }, { x: 472, y: 153 }] },
        { k: 'wood', pts: [{ x: 259, y: 965 }, { x: 233, y: 969 }, { x: 211, y: 959 }, { x: 203, y: 938 }, { x: 215, y: 919 }, { x: 240, y: 908 }, { x: 261, y: 923 }, { x: 267, y: 944 }] },
        { k: 'wood', pts: [{ x: 250, y: 245 }, { x: 229, y: 233 }, { x: 229, y: 210 }, { x: 245, y: 194 }, { x: 270, y: 193 }, { x: 294, y: 204 }, { x: 291, y: 228 }, { x: 277, y: 247 }] },
        { k: 'wood', pts: [{ x: 793, y: 236 }, { x: 766, y: 247 }, { x: 737, y: 248 }, { x: 721, y: 226 }, { x: 727, y: 203 }, { x: 748, y: 188 }, { x: 778, y: 187 }, { x: 794, y: 209 }] },
        { k: 'wood', pts: [{ x: 1472, y: 1242 }, { x: 1448, y: 1230 }, { x: 1436, y: 1208 }, { x: 1449, y: 1184 }, { x: 1478, y: 1177 }, { x: 1501, y: 1191 }, { x: 1512, y: 1212 }, { x: 1499, y: 1234 }] },
        { k: 'wood', pts: [{ x: 1581, y: 169 }, { x: 1592, y: 200 }, { x: 1563, y: 222 }, { x: 1526, y: 232 }, { x: 1494, y: 211 }, { x: 1495, y: 177 }, { x: 1519, y: 154 }, { x: 1555, y: 145 }] },
        { k: 'wood', pts: [{ x: 890, y: 1265 }, { x: 866, y: 1277 }, { x: 842, y: 1274 }, { x: 821, y: 1260 }, { x: 827, y: 1237 }, { x: 844, y: 1218 }, { x: 870, y: 1225 }, { x: 885, y: 1242 }] },
        { k: 'wood', pts: [{ x: 562, y: 572 }, { x: 555, y: 551 }, { x: 571, y: 533 }, { x: 596, y: 531 }, { x: 620, y: 540 }, { x: 622, y: 563 }, { x: 610, y: 585 }, { x: 581, y: 590 }] },
        { k: 'wood', pts: [{ x: 2233, y: 1085 }, { x: 2254, y: 1107 }, { x: 2246, y: 1133 }, { x: 2225, y: 1151 }, { x: 2194, y: 1147 }, { x: 2175, y: 1126 }, { x: 2182, y: 1102 }, { x: 2202, y: 1084 }] },
        { k: 'wood', pts: [{ x: 2149, y: 336 }, { x: 2138, y: 311 }, { x: 2149, y: 284 }, { x: 2182, y: 278 }, { x: 2207, y: 293 }, { x: 2219, y: 317 }, { x: 2205, y: 340 }, { x: 2176, y: 347 }] },
        { k: 'wood', pts: [{ x: 203, y: 517 }, { x: 224, y: 498 }, { x: 253, y: 506 }, { x: 273, y: 525 }, { x: 273, y: 553 }, { x: 245, y: 571 }, { x: 213, y: 562 }, { x: 194, y: 541 }] },
      ],
      crossings: [],
      obstacles: [
        { k: 'scrub', x: 1083, y: 174, r: 28 }, { k: 'scrub', x: 1037, y: 220, r: 34 }, { k: 'scrub', x: 1091, y: 197, r: 29 }, { k: 'scrub', x: 1028, y: 211, r: 30 }, { k: 'scrub', x: 1018, y: 169, r: 25 },
        { k: 'scrub', x: 1437, y: 422, r: 26 }, { k: 'scrub', x: 1444, y: 390, r: 32 }, { k: 'scrub', x: 1449, y: 407, r: 34 }, { k: 'scrub', x: 1410, y: 373, r: 30 },
        { k: 'scrub', x: 1078, y: 1230, r: 29 }, { k: 'scrub', x: 1054, y: 1220, r: 28 }, { k: 'scrub', x: 1059, y: 1248, r: 32 }, { k: 'scrub', x: 1061, y: 1280, r: 34 }, { k: 'scrub', x: 1108, y: 1262, r: 32 },
        { k: 'scrub', x: 1423, y: 1057, r: 28 }, { k: 'scrub', x: 1427, y: 1050, r: 30 }, { k: 'scrub', x: 1403, y: 1016, r: 25 }, { k: 'scrub', x: 1408, y: 1045, r: 33 },
        { k: 'scrub', x: 804, y: 715, r: 35 }, { k: 'scrub', x: 755, y: 747, r: 25 }, { k: 'scrub', x: 808, y: 743, r: 35 }, { k: 'scrub', x: 824, y: 744, r: 34 }, { k: 'scrub', x: 806, y: 739, r: 27 },
        { k: 'scrub', x: 1852, y: 625, r: 27 }, { k: 'scrub', x: 1893, y: 603, r: 29 }, { k: 'scrub', x: 1805, y: 593, r: 26 }, { k: 'scrub', x: 1864, y: 625, r: 35 },
        { k: 'scrub', x: 1860, y: 843, r: 25 }, { k: 'scrub', x: 1867, y: 853, r: 33 }, { k: 'scrub', x: 1839, y: 874, r: 27 }, { k: 'scrub', x: 1833, y: 835, r: 31 },
        { k: 'bld', x: 1630, y: 600, w: 70, h: 48 }, { k: 'bld', x: 1640, y: 800, w: 78, h: 50 }, { k: 'bags', x: 1130, y: 230, w: 10, h: 70 }, { k: 'bags', x: 1140, y: 1140, w: 10, h: 70 }, { k: 'bags', x: 1980, y: 680, w: 10, h: 70 }, { k: 'rock', x: 860, y: 620, r: 20 }, { k: 'rock', x: 1560, y: 760, r: 18 },
      ],
      points: [
        { id: 'start', name: 'Camp', x: 210, y: 730, r: 65, owner: 'khaki', base: true },
      ],
      garrisons: [
        { name: 'Shed guard', key: 'S', men: [{ k: 'rifle', x: 1200, y: 250 }, { k: 'rifle', x: 1226, y: 250 }, { k: 'rifle', x: 1252, y: 250 }, { k: 'rifle', x: 1278, y: 250 }, { k: 'rifle', x: 1304, y: 250 }] },
        { name: 'Shed archers', key: 'A', men: [{ k: 'mg', x: 1320, y: 280 }, { k: 'mg', x: 1346, y: 280 }, { k: 'mg', x: 1372, y: 280 }] },
        { name: 'Hall guard', key: 'H', men: [{ k: 'bazooka', x: 1200, y: 1190 }, { k: 'bazooka', x: 1226, y: 1190 }, { k: 'bazooka', x: 1252, y: 1190 }, { k: 'bazooka', x: 1278, y: 1190 }, { k: 'bazooka', x: 1304, y: 1190 }] },
        { name: 'Hall archers', key: 'L', men: [{ k: 'mg', x: 1330, y: 1130 }, { k: 'mg', x: 1356, y: 1130 }, { k: 'mg', x: 1382, y: 1130 }] },
        { name: 'Yard guard', key: 'Y', men: [{ k: 'rifle', x: 1670, y: 690 }, { k: 'rifle', x: 1696, y: 690 }, { k: 'rifle', x: 1722, y: 690 }, { k: 'rifle', x: 1748, y: 690 }, { k: 'rifle', x: 1670, y: 716 }, { k: 'rifle', x: 1696, y: 716 }, { k: 'rifle', x: 1722, y: 716 }, { k: 'rifle', x: 1748, y: 716 }, { k: 'mg', x: 1670, y: 750 }, { k: 'mg', x: 1696, y: 750 }, { k: 'mg', x: 1722, y: 750 }, { k: 'mg', x: 1748, y: 750 }] },
        { name: 'Yard riders', key: 'K', men: [{ k: 'tank', x: 1770, y: 690 }, { k: 'tank', x: 1804, y: 690 }, { k: 'tank', x: 1770, y: 724 }, { k: 'tank', x: 1804, y: 724 }] },
        { name: 'Yard pikes', key: 'P', men: [{ k: 'bazooka', x: 1600, y: 700 }, { k: 'bazooka', x: 1626, y: 700 }, { k: 'bazooka', x: 1652, y: 700 }, { k: 'bazooka', x: 1600, y: 726 }, { k: 'bazooka', x: 1626, y: 726 }] },
        { name: 'Loft guard', key: 'F', men: [{ k: 'rifle', x: 2060, y: 690 }, { k: 'rifle', x: 2086, y: 690 }, { k: 'rifle', x: 2112, y: 690 }, { k: 'rifle', x: 2138, y: 690 }, { k: 'rifle', x: 2164, y: 690 }] },
        { name: 'Loft archers', key: 'B', men: [{ k: 'mg', x: 2140, y: 720 }, { k: 'mg', x: 2166, y: 720 }, { k: 'mg', x: 2140, y: 746 }, { k: 'mg', x: 2166, y: 746 }] },
        { name: 'Road watch', key: 'W', men: [{ k: 'rifle', x: 960, y: 720 }, { k: 'rifle', x: 986, y: 720 }, { k: 'rifle', x: 1012, y: 720 }, { k: 'rifle', x: 1038, y: 720 }] },
      ],
      props: [{ k: 'safetypin', x: 830, y: 860, r: 46, a: 20 }, { k: 'logs', x: 1150, y: 370, r: 26, a: 0 }, { k: 'logs', x: 1330, y: 360, r: 24, a: 20 }, { k: 'logs', x: 1180, y: 1060, r: 24, a: -10 }, { k: 'logs', x: 2170, y: 830, r: 24, a: 14 }, { k: 'stump', x: 1090, y: 390, r: 13, a: 0 }, { k: 'stump', x: 1390, y: 1190, r: 13, a: 0 }, { k: 'stump', x: 1560, y: 620, r: 13, a: 0 }, { k: 'cart', x: 1750, y: 820, r: 17, a: 10 }, { k: 'toadstools', x: 700, y: 560, r: 13, a: 0 }, { k: 'toadstools', x: 1840, y: 980, r: 13, a: 0 }, { k: 'tent', x: 110, y: 650, r: 24, a: 0 }, { k: 'tent', x: 120, y: 820, r: 22, a: 0 }, { k: 'banner', x: 300, y: 660, r: 20, a: 0 }],
      olive: [
        { when: { k: 'entered', i: 2, j: 0 }, who: { k: 'squad', name: 'Yard guard' }, do: { k: 'attack', i: 2, j: 0 }, banner: ['The yard empties', 'The yard guard runs to the Stave shed, my lord. Who is watching the others?'] },
        { when: { k: 'entered', i: 2, j: 0 }, who: { k: 'squad', name: 'Yard riders' }, do: { k: 'attack', i: 2, j: 0 } },
        { when: { k: 'entered', i: 2, j: 2 }, who: { k: 'squad', name: 'Yard guard' }, do: { k: 'attack', i: 2, j: 2 }, banner: ['The yard empties', "The yard guard runs to the Fletcher's hall, my lord. Who is watching the others?"] },
        { when: { k: 'entered', i: 2, j: 2 }, who: { k: 'squad', name: 'Yard riders' }, do: { k: 'attack', i: 2, j: 2 } },
        { when: { k: 'time', t: 150 }, who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 6 }] }, do: { k: 'goal' }, banner: ['More of them', 'Swords on the forest road, from the east.'] },
        { when: { k: 'targets', n: 1 }, who: { k: 'new', from: 1, men: [{ k: 'tank', n: 4 }, { k: 'rifle', n: 7 }] }, do: { k: 'goal' }, banner: ['They saw the smoke', 'Knights and swords from the north, my lord.'] },
        { when: { k: 'targets', n: 2 }, who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 9 }, { k: 'mg', n: 5 }] }, do: { k: 'goal' }, banner: ['One left', 'They all run to the last one. So must we!'] },
        { when: { k: 'after', step: 5, wait: 45 }, who: { k: 'new', from: 2, men: [{ k: 'bazooka', n: 6 }, { k: 'firepot', n: 3 }] }, do: { k: 'goal' } },
        { when: { k: 'after', step: 6, wait: 25 }, who: { k: 'new', from: 2, men: [{ k: 'bazooka', n: 6 }, { k: 'horse', n: 5 }] }, do: { k: 'goal' } },
      ],
      anchors: { rally: { x: 250, y: 760 }, rifles1: { x: 330, y: 690 }, rifles2: { x: 330, y: 790 } },
      tape: { x: 60, y: 620, w: 300, h: 230 },
      entries: [{ x: 2375, y: 730 }, { x: 1255, y: 40 }, { x: 1255, y: 1410 }],
      goal: { type: 'destroy', survive: 600, road: 0, trucks: 3, need: 2, targets: [{ name: 'Stave shed', x: 1240, y: 310 }, { name: 'String loft', x: 2090, y: 760 }, { name: 'Fletcher\'s hall', x: 1250, y: 1130 }] },
      briefing: {
        intro: 'My lord, every arrow that falls on us was made here. Let us see that they make no more.\n- Burn the Stave shed (C1), the String loft (E2) and the Fletcher\'s hall (C3).\n- Stand at one with no enemy near, and the men will set it alight.\n- A strong guard waits in the yard (D2), and runs to whichever workshop is in trouble. Trouble one, and burn another.',
        tip: 'Light horse reach an empty workshop first. Keep swords for the guard.',
      },
      medals: { speed: [440, 540], carnage: [1900, 1750, 1400], thrift: [36, 28, 12] },
      reserves: 46,
      powers: ['smoke', 'supply', 'arty', 'napalm', 'air'],
      standardPowers: ['smoke', 'supply', 'arty', 'napalm', 'air'],
      specials: ['mg', 'horse', 'bazooka', 'firepot'],
      tier: 'medium',
      roster: [
        { id: 'rifles', start: true },
        { id: 'rifles', start: true },
        { id: 'mg', start: true },
        { id: 'horse', start: true },
        { id: 'bazooka', start: true },
        { id: 'firepot' },
      ],
      seeds: { map: 4700, ground: 4700 },
    },
    {
      id: 'c-wolfpit',
      name: 'Wolfpit',
      sub: 'The forest fort',
      biome: 'swamp',
      time: 'dusk',
      music: 'depths',
      intel: 'marble',
      size: { w: 2350, h: 1500 },
      sectors: { xs: [420, 850, 1250, 1940], ys: [400, 1100] },
      lines: [
        { k: 'road', w: 18, pts: [{ x: -10, y: 750 }, { x: 220, y: 750 }, { x: 560, y: 770 }, { x: 900, y: 740 }, { x: 1290, y: 750 }, { x: 1600, y: 750 }] },
        { k: 'road', w: 12, pts: [{ x: 560, y: 770 }, { x: 680, y: 520 }, { x: 840, y: 290 }, { x: 1180, y: 240 }, { x: 1600, y: 250 }, { x: 1960, y: 280 }, { x: 2090, y: 480 }, { x: 2090, y: 750 }, { x: 2360, y: 760 }] },
        { k: 'road', w: 12, pts: [{ x: 560, y: 770 }, { x: 690, y: 1010 }, { x: 860, y: 1220 }, { x: 1200, y: 1270 }, { x: 1600, y: 1250 }, { x: 1960, y: 1220 }, { x: 2090, y: 1020 }, { x: 2090, y: 760 }] },
      ],
      areas: [
        { k: 'wood', pts: [{ x: 0, y: -14 }, { x: 157, y: -14 }, { x: 313, y: -14 }, { x: 470, y: -14 }, { x: 627, y: -14 }, { x: 783, y: -14 }, { x: 940, y: -14 }, { x: 1097, y: -14 }, { x: 1253, y: -14 }, { x: 1410, y: -14 }, { x: 1567, y: -14 }, { x: 1723, y: -14 }, { x: 1880, y: -14 }, { x: 2037, y: -14 }, { x: 2193, y: -14 }, { x: 2350, y: -14 }, { x: 2350, y: 60 }, { x: 2193, y: 61 }, { x: 2037, y: 95 }, { x: 1880, y: 74 }, { x: 1723, y: 68 }, { x: 1567, y: 67 }, { x: 1410, y: 85 }, { x: 1253, y: 93 }, { x: 1097, y: 90 }, { x: 940, y: 76 }, { x: 783, y: 48 }, { x: 627, y: 57 }, { x: 470, y: 87 }, { x: 313, y: 79 }, { x: 157, y: 53 }, { x: 0, y: 94 }] },
        { k: 'wood', pts: [{ x: 0, y: 1514 }, { x: 157, y: 1514 }, { x: 313, y: 1514 }, { x: 470, y: 1514 }, { x: 627, y: 1514 }, { x: 783, y: 1514 }, { x: 940, y: 1514 }, { x: 1097, y: 1514 }, { x: 1253, y: 1514 }, { x: 1410, y: 1514 }, { x: 1567, y: 1514 }, { x: 1723, y: 1514 }, { x: 1880, y: 1514 }, { x: 2037, y: 1514 }, { x: 2193, y: 1514 }, { x: 2350, y: 1514 }, { x: 2350, y: 1409 }, { x: 2193, y: 1429 }, { x: 2037, y: 1453 }, { x: 1880, y: 1415 }, { x: 1723, y: 1417 }, { x: 1567, y: 1420 }, { x: 1410, y: 1423 }, { x: 1253, y: 1445 }, { x: 1097, y: 1446 }, { x: 940, y: 1422 }, { x: 783, y: 1424 }, { x: 627, y: 1450 }, { x: 470, y: 1454 }, { x: 313, y: 1446 }, { x: 157, y: 1402 }, { x: 0, y: 1422 }] },
        { k: 'wood', pts: [{ x: -14, y: 0 }, { x: -14, y: 160 }, { x: -14, y: 320 }, { x: -14, y: 480 }, { x: 130, y: 480 }, { x: 149, y: 320 }, { x: 100, y: 160 }, { x: 159, y: 0 }] },
        { k: 'wood', pts: [{ x: -14, y: 1020 }, { x: -14, y: 1180 }, { x: -14, y: 1340 }, { x: -14, y: 1500 }, { x: 148, y: 1500 }, { x: 135, y: 1340 }, { x: 92, y: 1180 }, { x: 156, y: 1020 }] },
        { k: 'wood', pts: [{ x: 2364, y: 0 }, { x: 2364, y: 187 }, { x: 2364, y: 373 }, { x: 2364, y: 560 }, { x: 2291, y: 560 }, { x: 2288, y: 373 }, { x: 2294, y: 187 }, { x: 2270, y: 0 }] },
        { k: 'wood', pts: [{ x: 2364, y: 960 }, { x: 2364, y: 1140 }, { x: 2364, y: 1320 }, { x: 2364, y: 1500 }, { x: 2294, y: 1500 }, { x: 2262, y: 1320 }, { x: 2291, y: 1140 }, { x: 2295, y: 960 }] },
        { k: 'wood', pts: [{ x: 896, y: 422 }, { x: 976, y: 453 }, { x: 1006, y: 525 }, { x: 966, y: 593 }, { x: 884, y: 623 }, { x: 801, y: 590 }, { x: 779, y: 515 }, { x: 809, y: 443 }] },
        { k: 'wood', pts: [{ x: 978, y: 1031 }, { x: 913, y: 1062 }, { x: 840, y: 1049 }, { x: 796, y: 992 }, { x: 815, y: 924 }, { x: 885, y: 884 }, { x: 969, y: 901 }, { x: 996, y: 969 }] },
        { k: 'wood', pts: [{ x: 1378, y: 401 }, { x: 1360, y: 368 }, { x: 1424, y: 342 }, { x: 1526, y: 331 }, { x: 1617, y: 351 }, { x: 1651, y: 383 }, { x: 1584, y: 411 }, { x: 1471, y: 423 }] },
        { k: 'wood', pts: [{ x: 1634, y: 1122 }, { x: 1652, y: 1155 }, { x: 1563, y: 1179 }, { x: 1451, y: 1173 }, { x: 1385, y: 1149 }, { x: 1377, y: 1116 }, { x: 1462, y: 1095 }, { x: 1576, y: 1093 }] },
        { k: 'wood', pts: [{ x: 539, y: 380 }, { x: 548, y: 441 }, { x: 498, y: 492 }, { x: 407, y: 504 }, { x: 330, y: 464 }, { x: 325, y: 397 }, { x: 385, y: 351 }, { x: 470, y: 343 }] },
        { k: 'wood', pts: [{ x: 508, y: 1032 }, { x: 543, y: 1087 }, { x: 534, y: 1147 }, { x: 459, y: 1177 }, { x: 370, y: 1171 }, { x: 336, y: 1113 }, { x: 349, y: 1055 }, { x: 422, y: 1026 }] },
        { k: 'wood', pts: [{ x: 407, y: 642 }, { x: 421, y: 617 }, { x: 450, y: 599 }, { x: 485, y: 610 }, { x: 499, y: 640 }, { x: 485, y: 669 }, { x: 452, y: 681 }, { x: 420, y: 669 }] },
        { k: 'wood', pts: [{ x: 2195, y: 1147 }, { x: 2202, y: 1177 }, { x: 2183, y: 1205 }, { x: 2146, y: 1206 }, { x: 2115, y: 1190 }, { x: 2105, y: 1158 }, { x: 2131, y: 1133 }, { x: 2168, y: 1125 }] },
        { k: 'wood', pts: [{ x: 724, y: 347 }, { x: 693, y: 345 }, { x: 663, y: 332 }, { x: 662, y: 302 }, { x: 685, y: 280 }, { x: 717, y: 283 }, { x: 747, y: 296 }, { x: 742, y: 324 }] },
        { k: 'wood', pts: [{ x: 405, y: 1298 }, { x: 398, y: 1324 }, { x: 369, y: 1340 }, { x: 338, y: 1328 }, { x: 326, y: 1302 }, { x: 334, y: 1276 }, { x: 363, y: 1263 }, { x: 396, y: 1271 }] },
        { k: 'wood', pts: [{ x: 2077, y: 232 }, { x: 2094, y: 202 }, { x: 2134, y: 191 }, { x: 2167, y: 214 }, { x: 2176, y: 247 }, { x: 2151, y: 272 }, { x: 2115, y: 281 }, { x: 2081, y: 264 }] },
        { k: 'wood', pts: [{ x: 801, y: 1241 }, { x: 824, y: 1265 }, { x: 812, y: 1296 }, { x: 781, y: 1315 }, { x: 746, y: 1302 }, { x: 722, y: 1277 }, { x: 741, y: 1249 }, { x: 768, y: 1233 }] },
        { k: 'wood', pts: [{ x: 542, y: 169 }, { x: 562, y: 195 }, { x: 565, y: 225 }, { x: 537, y: 243 }, { x: 499, y: 249 }, { x: 475, y: 223 }, { x: 481, y: 192 }, { x: 504, y: 170 }] },
        { k: 'wood', pts: [{ x: 809, y: 205 }, { x: 782, y: 195 }, { x: 773, y: 171 }, { x: 786, y: 149 }, { x: 813, y: 143 }, { x: 836, y: 154 }, { x: 845, y: 175 }, { x: 838, y: 199 }] },
        { k: 'wood', pts: [{ x: 327, y: 934 }, { x: 321, y: 967 }, { x: 284, y: 985 }, { x: 243, y: 974 }, { x: 228, y: 940 }, { x: 237, y: 905 }, { x: 276, y: 888 }, { x: 318, y: 899 }] },
        { k: 'wood', pts: [{ x: 1763, y: 1177 }, { x: 1742, y: 1157 }, { x: 1743, y: 1130 }, { x: 1767, y: 1109 }, { x: 1800, y: 1114 }, { x: 1820, y: 1135 }, { x: 1821, y: 1163 }, { x: 1794, y: 1180 }] },
        { k: 'wood', pts: [{ x: 561, y: 1316 }, { x: 550, y: 1293 }, { x: 555, y: 1269 }, { x: 580, y: 1257 }, { x: 606, y: 1264 }, { x: 622, y: 1283 }, { x: 616, y: 1308 }, { x: 591, y: 1321 }] },
        { k: 'wood', pts: [{ x: 492, y: 846 }, { x: 522, y: 843 }, { x: 547, y: 857 }, { x: 549, y: 883 }, { x: 534, y: 904 }, { x: 504, y: 906 }, { x: 484, y: 890 }, { x: 474, y: 867 }] },
        { k: 'wood', pts: [{ x: 292, y: 255 }, { x: 267, y: 257 }, { x: 247, y: 243 }, { x: 240, y: 219 }, { x: 263, y: 203 }, { x: 289, y: 202 }, { x: 314, y: 215 }, { x: 317, y: 242 }] },
        { k: 'wood', pts: [{ x: 1817, y: 197 }, { x: 1800, y: 216 }, { x: 1775, y: 213 }, { x: 1751, y: 202 }, { x: 1749, y: 178 }, { x: 1767, y: 159 }, { x: 1794, y: 162 }, { x: 1813, y: 176 }] },
        { k: 'wood', pts: [{ x: 2198, y: 901 }, { x: 2163, y: 909 }, { x: 2136, y: 887 }, { x: 2134, y: 856 }, { x: 2160, y: 837 }, { x: 2195, y: 829 }, { x: 2216, y: 853 }, { x: 2223, y: 882 }] },
        { k: 'wood', pts: [{ x: 1225, y: 1117 }, { x: 1256, y: 1115 }, { x: 1275, y: 1137 }, { x: 1269, y: 1163 }, { x: 1247, y: 1183 }, { x: 1214, y: 1179 }, { x: 1192, y: 1157 }, { x: 1197, y: 1129 }] },
      ],
      crossings: [],
      obstacles: [
        // the fort: a wall all round and one gate, which opens into a pen under the towers
        { k: 'palisade', x: 1290, y: 450, w: 10, h: 258 }, { k: 'palisade', x: 1290, y: 708, w: 12, h: 84, gate: true }, { k: 'palisade', x: 1290, y: 792, w: 10, h: 258 },
        { k: 'palisade', x: 1290, y: 440, w: 600, h: 10 }, { k: 'palisade', x: 1290, y: 1050, w: 600, h: 10 }, { k: 'palisade', x: 1880, y: 450, w: 10, h: 600 },
        // the pen: an inner wall with a gate of its own
        { k: 'palisade', x: 1500, y: 600, w: 10, h: 108 }, { k: 'palisade', x: 1500, y: 708, w: 12, h: 84, gate: true }, { k: 'palisade', x: 1500, y: 792, w: 10, h: 108 },
        { k: 'palisade', x: 1300, y: 590, w: 210, h: 10 }, { k: 'palisade', x: 1300, y: 900, w: 210, h: 10 },
        { k: 'pill', x: 1310, y: 640, w: 42, h: 32, crew: 'mg' }, { k: 'pill', x: 1310, y: 830, w: 42, h: 32, crew: 'mg' }, { k: 'pill', x: 1525, y: 640, w: 42, h: 32, crew: 'mg' }, { k: 'pill', x: 1525, y: 830, w: 42, h: 32, crew: 'mg' }, { k: 'pill', x: 1400, y: 545, w: 42, h: 32, crew: 'mg' }, { k: 'pill', x: 1400, y: 922, w: 42, h: 32, crew: 'mg' },
        { k: 'bld', x: 1720, y: 520, w: 110, h: 56 }, { k: 'bld', x: 1730, y: 920, w: 70, h: 50 }, { k: 'bld', x: 1590, y: 490, w: 60, h: 46 },
        { k: 'scrub', x: 1128, y: 587, r: 30 }, { k: 'scrub', x: 1121, y: 584, r: 25 }, { k: 'scrub', x: 1118, y: 577, r: 24 }, { k: 'scrub', x: 1151, y: 552, r: 24 },
        { k: 'scrub', x: 1110, y: 958, r: 29 }, { k: 'scrub', x: 1131, y: 935, r: 27 }, { k: 'scrub', x: 1168, y: 957, r: 30 }, { k: 'scrub', x: 1097, y: 948, r: 35 },
        { k: 'scrub', x: 1997, y: 420, r: 25 }, { k: 'scrub', x: 1970, y: 438, r: 29 }, { k: 'scrub', x: 1988, y: 445, r: 32 }, { k: 'scrub', x: 1992, y: 391, r: 24 }, { k: 'scrub', x: 2004, y: 415, r: 34 },
        { k: 'scrub', x: 2019, y: 1116, r: 29 }, { k: 'scrub', x: 2035, y: 1106, r: 35 }, { k: 'scrub', x: 1958, y: 1108, r: 29 }, { k: 'scrub', x: 2032, y: 1121, r: 27 }, { k: 'scrub', x: 1983, y: 1076, r: 30 },
        { k: 'scrub', x: 679, y: 772, r: 25 }, { k: 'scrub', x: 667, y: 757, r: 25 }, { k: 'scrub', x: 688, y: 788, r: 35 }, { k: 'scrub', x: 670, y: 726, r: 34 }, { k: 'scrub', x: 746, y: 767, r: 26 },
        { k: 'scrub', x: 1079, y: 324, r: 35 }, { k: 'scrub', x: 1062, y: 282, r: 29 }, { k: 'scrub', x: 1081, y: 314, r: 28 }, { k: 'scrub', x: 1122, y: 281, r: 30 },
        { k: 'scrub', x: 1138, y: 1211, r: 25 }, { k: 'scrub', x: 1069, y: 1208, r: 28 }, { k: 'scrub', x: 1089, y: 1199, r: 31 }, { k: 'scrub', x: 1137, y: 1185, r: 31 },
        { k: 'rock', x: 1050, y: 700, r: 20 }, { k: 'rock', x: 1060, y: 820, r: 18 }, { k: 'rock', x: 2180, y: 640, r: 22 },
      ],
      points: [
        { id: 'start', name: 'Camp', x: 200, y: 750, r: 65, owner: 'khaki', base: true },
        { id: 'fort', name: 'Wolfpit', x: 1710, y: 750, r: 95, owner: 'olive' },
      ],
      garrisons: [
        { name: 'Gate archers', key: 'A', men: [{ k: 'mg', x: 1550, y: 700 }, { k: 'mg', x: 1550, y: 726 }, { k: 'mg', x: 1550, y: 752 }, { k: 'mg', x: 1550, y: 778 }, { k: 'mg', x: 1550, y: 804 }, { k: 'mg', x: 1580, y: 700 }, { k: 'mg', x: 1580, y: 726 }, { k: 'mg', x: 1580, y: 752 }, { k: 'mg', x: 1580, y: 778 }] },
        { name: 'Gate pikes', key: 'P', men: [{ k: 'bazooka', x: 1620, y: 680 }, { k: 'bazooka', x: 1646, y: 680 }, { k: 'bazooka', x: 1620, y: 706 }, { k: 'bazooka', x: 1646, y: 706 }, { k: 'bazooka', x: 1620, y: 732 }, { k: 'bazooka', x: 1646, y: 732 }] },
        { name: 'Fort guard', key: 'G', men: [{ k: 'rifle', x: 1680, y: 720 }, { k: 'rifle', x: 1706, y: 720 }, { k: 'rifle', x: 1732, y: 720 }, { k: 'rifle', x: 1758, y: 720 }, { k: 'rifle', x: 1680, y: 746 }, { k: 'rifle', x: 1706, y: 746 }, { k: 'rifle', x: 1732, y: 746 }, { k: 'rifle', x: 1758, y: 746 }] },
        { name: 'Fort riders', key: 'K', men: [{ k: 'tank', x: 1700, y: 820 }, { k: 'tank', x: 1734, y: 820 }, { k: 'tank', x: 1768, y: 820 }] },
        { name: 'Fort pots', key: 'F', men: [{ k: 'firepot', x: 1600, y: 840 }, { k: 'firepot', x: 1626, y: 840 }, { k: 'firepot', x: 1652, y: 840 }] },
        { name: 'Road watch', key: 'W', men: [{ k: 'rifle', x: 900, y: 720 }, { k: 'rifle', x: 926, y: 720 }, { k: 'rifle', x: 952, y: 720 }, { k: 'rifle', x: 978, y: 720 }, { k: 'rifle', x: 1004, y: 720 }] },
        { name: 'North watch', key: 'N', men: [{ k: 'rifle', x: 1180, y: 220 }, { k: 'rifle', x: 1206, y: 220 }, { k: 'rifle', x: 1232, y: 220 }, { k: 'rifle', x: 1258, y: 220 }, { k: 'mg', x: 1290, y: 220 }, { k: 'mg', x: 1316, y: 220 }] },
        { name: 'South watch', key: 'S', men: [{ k: 'bazooka', x: 1180, y: 1260 }, { k: 'bazooka', x: 1206, y: 1260 }, { k: 'bazooka', x: 1232, y: 1260 }, { k: 'bazooka', x: 1258, y: 1260 }, { k: 'bazooka', x: 1284, y: 1260 }] },
        { name: 'Back watch', key: 'B', men: [{ k: 'rifle', x: 2080, y: 560 }, { k: 'rifle', x: 2106, y: 560 }, { k: 'rifle', x: 2132, y: 560 }, { k: 'rifle', x: 2158, y: 560 }] },
      ],
      props: [{ k: 'marble', x: 1950, y: 1330, r: 30, a: 0 }, { k: 'logs', x: 1020, y: 650, r: 26, a: 80 }, { k: 'logs', x: 980, y: 860, r: 24, a: -70 }, { k: 'stump', x: 1100, y: 640, r: 13, a: 0 }, { k: 'stump', x: 1160, y: 850, r: 13, a: 0 }, { k: 'stump', x: 1200, y: 700, r: 12, a: 0 }, { k: 'stump', x: 2030, y: 820, r: 13, a: 0 }, { k: 'toadstools', x: 760, y: 420, r: 13, a: 0 }, { k: 'toadstools', x: 1980, y: 620, r: 13, a: 0 }, { k: 'cart', x: 1780, y: 680, r: 17, a: 80 }, { k: 'tent', x: 110, y: 670, r: 24, a: 0 }, { k: 'tent', x: 120, y: 850, r: 22, a: 0 }, { k: 'banner', x: 300, y: 680, r: 20, a: 0 }],
      olive: [
        { when: { k: 'time', t: 150 }, who: { k: 'new', from: 1, men: [{ k: 'rifle', n: 6 }] }, do: { k: 'goal' }, banner: ['From behind', 'Swords on the north road, my lord.'] },
        { when: { k: 'entered', i: 2, j: 1 }, who: { k: 'new', from: 2, men: [{ k: 'tank', n: 3 }] }, do: { k: 'goal' }, banner: ['Riders', 'Knights from the south road. Pikes, guard the sappers!'] },
        { when: { k: 'entered', i: 4, j: 1 }, who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 6 }, { k: 'mg', n: 3 }] }, do: { k: 'goal' }, banner: ['They have found us', 'More of them behind the fort, my lord. Finish the wall!'] },
        { when: { k: 'captured', id: 'fort' }, who: { k: 'new', from: 1, men: [{ k: 'rifle', n: 7 }, { k: 'tank', n: 3 }] }, do: { k: 'goal' }, banner: ['They want it back', 'Swords and knights from the north. Hold the fort!'] },
        { when: { k: 'after', step: 3, wait: 40 }, who: { k: 'new', from: 0, men: [{ k: 'bazooka', n: 6 }, { k: 'mg', n: 4 }] }, do: { k: 'goal' } },
        { when: { k: 'after', step: 3, wait: 70 }, who: { k: 'new', from: 2, men: [{ k: 'rifle', n: 8 }, { k: 'firepot', n: 3 }] }, do: { k: 'goal' }, banner: ['The last of them', 'Everyone they have left is coming, my lord.'] },
      ],
      anchors: { rally: { x: 240, y: 780 }, rifles1: { x: 330, y: 700 }, rifles2: { x: 330, y: 810 } },
      tape: { x: 60, y: 640, w: 300, h: 230 },
      entries: [{ x: 2325, y: 760 }, { x: 1960, y: 40 }, { x: 1960, y: 1460 }],
      goal: { type: 'hold', survive: 600, road: 0, trucks: 3, need: 2, targets: [] },
      briefing: {
        intro: 'My lord, the gate of Wolfpit stands ready for us, and that is what troubles me. The hunters who built it named it well.\n- Behind the gate (C2) is a pen, with towers on every side. Do not go in that way.\n- Our sappers can cut through any wall. The roads north and south lead round to the back (E2), where there are no towers.\n- Take the fort (D2) and hold it.',
        tip: 'Pick the sappers, then press the wall you want down. Give them company while they work.',
      },
      medals: { speed: [660, 780], carnage: [1500, 1400, 1100], thrift: [34, 26, 12] },
      reserves: 50,
      powers: ['smoke', 'supply', 'arty', 'napalm', 'air'],
      standardPowers: ['smoke', 'supply', 'arty', 'napalm', 'air'],
      specials: ['mg', 'sapper', 'bazooka', 'tank'],
      tier: 'medium',
      roster: [
        { id: 'rifles', start: true },
        { id: 'rifles', start: true },
        { id: 'mg', start: true },
        { id: 'sapper', start: true },
        { id: 'bazooka', start: true },
        { id: 'tank', start: true },
      ],
      seeds: { map: 4800, ground: 4800 },
    },
    {
      id: 'c-goatstair',
      name: 'Goat Stair',
      sub: 'The narrow pass',
      biome: 'alpine',
      time: 'noon',
      music: 'fleeting',
      intel: 'corkscrew',
      size: { w: 2300, h: 1450 },
      sectors: { xs: [420, 1000, 1700], ys: [660, 1010] },
      lines: [
        { k: 'cliff', w: 26, pts: [{ x: 760, y: 645 }, { x: 940, y: 605 }, { x: 1160, y: 592 }, { x: 1400, y: 600 }, { x: 1620, y: 588 }, { x: 1790, y: 618 }] },
        { k: 'cliff', w: 26, pts: [{ x: 600, y: 225 }, { x: 860, y: 190 }, { x: 1120, y: 198 }, { x: 1420, y: 180 }, { x: 1720, y: 196 }, { x: 2000, y: 170 }] },
        { k: 'road', w: 16, pts: [{ x: -10, y: 850 }, { x: 230, y: 850 }, { x: 560, y: 880 }, { x: 860, y: 860 }, { x: 1150, y: 815 }, { x: 1450, y: 805 }, { x: 1750, y: 800 }, { x: 2000, y: 810 }, { x: 2310, y: 790 }] },
        { k: 'road', w: 12, pts: [{ x: 560, y: 880 }, { x: 590, y: 740 }, { x: 650, y: 560 }, { x: 820, y: 480 }, { x: 1100, y: 475 }, { x: 1400, y: 480 }, { x: 1680, y: 470 }, { x: 1880, y: 520 }, { x: 1980, y: 650 }, { x: 2000, y: 810 }] },
      ],
      areas: [
        { k: 'wood', pts: [{ x: 0, y: -14 }, { x: 187, y: -14 }, { x: 373, y: -14 }, { x: 560, y: -14 }, { x: 560, y: 109 }, { x: 373, y: 100 }, { x: 187, y: 96 }, { x: 0, y: 89 }] },
        { k: 'wood', pts: [{ x: 2060, y: -14 }, { x: 2140, y: -14 }, { x: 2220, y: -14 }, { x: 2300, y: -14 }, { x: 2300, y: 70 }, { x: 2220, y: 46 }, { x: 2140, y: 96 }, { x: 2060, y: 85 }] },
        { k: 'wood', pts: [{ x: 440, y: -14 }, { x: 690, y: -14 }, { x: 680, y: 120 }, { x: 640, y: 230 }, { x: 570, y: 290 }, { x: 480, y: 220 }] },
        { k: 'wood', pts: [{ x: 1900, y: -14 }, { x: 2110, y: -14 }, { x: 2090, y: 130 }, { x: 2040, y: 220 }, { x: 1960, y: 215 }] },
        { k: 'wood', pts: [{ x: 800, y: 1464 }, { x: 840, y: 1290 }, { x: 960, y: 1120 }, { x: 1120, y: 1040 }, { x: 1300, y: 1010 }, { x: 1520, y: 1000 }, { x: 1700, y: 1030 }, { x: 1820, y: 1120 }, { x: 1880, y: 1290 }, { x: 1900, y: 1464 }] },
        { k: 'wood', pts: [{ x: 0, y: 1464 }, { x: 160, y: 1464 }, { x: 320, y: 1464 }, { x: 480, y: 1464 }, { x: 640, y: 1464 }, { x: 800, y: 1464 }, { x: 800, y: 1392 }, { x: 640, y: 1380 }, { x: 480, y: 1400 }, { x: 320, y: 1356 }, { x: 160, y: 1370 }, { x: 0, y: 1353 }] },
        { k: 'wood', pts: [{ x: 1900, y: 1464 }, { x: 2033, y: 1464 }, { x: 2167, y: 1464 }, { x: 2300, y: 1464 }, { x: 2300, y: 1387 }, { x: 2167, y: 1400 }, { x: 2033, y: 1364 }, { x: 1900, y: 1366 }] },
        { k: 'wood', pts: [{ x: -14, y: 0 }, { x: -14, y: 173 }, { x: -14, y: 347 }, { x: -14, y: 520 }, { x: 60, y: 520 }, { x: 98, y: 347 }, { x: 107, y: 173 }, { x: 67, y: 0 }] },
        { k: 'wood', pts: [{ x: -14, y: 1200 }, { x: -14, y: 1283 }, { x: -14, y: 1367 }, { x: -14, y: 1450 }, { x: 57, y: 1450 }, { x: 88, y: 1367 }, { x: 58, y: 1283 }, { x: 100, y: 1200 }] },
        { k: 'wood', pts: [{ x: 2314, y: 0 }, { x: 2314, y: 100 }, { x: 2314, y: 200 }, { x: 2314, y: 300 }, { x: 2244, y: 300 }, { x: 2244, y: 200 }, { x: 2207, y: 100 }, { x: 2256, y: 0 }] },
        { k: 'wood', pts: [{ x: 2314, y: 1250 }, { x: 2314, y: 1317 }, { x: 2314, y: 1383 }, { x: 2314, y: 1450 }, { x: 2202, y: 1450 }, { x: 2240, y: 1383 }, { x: 2207, y: 1317 }, { x: 2201, y: 1250 }] },
        { k: 'hill', pts: [{ x: 381, y: 1111 }, { x: 430, y: 1078 }, { x: 491, y: 1049 }, { x: 565, y: 1065 }, { x: 622, y: 1099 }, { x: 625, y: 1150 }, { x: 572, y: 1184 }, { x: 508, y: 1201 }, { x: 443, y: 1187 }, { x: 400, y: 1155 }] },
        { k: 'hill', pts: [{ x: 2198, y: 1088 }, { x: 2159, y: 1125 }, { x: 2091, y: 1124 }, { x: 2022, y: 1118 }, { x: 1994, y: 1075 }, { x: 2001, y: 1032 }, { x: 2038, y: 992 }, { x: 2111, y: 987 }, { x: 2171, y: 1007 }, { x: 2209, y: 1044 }] },
        { k: 'wood', pts: [{ x: 2171, y: 586 }, { x: 2158, y: 570 }, { x: 2157, y: 548 }, { x: 2180, y: 540 }, { x: 2204, y: 537 }, { x: 2218, y: 556 }, { x: 2216, y: 577 }, { x: 2195, y: 590 }] },
        { k: 'wood', pts: [{ x: 325, y: 276 }, { x: 298, y: 274 }, { x: 281, y: 258 }, { x: 277, y: 236 }, { x: 297, y: 222 }, { x: 323, y: 216 }, { x: 345, y: 233 }, { x: 347, y: 259 }] },
        { k: 'wood', pts: [{ x: 1988, y: 344 }, { x: 1992, y: 375 }, { x: 1979, y: 407 }, { x: 1940, y: 405 }, { x: 1903, y: 395 }, { x: 1899, y: 360 }, { x: 1922, y: 335 }, { x: 1957, y: 327 }] },
        { k: 'wood', pts: [{ x: 1743, y: 353 }, { x: 1769, y: 375 }, { x: 1767, y: 407 }, { x: 1737, y: 424 }, { x: 1705, y: 419 }, { x: 1680, y: 401 }, { x: 1683, y: 371 }, { x: 1710, y: 355 }] },
        { k: 'wood', pts: [{ x: 267, y: 664 }, { x: 252, y: 681 }, { x: 225, y: 685 }, { x: 210, y: 666 }, { x: 209, y: 646 }, { x: 225, y: 631 }, { x: 250, y: 627 }, { x: 270, y: 642 }] },
        { k: 'wood', pts: [{ x: 899, y: 383 }, { x: 877, y: 398 }, { x: 848, y: 393 }, { x: 839, y: 371 }, { x: 843, y: 350 }, { x: 863, y: 336 }, { x: 888, y: 344 }, { x: 906, y: 360 }] },
        { k: 'wood', pts: [{ x: 295, y: 1203 }, { x: 275, y: 1225 }, { x: 246, y: 1233 }, { x: 220, y: 1220 }, { x: 209, y: 1195 }, { x: 225, y: 1173 }, { x: 254, y: 1167 }, { x: 279, y: 1178 }] },
        { k: 'wood', pts: [{ x: 970, y: 40 }, { x: 987, y: 53 }, { x: 984, y: 74 }, { x: 964, y: 86 }, { x: 941, y: 81 }, { x: 930, y: 66 }, { x: 932, y: 47 }, { x: 949, y: 37 }] },
      ],
      crossings: [],
      obstacles: [
        { k: 'bags', x: 1215, y: 715, w: 10, h: 70 }, { k: 'bags', x: 1215, y: 860, w: 10, h: 70 }, { k: 'bags', x: 1930, y: 700, w: 10, h: 60 }, { k: 'bags', x: 1930, y: 850, w: 10, h: 60 },
        { k: 'bld', x: 2070, y: 690, w: 86, h: 56 }, { k: 'bld', x: 2080, y: 870, w: 60, h: 46 },
        { k: 'rock', x: 1050, y: 930, r: 26 }, { k: 'rock', x: 1090, y: 700, r: 20 }, { k: 'rock', x: 1580, y: 910, r: 24 }, { k: 'rock', x: 1640, y: 690, r: 18 }, { k: 'rock', x: 780, y: 770, r: 24 }, { k: 'rock', x: 960, y: 420, r: 20 }, { k: 'rock', x: 1500, y: 330, r: 22 }, { k: 'rock', x: 1190, y: 330, r: 16 },
        { k: 'scrub', x: 440, y: 609, r: 36 }, { k: 'scrub', x: 372, y: 657, r: 34 }, { k: 'scrub', x: 372, y: 660, r: 28 }, { k: 'scrub', x: 428, y: 606, r: 25 }, { k: 'scrub', x: 388, y: 672, r: 26 },
        { k: 'scrub', x: 1148, y: 441, r: 35 }, { k: 'scrub', x: 1119, y: 413, r: 30 }, { k: 'scrub', x: 1149, y: 401, r: 33 },
        { k: 'scrub', x: 1821, y: 448, r: 24 }, { k: 'scrub', x: 1831, y: 410, r: 28 }, { k: 'scrub', x: 1808, y: 450, r: 28 },
        { k: 'scrub', x: 1858, y: 953, r: 28 }, { k: 'scrub', x: 1804, y: 930, r: 25 }, { k: 'scrub', x: 1788, y: 962, r: 36 }, { k: 'scrub', x: 1790, y: 922, r: 36 },
        { k: 'scrub', x: 703, y: 994, r: 27 }, { k: 'scrub', x: 708, y: 1021, r: 29 }, { k: 'scrub', x: 693, y: 972, r: 35 }, { k: 'scrub', x: 658, y: 1000, r: 34 },
        { k: 'rock', x: 2216, y: 898, r: 16 }, { k: 'rock', x: 251, y: 485, r: 16 }, { k: 'rock', x: 369, y: 480, r: 12 }, { k: 'rock', x: 1388, y: 72, r: 17 }, { k: 'rock', x: 765, y: 65, r: 13 }, { k: 'rock', x: 727, y: 1263, r: 23 }, { k: 'rock', x: 1286, y: 82, r: 20 }, { k: 'rock', x: 802, y: 1184, r: 23 }, { k: 'rock', x: 2019, y: 665, r: 13 }, { k: 'rock', x: 535, y: 501, r: 23 }, { k: 'rock', x: 408, y: 368, r: 22 }, { k: 'rock', x: 1932, y: 1133, r: 14 }, { k: 'rock', x: 1360, y: 323, r: 13 }, { k: 'rock', x: 2086, y: 1300, r: 17 }, { k: 'rock', x: 1554, y: 272, r: 22 }, { k: 'rock', x: 1420, y: 259, r: 14 }, { k: 'rock', x: 939, y: 1033, r: 13 }, { k: 'rock', x: 789, y: 986, r: 16 },
      ],
      points: [
        { id: 'start', name: 'Camp', x: 220, y: 850, r: 65, owner: 'khaki', base: true },
        { id: 'pass', name: 'Goat Stair', x: 1400, y: 800, r: 88, owner: 'olive' },
        { id: 'toll', name: 'Toll house', x: 2010, y: 800, r: 88, owner: 'olive' },
      ],
      garrisons: [
        { name: 'Pass pikes', key: 'P', men: [{ k: 'bazooka', x: 1245, y: 740 }, { k: 'bazooka', x: 1271, y: 740 }, { k: 'bazooka', x: 1245, y: 766 }, { k: 'bazooka', x: 1271, y: 766 }, { k: 'bazooka', x: 1245, y: 792 }, { k: 'bazooka', x: 1271, y: 792 }, { k: 'bazooka', x: 1245, y: 818 }, { k: 'bazooka', x: 1271, y: 818 }] },
        { name: 'Pass archers', key: 'A', men: [{ k: 'mg', x: 1330, y: 700 }, { k: 'mg', x: 1356, y: 700 }, { k: 'mg', x: 1382, y: 700 }, { k: 'mg', x: 1408, y: 700 }, { k: 'mg', x: 1330, y: 726 }, { k: 'mg', x: 1356, y: 726 }, { k: 'mg', x: 1382, y: 726 }, { k: 'mg', x: 1408, y: 726 }] },
        { name: 'Pass guard', key: 'G', men: [{ k: 'rifle', x: 1390, y: 830 }, { k: 'rifle', x: 1416, y: 830 }, { k: 'rifle', x: 1442, y: 830 }, { k: 'rifle', x: 1468, y: 830 }, { k: 'rifle', x: 1494, y: 830 }, { k: 'rifle', x: 1390, y: 856 }, { k: 'rifle', x: 1416, y: 856 }, { k: 'rifle', x: 1442, y: 856 }, { k: 'rifle', x: 1468, y: 856 }] },
        { name: 'Ledge watch', key: 'L', men: [{ k: 'rifle', x: 900, y: 470 }, { k: 'rifle', x: 926, y: 470 }, { k: 'rifle', x: 952, y: 470 }, { k: 'rifle', x: 900, y: 496 }, { k: 'rifle', x: 926, y: 496 }, { k: 'rifle', x: 952, y: 496 }, { k: 'mg', x: 960, y: 530 }, { k: 'mg', x: 986, y: 530 }, { k: 'mg', x: 1012, y: 530 }] },
        { name: 'Ledge pikes', key: 'C', men: [{ k: 'bazooka', x: 1380, y: 450 }, { k: 'bazooka', x: 1406, y: 450 }, { k: 'bazooka', x: 1432, y: 450 }, { k: 'bazooka', x: 1458, y: 450 }, { k: 'bazooka', x: 1484, y: 450 }] },
        { name: 'Toll knights', key: 'K', men: [{ k: 'tank', x: 2040, y: 770 }, { k: 'tank', x: 2074, y: 770 }, { k: 'tank', x: 2040, y: 804 }, { k: 'tank', x: 2074, y: 804 }] },
        { name: 'Toll guard', key: 'T', men: [{ k: 'rifle', x: 1960, y: 750 }, { k: 'rifle', x: 1986, y: 750 }, { k: 'rifle', x: 2012, y: 750 }, { k: 'rifle', x: 2038, y: 750 }, { k: 'rifle', x: 1960, y: 776 }, { k: 'rifle', x: 1986, y: 776 }, { k: 'rifle', x: 2012, y: 776 }] },
        { name: 'Toll archers', key: 'B', men: [{ k: 'mg', x: 1990, y: 860 }, { k: 'mg', x: 2016, y: 860 }, { k: 'mg', x: 2042, y: 860 }, { k: 'mg', x: 2068, y: 860 }, { k: 'mg', x: 2094, y: 860 }] },
      ],
      props: [{ k: 'corkscrew', x: 1560, y: 540, r: 44, a: 14 }, { k: 'logs', x: 2170, y: 790, r: 22, a: 80 }, { k: 'cart', x: 2190, y: 860, r: 17, a: 10 }, { k: 'stump', x: 740, y: 900, r: 12, a: 0 }, { k: 'stump', x: 560, y: 1010, r: 12, a: 0 }, { k: 'tent', x: 110, y: 760, r: 24, a: 0 }, { k: 'tent', x: 120, y: 950, r: 22, a: 0 }, { k: 'banner', x: 300, y: 770, r: 20, a: 0 }],
      olive: [
        { when: { k: 'time', t: 140 }, who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 6 }] }, do: { k: 'goal' }, banner: ['More of them', 'Swords on the pass road, my lord.'] },
        { when: { k: 'entered', i: 2, j: 0 }, who: { k: 'new', from: 1, men: [{ k: 'rifle', n: 5 }] }, do: { k: 'attack', i: 2, j: 0 }, banner: ['They want the ledge', 'They climb up from the far side. Keep swords beside the archers!'] },
        { when: { k: 'captured', id: 'pass' }, who: { k: 'new', from: 0, men: [{ k: 'tank', n: 4 }, { k: 'rifle', n: 4 }] }, do: { k: 'goal' }, banner: ['Riders', 'Knights in the pass. Now it is narrow for them!'] },
        { when: { k: 'captured', id: 'toll' }, who: { k: 'new', from: 2, men: [{ k: 'rifle', n: 7 }, { k: 'mg', n: 4 }] }, do: { k: 'goal' }, banner: ['They want the road', 'Swords and bows from the south-east.'] },
        { when: { k: 'after', step: 2, wait: 50 }, who: { k: 'new', from: 1, men: [{ k: 'bazooka', n: 5 }, { k: 'mg', n: 3 }] }, do: { k: 'attack', i: 2, j: 0 } },
        { when: { k: 'after', step: 3, wait: 50 }, who: { k: 'new', from: 0, men: [{ k: 'tank', n: 4 }, { k: 'bazooka', n: 5 }] }, do: { k: 'goal' } },
        { when: { k: 'after', step: 3, wait: 95 }, who: { k: 'new', from: 1, men: [{ k: 'rifle', n: 7 }, { k: 'horse', n: 4 }] }, do: { k: 'goal' }, banner: ['Down the mountain', 'Swords and light horse from the north-east.'] },
        { when: { k: 'after', step: 6, wait: 25 }, who: { k: 'new', from: 2, men: [{ k: 'rifle', n: 7 }, { k: 'mg', n: 4 }] }, do: { k: 'goal' }, banner: ['The last of them', 'They send everyone they have left. Stand fast!'] },
        { when: { k: 'after', step: 3, wait: 30 }, who: { k: 'step', step: 1 }, do: { k: 'goal' } },
        { when: { k: 'after', step: 3, wait: 100 }, who: { k: 'step', step: 4 }, do: { k: 'goal' } },
      ],
      anchors: { rally: { x: 260, y: 880 }, rifles1: { x: 350, y: 790 }, rifles2: { x: 350, y: 910 } },
      tape: { x: 60, y: 740, w: 300, h: 230 },
      entries: [{ x: 2275, y: 790 }, { x: 2210, y: 150 }, { x: 2275, y: 1180 }],
      goal: { type: 'hold', survive: 600, road: 0, trucks: 3, need: 2, targets: [] },
      briefing: {
        intro: 'My lord, the high road goes through a crack in the mountain, and they are sitting in it.\n- Take the pass at Goat Stair (C2) and the Toll house beyond it (D2), and hold both.\n- A path climbs to a ledge above the pass (C1). Men up there see far and shoot far, and no sword can reach them from below.\n- The pass is narrow. Whoever walks in first will not enjoy it.',
        tip: 'Archers on the ledge first. When the pass has thinned out, walk in.',
      },
      medals: { speed: [480, 600], carnage: [2100, 1900, 1500], thrift: [36, 28, 12] },
      reserves: 46,
      powers: ['smoke', 'supply', 'arty', 'napalm', 'air'],
      standardPowers: ['smoke', 'supply', 'arty', 'napalm', 'air'],
      specials: ['mg', 'bazooka', 'tank'],
      tier: 'medium',
      roster: [
        { id: 'rifles', start: true },
        { id: 'rifles', start: true },
        { id: 'mg', start: true },
        { id: 'mg', start: true },
        { id: 'bazooka', start: true },
        { id: 'tank' },
      ],
      seeds: { map: 4910, ground: 4910 },
    },
    {
      id: 'c-twobridges',
      name: 'Two Bridges',
      sub: 'Hold for the relief',
      biome: 'alpine',
      time: 'sunset',
      music: 'steadfast',
      intel: 'ruler',
      size: { w: 2300, h: 1400 },
      sectors: { xs: [380, 800, 1500, 1950], ys: [520, 900] },
      lines: [
        { k: 'ravine', w: 60, pts: [{ x: 1260, y: -10 }, { x: 1225, y: 180 }, { x: 1180, y: 400 }, { x: 1200, y: 560 }, { x: 1235, y: 700 }, { x: 1200, y: 850 }, { x: 1180, y: 1000 }, { x: 1205, y: 1180 }, { x: 1185, y: 1410 }] },
        { k: 'cliff', w: 26, pts: [{ x: 1500, y: 640 }, { x: 1640, y: 610 }, { x: 1800, y: 625 }, { x: 1960, y: 600 }] },
        { k: 'road', w: 14, pts: [{ x: 2310, y: 380 }, { x: 1900, y: 385 }, { x: 1500, y: 415 }, { x: 1180, y: 400 }, { x: 900, y: 440 }, { x: 720, y: 570 }, { x: 560, y: 700 }] },
        { k: 'road', w: 14, pts: [{ x: 2310, y: 1020 }, { x: 1900, y: 1025 }, { x: 1500, y: 985 }, { x: 1180, y: 1000 }, { x: 900, y: 960 }, { x: 720, y: 830 }, { x: 560, y: 700 }] },
        { k: 'road', w: 14, pts: [{ x: -10, y: 700 }, { x: 200, y: 700 }, { x: 560, y: 700 }] },
      ],
      areas: [
        { k: 'wood', pts: [{ x: 0, y: -14 }, { x: 169, y: -14 }, { x: 337, y: -14 }, { x: 506, y: -14 }, { x: 674, y: -14 }, { x: 843, y: -14 }, { x: 1011, y: -14 }, { x: 1180, y: -14 }, { x: 1180, y: 52 }, { x: 1011, y: 68 }, { x: 843, y: 50 }, { x: 674, y: 88 }, { x: 506, y: 79 }, { x: 337, y: 97 }, { x: 169, y: 85 }, { x: 0, y: 51 }] },
        { k: 'wood', pts: [{ x: 1330, y: -14 }, { x: 1492, y: -14 }, { x: 1653, y: -14 }, { x: 1815, y: -14 }, { x: 1977, y: -14 }, { x: 2138, y: -14 }, { x: 2300, y: -14 }, { x: 2300, y: 69 }, { x: 2138, y: 99 }, { x: 1977, y: 92 }, { x: 1815, y: 100 }, { x: 1653, y: 69 }, { x: 1492, y: 61 }, { x: 1330, y: 91 }] },
        { k: 'wood', pts: [{ x: 0, y: 1414 }, { x: 159, y: 1414 }, { x: 317, y: 1414 }, { x: 476, y: 1414 }, { x: 634, y: 1414 }, { x: 793, y: 1414 }, { x: 951, y: 1414 }, { x: 1110, y: 1414 }, { x: 1110, y: 1301 }, { x: 951, y: 1335 }, { x: 793, y: 1348 }, { x: 634, y: 1333 }, { x: 476, y: 1340 }, { x: 317, y: 1329 }, { x: 159, y: 1315 }, { x: 0, y: 1329 }] },
        { k: 'wood', pts: [{ x: 1270, y: 1414 }, { x: 1442, y: 1414 }, { x: 1613, y: 1414 }, { x: 1785, y: 1414 }, { x: 1957, y: 1414 }, { x: 2128, y: 1414 }, { x: 2300, y: 1414 }, { x: 2300, y: 1312 }, { x: 2128, y: 1341 }, { x: 1957, y: 1351 }, { x: 1785, y: 1337 }, { x: 1613, y: 1328 }, { x: 1442, y: 1321 }, { x: 1270, y: 1302 }] },
        { k: 'wood', pts: [{ x: -14, y: 0 }, { x: -14, y: 187 }, { x: -14, y: 373 }, { x: -14, y: 560 }, { x: 120, y: 560 }, { x: 121, y: 373 }, { x: 88, y: 187 }, { x: 127, y: 0 }] },
        { k: 'wood', pts: [{ x: -14, y: 840 }, { x: -14, y: 1027 }, { x: -14, y: 1213 }, { x: -14, y: 1400 }, { x: 88, y: 1400 }, { x: 119, y: 1213 }, { x: 112, y: 1027 }, { x: 114, y: 840 }] },
        { k: 'wood', pts: [{ x: 2314, y: 0 }, { x: 2314, y: 90 }, { x: 2314, y: 180 }, { x: 2314, y: 270 }, { x: 2224, y: 270 }, { x: 2238, y: 180 }, { x: 2248, y: 90 }, { x: 2227, y: 0 }] },
        { k: 'wood', pts: [{ x: 2314, y: 1130 }, { x: 2314, y: 1220 }, { x: 2314, y: 1310 }, { x: 2314, y: 1400 }, { x: 2230, y: 1400 }, { x: 2215, y: 1310 }, { x: 2247, y: 1220 }, { x: 2228, y: 1130 }] },
        { k: 'hill', pts: [{ x: 869, y: 234 }, { x: 910, y: 198 }, { x: 981, y: 197 }, { x: 1050, y: 213 }, { x: 1076, y: 256 }, { x: 1071, y: 303 }, { x: 1012, y: 334 }, { x: 936, y: 342 }, { x: 877, y: 313 }, { x: 839, y: 274 }] },
        { k: 'hill', pts: [{ x: 940, y: 1051 }, { x: 1009, y: 1070 }, { x: 1068, y: 1099 }, { x: 1075, y: 1149 }, { x: 1030, y: 1188 }, { x: 960, y: 1212 }, { x: 882, y: 1200 }, { x: 841, y: 1158 }, { x: 835, y: 1113 }, { x: 880, y: 1079 }] },
        { k: 'wood', pts: [{ x: 417, y: 256 }, { x: 463, y: 311 }, { x: 455, y: 372 }, { x: 380, y: 410 }, { x: 286, y: 401 }, { x: 245, y: 347 }, { x: 242, y: 287 }, { x: 321, y: 252 }] },
        { k: 'wood', pts: [{ x: 301, y: 1014 }, { x: 390, y: 1002 }, { x: 468, y: 1038 }, { x: 478, y: 1100 }, { x: 423, y: 1151 }, { x: 334, y: 1147 }, { x: 267, y: 1117 }, { x: 248, y: 1061 }] },
        { k: 'wood', pts: [{ x: 603, y: 1115 }, { x: 643, y: 1110 }, { x: 679, y: 1125 }, { x: 679, y: 1158 }, { x: 663, y: 1184 }, { x: 628, y: 1199 }, { x: 593, y: 1181 }, { x: 593, y: 1148 }] },
        { k: 'wood', pts: [{ x: 702, y: 376 }, { x: 685, y: 407 }, { x: 647, y: 412 }, { x: 615, y: 398 }, { x: 603, y: 368 }, { x: 617, y: 337 }, { x: 655, y: 335 }, { x: 689, y: 344 }] },
        { k: 'wood', pts: [{ x: 2147, y: 523 }, { x: 2128, y: 535 }, { x: 2103, y: 534 }, { x: 2092, y: 515 }, { x: 2090, y: 494 }, { x: 2113, y: 485 }, { x: 2134, y: 488 }, { x: 2147, y: 503 }] },
        { k: 'wood', pts: [{ x: 1612, y: 1106 }, { x: 1605, y: 1125 }, { x: 1584, y: 1139 }, { x: 1557, y: 1133 }, { x: 1546, y: 1111 }, { x: 1552, y: 1087 }, { x: 1578, y: 1076 }, { x: 1601, y: 1087 }] },
        { k: 'wood', pts: [{ x: 2275, y: 839 }, { x: 2274, y: 864 }, { x: 2251, y: 880 }, { x: 2221, y: 879 }, { x: 2202, y: 858 }, { x: 2208, y: 833 }, { x: 2228, y: 814 }, { x: 2256, y: 823 }] },
        { k: 'wood', pts: [{ x: 361, y: 864 }, { x: 360, y: 891 }, { x: 337, y: 906 }, { x: 309, y: 911 }, { x: 290, y: 892 }, { x: 284, y: 866 }, { x: 309, y: 852 }, { x: 337, y: 846 }] },
        { k: 'wood', pts: [{ x: 1456, y: 855 }, { x: 1439, y: 829 }, { x: 1441, y: 796 }, { x: 1478, y: 785 }, { x: 1514, y: 790 }, { x: 1530, y: 819 }, { x: 1520, y: 848 }, { x: 1490, y: 861 }] },
        { k: 'wood', pts: [{ x: 1703, y: 319 }, { x: 1682, y: 343 }, { x: 1646, y: 340 }, { x: 1619, y: 319 }, { x: 1616, y: 286 }, { x: 1645, y: 263 }, { x: 1681, y: 270 }, { x: 1705, y: 290 }] },
        { k: 'wood', pts: [{ x: 1925, y: 963 }, { x: 1891, y: 973 }, { x: 1867, y: 952 }, { x: 1855, y: 926 }, { x: 1872, y: 901 }, { x: 1905, y: 894 }, { x: 1938, y: 907 }, { x: 1940, y: 938 }] },
      ],
      crossings: [{ k: 'bridge', x: 1180, y: 400, r: 32, blow: true }, { k: 'bridge', x: 1180, y: 1000, r: 32, stone: true }],
      obstacles: [
        { k: 'bags', x: 1040, y: 330, w: 10, h: 60 }, { k: 'bags', x: 1040, y: 440, w: 10, h: 60 }, { k: 'bags', x: 1040, y: 910, w: 10, h: 60 }, { k: 'bags', x: 1040, y: 1030, w: 10, h: 60 }, { k: 'bags', x: 690, y: 620, w: 10, h: 60 }, { k: 'bags', x: 690, y: 740, w: 10, h: 60 },
        { k: 'bld', x: 440, y: 590, w: 84, h: 54 }, { k: 'bld', x: 420, y: 760, w: 66, h: 48 }, { k: 'bld', x: 560, y: 560, w: 56, h: 42 },
        { k: 'rock', x: 1080, y: 680, r: 26 }, { k: 'rock', x: 1000, y: 740, r: 18 }, { k: 'rock', x: 1360, y: 780, r: 24 }, { k: 'rock', x: 1420, y: 560, r: 20 }, { k: 'rock', x: 1700, y: 820, r: 24 }, { k: 'rock', x: 880, y: 640, r: 18 },
        { k: 'scrub', x: 1384, y: 232, r: 32 }, { k: 'scrub', x: 1382, y: 221, r: 30 }, { k: 'scrub', x: 1345, y: 222, r: 26 }, { k: 'scrub', x: 1354, y: 230, r: 26 },
        { k: 'scrub', x: 1348, y: 1158, r: 29 }, { k: 'scrub', x: 1400, y: 1166, r: 27 }, { k: 'scrub', x: 1426, y: 1129, r: 29 }, { k: 'scrub', x: 1370, y: 1154, r: 25 },
        { k: 'scrub', x: 847, y: 293, r: 24 }, { k: 'scrub', x: 829, y: 277, r: 31 }, { k: 'scrub', x: 807, y: 305, r: 35 }, { k: 'scrub', x: 845, y: 295, r: 34 },
        { k: 'scrub', x: 811, y: 1123, r: 26 }, { k: 'scrub', x: 808, y: 1134, r: 35 }, { k: 'scrub', x: 837, y: 1136, r: 28 }, { k: 'scrub', x: 831, y: 1102, r: 25 },
        { k: 'scrub', x: 1656, y: 507, r: 26 }, { k: 'scrub', x: 1662, y: 525, r: 29 }, { k: 'scrub', x: 1644, y: 483, r: 27 }, { k: 'scrub', x: 1693, y: 492, r: 36 },
        { k: 'rock', x: 180, y: 249, r: 21 }, { k: 'rock', x: 835, y: 1003, r: 15 }, { k: 'rock', x: 1384, y: 634, r: 15 }, { k: 'rock', x: 176, y: 643, r: 18 }, { k: 'rock', x: 1473, y: 1106, r: 17 }, { k: 'rock', x: 2092, y: 964, r: 17 }, { k: 'rock', x: 1813, y: 1239, r: 20 }, { k: 'rock', x: 764, y: 920, r: 15 }, { k: 'rock', x: 1043, y: 717, r: 14 }, { k: 'rock', x: 844, y: 767, r: 16 }, { k: 'rock', x: 570, y: 1246, r: 15 }, { k: 'rock', x: 612, y: 980, r: 15 }, { k: 'rock', x: 2236, y: 453, r: 15 }, { k: 'rock', x: 730, y: 1241, r: 14 }, { k: 'rock', x: 1865, y: 822, r: 13 }, { k: 'rock', x: 757, y: 448, r: 17 },
      ],
      points: [
        { id: 'start', name: 'Cairn Hold', x: 560, y: 700, r: 80, owner: 'khaki', base: true },
      ],
      garrisons: [
        { name: 'North scouts', key: 'N', men: [{ k: 'rifle', x: 1420, y: 380 }, { k: 'rifle', x: 1446, y: 380 }, { k: 'rifle', x: 1472, y: 380 }, { k: 'rifle', x: 1498, y: 380 }] },
        { name: 'South scouts', key: 'S', men: [{ k: 'mg', x: 1430, y: 980 }, { k: 'mg', x: 1456, y: 980 }, { k: 'mg', x: 1482, y: 980 }] },
      ],
      props: [{ k: 'ruler', x: 1400, y: 690, r: 70, a: 64 }, { k: 'logs', x: 1020, y: 540, r: 22, a: 30 }, { k: 'logs', x: 500, y: 860, r: 22, a: 0 }, { k: 'cart', x: 640, y: 820, r: 17, a: -20 }, { k: 'stump', x: 860, y: 360, r: 12, a: 0 }, { k: 'stump', x: 820, y: 1040, r: 12, a: 0 }, { k: 'tent', x: 340, y: 640, r: 24, a: 0 }, { k: 'tent', x: 340, y: 780, r: 22, a: 0 }, { k: 'banner', x: 640, y: 600, r: 20, a: 0 }],
      olive: [
        { when: { k: 'time', t: 50 }, who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 7 }] }, do: { k: 'goal' }, banner: ['The north bridge', 'Swords from the north-east, my lord.'] },
        { when: { k: 'time', t: 100 }, who: { k: 'new', from: 1, men: [{ k: 'rifle', n: 6 }, { k: 'mg', n: 4 }] }, do: { k: 'goal' }, banner: ['The south bridge', 'And now from the south-east. They mean to come over both.'] },
        { when: { k: 'time', t: 155 }, who: { k: 'new', from: 0, men: [{ k: 'tank', n: 5 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 160 }, who: { k: 'new', from: 1, men: [{ k: 'bazooka', n: 7 }, { k: 'rifle', n: 3 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 215 }, who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 8 }, { k: 'mg', n: 5 }] }, do: { k: 'goal' }, banner: ['Both bridges', 'Swords and bows on both roads!'] },
        { when: { k: 'time', t: 220 }, who: { k: 'new', from: 1, men: [{ k: 'rifle', n: 7 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 275 }, who: { k: 'new', from: 0, men: [{ k: 'tank', n: 5 }, { k: 'horse', n: 4 }] }, do: { k: 'goal' }, banner: ['Riders', 'Knights from the north-east. Pikes!'] },
        { when: { k: 'time', t: 282 }, who: { k: 'new', from: 1, men: [{ k: 'mg', n: 6 }, { k: 'bazooka', n: 6 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 335 }, who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 8 }, { k: 'firepot', n: 4 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 340 }, who: { k: 'new', from: 1, men: [{ k: 'rifle', n: 8 }] }, do: { k: 'goal' }, banner: ['Fire', 'Fire-pots among the swords. Do not stand close together!'] },
        { when: { k: 'time', t: 390 }, who: { k: 'new', from: 0, men: [{ k: 'tank', n: 6 }, { k: 'bazooka', n: 6 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 394 }, who: { k: 'new', from: 1, men: [{ k: 'rifle', n: 10 }, { k: 'mg', n: 6 }] }, do: { k: 'goal' }, banner: ['Banners in the west', 'Our relief is on the road, my lord. One more time!'] },
      ],
      anchors: { rally: { x: 620, y: 730 }, rifles1: { x: 770, y: 560 }, rifles2: { x: 770, y: 850 } },
      tape: { x: 400, y: 560, w: 300, h: 280 },
      entries: [{ x: 2275, y: 380 }, { x: 2275, y: 1020 }],
      goal: { type: 'survive', survive: 480, road: 0, trucks: 3, need: 2, targets: [] },
      briefing: {
        intro: 'My lord, the relief is eight minutes away, and the violet host is not.\n- Hold Cairn Hold (B2) until our men come up the west road.\n- They have two bridges to choose from. The north one (C1) is timber, and our sappers have brought their picks.\n- Leave the stone bridge (C3). It has stood for five hundred years, and it is where we want them.',
        tip: 'Pick the sappers, then press the timber bridge. Then put everyone at the other one.',
      },
      medals: { speed: [480, 481], carnage: [2200, 2000, 1500], thrift: [36, 28, 12] },
      reserves: 46,
      powers: ['smoke', 'supply', 'arty', 'napalm', 'air'],
      standardPowers: ['smoke', 'supply', 'arty', 'napalm', 'air'],
      specials: ['mg', 'bazooka', 'sapper', 'firepot'],
      tier: 'medium',
      roster: [
        { id: 'rifles', start: true },
        { id: 'rifles', start: true },
        { id: 'mg', start: true },
        { id: 'bazooka', start: true },
        { id: 'sapper', start: true },
        { id: 'firepot' },
      ],
      seeds: { map: 4920, ground: 4920 },
    },
    {
      id: 'c-beacons',
      name: 'Beacon Night',
      sub: 'Three fires',
      biome: 'alpine',
      time: 'night',
      music: 'wrath',
      intel: 'candle',
      size: { w: 2400, h: 1500 },
      sectors: { xs: [430, 850, 1400, 2000], ys: [540, 1000] },
      lines: [
        { k: 'cliff', w: 26, pts: [{ x: 860, y: 470 }, { x: 1000, y: 455 }, { x: 1150, y: 470 }, { x: 1300, y: 445 }] },
        { k: 'cliff', w: 26, pts: [{ x: 1600, y: 880 }, { x: 1740, y: 905 }, { x: 1880, y: 880 }] },
        { k: 'cliff', w: 26, pts: [{ x: 960, y: 1360 }, { x: 1130, y: 1385 }, { x: 1290, y: 1355 }] },
        { k: 'road', w: 16, pts: [{ x: -10, y: 780 }, { x: 230, y: 780 }, { x: 560, y: 790 }, { x: 900, y: 800 }, { x: 1200, y: 770 }, { x: 1500, y: 740 }, { x: 1730, y: 730 }, { x: 2060, y: 740 }, { x: 2410, y: 730 }] },
        { k: 'road', w: 12, pts: [{ x: 560, y: 790 }, { x: 600, y: 600 }, { x: 690, y: 420 }, { x: 860, y: 310 }, { x: 1080, y: 300 }, { x: 1330, y: 320 }, { x: 1480, y: 470 }, { x: 1500, y: 740 }] },
        { k: 'road', w: 12, pts: [{ x: 560, y: 790 }, { x: 640, y: 980 }, { x: 800, y: 1130 }, { x: 1130, y: 1190 }, { x: 1400, y: 1160 }, { x: 1530, y: 1000 }, { x: 1500, y: 740 }] },
        { k: 'road', w: 12, pts: [{ x: 1330, y: 320 }, { x: 1380, y: 140 }, { x: 1370, y: -10 }] },
        { k: 'road', w: 12, pts: [{ x: 1400, y: 1160 }, { x: 1500, y: 1320 }, { x: 1480, y: 1510 }] },
      ],
      areas: [
        { k: 'wood', pts: [{ x: 0, y: -14 }, { x: 159, y: -14 }, { x: 318, y: -14 }, { x: 476, y: -14 }, { x: 635, y: -14 }, { x: 794, y: -14 }, { x: 952, y: -14 }, { x: 1111, y: -14 }, { x: 1270, y: -14 }, { x: 1270, y: 72 }, { x: 1111, y: 99 }, { x: 952, y: 62 }, { x: 794, y: 67 }, { x: 635, y: 72 }, { x: 476, y: 99 }, { x: 318, y: 59 }, { x: 159, y: 77 }, { x: 0, y: 95 }] },
        { k: 'wood', pts: [{ x: 1480, y: -14 }, { x: 1633, y: -14 }, { x: 1787, y: -14 }, { x: 1940, y: -14 }, { x: 2093, y: -14 }, { x: 2247, y: -14 }, { x: 2400, y: -14 }, { x: 2400, y: 88 }, { x: 2247, y: 60 }, { x: 2093, y: 69 }, { x: 1940, y: 79 }, { x: 1787, y: 51 }, { x: 1633, y: 71 }, { x: 1480, y: 60 }] },
        { k: 'wood', pts: [{ x: 0, y: 1514 }, { x: 153, y: 1514 }, { x: 307, y: 1514 }, { x: 460, y: 1514 }, { x: 613, y: 1514 }, { x: 767, y: 1514 }, { x: 920, y: 1514 }, { x: 1073, y: 1514 }, { x: 1227, y: 1514 }, { x: 1380, y: 1514 }, { x: 1380, y: 1401 }, { x: 1227, y: 1447 }, { x: 1073, y: 1441 }, { x: 920, y: 1442 }, { x: 767, y: 1412 }, { x: 613, y: 1404 }, { x: 460, y: 1441 }, { x: 307, y: 1426 }, { x: 153, y: 1455 }, { x: 0, y: 1410 }] },
        { k: 'wood', pts: [{ x: 1590, y: 1514 }, { x: 1752, y: 1514 }, { x: 1914, y: 1514 }, { x: 2076, y: 1514 }, { x: 2238, y: 1514 }, { x: 2400, y: 1514 }, { x: 2400, y: 1414 }, { x: 2238, y: 1422 }, { x: 2076, y: 1420 }, { x: 1914, y: 1429 }, { x: 1752, y: 1422 }, { x: 1590, y: 1440 }] },
        { k: 'wood', pts: [{ x: -14, y: 0 }, { x: -14, y: 187 }, { x: -14, y: 373 }, { x: -14, y: 560 }, { x: 111, y: 560 }, { x: 91, y: 373 }, { x: 130, y: 187 }, { x: 76, y: 0 }] },
        { k: 'wood', pts: [{ x: -14, y: 1000 }, { x: -14, y: 1167 }, { x: -14, y: 1333 }, { x: -14, y: 1500 }, { x: 105, y: 1500 }, { x: 111, y: 1333 }, { x: 91, y: 1167 }, { x: 94, y: 1000 }] },
        { k: 'wood', pts: [{ x: 2414, y: 0 }, { x: 2414, y: 187 }, { x: 2414, y: 373 }, { x: 2414, y: 560 }, { x: 2354, y: 560 }, { x: 2323, y: 373 }, { x: 2314, y: 187 }, { x: 2336, y: 0 }] },
        { k: 'wood', pts: [{ x: 2414, y: 900 }, { x: 2414, y: 1050 }, { x: 2414, y: 1200 }, { x: 2414, y: 1350 }, { x: 2414, y: 1500 }, { x: 2325, y: 1500 }, { x: 2306, y: 1350 }, { x: 2305, y: 1200 }, { x: 2330, y: 1050 }, { x: 2342, y: 900 }] },
        { k: 'hill', pts: [{ x: 1876, y: 729 }, { x: 1836, y: 776 }, { x: 1776, y: 809 }, { x: 1697, y: 815 }, { x: 1628, y: 787 }, { x: 1596, y: 738 }, { x: 1590, y: 682 }, { x: 1652, y: 646 }, { x: 1723, y: 629 }, { x: 1804, y: 632 }, { x: 1843, y: 680 }] },
        { k: 'water', pts: [{ x: 964, y: 1023 }, { x: 910, y: 995 }, { x: 852, y: 969 }, { x: 870, y: 933 }, { x: 932, y: 910 }, { x: 1011, y: 902 }, { x: 1096, y: 906 }, { x: 1158, y: 933 }, { x: 1143, y: 968 }, { x: 1120, y: 1000 }, { x: 1051, y: 1019 }] },
        { k: 'wood', pts: [{ x: 1838, y: 381 }, { x: 1876, y: 327 }, { x: 1958, y: 295 }, { x: 2055, y: 316 }, { x: 2074, y: 379 }, { x: 2045, y: 434 }, { x: 1962, y: 470 }, { x: 1865, y: 444 }] },
        { k: 'wood', pts: [{ x: 1912, y: 1117 }, { x: 2002, y: 1095 }, { x: 2092, y: 1132 }, { x: 2109, y: 1202 }, { x: 2039, y: 1255 }, { x: 1943, y: 1252 }, { x: 1852, y: 1227 }, { x: 1855, y: 1162 }] },
        { k: 'wood', pts: [{ x: 347, y: 331 }, { x: 435, y: 318 }, { x: 498, y: 356 }, { x: 521, y: 410 }, { x: 493, y: 468 }, { x: 407, y: 471 }, { x: 332, y: 449 }, { x: 315, y: 390 }] },
        { k: 'wood', pts: [{ x: 479, y: 1228 }, { x: 398, y: 1228 }, { x: 337, y: 1198 }, { x: 318, y: 1143 }, { x: 369, y: 1100 }, { x: 442, y: 1092 }, { x: 513, y: 1118 }, { x: 531, y: 1179 }] },
        { k: 'wood', pts: [{ x: 1491, y: 309 }, { x: 1503, y: 330 }, { x: 1502, y: 352 }, { x: 1481, y: 366 }, { x: 1454, y: 363 }, { x: 1440, y: 344 }, { x: 1443, y: 322 }, { x: 1463, y: 307 }] },
        { k: 'wood', pts: [{ x: 596, y: 327 }, { x: 611, y: 306 }, { x: 640, y: 305 }, { x: 664, y: 316 }, { x: 664, y: 340 }, { x: 653, y: 362 }, { x: 624, y: 363 }, { x: 604, y: 349 }] },
        { k: 'wood', pts: [{ x: 342, y: 1013 }, { x: 317, y: 1037 }, { x: 280, y: 1029 }, { x: 257, y: 1005 }, { x: 264, y: 975 }, { x: 291, y: 956 }, { x: 329, y: 954 }, { x: 346, y: 984 }] },
        { k: 'wood', pts: [{ x: 670, y: 1245 }, { x: 689, y: 1257 }, { x: 699, y: 1274 }, { x: 691, y: 1295 }, { x: 666, y: 1303 }, { x: 643, y: 1292 }, { x: 635, y: 1272 }, { x: 645, y: 1251 }] },
        { k: 'wood', pts: [{ x: 311, y: 555 }, { x: 329, y: 573 }, { x: 325, y: 596 }, { x: 307, y: 617 }, { x: 276, y: 611 }, { x: 256, y: 592 }, { x: 256, y: 565 }, { x: 283, y: 550 }] },
        { k: 'wood', pts: [{ x: 1351, y: 537 }, { x: 1388, y: 537 }, { x: 1414, y: 561 }, { x: 1412, y: 594 }, { x: 1380, y: 610 }, { x: 1345, y: 612 }, { x: 1322, y: 588 }, { x: 1322, y: 557 }] },
        { k: 'wood', pts: [{ x: 1622, y: 1200 }, { x: 1646, y: 1197 }, { x: 1663, y: 1214 }, { x: 1657, y: 1234 }, { x: 1641, y: 1247 }, { x: 1617, y: 1247 }, { x: 1600, y: 1232 }, { x: 1605, y: 1212 }] },
        { k: 'wood', pts: [{ x: 1706, y: 173 }, { x: 1730, y: 165 }, { x: 1748, y: 179 }, { x: 1759, y: 198 }, { x: 1743, y: 214 }, { x: 1720, y: 223 }, { x: 1697, y: 212 }, { x: 1694, y: 190 }] },
        { k: 'wood', pts: [{ x: 464, y: 601 }, { x: 472, y: 581 }, { x: 494, y: 572 }, { x: 517, y: 578 }, { x: 532, y: 596 }, { x: 520, y: 616 }, { x: 500, y: 625 }, { x: 473, y: 623 }] },
        { k: 'wood', pts: [{ x: 2084, y: 186 }, { x: 2103, y: 164 }, { x: 2134, y: 152 }, { x: 2161, y: 169 }, { x: 2168, y: 195 }, { x: 2153, y: 218 }, { x: 2122, y: 230 }, { x: 2096, y: 213 }] },
        { k: 'wood', pts: [{ x: 1044, y: 654 }, { x: 1019, y: 632 }, { x: 1022, y: 598 }, { x: 1057, y: 586 }, { x: 1091, y: 589 }, { x: 1120, y: 611 }, { x: 1113, y: 646 }, { x: 1078, y: 663 }] },
        { k: 'wood', pts: [{ x: 1253, y: 1027 }, { x: 1282, y: 1010 }, { x: 1319, y: 1010 }, { x: 1341, y: 1035 }, { x: 1335, y: 1066 }, { x: 1310, y: 1090 }, { x: 1272, y: 1083 }, { x: 1246, y: 1059 }] },
      ],
      crossings: [],
      obstacles: [
        { k: 'bags', x: 960, y: 260, w: 10, h: 60 }, { k: 'bags', x: 1010, y: 1230, w: 10, h: 60 }, { k: 'bags', x: 1590, y: 690, w: 10, h: 70 }, { k: 'bags', x: 1870, y: 690, w: 10, h: 70 },
        { k: 'rock', x: 1180, y: 620, r: 24 }, { k: 'rock', x: 1240, y: 660, r: 16 }, { k: 'rock', x: 780, y: 640, r: 20 }, { k: 'rock', x: 1560, y: 560, r: 22 }, { k: 'rock', x: 1360, y: 930, r: 20 }, { k: 'rock', x: 2160, y: 600, r: 24 }, { k: 'rock', x: 2120, y: 900, r: 20 }, { k: 'rock', x: 760, y: 1290, r: 22 },
        { k: 'scrub', x: 790, y: 230, r: 29 }, { k: 'scrub', x: 745, y: 256, r: 30 }, { k: 'scrub', x: 795, y: 243, r: 25 }, { k: 'scrub', x: 776, y: 230, r: 32 },
        { k: 'scrub', x: 1240, y: 243, r: 31 }, { k: 'scrub', x: 1250, y: 207, r: 31 }, { k: 'scrub', x: 1220, y: 234, r: 30 }, { k: 'scrub', x: 1211, y: 205, r: 28 },
        { k: 'scrub', x: 917, y: 1074, r: 33 }, { k: 'scrub', x: 911, y: 1070, r: 32 }, { k: 'scrub', x: 871, y: 1072, r: 31 },
        { k: 'scrub', x: 1269, y: 1281, r: 30 }, { k: 'scrub', x: 1276, y: 1277, r: 24 }, { k: 'scrub', x: 1308, y: 1235, r: 26 }, { k: 'scrub', x: 1326, y: 1270, r: 27 },
        { k: 'scrub', x: 1615, y: 550, r: 32 }, { k: 'scrub', x: 1679, y: 497, r: 31 }, { k: 'scrub', x: 1637, y: 503, r: 28 }, { k: 'scrub', x: 1660, y: 510, r: 29 },
        { k: 'scrub', x: 1647, y: 1101, r: 32 }, { k: 'scrub', x: 1707, y: 1076, r: 34 }, { k: 'scrub', x: 1682, y: 1086, r: 31 }, { k: 'scrub', x: 1702, y: 1073, r: 25 },
        { k: 'scrub', x: 663, y: 873, r: 24 }, { k: 'scrub', x: 731, y: 889, r: 33 }, { k: 'scrub', x: 660, y: 888, r: 35 }, { k: 'scrub', x: 710, y: 886, r: 30 },
        { k: 'rock', x: 1688, y: 389, r: 13 }, { k: 'rock', x: 2066, y: 989, r: 17 }, { k: 'rock', x: 744, y: 192, r: 21 }, { k: 'rock', x: 764, y: 577, r: 19 }, { k: 'rock', x: 1215, y: 943, r: 23 }, { k: 'rock', x: 410, y: 255, r: 16 }, { k: 'rock', x: 1841, y: 247, r: 16 }, { k: 'rock', x: 2180, y: 981, r: 22 }, { k: 'rock', x: 892, y: 263, r: 15 }, { k: 'rock', x: 2210, y: 532, r: 23 }, { k: 'rock', x: 502, y: 904, r: 17 }, { k: 'rock', x: 1732, y: 1113, r: 16 }, { k: 'rock', x: 1873, y: 1049, r: 19 }, { k: 'rock', x: 950, y: 153, r: 16 }, { k: 'rock', x: 1368, y: 1235, r: 21 }, { k: 'rock', x: 1906, y: 560, r: 16 }, { k: 'rock', x: 658, y: 723, r: 22 }, { k: 'rock', x: 776, y: 1030, r: 23 },
      ],
      points: [
        { id: 'start', name: 'Camp', x: 210, y: 780, r: 65, owner: 'khaki', base: true },
      ],
      garrisons: [
        { name: 'Crow guard', key: 'C', men: [{ k: 'rifle', x: 1040, y: 300 }, { k: 'rifle', x: 1066, y: 300 }, { k: 'rifle', x: 1092, y: 300 }, { k: 'rifle', x: 1118, y: 300 }, { k: 'rifle', x: 1144, y: 300 }] },
        { name: 'Crow archers', key: 'A', men: [{ k: 'mg', x: 1160, y: 310 }, { k: 'mg', x: 1186, y: 310 }, { k: 'mg', x: 1212, y: 310 }] },
        { name: 'Tarn guard', key: 'T', men: [{ k: 'bazooka', x: 1080, y: 1220 }, { k: 'bazooka', x: 1106, y: 1220 }, { k: 'bazooka', x: 1132, y: 1220 }, { k: 'bazooka', x: 1158, y: 1220 }, { k: 'bazooka', x: 1184, y: 1220 }] },
        { name: 'Tarn archers', key: 'B', men: [{ k: 'mg', x: 1200, y: 1220 }, { k: 'mg', x: 1226, y: 1220 }, { k: 'mg', x: 1252, y: 1220 }] },
        { name: 'King\'s guard', key: 'K', men: [{ k: 'rifle', x: 1680, y: 740 }, { k: 'rifle', x: 1706, y: 740 }, { k: 'rifle', x: 1732, y: 740 }, { k: 'rifle', x: 1758, y: 740 }, { k: 'rifle', x: 1680, y: 766 }, { k: 'rifle', x: 1706, y: 766 }, { k: 'rifle', x: 1732, y: 766 }] },
        { name: 'King\'s archers', key: 'Q', men: [{ k: 'mg', x: 1770, y: 640 }, { k: 'mg', x: 1796, y: 640 }, { k: 'mg', x: 1822, y: 640 }, { k: 'mg', x: 1848, y: 640 }, { k: 'mg', x: 1874, y: 640 }] },
        { name: 'King\'s pikes', key: 'P', men: [{ k: 'bazooka', x: 1620, y: 690 }, { k: 'bazooka', x: 1646, y: 690 }, { k: 'bazooka', x: 1620, y: 716 }, { k: 'bazooka', x: 1646, y: 716 }, { k: 'bazooka', x: 1620, y: 742 }] },
        { name: 'Road watch', key: 'W', men: [{ k: 'rifle', x: 980, y: 770 }, { k: 'rifle', x: 1006, y: 770 }, { k: 'rifle', x: 1032, y: 770 }, { k: 'rifle', x: 1058, y: 770 }] },
      ],
      props: [{ k: 'candle', x: 870, y: 380, r: 46, a: -20 }, { k: 'lantern', x: 290, y: 700, r: 11, a: 0 }, { k: 'lantern', x: 1590, y: 800, r: 12, a: 0 }, { k: 'logs', x: 1180, y: 400, r: 22, a: 10 }, { k: 'logs', x: 1060, y: 1310, r: 22, a: -10 }, { k: 'logs', x: 1820, y: 650, r: 22, a: 40 }, { k: 'stump', x: 700, y: 330, r: 12, a: 0 }, { k: 'stump', x: 950, y: 1160, r: 12, a: 0 }, { k: 'tent', x: 110, y: 700, r: 24, a: 0 }, { k: 'tent', x: 120, y: 870, r: 22, a: 0 }, { k: 'banner', x: 300, y: 830, r: 20, a: 0 }],
      olive: [
        { when: { k: 'time', t: 95 }, who: { k: 'new', from: 1, men: [{ k: 'tank', n: 2 }] }, do: { k: 'goal' }, banner: ['The Crow Beacon', 'It calls knights from the north, my lord. They will not stop while it burns.'], while: 0 },
        { when: { k: 'time', t: 120 }, who: { k: 'new', from: 2, men: [{ k: 'rifle', n: 4 }] }, do: { k: 'goal' }, banner: ['The Tarn Beacon', 'It calls swords from the south.'], while: 1 },
        { when: { k: 'time', t: 150 }, who: { k: 'new', from: 0, men: [{ k: 'tank', n: 2 }, { k: 'rifle', n: 4 }] }, do: { k: 'goal' }, banner: ["The King's Beacon", 'It calls everyone else.'], while: 2 },
        { when: { k: 'time', t: 190 }, who: { k: 'new', from: 1, men: [{ k: 'tank', n: 3 }] }, do: { k: 'goal' }, while: 0 },
        { when: { k: 'time', t: 215 }, who: { k: 'new', from: 2, men: [{ k: 'rifle', n: 5 }, { k: 'mg', n: 2 }] }, do: { k: 'goal' }, while: 1 },
        { when: { k: 'time', t: 250 }, who: { k: 'new', from: 0, men: [{ k: 'horse', n: 4 }, { k: 'rifle', n: 4 }] }, do: { k: 'goal' }, while: 2 },
        { when: { k: 'time', t: 290 }, who: { k: 'new', from: 1, men: [{ k: 'tank', n: 3 }] }, do: { k: 'goal' }, while: 0 },
        { when: { k: 'time', t: 315 }, who: { k: 'new', from: 2, men: [{ k: 'rifle', n: 6 }, { k: 'mg', n: 3 }] }, do: { k: 'goal' }, while: 1 },
        { when: { k: 'time', t: 350 }, who: { k: 'new', from: 0, men: [{ k: 'tank', n: 3 }, { k: 'rifle', n: 5 }] }, do: { k: 'goal' }, while: 2 },
        { when: { k: 'time', t: 390 }, who: { k: 'new', from: 1, men: [{ k: 'tank', n: 4 }] }, do: { k: 'goal' }, while: 0 },
        { when: { k: 'time', t: 415 }, who: { k: 'new', from: 2, men: [{ k: 'rifle', n: 6 }, { k: 'mg', n: 3 }] }, do: { k: 'goal' }, while: 1 },
        { when: { k: 'time', t: 450 }, who: { k: 'new', from: 0, men: [{ k: 'horse', n: 5 }, { k: 'rifle', n: 5 }] }, do: { k: 'goal' }, while: 2 },
        { when: { k: 'time', t: 490 }, who: { k: 'new', from: 1, men: [{ k: 'tank', n: 4 }] }, do: { k: 'goal' }, while: 0 },
        { when: { k: 'time', t: 515 }, who: { k: 'new', from: 2, men: [{ k: 'rifle', n: 7 }, { k: 'mg', n: 3 }] }, do: { k: 'goal' }, while: 1 },
        { when: { k: 'time', t: 550 }, who: { k: 'new', from: 0, men: [{ k: 'tank', n: 4 }, { k: 'rifle', n: 6 }] }, do: { k: 'goal' }, while: 2 },
        { when: { k: 'targets', n: 2 }, who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 5 }, { k: 'mg', n: 4 }] }, do: { k: 'goal' }, banner: ['One left', 'They stand round the last fire, my lord. So must we.'] },
      ],
      anchors: { rally: { x: 250, y: 810 }, rifles1: { x: 330, y: 740 }, rifles2: { x: 330, y: 840 } },
      tape: { x: 60, y: 670, w: 300, h: 230 },
      entries: [{ x: 2375, y: 735 }, { x: 1372, y: 40 }, { x: 1482, y: 1460 }],
      goal: { type: 'destroy', survive: 600, road: 0, trucks: 3, need: 2, targets: [{ name: 'Crow Beacon', x: 1090, y: 360 }, { name: 'Tarn Beacon', x: 1130, y: 1270 }, { name: 'King\'s Beacon', x: 1730, y: 690 }], look: 'beacon', words: { charges: 'Snow on the {target}! Keep the enemy off them for {secs} seconds!', burning: 'The {target} is dark, my lord! {left} still lit.', last: 'The {target} is dark, my lord! That was the last of them!', gone: '{target} OUT', one: '{n} beacon', many: '{n} beacons', chip: 'Beacons lit: {n}/{total}', won: 'The peaks are dark', wonText: 'Every beacon is out, my lord, and nobody is left to answer them.' } },
      briefing: {
        intro: 'My lord, three fires on three peaks, and riders for every one of them. While a beacon burns, its men keep coming.\n- Put out the Crow Beacon (C1), the Tarn Beacon (C3) and the King\'s Beacon (D2).\n- Stand at one with no enemy near, and the men will smother it with snow.\n- The Crow calls knights from the north, the Tarn calls swords from the south, the King\'s calls both. When one goes dark, its road goes quiet.',
        tip: 'Which of their men do you like least? Put out that beacon first.',
      },
      medals: { speed: [360, 480], carnage: [1600, 1350, 1000], thrift: [36, 28, 12] },
      reserves: 48,
      powers: ['smoke', 'supply', 'arty', 'napalm', 'air'],
      standardPowers: ['smoke', 'supply', 'arty', 'napalm', 'air'],
      specials: ['bazooka', 'mg', 'tank', 'horse'],
      tier: 'medium',
      roster: [
        { id: 'rifles', start: true },
        { id: 'rifles', start: true },
        { id: 'bazooka', start: true },
        { id: 'mg', start: true },
        { id: 'tank', start: true },
        { id: 'horse' },
      ],
      seeds: { map: 4930, ground: 4930 },
    },
    {
      id: 'c-eaglesgate',
      name: 'Eagle\'s Gate',
      sub: 'The stone fort',
      biome: 'alpine',
      time: 'dusk',
      music: 'adam',
      intel: 'padlock',
      size: { w: 2350, h: 1500 },
      sectors: { xs: [420, 880, 1300, 1950], ys: [455, 1090] },
      lines: [
        { k: 'cliff', w: 26, pts: [{ x: 740, y: 432 }, { x: 900, y: 412 }, { x: 1100, y: 402 }, { x: 1340, y: 408 }, { x: 1600, y: 400 }, { x: 1830, y: 412 }, { x: 2010, y: 390 }] },
        { k: 'road', w: 18, pts: [{ x: -10, y: 770 }, { x: 220, y: 770 }, { x: 560, y: 780 }, { x: 880, y: 760 }, { x: 1330, y: 750 }, { x: 1640, y: 750 }, { x: 2000, y: 760 }, { x: 2360, y: 770 }] },
        { k: 'road', w: 12, pts: [{ x: 560, y: 780 }, { x: 590, y: 600 }, { x: 640, y: 420 }, { x: 740, y: 280 }, { x: 940, y: 240 }, { x: 1200, y: 260 }, { x: 1460, y: 270 }, { x: 1720, y: 290 }] },
        { k: 'road', w: 12, pts: [{ x: 560, y: 780 }, { x: 700, y: 960 }, { x: 820, y: 1200 }, { x: 840, y: 1510 }] },
      ],
      areas: [
        { k: 'wood', pts: [{ x: 0, y: -14 }, { x: 157, y: -14 }, { x: 313, y: -14 }, { x: 470, y: -14 }, { x: 627, y: -14 }, { x: 783, y: -14 }, { x: 940, y: -14 }, { x: 1097, y: -14 }, { x: 1253, y: -14 }, { x: 1410, y: -14 }, { x: 1567, y: -14 }, { x: 1723, y: -14 }, { x: 1880, y: -14 }, { x: 2037, y: -14 }, { x: 2193, y: -14 }, { x: 2350, y: -14 }, { x: 2350, y: 65 }, { x: 2193, y: 96 }, { x: 2037, y: 46 }, { x: 1880, y: 71 }, { x: 1723, y: 57 }, { x: 1567, y: 60 }, { x: 1410, y: 53 }, { x: 1253, y: 60 }, { x: 1097, y: 58 }, { x: 940, y: 53 }, { x: 783, y: 93 }, { x: 627, y: 66 }, { x: 470, y: 65 }, { x: 313, y: 53 }, { x: 157, y: 53 }, { x: 0, y: 50 }] },
        { k: 'wood', pts: [{ x: 1900, y: -14 }, { x: 2364, y: -14 }, { x: 2364, y: 400 }, { x: 2240, y: 440 }, { x: 2080, y: 400 }, { x: 1960, y: 300 }, { x: 1880, y: 180 }] },
        { k: 'wood', pts: [{ x: 1270, y: 1514 }, { x: 1240, y: 1330 }, { x: 1290, y: 1150 }, { x: 1400, y: 1065 }, { x: 1700, y: 1075 }, { x: 2000, y: 1060 }, { x: 2200, y: 1110 }, { x: 2364, y: 1090 }, { x: 2364, y: 1514 }] },
        { k: 'wood', pts: [{ x: 0, y: 1514 }, { x: 185, y: 1514 }, { x: 370, y: 1514 }, { x: 555, y: 1514 }, { x: 740, y: 1514 }, { x: 740, y: 1403 }, { x: 555, y: 1430 }, { x: 370, y: 1418 }, { x: 185, y: 1417 }, { x: 0, y: 1403 }] },
        { k: 'wood', pts: [{ x: 940, y: 1514 }, { x: 1050, y: 1514 }, { x: 1160, y: 1514 }, { x: 1270, y: 1514 }, { x: 1270, y: 1418 }, { x: 1160, y: 1440 }, { x: 1050, y: 1419 }, { x: 940, y: 1449 }] },
        { k: 'wood', pts: [{ x: -14, y: 0 }, { x: -14, y: 173 }, { x: -14, y: 347 }, { x: -14, y: 520 }, { x: 68, y: 520 }, { x: 83, y: 347 }, { x: 80, y: 173 }, { x: 127, y: 0 }] },
        { k: 'wood', pts: [{ x: -14, y: 1020 }, { x: -14, y: 1180 }, { x: -14, y: 1340 }, { x: -14, y: 1500 }, { x: 148, y: 1500 }, { x: 100, y: 1340 }, { x: 73, y: 1180 }, { x: 85, y: 1020 }] },
        { k: 'hill', pts: [{ x: 1016, y: 1055 }, { x: 976, y: 1017 }, { x: 988, y: 972 }, { x: 1026, y: 931 }, { x: 1101, y: 920 }, { x: 1161, y: 947 }, { x: 1197, y: 984 }, { x: 1203, y: 1031 }, { x: 1157, y: 1073 }, { x: 1079, y: 1079 }] },
        { k: 'wood', pts: [{ x: 291, y: 457 }, { x: 311, y: 396 }, { x: 359, y: 357 }, { x: 439, y: 341 }, { x: 496, y: 388 }, { x: 490, y: 444 }, { x: 446, y: 492 }, { x: 359, y: 503 }] },
        { k: 'wood', pts: [{ x: 319, y: 1011 }, { x: 301, y: 993 }, { x: 306, y: 972 }, { x: 323, y: 959 }, { x: 347, y: 957 }, { x: 364, y: 972 }, { x: 363, y: 993 }, { x: 346, y: 1008 }] },
        { k: 'wood', pts: [{ x: 462, y: 644 }, { x: 439, y: 632 }, { x: 442, y: 609 }, { x: 453, y: 590 }, { x: 480, y: 588 }, { x: 502, y: 601 }, { x: 502, y: 623 }, { x: 490, y: 644 }] },
        { k: 'wood', pts: [{ x: 409, y: 223 }, { x: 409, y: 196 }, { x: 427, y: 176 }, { x: 457, y: 174 }, { x: 481, y: 190 }, { x: 491, y: 218 }, { x: 467, y: 240 }, { x: 432, y: 245 }] },
        { k: 'wood', pts: [{ x: 205, y: 1233 }, { x: 182, y: 1234 }, { x: 170, y: 1217 }, { x: 166, y: 1197 }, { x: 186, y: 1185 }, { x: 208, y: 1189 }, { x: 225, y: 1201 }, { x: 224, y: 1222 }] },
        { k: 'wood', pts: [{ x: 1675, y: 231 }, { x: 1667, y: 213 }, { x: 1672, y: 195 }, { x: 1693, y: 184 }, { x: 1713, y: 194 }, { x: 1722, y: 211 }, { x: 1720, y: 231 }, { x: 1697, y: 236 }] },
        { k: 'wood', pts: [{ x: 240, y: 202 }, { x: 244, y: 182 }, { x: 261, y: 167 }, { x: 286, y: 172 }, { x: 299, y: 188 }, { x: 298, y: 209 }, { x: 278, y: 219 }, { x: 254, y: 219 }] },
      ],
      crossings: [],
      obstacles: [
        // the pass is walled from the cliff to the trees
        { k: 'palisade', x: 1330, y: 440, w: 10, h: 268 }, { k: 'palisade', x: 1328, y: 708, w: 14, h: 84, gate: true }, { k: 'palisade', x: 1330, y: 792, w: 10, h: 276 },
        { k: 'pill', x: 1356, y: 500, w: 42, h: 32, crew: 'mg' }, { k: 'pill', x: 1356, y: 640, w: 42, h: 32, crew: 'mg' }, { k: 'pill', x: 1356, y: 830, w: 42, h: 32, crew: 'mg' }, { k: 'pill', x: 1356, y: 975, w: 42, h: 32, crew: 'mg' },
        { k: 'bld', x: 1720, y: 540, w: 110, h: 60 }, { k: 'bld', x: 1730, y: 880, w: 96, h: 56 }, { k: 'bld', x: 1540, y: 930, w: 60, h: 46 }, { k: 'bags', x: 1500, y: 660, w: 10, h: 60 }, { k: 'bags', x: 1500, y: 790, w: 10, h: 60 }, { k: 'bags', x: 1120, y: 200, w: 10, h: 70 },
        { k: 'rock', x: 1050, y: 620, r: 24 }, { k: 'rock', x: 1110, y: 860, r: 20 }, { k: 'rock', x: 860, y: 600, r: 26 }, { k: 'rock', x: 1560, y: 190, r: 22 }, { k: 'rock', x: 860, y: 160, r: 20 }, { k: 'rock', x: 700, y: 640, r: 18 }, { k: 'rock', x: 2120, y: 620, r: 24 }, { k: 'rock', x: 2100, y: 920, r: 22 },
        { k: 'scrub', x: 1001, y: 334, r: 25 }, { k: 'scrub', x: 974, y: 357, r: 30 }, { k: 'scrub', x: 1026, y: 321, r: 27 },
        { k: 'scrub', x: 924, y: 894, r: 25 }, { k: 'scrub', x: 940, y: 895, r: 28 }, { k: 'scrub', x: 924, y: 874, r: 36 }, { k: 'scrub', x: 934, y: 900, r: 29 },
        { k: 'scrub', x: 1043, y: 1157, r: 28 }, { k: 'scrub', x: 1009, y: 1182, r: 35 }, { k: 'scrub', x: 1048, y: 1200, r: 27 }, { k: 'scrub', x: 1001, y: 1182, r: 30 },
        { k: 'scrub', x: 487, y: 1141, r: 32 }, { k: 'scrub', x: 503, y: 1179, r: 28 }, { k: 'scrub', x: 475, y: 1173, r: 27 }, { k: 'scrub', x: 442, y: 1137, r: 25 }, { k: 'scrub', x: 507, y: 1172, r: 28 },
        { k: 'scrub', x: 1940, y: 877, r: 27 }, { k: 'scrub', x: 1937, y: 896, r: 31 }, { k: 'scrub', x: 1950, y: 875, r: 32 }, { k: 'scrub', x: 1934, y: 883, r: 27 },
        { k: 'rock', x: 1113, y: 297, r: 18 }, { k: 'rock', x: 1989, y: 598, r: 12 }, { k: 'rock', x: 2066, y: 617, r: 16 }, { k: 'rock', x: 1074, y: 797, r: 18 }, { k: 'rock', x: 552, y: 1135, r: 21 }, { k: 'rock', x: 146, y: 340, r: 14 }, { k: 'rock', x: 2203, y: 894, r: 18 }, { k: 'rock', x: 972, y: 151, r: 19 }, { k: 'rock', x: 2028, y: 829, r: 15 }, { k: 'rock', x: 1161, y: 1135, r: 16 }, { k: 'rock', x: 432, y: 1228, r: 21 }, { k: 'rock', x: 183, y: 133, r: 19 }, { k: 'rock', x: 2237, y: 632, r: 21 }, { k: 'rock', x: 886, y: 518, r: 18 },
      ],
      points: [
        { id: 'start', name: 'Camp', x: 200, y: 770, r: 65, owner: 'khaki', base: true },
        { id: 'gate', name: 'Eagle\'s Gate', x: 1640, y: 755, r: 95, owner: 'olive' },
      ],
      garrisons: [
        { name: 'Wall archers', key: 'A', men: [{ k: 'mg', x: 1425, y: 700 }, { k: 'mg', x: 1425, y: 726 }, { k: 'mg', x: 1425, y: 752 }, { k: 'mg', x: 1425, y: 778 }, { k: 'mg', x: 1425, y: 804 }] },
        { name: 'Gate pikes', key: 'P', men: [{ k: 'bazooka', x: 1450, y: 740 }, { k: 'bazooka', x: 1476, y: 740 }, { k: 'bazooka', x: 1450, y: 766 }, { k: 'bazooka', x: 1476, y: 766 }, { k: 'bazooka', x: 1450, y: 792 }, { k: 'bazooka', x: 1476, y: 792 }] },
        { name: 'Gate guard', key: 'G', men: [{ k: 'rifle', x: 1590, y: 690 }, { k: 'rifle', x: 1616, y: 690 }, { k: 'rifle', x: 1642, y: 690 }, { k: 'rifle', x: 1668, y: 690 }, { k: 'rifle', x: 1590, y: 716 }, { k: 'rifle', x: 1616, y: 716 }, { k: 'rifle', x: 1642, y: 716 }] },
        { name: 'Fort knights', key: 'K', men: [{ k: 'tank', x: 1700, y: 800 }, { k: 'tank', x: 1734, y: 800 }, { k: 'tank', x: 1700, y: 834 }] },
        { name: 'Fort archers', key: 'F', men: [{ k: 'mg', x: 1640, y: 840 }, { k: 'mg', x: 1666, y: 840 }, { k: 'mg', x: 1692, y: 840 }, { k: 'mg', x: 1718, y: 840 }] },
        { name: 'Ledge guard', key: 'L', men: [{ k: 'rifle', x: 900, y: 220 }, { k: 'rifle', x: 926, y: 220 }, { k: 'rifle', x: 952, y: 220 }, { k: 'rifle', x: 978, y: 220 }, { k: 'rifle', x: 1004, y: 220 }] },
        { name: 'Ledge archers', key: 'B', men: [{ k: 'mg', x: 1190, y: 220 }, { k: 'mg', x: 1216, y: 220 }, { k: 'mg', x: 1242, y: 220 }] },
        { name: 'Ledge pikes', key: 'C', men: [{ k: 'bazooka', x: 1420, y: 240 }, { k: 'bazooka', x: 1446, y: 240 }, { k: 'bazooka', x: 1472, y: 240 }, { k: 'bazooka', x: 1498, y: 240 }, { k: 'bazooka', x: 1524, y: 240 }] },
        { name: 'Road watch', key: 'W', men: [{ k: 'rifle', x: 960, y: 740 }, { k: 'rifle', x: 986, y: 740 }, { k: 'rifle', x: 1012, y: 740 }, { k: 'rifle', x: 1038, y: 740 }, { k: 'rifle', x: 1064, y: 740 }] },
      ],
      props: [{ k: 'padlock', x: 1200, y: 1240, r: 34, a: -12 }, { k: 'logs', x: 1010, y: 560, r: 24, a: 70 }, { k: 'logs', x: 1760, y: 680, r: 22, a: 0 }, { k: 'cart', x: 1850, y: 760, r: 17, a: 10 }, { k: 'stump', x: 760, y: 860, r: 12, a: 0 }, { k: 'stump', x: 620, y: 500, r: 12, a: 0 }, { k: 'lantern', x: 1470, y: 620, r: 12, a: 0 }, { k: 'lantern', x: 1470, y: 890, r: 12, a: 0 }, { k: 'tent', x: 110, y: 690, r: 24, a: 0 }, { k: 'tent', x: 120, y: 870, r: 22, a: 0 }, { k: 'banner', x: 300, y: 700, r: 20, a: 0 }],
      olive: [
        { when: { k: 'time', t: 170 }, who: { k: 'new', from: 1, men: [{ k: 'rifle', n: 6 }] }, do: { k: 'attack', i: 2, j: 1 }, banner: ['Behind us', 'Swords on the south path, my lord. They want our engines.'] },
        { when: { k: 'entered', i: 3, j: 0 }, who: { k: 'squad', name: 'Fort archers' }, do: { k: 'defend', i: 3, j: 1 }, banner: ['They have seen us', 'Shouts from the fort, my lord. They look up at the ledge, and nobody can reach us.'] },
        { when: { k: 'time', t: 300 }, who: { k: 'new', from: 1, men: [{ k: 'horse', n: 5 }, { k: 'rifle', n: 4 }] }, do: { k: 'attack', i: 2, j: 1 }, banner: ['Light horse', 'From the south path. They have come for the catapult!'] },
        { when: { k: 'entered', i: 3, j: 1 }, who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 6 }, { k: 'mg', n: 3 }] }, do: { k: 'goal' }, banner: ['Through the wall', 'We are in, my lord! More of them come up from behind the fort.'] },
        { when: { k: 'captured', id: 'gate' }, who: { k: 'new', from: 0, men: [{ k: 'tank', n: 4 }, { k: 'rifle', n: 6 }] }, do: { k: 'goal' }, banner: ['They want it back', 'Knights and swords from the east. Hold the gate!'] },
        { when: { k: 'after', step: 4, wait: 40 }, who: { k: 'new', from: 0, men: [{ k: 'bazooka', n: 6 }, { k: 'mg', n: 4 }] }, do: { k: 'goal' } },
        { when: { k: 'after', step: 4, wait: 85 }, who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 7 }, { k: 'firepot', n: 3 }] }, do: { k: 'goal' } },
        { when: { k: 'after', step: 4, wait: 100 }, who: { k: 'new', from: 1, men: [{ k: 'rifle', n: 6 }, { k: 'tank', n: 3 }] }, do: { k: 'goal' }, banner: ['The last of them', 'From both sides, my lord. Everyone they have left!'] },
        { when: { k: 'after', step: 4, wait: 30 }, who: { k: 'step', step: 0 }, do: { k: 'goal' } },
        { when: { k: 'after', step: 4, wait: 31 }, who: { k: 'step', step: 2 }, do: { k: 'goal' } },
      ],
      anchors: { rally: { x: 240, y: 800 }, rifles1: { x: 330, y: 710 }, rifles2: { x: 330, y: 830 } },
      tape: { x: 60, y: 660, w: 300, h: 230 },
      entries: [{ x: 2325, y: 768 }, { x: 838, y: 1460 }],
      goal: { type: 'hold', survive: 600, road: 0, trucks: 3, need: 2, targets: [] },
      briefing: {
        intro: 'My lord, Eagle\'s Gate has never been taken. I looked it up, and then I stopped looking things up.\n- A stone wall crosses the pass (D2), from the cliff to the trees, with one gate and four towers.\n- A path climbs to the ledge above it (C1, D1). A catapult up there can throw over the wall and reach the towers.\n- Break the wall, take the fort (D2) and hold it. Guard the catapult. It cannot run.',
        tip: 'The catapult goes up to the ledge, with swords beside it. The ram waits until the towers are down.',
      },
      medals: { speed: [500, 640], carnage: [1800, 1600, 1250], thrift: [34, 26, 12] },
      reserves: 80,
      powers: ['smoke', 'supply', 'arty', 'napalm', 'air'],
      standardPowers: ['smoke', 'supply', 'arty', 'napalm', 'air'],
      specials: ['catapult', 'ram', 'mg', 'tank'],
      tier: 'medium',
      roster: [
        { id: 'rifles', start: true },
        { id: 'rifles', start: true },
        { id: 'catapult', start: true },
        { id: 'ram', start: true },
        { id: 'mg', start: true },
        { id: 'tank', start: true },
      ],
      seeds: { map: 4940, ground: 4940 },
    },
    {
      id: 'c-threegates',
      name: 'Three Gates',
      sub: 'The outer wall',
      biome: 'urban',
      time: 'sunset',
      music: 'arisen',
      intel: 'doorkey',
      size: { w: 2450, h: 1500 },
      sectors: { xs: [430, 880, 1330, 1880], ys: [520, 980] },
      lines: [
        { k: 'river', w: 54, pts: [{ x: 1125, y: -20 }, { x: 1132, y: 300 }, { x: 1120, y: 560 }, { x: 1132, y: 750 }, { x: 1122, y: 980 }, { x: 1132, y: 1200 }, { x: 1120, y: 1520 }] },
        { k: 'road', w: 20, pts: [{ x: -10, y: 750 }, { x: 560, y: 750 }, { x: 900, y: 750 }, { x: 1222, y: 750 }, { x: 1620, y: 750 }, { x: 1900, y: 750 }, { x: 2460, y: 750 }] },
        { k: 'road', w: 16, pts: [{ x: 560, y: 750 }, { x: 700, y: 520 }, { x: 860, y: 330 }, { x: 1040, y: 300 }, { x: 1222, y: 300 }, { x: 1500, y: 300 }, { x: 1720, y: 330 }, { x: 1880, y: 520 }, { x: 1900, y: 750 }] },
        { k: 'road', w: 16, pts: [{ x: 560, y: 750 }, { x: 700, y: 980 }, { x: 860, y: 1170 }, { x: 1040, y: 1200 }, { x: 1222, y: 1200 }, { x: 1500, y: 1200 }, { x: 1720, y: 1170 }, { x: 1880, y: 980 }, { x: 1900, y: 750 }] },
        { k: 'road', w: 14, pts: [{ x: 1500, y: 300 }, { x: 1520, y: 750 }, { x: 1500, y: 1200 }] },
      ],
      areas: [
        { k: 'wood', pts: [{ x: 0, y: -14 }, { x: 160, y: -14 }, { x: 320, y: -14 }, { x: 480, y: -14 }, { x: 640, y: -14 }, { x: 800, y: -14 }, { x: 960, y: -14 }, { x: 1120, y: -14 }, { x: 1120, y: 70 }, { x: 960, y: 46 }, { x: 800, y: 96 }, { x: 640, y: 85 }, { x: 480, y: 97 }, { x: 320, y: 89 }, { x: 160, y: 86 }, { x: 0, y: 79 }] },
        { k: 'wood', pts: [{ x: 0, y: 1514 }, { x: 160, y: 1514 }, { x: 320, y: 1514 }, { x: 480, y: 1514 }, { x: 640, y: 1514 }, { x: 800, y: 1514 }, { x: 960, y: 1514 }, { x: 1120, y: 1514 }, { x: 1120, y: 1424 }, { x: 960, y: 1426 }, { x: 800, y: 1442 }, { x: 640, y: 1430 }, { x: 480, y: 1450 }, { x: 320, y: 1406 }, { x: 160, y: 1420 }, { x: 0, y: 1403 }] },
        { k: 'wood', pts: [{ x: -14, y: 0 }, { x: -14, y: 173 }, { x: -14, y: 347 }, { x: -14, y: 520 }, { x: 131, y: 520 }, { x: 82, y: 347 }, { x: 77, y: 173 }, { x: 62, y: 0 }] },
        { k: 'wood', pts: [{ x: -14, y: 1000 }, { x: -14, y: 1167 }, { x: -14, y: 1333 }, { x: -14, y: 1500 }, { x: 71, y: 1500 }, { x: 122, y: 1333 }, { x: 73, y: 1167 }, { x: 119, y: 1000 }] },
        { k: 'paved', pts: [{ x: 1750, y: 600 }, { x: 2060, y: 600 }, { x: 2060, y: 900 }, { x: 1750, y: 900 }] },
        { k: 'hill', pts: [{ x: 837, y: 493 }, { x: 883, y: 478 }, { x: 942, y: 470 }, { x: 975, y: 502 }, { x: 986, y: 536 }, { x: 977, y: 576 }, { x: 921, y: 595 }, { x: 864, y: 583 }, { x: 810, y: 564 }, { x: 807, y: 523 }] },
        { k: 'hill', pts: [{ x: 862, y: 919 }, { x: 918, y: 904 }, { x: 970, y: 926 }, { x: 1003, y: 960 }, { x: 990, y: 1001 }, { x: 939, y: 1022 }, { x: 885, y: 1028 }, { x: 839, y: 1009 }, { x: 816, y: 978 }, { x: 826, y: 945 }] },
        { k: 'wood', pts: [{ x: 445, y: 496 }, { x: 395, y: 451 }, { x: 373, y: 394 }, { x: 434, y: 353 }, { x: 513, y: 349 }, { x: 584, y: 382 }, { x: 582, y: 445 }, { x: 526, y: 487 }] },
        { k: 'wood', pts: [{ x: 368, y: 1100 }, { x: 404, y: 1047 }, { x: 466, y: 1003 }, { x: 539, y: 1036 }, { x: 594, y: 1080 }, { x: 572, y: 1143 }, { x: 491, y: 1159 }, { x: 409, y: 1156 }] },
      ],
      crossings: [{ k: 'bridge', x: 1132, y: 300, r: 56, stone: true }, { k: 'bridge', x: 1132, y: 750, r: 56, stone: true }, { k: 'bridge', x: 1132, y: 1200, r: 56, stone: true }],
      obstacles: [
        // the outer wall, with a moat in front of it and a stone bridge to every gate
        { k: 'palisade', x: 1330, y: -10, w: 10, h: 268 }, { k: 'palisade', x: 1328, y: 258, w: 14, h: 84, gate: true }, { k: 'palisade', x: 1330, y: 342, w: 10, h: 366 }, { k: 'palisade', x: 1328, y: 708, w: 14, h: 84, gate: true }, { k: 'palisade', x: 1330, y: 792, w: 10, h: 366 }, { k: 'palisade', x: 1328, y: 1158, w: 14, h: 84, gate: true }, { k: 'palisade', x: 1330, y: 1242, w: 10, h: 268 },
        { k: 'pill', x: 1356, y: 215, w: 42, h: 32, crew: 'mg' }, { k: 'pill', x: 1356, y: 355, w: 42, h: 32, crew: 'mg' }, { k: 'pill', x: 1356, y: 660, w: 42, h: 32, crew: 'mg' }, { k: 'pill', x: 1356, y: 808, w: 42, h: 32, crew: 'mg' }, { k: 'pill', x: 1356, y: 1112, w: 42, h: 32, crew: 'mg' }, { k: 'pill', x: 1356, y: 1255, w: 42, h: 32, crew: 'mg' },
        { k: 'bags', x: 1600, y: 690, w: 10, h: 50 }, { k: 'bags', x: 1600, y: 770, w: 10, h: 50 }, { k: 'bags', x: 940, y: 640, w: 10, h: 60 }, { k: 'bags', x: 940, y: 810, w: 10, h: 60 }, { k: 'bags', x: 930, y: 400, w: 60, h: 10 }, { k: 'bags', x: 930, y: 1090, w: 60, h: 10 },
        { k: 'rock', x: 760, y: 620, r: 22 }, { k: 'rock', x: 1000, y: 480, r: 20 }, { k: 'rock', x: 1010, y: 1030, r: 22 }, { k: 'rock', x: 720, y: 1290, r: 24 }, { k: 'rock', x: 760, y: 210, r: 20 },
        { k: 'scrub', x: 949, y: 574, r: 24 }, { k: 'scrub', x: 924, y: 552, r: 35 }, { k: 'scrub', x: 936, y: 584, r: 35 }, { k: 'scrub', x: 995, y: 561, r: 28 },
        { k: 'scrub', x: 642, y: 377, r: 25 }, { k: 'scrub', x: 662, y: 379, r: 34 }, { k: 'scrub', x: 598, y: 388, r: 25 }, { k: 'scrub', x: 626, y: 367, r: 35 },
        { k: 'scrub', x: 626, y: 1217, r: 31 }, { k: 'scrub', x: 623, y: 1178, r: 26 }, { k: 'scrub', x: 602, y: 1168, r: 32 }, { k: 'scrub', x: 685, y: 1169, r: 25 },
        { k: 'scrub', x: 939, y: 892, r: 29 }, { k: 'scrub', x: 879, y: 895, r: 34 }, { k: 'scrub', x: 896, y: 886, r: 25 }, { k: 'scrub', x: 933, y: 864, r: 30 },
        { k: 'bld', x: 2160, y: 560, w: 100, h: 60 }, { k: 'bld', x: 1800, y: 150, w: 112, h: 64 }, { k: 'bld', x: 2060, y: 970, w: 112, h: 64 }, { k: 'bld', x: 1630, y: 1240, w: 78, h: 70 },
        { k: 'bld', x: 2230, y: 190, w: 70, h: 54 }, { k: 'bld', x: 2270, y: 1080, w: 70, h: 54 }, { k: 'bld', x: 2120, y: 1290, w: 100, h: 60 }, { k: 'bld', x: 2090, y: 1400, w: 100, h: 60 },
        { k: 'bld', x: 1680, y: 40, w: 100, h: 60 }, { k: 'bld', x: 1500, y: 100, w: 84, h: 58 }, { k: 'bld', x: 1960, y: 240, w: 70, h: 54 }, { k: 'bld', x: 2260, y: 900, w: 112, h: 64 },
        { k: 'bld', x: 1640, y: 480, w: 78, h: 70 }, { k: 'bld', x: 1800, y: 1230, w: 78, h: 70 }, { k: 'bld', x: 2080, y: 1170, w: 100, h: 60 }, { k: 'bld', x: 2320, y: 400, w: 64, h: 80 },
        { k: 'bld', x: 1820, y: 290, w: 70, h: 54 }, { k: 'bld', x: 2130, y: 50, w: 84, h: 58 }, { k: 'bld', x: 1510, y: 1400, w: 100, h: 60 }, { k: 'bld', x: 2140, y: 310, w: 70, h: 54 },
        { k: 'bld', x: 1570, y: 1020, w: 78, h: 70 }, { k: 'bld', x: 1960, y: 360, w: 84, h: 58 }, { k: 'bld', x: 2310, y: 1290, w: 70, h: 54 }, { k: 'bld', x: 1720, y: 920, w: 64, h: 80 },
        { k: 'bld', x: 1650, y: 170, w: 70, h: 54 }, { k: 'bld', x: 1960, y: 100, w: 112, h: 64 }, { k: 'bld', x: 2310, y: 40, w: 78, h: 70 }, { k: 'bld', x: 1960, y: 1090, w: 70, h: 54 },
        { k: 'bld', x: 1770, y: 1380, w: 84, h: 58 }, { k: 'bld', x: 2020, y: 480, w: 78, h: 70 }, { k: 'bld', x: 2240, y: 1410, w: 70, h: 54 }, { k: 'bld', x: 1560, y: 370, w: 70, h: 54 },
        { k: 'bld', x: 2090, y: 840, w: 100, h: 60 }, { k: 'bld', x: 1480, y: 1280, w: 100, h: 60 }, { k: 'bld', x: 2170, y: 430, w: 78, h: 70 }, { k: 'bld', x: 2310, y: 580, w: 64, h: 80 },
        { k: 'bld', x: 1950, y: 1350, w: 78, h: 70 }, { k: 'bld', x: 1950, y: 1200, w: 64, h: 80 }, { k: 'bld', x: 1530, y: 210, w: 70, h: 54 }, { k: 'bld', x: 1830, y: 40, w: 84, h: 58 },
        { k: 'bld', x: 1590, y: 910, w: 84, h: 58 }, { k: 'bld', x: 1950, y: 930, w: 64, h: 80 }, { k: 'bld', x: 1840, y: 1090, w: 64, h: 80 },
      ],
      points: [
        { id: 'start', name: 'Camp', x: 200, y: 750, r: 65, owner: 'khaki', base: true },
        { id: 'square', name: 'Gate Square', x: 1900, y: 750, r: 100, owner: 'olive' },
      ],
      garrisons: [
        { name: 'North gate', key: 'N', men: [{ k: 'rifle', x: 1430, y: 280 }, { k: 'rifle', x: 1456, y: 280 }, { k: 'rifle', x: 1430, y: 306 }, { k: 'rifle', x: 1456, y: 306 }] },
        { name: 'Middle gate', key: 'M', men: [{ k: 'bazooka', x: 1440, y: 730 }, { k: 'bazooka', x: 1466, y: 730 }, { k: 'bazooka', x: 1440, y: 756 }, { k: 'bazooka', x: 1466, y: 756 }, { k: 'bazooka', x: 1440, y: 782 }, { k: 'rifle', x: 1440, y: 690 }, { k: 'rifle', x: 1466, y: 690 }, { k: 'rifle', x: 1440, y: 716 }, { k: 'rifle', x: 1466, y: 716 }] },
        { name: 'South gate', key: 'S', men: [{ k: 'rifle', x: 1430, y: 1180 }, { k: 'rifle', x: 1456, y: 1180 }, { k: 'rifle', x: 1430, y: 1206 }, { k: 'rifle', x: 1456, y: 1206 }] },
        { name: 'Town swords', key: 'T', men: [{ k: 'rifle', x: 1660, y: 720 }, { k: 'rifle', x: 1686, y: 720 }, { k: 'rifle', x: 1712, y: 720 }, { k: 'rifle', x: 1738, y: 720 }, { k: 'rifle', x: 1660, y: 746 }, { k: 'rifle', x: 1686, y: 746 }, { k: 'rifle', x: 1712, y: 746 }, { k: 'rifle', x: 1738, y: 746 }] },
        { name: 'Town pikes', key: 'P', men: [{ k: 'bazooka', x: 1660, y: 790 }, { k: 'bazooka', x: 1686, y: 790 }, { k: 'bazooka', x: 1712, y: 790 }, { k: 'bazooka', x: 1660, y: 816 }, { k: 'bazooka', x: 1686, y: 816 }, { k: 'bazooka', x: 1712, y: 816 }] },
        { name: 'Town archers', key: 'A', men: [{ k: 'mg', x: 1770, y: 690 }, { k: 'mg', x: 1796, y: 690 }, { k: 'mg', x: 1822, y: 690 }, { k: 'mg', x: 1770, y: 716 }, { k: 'mg', x: 1796, y: 716 }, { k: 'mg', x: 1822, y: 716 }] },
        { name: 'Square guard', key: 'G', men: [{ k: 'rifle', x: 1880, y: 720 }, { k: 'rifle', x: 1906, y: 720 }, { k: 'rifle', x: 1932, y: 720 }, { k: 'rifle', x: 1958, y: 720 }, { k: 'rifle', x: 1984, y: 720 }, { k: 'mg', x: 1900, y: 800 }, { k: 'mg', x: 1926, y: 800 }, { k: 'mg', x: 1952, y: 800 }] },
      ],
      props: [{ k: 'doorkey', x: 770, y: 1080, r: 60, a: 30 }, { k: 'well', x: 2010, y: 650, r: 18, a: 0 }, { k: 'stall', x: 1830, y: 640, r: 24, a: 0 }, { k: 'stall', x: 1960, y: 860, r: 24, a: 0 }, { k: 'barrels', x: 1590, y: 610, r: 14, a: 0 }, { k: 'barrels', x: 1410, y: 860, r: 14, a: 0 }, { k: 'tent', x: 110, y: 660, r: 24, a: 0 }, { k: 'tent', x: 120, y: 850, r: 22, a: 0 }, { k: 'banner', x: 300, y: 690, r: 20, a: 0 }, { k: 'logs', x: 470, y: 860, r: 24, a: 10 }, { k: 'cart', x: 360, y: 900, r: 17, a: -10 }],
      olive: [
        { when: { k: 'entered', i: 2, j: 0 }, who: { k: 'squad', name: 'Town swords' }, do: { k: 'defend', i: 3, j: 0 }, banner: ['They are running', 'The town guard runs to the north gate, my lord. Every man who runs there is not somewhere else.'] },
        { when: { k: 'entered', i: 2, j: 0 }, who: { k: 'squad', name: 'Town pikes' }, do: { k: 'defend', i: 3, j: 0 } },
        { when: { k: 'entered', i: 2, j: 0 }, who: { k: 'squad', name: 'Town archers' }, do: { k: 'defend', i: 3, j: 0 } },
        { when: { k: 'entered', i: 2, j: 2 }, who: { k: 'squad', name: 'Town swords' }, do: { k: 'defend', i: 3, j: 2 }, banner: ['They are running', 'The town guard runs to the south gate, my lord. Let them have a good long run.'] },
        { when: { k: 'entered', i: 2, j: 2 }, who: { k: 'squad', name: 'Town pikes' }, do: { k: 'defend', i: 3, j: 2 } },
        { when: { k: 'entered', i: 2, j: 2 }, who: { k: 'squad', name: 'Town archers' }, do: { k: 'defend', i: 3, j: 2 } },
        { when: { k: 'time', t: 190 }, who: { k: 'new', from: 1, men: [{ k: 'horse', n: 2 }] }, do: { k: 'goal' }, banner: ['Out of the woods', 'Light horse behind us, my lord. They want our engines.'] },
        { when: { k: 'entered', i: 3, j: 1 }, who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 6 }, { k: 'mg', n: 3 }] }, do: { k: 'goal' }, banner: ['In the town', 'We are inside! More of them come down the high street.'] },
        { when: { k: 'captured', id: 'square' }, who: { k: 'new', from: 0, men: [{ k: 'tank', n: 4 }, { k: 'rifle', n: 6 }] }, do: { k: 'goal' }, banner: ['They want it back', 'Knights and swords in the high street. Hold the square!'] },
        { when: { k: 'after', step: 8, wait: 40 }, who: { k: 'new', from: 2, men: [{ k: 'bazooka', n: 6 }, { k: 'mg', n: 4 }] }, do: { k: 'goal' } },
        { when: { k: 'after', step: 8, wait: 80 }, who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 8 }, { k: 'firepot', n: 3 }] }, do: { k: 'goal' }, banner: ['Fire', 'Fire-pots from the east.'] },
        { when: { k: 'after', step: 8, wait: 110 }, who: { k: 'new', from: 3, men: [{ k: 'rifle', n: 6 }, { k: 'tank', n: 4 }] }, do: { k: 'goal' }, banner: ['The last of them', 'From both ends of the town. Everyone they have left!'] },
        { when: { k: 'after', step: 8, wait: 30 }, who: { k: 'step', step: 6 }, do: { k: 'goal' } },
      ],
      anchors: { rally: { x: 240, y: 780 }, rifles1: { x: 330, y: 690 }, rifles2: { x: 330, y: 810 } },
      tape: { x: 60, y: 640, w: 300, h: 230 },
      entries: [{ x: 2425, y: 750 }, { x: 420, y: 1470 }, { x: 2425, y: 300 }, { x: 2425, y: 1200 }],
      goal: { type: 'hold', survive: 600, road: 0, trucks: 3, need: 2, targets: [] },
      briefing: {
        intro: 'My lord, the violet town. It has a wall, a moat and three gates, and one town guard to mind all three.\n- Break into the town and take Gate Square (E2), then hold it.\n- Show yourself at one gate and the guard runs there. Then go and knock at another.\n- The bridges are narrow. Nobody should stand on one longer than he must.',
        tip: 'Send a fast regiment to the far gate first. The ram goes to the other one.',
      },
      medals: { speed: [600, 720], carnage: [1800, 1600, 1250], thrift: [36, 28, 12] },
      reserves: 66,
      powers: ['smoke', 'supply', 'arty', 'napalm', 'air'],
      standardPowers: ['smoke', 'supply', 'arty', 'napalm', 'air'],
      specials: ['ram', 'horse', 'mg', 'tank'],
      tier: 'medium',
      roster: [
        { id: 'rifles', start: true },
        { id: 'rifles', start: true },
        { id: 'ram', start: true },
        { id: 'horse', start: true },
        { id: 'mg', start: true },
        { id: 'tank' },
      ],
      seeds: { map: 5110, ground: 5110 },
    },
    {
      id: 'c-marketcross',
      name: 'Market Cross',
      sub: 'House by house',
      biome: 'urban',
      time: 'noon',
      music: 'market',
      intel: 'saltshaker',
      size: { w: 2300, h: 1450 },
      sectors: { xs: [430, 850, 1450, 1900], ys: [470, 960] },
      lines: [
        { k: 'road', w: 20, pts: [{ x: -10, y: 720 }, { x: 400, y: 720 }, { x: 800, y: 720 }, { x: 1150, y: 720 }, { x: 1500, y: 720 }, { x: 1900, y: 730 }, { x: 2310, y: 730 }] },
        { k: 'road', w: 16, pts: [{ x: 1150, y: -10 }, { x: 1150, y: 300 }, { x: 1150, y: 720 }, { x: 1150, y: 1130 }, { x: 1150, y: 1460 }] },
        { k: 'road', w: 14, pts: [{ x: 500, y: 720 }, { x: 520, y: 300 }, { x: 1150, y: 290 }, { x: 1680, y: 300 }, { x: 1990, y: 340 }, { x: 2000, y: 730 }] },
        { k: 'road', w: 14, pts: [{ x: 500, y: 720 }, { x: 520, y: 1150 }, { x: 1150, y: 1150 }, { x: 1660, y: 1140 }, { x: 1990, y: 1110 }, { x: 2000, y: 730 }] },
      ],
      areas: [
        { k: 'paved', pts: [{ x: 930, y: 520 }, { x: 1370, y: 520 }, { x: 1370, y: 920 }, { x: 930, y: 920 }] },
        { k: 'paved', pts: [{ x: 1560, y: 200 }, { x: 1800, y: 200 }, { x: 1800, y: 420 }, { x: 1560, y: 420 }] },
        { k: 'paved', pts: [{ x: 1560, y: 1030 }, { x: 1800, y: 1030 }, { x: 1800, y: 1250 }, { x: 1560, y: 1250 }] },
        { k: 'paved', pts: [{ x: 60, y: 600 }, { x: 360, y: 600 }, { x: 360, y: 840 }, { x: 60, y: 840 }] },
      ],
      crossings: [],
      obstacles: [
        // the houses round the market, with their doors open
        { k: 'bld', x: 960, y: 420, w: 120, h: 84, enter: true }, { k: 'bld', x: 1230, y: 420, w: 120, h: 84, enter: true }, { k: 'bld', x: 960, y: 940, w: 120, h: 84, enter: true }, { k: 'bld', x: 1230, y: 940, w: 120, h: 84, enter: true },
        { k: 'bld', x: 1430, y: 560, w: 100, h: 84, enter: true }, { k: 'bld', x: 780, y: 800, w: 100, h: 84, enter: true }, { k: 'bld', x: 1620, y: 440, w: 110, h: 80, enter: true }, { k: 'bld', x: 1620, y: 920, w: 110, h: 80, enter: true },
        { k: 'bags', x: 1040, y: 560, w: 10, h: 60 }, { k: 'bags', x: 1040, y: 820, w: 10, h: 60 }, { k: 'bags', x: 1270, y: 600, w: 10, h: 60 }, { k: 'bags', x: 1270, y: 800, w: 10, h: 60 }, { k: 'bags', x: 1110, y: 540, w: 80, h: 10 }, { k: 'bags', x: 1880, y: 650, w: 10, h: 60 }, { k: 'bags', x: 1880, y: 780, w: 10, h: 60 },
        { k: 'bld', x: 2110, y: 370, w: 78, h: 70 }, { k: 'bld', x: 1380, y: 140, w: 100, h: 60 }, { k: 'bld', x: 580, y: 940, w: 100, h: 60 }, { k: 'bld', x: 700, y: 1320, w: 64, h: 80 },
        { k: 'bld', x: 1230, y: 160, w: 84, h: 58 }, { k: 'bld', x: 1500, y: 880, w: 64, h: 80 }, { k: 'bld', x: 1890, y: 100, w: 100, h: 60 }, { k: 'bld', x: 1310, y: 1360, w: 100, h: 60 },
        { k: 'bld', x: 1730, y: 100, w: 84, h: 58 }, { k: 'bld', x: 980, y: 1330, w: 64, h: 80 }, { k: 'bld', x: 1590, y: 620, w: 84, h: 58 }, { k: 'bld', x: 1990, y: 220, w: 100, h: 60 },
        { k: 'bld', x: 760, y: 960, w: 112, h: 64 }, { k: 'bld', x: 1430, y: 400, w: 112, h: 64 }, { k: 'bld', x: 380, y: 40, w: 64, h: 80 }, { k: 'bld', x: 2150, y: 970, w: 70, h: 54 },
        { k: 'bld', x: 650, y: 80, w: 100, h: 60 }, { k: 'bld', x: 580, y: 540, w: 100, h: 60 }, { k: 'bld', x: 1830, y: 490, w: 112, h: 64 }, { k: 'bld', x: 570, y: 1350, w: 84, h: 58 },
        { k: 'bld', x: 710, y: 380, w: 78, h: 70 }, { k: 'bld', x: 400, y: 1280, w: 78, h: 70 }, { k: 'bld', x: 430, y: 180, w: 78, h: 70 }, { k: 'bld', x: 1660, y: 1270, w: 100, h: 60 },
        { k: 'bld', x: 1010, y: 140, w: 64, h: 80 }, { k: 'bld', x: 2110, y: 1270, w: 70, h: 54 }, { k: 'bld', x: 820, y: 1350, w: 84, h: 58 }, { k: 'bld', x: 1380, y: 800, w: 70, h: 54 },
        { k: 'bld', x: 1350, y: 1210, w: 70, h: 54 }, { k: 'bld', x: 1400, y: 1010, w: 112, h: 64 }, { k: 'bld', x: 1500, y: 1300, w: 84, h: 58 }, { k: 'bld', x: 850, y: 110, w: 100, h: 60 },
        { k: 'bld', x: 2100, y: 60, w: 64, h: 80 }, { k: 'bld', x: 990, y: 1210, w: 100, h: 60 }, { k: 'bld', x: 2110, y: 550, w: 112, h: 64 }, { k: 'bld', x: 2160, y: 240, w: 112, h: 64 },
        { k: 'bld', x: 850, y: 1210, w: 84, h: 58 }, { k: 'bld', x: 1980, y: 1210, w: 64, h: 80 }, { k: 'bld', x: 1750, y: 780, w: 64, h: 80 }, { k: 'bld', x: 1190, y: 30, w: 112, h: 64 },
        { k: 'bld', x: 410, y: 990, w: 64, h: 80 }, { k: 'bld', x: 790, y: 510, w: 84, h: 58 }, { k: 'bld', x: 1860, y: 910, w: 70, h: 54 }, { k: 'bld', x: 580, y: 400, w: 64, h: 80 },
        { k: 'bld', x: 2100, y: 840, w: 100, h: 60 }, { k: 'bld', x: 550, y: 1190, w: 84, h: 58 }, { k: 'bld', x: 1600, y: 100, w: 78, h: 70 }, { k: 'bld', x: 1830, y: 210, w: 84, h: 58 },
        { k: 'bld', x: 2110, y: 1110, w: 70, h: 54 }, { k: 'bld', x: 1190, y: 1230, w: 84, h: 58 }, { k: 'bld', x: 640, y: 190, w: 100, h: 60 }, { k: 'bld', x: 400, y: 320, w: 64, h: 80 },
        { k: 'bld', x: 1840, y: 1360, w: 70, h: 54 }, { k: 'bld', x: 1560, y: 770, w: 70, h: 54 }, { k: 'bld', x: 400, y: 1160, w: 78, h: 70 }, { k: 'bld', x: 610, y: 1050, w: 84, h: 58 },
        { k: 'bld', x: 570, y: 820, w: 70, h: 54 }, { k: 'bld', x: 490, y: 70, w: 70, h: 54 }, { k: 'bld', x: 850, y: 370, w: 64, h: 80 }, { k: 'bld', x: 1470, y: 30, w: 70, h: 54 },
        { k: 'bld', x: 1200, y: 1340, w: 64, h: 80 }, { k: 'bld', x: 1810, y: 1020, w: 100, h: 60 }, { k: 'bld', x: 1000, y: 30, w: 70, h: 54 }, { k: 'bld', x: 690, y: 1200, w: 112, h: 64 },
      ],
      points: [
        { id: 'start', name: 'West end', x: 210, y: 720, r: 65, owner: 'khaki', base: true },
        { id: 'cross', name: 'Market Cross', x: 1150, y: 720, r: 95, owner: 'olive' },
        { id: 'fish', name: 'Fish Street', x: 1680, y: 300, r: 82, owner: 'olive' },
        { id: 'guild', name: 'Guild Yard', x: 1680, y: 1140, r: 82, owner: 'olive' },
      ],
      garrisons: [
        { name: 'Cross guard', key: 'C', men: [{ k: 'rifle', x: 1110, y: 700 }, { k: 'rifle', x: 1136, y: 700 }, { k: 'rifle', x: 1162, y: 700 }, { k: 'rifle', x: 1188, y: 700 }, { k: 'rifle', x: 1110, y: 726 }, { k: 'rifle', x: 1136, y: 726 }, { k: 'rifle', x: 1162, y: 726 }, { k: 'rifle', x: 1188, y: 726 }] },
        { name: 'Cross pikes', key: 'P', men: [{ k: 'bazooka', x: 1200, y: 760 }, { k: 'bazooka', x: 1226, y: 760 }, { k: 'bazooka', x: 1252, y: 760 }, { k: 'bazooka', x: 1200, y: 786 }, { k: 'bazooka', x: 1226, y: 786 }] },
        { name: 'North windows', key: 'N', men: [{ k: 'mg', x: 1000, y: 456 }, { k: 'mg', x: 1026, y: 456 }, { k: 'mg', x: 1052, y: 456 }] },
        { name: 'East windows', key: 'E', men: [{ k: 'mg', x: 1265, y: 456 }, { k: 'mg', x: 1291, y: 456 }, { k: 'mg', x: 1317, y: 456 }] },
        { name: 'South windows', key: 'S', men: [{ k: 'mg', x: 1000, y: 976 }, { k: 'mg', x: 1026, y: 976 }, { k: 'mg', x: 1052, y: 976 }] },
        { name: 'Fish guard', key: 'F', men: [{ k: 'bazooka', x: 1650, y: 290 }, { k: 'bazooka', x: 1676, y: 290 }, { k: 'bazooka', x: 1702, y: 290 }, { k: 'bazooka', x: 1650, y: 316 }, { k: 'bazooka', x: 1676, y: 316 }, { k: 'bazooka', x: 1702, y: 316 }] },
        { name: 'Fish archers', key: 'A', men: [{ k: 'mg', x: 1640, y: 470 }, { k: 'mg', x: 1666, y: 470 }, { k: 'mg', x: 1692, y: 470 }, { k: 'mg', x: 1718, y: 470 }] },
        { name: 'Guild guard', key: 'G', men: [{ k: 'rifle', x: 1650, y: 1120 }, { k: 'rifle', x: 1676, y: 1120 }, { k: 'rifle', x: 1702, y: 1120 }, { k: 'rifle', x: 1728, y: 1120 }, { k: 'rifle', x: 1650, y: 1146 }, { k: 'rifle', x: 1676, y: 1146 }, { k: 'rifle', x: 1702, y: 1146 }] },
        { name: 'Guild knights', key: 'K', men: [{ k: 'tank', x: 1720, y: 1170 }, { k: 'tank', x: 1754, y: 1170 }, { k: 'tank', x: 1788, y: 1170 }] },
        { name: 'Watch', key: 'W', men: [{ k: 'rifle', x: 700, y: 700 }, { k: 'rifle', x: 726, y: 700 }, { k: 'rifle', x: 752, y: 700 }, { k: 'rifle', x: 778, y: 700 }], route: [{ x: 700, y: 700 }, { x: 540, y: 320 }, { x: 700, y: 720 }, { x: 540, y: 1130 }] },
      ],
      props: [{ k: 'saltshaker', x: 1900, y: 1290, r: 38, a: 0 }, { k: 'cross', x: 1150, y: 650, r: 30, a: 0 }, { k: 'stall', x: 1010, y: 650, r: 24, a: 0 }, { k: 'stall', x: 1010, y: 770, r: 24, a: 0 }, { k: 'stall', x: 1310, y: 700, r: 24, a: 0 }, { k: 'stall', x: 1200, y: 860, r: 24, a: 90 }, { k: 'well', x: 1600, y: 240, r: 18, a: 0 }, { k: 'barrels', x: 1760, y: 360, r: 14, a: 0 }, { k: 'barrels', x: 1590, y: 1220, r: 14, a: 0 }, { k: 'barrels', x: 860, y: 650, r: 14, a: 0 }, { k: 'cart', x: 700, y: 800, r: 17, a: 0 }, { k: 'hay', x: 420, y: 860, r: 14, a: 0 }, { k: 'tent', x: 110, y: 640, r: 24, a: 0 }, { k: 'tent', x: 120, y: 800, r: 22, a: 0 }, { k: 'banner', x: 300, y: 650, r: 20, a: 0 }],
      olive: [
        { when: { k: 'time', t: 135 }, who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 7 }] }, do: { k: 'attack', i: 2, j: 1 }, banner: ['Down the high street', 'Swords from the east, my lord. Get into the houses!'] },
        { when: { k: 'captured', id: 'cross' }, who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 7 }, { k: 'mg', n: 4 }] }, do: { k: 'attack', i: 2, j: 1 }, banner: ['They want the market', 'Swords and bows. We have the windows now.'] },
        { when: { k: 'captured', id: 'fish' }, who: { k: 'new', from: 1, men: [{ k: 'tank', n: 4 }, { k: 'rifle', n: 3 }] }, do: { k: 'attack', i: 3, j: 0 }, banner: ['Riders', 'Knights from the north road. Pikes to the corner!'] },
        { when: { k: 'captured', id: 'guild' }, who: { k: 'new', from: 2, men: [{ k: 'bazooka', n: 6 }, { k: 'mg', n: 3 }] }, do: { k: 'attack', i: 3, j: 2 }, banner: ['From the south', 'Pikes and bows on the south road.'] },
        { when: { k: 'after', step: 1, wait: 70 }, who: { k: 'new', from: 1, men: [{ k: 'rifle', n: 7 }] }, do: { k: 'attack', i: 2, j: 1 } },
        { when: { k: 'after', step: 3, wait: 55 }, who: { k: 'new', from: 0, men: [{ k: 'tank', n: 4 }, { k: 'rifle', n: 5 }] }, do: { k: 'attack', i: 2, j: 1 }, banner: ['Every street', 'They come down every street, my lord.'] },
        { when: { k: 'after', step: 5, wait: 20 }, who: { k: 'new', from: 1, men: [{ k: 'bazooka', n: 5 }, { k: 'mg', n: 4 }] }, do: { k: 'attack', i: 3, j: 0 } },
        { when: { k: 'after', step: 5, wait: 40 }, who: { k: 'new', from: 2, men: [{ k: 'rifle', n: 8 }, { k: 'firepot', n: 3 }] }, do: { k: 'attack', i: 3, j: 2 } },
        { when: { k: 'after', step: 5, wait: 80 }, who: { k: 'new', from: 0, men: [{ k: 'tank', n: 4 }, { k: 'rifle', n: 7 }, { k: 'mg', n: 3 }] }, do: { k: 'attack', i: 2, j: 1 }, banner: ['The last of them', 'The whole town guard at once. Stay in the houses!'] },
      ],
      anchors: { rally: { x: 250, y: 750 }, rifles1: { x: 340, y: 660 }, rifles2: { x: 340, y: 780 } },
      tape: { x: 70, y: 610, w: 280, h: 220 },
      entries: [{ x: 2275, y: 730 }, { x: 1150, y: 30 }, { x: 1150, y: 1420 }],
      goal: { type: 'hold', survive: 600, road: 0, trucks: 3, need: 2, targets: [] },
      briefing: {
        intro: 'My lord, we are in the town, and there is a violet archer in every window. It is market day, too.\n- Take the Market Cross (C2), Fish Street (D1) and the Guild Yard (D3), and hold all three.\n- Men can go into any house with an open door. In there they are hard to hit, and they shoot well from the windows.\n- Clear a house, then keep it. The next street is easier from upstairs.',
        tip: 'Archers in the houses, pikes at the corners. Knights do not fit through a door.',
      },
      medals: { speed: [600, 720], carnage: [2400, 2150, 1650], thrift: [36, 28, 12] },
      reserves: 56,
      powers: ['smoke', 'supply', 'arty', 'napalm', 'air'],
      standardPowers: ['smoke', 'supply', 'arty', 'napalm', 'air'],
      specials: ['mg', 'bazooka', 'firepot'],
      tier: 'medium',
      roster: [
        { id: 'rifles', start: true },
        { id: 'rifles', start: true },
        { id: 'mg', start: true },
        { id: 'mg', start: true },
        { id: 'bazooka', start: true },
        { id: 'firepot' },
      ],
      seeds: { map: 5120, ground: 5120 },
    },
    {
      id: 'c-longnight',
      name: 'The Long Night',
      sub: 'Both sides of the wall',
      biome: 'urban',
      time: 'night',
      music: 'watch',
      intel: 'eggtimer',
      size: { w: 2350, h: 1450 },
      sectors: { xs: [470, 960, 1480, 1920], ys: [480, 970] },
      lines: [
        { k: 'road', w: 20, pts: [{ x: -10, y: 520 }, { x: 400, y: 520 }, { x: 960, y: 520 }, { x: 1230, y: 520 }, { x: 1300, y: 740 }, { x: 1500, y: 740 }, { x: 1900, y: 730 }, { x: 2360, y: 730 }] },
        { k: 'road', w: 14, pts: [{ x: -10, y: 1060 }, { x: 420, y: 1080 }, { x: 960, y: 1060 }, { x: 1180, y: 1050 }, { x: 1300, y: 740 }] },
        { k: 'road', w: 14, pts: [{ x: 1500, y: 740 }, { x: 1520, y: 300 }, { x: 1900, y: 280 }, { x: 2360, y: 290 }] },
        { k: 'road', w: 14, pts: [{ x: 1500, y: 740 }, { x: 1520, y: 1180 }, { x: 1900, y: 1190 }, { x: 2360, y: 1180 }] },
      ],
      areas: [
        { k: 'wood', pts: [{ x: 0, y: -14 }, { x: 150, y: -14 }, { x: 300, y: -14 }, { x: 450, y: -14 }, { x: 600, y: -14 }, { x: 750, y: -14 }, { x: 900, y: -14 }, { x: 900, y: 68 }, { x: 750, y: 53 }, { x: 600, y: 58 }, { x: 450, y: 63 }, { x: 300, y: 66 }, { x: 150, y: 49 }, { x: 0, y: 73 }] },
        { k: 'wood', pts: [{ x: 0, y: 1464 }, { x: 150, y: 1464 }, { x: 300, y: 1464 }, { x: 450, y: 1464 }, { x: 600, y: 1464 }, { x: 750, y: 1464 }, { x: 900, y: 1464 }, { x: 900, y: 1396 }, { x: 750, y: 1377 }, { x: 600, y: 1350 }, { x: 450, y: 1362 }, { x: 300, y: 1399 }, { x: 150, y: 1351 }, { x: 0, y: 1394 }] },
        { k: 'wood', pts: [{ x: -14, y: 0 }, { x: -14, y: 120 }, { x: -14, y: 240 }, { x: -14, y: 360 }, { x: 50, y: 360 }, { x: 70, y: 240 }, { x: 75, y: 120 }, { x: 60, y: 0 }] },
        { k: 'wood', pts: [{ x: -14, y: 700 }, { x: -14, y: 767 }, { x: -14, y: 833 }, { x: -14, y: 900 }, { x: 53, y: 900 }, { x: 76, y: 833 }, { x: 56, y: 767 }, { x: 54, y: 700 }] },
        { k: 'paved', pts: [{ x: 1080, y: 600 }, { x: 1430, y: 600 }, { x: 1430, y: 880 }, { x: 1080, y: 880 }] },
        { k: 'hill', pts: [{ x: 492, y: 762 }, { x: 547, y: 731 }, { x: 605, y: 699 }, { x: 683, y: 708 }, { x: 718, y: 752 }, { x: 735, y: 793 }, { x: 721, y: 836 }, { x: 667, y: 864 }, { x: 596, y: 876 }, { x: 542, y: 844 }, { x: 495, y: 811 }] },
        { k: 'wood', pts: [{ x: 262, y: 341 }, { x: 206, y: 300 }, { x: 204, y: 241 }, { x: 263, y: 206 }, { x: 333, y: 208 }, { x: 400, y: 238 }, { x: 402, y: 301 }, { x: 334, y: 329 }] },
        { k: 'wood', pts: [{ x: 256, y: 1231 }, { x: 329, y: 1226 }, { x: 392, y: 1257 }, { x: 387, y: 1309 }, { x: 346, y: 1353 }, { x: 274, y: 1348 }, { x: 203, y: 1325 }, { x: 211, y: 1270 }] },
        { k: 'wood', pts: [{ x: 561, y: 322 }, { x: 555, y: 270 }, { x: 591, y: 232 }, { x: 653, y: 221 }, { x: 714, y: 241 }, { x: 720, y: 289 }, { x: 697, y: 336 }, { x: 627, y: 338 }] },
      ],
      crossings: [],
      obstacles: [
        // the town wall, ours since yesterday: one gate, and the breach we made in it ourselves
        { k: 'palisade', x: 960, y: -10, w: 10, h: 488, own: true }, { k: 'palisade', x: 958, y: 478, w: 14, h: 84, gate: true, own: true }, { k: 'palisade', x: 960, y: 562, w: 10, h: 438, own: true }, { k: 'palisade', x: 960, y: 1120, w: 10, h: 340, own: true },
        { k: 'pill', x: 976, y: 425, w: 42, h: 32, crew: 'mg', own: true }, { k: 'pill', x: 976, y: 580, w: 42, h: 32, crew: 'mg', own: true }, { k: 'pill', x: 976, y: 930, w: 42, h: 32, crew: 'mg', own: true }, { k: 'pill', x: 976, y: 1140, w: 42, h: 32, crew: 'mg', own: true },
        { k: 'bags', x: 940, y: 1010, w: 10, h: 40 }, { k: 'bags', x: 940, y: 1070, w: 10, h: 40 }, { k: 'bags', x: 1430, y: 650, w: 10, h: 60 }, { k: 'bags', x: 1430, y: 770, w: 10, h: 60 }, { k: 'bags', x: 1490, y: 480, w: 60, h: 10 }, { k: 'bags', x: 1490, y: 1000, w: 60, h: 10 },
        { k: 'bld', x: 1090, y: 640, w: 84, h: 58 }, { k: 'bld', x: 1100, y: 800, w: 70, h: 54 },
        { k: 'rock', x: 800, y: 640, r: 22 }, { k: 'rock', x: 760, y: 1180, r: 22 }, { k: 'rock', x: 860, y: 900, r: 18 }, { k: 'rock', x: 560, y: 610, r: 20 }, { k: 'rock', x: 470, y: 960, r: 22 },
        { k: 'scrub', x: 738, y: 400, r: 34 }, { k: 'scrub', x: 720, y: 373, r: 36 }, { k: 'scrub', x: 787, y: 420, r: 33 }, { k: 'scrub', x: 792, y: 370, r: 26 },
        { k: 'scrub', x: 476, y: 1206, r: 26 }, { k: 'scrub', x: 554, y: 1217, r: 28 }, { k: 'scrub', x: 540, y: 1210, r: 34 }, { k: 'scrub', x: 503, y: 1177, r: 34 },
        { k: 'scrub', x: 371, y: 683, r: 29 }, { k: 'scrub', x: 438, y: 729, r: 29 }, { k: 'scrub', x: 368, y: 676, r: 25 }, { k: 'scrub', x: 362, y: 676, r: 25 },
        { k: 'bld', x: 2020, y: 610, w: 84, h: 58 }, { k: 'bld', x: 1270, y: 1320, w: 100, h: 60 }, { k: 'bld', x: 1290, y: 1150, w: 70, h: 54 }, { k: 'bld', x: 1290, y: 70, w: 84, h: 58 },
        { k: 'bld', x: 1830, y: 1050, w: 112, h: 64 }, { k: 'bld', x: 1250, y: 310, w: 70, h: 54 }, { k: 'bld', x: 1080, y: 70, w: 100, h: 60 }, { k: 'bld', x: 1350, y: 190, w: 78, h: 70 },
        { k: 'bld', x: 2090, y: 160, w: 78, h: 70 }, { k: 'bld', x: 2190, y: 630, w: 84, h: 58 }, { k: 'bld', x: 1130, y: 1190, w: 100, h: 60 }, { k: 'bld', x: 1850, y: 510, w: 70, h: 54 },
        { k: 'bld', x: 1080, y: 320, w: 78, h: 70 }, { k: 'bld', x: 1570, y: 340, w: 112, h: 64 }, { k: 'bld', x: 1710, y: 1230, w: 100, h: 60 }, { k: 'bld', x: 1590, y: 40, w: 78, h: 70 },
        { k: 'bld', x: 1790, y: 360, w: 64, h: 80 }, { k: 'bld', x: 2140, y: 1340, w: 84, h: 58 }, { k: 'bld', x: 1750, y: 780, w: 70, h: 54 }, { k: 'bld', x: 1080, y: 180, w: 84, h: 58 },
        { k: 'bld', x: 1600, y: 510, w: 112, h: 64 }, { k: 'bld', x: 1090, y: 1320, w: 112, h: 64 }, { k: 'bld', x: 1640, y: 160, w: 70, h: 54 }, { k: 'bld', x: 2220, y: 520, w: 100, h: 60 },
        { k: 'bld', x: 1380, y: 350, w: 78, h: 70 }, { k: 'bld', x: 2240, y: 900, w: 70, h: 54 }, { k: 'bld', x: 2190, y: 340, w: 100, h: 60 }, { k: 'bld', x: 2000, y: 480, w: 70, h: 54 },
        { k: 'bld', x: 2040, y: 1020, w: 70, h: 54 }, { k: 'bld', x: 1900, y: 340, w: 84, h: 58 }, { k: 'bld', x: 1210, y: 200, w: 70, h: 54 }, { k: 'bld', x: 1700, y: 900, w: 112, h: 64 },
        { k: 'bld', x: 1760, y: 170, w: 78, h: 70 }, { k: 'bld', x: 2060, y: 890, w: 84, h: 58 }, { k: 'bld', x: 1850, y: 40, w: 70, h: 54 }, { k: 'bld', x: 1520, y: 1340, w: 84, h: 58 },
        { k: 'bld', x: 1860, y: 1260, w: 84, h: 58 }, { k: 'bld', x: 2120, y: 40, w: 112, h: 64 }, { k: 'bld', x: 2010, y: 1280, w: 78, h: 70 }, { k: 'bld', x: 1980, y: 100, w: 64, h: 80 },
        { k: 'bld', x: 1900, y: 940, w: 70, h: 54 }, { k: 'bld', x: 1690, y: 1060, w: 70, h: 54 }, { k: 'bld', x: 2040, y: 780, w: 100, h: 60 }, { k: 'bld', x: 1410, y: 1200, w: 70, h: 54 },
        { k: 'bld', x: 1560, y: 850, w: 64, h: 80 }, { k: 'bld', x: 2220, y: 1020, w: 78, h: 70 }, { k: 'bld', x: 2230, y: 170, w: 64, h: 80 }, { k: 'bld', x: 2250, y: 780, w: 78, h: 70 },
        { k: 'bld', x: 2070, y: 350, w: 70, h: 54 }, { k: 'bld', x: 1660, y: 1360, w: 70, h: 54 }, { k: 'bld', x: 1710, y: 630, w: 84, h: 58 }, { k: 'bld', x: 1570, y: 1230, w: 84, h: 58 },
        { k: 'bld', x: 2160, y: 1230, w: 70, h: 54 }, { k: 'bld', x: 1510, y: 180, w: 70, h: 54 },
      ],
      points: [
        { id: 'start', name: 'Gatehouse', x: 1280, y: 740, r: 85, owner: 'khaki', base: true },
      ],
      garrisons: [
        { name: 'Field watch', key: 'W', men: [{ k: 'rifle', x: 420, y: 520 }, { k: 'rifle', x: 446, y: 520 }, { k: 'rifle', x: 472, y: 520 }, { k: 'rifle', x: 498, y: 520 }] },
        { name: 'Street watch', key: 'S', men: [{ k: 'mg', x: 1840, y: 700 }, { k: 'mg', x: 1866, y: 700 }, { k: 'mg', x: 1892, y: 700 }, { k: 'mg', x: 1918, y: 700 }] },
      ],
      props: [{ k: 'eggtimer', x: 700, y: 1310, r: 44, a: 70 }, { k: 'lantern', x: 1080, y: 560, r: 12, a: 0 }, { k: 'lantern', x: 1400, y: 900, r: 12, a: 0 }, { k: 'lantern', x: 1010, y: 470, r: 12, a: 0 }, { k: 'lantern', x: 1010, y: 1040, r: 12, a: 0 }, { k: 'barrels', x: 1200, y: 900, r: 14, a: 0 }, { k: 'stall', x: 1880, y: 860, r: 24, a: 0 }, { k: 'well', x: 1350, y: 590, r: 18, a: 0 }, { k: 'cart', x: 1160, y: 930, r: 17, a: 20 }, { k: 'banner', x: 1240, y: 640, r: 20, a: 0 }, { k: 'banner', x: 1350, y: 640, r: 20, a: 0 }, { k: 'logs', x: 860, y: 1250, r: 24, a: 20 }],
      olive: [
        { when: { k: 'time', t: 35 }, who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 7 }, { k: 'mg', n: 3 }] }, do: { k: 'goal' }, banner: ['Torches in the west', 'A whole host behind us, my lord. They have come to save the town.'] },
        { when: { k: 'time', t: 80 }, who: { k: 'new', from: 2, men: [{ k: 'rifle', n: 6 }] }, do: { k: 'goal' }, banner: ['And in the town', 'The town guard comes out as well. We are the wall now, my lord.'] },
        { when: { k: 'time', t: 120 }, who: { k: 'new', from: 0, men: [{ k: 'ram', n: 1 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 122 }, who: { k: 'new', from: 0, men: [{ k: 'bazooka', n: 6 }] }, do: { k: 'goal' }, banner: ['A ram', 'They bring a ram to their own gate. Ride it down!'] },
        { when: { k: 'time', t: 135 }, who: { k: 'new', from: 1, men: [{ k: 'rifle', n: 6 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 185 }, who: { k: 'new', from: 3, men: [{ k: 'tank', n: 3 }, { k: 'rifle', n: 4 }] }, do: { k: 'goal' }, banner: ['Riders', 'Knights in the north street.'] },
        { when: { k: 'time', t: 200 }, who: { k: 'new', from: 1, men: [{ k: 'mg', n: 5 }, { k: 'rifle', n: 5 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 240 }, who: { k: 'new', from: 0, men: [{ k: 'catapult', n: 1 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 243 }, who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 8 }] }, do: { k: 'goal' }, banner: ['Stones', 'A catapult on the west road.'] },
        { when: { k: 'time', t: 255 }, who: { k: 'new', from: 4, men: [{ k: 'bazooka', n: 6 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 300 }, who: { k: 'new', from: 1, men: [{ k: 'horse', n: 5 }, { k: 'tank', n: 3 }] }, do: { k: 'goal' }, banner: ['At the breach', 'Riders for the breach! Pikes!'] },
        { when: { k: 'time', t: 312 }, who: { k: 'new', from: 2, men: [{ k: 'rifle', n: 7 }, { k: 'mg', n: 4 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 355 }, who: { k: 'new', from: 0, men: [{ k: 'ram', n: 1 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 357 }, who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 7 }, { k: 'firepot', n: 3 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 365 }, who: { k: 'new', from: 1, men: [{ k: 'bazooka', n: 6 }, { k: 'rifle', n: 4 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 400 }, who: { k: 'new', from: 3, men: [{ k: 'tank', n: 4 }, { k: 'rifle', n: 5 }] }, do: { k: 'goal' }, banner: ['All of them', 'Both sides at once, my lord. It is nearly morning!'] },
        { when: { k: 'time', t: 405 }, who: { k: 'new', from: 0, men: [{ k: 'tank', n: 4 }, { k: 'rifle', n: 8 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 412 }, who: { k: 'new', from: 4, men: [{ k: 'rifle', n: 8 }, { k: 'mg', n: 4 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 415 }, who: { k: 'new', from: 1, men: [{ k: 'rifle', n: 8 }, { k: 'mg', n: 4 }] }, do: { k: 'goal' } },
      ],
      anchors: { rally: { x: 1290, y: 780 }, rifles1: { x: 1080, y: 470 }, rifles2: { x: 1070, y: 1040 } },
      tape: { x: 1130, y: 610, w: 300, h: 270 },
      entries: [{ x: 30, y: 520 }, { x: 30, y: 1070 }, { x: 2325, y: 730 }, { x: 2325, y: 285 }, { x: 2325, y: 1185 }],
      goal: { type: 'survive', survive: 480, road: 0, trucks: 3, need: 2, targets: [] },
      briefing: {
        intro: 'My lord, we have broken in, and now somebody wants to break in behind us. They will find a very good wall in their way. It is theirs.\n- Hold the Gatehouse (C2) until morning, eight minutes.\n- A relief army comes from the west. The gate (C2) and the towers are ours now. So is the hole we made in the wall (C3).\n- The town guard comes out of the streets in the east.',
        tip: 'Pikes and swords in the breach, archers in the towers, riders for the engines.',
      },
      medals: { speed: [480, 481], carnage: [2100, 1900, 1500], thrift: [36, 28, 12] },
      reserves: 60,
      powers: ['smoke', 'supply', 'arty', 'napalm', 'air'],
      standardPowers: ['smoke', 'supply', 'arty', 'napalm', 'air'],
      specials: ['mg', 'bazooka', 'horse'],
      tier: 'medium',
      roster: [
        { id: 'rifles', start: true },
        { id: 'rifles', start: true },
        { id: 'mg', start: true },
        { id: 'bazooka', start: true },
        { id: 'bazooka', start: true },
        { id: 'horse', start: true },
      ],
      seeds: { map: 5130, ground: 5130 },
    },
    {
      id: 'c-crownkeep',
      name: 'Crown Keep',
      sub: 'Three walls',
      biome: 'urban',
      time: 'dusk',
      music: 'crown',
      intel: 'rook',
      size: { w: 2750, h: 1600 },
      sectors: { xs: [420, 860, 1420, 1960], ys: [520, 1080] },
      lines: [
        { k: 'road', w: 22, pts: [{ x: -10, y: 800 }, { x: 420, y: 800 }, { x: 620, y: 800 }, { x: 640, y: 440 }, { x: 860, y: 430 }, { x: 1080, y: 440 }, { x: 1120, y: 800 }, { x: 1420, y: 800 }, { x: 1660, y: 800 }, { x: 1960, y: 800 }, { x: 2180, y: 800 }] },
        { k: 'road', w: 16, pts: [{ x: 620, y: 800 }, { x: 640, y: 1160 }, { x: 860, y: 1170 }, { x: 1080, y: 1160 }, { x: 1120, y: 800 }] },
        { k: 'road', w: 14, pts: [{ x: 1660, y: 800 }, { x: 1680, y: 300 }, { x: 2200, y: 260 }, { x: 2760, y: 280 }] },
        { k: 'road', w: 14, pts: [{ x: 1660, y: 800 }, { x: 1680, y: 1300 }, { x: 2200, y: 1340 }, { x: 2760, y: 1320 }] },
      ],
      areas: [
        { k: 'wood', pts: [{ x: 0, y: -14 }, { x: 160, y: -14 }, { x: 320, y: -14 }, { x: 480, y: -14 }, { x: 640, y: -14 }, { x: 800, y: -14 }, { x: 800, y: 45 }, { x: 640, y: 54 }, { x: 480, y: 80 }, { x: 320, y: 50 }, { x: 160, y: 83 }, { x: 0, y: 89 }] },
        { k: 'wood', pts: [{ x: 0, y: 1614 }, { x: 160, y: 1614 }, { x: 320, y: 1614 }, { x: 480, y: 1614 }, { x: 640, y: 1614 }, { x: 800, y: 1614 }, { x: 800, y: 1507 }, { x: 640, y: 1520 }, { x: 480, y: 1511 }, { x: 320, y: 1508 }, { x: 160, y: 1531 }, { x: 0, y: 1514 }] },
        { k: 'wood', pts: [{ x: -14, y: 0 }, { x: -14, y: 187 }, { x: -14, y: 373 }, { x: -14, y: 560 }, { x: 88, y: 560 }, { x: 68, y: 373 }, { x: 108, y: 187 }, { x: 133, y: 0 }] },
        { k: 'wood', pts: [{ x: -14, y: 1050 }, { x: -14, y: 1233 }, { x: -14, y: 1417 }, { x: -14, y: 1600 }, { x: 63, y: 1600 }, { x: 119, y: 1417 }, { x: 121, y: 1233 }, { x: 126, y: 1050 }] },
        { k: 'paved', pts: [{ x: 970, y: 660 }, { x: 1270, y: 660 }, { x: 1270, y: 940 }, { x: 970, y: 940 }] },
        { k: 'paved', pts: [{ x: 1520, y: 650 }, { x: 1800, y: 650 }, { x: 1800, y: 950 }, { x: 1520, y: 950 }] },
        { k: 'paved', pts: [{ x: 1990, y: 560 }, { x: 2320, y: 560 }, { x: 2320, y: 1040 }, { x: 1990, y: 1040 }] },
        { k: 'hill', pts: [{ x: 523, y: 1157 }, { x: 548, y: 1200 }, { x: 516, y: 1240 }, { x: 459, y: 1258 }, { x: 396, y: 1265 }, { x: 335, y: 1244 }, { x: 330, y: 1200 }, { x: 344, y: 1160 }, { x: 397, y: 1135 }, { x: 466, y: 1131 }] },
        { k: 'wood', pts: [{ x: 401, y: 527 }, { x: 335, y: 546 }, { x: 260, y: 539 }, { x: 223, y: 485 }, { x: 250, y: 427 }, { x: 324, y: 404 }, { x: 391, y: 429 }, { x: 437, y: 475 }] },
      ],
      crossings: [],
      obstacles: [
        // the first wall: two gates
        { k: 'palisade', x: 860, y: -10, w: 10, h: 398 }, { k: 'palisade', x: 858, y: 388, w: 14, h: 84, gate: true }, { k: 'palisade', x: 860, y: 472, w: 10, h: 656 }, { k: 'palisade', x: 858, y: 1128, w: 14, h: 84, gate: true }, { k: 'palisade', x: 860, y: 1212, w: 10, h: 398 },
        { k: 'pill', x: 886, y: 340, w: 42, h: 32, crew: 'mg' }, { k: 'pill', x: 886, y: 490, w: 42, h: 32, crew: 'mg' }, { k: 'pill', x: 886, y: 1080, w: 42, h: 32, crew: 'mg' }, { k: 'pill', x: 886, y: 1230, w: 42, h: 32, crew: 'mg' },
        // the second wall: one gate
        { k: 'palisade', x: 1420, y: -10, w: 10, h: 768 }, { k: 'palisade', x: 1418, y: 758, w: 14, h: 84, gate: true }, { k: 'palisade', x: 1420, y: 842, w: 10, h: 768 },
        { k: 'pill', x: 1446, y: 560, w: 42, h: 32, crew: 'mg' }, { k: 'pill', x: 1446, y: 705, w: 42, h: 32, crew: 'mg' }, { k: 'pill', x: 1446, y: 865, w: 42, h: 32, crew: 'mg' }, { k: 'pill', x: 1446, y: 1010, w: 42, h: 32, crew: 'mg' },
        // the keep: one gate, and the great trebuchet behind it
        { k: 'palisade', x: 1960, y: 480, w: 10, h: 278 }, { k: 'palisade', x: 1958, y: 758, w: 14, h: 84, gate: true }, { k: 'palisade', x: 1960, y: 842, w: 10, h: 278 }, { k: 'palisade', x: 1960, y: 470, w: 740, h: 10 }, { k: 'palisade', x: 1960, y: 1120, w: 740, h: 10 }, { k: 'palisade', x: 2700, y: 470, w: 10, h: 660 },
        { k: 'pill', x: 1986, y: 690, w: 42, h: 32, crew: 'mg' }, { k: 'pill', x: 1986, y: 880, w: 42, h: 32, crew: 'mg' },
        { k: 'bld', x: 2060, y: 500, w: 150, h: 60 }, { k: 'bld', x: 2060, y: 1050, w: 150, h: 56 }, { k: 'rock', x: 2400, y: 800, r: 44 }, { k: 'rock', x: 2480, y: 805, r: 46 }, { k: 'rock', x: 2570, y: 800, r: 46 },
        { k: 'bags', x: 1160, y: 740, w: 10, h: 50 }, { k: 'bags', x: 1160, y: 820, w: 10, h: 50 }, { k: 'bags', x: 1740, y: 740, w: 10, h: 50 }, { k: 'bags', x: 1740, y: 820, w: 10, h: 50 }, { k: 'bags', x: 700, y: 560, w: 60, h: 10 }, { k: 'bags', x: 700, y: 1040, w: 60, h: 10 },
        { k: 'rock', x: 560, y: 600, r: 22 }, { k: 'rock', x: 540, y: 1010, r: 20 }, { k: 'rock', x: 740, y: 800, r: 24 }, { k: 'rock', x: 720, y: 260, r: 20 }, { k: 'rock', x: 720, y: 1370, r: 22 },
        { k: 'scrub', x: 535, y: 308, r: 34 }, { k: 'scrub', x: 541, y: 311, r: 28 }, { k: 'scrub', x: 507, y: 307, r: 25 }, { k: 'scrub', x: 517, y: 338, r: 29 },
        { k: 'scrub', x: 485, y: 1323, r: 26 }, { k: 'scrub', x: 484, y: 1352, r: 27 }, { k: 'scrub', x: 545, y: 1342, r: 32 }, { k: 'scrub', x: 498, y: 1324, r: 29 },
        { k: 'scrub', x: 744, y: 676, r: 35 }, { k: 'scrub', x: 777, y: 642, r: 25 }, { k: 'scrub', x: 783, y: 651, r: 32 },
        { k: 'bld', x: 2380, y: 350, w: 100, h: 60 }, { k: 'bld', x: 980, y: 1440, w: 100, h: 60 }, { k: 'bld', x: 2150, y: 90, w: 112, h: 64 }, { k: 'bld', x: 1730, y: 1160, w: 100, h: 60 },
        { k: 'bld', x: 1490, y: 1440, w: 112, h: 64 }, { k: 'bld', x: 1260, y: 1060, w: 84, h: 58 }, { k: 'bld', x: 2310, y: 1390, w: 84, h: 58 }, { k: 'bld', x: 2550, y: 1380, w: 64, h: 80 },
        { k: 'bld', x: 2310, y: 160, w: 70, h: 54 }, { k: 'bld', x: 2050, y: 1420, w: 70, h: 54 }, { k: 'bld', x: 1170, y: 120, w: 84, h: 58 }, { k: 'bld', x: 1240, y: 1500, w: 70, h: 54 },
        { k: 'bld', x: 1320, y: 410, w: 64, h: 80 }, { k: 'bld', x: 1510, y: 40, w: 84, h: 58 }, { k: 'bld', x: 1830, y: 1390, w: 70, h: 54 }, { k: 'bld', x: 1060, y: 250, w: 112, h: 64 },
        { k: 'bld', x: 1100, y: 1290, w: 64, h: 80 }, { k: 'bld', x: 1740, y: 100, w: 100, h: 60 }, { k: 'bld', x: 1850, y: 510, w: 64, h: 80 }, { k: 'bld', x: 2040, y: 1210, w: 100, h: 60 },
        { k: 'bld', x: 1010, y: 40, w: 64, h: 80 }, { k: 'bld', x: 2570, y: 1180, w: 100, h: 60 }, { k: 'bld', x: 1670, y: 1450, w: 112, h: 64 }, { k: 'bld', x: 1490, y: 1240, w: 84, h: 58 },
        { k: 'bld', x: 2050, y: 360, w: 84, h: 58 }, { k: 'bld', x: 2450, y: 60, w: 70, h: 54 }, { k: 'bld', x: 2610, y: 60, w: 64, h: 80 }, { k: 'bld', x: 1210, y: 560, w: 112, h: 64 },
        { k: 'bld', x: 1490, y: 160, w: 78, h: 70 }, { k: 'bld', x: 2300, y: 1200, w: 100, h: 60 }, { k: 'bld', x: 2530, y: 360, w: 84, h: 58 }, { k: 'bld', x: 2180, y: 1460, w: 64, h: 80 },
        { k: 'bld', x: 2320, y: 1500, w: 100, h: 60 }, { k: 'bld', x: 1270, y: 260, w: 78, h: 70 }, { k: 'bld', x: 1500, y: 1100, w: 100, h: 60 }, { k: 'bld', x: 1830, y: 380, w: 78, h: 70 },
        { k: 'bld', x: 1520, y: 330, w: 64, h: 80 }, { k: 'bld', x: 1720, y: 980, w: 78, h: 70 }, { k: 'bld', x: 1120, y: 1150, w: 64, h: 80 }, { k: 'bld', x: 1140, y: 1010, w: 64, h: 80 },
        { k: 'bld', x: 2010, y: 130, w: 78, h: 70 }, { k: 'bld', x: 1150, y: 430, w: 64, h: 80 }, { k: 'bld', x: 2250, y: 320, w: 84, h: 58 }, { k: 'bld', x: 1710, y: 490, w: 64, h: 80 },
        { k: 'bld', x: 1540, y: 560, w: 84, h: 58 }, { k: 'bld', x: 960, y: 1320, w: 84, h: 58 }, { k: 'bld', x: 1270, y: 1180, w: 100, h: 60 }, { k: 'bld', x: 1130, y: 1420, w: 64, h: 80 },
        { k: 'bld', x: 1310, y: 120, w: 78, h: 70 }, { k: 'bld', x: 2450, y: 1190, w: 70, h: 54 }, { k: 'bld', x: 2470, y: 170, w: 84, h: 58 }, { k: 'bld', x: 2330, y: 40, w: 70, h: 54 },
        { k: 'bld', x: 2540, y: 1510, w: 84, h: 58 }, { k: 'bld', x: 940, y: 230, w: 70, h: 54 }, { k: 'bld', x: 1830, y: 1510, w: 84, h: 58 }, { k: 'bld', x: 1630, y: 150, w: 64, h: 80 },
        { k: 'bld', x: 1850, y: 1020, w: 64, h: 80 },
      ],
      points: [
        { id: 'start', name: 'Camp', x: 200, y: 800, r: 65, owner: 'khaki', base: true },
        { id: 'outer', name: 'Outer Ward', x: 1120, y: 800, r: 90, owner: 'olive' },
        { id: 'middle', name: 'Middle Ward', x: 1650, y: 800, r: 90, owner: 'olive' },
        { id: 'throne', name: 'Throne Yard', x: 2140, y: 800, r: 90, owner: 'olive' },
      ],
      garrisons: [
        { name: 'North gate', key: 'N', men: [{ k: 'rifle', x: 950, y: 410 }, { k: 'rifle', x: 976, y: 410 }, { k: 'rifle', x: 950, y: 436 }, { k: 'rifle', x: 976, y: 436 }, { k: 'mg', x: 1000, y: 470 }, { k: 'mg', x: 1026, y: 470 }] },
        { name: 'South gate', key: 'S', men: [{ k: 'bazooka', x: 950, y: 1150 }, { k: 'bazooka', x: 976, y: 1150 }, { k: 'bazooka', x: 950, y: 1176 }, { k: 'bazooka', x: 976, y: 1176 }, { k: 'mg', x: 1000, y: 1210 }, { k: 'mg', x: 1026, y: 1210 }] },
        { name: 'Outer guard', key: 'O', men: [{ k: 'rifle', x: 1080, y: 770 }, { k: 'rifle', x: 1106, y: 770 }, { k: 'rifle', x: 1132, y: 770 }, { k: 'rifle', x: 1158, y: 770 }, { k: 'rifle', x: 1080, y: 796 }, { k: 'rifle', x: 1106, y: 796 }, { k: 'rifle', x: 1132, y: 796 }, { k: 'rifle', x: 1158, y: 796 }] },
        { name: 'Outer archers', key: 'A', men: [{ k: 'mg', x: 1190, y: 770 }, { k: 'mg', x: 1216, y: 770 }, { k: 'mg', x: 1190, y: 796 }, { k: 'mg', x: 1216, y: 796 }] },
        { name: 'Middle pikes', key: 'P', men: [{ k: 'bazooka', x: 1530, y: 770 }, { k: 'bazooka', x: 1556, y: 770 }, { k: 'bazooka', x: 1582, y: 770 }, { k: 'bazooka', x: 1530, y: 796 }, { k: 'bazooka', x: 1556, y: 796 }, { k: 'bazooka', x: 1582, y: 796 }] },
        { name: 'Middle guard', key: 'M', men: [{ k: 'rifle', x: 1610, y: 760 }, { k: 'rifle', x: 1636, y: 760 }, { k: 'rifle', x: 1662, y: 760 }, { k: 'rifle', x: 1688, y: 760 }, { k: 'rifle', x: 1610, y: 786 }, { k: 'rifle', x: 1636, y: 786 }, { k: 'rifle', x: 1662, y: 786 }] },
        { name: 'Middle archers', key: 'B', men: [{ k: 'mg', x: 1700, y: 840 }, { k: 'mg', x: 1726, y: 840 }, { k: 'mg', x: 1752, y: 840 }, { k: 'mg', x: 1778, y: 840 }] },
        { name: 'Middle knights', key: 'K', men: [{ k: 'tank', x: 1640, y: 880 }, { k: 'tank', x: 1674, y: 880 }, { k: 'tank', x: 1708, y: 880 }] },
        { name: 'King\'s guard', key: 'G', men: [{ k: 'rifle', x: 2090, y: 770 }, { k: 'rifle', x: 2116, y: 770 }, { k: 'rifle', x: 2142, y: 770 }, { k: 'rifle', x: 2168, y: 770 }, { k: 'rifle', x: 2090, y: 796 }, { k: 'rifle', x: 2116, y: 796 }, { k: 'rifle', x: 2142, y: 796 }, { k: 'rifle', x: 2168, y: 796 }] },
        { name: 'King\'s archers', key: 'Q', men: [{ k: 'mg', x: 2110, y: 860 }, { k: 'mg', x: 2136, y: 860 }, { k: 'mg', x: 2162, y: 860 }, { k: 'mg', x: 2188, y: 860 }, { k: 'mg', x: 2214, y: 860 }] },
        { name: 'King\'s knights', key: 'R', men: [{ k: 'tank', x: 2200, y: 720 }, { k: 'tank', x: 2234, y: 720 }, { k: 'tank', x: 2268, y: 720 }] },
        { name: 'Oak Company', key: 'Z', ally: true, at: 170, men: [{ k: 'rifle', x: 150, y: 980 }, { k: 'rifle', x: 176, y: 980 }, { k: 'rifle', x: 202, y: 980 }, { k: 'rifle', x: 228, y: 980 }, { k: 'rifle', x: 254, y: 980 }], route: [{ x: 640, y: 1160 }, { x: 760, y: 1170 }, { x: 1080, y: 860 }] },
        { name: 'Barley Company', key: 'Y', ally: true, at: 200, men: [{ k: 'bazooka', x: 150, y: 640 }, { k: 'bazooka', x: 176, y: 640 }, { k: 'bazooka', x: 202, y: 640 }, { k: 'bazooka', x: 228, y: 640 }, { k: 'bazooka', x: 254, y: 640 }], route: [{ x: 640, y: 440 }, { x: 760, y: 430 }, { x: 1080, y: 740 }] },
      ],
      props: [{ k: 'rook', x: 1290, y: 1330, r: 50, a: 0 }, { k: 'barrels', x: 1010, y: 640, r: 14, a: 0 }, { k: 'barrels', x: 1560, y: 980, r: 14, a: 0 }, { k: 'well', x: 1240, y: 900, r: 18, a: 0 }, { k: 'stall', x: 1030, y: 960, r: 24, a: 0 }, { k: 'lantern', x: 2000, y: 640, r: 12, a: 0 }, { k: 'lantern', x: 2000, y: 960, r: 12, a: 0 }, { k: 'throne', x: 2270, y: 800, r: 34, a: 0 }, { k: 'tent', x: 110, y: 700, r: 24, a: 0 }, { k: 'tent', x: 120, y: 900, r: 22, a: 0 }, { k: 'banner', x: 300, y: 740, r: 20, a: 0 }, { k: 'banner', x: 300, y: 860, r: 20, a: 0 }, { k: 'cart', x: 330, y: 980, r: 17, a: 0 }],
      olive: [
        { when: { k: 'entered', i: 2, j: 1 }, who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 6 }, { k: 'mg', n: 3 }] }, do: { k: 'goal' }, banner: ['The first wall', 'We are through the first one, my lord! Only two more.'] },
        { when: { k: 'captured', id: 'outer' }, who: { k: 'new', from: 1, men: [{ k: 'tank', n: 4 }, { k: 'rifle', n: 3 }] }, do: { k: 'attack', i: 2, j: 1 }, banner: ['They come down', 'Knights from the middle ward.'] },
        { when: { k: 'entered', i: 3, j: 1 }, who: { k: 'new', from: 1, men: [{ k: 'bazooka', n: 6 }, { k: 'mg', n: 3 }] }, do: { k: 'goal' }, banner: ['The second wall', 'Two walls down. They are shouting in the keep.'] },
        { when: { k: 'captured', id: 'middle' }, who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 8 }, { k: 'firepot', n: 3 }] }, do: { k: 'attack', i: 3, j: 1 } },
        { when: { k: 'after', step: 3, wait: 60 }, who: { k: 'new', from: 1, men: [{ k: 'tank', n: 3 }] }, do: { k: 'attack', i: 3, j: 1 } },
        { when: { k: 'captured', id: 'throne' }, who: { k: 'new', from: 0, men: [{ k: 'tank', n: 4 }, { k: 'rifle', n: 6 }] }, do: { k: 'attack', i: 4, j: 1 }, banner: ['The throne yard', 'It is ours, my lord! Now everybody in the kingdom comes to take it back.'] },
        { when: { k: 'after', step: 5, wait: 5 }, who: { k: 'new', from: 1, men: [{ k: 'bazooka', n: 6 }, { k: 'mg', n: 4 }] }, do: { k: 'attack', i: 4, j: 1 } },
        { when: { k: 'after', step: 5, wait: 45 }, who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 7 }] }, do: { k: 'attack', i: 4, j: 1 } },
        { when: { k: 'after', step: 5, wait: 80 }, who: { k: 'new', from: 1, men: [{ k: 'tank', n: 4 }, { k: 'rifle', n: 5 }] }, do: { k: 'attack', i: 4, j: 1 }, banner: ['The last of them', 'The king\\u2019s own banner, my lord. There is nobody behind it.'] },
        { when: { k: 'after', step: 5, wait: 84 }, who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 6 }, { k: 'bazooka', n: 4 }] }, do: { k: 'attack', i: 4, j: 1 } },
      ],
      anchors: { rally: { x: 240, y: 830 }, rifles1: { x: 330, y: 740 }, rifles2: { x: 330, y: 870 } },
      tape: { x: 60, y: 690, w: 300, h: 230 },
      great: { x: 2480, y: 800, firstAt: 75, gap: 40, warn: 7, r: 92, dmg: 70, roll: 300, wall: 420, until: 'throne', near: 300 },
      entries: [{ x: 2725, y: 285 }, { x: 2725, y: 1320 }],
      goal: { type: 'hold', survive: 600, road: 0, trucks: 3, need: 2, targets: [] },
      briefing: {
        intro: 'My lord, the last page of the map. Three walls, one inside the other, and a king in the middle who has stopped answering letters.\n- Take the Outer Ward (C2), the Middle Ward (D2) and the Throne Yard (E2), and hold all three.\n- The king\'s great trebuchet stands behind the throne. Wherever we stand close together, it aims. The mark shows first, so do not be on it.\n- What it throws does not care whose wall it hits. I only mention it.',
        tip: 'Stand a regiment in front of a wall, wait for the mark, then leave. Let them knock for you.',
      },
      medals: { speed: [900, 1080], carnage: [2680, 2500, 1900], thrift: [40, 30, 12] },
      reserves: 120,
      powers: ['smoke', 'supply', 'arty', 'napalm', 'air'],
      standardPowers: ['smoke', 'supply', 'arty', 'napalm', 'air'],
      specials: ['ram', 'catapult', 'mg', 'tank'],
      tier: 'medium',
      roster: [
        { id: 'rifles', start: true },
        { id: 'rifles', start: true },
        { id: 'ram', start: true },
        { id: 'catapult', start: true },
        { id: 'mg', start: true },
        { id: 'tank', start: true },
      ],
      seeds: { map: 5140, ground: 5140 },
    },
  ],
}
