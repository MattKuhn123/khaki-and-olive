import { describe, expect, it } from 'vitest'
import { STATS } from '../src/data/stats'
import { LINES } from '../src/data/lines'
import { act, orders } from '../src/sim/replay'
import { arena, place, run } from './helpers'

const E = STATS.everyoneIn, START = 80 // STATS.everyoneIn.share, STATS.everyoneIn.squads and STATS.everyoneIn.gap
const low = () => { const sim = arena({ rifles: true, auto: true, reserves: START }); run(sim, 1); sim.reserves = E.share * START; return sim }

describe('Everyone in: the last gamble', () => {
  it(`can be pressed once the reserves are down to ${E.share * 100}% of what the mission started with, and not before`, () => {
    const sim = low()
    expect(sim.canEveryoneIn()).toBe(true)
    sim.reserves = E.share * START + 1
    expect(sim.canEveryoneIn()).toBe(false)
    expect(orders.everyone(sim)).toBe(false)
  })
  it(`spends every reserve at once, a squad every ${STATS.everyoneIn.gap} s: a rifle squad for each one they pay for, past the field cap`, () => {
    const sim = low(), had = sim.squadsOnField(), n = Math.min(E.squads, Math.floor(sim.reserves / STATS.riflemen.cost))
    expect(orders.everyone(sim)).toBe(true)
    expect(sim.reserves).toBe(0)
    run(sim, n * E.gap + 0.5)
    expect(sim.squadsOnField()).toBe(had + n)
    expect(sim.squadsOnField()).toBeGreaterThan(STATS.fieldCap)
  })
  it(`never brings more than ${E.squads} squads`, () => {
    const sim = arena({ rifles: true, auto: true, reserves: 400 }); run(sim, 1); const had = sim.squadsOnField()
    sim.reserves = 400 * E.share; orders.everyone(sim); run(sim, E.squads * E.gap + 0.5)
    expect(sim.squadsOnField()).toBe(had + E.squads)
  })
  it('works once, and nobody comes after them', () => {
    const sim = low(); orders.everyone(sim); run(sim, 3); const n = sim.squads.length
    expect(sim.canEveryoneIn()).toBe(false)
    run(sim, 60)
    expect(sim.squads.length).toBeLessThanOrEqual(n)
  })
  it('losing the last man on the field while they are still coming is not the end', () => {
    const sim = low(); orders.everyone(sim)
    for (const q of sim.squads.filter(q => q.side === 'khaki')) for (const m of [...q.members]) sim.kill(m, 'melt')
    run(sim, 2)
    expect(sim.over).toBe(null)
    for (const q of sim.squads.filter(q => q.side === 'khaki')) for (const m of [...q.members]) sim.kill(m, 'melt')
    run(sim, 2)
    expect(sim.over?.result).toBe('lose')
  })
  it('HQ says so on the radio, and a saved game plays it back the same', () => {
    const go = (press: (s: ReturnType<typeof low>) => void) => { const sim = low(); place(sim, 'olive', ['rifle', 'rifle', 'mg'], 450, 200); sim.log = []; press(sim); const ev = sim.drainEvents(); run(sim, 20); return { sim, ev } }
    const a = go(s => orders.everyone(s))
    expect(a.ev.some(v => v.e === 'radio' && v.text === LINES.command.everyoneIn)).toBe(true)
    expect(a.sim.log!.map(l => l[1])).toEqual([{ c: 'everyone' }])
    const b = go(s => act(s, a.sim.log![0][1]))
    const state = (s: typeof a.sim) => s.units.map(u => [u.x, u.y, u.hp])
    expect(state(b.sim)).toEqual(state(a.sim))
  })
})
