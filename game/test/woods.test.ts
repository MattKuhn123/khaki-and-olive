// Thick woods (map lab): they wall off lanes. Nobody gets in, and nobody sees or shoots through.
import { describe, expect, it } from 'vitest'
import { woodPieces } from '../src/missions/custom'
import type { CustomMap } from '../src/data/maps'
import { World } from '../src/sim/world'

const pts = [{ x: 200, y: 100 }, { x: 400, y: 100 }, { x: 400, y: 300 }, { x: 200, y: 300 }]
const planted = () => { const w = new World(600, 400, woodPieces({ areas: [{ k: 'wood', pts }] } as unknown as CustomMap), 1); w.plantWoods([pts]); return w }

describe('Thick woods', () => {
  it('nobody can stand anywhere in them', () => {
    const W = planted()
    for (let x = 205; x < 400; x += 7) for (let y = 105; y < 300; y += 7) expect(W.pointBlocked(x, y), `${x},${y}`).toBe(true)
  })
  it('hide what is behind them, also from a man right at the edge, but not what is beside them', () => {
    const W = planted()
    expect(W.los({ x: 100, y: 200 }, { x: 500, y: 200 })).toBe(false)
    expect(W.los({ x: 188, y: 200 }, { x: 412, y: 200 })).toBe(false)
    expect(W.los({ x: 100, y: 50 }, { x: 500, y: 50 })).toBe(true)
    expect(W.los({ x: 100, y: 120 }, { x: 100, y: 300 })).toBe(true)
  })
  it('a map without woods sees as it always did', () => {
    expect(new World(600, 400, [], 1).los({ x: 100, y: 200 }, { x: 500, y: 200 })).toBe(true)
  })
})
