// Allies: khaki squads the map maker places in the map lab that the player never commands. They run on
// a script, like olive: hold where they stand, or push through a route once and hold its end. A cut-off
// ally holds until the player's men reach it, which frees it for command points. Losing them never
// loses the mission and never counts against the player.
import { afterEach, describe, expect, it } from 'vitest'
import { STATS } from '../src/data/stats'
import { MAPS, type CustomMap, type GarrisonSpec } from '../src/data/maps'
import { customMission } from '../src/missions/custom'
import { centroid, Sim } from '../src/sim/sim'
import { reportData } from '../src/sim/report'
import type { Squad } from '../src/sim/types'
import { place, run } from './helpers'

const saved = MAPS.custom.slice()
afterEach(() => { MAPS.custom = saved.slice() })
/** A small blank test map (900 x 600). Nothing olive turns up but what the test places. */
function sim(garrisons: GarrisonSpec[], over: Partial<CustomMap> = {}) {
  const m: CustomMap = {
    id: 'c-ally-test', name: 'Ally test', sub: '', biome: 'desert', size: { w: 900, h: 600 },
    sectors: { xs: [300, 600], ys: [300] }, lines: [], areas: [], crossings: [], obstacles: [],
    points: [{ id: 'start', name: 'Start', x: 450, y: 540, r: 50, owner: 'khaki', base: true }],
    anchors: { rally: { x: 450, y: 560 }, rifles1: { x: 400, y: 550 }, rifles2: { x: 500, y: 550 } },
    tape: { x: 350, y: 500, w: 200, h: 90 }, garrisons, waves: [{ at: 9999, rifles: 1, mg: 0, bazooka: 0, tanks: 0, from: 0 }], entries: [{ x: 450, y: 15 }],
    goal: { type: 'hold', survive: 6000, road: 0, trucks: 3, need: 2, targets: [] },
    briefing: { pitch: 'Test', intro: '', tip: '' },
    medals: { speed: [600, 800], carnage: [1000, 500, 100], thrift: [1, 3, 5] }, powers: ['arty'], standardPowers: ['arty'],
    ...over,
  }
  MAPS.custom = [...saved, m]
  return new Sim(customMission('c-ally-test'), { seed: 3, noRifles: true, noAuto: true, powers: ['arty'] })
}
const men = (x: number, y: number, n = 4) => Array.from({ length: n }, (_, i) => ({ k: 'rifle', x: x + i * 22, y }))
const ally = (s: Sim) => s.squads.find(q => q.role === 'ally')!
const at = (s: Sim, sq: Squad) => centroid(s.aliveOf(sq))
const far = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y)

describe('Allies', () => {
  it('an ally is khaki, but not yours: no squad card, no orders, not counted against the call-in cap', () => {
    const s = sim([{ name: 'Holdouts', key: 'H', ally: true, men: men(400, 200) }])
    const a = ally(s)
    expect(a.side).toBe('khaki')
    expect(s.khakiSquads()).not.toContain(a)
    expect(s.squadsOnField()).toBe(0)
  })
  it('with no route it digs in where it stands and holds', () => {
    const s = sim([{ name: 'Holdouts', key: 'H', ally: true, men: men(400, 200) }])
    const a = ally(s), c0 = at(s, a)
    run(s, 30)
    expect(far(at(s, a), c0)).toBeLessThan(60)
  })
  it('with a route it pushes through the stops once, and holds the last one', () => {
    const route = [{ x: 420, y: 450 }, { x: 420, y: 250 }, { x: 700, y: 150 }]
    const s = sim([{ name: '2nd Company', key: 'C', ally: true, men: men(400, 450), route }])
    const a = ally(s)
    run(s, 60)
    expect(far(at(s, a), route[2])).toBeLessThan(80)
    run(s, 30)
    expect(far(at(s, a), route[2])).toBeLessThan(80)
  })
  it('one turning up later is not on the map until its time', () => {
    const s = sim([{ name: 'Relief', key: 'R', ally: true, at: 20, men: men(400, 30) }])
    expect(s.squads.some(q => q.role === 'ally')).toBe(false)
    run(s, 21)
    expect(s.aliveOf(ally(s)).length).toBe(4)
  })
  it(`a cut-off squad holds until one of your men is within ${STATS.allies.reach} px with no olive within ${STATS.allies.clear} px; that frees it for ${STATS.allies.reward} command points`, () => {
    const route = [{ x: 400, y: 200 }, { x: 400, y: 450 }]
    const s = sim([{ name: 'Holdouts', key: 'H', ally: true, cut: true, men: men(400, 200), route }])
    const a = ally(s), c0 = at(s, a)
    expect(a.cutOff).toBe(true)
    run(s, 10)
    expect(a.cutOff).toBe(true)
    expect(far(at(s, a), c0)).toBeLessThan(60)
    const cp = s.cp
    place(s, 'khaki', ['rifle'], c0.x, c0.y + STATS.allies.reach - 20)
    run(s, 1)
    expect(a.cutOff).toBe(false)
    expect(s.cp).toBeCloseTo(Math.min(STATS.commandPoints.max, cp + STATS.allies.reward), 0)
    expect(s.stats.rescued).toBe(1)
    run(s, 40)
    expect(far(at(s, a), route[1])).toBeLessThan(80) // and off it goes on its route
  })
  it('olive close by keeps it cut off', () => {
    const s = sim([{ name: 'Holdouts', key: 'H', ally: true, cut: true, men: men(400, 200) }])
    const a = ally(s)
    const o = place(s, 'olive', ['rifle'], 470, 120)
    for (const m of o.members) { m.maxHp = m.hp = 1e9 }
    for (const m of a.members) { m.maxHp = m.hp = 1e9 }
    const mine = place(s, 'khaki', ['rifle'], 430, 260); for (const m of mine.members) { m.maxHp = m.hp = 1e9 }
    run(s, 3)
    expect(far(o.members[0], at(s, a))).toBeLessThan(STATS.allies.clear)
    expect(a.cutOff).toBe(true)
  })
  it('their men lost never count as yours, and freeing every cut-off squad earns "No man left behind"', () => {
    const s = sim([{ name: 'Holdouts', key: 'H', ally: true, cut: true, men: men(400, 200) }])
    const a = ally(s)
    s.kill(a.members[0], 'melt')
    expect(s.stats.alliesLost).toBe(1)
    expect(s.stats.kLost).toBe(0)
    expect(s.mission.ribbons).toContain('rescue')
    place(s, 'khaki', ['rifle'], 420, 240)
    run(s, 1)
    s.end('win')
    expect(reportData(s).ribbons.find(r => r.id === 'rescue')?.on).toBe(true)
  })
  it(`allied bazookas hunt olive tanks: the nearest one, wherever it is (aimed afresh every ${STATS.allies.retask} s as it moves); with none left they hold`, () => {
    const baz = (x: number, y: number) => Array.from({ length: 4 }, (_, i) => ({ k: 'bazooka', x: x + i * 22, y }))
    const s = sim([{ name: 'Hatchet', key: 'H', ally: true, men: baz(150, 450) }])
    const a = ally(s)
    // two dug-in tanks, both out of sight: a nearer one, and one far across the map
    const near = place(s, 'olive', ['tank'], 150, 120), farT = place(s, 'olive', ['tank'], 800, 120)
    run(s, 2)
    expect(a.hunting).toBe(true)
    expect(a.order.target).toBe(near.members[0])
    run(s, 90)
    expect(near.members[0].alive).toBe(false)
    expect(farT.members[0].alive).toBe(false) // then the next one
    run(s, 2)
    expect(a.hunting).toBe(false)
  })
  it(`with every olive tank dead and none still to come, allied bazookas walk back to the start area's trucks and leave once within ${STATS.allies.exit} px of them (not lost)`, () => {
    const baz = Array.from({ length: 4 }, (_, i) => ({ k: 'bazooka', x: 120 + i * 22, y: 300 }))
    const s = sim([{ name: 'Hatchet', key: 'H', ally: true, men: baz }])
    const a = ally(s)
    const t = place(s, 'olive', ['tank'], 200, 150)
    run(s, 2)
    expect(a.hunting).toBe(true)
    s.kill(t.members[0], 'burst')
    run(s, 2)
    expect(a.leaving).toEqual(s.mission.anchors.rally)
    run(s, 60)
    expect(s.squads).not.toContain(a)
    expect(s.stats.alliesLost).toBe(0)
  })
  it('allied bazookas stay on while olive tanks are still to come', () => {
    const baz = Array.from({ length: 4 }, (_, i) => ({ k: 'bazooka', x: 120 + i * 22, y: 300 }))
    const s = sim([{ name: 'Hatchet', key: 'H', ally: true, men: baz }], { waves: [{ at: 9999, rifles: 1, mg: 0, bazooka: 0, tanks: 1, from: 0 }] })
    const a = ally(s)
    const t = place(s, 'olive', ['tank'], 200, 150)
    run(s, 2)
    s.kill(t.members[0], 'burst')
    run(s, 30)
    expect(a.leaving).toBeUndefined()
    expect(s.squads).toContain(a)
  })
  it('a cut-off squad of bazookas holds where it is until freed, tanks or not', () => {
    const baz = Array.from({ length: 4 }, (_, i) => ({ k: 'bazooka', x: 150 + i * 22, y: 450 }))
    const s = sim([{ name: 'Hatchet', key: 'H', ally: true, cut: true, men: baz }])
    const a = ally(s), c0 = at(s, a)
    place(s, 'olive', ['tank'], 800, 100)
    run(s, 20)
    expect(a.hunting).toBeFalsy()
    expect(far(at(s, a), c0)).toBeLessThan(60)
  })
  it(`one that keeps coming sends a fresh squad like it, there, every so often: never more than STATS.allies.waveMax (${STATS.allies.waveMax}) out at once`, () => {
    const s = sim([{ name: 'Lancers', key: 'L', ally: true, every: 20, men: men(400, 250) }])
    const out = () => s.squads.filter(q => q.role === 'ally' && s.aliveOf(q).length)
    expect(out().map(q => q.name)).toEqual(['Lancers'])
    run(s, 21)
    expect(out().map(q => q.name)).toEqual(['Lancers', 'Lancers 2'])
    run(s, 20 * (STATS.allies.waveMax + 2))
    expect(out()).toHaveLength(STATS.allies.waveMax)
    // lose one, and the next comes along in its place
    for (const m of out()[0].members) s.kill(m, 'burst')
    run(s, 21)
    expect(out()).toHaveLength(STATS.allies.waveMax)
  })
  it(`a route that ends at (or within STATS.allies.storm = ${STATS.allies.storm} px of) an objective that isn't ours ends by taking it`, () => {
    const route = [{ x: 420, y: 450 }, { x: 640, y: 160 }]
    const s = sim([{ name: 'Lancers', key: 'L', ally: true, men: men(400, 450), route }], {
      points: [{ id: 'start', name: 'Start', x: 450, y: 540, r: 50, owner: 'khaki', base: true }, { id: 'cp', name: 'Post', x: 600, y: 150, r: 40, owner: 'olive' }],
    })
    run(s, 90)
    expect(s.points.find(p => p.id === 'cp')!.owner).toBe('khaki')
  })
})
