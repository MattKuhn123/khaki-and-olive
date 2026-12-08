// Engineers: the men who change the map. The map maker marks bridges and buildings they can blow up,
// gates they can open, bridges that start broken for them to rebuild, and minefields for them to clear.
// Pick engineers and hold on one: they walk over, kneel and work on it, then it's done for good.
import { afterEach, describe, expect, it } from 'vitest'
import { STATS } from '../src/data/stats'
import { MAPS, type CustomMap } from '../src/data/maps'
import { customMission } from '../src/missions/custom'
import { Sim } from '../src/sim/sim'
import { jobAt, jobDist, BRIDGE_END } from '../src/sim/jobs'
import type { Job, Squad } from '../src/sim/types'
import { arena, place, run } from './helpers'

const P = (a: number[][]) => a.map(([x, y]) => ({ x, y }))
/** A crew of engineers (and whoever else) for khaki. */
const crew = (sim: Sim, x: number, y: number, kinds = ['engineer', 'engineer']) => place(sim, 'khaki', kinds, x, y)
/** Run until the job is done, or `max` seconds pass. Returns the seconds it took. */
function until(sim: Sim, job: Job, max = 60) { const t0 = sim.t; for (let i = 0; i < max * 60 && !job.done; i++) sim.tick(); return sim.t - t0 }
/** Seconds the crew spent actually working on it: from the first stroke to the last. */
function workTime(sim: Sim, sq: Squad, job: Job) {
  for (let i = 0; i < 60 * 60 && job.work === 0; i++) sim.tick()
  const t0 = sim.t - 1 / 60; until(sim, job); void sq; return sim.t - t0
}

describe('Engineers', () => {
  it('are a special called from a command post, but only on maps that have engineer jobs (STATS.units[k].engineer)', () => {
    const ids = Object.keys(STATS.specials).filter(k => STATS.specials[k].men.every(m => STATS.units[m].engineer))
    expect(ids).toEqual(['engineer'])
    expect(arena().roster).not.toContain('engineer')
    expect(arena({ obstacles: [{ k: 'gate', x: 300, y: 300, w: 60, h: 10 }] }).roster).toContain('engineer')
    // even a map that lists them gets none without a job for them
    expect(arena({ specials: ['mg', 'engineer'] }).roster).toEqual(['mg'])
  })
  it('only carry pistols: short range, weak shots', () => {
    const W = STATS.weapons[STATS.units.engineer.weapon]
    expect(W.range).toBeLessThan(STATS.weapons.rifle.range)
    expect(W.damage).toBeLessThan(STATS.weapons.rifle.damage)
  })
  it(`hold on a job and they walk over and work on it: ${STATS.engineers.work} s of work finishes it`, () => {
    const sim = arena({ obstacles: [{ k: 'gate', x: 400, y: 200, w: 80, h: 10 }] }), job = sim.jobs[0]
    const sq = crew(sim, 380, 420, ['engineer'])
    expect(sim.orderJob(sq, job)).toBe(true)
    const t = workTime(sim, sq, job)
    expect(job.done).toBe(true)
    expect(t).toBeGreaterThan(STATS.engineers.work - 0.1); expect(t).toBeLessThan(STATS.engineers.work + 0.2)
  })
  it(`a second engineer speeds the work up by ${STATS.engineers.helper * 100}%`, () => {
    const sim = arena({ obstacles: [{ k: 'gate', x: 400, y: 200, w: 80, h: 10 }] }), job = sim.jobs[0]
    const sq = crew(sim, 400, 240)
    sim.orderJob(sq, job)
    const t = workTime(sim, sq, job)
    expect(t).toBeCloseTo(STATS.engineers.work / (1 + STATS.engineers.helper), 0)
  })
  it(`an engineer works only within ${STATS.engineers.reach} px of the job, standing still and not pinned`, () => {
    const sim = arena({ obstacles: [{ k: 'gate', x: 400, y: 200, w: 80, h: 10 }] }), job = sim.jobs[0]
    const sq = crew(sim, 380, 420, ['engineer'])
    sim.orderJob(sq, job)
    const m = sq.members[0]
    for (let i = 0; i < 600 && m.path; i++) sim.tick()
    expect(jobDist(job, m)).toBeLessThan(STATS.engineers.reach)
    m.supp = 1; const w = job.work; run(sim, 0.3); expect(job.work).toBe(w) // pinned: no work
    m.supp = 0; m.x = job.x; m.y = job.y + STATS.engineers.reach + 20; run(sim, 0.3); expect(job.work).toBe(w) // too far
  })
  it('men without engineers can\'t take a job; pressing a job finds it', () => {
    const sim = arena({ obstacles: [{ k: 'gate', x: 400, y: 200, w: 80, h: 10 }] }), job = sim.jobs[0]
    expect(sim.orderJob(place(sim, 'khaki', ['rifle', 'rifle'], 400, 400), job)).toBe(false)
    expect(jobAt(sim, { x: 440, y: 204 })).toBe(job)
    expect(jobAt(sim, { x: 440, y: 400 })).toBeNull()
  })
})

describe('Engineer jobs', () => {
  it('a gate blocks the road until engineers open it', () => {
    const wall = [{ k: 'rock' as const, x: 200, y: 300, r: 200 }, { k: 'rock' as const, x: 700, y: 300, r: 200 }]
    const sim = arena({ obstacles: [...wall, { k: 'gate', x: 400, y: 280, w: 100, h: 14 }] }), job = sim.jobs[0]
    expect(sim.world.pointBlocked(450, 287)).toBe(true)
    sim.orderJob(crew(sim, 450, 420), job); until(sim, job)
    expect(sim.world.pointBlocked(450, 287)).toBe(false)
  })
  it(`blowing a building wrecks it and everyone in it: ${STATS.engineers.blast} px past its walls, ${STATS.engineers.blastDamage} damage at the middle`, () => {
    const sim = arena({ obstacles: [{ k: 'bld', x: 400, y: 150, w: 70, h: 50, enter: true, blow: true }] }), job = sim.jobs[0]
    expect(job.k).toBe('blowBld')
    const inside = place(sim, 'olive', ['rifle', 'rifle'], 420, 170)
    const sq = crew(sim, 435, 420); sq.members.forEach(m => (m.hp = m.maxHp = 1e9))
    sim.orderJob(sq, job); until(sim, job)
    expect(inside.members.every(m => !m.alive)).toBe(true)
    expect(sim.world.ob.some(o => o.k === 'bld')).toBe(false)
  })
  it(`a minefield holds ${STATS.mines.per} mines per 10,000 square px (at least ${STATS.mines.min})`, () => {
    const big = arena({ obstacles: [{ k: 'mines', x: 400, y: 300, r: 100 }] }).jobs[0], small = arena({ obstacles: [{ k: 'mines', x: 400, y: 300, r: 10 }] }).jobs[0]
    expect(big.mines!.length).toBe(Math.round(Math.PI * 100 * 100 / 10000 * STATS.mines.per))
    expect(small.mines!.length).toBe(STATS.mines.min)
  })
  it(`anyone who comes within ${STATS.mines.trigger} px of a mine sets it off: ${STATS.mines.radius} px blast, ${STATS.mines.damage} damage, either side`, () => {
    for (const side of ['khaki', 'olive'] as const) {
      const sim = arena({ obstacles: [{ k: 'mines', x: 400, y: 300, r: 40 }] }), job = sim.jobs[0], mine = job.mines![0]
      const n = job.mines!.length
      const sq = place(sim, side, ['rifle'], mine.x + STATS.mines.trigger - 1, mine.y); sq.ai = null
      sim.tick()
      expect(job.mines!.length).toBe(n - 1)
      expect(sq.members[0].maxHp - sq.members[0].hp).toBeGreaterThanOrEqual(Math.min(sq.members[0].maxHp, STATS.mines.damage))
    }
  })
  it(`men route round a minefield where they can (a step inside counts x${STATS.mines.pathCost})`, () => {
    const sim = arena({ obstacles: [{ k: 'mines', x: 450, y: 300, r: 60 }] })
    const path = sim.world.findPath(450, 120, 450, 480, 'cautious')
    expect(path.every(p => Math.hypot(p.x - 450, p.y - 300) > 55)).toBe(true)
    const plain = arena().world.findPath(450, 120, 450, 480, 'cautious')
    expect(plain.some(p => Math.hypot(p.x - 450, p.y - 300) < 55) || plain.length <= 2).toBe(true)
  })
  it('cleared mines are gone for good', () => {
    const sim = arena({ obstacles: [{ k: 'mines', x: 400, y: 200, r: 50 }] }), job = sim.jobs[0]
    sim.orderJob(crew(sim, 400, 420), job); until(sim, job)
    expect(job.done).toBe(true); expect(job.mines!.length).toBe(0)
    expect(sim.world.mineG.some(v => v === 1)).toBe(false)
  })
})

/** A small map (900 x 600) with a river across the middle and one bridge marked for engineers. */
function riverMap(bridge: Partial<CustomMap['crossings'][number]>): CustomMap {
  return {
    id: 'c-eng', name: 'Engineer test', sub: '', biome: 'swamp', size: { w: 900, h: 600 },
    sectors: { xs: [300, 600], ys: [300] }, lines: [{ k: 'river', w: 44, pts: P([[-10, 300], [910, 300]]) }], areas: [],
    crossings: [{ k: 'bridge', x: 450, y: 300, r: 36, ...bridge }], obstacles: [],
    points: [{ id: 'start', name: 'Start', x: 450, y: 540, r: 50, owner: 'khaki', base: true }],
    anchors: { rally: { x: 450, y: 560 }, rifles1: { x: 400, y: 550 }, rifles2: { x: 500, y: 550 } },
    tape: { x: 350, y: 500, w: 200, h: 90 }, garrisons: [], waves: [], entries: [{ x: 450, y: 15 }],
    goal: { type: 'survive', survive: 9999, road: 0, trucks: 3, need: 2, targets: [] },
    briefing: { pitch: 'Test', intro: '', tip: '' },
    medals: { speed: [600, 800], carnage: [1000, 500, 100], thrift: [1, 3, 5] }, powers: ['arty'], standardPowers: ['arty'],
  }
}
describe('Engineer jobs: bridges', () => {
  const saved = MAPS.custom.slice()
  afterEach(() => { MAPS.custom = saved.slice() })
  const sim = (b: Partial<CustomMap['crossings'][number]>) => { MAPS.custom = [...saved, riverMap(b)]; return new Sim(customMission('c-eng'), { seed: 3, noRifles: true, powers: ['arty'] }) }
  const across = (s: Sim) => s.world.findPath(450, 380, 450, 220, 'cautious').at(-1)!
  it('a bridge marked "blow" stands until engineers blow it: everyone on it goes down, and the river closes', () => {
    const s = sim({ blow: true }), job = s.jobs[0]
    expect(job.k).toBe('blowBridge')
    expect(Math.hypot(across(s).x - 450, across(s).y - 220)).toBeLessThan(20)
    const onDeck = place(s, 'olive', ['rifle', 'tank'], 440, 300, 20); onDeck.ai = null
    const sq = crew(s, 450, 300 + BRIDGE_END + 40); sq.members.forEach(m => (m.hp = m.maxHp = 1e9))
    s.orderJob(sq, job); until(s, job)
    expect(job.done).toBe(true)
    expect(onDeck.members.every(m => !m.alive)).toBe(true)
    expect(s.world.pointBlocked(450, 300)).toBe(true)
  })
  it('a bridge marked "broken" starts down; engineers rebuild it and the river can be crossed there', () => {
    const s = sim({ broken: true }), job = s.jobs[0]
    expect(job.k).toBe('rebuild')
    expect(s.world.pointBlocked(450, 300)).toBe(true)
    s.orderJob(crew(s, 450, 420), job); until(s, job)
    expect(job.done).toBe(true)
    expect(s.world.pointBlocked(450, 300)).toBe(false)
    expect(Math.hypot(across(s).x - 450, across(s).y - 220)).toBeLessThan(20)
  })
})
