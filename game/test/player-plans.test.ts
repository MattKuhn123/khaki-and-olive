// Player plans (the map lab's Plans tab): a hypothetical player written as steps. Each step waits for its
// moment (a time, another step, a sector cleared, a wave...), then gives its order once, the way a person
// would. These rules run on a small blank lab map made here, never on Matt's own maps.
import { describe, expect, it } from 'vitest'
import type { CustomMap } from '../src/data/maps'
import { customMission } from '../src/missions/custom'
import { runBotGame } from '../src/bot/bot'
import { PlanBot, squadsFor, type Plan, type Step } from '../src/bot/plan'
import { Sim } from '../src/sim/sim'
import { makeReplay, Player } from '../src/sim/replay'
import { sectorName } from '../src/sim/sectors'
import { STATS } from '../src/data/stats'

function testMap(over: Partial<CustomMap> = {}): CustomMap {
  return {
    id: 'c-plan', name: 'Plan map', sub: '', biome: 'desert', size: { w: 900, h: 600 },
    sectors: { xs: [300, 600], ys: [300] }, lines: [], areas: [], crossings: [], obstacles: [],
    points: [{ id: 'start', name: 'Start', x: 450, y: 540, r: 50, owner: 'khaki', base: true }, { id: 'hill', name: 'Hill', x: 450, y: 150, r: 60, owner: 'olive' }],
    roster: [{ id: 'rifles', start: true }, { id: 'rifles', start: true }, { id: 'rifles' }, { id: 'mg' }],
    anchors: { rally: { x: 450, y: 560 }, rifles1: { x: 400, y: 550 }, rifles2: { x: 500, y: 550 } },
    tape: { x: 350, y: 500, w: 200, h: 90 },
    garrisons: [{ name: 'Hill', key: 'H', men: [{ k: 'rifle', x: 440, y: 140 }, { k: 'rifle', x: 460, y: 140 }] }],
    waves: [{ at: 40, rifles: 2, mg: 0, bazooka: 0, tanks: 0, from: 0 }], entries: [{ x: 450, y: 15 }],
    goal: { type: 'hold', survive: 600, road: 0, trucks: 3, need: 2, targets: [] },
    briefing: { pitch: 'Test', intro: '', tip: '' },
    medals: { speed: [600, 800], carnage: [1000, 500, 100], thrift: [1, 3, 5] }, powers: ['arty', 'uav'], standardPowers: ['arty', 'uav'],
    ...over,
  }
}
const HILL = { i: 1, j: 0 } // sector B1, where the hill is
const plan = (steps: Step[], over: Partial<Plan> = {}): Plan => ({ v: 1, id: 'p1', name: 'Test plan', map: 'c-plan', powers: ['arty', 'uav'], autoRifles: false, steps, ...over })
/** A battle on the test map with the plan playing, thinking every half second like the bots. */
function game(p: Plan, seed = 4) {
  const m = testMap(), sim = new Sim(customMission(m.id, () => [m]), { seed, powers: p.powers, noAuto: true }), pb = new PlanBot(sim, p)
  const until = (t: number) => { while (sim.t < t && !sim.over) { sim.tick(); if (Math.floor(sim.t * 2) !== Math.floor((sim.t - 1 / 60) * 2)) pb.think() } }
  return { sim, pb, until, map: m }
}
const sectorOrder = (sim: Sim, who = 'rifles') => squadsFor(sim, who).map(q => q.order.sector ? `${q.order.goal} ${sectorName(q.order.sector)}` : 'none')

describe('Player plans', () => {
  it('a step at a set time gives its order then, and not before', () => {
    const g = game(plan([{ when: { k: 'time', t: 6 }, who: 'rifles', do: { k: 'attack', ...HILL } }]))
    g.until(5.5); expect(sectorOrder(g.sim)).toEqual(['none', 'none'])
    g.until(6.6); expect(sectorOrder(g.sim)).toEqual(['attack B1', 'attack B1'])
    expect(g.pb.went[0]).toBeGreaterThanOrEqual(6)
  })

  it('a step can follow another one after a wait', () => {
    const g = game(plan([
      { when: { k: 'time', t: 2 }, who: 'name:Rifles 1', do: { k: 'defend', i: 0, j: 1 } },
      { when: { k: 'after', step: 0, wait: 10 }, who: 'name:Rifles 1', do: { k: 'attack', ...HILL } },
    ]))
    g.until(11); expect(sectorOrder(g.sim, 'name:Rifles 1')).toEqual(['defend A2'])
    g.until(13); expect(sectorOrder(g.sim, 'name:Rifles 1')).toEqual(['attack B1'])
    expect(g.pb.went[1]! - g.pb.went[0]!).toBeGreaterThanOrEqual(10)
  })

  it('a call-in that is still cooling down keeps trying until it goes', () => {
    const g = game(plan([{ when: { k: 'time', t: 0 }, who: 'all', do: { k: 'call', what: 'rifles', n: 1 } }]))
    g.until(STATS.riflemen.firstReady - 1); expect(g.pb.went[0]).toBeUndefined()
    g.until(STATS.riflemen.firstReady + 1); expect(g.pb.went[0]).toBeDefined()
    expect(squadsFor(g.sim, 'rifles').length).toBe(3)
  })

  it('a group order stands: riflemen called in later join the latest order for all riflemen', () => {
    const g = game(plan([
      { when: { k: 'time', t: 1 }, who: 'rifles', do: { k: 'attack', ...HILL } },
      { when: { k: 'time', t: 2 }, who: 'all', do: { k: 'call', what: 'rifles', n: 1 } },
    ]))
    g.until(STATS.riflemen.firstReady + 2)
    expect(sectorOrder(g.sim)).toEqual(['attack B1', 'attack B1', 'attack B1'])
  })

  it('"when a sector is clear" means our men stand in it and no olive is left alive in it, seen or not', () => {
    const g = game(plan([]))
    expect(g.pb.met({ k: 'clear', ...HILL })).toBe(false) // nobody of ours in there
    const man = squadsFor(g.sim, 'rifles')[0].members[0]
    man.x = 450; man.y = 250
    expect(g.pb.met({ k: 'clear', ...HILL })).toBe(false) // the hill's olive are still there
    for (const u of g.sim.units) if (u.side === 'olive') u.alive = false
    expect(g.pb.met({ k: 'clear', ...HILL })).toBe(true)
  })

  it('a plan can hand the battle to a bot, which plays on from there', () => {
    const g = game(plan([{ when: { k: 'time', t: 3 }, who: 'all', do: { k: 'bot', style: 'commander' } }]))
    g.until(2.6); expect(sectorOrder(g.sim)).toEqual(['none', 'none'])
    g.until(4); expect(sectorOrder(g.sim).some(o => o !== 'none')).toBe(true)
  })

  it('a step that never got its moment (or its squad) is reported as never went', () => {
    const m = testMap(), p = plan([
      { when: { k: 'time', t: 1 }, who: 'rifles', do: { k: 'attack', ...HILL } },
      // there is never a Rifles 9 on this map in four minutes
      { when: { k: 'time', t: 2 }, who: 'name:Rifles 9', do: { k: 'defend', ...HILL } },
    ])
    const r = runBotGame(customMission(m.id, () => [m]), 3, 'commander', 4 * 60, undefined, p)
    expect(r.missed).toEqual([1])
  })

  it("a plan's game is saved and plays back exactly, like anyone's", () => {
    const m = testMap(), p = plan([
      { when: { k: 'time', t: 1 }, who: 'rifles', do: { k: 'attack', ...HILL } },
      { when: { k: 'time', t: 20 }, who: 'all', do: { k: 'power', p: 'arty', x: 450, y: 150 } },
    ], { autoRifles: true })
    let rec: Sim | null = null
    runBotGame(customMission(m.id, () => [m]), 8, 'commander', 8 * 60, s => { s.log = []; rec = s }, p)
    const sim = rec as unknown as Sim
    expect(sim.log!.some(([, c]) => c.c === 'power')).toBe(true)
    const pl = new Player(makeReplay(sim, m, p.name, 8, p.powers), false)
    while (pl.step()) { /* */ }
    expect([pl.sim.t, pl.sim.over, pl.sim.stats]).toEqual([sim.t, sim.over, sim.stats])
  })
})
