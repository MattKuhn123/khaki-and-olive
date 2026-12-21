// Everyday objects painted into maps (world bible: relics and wrong-sized landscape). Scenery only.
import { describe, expect, it } from 'vitest'
import { MAPS } from '../src/data/maps'
import { PROPS } from '../src/data/props'
const PROP_KINDS = Object.keys(PROPS)
import { resizeMap } from '../src/data/map-size'
import { customMission } from '../src/missions/custom'
import { INTELS } from '../src/data/intel'
import { propsForIntel } from '../src/sim/intel'

describe('Everyday objects', () => {
  it('there are four relics and four wrong-sized shapes, plus one object for every Intel file', () => {
    for (const k of ['button', 'can', 'cap', 'coin', 'groove', 'marble', 'match', 'ring']) expect(PROP_KINDS).toContain(k)
    for (const k of Object.keys(INTELS)) expect(PROP_KINDS, k).toContain(k)
  })
  it('every map that opens an Intel file shows that file\'s object', () => {
    for (const m of MAPS.custom) if (m.intel && PROPS[m.intel]) expect((m.props ?? []).map(q => q.k), m.id).toContain(m.intel)
  })
  it('picking a map\'s intel swaps the old file\'s object for the new one and keeps the rest', () => {
    const kinds = { cap: PROPS.cap, spoon: PROPS.spoon, fork: PROPS.fork }
    const start = [{ k: 'cap', x: 1, y: 1, r: 30, a: 0 }, { k: 'spoon', x: 5, y: 5, r: 90, a: 10 }]
    const next = propsForIntel(start, 'spoon', 'fork', kinds, { x: 50, y: 60 })
    expect(next.map(q => q.k)).toEqual(['cap', 'fork'])
    expect(next[1]).toMatchObject({ x: 50, y: 60, r: PROPS.fork.size[2] })
    expect(propsForIntel(start, 'spoon', 'spoon', kinds, { x: 0, y: 0 })).toEqual(start)
    expect(propsForIntel(start, 'spoon', undefined, kinds, { x: 0, y: 0 }).map(q => q.k)).toEqual(['cap'])
    expect(propsForIntel(undefined, undefined, 'nothing-drawn', kinds, { x: 0, y: 0 })).toEqual([])
  })
  it('every prop is a shape list with a name and a size range that holds its start size; at most one waits on each ground', () => {
    const grounds: string[] = []
    for (const [k, p] of Object.entries(PROPS)) {
      expect(p.name, k).toBeTruthy(); expect(p.shapes.length, k).toBeGreaterThan(0)
      const [lo, hi, start] = p.size; expect(lo <= start && start <= hi, k).toBe(true)
      for (const s of p.shapes) expect(['slab', 'bar', 'ball', 'box', 'ell', 'poly'], k).toContain(s.s)
      if (p.ground) grounds.push(p.ground)
    }
    expect(new Set(grounds).size).toBe(grounds.length)
  })
  it('every object on a real map is a known kind, sized, and inside the map', () => {
    for (const m of MAPS.custom) for (const q of m.props ?? []) {
      expect(PROP_KINDS, m.id).toContain(q.k)
      expect(q.r, m.id).toBeGreaterThan(0)
      expect(q.x >= 0 && q.x <= m.size.w && q.y >= 0 && q.y <= m.size.h, `${m.id} ${q.k}`).toBe(true)
    }
  })
  it('they reach the painter, and resizing the map moves them with it', () => {
    const m = MAPS.custom.find(c => c.props?.length)!
    expect(customMission(m.id).terrain.paint?.props).toEqual(m.props)
    const big = resizeMap(m, m.size.w * 2, m.size.h * 2)
    expect(big.props![0].x).toBe(m.props![0].x * 2)
  })
  it('they change nothing in a fight: no cover, no objective, no radio', () => {
    const m = MAPS.custom.find(c => c.props?.length)!, plain = { ...m, props: undefined }
    expect(m.obstacles.length).toBe(plain.obstacles.length)
    expect(JSON.stringify(m.briefing).toLowerCase()).not.toMatch(/bottle cap|button|match|coin|marble/)
  })
})
