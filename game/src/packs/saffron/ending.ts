// SAFFRON & VIOLET's ending: winning Crown Keep plays the six shots below one after another, on one hymn, the first
// battle's own, in a major key at last (see src/data/ending.ts for how a reel works; the scenes are in film-town.ts).
import { ENDING as ARMY } from '../../data/ending'

export const ENDING = {
  ...ARMY,
  reel: ['gatefall', 'yield', 'raising', 'bells', 'homeward', 'harvest'] as string[],
  name: 'After Crown Keep',
  still: 'homeward' as string,
  /** never heard while the reel has its own song, but it must name a song this pack has */
  music: { ...ARMY.music, theme: 'emmanuel' as string },
}
