// Everyday objects painted into maps (world bible: relics and wrong-sized landscape). Scenery only.
import { describe, expect, it } from 'vitest'
import { MAPS, PROP_KINDS } from '../src/data/maps'
import { resizeMap } from '../src/data/map-size'
import { customMission } from '../src/missions/custom'

describe('Everyday objects', () => {
  it('there are four relics and four wrong-sized shapes', () => {
    expect([...PROP_KINDS].sort()).toEqual(['button', 'can', 'cap', 'coin', 'groove', 'marble', 'match', 'ring'])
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
