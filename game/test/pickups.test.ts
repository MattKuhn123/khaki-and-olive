// Crates the enemy leaves behind (src/sim/pickups.ts): surviving a fight badly hurt pays off, because
// what the enemy drops patches the squad up.
import { describe, expect, it } from 'vitest'
import { STATS } from '../src/data/stats'
import { dropPickup } from '../src/sim/pickups'
import type { Sim } from '../src/sim/sim'
import type { PickupKind, Squad } from '../src/sim/types'
import { arena, place, run } from './helpers'

const P = STATS.pickups
const wipe = (sim: Sim, sq: Squad) => { for (const m of sq.members) sim.kill(m, 'melt') }
const crate = (sim: Sim, x: number, y: number, k: PickupKind = 'health') => sim.pickups.push({ k, x, y, t0: sim.t, until: sim.t + STATS.pickups.life })
const strength = (sq: Squad) => sq.members.reduce((n, m) => n + (m.alive ? m.hp : 0), 0)
const full = (sq: Squad) => sq.kinds.reduce((n, k) => n + STATS.units[k].hp, 0)
/** Lose all but the first man, and long enough ago that the game has forgotten the dead. */
const loneSurvivor = (sim: Sim, sq: Squad) => { for (const m of sq.members.slice(1)) sim.kill(m, 'melt'); run(sim, 2); expect(sq.members.length).toBe(1) }

describe('Crates the enemy leaves behind', () => {
  it(`one in every ${P.everyVehicle} enemy tanks and trucks destroyed drops one; your own tank never does`, () => {
    const sim = arena(), n = STATS.pickups.everyVehicle
    for (let i = 1; i <= Math.max(1, n) * 2; i++) {
      wipe(sim, place(sim, 'olive', ['tank'], 450, 200))
      expect(sim.pickups.length).toBe(n ? Math.floor(i / n) : 0)
    }
    const had = sim.pickups.length
    wipe(sim, place(sim, 'khaki', ['tank'], 450, 400))
    expect(sim.pickups.length).toBe(had)
    sim.vehiclesDown = n - 1
    sim.sendTransport(300, ['rifle', 'rifle'], 'Truck'); run(sim, 0.1)
    const tr = sim.transports[0]; tr.y = 50
    sim.explode(tr.x, tr.y, 60, 5000, null, 1, 'khaki')
    expect(sim.pickups.length).toBe(had + (n ? 1 : 0))
  })
  it('set to 0, squads or vehicles never drop any', () => {
    const was = { ...STATS.pickups }
    try {
      STATS.pickups.every = STATS.pickups.everyVehicle = 0
      const sim = arena()
      for (let i = 0; i < 4; i++) { wipe(sim, place(sim, 'olive', ['tank'], 450, 200)); wipe(sim, place(sim, 'olive', ['rifle'], 450, 200)) }
      expect(sim.pickups.length).toBe(0)
    } finally { Object.assign(STATS.pickups, was) }
  })
  it(`one in every ${P.every} enemy squads wiped out drops one, and only once its last man is down`, () => {
    const sim = arena()
    for (let i = 1; i <= Math.max(1, STATS.pickups.every) * 2; i++) {
      const sq = place(sim, 'olive', ['rifle', 'rifle'], 450, 200), before = sim.pickups.length
      sim.kill(sq.members[0], 'melt'); expect(sim.pickups.length).toBe(before)
      sim.kill(sq.members[1], 'melt'); expect(sim.pickups.length).toBe(STATS.pickups.every ? Math.floor(i / STATS.pickups.every) : 0)
    }
  })
  it(`gives back ${P.share * 100}% of the squad's full strength: wounds first, then missing men`, () => {
    for (const kinds of [['rifle', 'rifle', 'rifle', 'rifle', 'rifle', 'rifle'], ['mg', 'mg'], ['tank']] as const) {
      const sim = arena(), sq = place(sim, 'khaki', [...kinds], 300, 420)
      loneSurvivor(sim, sq)
      const lone = sq.members[0], gain = STATS.pickups.share * full(sq); lone.hp = 5
      crate(sim, lone.x, lone.y); run(sim, 0.05)
      expect(sim.pickups.length).toBe(0)
      expect(strength(sq)).toBeCloseTo(5 + gain, 3)
      expect(lone.hp).toBeCloseTo(Math.min(lone.maxHp, 5 + gain), 3)
      expect(sq.members.length).toBeLessThanOrEqual(kinds.length)
    }
  })
  it('men who come back fight on with the squad, and enough crates make it whole again, never more', () => {
    const sim = arena(), sq = place(sim, 'khaki', ['rifle', 'rifle', 'rifle', 'rifle'], 300, 420)
    loneSurvivor(sim, sq)
    sim.issue(sq, 'defend', 300, 300, true)
    for (let i = 0; i < Math.ceil(1 / STATS.pickups.share) + 1; i++) { const m = sq.members.find(q => q.alive)!; crate(sim, m.x, m.y); run(sim, 0.05) }
    expect(sq.members.length).toBe(4)
    expect(sq.members.every(m => m.alive && sim.units.includes(m) && m.squad === sq)).toBe(true)
    expect(strength(sq)).toBeCloseTo(full(sq), 3)
    run(sim, 20)
    for (const m of sq.members) expect(Math.hypot(m.x - 300, m.y - 300)).toBeLessThan(130)
  })
  it('a squad at full strength, an ally or the enemy leaves it where it is', () => {
    const sim = arena(), sq = place(sim, 'khaki', ['rifle', 'rifle'], 300, 420)
    const ally = place(sim, 'khaki', ['rifle', 'rifle'], 300, 440); ally.role = 'ally'; ally.members[0].hp = 10
    crate(sim, 300, 430); run(sim, 0.5)
    expect(sim.pickups.length).toBe(1)
    sq.members[0].hp -= 10; run(sim, 0.05)
    expect(sim.pickups.length).toBe(0)
  })
  it(`it takes a man within ${P.reach} px, and an untouched crate is gone after ${P.life} s`, () => {
    const sim = arena(), sq = place(sim, 'khaki', ['rifle'], 300, 420); sq.members[0].hp = 10
    crate(sim, 300, 420 - STATS.pickups.reach - 5); run(sim, 0.05) // too soon for him to have run over
    expect(sim.pickups.length).toBe(1)
    sim.pickups = []; crate(sim, 700, 100)
    run(sim, STATS.pickups.life - 1); expect(sim.pickups.length).toBe(1)
    run(sim, 1.5); expect(sim.pickups.length).toBe(0)
  })
  it(`a squad with nobody to shoot at sends a man for one within ${P.fetch} px, and he goes back to his place`, () => {
    const sim = arena(), sq = place(sim, 'khaki', ['rifle', 'rifle'], 450, 420)
    sim.spotOrder(sq, 450, 420, STATS.spot.minRadius); run(sim, 6)
    const m = sq.members[0], home = { x: m.x, y: m.y }; m.hp = 10
    crate(sim, home.x, home.y - STATS.pickups.fetch - 30); run(sim, 3)
    expect(sim.pickups.length).toBe(1)
    sim.pickups = []; crate(sim, home.x, home.y - STATS.pickups.fetch + 10); run(sim, 8)
    expect(sim.pickups.length).toBe(0); expect(m.hp).toBeGreaterThan(10)
    run(sim, 8)
    for (const q of sq.members) expect(Math.hypot(q.x - home.x, q.y - home.y)).toBeLessThan(60)
  })
  it(`one in every ${P.cpEvery} crates holds command points, but only where a power costs them`, () => {
    for (const [powers, some] of [[['uav', 'arty'], true], [['uav', 'smoke'], false], [[], false]] as const) {
      const sim = arena(); sim.powers = [...powers]
      const n = STATS.pickups.cpEvery, kinds = Array.from({ length: Math.max(1, n) * 2 }, () => { dropPickup(sim, 450, 200); return sim.pickups.at(-1)!.k })
      kinds.forEach((k, i) => expect(k).toBe(some && n && (i + 1) % n === 0 ? 'cp' : 'health'))
    }
  })
  it(`a crate of points gives ${P.cp}, to any squad, hurt or not; full up at ${STATS.commandPoints.max}, it stays where it is`, () => {
    const sim = arena(); place(sim, 'khaki', ['rifle', 'rifle'], 300, 420)
    sim.cp = 0; crate(sim, 300, 420, 'cp'); run(sim, 0.05)
    expect(sim.cp).toBe(Math.min(STATS.commandPoints.max, STATS.pickups.cp)); expect(sim.pickups.length).toBe(0)
    sim.cp = STATS.commandPoints.max; crate(sim, 300, 420, 'cp'); run(sim, 1)
    expect(sim.pickups.length).toBe(1)
  })
})
