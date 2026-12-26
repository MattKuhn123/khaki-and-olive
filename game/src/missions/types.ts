// A mission is data plus a few hooks. The simulation only ever calls into
// this interface, so new missions never need edits inside the sim.
import type { GreatView } from './great'
import type { Tier } from '../sim/difficulty'
import type { TimeOfDay } from '../data/biomes'
import type { PowerId, UnitKind } from '../data/stats'
import type { Pt } from '../sim/geom'
import type { Sim } from '../sim/sim'
import type { Cut } from '../sim/world'
import type { Side, Squad, Unit } from '../sim/types'
import type { GridSpec } from '../sim/sectors'

export type ObstacleSpec =
  | { k: 'rock'; x: number; y: number; r: number }
  | { k: 'scrub'; x: number; y: number; r: number }
  | { k: 'bld'; x: number; y: number; w: number; h: number; enter?: boolean; blow?: boolean }
  // a pillbox: a concrete bunker, its olive crew (`crew`: what they carry) never leaves; engineers can blow it when `blow`.
  // slit: the crew only fire out of the gun slit in its front (south) wall, so men coming from behind or the side are safe from it
  | { k: 'pill'; x: number; y: number; w: number; h: number; crew: UnitKind; blow?: boolean; slit?: boolean; own?: boolean }
  // a flak gun: shoots down planes and drops within `r` px (its reach) while its crew lives
  | { k: 'flak'; x: number; y: number; r: number }
  | { k: 'bags'; x: number; y: number; w: number; h: number }
  | { k: 'post'; post: string; x: number; y: number; r: number }
  | { k: 'gorge'; x: number; y: number; r: number }
  | { k: 'water'; x: number; y: number; r: number }
  // a piece of a wood: nobody gets in. What it hides goes by the wood's outline (World.woods)
  | { k: 'wood'; x: number; y: number; r: number }
  // a piece of a cliff face: nobody climbs it, but men see and shoot across
  | { k: 'cliff'; x: number; y: number; r: number }
  // a piece of barbed wire: men can't get through, tanks and trucks flatten it. ch: which stretch of wire (src/sim/wire.ts)
  | { k: 'wire'; x: number; y: number; r: number; ch: number }
  // a piece of a tank trap line: tanks and trucks can't get through, men walk through. ch: which stretch (src/sim/wire.ts)
  | { k: 'traps'; x: number; y: number; r: number; ch: number }
  // a gate or roadblock across a road: nobody gets past until engineers open it (low: see and shoot over it)
  // a fort's wall of logs (or its gate): nobody gets through until siege engines break it; men see and shoot over it
  | { k: 'palisade'; x: number; y: number; w: number; h: number; gate?: boolean; own?: boolean }
  | { k: 'gate'; x: number; y: number; w: number; h: number }
  // a minefield: hidden mines that blow up whoever walks in, until engineers clear it.
  // secret: khaki laid it and olive doesn't know: olive men walk straight in. n: how many mines (left out: from its size)
  | { k: 'mines'; x: number; y: number; r: number; secret?: boolean; n?: number }

/** An objective (or the khaki base). reveal: taking it reads the olive radio net, so every olive soldier
 *  shows for this many seconds. shelled: olive mortars come down on it just after khaki takes it.
 *  later: phase two. It isn't on the map at first: it shows up once every other objective has been khaki
 *  for this many seconds in a row, and then it must be taken too. */
export interface PointSpec { id: string; name: string; x: number; y: number; r: number; owner: 'khaki' | 'olive'; base?: boolean; reveal?: number; shelled?: boolean; later?: number }

/** Painted ground features, drawn once into the terrain layer. */
export interface TerrainSpec {
  biome: 'desert' | 'alpine' | 'swamp' | 'urban'
  /** when it's fought (looks only); left out: the usual time (data/biomes.ts) */
  time?: TimeOfDay
  seed: number
  /** Wide pale bands (dry river beds). Cubic bezier: start, c1, c2, end. */
  wadis: [Pt, Pt, Pt, Pt][]
  /** Dirt tracks. Width in px. */
  tracks: { pts: [Pt, Pt, Pt, Pt]; w: number; ruts?: boolean }[]
  /** Painted from the map lab: rivers, ravines, dry washes, streets, marsh, lakes, hills, town ground, fords and bridges.
   *  A crossing with `live` set is drawn by the renderer as it stands (a bridge sappers can blow). */
  paint?: {
    lines: { k: 'road' | 'river' | 'ravine' | 'wadi' | 'cliff' | 'wire' | 'traps'; w: number; pts: Pt[]; track?: boolean }[]
    areas: { k: 'marsh' | 'water' | 'hill' | 'paved' | 'wood'; pts: Pt[] }[]
    crossings: { k: 'ford' | 'bridge'; x: number; y: number; r: number; a: number; blow?: boolean; broken?: boolean; stone?: boolean; live?: boolean }[]
    /** everyday objects, scenery only (see Prop in data/maps.ts) */
    props?: { k: string; x: number; y: number; r: number; a: number }[]
  }
  /** Dashed tape around the khaki start area. */
  tape: { x: number; y: number; w: number; h: number; label: string }
}

/** A tutorial's pointer at the next thing to press: a line for the radio strip, the id of a
 *  button to light up, and a map spot to ring. {Tap} and {Hold} become the right words for the device. */

/** A chip along the top of the battle. point: set when it is about an objective, for the pause folder's checklist. */
export interface Chip { text: string; own: '' | 'khaki' | 'olive' | 'alert'; point?: { name: string; ours: boolean } }

/** The beam as the renderer sees it: where the rig is, which way it points (radians), what it's doing.
 *  idle: waiting; wind: charging, the wedge from a0 to a1 shows (k 0..1 is how charged); fire: burning, a is where the line is now. */
export interface BeamView { x: number; y: number; phase: 'idle' | 'wind' | 'fire' | 'dead'; a: number; a0: number; a1: number; k: number; len: number; width: number
  /** how far the light reaches right now (a cliff stops it short of len) */
  reach: number
  /** how far it reaches along the wedge, from a0 to a1 in even steps (cliffs cast a safe shadow) */
  prof: number[] }
export type { GreatView } from './great'
export interface MissionDef {
  id: string
  number: number
  name: string
  sub: string
  biome: string
  size: { w: number; h: number }
  /** The sector grid (A1 top-left): even columns and rows, or the x and y of each line between
   *  sectors so they follow the ground. Leave out for about 250 px squares. */
  sectors?: GridSpec
  mapSeed: number
  obstacles: ObstacleSpec[]
  points: PointSpec[]
  /** which specials can be called in; leave out for all of them */
  specials?: string[]
  /** the roster: up to 6 squads (rifles or a special), each on the field at the start or arriving later. Leave out for two rifle squads that start and every special in `specials` arriving later. */
  roster?: { id: string; start?: boolean }[]
  /** the reserves: what arrivals are paid from. Leave out for STATS.reserves.start. */
  reserves?: number
  /** reinforcements do not arrive on their own */
  noAuto?: boolean
  /** Named spawn anchors, so nothing hard-codes coordinates. */
  anchors: Record<string, Pt>
  terrain: TerrainSpec
  music: string // the id of a song in data/songs.ts
  /** the piece of intel (data/intel.ts) this operation can unlock; left out: none */
  intel?: string
  /** Marsh areas and fords (STATS.marsh). */
  marsh?: { areas: Pt[][]; fords: { x: number; y: number; r: number }[] }
  /** The outlines of thick woods: nobody sees or shoots through them. */
  woods?: Pt[][]
  /** Hill outlines and cliff lines: the high ground (STATS.highGround). cuts: the water and ravines that carve valleys through the hills. */
  highGround?: { hills: Pt[][]; cliffs: Pt[][]; cuts: Cut[] }
  /** Spots a khaki squad ordered into their sector goes to (targets to blow up), like an objective. */
  sectorSpots?(sim: Sim): Pt[]
  /** Targets to blow up, drawn on the map. */
  targets?(sim: Sim): { name: string; x: number; y: number; hp: number; maxHp: number; charge: number; dead: boolean; /** charging: khaki men set it, ticking; blocked: khaki men there but olive within guard; idle: nobody */ state: 'idle' | 'charging' | 'blocked'; rig?: boolean; /** how it is drawn, if not as usual (Goal.look) */ look?: 'beacon' }[]
  /** The light rig's beam, drawn on the map (maps with a beam only). */
  beam?(sim: Sim): BeamView | null
  /** The great engine and what it throws (maps with one only). */
  great?(sim: Sim): GreatView | null
  /** Where the phone camera starts. */
  phoneCamera: Pt
  powers: PowerId[]
  standardPowers: PowerId[]
  /** how hard it's meant to be (from its map data) */
  tier?: Tier
  medals: { speed: [number, number]; carnage: [number, number, number]; thrift: [number, number, number] }
  ribbons: string[]
  briefing: { short: string; tip: string; intro: string; rules: string[] }
  /** Places the olive garrisons and starts the mission script. */
  setup(sim: Sim): void
  tick(sim: Sim, dt: number): void
  checkEnd(sim: Sim): 'win' | 'lose' | null
  /** Where waves aim. */
  hud(sim: Sim): Chip[]
  endText(sim: Sim, result: 'win' | 'lose'): { title: string; text: string }
  /** Extra command posts the mission adds (a convoy's lead truck). */
  extraPosts?(sim: Sim): { id: string; name: string; x: number; y: number }[]
  /** Every explosion, after it hurt whoever was in it (a bridge can take damage). */
  onBlast?(sim: Sim, x: number, y: number, r: number, dmg: number, side?: Side): void
  /** A convoy truck was destroyed. */
  onCargoLost?(sim: Sim, truck: Unit): void
  /** Bridges olive sappers come for, drawn live: their two ends, damage, the sappers' fuse, blown or not. */
  bridges?(sim: Sim): { x1: number; y1: number; x2: number; y2: number; hp: number; maxHp: number; blown: boolean; charge: number }[]
  /** Deep water (or the ravine) that fills crossing number i (of terrain.paint.crossings) once it's gone: a blown bridge. */
  crossingWater?(i: number): ObstacleSpec[]
  /** Crossing number i just went down (engineers blew the bridge): a convoy may need another road. */
  onCrossingDown?(sim: Sim, i: number): void
  /** Commendations only this mission has. */
  missionRibbons?(sim: Sim, win: boolean): { id: string; name: string; on: boolean; how: string }[]
}

export interface WaveGroup { men: UnitKind[] }
export interface WaveSpec { rifles: number; mg?: number; bazooka?: number; tanks?: number; mortars?: boolean; banner?: [string, string] }
