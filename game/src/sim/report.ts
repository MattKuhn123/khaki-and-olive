// End-of-mission report card: Speed, Carnage and Thrift medals plus commendations.
// Pure functions of the finished sim, so they are easy to test.
import type { Sim } from './sim'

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
  const medals: Medal[] = [
    { id: 'speed', name: 'Speed', rank: speedRank, val: win ? fmtT(t) : 'no win', goal: ['Win to earn it', `Silver: under ${fmtT(sp[1])}`, `Gold: under ${fmtT(sp[0])}`, 'Top marks'][speedRank] },
    { id: 'carnage', name: 'Carnage', rank: carnRank, val: `${sc} pts`, goal: [`Bronze: ${ca[2]} pts`, `Silver: ${ca[1]} pts`, `Gold: ${ca[0]} pts`, 'Top marks'][carnRank] },
    { id: 'thrift', name: 'Thrift', rank: thriftRank, val: win ? `${st.specialsLost} specials lost` : 'no win', goal: [win ? `Bronze: ${th[2]} or fewer` : 'Win to earn it', `Silver: ${th[1]} or fewer`, `Gold: ${th[0]} or fewer`, 'Top marks'][thriftRank] },
  ]
  const all: Ribbon[] = [
    { id: 'buster', name: 'Tank buster', on: st.bazookaTankKills >= 2, how: 'Bazookas killed 2+ tanks' },
    { id: 'bombs', name: 'Bombs away', on: st.airBest >= 5, how: 'Airstrike melted 5+' },
    { id: 'rain', name: 'Steel rain', on: st.artyBest >= 5, how: 'Artillery melted 5+' },
    { id: 'biggun', name: 'Big gun', on: st.tankCap, how: 'Tank took a point alone' },
    { id: 'road', name: 'Road closed', on: st.trucks >= 3, how: 'Wrecked 3+ trucks' },
    { id: 'rescue', name: 'No man left behind', on: st.holdouts > 0 && st.rescued >= st.holdouts, how: 'Freed every cut-off squad' },
    { id: 'grunt', name: 'Grunt work', on: win && st.specialsCalled === 0, how: 'Win with riflemen only' },
  ]
  all.push(...(sim.mission.missionRibbons?.(sim, win) ?? []))
  const ribbons = sim.mission.ribbons.map(id => all.find(r => r.id === id)!).filter(Boolean)
  return { medals, ribbons, score: sc }
}
