// How zooming works in the game: two fixed levels, Out (map icons) and In (plastic figures), switched with the zoom button, a pinch, or the mouse wheel.
// The level sizes live in src/data/hud.ts (HUD.zoom) and can be tuned in the HUD lab (/hud/).
import { describe, expect, it } from 'vitest'
import { HUD } from '../src/data/hud'
import { figuresAt, fingersOf, LEVEL_NAMES, startLevel, otherLevel, stepLevel, twoFingers, zoomLevels } from '../src/ui/zoom-levels'

const PHONE = { cw: 356, ch: 622 }   // the map area of an upright phone
const LAPTOP = { cw: 1022, ch: 646 } // the map area of a laptop screen
const pxPerMap = (v: { cw: number; ch: number }, W: number, H: number, zoom: number) => Math.min(v.cw / W, v.ch / H) * zoom

describe('Zoom: two fixed levels', () => {
  it(`there are exactly two levels: ${LEVEL_NAMES.join(' and ')}; In is closer than Out`, () => {
    expect(LEVEL_NAMES).toHaveLength(2)
    for (const v of [PHONE, LAPTOP]) {
      const z = zoomLevels(v.cw, v.ch, 1500, 950)
      expect(z).toHaveLength(2); expect(z[0]).toBeLessThan(z[1])
    }
  })
  it('zoomed out shows map icons; zoomed in shows the plastic figures', () => {
    expect([0, 1].map(figuresAt)).toEqual([false, true])
  })
  it('one zoom button switches between the two: in when zoomed out, out when zoomed in', () => {
    expect(otherLevel(0)).toBe(1); expect(otherLevel(1)).toBe(0)
  })
  it('the mouse wheel and a pinch zoom in or out; doing it again at either end does nothing', () => {
    expect(stepLevel(0, 1)).toBe(1); expect(stepLevel(1, 1)).toBe(1)
    expect(stepLevel(1, -1)).toBe(0); expect(stepLevel(0, -1)).toBe(0)
  })
  it(`a game opens zoomed out, on phone and laptop`, () => {
    expect(startLevel(PHONE.cw)).toBe(0); expect(startLevel(LAPTOP.cw)).toBe(0)
  })
  it(`phone levels are counted from the view where a Sandbox-sized map fills the screen's height (Out ×${HUD.zoom.phoneOut}, In ×${HUD.zoom.phoneIn}); laptop levels from the whole Sandbox-sized map on screen (Out ×${HUD.zoom.laptopOut}, In ×${HUD.zoom.laptopIn}), so laptop figures come out bigger`, () => {
    const p = zoomLevels(PHONE.cw, PHONE.ch, 1500, 950), l = zoomLevels(LAPTOP.cw, LAPTOP.ch, 1500, 950)
    const pBase = Math.max(PHONE.cw / 1500, PHONE.ch / 950), lBase = Math.min(LAPTOP.cw / 1500, LAPTOP.ch / 950)
    for (const [i, k] of [HUD.zoom.phoneOut, HUD.zoom.phoneIn].entries()) expect(pxPerMap(PHONE, 1500, 950, p[i])).toBeCloseTo(Math.max(pBase * k, PHONE.cw / 1500, PHONE.ch / 950), 6) // a short map still fills the height
    for (const [i, k] of [HUD.zoom.laptopOut, HUD.zoom.laptopIn].entries()) expect(pxPerMap(LAPTOP, 1500, 950, l[i])).toBeCloseTo(lBase * k, 6)
  })
  it('on a bigger map every level shows soldiers at the same size as on Sandbox: you pan further, the men stay as big', () => {
    for (const v of [PHONE, LAPTOP]) {
      const small = zoomLevels(v.cw, v.ch, 1500, 950), big = zoomLevels(v.cw, v.ch, 4800, 3200)
      // (Out on a phone is held closer on a short map, so it can't leave empty bands: next rule)
      for (const i of v === PHONE ? [1] : [0, 1]) expect(pxPerMap(v, 4800, 3200, big[i])).toBeCloseTo(pxPerMap(v, 1500, 950, small[i]), 6)
    }
  })
  it('on a phone the map always fills the height: no empty bands above and below it', () => {
    for (const [W, H] of [[1500, 950], [2400, 1600], [4800, 3200]]) for (const z of zoomLevels(PHONE.cw, PHONE.ch, W, H)) expect(pxPerMap(PHONE, W, H, z) * H).toBeGreaterThanOrEqual(PHONE.ch - 1e-6)
  })
  it('no level zooms out past the whole map', () => {
    for (const v of [PHONE, LAPTOP]) for (const [W, H] of [[600, 400], [1500, 950], [4800, 3200]]) for (const z of zoomLevels(v.cw, v.ch, W, H)) expect(z).toBeGreaterThanOrEqual(1)
  })
  it(`a step glides over ${HUD.zoom.glide}s instead of jumping (0 would snap)`, () => {
    expect(HUD.zoom.glide).toBeGreaterThanOrEqual(0); expect(HUD.zoom.glide).toBeLessThan(1)
  })
})

describe('Two fingers on a phone: pan or pinch', () => {
  const at = (ax: number, ay: number, bx: number, by: number) => fingersOf({ x: ax, y: ay }, { x: bx, y: by })
  const start = at(100, 300, 200, 300), P = 0.35
  it('spreading two fingers zooms in; pinching them together zooms out', () => {
    expect(twoFingers(start, at(75, 300, 225, 300), P)).toBe('in')
    expect(twoFingers(start, at(125, 300, 175, 300), P)).toBe('out')
  })
  it('one finger may stay still while the other does the pinching', () => {
    expect(twoFingers(start, at(100, 300, 250, 300), P)).toBe('in')
  })
  it('two fingers moving together pan, even when the gap between them drifts', () => {
    expect(twoFingers(start, at(100, 340, 200, 340), P)).toBe('pan')
    expect(twoFingers(start, at(90, 380, 230, 380), P)).toBe('pan')
  })
  it('a small change of the gap is neither: it takes the share set in the HUD lab, and at least 40 px', () => {
    expect(twoFingers(start, at(95, 300, 215, 300), P)).toBeNull()
    expect(twoFingers(at(100, 300, 140, 300), at(95, 300, 155, 300), P)).toBeNull()
    expect(twoFingers(start, at(75, 300, 225, 300), 0.8)).toBeNull()
  })
})
