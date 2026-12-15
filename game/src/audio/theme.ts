// Which song a map or the title screen really plays. A song can be taken out of the soundtrack
// (music lab) while a map still names it, so a missing name never means silence or a crash:
// the map falls back to its ground's usual song, then to the first song there is.
import { THEMES, type Theme } from '../data/songs'

/** The song a ground plays when its map does not pick one. */
export const GROUND_SONG: Record<string, string> = { alpine: 'theme2' }

/** The id of the song to play: the one asked for, else the ground's, else Theme 1, else the first. */
export function themeId(want: string | undefined, biome?: string, themes: Record<string, Theme> = THEMES): string {
  for (const id of [want, biome && GROUND_SONG[biome], 'theme1']) if (id && themes[id]) return id
  return Object.keys(themes)[0]
}
export const themeOf = (want: string | undefined, biome?: string): Theme => THEMES[themeId(want, biome)]
