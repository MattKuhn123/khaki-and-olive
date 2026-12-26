// Saffron & Violet's Skirmish: random battles on medieval ground, with its own soldiers and support.
import { describe, expect, it, vi } from 'vitest'

vi.mock('../src/data/stats', () => import('../src/packs/saffron/stats'))
vi.mock('../src/data/maps', () => import('../src/packs/saffron/maps'))
vi.mock('../src/data/songs', () => import('../src/packs/saffron/songs'))
vi.mock('../src/data/skirmish-kit', () => import('../src/packs/saffron/skirmish-kit'))

import { STATS } from '../src/data/stats'
import { forceMen, MAPS } from '../src/data/maps'
import { oliveProblems } from '../src/missions/custom'
import { codesFor, layoutProblems, reachProblems, skirmishMap, SK_BIOMES, SK_GOALS } from '../src/missions/skirmish'
import { chapterUnlocks, skirmishUnlocks } from '../src/sim/campaign'
import { dist } from '../src/sim/geom'
import { inPoly } from '../src/sim/world'
import { CAMPAIGNS } from '../src/packs/saffron/briefings'
import { SKIRMISH_CODES } from '../src/packs/saffron/skirmish-codes'

const maps = SK_BIOMES.flatMap(biome => [3, 17, 58].map(n => skirmishMap({ biome, n })))
describe('Saffron & Violet: Skirmish', () => {
  it('every map is sound: nothing on water or cliffs, every place can be reached, every order points at something', () => {
    for (const m of maps) expect([...layoutProblems(m), ...reachProblems(m), ...oliveProblems(m)], m.id).toEqual([])
  })
  it('only this game\'s soldiers, support and songs turn up', () => {
    const support = new Set(MAPS.custom.flatMap(m => m.powers ?? []))
    for (const m of maps) {
      expect(m.roster!.length).toBe(6)
      for (const q of m.roster!) expect(q.id === 'rifles' || !!STATS.specials[q.id], q.id).toBe(true)
      for (const p of m.powers!) expect(support.has(p), p).toBe(true)
      expect(new Set(m.powers).size).toBe(3)
      for (const k of [...m.garrisons.flatMap(g => g.men.map(u => u.k)), ...m.olive!.flatMap(s => (s.who?.k === 'new' ? forceMen(s.who).map(f => f.k) : []))]) expect(STATS.units[k], k).toBeTruthy()
      expect(MAPS.custom.some(q => q.biome === m.biome && q.music === m.music)).toBe(true)
    }
  })
  it('the forest has thick woods, clear of every place men need to stand', () => {
    const forest = maps.filter(m => m.biome === 'swamp')
    for (const m of forest) expect(m.areas.filter(a => a.k === 'wood').length, m.id).toBeGreaterThan(3)
    for (const m of maps) for (const w of m.areas.filter(a => a.k === 'wood')) {
      for (const p of [...m.points, ...m.goal.targets, ...m.entries, ...m.crossings, ...m.garrisons.flatMap(g => g.men)]) { expect(inPoly(p, w.pts), m.id).toBe(false); expect(Math.min(...w.pts.map(q => dist(p, q)))).toBeGreaterThan(50) }
    }
  })
  it('opens chapter by chapter, like the other games: nothing at first, everything once the campaign is won', () => {
    const un = (n: number) => skirmishUnlocks(CAMPAIGNS.map((_, i) => i < n), chapterUnlocks(CAMPAIGNS))
    expect(codesFor(SKIRMISH_CODES, { biome: null, goal: null, tier: null }, un(0))).toEqual([])
    let had = 0
    for (let n = 1; n <= CAMPAIGNS.length; n++) { const now = codesFor(SKIRMISH_CODES, { biome: null, goal: null, tier: null }, un(n)).length; expect(now, `chapter ${n}`).toBeGreaterThan(had); had = now }
    expect(had).toBe(SK_BIOMES.reduce((s, b) => s + SKIRMISH_CODES[b].length, 0))
  })
  it('there is a checked battle for every ground and every objective', () => {
    for (const biome of SK_BIOMES) for (const goal of SK_GOALS) expect(codesFor(SKIRMISH_CODES, { biome, goal, tier: null }).length, `${biome} ${goal}`).toBeGreaterThan(0)
  })
})
