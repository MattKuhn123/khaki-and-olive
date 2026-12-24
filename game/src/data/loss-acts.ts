// What happens in the film after each ground's lost battle (words and length: loss.ts; how they are played:
// ui/loss-film.ts). A pack's copy brings its own.
import type { Act } from '../ui/loss-stage'
import { ALPINE } from '../ui/loss-alpine'
import { DESERT } from '../ui/loss-desert'
import { SWAMP } from '../ui/loss-swamp'
import { URBAN } from '../ui/loss-urban'

export const LOSS_ACTS: Record<string, Act> = { desert: DESERT, swamp: SWAMP, alpine: ALPINE, urban: URBAN }
