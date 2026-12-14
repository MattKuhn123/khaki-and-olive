// Area select (Halo Wars style, Matt's pick): with nobody picked, hold on the map and a circle grows under
// the finger or cursor. Slide while holding to paint it; letting go picks every squad it touched.
// With a squad picked, the same hold still gives an order. Sizes live in src/data/hud.ts (HUD.sweep).
import { describe, expect, it } from 'vitest'
import { HUD } from '../src/data/hud'
import { sweepRadius, sweptSquads } from '../src/ui/sweep'

const man = (x: number, y: number, alive = true) => ({ x, y, alive })
const sq = (...members: ReturnType<typeof man>[]) => ({ members })

describe('Area select: hold to sweep up several squads', () => {
  it(`the circle starts at ${HUD.sweep.startPx}px on screen and grows to ${HUD.sweep.maxPx}px over ${HUD.sweep.growSec}s of holding, then stops growing`, () => {
    expect(sweepRadius(0)).toBe(HUD.sweep.startPx)
    expect(sweepRadius(HUD.sweep.growSec / 2)).toBeCloseTo((HUD.sweep.startPx + HUD.sweep.maxPx) / 2, 6)
    expect(sweepRadius(HUD.sweep.growSec)).toBe(HUD.sweep.maxPx)
    expect(sweepRadius(HUD.sweep.growSec * 5)).toBe(HUD.sweep.maxPx)
  })
  it('with grow time 0 the circle is full size at once', () => {
    expect(sweepRadius(0, { startPx: 20, maxPx: 90, growSec: 0 })).toBe(90)
  })
  it('a squad is caught when any one of its living men is inside the circle', () => {
    const a = sq(man(0, 0), man(500, 0)), b = sq(man(300, 300))
    expect(sweptSquads([a, b], [{ x: 480, y: 0 }], 30)).toEqual([a])
  })
  it('dead men do not count: a squad whose only man in the circle is dead is not caught', () => {
    const a = sq(man(0, 0, false), man(500, 500))
    expect(sweptSquads([a], [{ x: 0, y: 0 }], 30)).toEqual([])
  })
  it('sliding paints the circle along the way: squads anywhere on the trail are caught', () => {
    const a = sq(man(0, 0)), b = sq(man(200, 0)), c = sq(man(200, 200))
    const trail = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 200, y: 0 }]
    expect(sweptSquads([a, b, c], trail, 40)).toEqual([a, b])
  })
})
