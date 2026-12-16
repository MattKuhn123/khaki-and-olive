// The Soundtrack: the songs of the operations, unlocked by beating the map each one is assigned to.
// A pure function of the missions and what was won, so it is easy to test. A song that no map uses is not listed;
// a song used by several maps unlocks when any one of them is beaten, and its first map names it while locked.
import { THEMES } from '../data/songs'

export interface Track { id: string; name: string; unlocked: boolean; /** the operation to beat (the first one that uses the song) */ from: string }

export function soundtrack(missions: { id: string; name: string; music: string }[], won: (id: string) => boolean): Track[] {
  const out = new Map<string, Track>()
  for (const m of missions) {
    const theme = THEMES[m.music]; if (!theme) continue
    const t = out.get(m.music) ?? { id: m.music, name: theme.name, unlocked: false, from: m.name }
    if (won(m.id)) t.unlocked = true
    out.set(m.music, t)
  }
  return [...out.values()]
}
