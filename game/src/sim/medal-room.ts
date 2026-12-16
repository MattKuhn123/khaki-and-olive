// The Medal room: every medal and commendation across the operations, read from what this device has saved.
// A pure function of the saved bests (kao2-best-<id>), so it is easy to test.
import { ut } from '../data/ui-text'
import { fmtT } from './report'

/** What a mission's saved best looks like: medal ranks 0-3 by id, the ribbons earned, and whether it was won. */
export interface Best { speed?: number; carnage?: number; thrift?: number; ribbons?: string[]; won?: boolean }
export const MEDAL_IDS = ['speed', 'carnage', 'thrift'] as const
/** Names for the commendations that every mission can offer; mission-only ones (convoy, bridge) are named here too. */
export const ribbonName = (id: string): string => ({
  buster: ut('report.busterName'), bombs: ut('report.bombsName'), rain: ut('report.rainName'), biggun: ut('report.bigGunName'),
  road: ut('report.roadName'), rescue: ut('report.rescueName'), grunt: ut('report.gruntName'), convoy: ut('report.convoyName'), bridge: ut('report.bridgeName'),
} as Record<string, string>)[id] ?? id
/** How a commendation is earned, in a few words. */
export const ribbonHow = (id: string): string => ({
  buster: ut('report.busterHow'), bombs: ut('report.bombsHow'), rain: ut('report.rainHow'), biggun: ut('report.bigGunHow'),
  road: ut('report.roadHow'), rescue: ut('report.rescueHow'), grunt: ut('report.gruntHow'), convoy: ut('report.convoyHow'), bridge: ut('report.bridgeHow'),
} as Record<string, string>)[id] ?? ''

type Thresholds = { speed: number[]; carnage: number[]; thrift: number[] }
/** What the medal asks for: the goal for the next rank up from `rank` (0-3), or "Top marks" at gold. Mirrors the end-of-mission report card. */
export function medalGoal(id: 'speed' | 'carnage' | 'thrift', rank: number, t: Thresholds): string {
  if (rank >= 3) return ut('report.topMarks')
  if (id === 'speed') return [ut('report.winToEarn'), ut('report.speedSilver', { t: fmtT(t.speed[1]) }), ut('report.speedGold', { t: fmtT(t.speed[0]) })][rank]
  if (id === 'carnage') return [ut('report.carnageBronze', { n: t.carnage[2] }), ut('report.carnageSilver', { n: t.carnage[1] }), ut('report.carnageGold', { n: t.carnage[0] })][rank]
  return [ut('report.thriftBronze', { n: t.thrift[2] }), ut('report.thriftSilver', { n: t.thrift[1] }), ut('report.thriftGold', { n: t.thrift[0] })][rank]
}

export interface MedalRow { id: string; name: string; sub: string; medals: number[]; goals: string[]; ribbons: { id: string; name: string; on: boolean; how: string }[] }
export interface MedalRoom { rows: MedalRow[]; medalsOn: number; medalsAll: number; ribbonsOn: number; ribbonsAll: number }

/** Count what is earned (any rank counts as one medal; a gold, silver or bronze disc shows which). */
export function medalRoom(missions: { id: string; name: string; sub: string; ribbons: string[]; medals: Thresholds }[], bestOf: (id: string) => Best): MedalRoom {
  const rows = missions.map(m => {
    const b = bestOf(m.id), got = new Set(b.ribbons ?? [])
    const medals = MEDAL_IDS.map(k => Math.max(0, Math.min(3, b[k] || 0)))
    return { id: m.id, name: m.name, sub: m.sub, medals, goals: MEDAL_IDS.map((k, i) => medalGoal(k, medals[i], m.medals)), ribbons: m.ribbons.map(id => ({ id, name: ribbonName(id), on: got.has(id), how: ribbonHow(id) })) }
  })
  return {
    rows, medalsAll: rows.length * MEDAL_IDS.length, medalsOn: rows.reduce((n, r) => n + r.medals.filter(x => x > 0).length, 0),
    ribbonsAll: rows.reduce((n, r) => n + r.ribbons.length, 0), ribbonsOn: rows.reduce((n, r) => n + r.ribbons.filter(x => x.on).length, 0),
  }
}
