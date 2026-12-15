// Operation Frostbite and the mission building blocks it introduced: triggers, convoys, a bridge olive
// sappers come for, the convoy's detour road, snow. Frostbite is a map like any other (since 2026-12-08):
// these play the map rules (src/missions/custom.ts) on the frozen Frostbite ground of the test range.
import { describe, expect, it } from 'vitest'
import { rowOf, STATS } from '../src/data/stats'
import { runBotGame } from '../src/bot/bot'
import { Convoy, route } from '../src/missions/convoy'
import { RANGE, rangeFrostbite as frostbite } from './test-range'
import { sectorName } from '../src/sim/sectors'
import { reportData } from '../src/sim/report'
import { Script } from '../src/missions/triggers'
import { Sim } from '../src/sim/sim'
import type { Unit } from '../src/sim/types'
import { arena, place, run } from './helpers'

const F = RANGE.frost
/** The bridge sappers come for, the ford on the detour road, the convoy road, and how many trucks must arrive. */
const BRIDGE = F.crossings.find(c => c.sappers)!, FORD = F.crossings.find(c => c.k === 'ford')!
const ROAD = F.lines.filter(l => l.k === 'road')[F.goal.road].pts, CONVOY_NEED = F.goal.need
/** The bridge as the sim has it. */
const span = (sim: Sim) => sim.ms.spans[0]
/** Frostbite with no olive on the map, no olive script (waves, sappers, mortars) and no rifle squads,
 *  so only what a test adds happens. */
function quiet() {
  const sim = new Sim(frostbite, { seed: 5, noRifles: true, noAuto: true })
  for (const u of sim.units) if (u.side === 'olive') sim.kill(u, 'melt')
  sim.script = new Script()
  return sim
}
const convoy = (sim: Sim): Convoy => sim.ms.convoy
const truckOf = (sim: Sim, u: Unit) => convoy(sim).trucks.find(t => t.u === u)!
/** A khaki squad next to the lead truck, escorting it. */
const escort = (sim: Sim) => { const l = convoy(sim).lead()!, sq = place(sim, 'khaki', ['rifle', 'rifle'], l.x + 30, l.y - 30); sim.command(sq, l.x, l.y, l); return sq }

describe('Mission triggers: the building blocks every mission script is made of', () => {
  it('after: fires once, that many seconds into the mission', () => {
    const sim = arena(); let n = 0
    sim.script.after(5, () => { n++ })
    run(sim, 4.9); expect(n).toBe(0)
    run(sim, 10); expect(n).toBe(1)
  })
  it('every: repeats on its gap, can speed up as it goes, and stops when told', () => {
    const sim = arena(), at: number[] = []
    sim.script.every(n => 10 - n * 2, s => { at.push(Math.round(s.t)) }, { from: 10, until: () => at.length >= 3 })
    run(sim, 60)
    expect(at).toEqual([10, 18, 24])
  })
  it('onCapture: fires the first time a side takes a point, and only then', () => {
    const sim = arena({ points: [{ id: 'hill', name: 'Hill', x: 450, y: 300, r: 60, owner: 'olive' }] }); let n = 0
    sim.script.onCapture('hill', 'khaki', () => { n++ })
    const sq = place(sim, 'khaki', ['rifle', 'rifle', 'rifle'], 430, 300)
    run(sim, 70); expect(sim.point('hill').owner).toBe('khaki'); expect(n).toBe(1)
    for (const m of sq.members) sim.kill(m, 'melt')
    place(sim, 'olive', ['rifle', 'rifle', 'rifle'], 430, 300); run(sim, 70)
    place(sim, 'khaki', ['rifle', 'rifle', 'rifle'], 430, 280); run(sim, 1)
    expect(n).toBe(1)
  })
  it('when: fires once, the first moment its condition is true (e.g. "the convoy reached the bridge")', () => {
    const sim = quiet(); escort(sim); let at = 0
    sim.script.when(s => convoy(s).reached(BRIDGE, 60), s => { at = s.t })
    for (let i = 0; i < 15 * 60 * 60 && !at; i++) sim.tick() // however fast the trucks drive
    expect(at).toBeGreaterThan(0)
  })
})

describe('Operation Frostbite: the convoy', () => {
  it(`four trucks, ${STATS.convoy.gap} px apart, and at least ${CONVOY_NEED} must reach the outpost`, () => {
    const sim = quiet(), T = convoy(sim).trucks
    expect(T.length).toBe(4)
    for (let i = 1; i < 4; i++) expect(T[i - 1].s - T[i].s).toBe(STATS.convoy.gap)
    for (const t of convoy(sim).trucks.slice(0, 4 - CONVOY_NEED)) sim.kill(t.u, 'burst')
    expect(frostbite.checkEnd(sim)).toBeNull()
    sim.kill(convoy(sim).trucks[3].u, 'burst')
    expect(frostbite.checkEnd(sim)).toBe('lose')
  })
  it(`each truck has ${STATS.convoy.hp} hit points and sees ${STATS.convoy.sight} px; it is a big target (x${STATS.convoy.profile} to hit, ${STATS.convoy.size} px wide)`, () => {
    const sim = quiet(), u = convoy(sim).lead()!
    expect(u.maxHp).toBe(STATS.convoy.hp); expect(sim.sightOf(u)).toBe(STATS.convoy.sight)
    expect(rowOf('truck').profile).toBe(STATS.convoy.profile); expect(rowOf('truck').size).toBe(STATS.convoy.size)
  })
  it(`trucks soak up bullets: they take ${STATS.convoy.bulletDamage * 100}% of bullet damage, but blasts and flames in full`, () => {
    const sim = quiet(), [a, b] = convoy(sim).trucks.map(t => t.u)
    sim.damage(a, 100, 'melt', null); sim.damage(b, 100, 'burst', null)
    expect(a.maxHp - a.hp).toBeCloseTo(100 * STATS.convoy.bulletDamage, 6); expect(b.maxHp - b.hp).toBe(100)
  })
  it(`the trucks wait until a khaki squad is within ${STATS.convoy.escortRange} px of the lead truck`, () => {
    const sim = quiet(), lead = convoy(sim).lead()!, s0 = truckOf(sim, lead).s
    run(sim, 10)
    expect(convoy(sim).why).toBe('escort'); expect(truckOf(sim, lead).s).toBe(s0)
  })
  it(`with an escort they drive themselves along the road at ${STATS.convoy.speed} px a second`, () => {
    const sim = quiet(), lead = convoy(sim).lead()!; escort(sim)
    run(sim, 1); const s0 = truckOf(sim, lead).s
    run(sim, 5)
    expect(truckOf(sim, lead).s - s0).toBeCloseTo(STATS.convoy.speed * 5, 0)
  })
  it(`they halt while any olive soldier is seen within ${STATS.convoy.contactRange} px of a truck`, () => {
    const sim = quiet(); escort(sim); run(sim, 1)
    const t = convoy(sim).trucks[3].u
    place(sim, 'olive', ['rifle'], t.x + STATS.convoy.contactRange - 30, t.y)
    run(sim, 1)
    expect(convoy(sim).why).toBe('contact')
  })
  it(`at the end of the road they stop ${STATS.convoy.outpostStop} px short while the outpost is olive, and roll in once it is khaki`, () => {
    const sim = quiet(), lead = convoy(sim).lead()!, t = truckOf(sim, lead)
    t.s = t.route.len - STATS.convoy.outpostStop - 40; convoy(sim).settle()
    escort(sim)
    run(sim, 40)
    expect(convoy(sim).why).toBe('outpost'); expect(t.s).toBeCloseTo(t.route.len - STATS.convoy.outpostStop, 0)
    const op = sim.point('outpost'); op.owner = 'khaki'; op.prog = 100
    run(sim, 2)
    expect(t.s).toBeGreaterThan(t.route.len - STATS.convoy.outpostStop + 1)
  })
  it('press a truck and the squad escorts it', () => {
    const sim = quiet(), sq = place(sim, 'khaki', ['rifle', 'rifle'], 400, 800), lead = convoy(sim).lead()!
    sim.command(sq, lead.x, lead.y, lead)
    expect(sq.order.type).toBe('escort'); expect(sq.order.target).toBe(lead)
  })
  it('the lead truck is a command post: fresh squads can join the convoy on the road', () => {
    const sim = quiet(), lead = convoy(sim).lead()!
    const cp = sim.commandPosts().find(c => c.id === 'convoy')!
    expect(Math.hypot(cp.x - lead.x, cp.y - lead.y)).toBeLessThan(30)
    sim.slots.push({ id: 'rifles', start: false })
    run(sim, STATS.riflemen.firstReady)
    const sq = sim.callRifles(lead)!
    expect(Math.hypot(sq.members[0].x - lead.x, sq.members[0].y - lead.y)).toBeLessThan(70)
  })
  it('trucks are not soldiers: they never count toward taking a point', () => {
    const sim = arena({ points: [{ id: 'dest', name: 'Dest', x: 450, y: 300, r: 80, owner: 'olive' }] })
    new Convoy(sim, route([{ x: 400, y: 300 }, { x: 500, y: 300 }]), 1, 'dest', [{ x: 450, y: 300 }], 50)
    run(sim, 30)
    expect(sim.point('dest').owner).toBe('olive')
  })
  it(`olive bazookas go for the trucks: they pick a truck over a man up to ${STATS.convoy.bazookaPull} px closer`, () => {
    const sim = arena({ points: [{ id: 'dest', name: 'Dest', x: 800, y: 100, r: 50, owner: 'olive' }] })
    const cv = new Convoy(sim, route([{ x: 450, y: 450 }, { x: 460, y: 450 }]), 1, 'dest', [{ x: 800, y: 100 }], 5)
    place(sim, 'khaki', ['rifle'], 550, 280) // 100 px from the bazooka; the truck is 170 px away
    const baz = place(sim, 'olive', ['bazooka'], 450, 280).members[0]
    run(sim, 0.5)
    expect((sim as any).pickTarget(baz)).toBe(cv.trucks[0].u)
  })
  it('win: enough trucks are in, the outpost is khaki, and no olive is left near it', () => {
    const sim = quiet(), op = sim.point('outpost')
    op.owner = 'khaki'; op.prog = 100
    for (const t of convoy(sim).trucks.slice(0, CONVOY_NEED)) { t.s = t.route.len; t.arrived = true }
    for (const t of convoy(sim).trucks.slice(CONVOY_NEED)) sim.kill(t.u, 'burst')
    expect(frostbite.checkEnd(sim)).toBe('win')
  })
  it('the report card gives Full convoy for all four trucks in, and Bridge holds for a win with the bridge up', () => {
    const sim = quiet()
    for (const t of convoy(sim).trucks) { t.s = t.route.len; t.arrived = true }
    sim.end('win')
    const r = reportData(sim).ribbons
    expect(r.find(x => x.id === 'convoy')!.on).toBe(true); expect(r.find(x => x.id === 'bridge')!.on).toBe(true)
  })
})

describe('Operation Frostbite: the bridge', () => {
  it(`explosions near the bridge chip at its ${STATS.bridge.hp} hit points until it goes`, () => {
    const sim = quiet()
    sim.explode(BRIDGE.x, BRIDGE.y, 44, 130, null, 0.5, 'olive')
    expect(span(sim).hp).toBeLessThan(STATS.bridge.hp)
    for (let i = 0; i < 30 && !span(sim).blown; i++) sim.explode(BRIDGE.x, BRIDGE.y, 44, 130, null, 0.5, 'khaki')
    expect(span(sim).blown).toBe(true)
  })
  it(`an olive soldier within ${STATS.bridge.reach} px of the bridge, with no khaki within ${STATS.bridge.guard} px, blows it after ${STATS.bridge.charge} s`, () => {
    const sim = quiet()
    place(sim, 'olive', ['rifle'], BRIDGE.x, BRIDGE.y)
    run(sim, STATS.bridge.charge - 1); expect(span(sim).blown).toBe(false)
    run(sim, 2); expect(span(sim).blown).toBe(true)
  })
  it('one khaki man guarding the bridge stops the sappers', () => {
    const sim = quiet()
    const sap = place(sim, 'olive', ['rifle'], BRIDGE.x, BRIDGE.y).members[0]
    const g = place(sim, 'khaki', ['rifle'], BRIDGE.x - STATS.bridge.guard + 20, BRIDGE.y).members[0]
    sap.hp = g.hp = 1e9 // keep them both standing
    run(sim, STATS.bridge.charge + 5)
    expect(span(sim).blown).toBe(false)
  })
  it('once it is blown nobody can cross there, and trucks still short of it take the detour road (the slow track by the ford)', () => {
    const sim = quiet(); escort(sim); run(sim, 1)
    sim.explode(BRIDGE.x, BRIDGE.y, 44, 5000, null, 0.5, 'olive')
    expect(span(sim).blown).toBe(true)
    expect(sim.world.pointBlocked(BRIDGE.x, BRIDGE.y)).toBe(true)
    for (const t of convoy(sim).trucks) expect(t.route).toBe(sim.ms.detour)
    expect(sim.ms.detour.slow).toBe(STATS.convoy.trackSpeed)
    expect(Math.min(...sim.ms.detour.pts.map((p: { x: number; y: number }) => Math.hypot(p.x - FORD.x, p.y - FORD.y)))).toBeLessThan(FORD.r + 40)
  })
  it('sapper teams come at the times on the bridge, from the entry it names, and go for it', () => {
    const sim = new Sim(frostbite, { seed: 5, noRifles: true, noAuto: true }), at = BRIDGE.sappers!.at[0], from = F.entries[BRIDGE.sappers!.from]
    // nobody is playing, so the escort is lost around 2 minutes in: keep the clock going past that to reach the sappers' times
    const wait = (secs: number) => { const to = sim.t + secs; while (sim.t < to) { (sim as any).over = null; sim.tick() } }
    wait(at - 0.5); expect(sim.ms.sappers).toBeUndefined()
    wait(1)
    const sq = sim.ms.sappers[0]
    expect(Math.hypot(sq.members[0].x - from.x, sq.members[0].y - from.y)).toBeLessThan(60)
    expect(Math.hypot(sq.order.x - BRIDGE.x, sq.order.y - BRIDGE.y)).toBeLessThan(40)
  })
  it('a ford over a ravine is a rough track down and up: no wading, unlike a ford over a river', () => {
    expect(frostbite.marsh!.fords.length).toBe(0)
  })
})

describe('Operation Frostbite: sectors', () => {
  it('sector lines follow the pass: the bridge is C2, the ford D1, the outpost E1, and each ambush team starts inside one sector', () => {
    const sim = new Sim(frostbite, { seed: 5, noRifles: true, noAuto: true }), at = (p: { x: number; y: number }) => sectorName(sim.sectorOf(p))
    const B = frostbite.bridges!(sim)[0]
    expect(at(BRIDGE)).toBe('C2'); expect(at({ x: B.x1, y: B.y1 })).toBe('C2'); expect(at({ x: B.x2, y: B.y2 })).toBe('C2')
    expect(at(FORD)).toBe('D1')
    const op = sim.point('outpost')
    for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) expect(at({ x: op.x + dx * op.r, y: op.y + dy * op.r })).toBe('E1')
    const teams = sim.squads.filter(q => q.side === 'olive')
    for (const sq of teams) expect(new Set(sq.members.map(at)).size).toBe(1)
    expect(teams.map(q => at(q.members[0])).sort()).toEqual(['B3', 'C2', 'D2', 'D3', 'E1', 'E2'])
  })
})

describe('Snow', () => {
  it('the ground is looks only: on a snow map men and tanks move at the same speed on and off the road', () => {
    const sim = quiet()
    const on = [place(sim, 'khaki', ['rifle'], ROAD[2].x, ROAD[2].y).members[0], place(sim, 'khaki', ['tank'], ROAD[4].x, ROAD[4].y).members[0]]
    const off = place(sim, 'khaki', ['rifle', 'tank'], 200, 300, 40).members
    const v = (u: Unit) => (sim as any).speedOf(u)
    expect(v(off[0])).toBeCloseTo(v(on[0]), 6)
    expect(v(off[1])).toBeCloseTo(v(on[1]), 6)
  })
  it('and a step off the road costs the same as a step on it when men pick a route', () => {
    const sim = quiet(), W = sim.world
    expect(W.cellCost(W.cellOf(200, 300), 'aggressive')).toBeCloseTo(W.cellCost(W.cellOf(ROAD[2].x, ROAD[2].y), 'aggressive'), 6)
  })
})
describe('Whole games', () => {
  // Whether it is easy or hard to win is balance, measured by the balance report, not a rule.
  it('a bot that escorts the trucks and plays the triangle plays Operation Frostbite (on the test range) through to a win or a loss', () => {
    expect(['win', 'lose']).toContain(runBotGame(frostbite, 1000, 'commander').result)
  })
})
