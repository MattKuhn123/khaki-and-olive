// COBALT & CRIMSON's films after a lost battle, one for each ground (words: loss.ts; how they are played: ui/loss-film.ts).
import type { Act } from '../../ui/loss-stage'
import { ICE } from './loss-ice'
import { JUNGLE } from './loss-jungle'
import { CITY } from './loss-city'
import { LANDING } from './loss-landing'

export const LOSS_ACTS: Record<string, Act> = { desert: LANDING, alpine: ICE, swamp: JUNGLE, urban: CITY }
