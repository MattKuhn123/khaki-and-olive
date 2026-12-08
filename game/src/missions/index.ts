import { MAPS } from '../data/maps'
import { customMission } from './custom'
import type { MissionDef } from './types'

const made = new Map<string, MissionDef>()
/** Every mission, in the order of MAPS.custom (src/data/maps.ts): Sandbox and Frostbite first, then the
 *  maps made in the map lab. Boot camp is separate (src/missions/bootcamp.ts). */
export function allMissions(): MissionDef[] {
  return MAPS.custom.map(c => { let m = made.get(c.id); if (!m) { m = customMission(c.id); made.set(c.id, m) } return m })
}
