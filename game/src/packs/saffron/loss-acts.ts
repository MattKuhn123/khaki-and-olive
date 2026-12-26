// What happens in the film after each ground's lost battle (words and length: loss.ts; how they are played: ui/loss-film.ts).
import type { Act } from '../../ui/loss-stage'
import { HAYCART } from './loss-haycart'
import { BRIDGE } from './loss-bridge'
import { GATE } from './loss-gate'
import { TREES } from './loss-trees'

export const LOSS_ACTS: Record<string, Act> = { desert: HAYCART, swamp: TREES, alpine: BRIDGE, urban: GATE }
