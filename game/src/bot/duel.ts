// Triangle duels: even-cost fights in an empty arena, to check the
// rock-paper-scissors counters stay soft (~2:1) rather than absolute.
import type { UnitKind } from '../data/stats'
import type { MissionDef } from '../missions/types'
import { Sim } from '../sim/sim'

const arena: MissionDef = {
  id: 'arena', number: 0, name: 'Arena', sub: '', biome: 'Desert', pitch: '', size: { w: 900, h: 600 }, mapSeed: 1, obstacles: [], points: [],
  anchors: { rally: { x: 450, y: 580 } }, terrain: { biome: 'desert', seed: 1, wadis: [], tracks: [], tape: { x: 0, y: 0, w: 0, h: 0, label: '' } },
  music: 'theme1', phoneCamera: { x: 450, y: 300 }, powers: [], standardPowers: [], medals: { speed: [0, 0], carnage: [0, 0, 0], thrift: [0, 0, 0] }, ribbons: [],
  briefing: { short: '', tip: '', intro: '', rules: [] },
  setup() {}, tick() {},
  checkEnd(sim) {
    const k = sim.units.some(u => u.alive && u.side === 'khaki'), o = sim.units.some(u => u.alive && u.side === 'olive')
    return !o ? 'win' : !k ? 'lose' : null
  },
  hud: () => [], endText: () => ({ title: '', text: '' }),
}

/** Khaki `a` fights olive `b`. Returns 'a', 'b' or 'draw'. */
export function duel(a: UnitKind[], b: UnitKind[], seed: number, limit = 150): 'a' | 'b' | 'draw' {
  const sim = new Sim(arena, { seed, events: false, noRifles: true, noAuto: true })
  const line = (n: number, y: number) => Array.from({ length: n }, (_, i) => ({ x: 450 + (i - (n - 1) / 2) * 30, y }))
  const A = sim.makeSquad('khaki', 'special', 'A', 'A', line(a.length, 450), a)
  const B = sim.makeSquad('olive', 'olive', 'B', 'B', line(b.length, 150), b, { ai: 'assault' })
  sim.issue(A, 'attack', 450, 150, true); sim.issue(B, 'attack', 450, 450, true)
  while (!sim.over && sim.t < limit) sim.tick()
  return sim.over ? (sim.over.result === 'win' ? 'a' : 'b') : 'draw'
}

export const MATCHUPS: { name: string; counter: UnitKind[]; victim: UnitKind[] }[] = [
  { name: 'MG team vs bazookas', counter: ['mg', 'mg'], victim: ['bazooka', 'bazooka'] },
  { name: 'Bazookas vs tank', counter: ['bazooka', 'bazooka'], victim: ['tank'] },
  { name: 'Tank vs MG team', counter: ['tank'], victim: ['mg', 'mg'] },
]

export function duelStats(counter: UnitKind[], victim: UnitKind[], seeds: number) {
  let win = 0, lose = 0, draw = 0
  for (let i = 0; i < seeds; i++) {
    // play both sides of the map so neither colour has an edge
    const r1 = duel(counter, victim, 500 + i), r2 = duel(victim, counter, 900 + i)
    if (r1 === 'a') win++; else if (r1 === 'b') lose++; else draw++
    if (r2 === 'b') win++; else if (r2 === 'a') lose++; else draw++
  }
  const n = seeds * 2
  return { win: win / n, lose: lose / n, draw: draw / n }
}

export function duelReport(seeds: number) {
  const lines = ['| Matchup | Counter wins | Counter loses | Draw |', '|---|---|---|---|']
  for (const m of MATCHUPS) {
    const r = duelStats(m.counter, m.victim, seeds)
    lines.push(`| ${m.name} | ${Math.round(r.win * 100)}% | ${Math.round(r.lose * 100)}% | ${Math.round(r.draw * 100)}% |`)
  }
  return { lines }
}
