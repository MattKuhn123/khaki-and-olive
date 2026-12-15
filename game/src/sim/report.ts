// End-of-mission report card: Speed, Carnage and Thrift medals plus commendations.
// Pure functions of the finished sim, so they are easy to test.
import type { Sim } from './sim'
import { ut } from '../data/ui-text'

export const RANKS = ['none', 'bronze', 'silver', 'gold'] as const
export const fmtT = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`

export function carnageScore(sim: Sim) {
  const s = sim.stats
  return s.oLost * 10 + s.multiBonus + s.trucks * 25 + s.tanksKilled * 30
}

export interface Medal { id: 'speed' | 'carnage' | 'thrift'; name: string; rank: number; val: string; goal: string }
export interface Ribbon { id: string; name: string; on: boolean; how: string }

export function reportData(sim: Sim) {
  const win = sim.over?.result === 'win', st = sim.stats, t = sim.over ? sim.over.t : sim.t, sc = carnageScore(sim)
  const M = sim.mission.medals
  const low = (v: number, [g, s, b]: number[]) => (v <= g ? 3 : v <= s ? 2 : v <= b ? 1 : 0)
  const high = (v: number, [g, s, b]: number[]) => (v >= g ? 3 : v >= s ? 2 : v >= b ? 1 : 0)
  const sp = M.speed, ca = M.carnage, th = M.thrift
  const speedRank = win ? low(t, [sp[0], sp[1], 1e9]) : 0
  const carnRank = high(sc, ca)
  // Thrift counts only special units lost: riflemen are free.
  const thriftRank = win ? low(st.specialsLost, th) : 0
  const goals = (k: string, [g, sv, b]: number[], mode: 'under' | 'fewer') => mode === 'under'
    ? [ut('report.winToEarn'), ut('report.speedSilver', { t: fmtT(sv) }), ut('report.speedGold', { t: fmtT(g) }), ut('report.topMarks')]
    : [win ? ut(`report.${k}Bronze`, { n: b }) : ut('report.winToEarn'), ut(`report.${k}Silver`, { n: sv }), ut(`report.${k}Gold`, { n: g }), ut('report.topMarks')]
  const medals: Medal[] = [
    { id: 'speed', name: ut('report.medalSpeed'), rank: speedRank, val: win ? fmtT(t) : ut('report.noWin'), goal: goals('speed', [sp[0], sp[1], 0], 'under')[speedRank] },
    { id: 'carnage', name: ut('report.medalCarnage'), rank: carnRank, val: ut('report.carnagePts', { n: sc }), goal: [ut('report.carnageBronze', { n: ca[2] }), ut('report.carnageSilver', { n: ca[1] }), ut('report.carnageGold', { n: ca[0] }), ut('report.topMarks')][carnRank] },
    { id: 'thrift', name: ut('report.medalThrift'), rank: thriftRank, val: win ? ut('report.thriftVal', { n: st.specialsLost }) : ut('report.noWin'), goal: goals('thrift', th, 'fewer')[thriftRank] },
  ]
  const all: Ribbon[] = [
    { id: 'buster', name: ut('report.busterName'), on: st.bazookaTankKills >= 2, how: ut('report.busterHow') },
    { id: 'bombs', name: ut('report.bombsName'), on: st.airBest >= 5, how: ut('report.bombsHow') },
    { id: 'rain', name: ut('report.rainName'), on: st.artyBest >= 5, how: ut('report.rainHow') },
    { id: 'biggun', name: ut('report.bigGunName'), on: st.tankCap, how: ut('report.bigGunHow') },
    { id: 'road', name: ut('report.roadName'), on: st.trucks >= 3, how: ut('report.roadHow') },
    { id: 'rescue', name: ut('report.rescueName'), on: st.holdouts > 0 && st.rescued >= st.holdouts, how: ut('report.rescueHow') },
    { id: 'grunt', name: ut('report.gruntName'), on: win && st.specialsCalled === 0, how: ut('report.gruntHow') },
  ]
  all.push(...(sim.mission.missionRibbons?.(sim, win) ?? []))
  const ribbons = sim.mission.ribbons.map(id => all.find(r => r.id === id)!).filter(Boolean)
  return { medals, ribbons, score: sc }
}
