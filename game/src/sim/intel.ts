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
