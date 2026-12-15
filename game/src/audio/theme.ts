// Which song a map or the title screen really plays. A song can be taken out of the soundtrack
// (music lab) while a map still names it, so a missing name never means silence or a crash:
// the map falls back to Theme 1, then to the first song there is. The song belongs to the map
// (map lab, Mission tab), never to its ground: the ground is looks only.
import { THEMES, type Theme } from '../data/songs'

/** The id of the song to play: the one asked for, else Theme 1, else the first. */
export function themeId(want: string | undefined, themes: Record<string, Theme> = THEMES): string {
  for (const id of [want, 'theme1']) if (id && themes[id]) return id
  return Object.keys(themes)[0]
}
export const themeOf = (want: string | undefined): Theme => THEMES[themeId(want)]
