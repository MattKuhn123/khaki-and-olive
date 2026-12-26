// Soldier sculpts beyond the army men's own (src/render/figures.ts), by the weapon in his hands. The army men game has
// none. A pack with swords, pikes, bows or riders lists here how they are drawn (render/knights.ts has them ready).
import type { ChunkShape, Pal, View } from '../render/figures'
import type { Hand } from './stats'

/** rest: standing or walking. ready: about to fight (a rider: at the gallop). hit: the blow itself. */
export type Pose = 'rest' | 'ready' | 'hit'
export interface Sculpt {
  /** the whole man, feet at (0, 0), facing right side-on. stump: his head has come off. */
  body(P: Pal, view: View, pose: Pose, stump: boolean): void
  /** a piece of him flying off; false: draw the usual one */
  chunk(P: Pal, shape: ChunkShape | 'helmet'): boolean
  /** room he needs round his feet, in figure units: to each side, above, below */
  box: { side: number; up: number; down: number }
  /** how wide his shadow is against a man on foot */
  shadow: number
}
export const SCULPTS: Partial<Record<Hand, Sculpt>> = {}
/** What a pack's cone weapon throws, if not fire: electric arcs, in each side's colour. */
export const ARC: Record<'khaki' | 'olive', string> | null = null
/** What a pack's smoke comes from, if it shows (heaps of wet straw). burnt: how far gone it is, 0 to 1. */
export const STRAW: ((burnt: number, t: number) => void) | null = null
/** The supply wagon of a pack whose supplies come on one (power-styles.ts, supply: wagon): drawn facing right, its wheels turned by t. */
export const WAGON: ((P: Pal, t: number) => void) | null = null
/** How a pack draws the things you have to destroy (left out: a stack of fuel drums), about 80 px wide round (0, 0), and that its men burn them. gone: it has burnt down (a beacon: it is out). look: the map's own kind (Goal.look). t: seconds, for its flames. */
export const DEPOT: ((g: CanvasRenderingContext2D, gone: boolean, look?: 'beacon', t?: number) => void) | null = null
/** How a pack draws a map's great engine and what it throws (missions/great.ts): the engine, its mark on the ground, the ball. None: such a map has nothing to show. */
export const GREAT: null | {
  engine(g: CanvasRenderingContext2D, v: { arm: number; loaded: boolean; hue: number }, cloth: string, mark: string): void
  mark(g: CanvasRenderingContext2D, m: { x: number; y: number; r: number; k: number }, t: number, px: number): void
  ball(g: CanvasRenderingContext2D, b: { x: number; y: number; h: number; r: number; a: number; turn: number; hue: number }): void
} = null
