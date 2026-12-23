// Tank traps (steel hedgehogs): a line the map maker draws in the map lab, the mirror image of barbed wire.
// Tanks and trucks can't get through anywhere along it; men walk straight through, and see and shoot across.
// Engineers blow a gap where they're sent. A convoy halts at tank traps across its road until they're blown.
import { afterEach, describe, expect, it } from 'vitest'
import { STATS } from '../src/data/stats'
import { MAPS, type CustomMap } from '../src/data/maps'
import { customMission } from '../src/missions/custom'
import type { Convoy } from '../src/missions/convoy'
import { jobAt } from '../src/sim/jobs'
import { trapStretches } from '../src/sim/wire'
import { Sim } from '../src/sim/sim'
import { place, run } from './helpers'

const P = (a: number[][]) => a.map(([x, y]) => ({ x, y }))
const saved = MAPS.custom.slice()
afterEach(() => { MAPS.custom = saved.slice() })
/** A small blank test map (900 x 600) with only what the test draws on it. Nothing olive ever turns up. */
function sim(over: Partial<CustomMap> = {}) {
  const m: CustomMap = {
    id: 'c-traps-test', name: 'Traps test', sub: '', biome: 'desert', size: { w: 900, h: 600 },
    sectors: { xs: [300, 600], ys: [300] }, lines: [], areas: [], crossings: [], obstacles: [],
    points: [{ id: 'start', name: 'Start', x: 450, y: 540, r: 50, owner: 'khaki', base: true }],
    anchors: { rally: { x: 450, y: 560 }, rifles1: { x: 400, y: 550 }, rifles2: { x: 500, y: 550 } },
    tape: { x: 350, y: 500, w: 200, h: 90 }, garrisons: [], waves: [{ at: 9999, men: ['rifle'], from: 0 }] as any, entries: [{ x: 450, y: 15 }],
    goal: { type: 'hold', survive: 6000, road: 0, trucks: 3, need: 2, targets: [] },
    briefing: { intro: 'Test', tip: '' },
    medals: { speed: [600, 800], carnage: [1000, 500, 100], thrift: [1, 3, 5] }, powers: ['arty'], standardPowers: ['arty'],
    ...over,
  }
  MAPS.custom = [...saved, m]
  return new Sim(customMission('c-traps-test'), { seed: 3, noRifles: true, powers: ['arty'] })
}
/** Tank traps right across the test map at y = 300, edge to edge: no way round. */
const WALL = { lines: [{ k: 'traps' as const, w: 16, pts: P([[-10, 300], [910, 300]]) }] }
/** A short line of tank traps, x 250 to 650 at y = 300: tanks can go round its ends. */
const SHORT = { lines: [{ k: 'traps' as const, w: 16, pts: P([[650, 300], [250, 300]]) }] }
const north = { i: 1, j: 0 }

describe('Tank traps', () => {
  it('tanks and trucks can\'t get through anywhere along them; men can', () => {
    const W = sim(WALL).world
    for (let x = 10; x <= 890; x += 10) { expect(W.pointBlocked(x, 300, true)).toBe(true); expect(W.pointBlocked(x, 300)).toBe(false) }
  })
  it('so a tank sent across a short line drives round one of its ends, while men walk straight through', () => {
    const W = sim(SHORT).world
    const round = (path: { x: number; y: number }[]) => path.some(p => Math.abs(p.y - 300) < 30 && (p.x < 250 || p.x > 650))
    expect(round(W.findPath(450, 450, 450, 150, 'aggressive', true))).toBe(true)
    expect(round(W.findPath(450, 450, 450, 150, 'aggressive'))).toBe(false)
  })
  it('a tank sent past tank traps with no way round stops at them, and a rifle squad walks on through', () => {
    const s = sim(WALL)
    const tank = place(s, 'khaki', ['tank'], 450, 420), men = place(s, 'khaki', ['rifle', 'rifle', 'rifle'], 300, 420)
    s.sectorOrder(tank, 'defend', north, true); s.sectorOrder(men, 'defend', north, true)
    run(s, 40)
    expect(tank.members[0].alive && tank.members[0].y > 300).toBe(true)
    expect(men.members.every(m => m.alive && m.y < 300)).toBe(true)
  })
  it('you can see and shoot across them', () => {
    expect(sim(WALL).world.los({ x: 450, y: 250 }, { x: 450, y: 350 })).toBe(true)
  })
  it(`a tank trap line comes in stretches about ${STATS.traps.gap} px long: a gap is always a whole stretch`, () => {
    const st = trapStretches(WALL.lines)
    expect(st.length).toBe(Math.round(920 / STATS.traps.gap))
    for (const g of st) expect(Math.abs(Math.hypot(g.b.x - g.a.x, g.b.y - g.a.y) - STATS.traps.gap)).toBeLessThan(STATS.traps.gap * 0.5)
    // every stretch is a job engineers can be sent to
    expect(sim(WALL).jobs.filter(j => j.k === 'traps').length).toBe(st.length)
  })
  it('driving into them does nothing: a tank never flattens tank traps', () => {
    const s = sim(WALL)
    const tank = place(s, 'khaki', ['tank'], 450, 340)
    s.sectorOrder(tank, 'defend', north, true)
    run(s, 20)
    expect(s.jobs.filter(j => j.k === 'traps' && j.done).length).toBe(0)
  })
  it(`engineers blow a gap where they're sent: hold on the traps, ${STATS.engineers.work} s of work, that stretch is gone, and a tank drives through`, () => {
    const s = sim(WALL)
    expect(s.roster).toContain('engineer')
    const job = jobAt(s, { x: 450, y: 302 })!
    expect(job.k).toBe('traps')
    const sq = place(s, 'khaki', ['engineer'], 430, 420)
    expect(s.orderJob(sq, job)).toBe(true)
    for (let i = 0; i < 60 * 60 && !job.done; i++) s.tick()
    expect(job.done).toBe(true)
    expect(s.world.pointBlocked(job.x, 300, true)).toBe(false)
    for (const j of s.jobs) if (j.k === 'traps' && j !== job) expect(s.world.pointBlocked(j.x, j.y, true)).toBe(true)
    expect(s.jobs.filter(j => j.k === 'traps' && j.done).length).toBe(1)
    const tank = place(s, 'khaki', ['tank'], 200, 420)
    s.sectorOrder(tank, 'defend', north, true)
    run(s, 40)
    expect(tank.members[0].y).toBeLessThan(290)
  })
  it(`a convoy halts when tank traps stand across its road ${STATS.traps.stop} px ahead of a truck, and rolls on once engineers blow them`, () => {
    // three stretches, the middle one square across the road
    const half = STATS.traps.gap * 1.5
    const s = sim({
      lines: [{ k: 'road', w: 18, pts: P([[425, 580], [425, 20]]) }, { k: 'traps', w: 16, pts: P([[425 - half, 300], [425 + half, 300]]) }],
      goal: { type: 'escort', survive: 6000, road: 0, trucks: 1, need: 1, targets: [] },
    })
    const cv = s.ms.convoy as Convoy, lead = cv.lead()!
    const esc = place(s, 'khaki', ['rifle', 'rifle'], 455, 520)
    // the escort walks with the lead truck
    for (let i = 0; i < 60 * 120 && cv.why !== 'traps'; i++) { if (i % 60 === 0) s.command(esc, lead.x, lead.y, lead); s.tick() }
    expect(cv.why).toBe('traps')
    expect(lead.y).toBeGreaterThan(300)
    expect(lead.y - 300).toBeLessThan(STATS.traps.stop + 16)
    const job = jobAt(s, { x: 425, y: 300 })!
    const eng = place(s, 'khaki', ['engineer'], 405, lead.y + 20)
    expect(s.orderJob(eng, job)).toBe(true)
    for (let i = 0; i < 60 * 60 && !job.done; i++) { if (i % 60 === 0) s.command(esc, lead.x, lead.y, lead); s.tick() }
    expect(job.done).toBe(true)
    for (let i = 0; i < 60 * 30; i++) { if (i % 60 === 0) s.command(esc, lead.x, lead.y, lead); s.tick() }
    expect(lead.y).toBeLessThan(290)
  })
  it('the briefing says so', () => {
    expect(sim(WALL).mission.briefing.rules.some((l: string) => /tank traps/i.test(l))).toBe(true)
  })
})
