// The unit lab's test fights: each army's orders, cover, ground and what's in front of it.
import { describe, expect, it } from 'vitest'
import { COVERS, FRONTS, GAPS, GROUNDS, plainScene, readScene, testFight, type Scene } from '../src/missions/test-fight'
import { STATS } from '../src/data/stats'

const armies = { khaki: { rifle: 6, tank: 1 }, olive: { mg: 9, bazooka: 2 } }
const scene = (f: (s: Scene) => void) => { const s = plainScene(); f(s); return s }
const run = (s: Scene, secs: number) => { const sim = testFight(armies, s, { seed: 4, live: true }); for (let t = 0; t < secs * 60; t++) sim.tick(); return sim }

describe('unit lab test fights', () => {
  it('fields both armies on open ground whatever the scene', () => {
    for (const cover of Object.keys(COVERS)) for (const ground of Object.keys(GROUNDS)) for (const front of Object.keys(FRONTS)) for (const gap of Object.keys(GAPS)) {
      const half = { order: 'hold', cover, ground, front }, s = readScene({ khaki: half, olive: half, gap })
      expect(s.khaki).toEqual(half)
      for (const swap of [false, true]) {
        const sim = testFight(armies, s, { seed: 1, swap }), n = (side: string) => sim.units.filter(u => u.side === side).length
        expect([n('khaki'), n('olive')]).toEqual(swap ? [11, 7] : [7, 11])
        for (const u of sim.units) expect(sim.world.pointBlocked(u.x, u.y, false), `${cover} ${ground} ${front} ${gap}`).toBe(false)
      }
    }
  })
  it('puts men in buildings and pillboxes, and everyone on their hill or marsh', () => {
    for (const cover of ['house', 'pill'] as const) for (const side of ['khaki', 'olive'] as const) {
      const sim = testFight(armies, scene(s => { s[side].cover = cover; s[side].order = 'hold' }), { seed: 1 })
      for (const u of sim.units) { const b = sim.world.buildingAt(u); expect(!!b).toBe(u.side === side && !u.armored); expect(!!b?.pill).toBe(!!b && cover === 'pill') }
    }
    for (const swap of [false, true]) {
      const sim = testFight(armies, scene(s => { s.khaki.ground = 'hill'; s.olive.ground = 'marsh' }), { seed: 1, swap })
      for (const u of sim.units) { const khakiArmy = (u.side === 'khaki') !== swap; expect(sim.world.onHigh(u)).toBe(khakiArmy); expect(sim.world.inMarsh(u)).toBe(!khakiArmy) }
    }
  })
  it('cover stands between the men and the enemy, on whichever end they fight', () => {
    for (const cover of ['bags', 'rocks'] as const) for (const swap of [false, true]) {
      const sim = testFight(armies, scene(s => { s.olive.cover = cover }), { seed: 1, swap })
      const men = sim.units.filter(u => (u.side === 'olive') !== swap), foe = { x: swap ? 700 : 100, y: 0 }
      for (const m of men) expect(sim.world.coverMult({ ...foe, y: m.y }, m, STATS.coverHard, STATS.coverScrub)).toBe(STATS.coverHard)
    }
  })
  it('men told to hold stay put; men told to attack come on', () => {
    const at = (s: Scene, side: string, secs: number) => { const q = run(s, secs).units.filter(u => u.side === side); return q.reduce((a, u) => a + u.x, 0) / q.length }
    const both = scene(s => { s.gap = 'far'; s.khaki.order = s.olive.order = 'hold' }), k = scene(s => { s.gap = 'far'; s.olive.order = 'hold' })
    expect(Math.abs(at(both, 'khaki', 3) - at(both, 'khaki', 0))).toBeLessThan(5)
    expect(Math.abs(at(both, 'olive', 3) - at(both, 'olive', 0))).toBeLessThan(5)
    expect(at(k, 'khaki', 3)).toBeGreaterThan(at(k, 'khaki', 0) + 20)
  })
  it('a saved scene with unknown settings falls back to plain', () => {
    expect(readScene(null)).toEqual(plainScene())
    expect(readScene({ khaki: { cover: 'castle', order: 'hold' }, gap: 'toString' })).toEqual(scene(s => { s.khaki.order = 'hold' }))
  })
})
