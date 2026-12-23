// Barbed wire: a line the map maker draws in the map lab. Men can't get through it anywhere. Tanks and
// trucks roll straight over it and flatten the stretch they touch, a gap men can then follow through.
// Engineers cut a gap where they're sent. Wire never stops anyone seeing or shooting across it.
import { afterEach, describe, expect, it } from 'vitest'
import { STATS } from '../src/data/stats'
import { MAPS, type CustomMap } from '../src/data/maps'
import { customMission } from '../src/missions/custom'
import { jobAt } from '../src/sim/jobs'
import { wireStretches } from '../src/sim/wire'
import { Sim } from '../src/sim/sim'
import { place, run } from './helpers'

const P = (a: number[][]) => a.map(([x, y]) => ({ x, y }))
const saved = MAPS.custom.slice()
afterEach(() => { MAPS.custom = saved.slice() })
/** A small blank test map (900 x 600) with only what the test draws on it. Nothing olive ever turns up. */
function sim(over: Partial<CustomMap> = {}) {
  const m: CustomMap = {
    id: 'c-wire-test', name: 'Wire test', sub: '', biome: 'desert', size: { w: 900, h: 600 },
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
  return new Sim(customMission('c-wire-test'), { seed: 3, noRifles: true, powers: ['arty'] })
}
/** Wire right across the test map at y = 300, edge to edge: no way round it. */
const WALL = { lines: [{ k: 'wire' as const, w: 14, pts: P([[-10, 300], [910, 300]]) }] }
/** A short stretch of wire, x 250 to 650 at y = 300: men can go round its ends. */
const SHORT = { lines: [{ k: 'wire' as const, w: 14, pts: P([[650, 300], [250, 300]]) }] }
const north = { i: 1, j: 0 }

describe('Barbed wire', () => {
  it('men can\'t get through it anywhere along it; tanks and trucks can', () => {
    const W = sim(WALL).world
    for (let x = 10; x <= 890; x += 10) { expect(W.pointBlocked(x, 300)).toBe(true); expect(W.pointBlocked(x, 300, true)).toBe(false) }
  })
  it('so a man sent across a short stretch walks round one of its ends, while a tank drives straight over', () => {
    const W = sim(SHORT).world
    const round = (path: { x: number; y: number }[]) => path.some(p => Math.abs(p.y - 300) < 30 && (p.x < 250 || p.x > 650))
    expect(round(W.findPath(450, 450, 450, 150, 'aggressive'))).toBe(true)
    expect(round(W.findPath(450, 450, 450, 150, 'aggressive', true))).toBe(false)
  })
  it('a squad sent past wire with no way round waits at it: nobody slips through', () => {
    const s = sim(WALL)
    const sq = place(s, 'khaki', ['rifle', 'rifle', 'rifle'], 420, 420)
    s.sectorOrder(sq, 'attack', north, true)
    run(s, 30)
    expect(sq.members.every(m => m.alive && m.y > 300)).toBe(true)
  })
  it('but you can see and shoot across it', () => {
    expect(sim(WALL).world.los({ x: 450, y: 250 }, { x: 450, y: 350 })).toBe(true)
  })
  it(`a wire line comes in stretches about ${STATS.wire.gap} px long: a gap is always a whole stretch`, () => {
    const st = wireStretches(WALL.lines)
    expect(st.length).toBe(Math.round(920 / STATS.wire.gap))
    for (const g of st) expect(Math.abs(Math.hypot(g.b.x - g.a.x, g.b.y - g.a.y) - STATS.wire.gap)).toBeLessThan(STATS.wire.gap * 0.5)
    // every stretch is a job engineers can be sent to
    expect(sim(WALL).jobs.filter(j => j.k === 'cut').length).toBe(st.length)
  })
  it(`a tank driving over it flattens every stretch it touches (within STATS.wire.crush px), and men then follow through the gap`, () => {
    const s = sim(WALL)
    const tank = place(s, 'khaki', ['tank'], 450, 420)
    s.sectorOrder(tank, 'defend', north, true)
    run(s, 25)
    expect(tank.members[0].y).toBeLessThan(290)
    const down = s.jobs.filter(j => j.k === 'cut' && j.done)
    expect(down.length).toBeGreaterThan(0); expect(down.length).toBeLessThan(s.jobs.filter(j => j.k === 'cut').length / 2)
    const gap = down[0]
    expect(s.world.pointBlocked(gap.x, gap.y)).toBe(false)
    // the stretches it didn't touch still hold
    for (const j of s.jobs) if (j.k === 'cut' && !j.done) expect(s.world.pointBlocked(j.x, j.y)).toBe(true)
    const men = place(s, 'khaki', ['rifle', 'rifle'], 150, 420)
    s.sectorOrder(men, 'defend', { i: 0, j: 0 }, true)
    run(s, 40)
    expect(men.members.every(m => m.y < 300)).toBe(true)
  })
  it(`engineers cut a gap where they're sent: hold on the wire, ${STATS.engineers.work} s of work, and that stretch is gone`, () => {
    const s = sim(WALL)
    expect(s.roster).toContain('engineer')
    const job = jobAt(s, { x: 200, y: 302 })!
    expect(job.k).toBe('cut')
    const sq = place(s, 'khaki', ['engineer'], 180, 420)
    expect(s.orderJob(sq, job)).toBe(true)
    for (let i = 0; i < 60 * 60 && !job.done; i++) s.tick()
    expect(job.done).toBe(true)
    expect(s.world.pointBlocked(job.x, 300)).toBe(false)
    for (const j of s.jobs) if (j.k === 'cut' && j !== job) expect(s.world.pointBlocked(j.x, j.y)).toBe(true)
    expect(s.jobs.filter(j => j.k === 'cut' && j.done).length).toBe(1)
  })
  it('the briefing says so', () => {
    expect(sim(WALL).mission.briefing.rules.some((l: string) => /barbed wire/i.test(l))).toBe(true)
  })
})
