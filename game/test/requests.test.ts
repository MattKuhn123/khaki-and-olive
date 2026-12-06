// Squads calling for support: a squad in trouble pops a red flare and radios for the power that
// fits. You answer with two presses of that power's button: the first jumps to the flare, the
// second sends the power onto it (sim.answerRequest). It costs what the power always costs.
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

describe('Squads call for support with a flare', () => {
  it(`a squad with an olive tank within ${STATS.requests.range} px asks for ${STATS.requests.wants.armor.join(', or else ')}, and the flare lands on the tank`, () => {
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
  it(`at least ${STATS.requests.dug} dug-in enemies nearby: it asks for ${STATS.requests.wants.dug.join(', or else ')}`, () => {
    const { sim, sq } = setup()
    const ol = place(sim, 'olive', ['rifle', 'rifle'], 420, 260)
    run(sim, 0.5)
    expect(sim.trouble(sq)?.why).not.toBe('dug')
    for (const m of ol.members) m.stillSince = sim.t - STATS.digIn.time - 1
    const one = ol.members[1]; one.stillSince = sim.t
    if (STATS.requests.dug > 1) expect(sim.trouble(sq)?.why).not.toBe('dug')
    one.stillSince = sim.t - STATS.digIn.time - 1
    expect(sim.trouble(sq)?.why).toBe('dug')
    expect(STATS.requests.wants.dug.find(k => sim.powerReady(k as any))).toBe('napalm')
  })
  it(`down to ${STATS.requests.losing * 100}% of its men with enemies near, it asks for ${STATS.requests.wants.losing.join(', or else ')}`, () => {
    const { sim, sq } = setup()
    place(sim, 'olive', ['rifle'], 420, 260)
    run(sim, 0.5)
    sq.members[0].alive = false
    expect(sim.trouble(sq)).toBeNull()
    sq.members[1].alive = false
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
    sim.cp = STATS.powers.arty.cost
    run(sim, STATS.requests.check + 0.5)
    expect(sim.request?.k).toBe('arty') // can't afford the airstrike, so it takes the next thing it wants
  })
  it(`two presses: the power lands on the flare and costs what it always costs (${STATS.powers.air.cost} CP for the airstrike)`, () => {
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
  it(`ignored, the flare burns out after ${STATS.requests.expire} s`, () => {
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
    expect(radioLines(sim)).toContain("Flare's out. We'll make do.")
  })
  it(`one flare at a time, none sooner than ${STATS.requests.gap} s after the last, and the same squad waits ${STATS.requests.squadGap} s`, () => {
    const { sim, sq } = setup()
    const other = place(sim, 'khaki', ['rifle', 'rifle'], 650, 420)
    const trouble = new Set([sq, other])
    sim.trouble = s => trouble.has(s) ? { why: 'pinned', at: { x: s.home.x, y: s.home.y - 100 }, home: s.home } : null
    run(sim, STATS.requests.check + 0.1)
    const first = sim.request!.sq
    expect(sim.answerRequest()).toBe(true); sim.powerReadyAt.arty = 0; sim.cp = STATS.commandPoints.max
    run(sim, STATS.requests.gap - STATS.requests.check - 0.5)
    expect(sim.request).toBeNull()
    run(sim, STATS.requests.check + 1)
    expect(sim.request?.sq).not.toBe(first) // the other squad gets its turn
    trouble.delete(sim.request!.sq); sim.answerRequest(); sim.powerReadyAt.arty = 0; sim.powerReadyAt.smoke = 0; sim.cp = STATS.commandPoints.max
    run(sim, STATS.requests.squadGap - STATS.requests.gap - STATS.requests.check - 1)
    expect(sim.request).toBeNull()
    run(sim, STATS.requests.check + 2)
    expect(sim.request?.sq).toBe(first)
  })
})
