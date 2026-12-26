// Olive steps: how a map scripts olive. Each map has one list of steps, each a when / who / do:
//   when  at a time · a while after another step · khaki takes an objective · khaki walks into a sector ·
//         targets blown · another step's olive all dead
//   who   a fresh force walking (or riding) in at an entry · a placed olive squad, by name · every placed
//         olive squad · whoever another step's order went to
//   do    go for the goal (what the old waves did) · attack a sector · defend a sector · mortars
// Each step goes once. The tests run on a small blank test map, never on the game's own maps.
import { afterEach, describe, expect, it } from 'vitest'
import { MAPS, oliveSteps, type CustomMap, type OliveStep } from '../src/data/maps'
import { customMission, oliveProblems } from '../src/missions/custom'
import { Sim } from '../src/sim/sim'
import type { Squad } from '../src/sim/types'
import { place, run } from './helpers'

/** 900 x 600, sectors 3 x 2 (A1..C2), khaki start in the south, a Hill objective in B1, one entry north. */
function testMap(over: Partial<CustomMap> = {}): CustomMap {
  return {
    id: 'c-steps', name: 'Steps test', sub: '', biome: 'desert', size: { w: 900, h: 600 },
    sectors: { xs: [300, 600], ys: [300] }, lines: [], areas: [], crossings: [], obstacles: [],
    points: [{ id: 'start', name: 'Start', x: 450, y: 540, r: 50, owner: 'khaki', base: true }, { id: 'hill', name: 'Hill', x: 450, y: 150, r: 50, owner: 'olive' }],
    anchors: { rally: { x: 450, y: 560 }, rifles1: { x: 400, y: 550 }, rifles2: { x: 500, y: 550 } },
    tape: { x: 350, y: 500, w: 200, h: 90 }, garrisons: [], olive: [], entries: [{ x: 450, y: 15 }, { x: 15, y: 150 }],
    goal: { type: 'hold', survive: 600, road: 0, trucks: 3, need: 2, targets: [] },
    briefing: { intro: 'Test', tip: '' },
    medals: { speed: [600, 800], carnage: [1000, 500, 100], thrift: [1, 3, 5] }, powers: ['arty'], standardPowers: ['arty'],
    ...over,
  }
}
const saved = MAPS.custom.slice()
afterEach(() => { MAPS.custom = saved.slice() })
function sim(over: Partial<CustomMap> = {}) {
  MAPS.custom = [...saved, testMap(over)]
  return new Sim(customMission('c-steps'), { seed: 3, noRifles: true, powers: ['arty'] })
}
const force = (from = 0, rifles = 3): OliveStep['who'] => ({ k: 'new', from, men: [{ k: 'rifle', n: rifles }] })
const at = (t: number, extra: Partial<OliveStep> = {}): OliveStep => ({ when: { k: 'time', t }, who: force(), do: { k: 'goal' }, ...extra })
const fresh = (s: Sim) => s.ms.waveSquads as Squad[]
const wipe = (s: Sim, qs: Squad[]) => { for (const q of qs) for (const u of s.aliveOf(q)) s.kill(u, 'burst') }
/** khaki takes the Hill (as if men had stood on it long enough) */
const takeHill = (s: Sim) => { const p = s.point('hill'); p.owner = 'khaki'; p.prog = 100 }
const C1 = { i: 2, j: 0 }, A2 = { i: 0, j: 1 }

describe('The game keeps olive as steps', () => {
  it("an old map's wave list reads as steps: at its time, a fresh force from its entry goes for the goal", () => {
    expect(oliveSteps({ waves: [{ at: 90, rifles: 5, mg: 1, bazooka: 0, tanks: 1, from: 2, truck: true, mortars: true }] })).toEqual([
      { when: { k: 'time', t: 90 }, who: { k: 'new', from: 2, men: [{ k: 'rifle', n: 5 }, { k: 'mg', n: 1 }, { k: 'bazooka', n: 0 }, { k: 'tank', n: 1 }], truck: true }, do: { k: 'goal' }, mortars: true },
    ])
  })
  it('every game map has its olive as steps now (no old wave lists left), and they all point at real things', () => {
    for (const m of saved) { expect(m.waves, m.name).toBeUndefined(); expect(m.olive, m.name).toBeDefined(); expect(oliveProblems(m), m.name).toEqual([]) }
  })
  it('the lab warns about a step that points at something the map does not have', () => {
    const m = testMap({ olive: [{ when: { k: 'captured', id: 'nope' }, who: { k: 'squad', name: 'Ghosts' }, do: { k: 'goal' } }, { when: { k: 'after', step: 7, wait: 5 }, who: force(5), do: { k: 'attack', i: 9, j: 0 } }] })
    expect(oliveProblems(m)).toHaveLength(5)
  })
})

describe('When a step goes', () => {
  it('at a time: a fresh force walks in at its entry right on time (it is a wave, and counts as one)', () => {
    const s = sim({ olive: [at(10)] })
    run(s, 9.9); expect(fresh(s)).toHaveLength(0)
    run(s, 0.2); expect(fresh(s)).toHaveLength(1); expect(s.ms.wave).toBe(1)
    expect(s.aliveOf(fresh(s)[0])[0].y).toBeLessThan(80)
  })
  it('after another step: that many seconds after it went', () => {
    const s = sim({ olive: [at(10), { when: { k: 'after', step: 0, wait: 15 }, who: force(1), do: { k: 'goal' } }] })
    run(s, 24.9); expect(s.ms.wave).toBe(1)
    run(s, 0.3); expect(s.ms.wave).toBe(2)
  })
  it('when khaki takes an objective: the counter-attack goes the moment it turns khaki, not on a clock', () => {
    const s = sim({ olive: [{ when: { k: 'captured', id: 'hill' }, who: force(), do: { k: 'attack', i: 1, j: 0 } }] })
    run(s, 30); expect(s.ms.wave).toBe(0)
    takeHill(s); run(s, 0.1)
    expect(s.ms.wave).toBe(1)
  })
  it('when khaki walks into a sector', () => {
    const s = sim({ olive: [{ when: { k: 'entered', ...A2 }, who: force(), do: { k: 'goal' } }] })
    place(s, 'khaki', ['rifle'], 450, 450); run(s, 5); expect(s.ms.wave).toBe(0)
    place(s, 'khaki', ['rifle'], 150, 450); run(s, 0.1); expect(s.ms.wave).toBe(1)
  })
  it("when another step's olive is all dead (and not before that step has gone)", () => {
    const s = sim({ olive: [at(10), { when: { k: 'wiped', step: 0 }, who: force(1), do: { k: 'goal' } }] })
    run(s, 12); expect(s.ms.wave).toBe(1)
    wipe(s, fresh(s)); run(s, 0.1); expect(s.ms.wave).toBe(2)
  })
  it('when targets are blown (destroy maps)', () => {
    const s = sim({ goal: { type: 'destroy', survive: 600, road: 0, trucks: 3, need: 2, targets: [{ name: 'Dump', x: 150, y: 150 }, { name: 'Pump', x: 750, y: 150 }] }, olive: [{ when: { k: 'targets', n: 1 }, who: force(), do: { k: 'goal' } }] })
    run(s, 5); expect(s.ms.wave).toBe(0)
    s.ms.targets[0].dead = true; run(s, 0.1); expect(s.ms.wave).toBe(1)
  })
  it('each step goes only once', () => {
    const s = sim({ olive: [{ when: { k: 'entered', ...A2 }, who: force(), do: { k: 'goal' } }] })
    place(s, 'khaki', ['rifle'], 150, 450); run(s, 20); expect(s.ms.wave).toBe(1)
  })
})

describe('Who it is for, and what they do', () => {
  it('attack a sector: the force gets the sector order khaki squads get (hunt it down, then hold it)', () => {
    const s = sim({ olive: [at(5, { do: { k: 'attack', ...C1 } })] }); run(s, 5.1)
    expect(fresh(s)[0].order.sector).toEqual(C1); expect(fresh(s)[0].order.goal).toBe('attack')
  })
  it('defend a sector: digs in there and never leaves', () => {
    const s = sim({ olive: [at(5, { do: { k: 'defend', ...A2 } })] }); run(s, 5.1)
    expect(fresh(s)[0].order.goal).toBe('defend')
  })
  it('a fresh force on trucks gets its order when it jumps down', () => {
    const s = sim({ olive: [at(5, { who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 4 }], truck: true }, do: { k: 'attack', ...C1 } })] })
    run(s, 5.1); expect(s.transports).toHaveLength(1)
    run(s, 15); expect(fresh(s)).toHaveLength(1); expect(fresh(s)[0].order.sector).toEqual(C1)
  })
  it('a placed squad, by name: a patrol stops walking its route and goes', () => {
    const s = sim({ garrisons: [{ name: 'Hill patrol', key: 'P', men: [{ k: 'rifle', x: 150, y: 150 }, { k: 'rifle', x: 170, y: 150 }], route: [{ x: 150, y: 150 }, { x: 750, y: 150 }] }],
      olive: [{ when: { k: 'time', t: 5 }, who: { k: 'squad', name: 'Hill patrol' }, do: { k: 'defend', ...A2 } }] })
    run(s, 5.1)
    const q = s.squads.find(x => x.name === 'Hill patrol')!
    expect(q.ai).toBe('assault'); expect(q.order.sector).toEqual(A2)
    expect(s.ms.wave).toBe(0) // placed olive moving is not a wave
  })
  it('every placed olive squad at once', () => {
    const s = sim({ garrisons: [{ name: 'One', key: 'A', men: [{ k: 'rifle', x: 150, y: 150 }] }, { name: 'Two', key: 'B', men: [{ k: 'rifle', x: 750, y: 150 }] }],
      olive: [{ when: { k: 'time', t: 5 }, who: { k: 'garrisons' }, do: { k: 'attack', ...A2 } }] })
    run(s, 5.1)
    expect(s.squads.filter(x => x.side === 'olive').every(x => x.order.sector?.i === 0 && x.order.sector?.j === 1)).toBe(true)
  })
  it("another step's olive: a force that went for the goal can be sent somewhere else later", () => {
    const s = sim({ olive: [at(5), { when: { k: 'time', t: 20 }, who: { k: 'step', step: 0 }, do: { k: 'defend', ...C1 } }] })
    run(s, 5.1); expect(fresh(s)[0].order.sector ?? null).toBeNull()
    run(s, 15); expect(fresh(s)[0].order.sector).toEqual(C1)
  })
  it('and back again: a force holding a sector, sent for the goal later, leaves the sector behind (move in, then push)', () => {
    const s = sim({ olive: [at(5, { do: { k: 'defend', ...A2 } }), { when: { k: 'after', step: 0, wait: 10 }, who: { k: 'step', step: 0 }, do: { k: 'goal' } }] })
    run(s, 5.1); expect(fresh(s)[0].order.sector).toEqual(A2)
    run(s, 10); expect(fresh(s)[0].order.sector ?? null).toBeNull(); expect(fresh(s)[0].order.type).toBe('attack')
  })
  it('a force on trucks going for the goal of a destroy map heads for a target, like one that walks in', () => {
    const s = sim({ points: [testMap().points[0]], goal: { type: 'destroy', survive: 600, road: 0, trucks: 3, need: 2, targets: [{ name: 'Dump', x: 150, y: 150 }] },
      olive: [at(5, { who: { k: 'new', from: 0, men: [{ k: 'rifle', n: 4 }], truck: true } })] })
    run(s, 20); const q = fresh(s)[0]
    expect(Math.hypot(q.order.x - 150, q.order.y - 150)).toBeLessThan(60)
  })
  it('mortars: five shells in the sector (or on the goal), no men', () => {
    const s = sim({ olive: [{ when: { k: 'time', t: 5 }, do: { k: 'mortar', ...C1 } }] }); run(s, 5.1)
    expect(s.shells).toHaveLength(5); expect(s.shells.every(p => p.x > 500)).toBe(true); expect(fresh(s)).toHaveLength(0)
  })
})

describe('Winning a hold map with olive steps (Matt, 2026-12-10)', () => {
  const holdAll = takeHill
  it('not while a step is still due on the clock', () => {
    const s = sim({ olive: [at(60)] }); holdAll(s); run(s, 30)
    expect(s.over).toBeFalsy()
  })
  it('not while olive a step brought is still alive', () => {
    const s = sim({ olive: [at(5)] }); holdAll(s); run(s, 6)
    expect(s.over).toBeFalsy()
    wipe(s, fresh(s)); run(s, 1); expect(s.over?.result).toBe('win')
  })
  it("a step waiting on something khaki never did doesn't hold up the win", () => {
    const s = sim({ olive: [{ when: { k: 'entered', ...A2 }, who: force(), do: { k: 'goal' } }] }); holdAll(s); run(s, 1)
    expect(s.over?.result).toBe('win')
  })
  it('but a counter-attack on taking the last objective has to be beaten first', () => {
    const s = sim({ olive: [{ when: { k: 'captured', id: 'hill' }, who: force(), do: { k: 'goal' } }] }); holdAll(s); run(s, 1)
    expect(s.over).toBeFalsy(); expect(s.ms.wave).toBe(1)
  })
  it("orders for another step's men wait for them: given before they came, they go as soon as they do", () => {
    const s = sim({ olive: [{ when: { k: 'captured', id: 'hill' }, who: { k: 'step', step: 1 }, do: { k: 'goal' } }, at(20, { do: { k: 'defend', ...A2 } })] })
    run(s, 1); takeHill(s); run(s, 15); expect(s.ms.went[0]).toBeUndefined()
    run(s, 6); expect(s.ms.went[0]).toBeDefined(); expect(fresh(s)[0].order.type).toBe('attack')
  })
  it('a step tied to a target (while) does not come once that target is down', () => {
    const goal = { ...testMap().goal, type: 'destroy' as const, targets: [{ name: 'North', x: 200, y: 100 }, { name: 'East', x: 700, y: 100 }] }
    const s = sim({ goal, olive: [at(10, { while: 0 }), at(12, { while: 1 })] }); s.ms.targets[0].dead = true
    run(s, 15); expect(fresh(s)).toHaveLength(1)
  })
})
