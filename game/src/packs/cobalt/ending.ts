// COBALT & CRIMSON's ending: winning the finale plays the films below one after another, on one song (see
// src/data/ending.ts for how a reel works). The rest is the army men game's pull-back, which a reel replaces.
import { ENDING as ARMY } from '../../data/ending'

export const ENDING = {
  ...ARMY,
  reel: ['finaleCore', 'finaleSilence', 'finaleDawn', 'finaleHall', 'finaleWait', 'finaleToast'] as string[],
  name: 'After Daybreak',
  still: 'finaleDawn' as string,
  /** never heard while the reel has its own song, but it must name a song this pack has */
  music: { ...ARMY.music, theme: 'haulAwayJoe' as string },
  /** seconds from the win before the ending starts (the victory sting plays first) */
  delay: 3.2,
}
