// A mission is data plus a few hooks. The simulation only ever calls into
// this interface, so new missions never need edits inside the sim.
import type { PowerId, UnitKind } from '../data/stats'
import type { Pt } from '../sim/geom'
import type { Sim } from '../sim/sim'

export type ObstacleSpec =
  | { k: 'rock'; x: number; y: number; r: number }
  | { k: 'scrub'; x: number; y: number; r: number }
  | { k: 'bld'; x: number; y: number; w: number; h: number }
  | { k: 'bags'; x: number; y: number; w: number; h: number }
  | { k: 'post'; post: string; x: number; y: number; r: number }

export interface PointSpec { id: string; name: string; x: number; y: number; r: number; owner: 'khaki' | 'olive'; base?: boolean }

/** Painted ground features, drawn once into the terrain layer. */
export interface TerrainSpec {
  biome: 'desert'
  seed: number
  /** Wide pale bands (dry river beds). Cubic bezier: start, c1, c2, end. */
  wadis: [Pt, Pt, Pt, Pt][]
  /** Dirt tracks. Width in px. */
  tracks: { pts: [Pt, Pt, Pt, Pt]; w: number; ruts?: boolean }[]
  /** Dashed tape around the khaki start area. */
  tape: { x: number; y: number; w: number; h: number; label: string }
}

export interface Chip { text: string; short: string; own: '' | 'khaki' | 'olive' | 'alert' }

export interface MissionDef {
  id: string
  number: number
  name: string
  sub: string
  biome: string
  pitch: string
  size: { w: number; h: number }
  mapSeed: number
  obstacles: ObstacleSpec[]
  points: PointSpec[]
  /** which specials can be called in; leave out for all of them */
  specials?: string[]
  /** Named spawn anchors, so nothing hard-codes coordinates. */
  anchors: Record<string, Pt>
  terrain: TerrainSpec
  music: 'theme1' | 'theme2'
  /** Where the phone camera starts. */
  phoneCamera: Pt
  powers: PowerId[]
  standardPowers: PowerId[]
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
}

export interface WaveGroup { men: UnitKind[] }
export interface WaveSpec { rifles: number; mg?: number; bazooka?: number; tanks?: number; mortars?: boolean; banner?: [string, string] }
