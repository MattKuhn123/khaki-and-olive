// SAFFRON & VIOLET has no finale yet; the ending only needs to name a song this game has.
import { ENDING as ARMY } from '../../data/ending'

export const ENDING = { ...ARMY, music: { ...ARMY.music, theme: 'emmanuel' as string } }
