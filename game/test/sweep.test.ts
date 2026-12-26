// Area select (Halo Wars style, Matt's pick): with nobody picked, hold on the map and a circle grows under
// the finger or cursor. Slide while holding to paint it; letting go picks every squad it touched.
// With a squad picked, the same hold still gives an order. Sizes live in src/data/hud.ts (HUD.sweep).
import { describe, expect, it } from 'vitest'
import { HUD } from '../src/data/hud'
import { isDoubleTap, isSecondTap, sameType, stillPicked, sweepRadius, sweptSquads } from '../src/ui/sweep'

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

describe('Double-tap a squad: pick every squad of its type', () => {
  const r1 = { role: 'rifle' }, r2 = { role: 'rifle' }, mg1 = { role: 'special', special: 'mg' }, mg2 = { role: 'special', special: 'mg' }, tank = { role: 'special', special: 'tank' }
  const all = [r1, mg1, r2, tank, mg2]
  it('double-tapping a rifle squad picks every rifle squad', () => { expect(sameType(all, r2)).toEqual([r1, r2]) })
  it('each special is its own type: MG teams pick MG teams, not tanks', () => { expect(sameType(all, mg1)).toEqual([mg1, mg2]); expect(sameType(all, tank)).toEqual([tank]) })
  it(`the second tap counts only on the same squad, within ${HUD.pick.doubleTapMs} ms; slower, it is an ordinary tap (a picked card unpicks)`, () => {
    expect(isDoubleTap({ key: r1, t: 1000 }, r1, 1000 + HUD.pick.doubleTapMs)).toBe(true)
    expect(isDoubleTap({ key: r1, t: 1000 }, r1, 1001 + HUD.pick.doubleTapMs)).toBe(false)
    expect(isDoubleTap({ key: r1, t: 1000 }, r2, 1100)).toBe(false)
    expect(isDoubleTap(null, r1, 1100)).toBe(false)
  })
  it('on the map the second tap goes by place, so a tag that shifts under the finger cannot steal it', () => {
    const first = { t: 1000, at: { x: 100, y: 100 } }
    expect(isSecondTap(first, { x: 110, y: 95 }, 1100)).toBe(true)
    expect(isSecondTap(first, { x: 200, y: 100 }, 1100)).toBe(false)
    expect(isSecondTap(first, { x: 100, y: 100 }, 1001 + HUD.pick.doubleTapMs)).toBe(false)
    expect(isSecondTap({ t: 1000 }, { x: 100, y: 100 }, 1100)).toBe(false) // the first tap was on a card
  })
})

describe('When picked squads die', () => {
  const live = () => sq(man(0, 0), man(5, 0, false)), dead = () => sq(man(0, 0, false))
  it('a lone picked squad that dies leaves nobody picked', () => {
    expect(stillPicked(dead(), null)).toEqual({ picked: null, group: null })
  })
  it('a group keeps its survivors, even when the first of them is the one that died', () => {
    const a = dead(), b = live(), c = live(), left = stillPicked(a, [a, b, c])
    expect(left.picked).toBe(b); expect(left.group).toEqual([b, c])
  })
  it('a group with one survivor becomes a plain pick of that squad', () => {
    const a = dead(), b = live(), left = stillPicked(a, [a, b])
    expect(left.picked).toBe(b); expect(left.group).toBeNull()
  })
  it('nothing changes while they all live', () => {
    const a = live(), g = [a, live()]
    expect(stillPicked(a, g)).toEqual({ picked: a, group: g }); expect(stillPicked(a, g).group).toBe(g)
  })
})
