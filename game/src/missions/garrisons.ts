// Olive squads that are on the map from the start, placed from a mission's data in src/data/maps.ts.
import type { GarrisonSpec } from '../data/maps'
import type { Sim } from '../sim/sim'

/** Each garrison digs in where it stands; every man goes on the nearest open ground to his spot. */
export function garrisons(sim: Sim, list: GarrisonSpec[]) {
  return list.map(g => sim.makeSquad('olive', 'olive', g.name, g.key, g.men.map(m => sim.world.openPoint(m.x, m.y)), g.men.map(m => m.k), { ai: 'garrison' }))
}
