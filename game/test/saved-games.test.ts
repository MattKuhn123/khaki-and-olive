// Saved games (the map lab's Replays). The battle is deterministic, so a saved game is only the map as it
// was, the seed, the powers taken and the orders with the tick each was given on. Watching it again is
// running it again. These rules run on a small blank lab map made here, never on Matt's own maps.
import { describe, expect, it } from 'vitest'
import type { CustomMap } from '../src/data/maps'
import { customMission } from '../src/missions/custom'
import { runBotGame } from '../src/bot/bot'
import { Sim } from '../src/sim/sim'
import { makeReplay, orders, Player, statsPrint } from '../src/sim/replay'
import { STATS } from '../src/data/stats'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { simPrint } from '../sim-print'

function testMap(over: Partial<CustomMap> = {}): CustomMap {
  return {
    id: 'c-replay', name: 'Replay map', sub: '', biome: 'desert', size: { w: 900, h: 600 },
    sectors: { xs: [300, 600], ys: [300] }, lines: [], areas: [], crossings: [], obstacles: [],
    points: [{ id: 'start', name: 'Start', x: 450, y: 540, r: 50, owner: 'khaki', base: true }, { id: 'hill', name: 'Hill', x: 450, y: 200, r: 60, owner: 'olive' }],
    roster: [{ id: 'rifles', start: true }, { id: 'rifles', start: true }, { id: 'rifles' }, { id: 'mg' }],
    anchors: { rally: { x: 450, y: 560 }, rifles1: { x: 400, y: 550 }, rifles2: { x: 500, y: 550 } },
    tape: { x: 350, y: 500, w: 200, h: 90 },
    garrisons: [{ name: 'Hill', key: 'H', men: [{ k: 'rifle', x: 440, y: 190 }, { k: 'rifle', x: 460, y: 190 }, { k: 'mg', x: 450, y: 170 }] }],
    waves: [{ at: 30, rifles: 3, mg: 1, bazooka: 0, tanks: 0, from: 0 }], entries: [{ x: 450, y: 15 }],
    goal: { type: 'hold', survive: 600, road: 0, trucks: 3, need: 2, targets: [] },
    briefing: { pitch: 'Test', intro: '', tip: '' },
    medals: { speed: [600, 800], carnage: [1000, 500, 100], thrift: [1, 3, 5] }, powers: ['arty', 'uav'], standardPowers: ['arty', 'uav'],
    ...over,
  }
}
const mission = (m: CustomMap) => customMission(m.id, () => [m])
/** Everything that tells two battles apart at the end. */
const outcome = (s: Sim) => ({ t: s.t, over: s.over, stats: { ...s.stats }, units: s.units.map(u => [u.id, u.alive, Math.round(u.x * 100), Math.round(u.y * 100), u.hp]) })

describe('Saved games', () => {
  it('a saved bot game plays back exactly the same, order for order, to the same end', () => {
    const map = testMap()
    let rec: Sim | null = null
    const res = runBotGame(mission(map), 42, 'commander', 15 * 60, s => { s.log = []; rec = s })
    const sim = rec as unknown as Sim
    expect(['win', 'lose']).toContain(res.result)
    expect(sim.log!.length).toBeGreaterThan(3)
    const r = makeReplay(sim, map, 'Commander bot', 42, map.standardPowers)
    expect(r.result).toBe(res.result)
    const p = new Player(r, false)
    while (p.step()) { /* run it out */ }
    expect(outcome(p.sim)).toEqual(outcome(sim))
    expect(p.given).toBe(r.log.length)
  })

  it('your own orders are kept the same way: where reinforcements come in, sector orders and powers, each on its tick', () => {
    const map = testMap()
    const sim = new Sim(mission(map), { seed: 9, powers: ['arty', 'uav'] }); sim.log = []
    for (let i = 0; i < 60 * 25; i++) sim.tick()
    const r1 = sim.squads.find(q => q.side === 'khaki' && q.role === 'rifle')!
    orders.sector(sim, r1, 'attack', sim.sectorOf({ x: 450, y: 200 }))
    orders.post(sim, 'start')
    for (let i = 0; i < 60 * 5; i++) sim.tick()
    orders.power(sim, 'uav', { x: 450, y: 200 })
    orders.post(sim, 'start')
    for (let i = 0; i < 60 * 40; i++) sim.tick()
    expect(sim.log!.map(([, c]) => c.c)).toEqual(['sector', 'post', 'power', 'post'])
    expect(sim.log![0][0]).toBe(60 * 25)
    const p = new Player(makeReplay(sim, map, 'You', 9, ['arty', 'uav']), false)
    while (p.step()) { /* to where it was saved */ }
    // an unfinished game plays back to where it was saved, and stops there
    expect(p.sim.steps).toBe(sim.steps)
    expect(outcome(p.sim)).toEqual(outcome(sim))
  })

  it('watching a battle back (Watch it back on the report) is view only: no order, pick-up power or Fall back changes it', () => {
    const map = testMap()
    const sim = new Sim(mission(map), { seed: 9, powers: ['arty', 'uav'] }); sim.log = []
    for (let i = 0; i < 60 * 25; i++) sim.tick()
    const r = makeReplay(sim, map, 'You', 9, ['arty', 'uav'])
    // the battle as it really went, and the same battle being watched, with every kind of order tried on it
    const real = new Player(r, false), watched = new Player(r, false)
    const s = watched.sim, q = s.squads.find(o => o.side === 'khaki' && o.role === 'rifle')!, olive = s.units.find(u => u.side === 'olive')!
    const before = JSON.stringify(q.order)
    expect(orders.spot(s, q, 450, 200, 120, 0)).toBe(false)
    expect(orders.sector(s, q, 'attack', s.sectorOf({ x: 450, y: 200 }))).toBe(false)
    expect(orders.issue(s, q, 'attack', 450, 200, false, olive)).toBe(false)
    expect(orders.issue(s, q, 'fallback', 0, 0)).toBe(false)
    expect(orders.escort(s, q, 450, 540, olive)).toBe(false)
    expect(orders.power(s, 'arty', { x: 450, y: 200 })).toBe(false)
    expect(orders.power(s, 'uav', { x: 450, y: 200 })).toBe(false)
    expect(orders.post(s, 'start')).toBe(false)
    expect(orders.answer(s)).toBe(false)
    expect(orders.rifles(s)).toBe(null)
    expect(orders.special(s, 'mg')).toBe(null)
    expect(JSON.stringify(q.order)).toBe(before)
    while (real.step()) { /* run it out */ }
    while (watched.step()) { /* run it out */ }
    // it still plays out exactly as it went, to the same end
    expect(outcome(watched.sim)).toEqual(outcome(real.sim))
  })

  it('a call that was not ready yet changes nothing, so it is not kept', () => {
    const map = testMap()
    const sim = new Sim(mission(map), { seed: 9, powers: [] }); sim.log = []
    expect(orders.power(sim, 'arty', { x: 450, y: 200 })).toBe(false)
    expect(sim.log).toEqual([])
  })

  it('a replay keeps its own copy of the map: editing the map later does not change what you watch', () => {
    const map = testMap()
    const sim = new Sim(mission(map), { seed: 5, powers: [] }); sim.log = []
    for (let i = 0; i < 60 * 30; i++) sim.tick()
    const r = makeReplay(sim, map, 'You', 5, [])
    map.garrisons = []; map.waves = []
    const p = new Player(r, false)
    while (p.step()) { /* */ }
    expect(outcome(p.sim)).toEqual(outcome(sim))
  })

  it("a replay notes the battle code it was played with: a change to the rules shows, a change to a map doesn't", () => {
    const root = mkdtempSync(join(tmpdir(), 'kao-print-'))
    for (const d of ['src/sim', 'src/missions', 'src/data']) mkdirSync(join(root, d), { recursive: true })
    writeFileSync(join(root, 'src/sim/sim.ts'), 'tank aims at the nearest')
    writeFileSync(join(root, 'src/data/maps.ts'), 'Sandbox v1')
    const was = simPrint(root)
    writeFileSync(join(root, 'src/data/maps.ts'), 'Sandbox v2, rocks moved')
    expect(simPrint(root)).toBe(was)
    writeFileSync(join(root, 'src/sim/sim.ts'), 'tank aims at the weakest')
    expect(simPrint(root)).not.toBe(was)
  })

  it('a replay notes the game numbers it was played with, so the lab can warn when they have changed since', () => {
    const before = statsPrint()
    const was = STATS.riflemen.cooldown
    STATS.riflemen.cooldown = was + 1
    expect(statsPrint()).not.toBe(before)
    STATS.riflemen.cooldown = was
    expect(statsPrint()).toBe(before)
  })
})
