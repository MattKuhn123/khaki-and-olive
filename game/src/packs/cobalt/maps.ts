// Every mission's ground plan and olive plan as plain data: where things are, what olive has
// and when it comes. src/missions/custom.ts plays every map in MAPS.custom, and the map and mission lab (/maps/) edits them: its Send to game
// button writes changed sections back in here (scripts/lab-patch.ts).
// Map units: x to the east, y to the south; Sandbox and Frostbite are 1500 x 950.
import type { PowerId, UnitKind } from '../../data/stats'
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
 *  shoot across; the high side is on the left going from the first dot to the last) or barbed wire (men
 *  can't get through it; tanks and trucks roll over it and flatten a gap; engineers cut gaps) or tank traps
 *  (steel hedgehogs: tanks and trucks can't get through, men walk through; engineers blow gaps). w: width in px. */
/** How far a cliff's rock face hangs down the screen below its lip, in widths (it blocks all of it). */
export const CLIFF_DROP = 1.5
export interface PaintLine { k: 'road' | 'river' | 'ravine' | 'wadi' | 'cliff' | 'wire' | 'traps'; w: number; pts: Pt[] }
/** A painted outline: marsh (bogs everyone down, tanks nearly stop), water (deep: blocks like a
 *  river) or paved (town ground, looks only). */
export interface PaintArea { k: 'marsh' | 'water' | 'paved'; pts: Pt[] }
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
  // Every mission's map, Mission 1 on, in this order: Sandbox and Frostbite first, then the maps made
  // in the map lab (/maps/), which edits them all the same way.
  custom: [
    {
      id: 'c-landfall',
      name: 'Operation Landfall',
      sub: 'Relay station',
      biome: 'desert',
      time: 'sunset',
      music: 'drunkenSailor',
      intel: 'toaster',
      size: { w: 2000, h: 1250 },
      sectors: { xs: [400, 800, 1200, 1600], ys: [400, 760, 1000] },
      lines: [
        { k: 'road', w: 18, pts: [{ x: -10, y: 1080 }, { x: 260, y: 1050 }, { x: 560, y: 880 }, { x: 800, y: 720 }, { x: 1080, y: 640 }, { x: 1500, y: 660 }, { x: 2010, y: 640 }] },
        { k: 'road', w: 14, pts: [{ x: 1080, y: 640 }, { x: 1300, y: 460 }, { x: 1620, y: 300 }, { x: 1700, y: -10 }] },
        { k: 'wadi', w: 60, pts: [{ x: 500, y: -10 }, { x: 560, y: 220 }, { x: 470, y: 460 }, { x: 180, y: 580 }, { x: -10, y: 600 }] },
        { k: 'cliff', w: 26, pts: [{ x: 1180, y: 900 }, { x: 1380, y: 960 }, { x: 1600, y: 930 }] },
      ],
      areas: [
        { k: 'paved', pts: [{ x: 1500, y: 180 }, { x: 1850, y: 170 }, { x: 1870, y: 370 }, { x: 1530, y: 390 }] },
      ],
      crossings: [],
      props: [
        { k: 'toaster', x: 765, y: 232, r: 22, a: -14 },
        { k: 'wreck', x: 700, y: 330, r: 105, a: 18 },
        { k: 'dish', x: 1010, y: 505, r: 30, a: 20 },
        { k: 'dish', x: 1090, y: 520, r: 22, a: -30 },
        { k: 'dish', x: 1560, y: 215, r: 26, a: 70 },
        { k: 'pod', x: 150, y: 960, r: 24, a: 12 },
        { k: 'pod', x: 235, y: 1170, r: 24, a: -20 },
        { k: 'pod', x: 360, y: 1130, r: 20, a: 40 },
        { k: 'spire', x: 1480, y: 1120, r: 60, a: 0 },
        { k: 'spire', x: 1010, y: 190, r: 48, a: 0 },
        { k: 'spire', x: 180, y: 260, r: 54, a: 0 },
      ],
      obstacles: [
        // cover on the way up
        { k: 'rock', x: 470, y: 860, r: 26 },
        { k: 'rock', x: 560, y: 980, r: 24 },
        { k: 'bags', x: 640, y: 740, w: 60, h: 10 },
        { k: 'rock', x: 690, y: 880, r: 22 },
        { k: 'scrub', x: 560, y: 700, r: 26 },
        { k: 'rock', x: 590, y: 400, r: 24 },
        { k: 'rock', x: 820, y: 400, r: 26 },
        // the relay station
        { k: 'bld', x: 850, y: 530, w: 60, h: 46 },
        { k: 'bld', x: 990, y: 690, w: 54, h: 44 },
        { k: 'bags', x: 1080, y: 580, w: 10, h: 60 },
        { k: 'bags', x: 1080, y: 680, w: 10, h: 50 },
        { k: 'bags', x: 830, y: 650, w: 10, h: 50 },
        // between the relay and the landing pads
        { k: 'rock', x: 1240, y: 600, r: 26 },
        { k: 'rock', x: 1290, y: 740, r: 24 },
        { k: 'scrub', x: 1400, y: 560, r: 26 },
        { k: 'rock', x: 1330, y: 340, r: 28 },
        { k: 'rock', x: 1200, y: 420, r: 22 },
        { k: 'scrub', x: 1180, y: 260, r: 26 },
        // the landing pads
        { k: 'bags', x: 1610, y: 185, w: 70, h: 10 },
        { k: 'bld', x: 1790, y: 230, w: 50, h: 50 },
        { k: 'bags', x: 1535, y: 300, w: 10, h: 60 },
        { k: 'bags', x: 1560, y: 450, w: 70, h: 10 },
        // loose ground
        { k: 'rock', x: 90, y: 800, r: 24 },
        { k: 'scrub', x: 320, y: 720, r: 26 },
        { k: 'rock', x: 330, y: 400, r: 26 },
        { k: 'scrub', x: 120, y: 450, r: 24 },
        { k: 'scrub', x: 830, y: 1080, r: 26 },
        { k: 'rock', x: 980, y: 990, r: 26 },
        { k: 'scrub', x: 1120, y: 1130, r: 24 },
        { k: 'rock', x: 1700, y: 1060, r: 26 },
        { k: 'scrub', x: 1780, y: 860, r: 26 },
        { k: 'scrub', x: 820, y: 130, r: 24 },
        { k: 'rock', x: 1400, y: 110, r: 24 },
      ],
      points: [
        { id: 'start', name: 'Landing Zone', x: 240, y: 1050, r: 60, owner: 'khaki', base: true },
        { id: 'relay', name: 'Relay', x: 950, y: 620, r: 80, owner: 'olive' },
        { id: 'wreck', name: 'Crash Site', x: 700, y: 330, r: 75, owner: 'olive' },
        { id: 'pads', name: 'Landing Pads', x: 1640, y: 280, r: 115, owner: 'olive' },
      ],
      garrisons: [
        { name: 'Pickets', key: 'P', men: [{ k: 'regular', x: 590, y: 790 }, { k: 'regular', x: 625, y: 810 }, { k: 'regular', x: 610, y: 770 }, { k: 'regular', x: 650, y: 790 }] },
        { name: 'Relay guard', key: 'G', men: [{ k: 'suppressor', x: 870, y: 640 }, { k: 'regular', x: 900, y: 590 }, { k: 'regular', x: 940, y: 610 }, { k: 'regular', x: 980, y: 640 }, { k: 'regular', x: 930, y: 660 }, { k: 'regular', x: 1010, y: 610 }] },
        { name: 'Wreck guard', key: 'W', men: [{ k: 'suppressor', x: 700, y: 440 }, { k: 'regular', x: 640, y: 400 }, { k: 'regular', x: 670, y: 420 }, { k: 'regular', x: 740, y: 430 }, { k: 'regular', x: 780, y: 400 }, { k: 'regular', x: 800, y: 360 }] },
        { name: 'Road patrol', key: 'R', men: [{ k: 'regular', x: 1250, y: 520 }, { k: 'regular', x: 1280, y: 500 }, { k: 'regular', x: 1270, y: 540 }, { k: 'lancer', x: 1300, y: 520 }], route: [{ x: 1250, y: 520 }, { x: 1440, y: 420 }, { x: 1360, y: 640 }] },
        { name: 'Pad guard', key: 'L', men: [{ k: 'suppressor', x: 1530, y: 330 }, { k: 'regular', x: 1590, y: 300 }, { k: 'regular', x: 1620, y: 340 }, { k: 'regular', x: 1660, y: 260 }, { k: 'regular', x: 1690, y: 310 }, { k: 'lancer', x: 1610, y: 250 }, { k: 'regular', x: 1650, y: 350 }] },
        { name: 'Pad armor', key: 'J', men: [{ k: 'jugg', x: 1700, y: 350 }] },
      ],
      olive: [
        { when: { k: 'captured', id: 'relay' }, who: { k: 'new', from: 0, men: [{ k: 'regular', n: 14 }] }, do: { k: 'goal' }, banner: ['They want it back', 'Machines marching on the Relay'] },
        { when: { k: 'after', step: 0, wait: 60 }, who: { k: 'new', from: 0, men: [{ k: 'regular', n: 12 }, { k: 'suppressor', n: 2 }] }, do: { k: 'goal' } },
        { when: { k: 'after', step: 1, wait: 60 }, who: { k: 'new', from: 1, men: [{ k: 'regular', n: 10 }, { k: 'scorcher', n: 1 }, { k: 'jugg', n: 1 }] }, do: { k: 'goal' } },
        { when: { k: 'captured', id: 'pads' }, who: { k: 'new', from: 1, men: [{ k: 'regular', n: 14 }, { k: 'lancer', n: 2 }] }, do: { k: 'goal' } },
        { when: { k: 'after', step: 3, wait: 50 }, who: { k: 'new', from: 0, men: [{ k: 'regular', n: 14 }, { k: 'suppressor', n: 2 }] }, do: { k: 'goal' } },
        { when: { k: 'after', step: 4, wait: 60 }, who: { k: 'new', from: 0, men: [{ k: 'regular', n: 16 }, { k: 'lancer', n: 2 }, { k: 'jugg', n: 2 }] }, do: { k: 'goal' }, banner: ['Last ranks', 'Everything they have left'] },
      ],
      anchors: { rally: { x: 250, y: 1070 }, rifles1: { x: 300, y: 980 }, rifles2: { x: 380, y: 1080 } },
      tape: { x: 90, y: 940, w: 320, h: 230 },
      entries: [{ x: 1980, y: 640 }, { x: 1700, y: 20 }],
      goal: { type: 'hold', survive: 600, road: 0, trucks: 3, need: 2, targets: [] },
      briefing: {
        intro: 'We are down, lieutenant. The machines hold everything past the landing zone.\n- Take the Relay (C2) and the Crash Site (B1).\n- Take the Landing Pads (E1), then hold all three.',
        tip: 'Machines come in ranks. Repeaters cut them down, and Launchers crack a Juggernaut.',
      },
      medals: { speed: [360, 450], carnage: [130, 115, 90], thrift: [75, 60, 40] },
      powers: ['uav', 'smoke', 'arty'],
      standardPowers: ['uav', 'smoke', 'arty'],
      tier: 'medium',
      roster: [
        { id: 'rifles', start: true },
        { id: 'rifles', start: true },
        { id: 'mg', start: true },
        { id: 'bazooka' },
        { id: 'tank' },
        { id: 'flame' },
      ],
      seeds: { map: 5100, ground: 5100 },
    },
    {
      id: 'c-meteor',
      name: 'Operation Meteor',
      sub: 'Gun mesa',
      biome: 'desert',
      time: 'dusk',
      music: 'santianna',
      intel: 'duck',
      size: { w: 2400, h: 1600 },
      sectors: { xs: [420, 860, 1300, 1700], ys: [480, 860, 1120] },
      lines: [
        { k: 'road', w: 18, pts: [{ x: -10, y: 300 }, { x: 300, y: 330 }, { x: 620, y: 520 }, { x: 1000, y: 620 }, { x: 1400, y: 800 }, { x: 1800, y: 1080 }, { x: 2410, y: 1240 }] },
        { k: 'road', w: 14, pts: [{ x: 1000, y: 620 }, { x: 940, y: 900 }, { x: 700, y: 1180 }, { x: 560, y: 1610 }] },
        { k: 'road', w: 14, pts: [{ x: 1400, y: 800 }, { x: 1700, y: 560 }, { x: 1960, y: 330 }, { x: 2060, y: -10 }] },
        { k: 'cliff', w: 26, pts: [{ x: 1540, y: 300 }, { x: 1620, y: 520 }, { x: 1800, y: 600 }] },
        { k: 'cliff', w: 26, pts: [{ x: 420, y: 1010 }, { x: 560, y: 1080 }, { x: 620, y: 1240 }] },
        { k: 'wadi', w: 60, pts: [{ x: 1240, y: -10 }, { x: 1200, y: 240 }, { x: 1300, y: 420 }, { x: 1220, y: 620 }] },
      ],
      areas: [
        { k: 'paved', pts: [{ x: 1860, y: 250 }, { x: 2160, y: 238 }, { x: 2174, y: 420 }, { x: 1850, y: 428 }] },
        { k: 'paved', pts: [{ x: 1010, y: 560 }, { x: 1190, y: 548 }, { x: 1204, y: 690 }, { x: 1000, y: 698 }] },
      ],
      crossings: [],
      props: [
        { k: 'duck', x: 755, y: 1425, r: 22, a: 25 },
        { k: 'wreck', x: 470, y: 760, r: 105, a: -14 },
        { k: 'dish', x: 1950, y: 250, r: 30, a: 20 },
        { k: 'dish', x: 2090, y: 300, r: 24, a: -40 },
        { k: 'pod', x: 160, y: 220, r: 24, a: 10 },
        { k: 'pod', x: 330, y: 190, r: 24, a: -24 },
        { k: 'pod', x: 210, y: 470, r: 20, a: 35 },
        { k: 'spire', x: 1500, y: 1330, r: 60, a: 0 },
        { k: 'spire', x: 900, y: 250, r: 52, a: 0 },
        { k: 'spire', x: 2230, y: 820, r: 56, a: 0 },
        { k: 'spire', x: 220, y: 1330, r: 50, a: 0 },
      ],
      obstacles: [
        { k: 'rock', x: 560, y: 380, r: 26 },
        { k: 'rock', x: 640, y: 640, r: 24 },
        { k: 'bags', x: 780, y: 520, w: 10, h: 60 },
        { k: 'scrub', x: 430, y: 540, r: 26 },
        { k: 'rock', x: 860, y: 470, r: 24 },
        { k: 'bld', x: 1040, y: 500, w: 56, h: 44 },
        { k: 'bags', x: 1190, y: 610, w: 10, h: 60 },
        { k: 'bags', x: 980, y: 720, w: 60, h: 10 },
        { k: 'rock', x: 1290, y: 680, r: 26 },
        { k: 'rock', x: 1180, y: 860, r: 24 },
        { k: 'bags', x: 1770, y: 310, w: 10, h: 70 },
        { k: 'bags', x: 1890, y: 470, w: 70, h: 10 },
        { k: 'bld', x: 2110, y: 210, w: 50, h: 46 },
        { k: 'rock', x: 1660, y: 680, r: 26 },
        { k: 'scrub', x: 1560, y: 860, r: 26 },
        { k: 'rock', x: 760, y: 1000, r: 24 },
        { k: 'scrub', x: 870, y: 1120, r: 26 },
        { k: 'bags', x: 820, y: 1300, w: 10, h: 60 },
        { k: 'bld', x: 560, y: 1330, w: 56, h: 46 },
        { k: 'rock', x: 930, y: 1330, r: 26 },
        { k: 'rock', x: 1240, y: 1100, r: 26 },
        { k: 'scrub', x: 1080, y: 1240, r: 24 },
        { k: 'rock', x: 1440, y: 1060, r: 22 },
        { k: 'scrub', x: 1760, y: 1290, r: 26 },
        { k: 'rock', x: 2050, y: 980, r: 26 },
        { k: 'rock', x: 1980, y: 700, r: 24 },
        { k: 'scrub', x: 1040, y: 140, r: 26 },
        { k: 'rock', x: 1380, y: 140, r: 26 },
        { k: 'scrub', x: 1420, y: 560, r: 24 },
        { k: 'rock', x: 2200, y: 1430, r: 28 },
        { k: 'rock', x: 330, y: 1050, r: 24 },
        { k: 'scrub', x: 160, y: 820, r: 24 },
        { k: 'rock', x: 1260, y: 1450, r: 24 },
      ],
      points: [
        { id: 'start', name: 'Landing Zone', x: 240, y: 330, r: 60, owner: 'khaki', base: true },
        { id: 'cross', name: 'Crossroads', x: 1080, y: 640, r: 95, owner: 'olive' },
        { id: 'depot', name: 'Fuel Depot', x: 700, y: 1290, r: 100, owner: 'olive' },
        { id: 'mesa', name: 'Gun Mesa', x: 1990, y: 330, r: 115, owner: 'olive' },
      ],
      garrisons: [
        { name: 'Pickets', key: 'P', men: [{ k: 'regular', x: 678, y: 426 }, { k: 'regular', x: 706, y: 426 }, { k: 'regular', x: 734, y: 426 }, { k: 'regular', x: 762, y: 426 }, { k: 'regular', x: 678, y: 454 }] },
        { name: 'Crossroads guard', key: 'G', men: [{ k: 'suppressor', x: 1058, y: 626 }, { k: 'regular', x: 1086, y: 626 }, { k: 'regular', x: 1114, y: 626 }, { k: 'regular', x: 1142, y: 626 }, { k: 'regular', x: 1058, y: 654 }, { k: 'regular', x: 1086, y: 654 }, { k: 'regular', x: 1114, y: 654 }, { k: 'regular', x: 1142, y: 654 }] },
        { name: 'Depot guard', key: 'D', men: [{ k: 'suppressor', x: 668, y: 1216 }, { k: 'regular', x: 696, y: 1216 }, { k: 'regular', x: 724, y: 1216 }, { k: 'regular', x: 752, y: 1216 }, { k: 'regular', x: 668, y: 1244 }, { k: 'regular', x: 696, y: 1244 }, { k: 'regular', x: 724, y: 1244 }, { k: 'regular', x: 752, y: 1244 }, { k: 'lancer', x: 668, y: 1272 }] },
        { name: 'Mesa line', key: 'L', men: [{ k: 'regular', x: 1828, y: 356 }, { k: 'regular', x: 1856, y: 356 }, { k: 'regular', x: 1884, y: 356 }, { k: 'regular', x: 1912, y: 356 }, { k: 'regular', x: 1828, y: 384 }, { k: 'regular', x: 1856, y: 384 }, { k: 'regular', x: 1884, y: 384 }, { k: 'regular', x: 1912, y: 384 }, { k: 'suppressor', x: 1828, y: 412 }, { k: 'suppressor', x: 1856, y: 412 }] },
        { name: 'Mesa guard', key: 'M', men: [{ k: 'regular', x: 1978, y: 286 }, { k: 'regular', x: 2006, y: 286 }, { k: 'regular', x: 2034, y: 286 }, { k: 'regular', x: 2062, y: 286 }, { k: 'regular', x: 1978, y: 314 }, { k: 'regular', x: 2006, y: 314 }, { k: 'lancer', x: 2034, y: 314 }] },
        { name: 'Road patrol', key: 'R', men: [{ k: 'regular', x: 1438, y: 786 }, { k: 'regular', x: 1466, y: 786 }, { k: 'regular', x: 1494, y: 786 }, { k: 'regular', x: 1522, y: 786 }, { k: 'regular', x: 1438, y: 814 }], route: [{ x: 1480, y: 800 }, { x: 1700, y: 1000 }, { x: 1500, y: 620 }] },
      ],
      olive: [
        { when: { k: 'captured', id: 'cross' }, who: { k: 'new', from: 0, men: [{ k: 'regular', n: 14 }] }, do: { k: 'goal' }, banner: ['Counter-attack', 'Machines on the east road'] },
        { when: { k: 'after', step: 0, wait: 55 }, who: { k: 'new', from: 1, men: [{ k: 'regular', n: 12 }, { k: 'suppressor', n: 2 }] }, do: { k: 'goal' } },
        { when: { k: 'captured', id: 'depot' }, who: { k: 'new', from: 2, men: [{ k: 'regular', n: 14 }, { k: 'scorcher', n: 1 }] }, do: { k: 'goal' } },
        { when: { k: 'captured', id: 'mesa' }, who: { k: 'new', from: 0, men: [{ k: 'regular', n: 16 }, { k: 'lancer', n: 1 }] }, do: { k: 'goal' } },
        { when: { k: 'after', step: 3, wait: 50 }, who: { k: 'new', from: 1, men: [{ k: 'regular', n: 14 }, { k: 'jugg', n: 1 }] }, do: { k: 'goal' }, banner: ['Juggernaut', 'Heavy armor on the mesa road'] },
        { when: { k: 'after', step: 4, wait: 55 }, who: { k: 'new', from: 0, men: [{ k: 'regular', n: 20 }, { k: 'suppressor', n: 2 }] }, do: { k: 'goal' }, banner: ['Last ranks', 'Everything they have left'] },
      ],
      anchors: { rally: { x: 250, y: 350 }, rifles1: { x: 400, y: 330 }, rifles2: { x: 330, y: 450 } },
      tape: { x: 80, y: 230, w: 330, h: 250 },
      entries: [{ x: 2380, y: 1230 }, { x: 2050, y: 20 }, { x: 580, y: 1580 }],
      goal: { type: 'hold', survive: 600, road: 0, trucks: 3, need: 2, targets: [] },
      briefing: {
        intro: 'Their guns on the mesa cover the whole plain, lieutenant. You have drop pods now.\n- Take the Crossroads (C2) and the Fuel Depot (B4).\n- Take the Gun Mesa (E1), then hold all three.',
        tip: 'Drop troops can land right on top of the machines. Sweep the beam along a rank, not across it.',
      },
      medals: { speed: [420, 510], carnage: [130, 115, 90], thrift: [75, 60, 40] },
      powers: ['para', 'uav', 'air'],
      standardPowers: ['para', 'uav', 'air'],
      tier: 'medium',
      roster: [
        { id: 'rifles', start: true },
        { id: 'rifles', start: true },
        { id: 'mg', start: true },
        { id: 'bazooka' },
        { id: 'flame' },
        { id: 'tank' },
      ],
      seeds: { map: 5200, ground: 5200 },
    },
    {
      id: 'c-breaker',
      name: 'Operation Breaker',
      sub: 'War foundries',
      biome: 'desert',
      time: 'noon',
      music: 'randyDandy',
      intel: 'cone',
      size: { w: 2400, h: 1600 },
      sectors: { xs: [620, 1120, 1640, 1960], ys: [440, 900] },
      lines: [
        { k: 'road', w: 18, pts: [{ x: 2410, y: 1180 }, { x: 2060, y: 1130 }, { x: 1700, y: 980 }, { x: 1300, y: 900 }, { x: 900, y: 820 }, { x: 520, y: 560 }, { x: -10, y: 480 }] },
        { k: 'road', w: 14, pts: [{ x: 1700, y: 980 }, { x: 1560, y: 640 }, { x: 1420, y: 330 }, { x: 1380, y: -10 }] },
        { k: 'road', w: 14, pts: [{ x: 900, y: 820 }, { x: 820, y: 1100 }, { x: 860, y: 1340 }, { x: 820, y: 1610 }] },
        { k: 'cliff', w: 26, pts: [{ x: 1180, y: 520 }, { x: 1010, y: 470 }, { x: 840, y: 540 }] },
        { k: 'cliff', w: 26, pts: [{ x: 1240, y: 1180 }, { x: 1360, y: 1280 }, { x: 1330, y: 1430 }] },
        { k: 'traps', w: 12, pts: [{ x: 1180, y: 960 }, { x: 1190, y: 1090 }] },
      ],
      areas: [
        { k: 'paved', pts: [{ x: 1300, y: 260 }, { x: 1540, y: 248 }, { x: 1554, y: 430 }, { x: 1290, y: 438 }] },
        { k: 'paved', pts: [{ x: 720, y: 1240 }, { x: 970, y: 1228 }, { x: 984, y: 1420 }, { x: 710, y: 1428 }] },
        { k: 'paved', pts: [{ x: 330, y: 460 }, { x: 610, y: 448 }, { x: 624, y: 650 }, { x: 320, y: 658 }] },
      ],
      crossings: [],
      props: [
        { k: 'cone', x: 385, y: 735, r: 22, a: 12 },
        { k: 'wreck', x: 1890, y: 480, r: 105, a: 30 },
        { k: 'pod', x: 2210, y: 1290, r: 24, a: 10 },
        { k: 'pod', x: 2300, y: 1000, r: 24, a: -30 },
        { k: 'pod', x: 2080, y: 1330, r: 20, a: 40 },
        { k: 'dish', x: 430, y: 480, r: 30, a: 30 },
        { k: 'dish', x: 800, y: 1430, r: 24, a: -20 },
        { k: 'dish', x: 1520, y: 400, r: 24, a: 60 },
        { k: 'spire', x: 1650, y: 1390, r: 60, a: 0 },
        { k: 'spire', x: 700, y: 240, r: 54, a: 0 },
        { k: 'spire', x: 240, y: 1010, r: 56, a: 0 },
        { k: 'spire', x: 2140, y: 250, r: 48, a: 0 },
      ],
      obstacles: [
        { k: 'rock', x: 1960, y: 980, r: 26 },
        { k: 'rock', x: 1860, y: 1180, r: 24 },
        { k: 'bags', x: 1760, y: 900, w: 10, h: 60 },
        { k: 'scrub', x: 1980, y: 760, r: 26 },
        { k: 'rock', x: 1700, y: 1130, r: 24 },
        { k: 'bags', x: 1540, y: 480, w: 60, h: 10 },
        { k: 'bld', x: 1290, y: 240, w: 56, h: 46 },
        { k: 'rock', x: 1660, y: 520, r: 26 },
        { k: 'scrub', x: 1180, y: 330, r: 24 },
        { k: 'rock', x: 1480, y: 700, r: 24 },
        { k: 'bags', x: 1340, y: 980, w: 10, h: 70 },
        { k: 'rock', x: 1420, y: 860, r: 24 },
        { k: 'rock', x: 1230, y: 760, r: 26 },
        { k: 'bags', x: 1000, y: 900, w: 10, h: 60 },
        { k: 'rock', x: 1060, y: 1100, r: 24 },
        { k: 'bld', x: 980, y: 1250, w: 50, h: 44 },
        { k: 'bags', x: 930, y: 1180, w: 60, h: 10 },
        { k: 'rock', x: 620, y: 1180, r: 26 },
        { k: 'scrub', x: 680, y: 1000, r: 26 },
        { k: 'rock', x: 560, y: 1420, r: 26 },
        { k: 'bags', x: 660, y: 600, w: 10, h: 60 },
        { k: 'bags', x: 560, y: 720, w: 60, h: 10 },
        { k: 'bld', x: 320, y: 420, w: 56, h: 46 },
        { k: 'rock', x: 740, y: 700, r: 24 },
        { k: 'scrub', x: 600, y: 330, r: 24 },
        { k: 'rock', x: 960, y: 320, r: 26 },
        { k: 'scrub', x: 1040, y: 180, r: 24 },
        { k: 'rock', x: 1740, y: 250, r: 26 },
        { k: 'scrub', x: 2200, y: 620, r: 26 },
        { k: 'rock', x: 2280, y: 820, r: 24 },
        { k: 'scrub', x: 1500, y: 1220, r: 26 },
        { k: 'rock', x: 1960, y: 1470, r: 26 },
        { k: 'rock', x: 360, y: 1330, r: 24 },
        { k: 'scrub', x: 150, y: 740, r: 24 },
        { k: 'rock', x: 1130, y: 1430, r: 24 },
      ],
      points: [
        { id: 'start', name: 'Landing Zone', x: 2190, y: 1150, r: 60, owner: 'khaki', base: true },
      ],
      garrisons: [
        { name: 'Pickets', key: 'P', men: [{ k: 'regular', x: 1758, y: 996 }, { k: 'regular', x: 1786, y: 996 }, { k: 'regular', x: 1814, y: 996 }, { k: 'regular', x: 1842, y: 996 }, { k: 'regular', x: 1758, y: 1024 }] },
        { name: 'North guard', key: 'N', men: [{ k: 'suppressor', x: 1398, y: 406 }, { k: 'regular', x: 1426, y: 406 }, { k: 'regular', x: 1454, y: 406 }, { k: 'regular', x: 1482, y: 406 }, { k: 'regular', x: 1398, y: 434 }, { k: 'regular', x: 1426, y: 434 }, { k: 'regular', x: 1454, y: 434 }] },
        { name: 'North armor', key: 'A', men: [{ k: 'jugg', x: 1458, y: 546 }] },
        { name: 'South guard', key: 'S', men: [{ k: 'suppressor', x: 818, y: 1226 }, { k: 'regular', x: 846, y: 1226 }, { k: 'regular', x: 874, y: 1226 }, { k: 'regular', x: 902, y: 1226 }, { k: 'regular', x: 818, y: 1254 }, { k: 'regular', x: 846, y: 1254 }, { k: 'regular', x: 874, y: 1254 }, { k: 'lancer', x: 902, y: 1254 }] },
        { name: 'South armor', key: 'B', men: [{ k: 'jugg', x: 938, y: 1116 }] },
        { name: 'Main guard', key: 'M', men: [{ k: 'suppressor', x: 458, y: 606 }, { k: 'suppressor', x: 486, y: 606 }, { k: 'regular', x: 514, y: 606 }, { k: 'regular', x: 542, y: 606 }, { k: 'regular', x: 458, y: 634 }, { k: 'regular', x: 486, y: 634 }, { k: 'regular', x: 514, y: 634 }, { k: 'regular', x: 542, y: 634 }, { k: 'regular', x: 458, y: 662 }, { k: 'regular', x: 486, y: 662 }, { k: 'regular', x: 514, y: 662 }, { k: 'scorcher', x: 542, y: 662 }, { k: 'scorcher', x: 458, y: 690 }] },
        { name: 'Main armor', key: 'C', men: [{ k: 'jugg', x: 578, y: 646 }, { k: 'jugg', x: 606, y: 646 }] },
        { name: 'Road patrol', key: 'R', men: [{ k: 'regular', x: 1258, y: 846 }, { k: 'regular', x: 1286, y: 846 }, { k: 'regular', x: 1314, y: 846 }, { k: 'regular', x: 1342, y: 846 }, { k: 'regular', x: 1258, y: 874 }], route: [{ x: 1300, y: 860 }, { x: 1000, y: 830 }, { x: 1400, y: 960 }] },
      ],
      olive: [
        { when: { k: 'time', t: 70 }, who: { k: 'new', from: 0, men: [{ k: 'regular', n: 10 }] }, do: { k: 'attack', i: 4, j: 2 } },
        { when: { k: 'time', t: 140 }, who: { k: 'new', from: 1, men: [{ k: 'regular', n: 8 }, { k: 'jugg', n: 1 }] }, do: { k: 'attack', i: 4, j: 2 }, banner: ['Juggernaut', 'Heavy armor from the north'] },
        { when: { k: 'targets', n: 1 }, who: { k: 'new', from: 2, men: [{ k: 'regular', n: 12 }, { k: 'lancer', n: 1 }] }, do: { k: 'goal' }, banner: ['Foundry guard', 'They are pulling back to the foundries'] },
        { when: { k: 'after', step: 2, wait: 60 }, who: { k: 'new', from: 0, men: [{ k: 'regular', n: 12 }, { k: 'suppressor', n: 1 }, { k: 'jugg', n: 1 }] }, do: { k: 'goal' } },
        { when: { k: 'targets', n: 2 }, who: { k: 'new', from: 0, men: [{ k: 'regular', n: 16 }, { k: 'suppressor', n: 2 }, { k: 'jugg', n: 1 }] }, do: { k: 'goal' }, banner: ['Last ranks', 'Everything they have left'] },
      ],
      anchors: { rally: { x: 2190, y: 1170 }, rifles1: { x: 2070, y: 1090 }, rifles2: { x: 2080, y: 1210 } },
      tape: { x: 2030, y: 1040, w: 330, h: 240 },
      entries: [{ x: 20, y: 480 }, { x: 1390, y: 20 }, { x: 830, y: 1580 }],
      goal: { type: 'destroy', survive: 600, road: 0, trucks: 3, need: 2, targets: [{ name: 'North foundry', x: 1420, y: 330 }, { name: 'South foundry', x: 850, y: 1340 }, { name: 'Main foundry', x: 460, y: 540 }] },
      briefing: {
        intro: 'These foundries build the Juggernauts, lieutenant. Shut them down.\n- Destroy the North foundry (C1), the South foundry (B3) and the Main foundry (A2).\n- Keep the landing zone in sector E3.',
        tip: 'Freeze a Juggernaut with the EMP and it cannot shoot back. Then send Launchers.',
      },
      medals: { speed: [420, 510], carnage: [100, 80, 55], thrift: [75, 60, 40] },
      powers: ['napalm', 'air', 'supply'],
      standardPowers: ['napalm', 'air', 'supply'],
      tier: 'medium',
      roster: [
        { id: 'rifles', start: true },
        { id: 'rifles', start: true },
        { id: 'bazooka', start: true },
        { id: 'mg' },
        { id: 'tank' },
        { id: 'flame' },
      ],
      seeds: { map: 5300, ground: 5300 },
    },
    {
      id: 'c-nightwatch',
      name: 'Operation Nightwatch',
      sub: 'Last beacon',
      biome: 'desert',
      time: 'night',
      music: 'spanishLadies',
      intel: 'gnome',
      size: { w: 2400, h: 1600 },
      sectors: { xs: [480, 960, 1440, 1920], ys: [530, 1090] },
      lines: [
        { k: 'road', w: 18, pts: [{ x: -10, y: 860 }, { x: 420, y: 840 }, { x: 800, y: 800 }, { x: 1200, y: 810 }, { x: 1640, y: 780 }, { x: 2020, y: 860 }, { x: 2410, y: 820 }] },
        { k: 'road', w: 14, pts: [{ x: 1200, y: 810 }, { x: 1240, y: 480 }, { x: 1180, y: 200 }, { x: 1210, y: -10 }] },
        { k: 'road', w: 14, pts: [{ x: 1200, y: 810 }, { x: 1130, y: 1140 }, { x: 1220, y: 1400 }, { x: 1200, y: 1610 }] },
        { k: 'cliff', w: 26, pts: [{ x: 640, y: 420 }, { x: 820, y: 470 }, { x: 900, y: 360 }] },
        { k: 'cliff', w: 26, pts: [{ x: 1520, y: 1130 }, { x: 1660, y: 1200 }, { x: 1840, y: 1150 }] },
        { k: 'wadi', w: 60, pts: [{ x: 1700, y: -10 }, { x: 1760, y: 300 }, { x: 1980, y: 460 }, { x: 2410, y: 500 }] },
      ],
      areas: [
        { k: 'paved', pts: [{ x: 1060, y: 700 }, { x: 1350, y: 688 }, { x: 1364, y: 910 }, { x: 1050, y: 918 }] },
      ],
      crossings: [],
      props: [
        { k: 'gnome', x: 1108, y: 982, r: 22, a: -8 },
        { k: 'dish', x: 1200, y: 730, r: 36, a: 20 },
        { k: 'pod', x: 1040, y: 960, r: 22, a: 10 },
        { k: 'pod', x: 1360, y: 960, r: 22, a: -30 },
        { k: 'wreck', x: 520, y: 1170, r: 105, a: 18 },
        { k: 'wreck', x: 1960, y: 330, r: 85, a: -30 },
        { k: 'spire', x: 340, y: 430, r: 56, a: 0 },
        { k: 'spire', x: 2100, y: 1230, r: 60, a: 0 },
        { k: 'spire', x: 860, y: 1390, r: 52, a: 0 },
        { k: 'spire', x: 1520, y: 300, r: 48, a: 0 },
      ],
      obstacles: [
        { k: 'bags', x: 1095, y: 750, w: 10, h: 56 },
        { k: 'bags', x: 1095, y: 845, w: 10, h: 56 },
        { k: 'bags', x: 1300, y: 750, w: 10, h: 56 },
        { k: 'bags', x: 1300, y: 845, w: 10, h: 56 },
        { k: 'bags', x: 1130, y: 728, w: 56, h: 10 },
        { k: 'bags', x: 1222, y: 728, w: 56, h: 10 },
        { k: 'bags', x: 1130, y: 912, w: 56, h: 10 },
        { k: 'bags', x: 1222, y: 912, w: 56, h: 10 },
        { k: 'rock', x: 1010, y: 640, r: 24 },
        { k: 'rock', x: 1400, y: 620, r: 24 },
        { k: 'rock', x: 1000, y: 990, r: 24 },
        { k: 'rock', x: 1390, y: 1000, r: 26 },
        { k: 'bld', x: 1400, y: 730, w: 50, h: 44 },
        { k: 'rock', x: 760, y: 700, r: 26 },
        { k: 'scrub', x: 690, y: 930, r: 26 },
        { k: 'rock', x: 540, y: 760, r: 24 },
        { k: 'rock', x: 1660, y: 680, r: 26 },
        { k: 'scrub', x: 1720, y: 930, r: 26 },
        { k: 'rock', x: 1880, y: 740, r: 24 },
        { k: 'rock', x: 1100, y: 380, r: 26 },
        { k: 'scrub', x: 1340, y: 350, r: 26 },
        { k: 'rock', x: 1340, y: 190, r: 24 },
        { k: 'rock', x: 1050, y: 1270, r: 26 },
        { k: 'scrub', x: 1340, y: 1260, r: 26 },
        { k: 'rock', x: 1340, y: 1450, r: 24 },
        { k: 'rock', x: 400, y: 1000, r: 26 },
        { k: 'scrub', x: 240, y: 680, r: 24 },
        { k: 'rock', x: 2160, y: 940, r: 26 },
        { k: 'scrub', x: 2220, y: 700, r: 24 },
        { k: 'scrub', x: 820, y: 180, r: 26 },
        { k: 'rock', x: 560, y: 250, r: 24 },
        { k: 'rock', x: 1700, y: 1420, r: 26 },
        { k: 'scrub', x: 600, y: 1440, r: 24 },
        { k: 'rock', x: 2240, y: 220, r: 26 },
      ],
      points: [
        { id: 'start', name: 'Beacon', x: 1200, y: 820, r: 115, owner: 'khaki', base: true },
      ],
      garrisons: [
        { name: 'West scouts', key: 'W', men: [{ k: 'regular', x: 518, y: 846 }, { k: 'regular', x: 546, y: 846 }, { k: 'regular', x: 574, y: 846 }, { k: 'regular', x: 602, y: 846 }] },
        { name: 'East scouts', key: 'E', men: [{ k: 'regular', x: 1818, y: 846 }, { k: 'regular', x: 1846, y: 846 }, { k: 'regular', x: 1874, y: 846 }, { k: 'regular', x: 1902, y: 846 }] },
      ],
      olive: [
        { when: { k: 'time', t: 12 }, who: { k: 'new', from: 0, men: [{ k: 'regular', n: 12 }] }, do: { k: 'goal' }, banner: ['First ranks', 'Machines on the west road'] },
        { when: { k: 'time', t: 55 }, who: { k: 'new', from: 1, men: [{ k: 'regular', n: 14 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 100 }, who: { k: 'new', from: 2, men: [{ k: 'regular', n: 14 }, { k: 'suppressor', n: 1 }] }, do: { k: 'goal' }, banner: ['North road', 'They are coming down from the north'] },
        { when: { k: 'time', t: 140 }, who: { k: 'new', from: 3, men: [{ k: 'regular', n: 12 }, { k: 'lancer', n: 1 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 180 }, who: { k: 'new', from: 0, men: [{ k: 'regular', n: 12 }, { k: 'jugg', n: 1 }] }, do: { k: 'goal' }, banner: ['Juggernaut', 'Heavy armor on the west road'] },
        { when: { k: 'time', t: 180 }, who: { k: 'garrisons' }, do: { k: 'goal' } },
        { when: { k: 'time', t: 225 }, who: { k: 'new', from: 1, men: [{ k: 'regular', n: 14 }, { k: 'suppressor', n: 1 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 270 }, who: { k: 'new', from: 2, men: [{ k: 'regular', n: 10 }, { k: 'jugg', n: 1 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 300 }, who: { k: 'new', from: 3, men: [{ k: 'regular', n: 10 }, { k: 'scorcher', n: 1 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 335 }, who: { k: 'new', from: 0, men: [{ k: 'regular', n: 12 }, { k: 'lancer', n: 1 }] }, do: { k: 'goal' }, banner: ['Both sides', 'West and east together'] },
        { when: { k: 'time', t: 335 }, who: { k: 'new', from: 1, men: [{ k: 'regular', n: 10 }] }, do: { k: 'goal' } },
        { when: { k: 'time', t: 375 }, who: { k: 'new', from: 3, men: [{ k: 'regular', n: 10 }, { k: 'jugg', n: 1 }] }, do: { k: 'goal' }, banner: ['Last ranks', 'Hold until dawn'] },
      ],
      anchors: { rally: { x: 1200, y: 840 }, rifles1: { x: 1120, y: 800 }, rifles2: { x: 1280, y: 830 } },
      tape: { x: 1040, y: 720, w: 320, h: 200 },
      entries: [{ x: 20, y: 860 }, { x: 2380, y: 820 }, { x: 1210, y: 20 }, { x: 1200, y: 1580 }],
      goal: { type: 'survive', survive: 420, road: 0, trucks: 3, need: 2, targets: [] },
      briefing: {
        intro: 'The beacon guides our ships in, and tonight every machine on the plain wants it.\n- Hold the Beacon (C2) for seven minutes.\n- They come from all four roads.',
        tip: 'A sentry turret can watch one road while you fight on another.',
      },
      medals: { speed: [425, 450], carnage: [140, 125, 100], thrift: [60, 45, 25] },
      powers: ['heli', 'smoke', 'napalm'],
      standardPowers: ['heli', 'smoke', 'napalm'],
      tier: 'medium',
      roster: [
        { id: 'rifles', start: true },
        { id: 'rifles', start: true },
        { id: 'mg', start: true },
        { id: 'bazooka' },
        { id: 'tank' },
        { id: 'flame' },
      ],
      seeds: { map: 5400, ground: 5400 },
    },
  ],
}
