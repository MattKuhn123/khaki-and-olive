// Boot camp: the tutorial. Command walks the player through one drill at a time, and each drill
// waits until the player has done it. These rules play it the way a player would: same orders,
// same buttons. They play the frozen boot camp on the test range (test/test-range.ts), so
// rewording or moving drills in the map lab never breaks them.
import { afterEach, describe, expect, it } from 'vitest'
import { BOOT_KINDS, BOOT_STEPS, bootFrom } from '../src/missions/bootcamp'
import { RANGE, rangeBootcamp } from './test-range'
import { MAPS, type BootDrill } from '../src/data/maps'
import { centroid, DT, Sim } from '../src/sim/sim'
import type { Squad } from '../src/sim/types'
import { STATS } from '../src/data/stats'

const keep = JSON.parse(JSON.stringify(RANGE.bootcamp))
afterEach(() => { RANGE.bootcamp = JSON.parse(JSON.stringify(keep)); bootFrom.drill = 0 })
const boot = () => new Sim(rangeBootcamp, { seed: 7, events: false })
const step = (sim: Sim) => sim.ms.step
const drills = () => RANGE.bootcamp.drills
const spot = (d: BootDrill) => centroid(d.men)
/** Run until the drill moves on to `next` (or `secs` pass). */
let seen: string[] = []
function until(sim: Sim, next: string, secs = 120, each?: () => void) {
  for (let t = 0; t < secs && step(sim) !== next && !sim.over; t += DT) { sim.tick(DT); each?.(); if (step(sim) && step(sim) !== seen[seen.length - 1]) seen.push(step(sim)) }
  return step(sim)
}
/** Run while drill number `di` is still the one going (or `secs` pass). */
function past(sim: Sim, di: number, secs = 150, each?: () => void) {
  for (let t = 0; t < secs && sim.ms.di === di && step(sim) !== 'done' && !sim.over; t += DT) { sim.tick(DT); each?.(); if (step(sim) && step(sim) !== seen[seen.length - 1]) seen.push(step(sim)) }
  return sim.ms.di !== di || step(sim) === 'done'
}
const mine = (sim: Sim) => sim.squads.filter(q => q.side === 'khaki' && sim.aliveOf(q).length)
const sec = (sim: Sim, p: { x: number; y: number }) => sim.sectorOf(p)
/** Everyone still standing goes in on the drill's target sector (what a stuck player would do). */
const allAttack = (sim: Sim, p: { x: number; y: number }) => { for (const q of mine(sim)) sim.sectorOrder(q, 'attack', sec(sim, p), true) }
/** Make room for a call-in the way a player would: with the field full, fall back a special (back home, it frees its slot). */
const room = (sim: Sim) => { const q = sim.fieldFull() && mine(sim).find(q => q.role === 'special' && q.order.type !== 'fallback'); if (q) sim.issue(q, 'fallback', 0, 0) }
const wait = (sim: Sim, ok: () => boolean) => { for (let i = 0; i < 6 * 60 * 60 && !ok(); i++) sim.tick(DT) } // however long the cooldown is

/** A player who does what Command says, drill by drill, in whatever order RANGE.bootcamp lists them. */
function playThrough(sim: Sim) {
  drills().forEach((d, di) => {
    expect(until(sim, d.k, 30)).toBe(d.k)
    expect(sim.ms.di).toBe(di)
    const every20 = (f: () => void) => () => { if (sim.t % 20 < DT) f() }
    let each: (() => void) | undefined
    switch (d.k) {
      case 'attack': sim.sectorOrder(mine(sim)[0], 'attack', sec(sim, spot(d))); each = every20(() => allAttack(sim, spot(d))); break
      case 'rifles': sim.tick(DT); wait(sim, () => sim.riflesReady()); expect(sim.callRifles()).toBeTruthy(); break
      case 'tank': { wait(sim, () => (room(sim), sim.specialReady('bazooka') && !sim.fieldFull())); const baz = sim.callSpecial('bazooka')!; sim.sectorOrder(baz, 'attack', sec(sim, spot(d))); each = every20(() => allAttack(sim, spot(d))); break }
      case 'engineer': { wait(sim, () => (room(sim), sim.specialReady('engineer') && !sim.fieldFull())); const eng = sim.callSpecial('engineer')!; sim.orderJob(eng, sim.jobs.find(j => j.k === 'gate')!); break }
      case 'nest': { const n = spot(d); expect(sim.callPower('napalm', { x: n.x - 40, y: n.y }, { x: n.x + 60, y: n.y })).toBe(true); each = every20(() => allAttack(sim, n)); break }
      case 'flare': expect(sim.request?.k).toBe('arty'); expect(sim.answerRequest()).toBe(true); break
      case 'air': expect(sim.callPower('air', d.men[0], d.men[d.men.length - 1])).toBe(true); break
      case 'defend': { const q = mine(sim)[0]; sim.sectorOrder(q, 'defend', sec(sim, centroid(sim.aliveOf(q)))); break }
      case 'fallback': {
        // with a special out, it's done once they make it home and back into reserve
        const sp = mine(sim).find(q => q.role === 'special')
        if (sp) { const left = sim.specials[sp.special!].left; sim.issue(sp, 'fallback', 0, 0); expect(past(sim, di)).toBe(true); expect(sim.specials[sp.special!].left).toBe(left + 1) }
        else sim.issue(mine(sim)[0], 'fallback', 0, 0)
        break
      }
    }
    expect(past(sim, di, 150, each)).toBe(true)
    if (d.k === 'engineer') expect(sim.jobs.find(j => j.k === 'gate')!.done).toBe(true)
  })
  expect(until(sim, 'done', 30)).toBe('done')
}

describe('Boot camp: the tutorial', () => {
  it('each drill waits for the player: nothing happens until the order is given', () => {
    const sim = boot()
    until(sim, 'attack', 5)
    for (let t = 0; t < 60; t += DT) sim.tick(DT)
    expect(step(sim)).toBe('attack')
  })
  it(`a player who does as Command says gets through all ${BOOT_STEPS.length} drills in order (${BOOT_STEPS.join(', ')}) and wins`, () => {
    expect(drills().map(d => d.k)).toEqual(BOOT_STEPS)
    const sim = boot(); seen = []; playThrough(sim)
    expect(seen).toEqual([...BOOT_STEPS, 'done'])
    for (let t = 0; t < 10 && !sim.over; t += DT) sim.tick(DT)
    expect(sim.over?.result).toBe('win')
  })
  it('the coach points at the right button: Rifles 1 first, then the sector to attack', () => {
    const sim = boot(); until(sim, 'attack', 5)
    const alpha = mine(sim)[0] as Squad
    expect(rangeBootcamp.coach!(sim, { picked: null, armed: null })?.el).toBe(`sq-${alpha.num}`)
    expect(rangeBootcamp.coach!(sim, { picked: alpha, armed: null })?.at).toBeTruthy()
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

// Everything a player sees or reads in boot camp is data in MAPS.bootcamp (src/data/maps.ts; the tests use the copy in RANGE.bootcamp), so
// it can be changed by hand in the map lab: the ground, the order, each drill's olive, every line.
describe('Boot camp is made of data the map lab edits', () => {
  it('the drills run in the order the data lists them: put Defend first and it comes first', () => {
    const D = drills(), i = D.findIndex(d => d.k === 'defend')
    RANGE.bootcamp.drills = [D[i], ...D.filter((_, k) => k !== i)]
    const sim = boot(); seen = []; playThrough(sim)
    expect(seen).toEqual([...RANGE.bootcamp.drills.map(d => d.k), 'done'])
  })
  it('a drill taken out of the list is skipped, and the drill counter counts what is left', () => {
    RANGE.bootcamp.drills = drills().filter(d => d.k === 'attack' || d.k === 'defend')
    const sim = boot(); seen = []; playThrough(sim)
    expect(seen).toEqual(['attack', 'defend', 'done'])
    expect(rangeBootcamp.hud(sim)[0].text).toBe('Drill 2 of 2')
  })
  it("Command says the drill's own lines, with {sector} filled in where its olive stand", () => {
    const D = drills()[0]
    D.say = 'Hey you lot, go clear {sector}.'; D.men = [{ k: 'mg', x: 200, y: 450 }]
    const sim = boot(), heard: string[] = []
    const was = sim.alert.bind(sim); (sim as any).alert = (who: string, text: string, ...r: any[]) => { heard.push(text); return (was as any)(who, text, ...r) }
    until(sim, 'attack', 5)
    expect(heard).toContain('Hey you lot, go clear A2.')
    expect(sim.units.filter(u => u.side === 'olive' && u.alive).map(u => u.kind)).toEqual(['mg'])
  })
  it("the radio strip's hints are the drill's own tips, with {Tap} and {Hold} left for the screen to fill in", () => {
    drills()[0].tips.pick = '{Tap} the first card, rookie.'
    const sim = boot(); until(sim, 'attack', 5)
    expect(rangeBootcamp.coach!(sim, { picked: null, armed: null })?.text).toBe('{Tap} the first card, rookie.')
  })
  it('a drill marked dug in starts with its olive already in their foxholes', () => {
    bootFrom.drill = drills().findIndex(d => d.k === 'nest')
    const sim = boot(); until(sim, 'nest', 5)
    expect(sim.squadDugIn(sim.ms.foe)).toBe(true)
  })
  it('"Play from this drill" starts boot camp at that drill', () => {
    bootFrom.drill = drills().findIndex(d => d.k === 'air')
    const sim = boot(); seen = []
    expect(until(sim, 'air', 5)).toBe('air')
    expect(seen).toEqual(['air'])
  })
  it('the engineer drill needs a gate on the map; with none it is skipped', () => {
    RANGE.bootcamp.obstacles = RANGE.bootcamp.obstacles.filter(o => o.k !== 'gate')
    bootFrom.drill = drills().findIndex(d => d.k === 'engineer')
    const sim = boot()
    expect(until(sim, 'nest', 10)).toBe('nest')
  })
  it('every drill has a hint for each moment the lab names, and no others', () => {
    for (const d of [...drills(), ...MAPS.bootcamp.drills]) expect(Object.keys(d.tips).sort()).toEqual(Object.keys(BOOT_KINDS[d.k].tips).sort()) // the test range's and the game's
  })
  it("boot camp has its own copy of the ground: moving Sandbox's rocks leaves boot camp alone", () => {
    const before = JSON.stringify(rangeBootcamp.obstacles)
    RANGE.sandbox.obstacles[0].x += 100
    expect(JSON.stringify(rangeBootcamp.obstacles)).toBe(before)
    RANGE.sandbox.obstacles[0].x -= 100
  })
})
