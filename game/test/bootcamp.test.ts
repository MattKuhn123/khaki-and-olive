// Boot camp: the tutorial. Command walks the player through one drill at a time on the Sandbox
// ground, and each drill waits until the player has done it. These rules play it the way a
// player would: same orders, same buttons.
import { describe, expect, it } from 'vitest'
import { BOOT_SPOTS, BOOT_STEPS, bootcamp } from '../src/missions/bootcamp'
import { centroid, DT, Sim } from '../src/sim/sim'
import type { Squad } from '../src/sim/types'
import { STATS } from '../src/data/stats'

const boot = () => new Sim(bootcamp, { seed: 7, events: false })
const step = (sim: Sim) => sim.ms.step
/** Run until the drill moves on to `next` (or `secs` pass). */
let seen: string[] = []
function until(sim: Sim, next: string, secs = 120, each?: () => void) {
  for (let t = 0; t < secs && step(sim) !== next && !sim.over; t += DT) { sim.tick(DT); each?.(); if (step(sim) && step(sim) !== seen[seen.length - 1]) seen.push(step(sim)) }
  return step(sim)
}
const mine = (sim: Sim) => sim.squads.filter(q => q.side === 'khaki' && sim.aliveOf(q).length)
const sec = (sim: Sim, p: { x: number; y: number }) => sim.sectorOf(p)
/** Everyone still standing goes in on the drill's target sector (what a stuck player would do). */
const allAttack = (sim: Sim, p: { x: number; y: number }) => { for (const q of mine(sim)) sim.sectorOrder(q, 'attack', sec(sim, p), true) }

/** A player who does what Command says, step by step. */
function playThrough(sim: Sim) {
  expect(until(sim, 'attack', 5)).toBe('attack')
  sim.sectorOrder(mine(sim)[0], 'attack', sec(sim, BOOT_SPOTS.attack[1]))
  expect(until(sim, 'rifles')).toBe('rifles')
  until(sim, 'rifles', STATS.riflemen.firstReady); sim.tick(DT)
  for (let i = 0; i < 2000 && !sim.callRifles(); i++) sim.tick(DT)
  expect(until(sim, 'tank', 10)).toBe('tank')
  const baz = sim.callSpecial('bazooka')!
  sim.sectorOrder(baz, 'attack', sec(sim, BOOT_SPOTS.tank))
  expect(until(sim, 'engineer', 150, () => { if (sim.t % 20 < DT) allAttack(sim, BOOT_SPOTS.tank) })).toBe('engineer')
  for (let i = 0; i < 2000 && !sim.specialReady('engineer'); i++) sim.tick(DT)
  const eng = sim.callSpecial('engineer')!
  sim.orderJob(eng, sim.jobs.find(j => j.k === 'gate')!)
  expect(until(sim, 'nest', 90)).toBe('nest')
  expect(sim.jobs.find(j => j.k === 'gate')!.done).toBe(true)
  const n = centroid(BOOT_SPOTS.nest)
  expect(sim.callPower('napalm', { x: n.x - 40, y: n.y }, { x: n.x + 60, y: n.y })).toBe(true)
  expect(until(sim, 'flare', 150, () => { if (sim.t % 20 < DT) allAttack(sim, n) })).toBe('flare')
  expect(sim.request?.k).toBe('arty')
  expect(sim.answerRequest()).toBe(true)
  expect(until(sim, 'air', 20)).toBe('air')
  const a = BOOT_SPOTS.air
  expect(sim.callPower('air', a[0], a[a.length - 1])).toBe(true)
  expect(until(sim, 'defend', 30)).toBe('defend')
  const q = mine(sim)[0]; sim.sectorOrder(q, 'defend', sec(sim, centroid(sim.aliveOf(q))))
  expect(until(sim, 'fallback', 90)).toBe('fallback')
  // the last drill: fall back a special; it's done once they make it home and back into reserve
  const sp = mine(sim).find(q => q.role === 'special')!, left = sim.specials[sp.special!].left
  sim.issue(sp, 'fallback', 0, 0)
  expect(until(sim, 'done', 90)).toBe('done')
  expect(sim.specials[sp.special!].left).toBe(left + 1)
}

describe('Boot camp: the tutorial', () => {
  it('each drill waits for the player: nothing happens until the order is given', () => {
    const sim = boot()
    until(sim, 'attack', 5)
    for (let t = 0; t < 60; t += DT) sim.tick(DT)
    expect(step(sim)).toBe('attack')
  })
  it(`a player who does as Command says gets through all ${BOOT_STEPS.length} drills in order (${BOOT_STEPS.join(', ')}) and wins`, () => {
    const sim = boot(); seen = []; playThrough(sim)
    expect(seen).toEqual([...BOOT_STEPS, 'done'])
    for (let t = 0; t < 10 && !sim.over; t += DT) sim.tick(DT)
    expect(sim.over?.result).toBe('win')
  })
  it('the coach points at the right button: Rifles 1 first, then the sector to attack', () => {
    const sim = boot(); until(sim, 'attack', 5)
    const alpha = mine(sim)[0] as Squad
    expect(bootcamp.coach!(sim, { picked: null, armed: null })?.el).toBe(`sq-${alpha.num}`)
    expect(bootcamp.coach!(sim, { picked: alpha, armed: null })?.at).toBeTruthy()
  })
  it('no surprise flares: the only flare is the drill\'s own', () => {
    const sim = boot(); until(sim, 'attack', 5)
    sim.cp = STATS.commandPoints.max
    for (let t = 0; t < 60; t += DT) { sim.tick(DT); expect(sim.request).toBeNull() }
  })
  it('it cannot be lost, and it has no quartermaster: the powers it teaches are issued', () => {
    const sim = boot()
    for (const u of sim.units) if (u.side === 'khaki') sim.kill(u, 'burst')
    for (let t = 0; t < 30; t += DT) sim.tick(DT)
    expect(sim.over).toBeNull()
    expect(sim.powers).toEqual(['arty', 'napalm', 'air'])
  })
})
