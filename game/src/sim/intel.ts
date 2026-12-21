// The Intel file: each piece of intel opens when the map it is assigned to is won with all three medals (any rank).
// A pure function of the missions and what is saved, so it is easy to test. Intel no map uses is not listed;
// intel used by several maps opens when any one of them qualifies, and its first map names it while locked.
import { INTELS, type Intel } from '../data/intel'
import { isWon } from './campaign'
import { MEDAL_IDS, type Best } from './medal-room'

export interface IntelRow { id: string; unlocked: boolean; intel: Intel; /** the operation to beat (the first one that uses it) */ from: string; /** medal ids still missing on that operation (empty when the map has not been won) */ missing: string[]; won: boolean }

export const medalsMissing = (b: Best): string[] => MEDAL_IDS.filter(k => !((b[k] ?? 0) > 0))

export function intelFile(missions: { id: string; name: string; intel?: string }[], bestOf: (id: string) => Best, file: Record<string, Intel> = INTELS): IntelRow[] {
  const out = new Map<string, IntelRow>()
  for (const m of missions) {
    const intel = m.intel ? file[m.intel] : undefined; if (!intel || !m.intel) continue
    const b = bestOf(m.id), won = isWon(b), missing = medalsMissing(b)
    const row = out.get(m.intel) ?? { id: m.intel, unlocked: false, intel, from: m.name, missing, won }
    if (won && missing.length === 0) row.unlocked = true
    out.set(m.intel, row)
  }
  return [...out.values()]
}

/** A map's props after its intel changes from `from` to `to`: the old file's object leaves the map and the new
 *  file's object is laid on it (a prop of the same key, where the pack has one), so the object a file is drawn
 *  from always lies on the map that opens it. An object already on the map stays where it is. `at` is where a
 *  new one goes (the map lab passes a quiet spot); its size is the prop's start size. */
export function propsForIntel<P extends { k: string; x: number; y: number; r: number; a: number }>(props: P[] | undefined, from: string | undefined, to: string | undefined, kinds: Record<string, { size: [number, number, number] }>, at: { x: number; y: number }): P[] {
  let out = (props ?? []).filter(q => q.k !== from || from === to || !kinds[q.k])
  if (to && kinds[to] && !out.some(q => q.k === to)) out = [...out, { k: to, x: Math.round(at.x), y: Math.round(at.y), r: kinds[to].size[2], a: 0 } as P]
  return out
}
