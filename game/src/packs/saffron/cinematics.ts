// SAFFRON & VIOLET has no chapter films yet (what one is made of: src/data/cinematics.ts).
import type { Cinematic } from '../../data/cinematics'
export type { CineLine, Cinematic } from '../../data/cinematics'

export const CINEMATICS: Record<string, Cinematic> = {}

export const cineIds = () => Object.keys(CINEMATICS)
