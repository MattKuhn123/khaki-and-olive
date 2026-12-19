// Boot camp: the tutorial. Command walks the player through one drill at a time, and each drill
// waits until the player has done it. These rules play it the way a player would: same orders,
// same buttons. They play the frozen boot camp on the test range (test/test-range.ts), so
// rewording or moving drills in the map lab never breaks them.
import { afterEach, describe, expect, it } from 'vitest'
import { BOOT_KINDS, BOOT_STEPS, bootFrom, bootSaw } from '../src/missions/bootcamp'
import { RANGE, rangeBootcamp } from './test-range'
import { MAPS, type BootDrill } from '../src/data/maps'
import { centroid, DT, Sim } from '../src/sim/sim'
import type { Squad } from '../src/sim/types'
import { STATS } from '../src/data/stats'
import { sectorName } from '../src/sim/sectors'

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
const wait = (sim: Sim, ok: () => boolean) => { for (let i = 0; i < 6 * 60 * 60 && !ok(); i++) sim.tick(DT) } // however long the cooldown is

/** A player who does what Command says, drill by drill, in whatever order RANGE.bootcamp lists them. */
function playThrough(sim: Sim) {
  drills().forEach((d, di) => {
    expect(until(sim, d.k, 30)).toBe(d.k)
    expect(sim.ms.di).toBe(di)
    const every20 = (f: () => void) => () => { if (sim.t % 20 < DT) f() }
    let each: (() => void) | undefined
    switch (d.k) {
      case 'controls': for (const k of ['pan', 'zoom', 'pick', 'unpick'] as const) bootSaw(sim, k); break
      case 'sweep': { bootSaw(sim, 'sweep'); const [a, b] = mine(sim), c = centroid(sim.aliveOf(a)); for (const q of [a, b]) sim.spotOrder(q, c.x + 30, c.y, 80); break }
      case 'type': { bootSaw(sim, 'type'); const r = mine(sim).filter(q => q.role === 'rifle'), c = centroid(sim.aliveOf(r[0])); for (const q of r) sim.spotOrder(q, c.x + 30, c.y, 80); break }
      case 'attack': { const at = spot(d); sim.spotOrder(mine(sim)[0], at.x, at.y, 120) } each = every20(() => allAttack(sim, spot(d))); break
      case 'rifles': sim.tick(DT); expect(sim.riflesOnField()).toBe(3); break
      case 'post': sim.setArrivePost('drillpost'); break
      case 'tank': { const baz = sim.squads.find(q => q.special === 'bazooka')!, at = spot(d); sim.spotOrder(baz, at.x, at.y, 120); each = every20(() => allAttack(sim, spot(d))); break }
      case 'engineer': { const eng = sim.squads.find(q => q.special === 'engineer')!; sim.orderJob(eng, sim.jobs.find(j => j.k === 'gate')!); break }
      case 'nest': { const n = spot(d); expect(sim.callPower('napalm', { x: n.x - 40, y: n.y }, { x: n.x + 60, y: n.y })).toBe(true); each = every20(() => allAttack(sim, n)); break }
      case 'flare': expect(sim.request?.k).toBe('arty'); expect(sim.answerRequest()).toBe(true); break
      case 'air': expect(sim.callPower('air', d.men[0], d.men[d.men.length - 1])).toBe(true); break
      case 'defend': { const q = mine(sim)[0]; const c = centroid(sim.aliveOf(q)); sim.spotOrder(q, c.x, c.y, 80, 0, true); break }
    }
    expect(past(sim, di, 150, each)).toBe(true)
    if (d.k === 'engineer') expect(sim.jobs.find(j => j.k === 'gate')!.done).toBe(true)
  })
  expect(until(sim, 'done', 30)).toBe('done')
}

describe('Boot camp: the tutorial', () => {
  it('each drill waits for the player: nothing happens until the order is given', () => {
    const sim = boot()
    until(sim, 'controls', 5)
    for (let t = 0; t < 60; t += DT) sim.tick(DT)
    expect(step(sim)).toBe('controls')
  })
  it(`a player who does as Command says gets through all ${BOOT_STEPS.length} drills in order (${BOOT_STEPS.join(', ')}) and wins`, () => {
    expect(drills().map(d => d.k)).toEqual(BOOT_STEPS)
    const sim = boot(); seen = []; playThrough(sim)
    expect(seen).toEqual([...BOOT_STEPS, 'done'])
    for (let t = 0; t < 10 && !sim.over; t += DT) sim.tick(DT)
    expect(sim.over?.result).toBe('win')
  })
  it('the coach points at the right button: Rifles 1 first, then the sector to attack', () => {
    bootFrom.drill = drills().findIndex(d => d.k === 'attack')
    const sim = boot(); until(sim, 'attack', 5)
    const alpha = mine(sim)[0] as Squad
    expect(rangeBootcamp.coach!(sim, { picked: null, armed: null })?.el).toBe(`sq-${alpha.num}`)
    expect(rangeBootcamp.coach!(sim, { picked: alpha, armed: null })?.at).toBeTruthy()
  })
  it('"Hold a spot" wants a fresh order: the circle Rifles 1 already holds from the first drill does not count', () => {
    const D = drills(), att = D.find(d => d.k === 'attack')!, def = D.find(d => d.k === 'defend')!
    RANGE.bootcamp.drills = [att, def]
    const sim = boot(); until(sim, 'attack', 5)
    const at = spot(att), q = mine(sim)[0]
    sim.spotOrder(q, at.x, at.y, 120)
    expect(rangeBootcamp.coach!(sim, { picked: q, armed: null })?.text).toBe(att.tips.going.replace('{sector}', sectorName(sim.sectorOf(at))))
    expect(until(sim, 'defend', 120, () => { if (sim.t % 20 < DT) allAttack(sim, at) })).toBe('defend')
    for (let t = 0; t < 10; t += DT) sim.tick(DT)
    expect(step(sim)).toBe('defend') // still waiting, though Rifles 1 stands in its old circle
    expect(rangeBootcamp.coach!(sim, { picked: null, armed: null })?.text).toBe(def.tips.pick)
    const c = centroid(sim.aliveOf(q)); sim.spotOrder(q, c.x + 30, c.y, 80)
    expect(past(sim, 1, 60)).toBe(true)
  })
  it('"Choose where they arrive": the mast becomes a second post, and fresh riflemen come in there only once you tap its tag', () => {
    bootFrom.drill = drills().findIndex(d => d.k === 'post')
    const sim = boot(); until(sim, 'post', 5)
    const cps = sim.commandPosts(), mast = cps.find(c => c.id === 'drillpost')!
    expect(cps.length).toBe(2)
    expect(sim.arrivalPost().id).toBe('rally') // until you pick, they still come to the trucks
    const T = drills().find(d => d.k === 'post')!.tips
    expect(rangeBootcamp.coach!(sim, { picked: null, armed: null })?.text).toBe(T.tap)
    const before = sim.riflesOnField()
    for (let t = 0; t < 10; t += DT) sim.tick(DT)
    expect(step(sim)).toBe('post'); expect(sim.riflesOnField()).toBe(before) // nobody sent yet
    sim.setArrivePost('drillpost')
    expect(rangeBootcamp.coach!(sim, { picked: null, armed: null })?.text).toBe(T.going)
    for (let t = 0; t < 10 && !sim.ms.postSq; t += DT) sim.tick(DT)
    const c = centroid(sim.aliveOf(sim.ms.postSq))
    expect(Math.hypot(c.x - mast.x, c.y - mast.y)).toBeLessThan(80) // they came in at the mast
    expect(past(sim, sim.ms.di, 30)).toBe(true)
  })
  it('bazookas lost to the tank are replaced, so the drill can never get stuck', () => {
    bootFrom.drill = drills().findIndex(d => d.k === 'tank')
    const sim = boot(); until(sim, 'tank', 5)
    const baz = mine(sim).find(q => q.special === 'bazooka')!
    for (const u of sim.aliveOf(baz)) sim.kill(u, 'burst')
    for (let t = 0; t < 8; t += DT) sim.tick(DT)
    expect(mine(sim).some(q => q.special === 'bazooka')).toBe(true)
    expect(step(sim)).toBe('tank')
  })
  it('the first drill teaches the controls: move the map, zoom, pick a squad, unpick it, in that order of hints', () => {
    const sim = boot(); until(sim, 'controls', 5)
    const T = drills().find(d => d.k === 'controls')!.tips, hint = () => rangeBootcamp.coach!(sim, { picked: null, armed: null })
    expect(hint()?.text).toBe(T.pan)
    bootSaw(sim, 'unpick') // an unpick before any pick doesn't count
    bootSaw(sim, 'pan'); expect(hint()).toMatchObject({ text: T.zoom, el: 'zin' })
    bootSaw(sim, 'zoom'); expect(hint()).toMatchObject({ text: T.pick, el: `sq-${mine(sim)[0].num}` })
    bootSaw(sim, 'pick'); expect(hint()?.text).toBe(T.unpick)
    for (let t = 0; t < 10; t += DT) sim.tick(DT)
    expect(step(sim)).toBe('controls')
    bootSaw(sim, 'unpick')
    expect(past(sim, 0, 10)).toBe(true)
  })
  it('the sweep drill: unpick first, then sweep two squads, then send them to one spot together', () => {
    bootFrom.drill = drills().findIndex(d => d.k === 'sweep')
    const sim = boot(); until(sim, 'sweep', 5)
    const T = drills().find(d => d.k === 'sweep')!.tips, [a, b] = mine(sim)
    expect(rangeBootcamp.coach!(sim, { picked: a, armed: null })?.text).toBe(T.unpick)
    const hint = rangeBootcamp.coach!(sim, { picked: null, armed: null })
    expect(hint?.text).toBe(T.sweep); expect(hint?.at).toBeTruthy() // rings the ground between the two squads
    // the same order to two squads picked some other way (All, say) is not a sweep
    const c = centroid(sim.aliveOf(a)); for (const q of [a, b]) sim.spotOrder(q, c.x + 30, c.y, 80)
    for (let t = 0; t < 5; t += DT) sim.tick(DT)
    expect(step(sim)).toBe('sweep')
    bootSaw(sim, 'sweep')
    expect(rangeBootcamp.coach!(sim, { picked: null, armed: null, many: 2 })?.text).toBe(T.order)
    // one of them sent on its own is not a group order
    sim.spotOrder(a, c.x - 60, c.y, 80)
    for (let t = 0; t < 5; t += DT) sim.tick(DT)
    expect(step(sim)).toBe('sweep')
    for (const q of [a, b]) sim.spotOrder(q, c.x - 90, c.y, 80)
    expect(past(sim, sim.ms.di, 10)).toBe(true)
  })
  it('the type drill: a double tap picks every rifle squad, and they go to one spot together; a mixed group does not count', () => {
    bootFrom.drill = drills().findIndex(d => d.k === 'type')
    const sim = boot(); until(sim, 'type', 5)
    const T = drills().find(d => d.k === 'type')!.tips, rifles = mine(sim).filter(q => q.role === 'rifle')
    expect(rifles.length).toBeGreaterThanOrEqual(2) // the drill makes sure there are two to pick
    expect(rangeBootcamp.coach!(sim, { picked: null, armed: null })).toMatchObject({ text: T.pick, el: `sq-${rifles[0].num}` })
    bootSaw(sim, 'sweep') // a sweep isn't what this drill wants
    expect(sim.ms.did?.sweep).toBeFalsy()
    bootSaw(sim, 'type')
    expect(rangeBootcamp.coach!(sim, { picked: null, armed: null, many: rifles.length })?.text).toBe(T.order)
    // the right group order, but some of it isn't riflemen: a rifle squad and a special squad sent together
    sim.rifles.readyAt = 0; sim.specials.bazooka.readyAt = 0; const baz = sim.callSpecial('bazooka')
    if (baz) { const c = centroid(sim.aliveOf(rifles[0])); sim.spotOrder(rifles[0], c.x, c.y + 40, 80); sim.spotOrder(baz, c.x, c.y + 40, 80); for (let t = 0; t < 5; t += DT) sim.tick(DT); expect(step(sim)).toBe('type') }
    const c = centroid(sim.aliveOf(rifles[0])); for (const q of rifles) sim.spotOrder(q, c.x + 40, c.y, 80)
    expect(past(sim, sim.ms.di, 10)).toBe(true)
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
    const D = drills().find(d => d.k === 'attack')!
    bootFrom.drill = drills().indexOf(D)
    D.say = 'Hey you lot, go clear {sector}.'; D.men = [{ k: 'mg', x: 200, y: 450 }]
    const sim = boot(), heard: string[] = []
    const was = sim.alert.bind(sim); (sim as any).alert = (who: string, text: string, ...r: any[]) => { heard.push(text); return (was as any)(who, text, ...r) }
    until(sim, 'attack', 5)
    expect(heard).toContain('Hey you lot, go clear A2.')
    expect(sim.units.filter(u => u.side === 'olive' && u.alive).map(u => u.kind)).toEqual(['mg'])
  })
  it("the radio strip's hints are the drill's own tips, with {Tap} and {Hold} left for the screen to fill in", () => {
    const D = drills().find(d => d.k === 'attack')!
    bootFrom.drill = drills().indexOf(D); D.tips.pick = '{Tap} the first card, rookie.'
    const sim = boot(); until(sim, 'attack', 5)
    expect(rangeBootcamp.coach!(sim, { picked: null, armed: null })?.text).toBe('{Tap} the first card, rookie.')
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
    const next = drills()[bootFrom.drill + 1].k, sim = boot()
    expect(until(sim, next, 10)).toBe(next)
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
