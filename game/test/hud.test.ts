// How the screen around the battle behaves: what floats over your men, and where the radio talks.
// Every switch here lives in src/data/hud.ts and can be flipped in the HUD lab (/hud/).
import { describe, expect, it } from 'vitest'
import { HUD } from '../src/data/hud'
import { badgeAlarm, clearOf, edgeMarks, heatOf, placeTag, radioHome, tagShowsWords } from '../src/ui/map-tags'
import { arena, run } from './helpers'

describe('The screen: keeping the map clear', () => {
  it(`squad tags over your men follow the HUD setting (now: ${HUD.map.squadTags}); with "picked", only the squad you picked spells out what it is doing`, () => {
    expect(['full', 'picked', 'letter', 'off']).toContain(HUD.map.squadTags)
    expect(tagShowsWords('picked', true)).toBe(true)
    expect(tagShowsWords('picked', false)).toBe(false)
  })
  it('the HUD lab can switch squad tags to full words, letters only, or none', () => {
    expect(tagShowsWords('full', false)).toBe(true)
    expect(tagShowsWords('letter', true)).toBe(false)
    expect(tagShowsWords('off', true)).toBe(false)
  })
  it('a letter badge glows orange while its squad is pinned, attacking or trading shots, and stays dark otherwise', () => {
    for (const a of ['pinned', 'attack', 'flank', 'pin', 'capture', 'fighting'] as const) expect(badgeAlarm(heatOf(a))).toBe(true)
    for (const a of ['waiting', 'moving', 'cover', 'regroup', 'escort'] as const) expect(badgeAlarm(heatOf(a))).toBe(false)
  })
  it('a squad sitting quietly at the start has a dark badge', () => {
    const sim = arena({ rifles: true })
    run(sim, 2)
    expect(badgeAlarm(heatOf(sim.activity(sim.squads[0])))).toBe(false)
  })
  it('a squad off screen gets only a small letter chip pressed against the map edge, pointing the way to it', () => {
    const view = { x: 0, y: 0, w: 390, h: 600 }
    const [on, off] = edgeMarks([{ x: 200, y: 300 }, { x: 900, y: 320 }], view, 18)
    expect(on).toBeNull()
    expect(off!.edge).toBe('right'); expect(view.w - off!.x).toBeLessThan(20); expect(Math.abs(off!.ang)).toBeLessThan(0.2)
  })
  it('chips on the map edge slide out from under the zoom buttons, still in a row', () => {
    const view = { x: 0, y: 0, w: 400, h: 600 }, keep = { x: 300, y: 5, w: 95, h: 42 }
    const marks = edgeMarks([{ x: 290, y: -400 }, { x: 330, y: -300 }, { x: 420, y: -300 }], view, 18)
    clearOf(marks, keep, view, 18)
    const xs = marks.map(m => m!.x).sort((a, b) => a - b)
    expect(marks.every(m => m!.edge === 'top' && m!.x + 9 <= keep.x)).toBe(true)
    expect(xs[1] - xs[0]).toBeGreaterThanOrEqual(21); expect(xs[2] - xs[1]).toBeGreaterThanOrEqual(21)
  })
  it('nine squads off the same edge line up along it, never piling inward over the map or on top of each other', () => {
    const view = { x: 0, y: 0, w: 390, h: 600 }
    const marks = edgeMarks(Array.from({ length: 9 }, (_, i) => ({ x: 800, y: 280 + i * 4 })), view, 18)
    const ys = marks.map(m => m!.y).sort((a, b) => a - b)
    for (const m of marks) expect(m!.x).toBe(marks[0]!.x)
    for (let i = 1; i < ys.length; i++) expect(ys[i] - ys[i - 1]).toBeGreaterThanOrEqual(18)
    for (const y of ys) { expect(y).toBeGreaterThan(0); expect(y).toBeLessThan(600) }
  })
  it('a tag never sits on soldiers if it can help it: above its men, else below them, and never on another tag', () => {
    const above = { x: 0, y: 0, w: 60, h: 18 }, below = { x: 0, y: 60, w: 60, h: 18 }
    expect(placeTag([above, below], [], [])).toBe(above)
    expect(placeTag([above, below], [{ x: 10, y: 10, w: 16, h: 16 }], [])).toBe(below)
    expect(placeTag([above, below], [{ x: 10, y: 10, w: 16, h: 16 }, { x: 10, y: 62, w: 16, h: 16 }], [below])).toBe(above)
  })
  it(`the radio never covers the map: a strip under it on phones, a log in the side panel on laptops (${HUD.radio.laptopLines} lines)`, () => {
    expect(radioHome(true)).toBe('map')
    expect(radioHome(false)).toBe('panel')
  })
})
