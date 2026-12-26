// SAFFRON & VIOLET's soldiers: swords, pikes, bows and riders, the supply wagon and the straw that smokes (drawn in render/knights.ts).
import { greatBall, greatEngine, greatMark } from '../../render/great'
import { beacon, KNIGHTS, straw, wagon, workshop } from '../../render/knights'
import type { Sculpt } from '../../data/sculpts'

export const SCULPTS: Record<string, Sculpt | undefined> = KNIGHTS
export const WAGON = wagon
export const STRAW = straw
export const DEPOT = (g: CanvasRenderingContext2D, gone: boolean, look?: 'beacon', t = 0) => (look === 'beacon' ? beacon(g, gone, t) : workshop(g, gone))
export const ARC: Record<'khaki' | 'olive', string> | null = null
export const GREAT = { engine: greatEngine, mark: greatMark, ball: greatBall }
