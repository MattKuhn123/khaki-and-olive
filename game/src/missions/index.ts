import { MAPS } from '../data/maps'
import { customMission } from './custom'
import { frostbite } from './frostbite'
import { sandbox } from './sandbox'
import type { MissionDef } from './types'

/** The missions written in code (their own files). */
export const MISSIONS: MissionDef[] = [sandbox, frostbite]

const made = new Map<string, MissionDef>()
/** Every mission: the ones in code, then the maps made in the map lab (MAPS.custom), in list order. */
export function allMissions(): MissionDef[] {
  const custom = MAPS.custom.map(c => { let m = made.get(c.id); if (!m) { m = customMission(c.id); made.set(c.id, m) } return m })
  return [...MISSIONS, ...custom]
}
