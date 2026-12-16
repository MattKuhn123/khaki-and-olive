// The Medal room: every medal and commendation across the operations, read from what this device has saved.
// A pure function of the saved bests (kao2-best-<id>), so it is easy to test.
import { ut } from '../data/ui-text'

/** What a mission's saved best looks like: medal ranks 0-3 by id, the ribbons earned, and whether it was won. */
export interface Best { speed?: number; carnage?: number; thrift?: number; ribbons?: string[]; won?: boolean }
export const MEDAL_IDS = ['speed', 'carnage', 'thrift'] as const
/** Names for the commendations that every mission can offer; mission-only ones (convoy, bridge) are named here too. */
export const ribbonName = (id: string): string => ({
  buster: ut('report.busterName'), bombs: ut('report.bombsName'), rain: ut('report.rainName'), biggun: ut('report.bigGunName'),
  road: ut('report.roadName'), rescue: ut('report.rescueName'), grunt: ut('report.gruntName'), convoy: ut('report.convoyName'), bridge: ut('report.bridgeName'),
} as Record<string, string>)[id] ?? id

export interface MedalRow { id: string; name: string; sub: string; medals: number[]; ribbons: { id: string; name: string; on: boolean }[] }
export interface MedalRoom { rows: MedalRow[]; medalsOn: number; medalsAll: number; ribbonsOn: number; ribbonsAll: number }

/** Count what is earned (any rank counts as one medal; a gold, silver or bronze disc shows which). */
export function medalRoom(missions: { id: string; name: string; sub: string; ribbons: string[] }[], bestOf: (id: string) => Best): MedalRoom {
  const rows = missions.map(m => {
    const b = bestOf(m.id), got = new Set(b.ribbons ?? [])
    return { id: m.id, name: m.name, sub: m.sub, medals: MEDAL_IDS.map(k => Math.max(0, Math.min(3, b[k] || 0))), ribbons: m.ribbons.map(id => ({ id, name: ribbonName(id), on: got.has(id) })) }
  })
  return {
    rows, medalsAll: rows.length * MEDAL_IDS.length, medalsOn: rows.reduce((n, r) => n + r.medals.filter(x => x > 0).length, 0),
    ribbonsAll: rows.reduce((n, r) => n + r.ribbons.length, 0), ribbonsOn: rows.reduce((n, r) => n + r.ribbons.filter(x => x.on).length, 0),
  }
}
