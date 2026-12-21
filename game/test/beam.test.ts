// The light rig: a destroy target that is a lens on a turntable. Every so often it turns toward the nearest
// khaki man, glows for a few seconds (its wedge shows on the map), then a burn line sweeps across the wedge.
// The line burns khaki only, and the rig stops for good once it is destroyed. Played on a small blank test map.
import { afterEach, describe, expect, it } from 'vitest'
import { MAPS, type CustomMap } from '../src/data/maps'
import { customMission } from '../src/missions/custom'
import { Sim } from '../src/sim/sim'
import { place, run } from './helpers'

const BEAM = { target: 0, firstAt: 10, gap: 20, windup: 4, sweep: 6, arc: 60, len: 500, width: 30, dps: 300 }
function testMap(over: Partial<CustomMap> = {}): CustomMap {
  return {
    id: 'c-beam', name: 'Beam test', sub: '', biome: 'desert', size: { w: 900, h: 600 },
    sectors: { xs: [300, 600], ys: [300] }, lines: [], areas: [], crossings: [], obstacles: [],
    points: [{ id: 'start', name: 'Start', x: 450, y: 560, r: 50, owner: 'khaki', base: true }],
    anchors: { rally: { x: 450, y: 570 }, rifles1: { x: 400, y: 560 }, rifles2: { x: 500, y: 560 } },
    tape: { x: 350, y: 520, w: 200, h: 80 }, garrisons: [], olive: [], entries: [{ x: 450, y: 15 }],
    goal: { type: 'destroy', survive: 600, road: 0, trucks: 3, need: 2, targets: [{ name: 'Halo rig', x: 450, y: 60 }] },
    beam: BEAM, briefing: { intro: 'Test', tip: '' },
    medals: { speed: [600, 800], carnage: [1000, 500, 100], thrift: [1, 3, 5] }, powers: ['arty'], standardPowers: ['arty'],
    ...over,
  }
}
const saved = MAPS.custom.slice()
afterEach(() => { MAPS.custom = saved.slice() })
function sim(over: Partial<CustomMap> = {}) {
  MAPS.custom = [...saved, testMap(over)]
  return new Sim(customMission('c-beam'), { seed: 3, noRifles: true, powers: ['arty'] })
}
const view = (s: Sim) => s.mission.beam!(s)!

describe('The light rig', () => {
  it('waits until its first moment, then charges toward the nearest khaki man and shows its wedge', () => {
    const s = sim()
    place(s, 'khaki', ['rifle'], 450, 400)
    run(s, 9); expect(view(s).phase).toBe('idle')
    run(s, 2); expect(view(s).phase).toBe('wind')
    // pointing at the man, almost straight south of the rig
    expect(Math.abs(Math.sin(view(s).a))).toBeGreaterThan(0.7)
    expect(Math.abs(view(s).a1 - view(s).a0)).toBeCloseTo((BEAM.arc * Math.PI) / 180, 5)
  })
  it('burns a man standing in the line when it fires, but not one outside the wedge', () => {
    const s = sim()
    const [a] = place(s, 'khaki', ['rifle'], 450, 300).members
    const [b] = place(s, 'khaki', ['rifle'], 830, 300).members
    run(s, 10 + BEAM.windup + BEAM.sweep + 1)
    expect(a.alive).toBe(false)
    expect(b.alive).toBe(true)
  })
  it('a cliff stops the light: a man behind it is safe, one in front of it burns', () => {
    const cliff = { k: 'cliff' as const, w: 30, pts: [{ x: 300, y: 250 }, { x: 600, y: 250 }] }
    const s = sim({ lines: [cliff] })
    const [front] = place(s, 'khaki', ['rifle'], 450, 170).members
    const [behind] = place(s, 'khaki', ['rifle'], 450, 420).members
    run(s, 11); expect(view(s).prof.some(r => r < 250)).toBe(true)
    run(s, BEAM.windup + BEAM.sweep)
    expect(front.alive).toBe(false)
    expect(behind.alive).toBe(true)
  })
  it('does not burn olive', () => {
    const s = sim()
    place(s, 'khaki', ['rifle'], 450, 500)
    const [o] = place(s, 'olive', ['rifle'], 450, 300).members
    run(s, 10 + BEAM.windup + BEAM.sweep + 1)
    expect(o.alive).toBe(true)
  })
  it('rests for its gap between sweeps, then charges again', () => {
    const s = sim()
    place(s, 'khaki', ['tank'], 450, 560)
    run(s, 10 + BEAM.windup + BEAM.sweep + 1); expect(view(s).phase).toBe('idle')
    run(s, BEAM.gap + 1); expect(view(s).phase).not.toBe('idle')
  })
  it('goes dark for good once the rig is destroyed', () => {
    const s = sim()
    place(s, 'khaki', ['tank'], 450, 560)
    run(s, 11); expect(view(s).phase).toBe('wind')
    const t = s.ms.targets[0]; t.dead = true
    run(s, 40); expect(view(s).phase).toBe('dead')
  })
  it('the rig shows up as a target marked as the rig', () => {
    const s = sim()
    expect(s.mission.targets!(s)[0].rig).toBe(true)
  })
})
