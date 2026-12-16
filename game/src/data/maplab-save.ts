// What the map lab keeps in this browser ('kao2-maplab' in localStorage), read the same way by the lab,
// its "Play this" and the campaign lab. Until 2026-12-08 Sandbox and Frostbite were missions in code
// with their own map formats, kept as `changes.sandbox` / `changes.frost`; now they are ordinary maps in
// the list. A list saved before that has no Sandbox or Frostbite: they go back in, in the game's
// places, with any of the old edits that still fit.
import { MAPS, type CustomMap } from './maps'

const clone = <T>(o: T): T => JSON.parse(JSON.stringify(o))
/** The map settings both the old and the new formats have, so an old edit still means the same. */
const SAME = ['sectors', 'obstacles', 'anchors', 'tape', 'medals', 'powers', 'standardPowers', 'specials', 'tier']

/** The lab's list of maps from what it saved (null: it saved none, play the game's). */
export function labMaps(saved: any): CustomMap[] | null {
  const list: CustomMap[] | null = Array.isArray(saved?.custom) ? saved.custom : null
  list?.forEach(c => dropPitch(c.briefing))
  const old = saved?.changes ?? {}
  const lost = MAPS.custom.filter(c => (c.id === 'sandbox' || c.id === 'frost') && (list ? !list.some(x => x.id === c.id) : old[c.id]))
  if (!lost.length) return list
  const out = list ? list.slice() : clone(MAPS.custom)
  for (const c of lost) {
    const m = clone(c), was = old[c.id] ?? {}
    for (const k of SAME) if (k in was) (m as any)[k] = was[k]
    // objectives keep what they do now (the Mast's radio net, the Well's mortars), at their edited spots
    if (Array.isArray(was.points)) m.points = m.points.map(p => ({ ...p, ...(was.points.find((q: any) => q.id === p.id) ?? {}) }))
    // olive squads: the edited ones, then the patrol
    if (Array.isArray(was.garrisons)) m.garrisons = [...was.garrisons, ...m.garrisons.filter(g => g.route)]
    if (list) out.splice(Math.min(MAPS.custom.indexOf(c), out.length), 0, m)
    else out[out.findIndex(x => x.id === c.id)] = m
  }
  return out
}

/** Briefings saved before 2026-12-16 had a one-line pitch as well; it is gone (the full briefing stands
 *  in for it), so it is dropped here, and kept as the full briefing if that was left empty. */
export function dropPitch(b: any) {
  if (!b || !('pitch' in b)) return
  if (!b.intro) b.intro = b.pitch
  delete b.pitch
}
