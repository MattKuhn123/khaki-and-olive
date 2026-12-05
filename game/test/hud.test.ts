// How the screen around the battle behaves: what floats over your men, and where the radio talks.
// Every switch here lives in src/data/hud.ts and can be flipped in the HUD lab (/hud/).
import { describe, expect, it } from 'vitest'
import { HUD } from '../src/data/hud'
import { badgeAlarm, heatOf, radioHome, tagShowsWords } from '../src/ui/map-tags'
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
    for (const a of ['waiting', 'moving', 'cover', 'dugin', 'regroup', 'escort', 'fallback'] as const) expect(badgeAlarm(heatOf(a))).toBe(false)
  })
  it('a squad sitting quietly at the start has a dark badge', () => {
    const sim = arena({ rifles: true })
    run(sim, 2)
    expect(badgeAlarm(heatOf(sim.activity(sim.squads[0])))).toBe(false)
  })
  it(`the radio never covers the map: a strip under it on phones, a log in the side panel on laptops (${HUD.radio.laptopLines} lines)`, () => {
    expect(radioHome(true)).toBe('map')
    expect(radioHome(false)).toBe('panel')
  })
})
