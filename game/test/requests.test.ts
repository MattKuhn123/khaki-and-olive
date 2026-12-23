// Squads calling for support: a squad in trouble marks the map with the power that fits and radios
// for it. It is only a marker (sim.request): you send the power, or not, as you would any other time.
import { describe, expect, it } from 'vitest'
import { STATS } from '../src/data/stats'
import { arena, place, run } from './helpers'

/** A khaki rifle squad of four, with plenty of command points to spend. */
function setup() {
  const sim = arena(); sim.cp = STATS.commandPoints.max
  const sq = place(sim, 'khaki', ['rifle', 'rifle', 'rifle', 'rifle'], 420, 420)
  return { sim, sq }
}
const radioLines = (sim: ReturnType<typeof arena>) => sim.drainEvents().filter(e => e.e === 'radio').map(e => (e as { text: string }).text)

describe('Squads call for support with a marker on the map', () => {
  it(`a squad with an olive tank within ${STATS.requests.range} px asks for ${STATS.requests.wants.armor.join(', or else ')}, and the marker sits on the tank`, () => {
    const { sim } = setup()
    const tank = place(sim, 'olive', ['tank'], 450, 420 - 150).members[0]
    run(sim, STATS.requests.check + 0.5)
    expect(sim.request?.k).toBe(STATS.requests.wants.armor[0])
    expect(sim.request?.why).toBe('armor')
    expect(Math.hypot(sim.request!.x - tank.x, sim.request!.y - tank.y)).toBeLessThan(40)
  })
  it(`enemies farther than ${STATS.requests.range} px don't count`, () => {
    const { sim, sq } = setup()
    place(sim, 'olive', ['tank'], 450, 420 - 150)
    run(sim, 0.5)
    expect(sim.trouble(sq)?.why).toBe('armor')
    for (const m of sq.members) m.y += STATS.requests.range - 150 + 20 // the squad backs off out of range
    expect(sim.trouble(sq)).toBeNull()
  })
  it(`down to ${STATS.requests.losing * 100}% of its men with enemies near, it asks for ${STATS.requests.wants.losing.join(', or else ')}`, () => {
    const { sim, sq } = setup()
    place(sim, 'olive', ['rifle'], 420, 260)
    run(sim, 0.5)
    // men drop one at a time: no marker until the squad is down to that share of its men
    for (const m of sq.members) {
      expect(sim.trouble(sq)).toBeNull()
      m.alive = false
      if (sq.members.filter(u => u.alive).length <= sq.size * STATS.requests.losing) break
    }
    expect(sim.trouble(sq)?.why).toBe('losing')
  })
  it(`half its men pinned with enemies near: it asks for ${STATS.requests.wants.pinned.join(', or else ')}`, () => {
    const { sim, sq } = setup()
    place(sim, 'olive', ['rifle'], 420, 260)
    run(sim, 0.5)
    sq.members[0].supp = 1; sq.members[1].supp = 1
    expect(sim.trouble(sq)?.why).toBe('pinned')
  })
  it(`shot at in the last ${STATS.requests.blind} s with no enemy in sight: it asks for ${STATS.requests.wants.blind.join(', or else ')} over itself`, () => {
    const { sim, sq } = setup()
    sq.members[0].lastShotAt = sim.t
    const tr = sim.trouble(sq)!
    expect(tr.why).toBe('blind')
    expect(Math.hypot(tr.at.x - tr.home.x, tr.at.y - tr.home.y)).toBe(0)
    sq.members[0].lastShotAt = sim.t - STATS.requests.blind - 0.1
    expect(sim.trouble(sq)).toBeNull()
  })
  it('it only asks for a power you brought and can pay for right now', () => {
    const { sim } = setup()
    sim.cp = 0
    place(sim, 'olive', ['tank'], 450, 270)
    run(sim, STATS.requests.check + 0.5)
    expect(sim.request).toBeNull() // airstrike and artillery both cost command points
    // enough for the cheapest thing it wants: it asks for the first one on its list it can afford
    const wants = STATS.requests.wants.armor as (keyof typeof STATS.powers)[], cost = (k: keyof typeof STATS.powers): number => (STATS.powers[k] as { cost?: number }).cost ?? 0
    const cp = sim.cp = Math.min(...wants.map(cost))
    run(sim, STATS.requests.check + 0.5)
    expect(sim.request?.k).toBe(wants.find(k => cost(k) <= cp))
  })
  it(`older saved games could OK a request: the power lands on the marker and costs what it always costs (${STATS.powers.air.cost} CP for the airstrike)`, () => {
    const { sim } = setup()
    place(sim, 'olive', ['tank'], 450, 270)
    run(sim, STATS.requests.check + 0.5)
    const cp = sim.cp
    expect(sim.answerRequest()).toBe(true)
    expect(sim.cp).toBe(cp - STATS.powers.air.cost)
    expect(sim.request).toBeNull()
    expect(sim.planes.length).toBe(1)
    // the bomber comes in over the squad's heads: from the south here, since the squad is south of the tank
    expect(sim.planes[0].vy).toBeLessThan(0)
  })
  it('sending the power it asked for by hand, anywhere on the map, ends the request: the squad knows it is spent', () => {
    const { sim } = setup()
    place(sim, 'olive', ['tank'], 450, 270)
    run(sim, STATS.requests.check + 0.5)
    const q = sim.request!
    expect(sim.callPower(q.k as 'air', { x: 700, y: 700 })).toBe(true) // it lands where you aimed it, not on the marker
    expect(Math.abs(sim.planes[0].bombs[0].x - 700)).toBeLessThan(200)
    run(sim, 0.1)
    expect(sim.request).toBeNull()
  })
  it(`ignored, the marker goes away after ${STATS.requests.expire} s`, () => {
    const { sim } = setup()
    place(sim, 'olive', ['tank'], 450, 270)
    run(sim, STATS.requests.check + 0.5); expect(sim.request).not.toBeNull()
    const t0 = sim.request!.t0; sim.drainEvents()
    // keep the squad alive so we can hear it give up
    for (const u of sim.units) if (u.side === 'olive') u.cool = 1e9
    while (sim.t < t0 + STATS.requests.expire - 0.1) sim.tick()
    expect(sim.request).not.toBeNull()
    run(sim, 0.3)
    expect(sim.request).toBeNull()
    expect(radioLines(sim)).toContain("No support coming. We're on our own!")
  })
  it(`one request at a time, none sooner than ${STATS.requests.gap} s after the last, and the same squad waits ${STATS.requests.squadGap} s`, () => {
    const { sim, sq } = setup()
    const other = place(sim, 'khaki', ['rifle', 'rifle'], 650, 420)
    const trouble = new Set([sq, other])
    sim.trouble = s => trouble.has(s) ? { why: 'pinned', at: { x: s.home.x, y: s.home.y - 100 }, home: s.home } : null
    const R = STATS.requests, nextAsk = () => { const t0 = sim.t; while (!sim.request && sim.t < t0 + R.squadGap + 3 * R.check + 5) sim.tick(); return sim.t }
    const t0 = nextAsk(), first = sim.request!.sq
    expect(sim.answerRequest()).toBe(true); sim.powerReadyAt.arty = 0; sim.cp = STATS.commandPoints.max
    const t1 = nextAsk()
    expect(t1 - t0).toBeGreaterThanOrEqual(R.gap); expect(t1 - t0).toBeLessThan(R.gap + R.check + 0.5)
    expect(sim.request?.sq).not.toBe(first) // the other squad gets its turn
    trouble.delete(sim.request!.sq); sim.answerRequest(); sim.powerReadyAt.arty = 0; sim.powerReadyAt.smoke = 0; sim.cp = STATS.commandPoints.max
    const t2 = nextAsk()
    expect(sim.request?.sq).toBe(first)
    expect(t2 - t0).toBeGreaterThanOrEqual(R.squadGap); expect(t2 - t1).toBeGreaterThanOrEqual(R.gap)
  })
})
