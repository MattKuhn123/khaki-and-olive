// How zooming works in the game: three fixed levels, stepped with + and − (or one mouse-wheel notch).
// The level sizes live in src/data/hud.ts (HUD.zoom) and can be tuned in the HUD lab (/hud/).
import { describe, expect, it } from 'vitest'
import { HUD } from '../src/data/hud'
import { figuresAt, LEVEL_NAMES, startLevel, stepLevel, zoomLevels } from '../src/ui/zoom-levels'

const PHONE = { cw: 356, ch: 622 }   // the map area of an upright phone
const LAPTOP = { cw: 1022, ch: 646 } // the map area of a laptop screen
const pxPerMap = (v: { cw: number; ch: number }, W: number, H: number, zoom: number) => Math.min(v.cw / W, v.ch / H) * zoom

describe('Zoom: three fixed levels', () => {
  it(`there are exactly three levels: ${LEVEL_NAMES.join(', ')}; each one is closer than the last`, () => {
    expect(LEVEL_NAMES).toHaveLength(3)
    for (const v of [PHONE, LAPTOP]) {
      const z = zoomLevels(v.cw, v.ch, 1500, 950)
      expect(z[0]).toBeLessThan(z[1]); expect(z[1]).toBeLessThan(z[2])
    }
  })
  it('the plastic figures show only at Close; Far and Middle show map icons', () => {
    expect([0, 1, 2].map(figuresAt)).toEqual([false, false, true])
  })
  it('+ steps one level in and − one level out, never past Far or Close', () => {
    expect(stepLevel(0, 1)).toBe(1); expect(stepLevel(1, 1)).toBe(2); expect(stepLevel(2, 1)).toBe(2)
    expect(stepLevel(2, -1)).toBe(1); expect(stepLevel(0, -1)).toBe(0)
  })
  it(`a phone opens on Middle, where a Sandbox-sized map fills the screen's height (×${HUD.zoom.phoneMiddle}); a laptop opens on Far`, () => {
    expect(startLevel(PHONE.cw)).toBe(1); expect(startLevel(LAPTOP.cw)).toBe(0)
    const z = zoomLevels(PHONE.cw, PHONE.ch, 1500, 950)
    expect(pxPerMap(PHONE, 1500, 950, z[1])).toBeCloseTo((PHONE.ch / 950) * HUD.zoom.phoneMiddle, 6)
  })
  it(`phone levels are counted from that view (Far ×${HUD.zoom.phoneFar}, Close ×${HUD.zoom.phoneClose}); laptop levels from the whole Sandbox-sized map on screen (×${HUD.zoom.laptopFar}, ×${HUD.zoom.laptopMiddle}, ×${HUD.zoom.laptopClose}), so laptop figures come out bigger`, () => {
    const p = zoomLevels(PHONE.cw, PHONE.ch, 1500, 950), l = zoomLevels(LAPTOP.cw, LAPTOP.ch, 1500, 950)
    const pBase = Math.max(PHONE.cw / 1500, PHONE.ch / 950), lBase = Math.min(LAPTOP.cw / 1500, LAPTOP.ch / 950)
    expect(pxPerMap(PHONE, 1500, 950, p[0])).toBeCloseTo(Math.max(pBase * HUD.zoom.phoneFar, PHONE.cw / 1500), 6)
    expect(pxPerMap(PHONE, 1500, 950, p[2])).toBeCloseTo(pBase * HUD.zoom.phoneClose, 6)
    for (const [i, k] of [HUD.zoom.laptopFar, HUD.zoom.laptopMiddle, HUD.zoom.laptopClose].entries()) expect(pxPerMap(LAPTOP, 1500, 950, l[i])).toBeCloseTo(lBase * k, 6)
  })
  it('on a bigger map every level shows soldiers at the same size as on Sandbox: you pan further, the men stay as big', () => {
    for (const v of [PHONE, LAPTOP]) {
      const small = zoomLevels(v.cw, v.ch, 1500, 950), big = zoomLevels(v.cw, v.ch, 4800, 3200)
      for (const i of [1, 2]) expect(pxPerMap(v, 4800, 3200, big[i])).toBeCloseTo(pxPerMap(v, 1500, 950, small[i]), 6)
    }
  })
  it('no level zooms out past the whole map', () => {
    for (const v of [PHONE, LAPTOP]) for (const [W, H] of [[600, 400], [1500, 950], [4800, 3200]]) for (const z of zoomLevels(v.cw, v.ch, W, H)) expect(z).toBeGreaterThanOrEqual(1)
  })
  it(`a step glides over ${HUD.zoom.glide}s instead of jumping (0 would snap)`, () => {
    expect(HUD.zoom.glide).toBeGreaterThanOrEqual(0); expect(HUD.zoom.glide).toBeLessThan(1)
  })
})
