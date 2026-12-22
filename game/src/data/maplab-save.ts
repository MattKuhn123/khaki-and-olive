// What the map lab keeps in this browser ('kao2-maplab' in localStorage), read the same way by the lab,
// its "Play this" and the campaign lab. Only the missions you touched are kept (`maps`, and `gone` for the
// ones you deleted); every other mission is always the game's own, so one added or changed in the game later
// is never taken out or put back by an old draft. `known` holds a fingerprint of each version of the game's
// mission a draft was made from or sent as: when the game has some other version now, the lab says so.
// Until 2026-12-22 the lab kept its whole list of missions (`custom`): of that, the ones that differ from the
// game are read as touched, and one missing from it is taken as added to the game since, not as deleted.
// Until 2026-12-08 Sandbox and Frostbite were missions in code with their own map formats, kept as
// `changes.sandbox` / `changes.frost`; the old edits that still fit are read too.
import { MAPS, type CustomMap } from './maps'

const clone = <T>(o: T): T => JSON.parse(JSON.stringify(o))
/** The map settings both the old and the new formats have, so an old edit still means the same. */
const SAME = ['sectors', 'obstacles', 'anchors', 'tape', 'medals', 'powers', 'standardPowers', 'specials', 'tier']

/** What the lab saves: touched missions, deleted ones, touched briefing folders, and the game versions they came from. */
export interface LabDraft { maps: Record<string, CustomMap>; gone: string[]; briefs: Record<string, any>; known: Record<string, string[]> }

/** JSON with every object's keys in order, so the same settings always read the same. */
const steady = (v: any): string => Array.isArray(v) ? '[' + v.map(x => steady(x ?? null)).join() + ']'
  : v && typeof v === 'object' ? '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + steady(v[k])).join() + '}'
  : JSON.stringify(v ?? null)
/** Do two missions (or folders) hold the same settings, whatever order they're written in? */
export const sameData = (a: unknown, b: unknown) => steady(a) === steady(b)
/** A short fingerprint of a mission or a folder. */
export function print(v: unknown): string {
  let a = 0x811c9dc5, b = 5381
  for (const ch of steady(v)) { const c = ch.codePointAt(0)!; a = Math.imul(a ^ c, 0x01000193); b = (Math.imul(b, 33) + c) | 0 }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36)
}

/** What the lab saved, in today's shape (`game`: the game's own missions). */
export function labDraft(saved: any, game: CustomMap[] = MAPS.custom): LabDraft {
  const obj = (v: any) => v && typeof v === 'object' && !Array.isArray(v) ? v : {}
  const d: LabDraft = { maps: { ...obj(saved?.maps) }, gone: Array.isArray(saved?.gone) ? saved.gone : [], briefs: { ...obj(saved?.briefs) }, known: { ...obj(saved?.known) } }
  const put = (m: CustomMap) => { const was = game.find(c => c.id === m.id); if (!was || !sameData(was, m)) d.maps[m.id] = m }
  if (!saved?.maps) {
    const list: CustomMap[] = Array.isArray(saved?.custom) ? saved.custom : []
    for (const c of list) if (c?.id) { dropPitch(c.briefing); put(c) }
    const old = saved?.changes ?? {}
    for (const c of game) if ((c.id === 'sandbox' || c.id === 'frost') && old[c.id] && !list.some(x => x.id === c.id)) {
      const m = clone(c), was = old[c.id]
      for (const k of SAME) if (k in was) (m as any)[k] = was[k]
      // objectives keep what they do now (the Mast's radio net, the Well's mortars), at their edited spots
      if (Array.isArray(was.points)) m.points = m.points.map(p => ({ ...p, ...(was.points.find((q: any) => q.id === p.id) ?? {}) }))
      // olive squads: the edited ones, then the patrol
      if (Array.isArray(was.garrisons)) m.garrisons = [...was.garrisons, ...m.garrisons.filter(g => g.route)]
      put(m)
    }
  }
  for (const m of Object.values(d.maps)) dropPitch(m.briefing)
  return d
}

/** The lab's list of missions from what it saved: the game's, with the touched ones swapped in, the deleted
 *  ones left out and new ones at the end (null: nothing touched, play the game's). */
export function labMaps(saved: any, game: CustomMap[] = MAPS.custom): CustomMap[] | null {
  const d = labDraft(saved, game)
  if (!Object.keys(d.maps).length && !d.gone.some(id => game.some(c => c.id === id))) return null
  return [...game.filter(c => !d.gone.includes(c.id)).map(c => d.maps[c.id] ?? c), ...Object.values(d.maps).filter(m => !game.some(c => c.id === m.id))]
}

/** Briefings saved before 2026-12-16 had a one-line pitch as well; it is gone (the full briefing stands
 *  in for it), so it is dropped here, and kept as the full briefing if that was left empty. */
export function dropPitch(b: any) {
  if (!b || !('pitch' in b)) return
  if (!b.intro) b.intro = b.pitch
  delete b.pitch
}
