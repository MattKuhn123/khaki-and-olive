// SAFFRON & VIOLET's soldiers: swords, pikes, bows and riders, the supply wagon and the straw that smokes (drawn in render/knights.ts).
import { KNIGHTS, straw, wagon, workshop } from '../../render/knights'
import type { Sculpt } from '../../data/sculpts'

export const SCULPTS: Record<string, Sculpt | undefined> = KNIGHTS
export const WAGON = wagon
export const STRAW = straw
export const DEPOT = workshop
export const ARC: Record<'khaki' | 'olive', string> | null = null
