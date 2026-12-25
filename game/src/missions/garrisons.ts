// Olive squads that are on the map from the start, placed from a mission's data in src/data/maps.ts.
import type { GarrisonSpec } from '../data/maps'
import type { Sim } from '../sim/sim'

/** Olive only (allies: src/missions/allies.ts). Each garrison digs in where it stands; every man goes on the nearest open ground to his spot.
 *  A squad with a route is a patrol instead: it sets off for its second stop, then walks them in turn
 *  until it runs into khaki, and then fights where it is. */
export function garrisons(sim: Sim, list: GarrisonSpec[]) {
  return list.filter(g => !g.ally).map(g => {
    const patrol = (g.route?.length ?? 0) >= 2
    const full = sim.muster(g.men.map(m => sim.world.openPoint(m.x, m.y)), g.men.map(m => m.k))
    const sq = sim.makeSquad('olive', 'olive', g.name, g.key, full.spots, full.kinds, { ai: patrol ? 'patrol' : 'garrison' })
    if (patrol) { sq.route = g.route!.map(p => ({ x: p.x, y: p.y })); sq.wp = 1; sim.issue(sq, 'move', sq.route[1].x, sq.route[1].y, true) }
    return sq
  })
}
