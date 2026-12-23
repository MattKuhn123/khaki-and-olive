// Cobalt & Crimson as a whole: the campaign, missions, songs, intel and films must fit together. Nothing here says what
// a map, a line or a film contains, so every one of them can be changed in the labs without touching this file.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MAPS as ARMY_MAPS, type CustomMap } from '../src/data/maps'
import { POWER_STYLES } from '../src/data/power-styles'
import { customMission } from '../src/missions/custom'
import { BRIEFINGS, CAMPAIGNS } from '../src/packs/cobalt/briefings'
import { CINEMATICS } from '../src/packs/cobalt/cinematics'
import { ENDING } from '../src/packs/cobalt/ending'
import { FILM_SCENES } from '../src/packs/cobalt/film-scenes'
import { INTELS } from '../src/packs/cobalt/intel'
import { MAPS } from '../src/packs/cobalt/maps'
import { PROPS } from '../src/packs/cobalt/props'
import { THEMES } from '../src/packs/cobalt/songs'
import { finaleId } from '../src/sim/campaign'
import { Sim } from '../src/sim/sim'
import { place, run } from './helpers'

// the film scenes are drawn with the battle's figures, whose code asks the window about reduced motion
vi.hoisted(() => { Object.assign(globalThis, { window: globalThis }) })

const played = CAMPAIGNS.flatMap(c => c.slots.map(s => ('mission' in s ? s.mission : undefined))).filter((id): id is string => !!id)
const maps = MAPS.custom.filter(m => played.includes(m.id))

describe('Cobalt & Crimson', () => {
  it('every operation in the campaign is a real map with a briefing, once', () => {
    expect(new Set(played).size).toBe(played.length)
    for (const id of played) { expect(MAPS.custom.some(m => m.id === id), id).toBe(true); expect(BRIEFINGS[id], id).toBeTruthy() }
    expect(played).toContain(finaleId(CAMPAIGNS))
  })
  it('every operation has a song that exists', () => {
    for (const m of maps) expect(THEMES[m.music ?? ''], m.id).toBeTruthy()
  })
  it('every operation has intel, and the object itself lies on the map', () => {
    for (const m of maps) {
      expect(INTELS[m.intel ?? ''], m.id).toBeTruthy(); expect(PROPS[m.intel ?? ''], m.id).toBeTruthy()
      const p = m.props?.find(p => p.k === m.intel)
      expect(p, m.id).toBeTruthy(); expect(p!.x > 0 && p!.x < m.size.w && p!.y > 0 && p!.y < m.size.h, m.id).toBe(true)
    }
    for (const m of maps) for (const p of m.props ?? []) expect(PROPS[p.k], `${m.id} ${p.k}`).toBeTruthy()
  })
  it('every medal gets harder from bronze to gold', () => {
    for (const { id, medals: { speed, carnage, thrift } } of maps) { expect(speed[0], id).toBeLessThan(speed[1]); expect(carnage[0] > carnage[1] && carnage[1] > carnage[2], id).toBe(true); expect(thrift[0] > thrift[1] && thrift[1] > thrift[2], id).toBe(true) }
  })
  it('every chapter opens with a film, and the ending has its films', () => {
    for (const c of CAMPAIGNS) expect(CINEMATICS[c.opening ?? ''], c.title).toBeTruthy()
    expect(ENDING.reel.length).toBeGreaterThan(0); for (const id of ENDING.reel) expect(CINEMATICS[id], id).toBeTruthy()
  })
  it('every film has its song, its scene and every setting that scene slides by, and talks within its length', () => {
    for (const [id, f] of Object.entries(CINEMATICS)) {
      expect(THEMES[f.music], id).toBeTruthy(); expect(FILM_SCENES[f.scene], id).toBeTruthy()
      for (const L of FILM_SCENES[f.scene]) expect(f.depth[L.depth], `${id} ${L.depth}`).toBeTypeOf('number')
      for (const l of f.lines) expect(l.at + (l.text.length * f.typing) / 1000, `${id}: ${l.text}`).toBeLessThan(f.title === '' ? f.seconds : f.chapterAt)
      f.lines.forEach((l, i) => { const next = f.lines[i + 1]; if (next) expect(l.at + (l.text.length * f.typing) / 1000, `${id}: ${l.text}`).toBeLessThan(next.at) })
    }
  })
})

describe('A shield dome and the sweeping beam', () => {
  const saved = ARMY_MAPS.custom.slice()
  afterEach(() => { ARMY_MAPS.custom = saved.slice(); for (const k of Object.keys(POWER_STYLES)) delete (POWER_STYLES as Record<string, unknown>)[k] })
  const test: CustomMap = {
    id: 'c-domebeam', name: 'Test', sub: '', biome: 'desert', size: { w: 900, h: 600 },
    sectors: { xs: [300, 600], ys: [300] }, lines: [], areas: [], crossings: [], obstacles: [],
    points: [{ id: 'start', name: 'Start', x: 450, y: 560, r: 50, owner: 'khaki', base: true }],
    anchors: { rally: { x: 450, y: 570 }, rifles1: { x: 400, y: 560 }, rifles2: { x: 500, y: 560 } },
    tape: { x: 350, y: 520, w: 200, h: 80 }, garrisons: [], olive: [], entries: [{ x: 450, y: 15 }],
    goal: { type: 'destroy', survive: 600, road: 0, trucks: 3, need: 2, targets: [{ name: 'Rig', x: 450, y: 60 }] },
    beam: { target: 0, firstAt: 6, gap: 20, windup: 4, sweep: 6, arc: 60, len: 500, width: 30, dps: 300 }, briefing: { intro: 'Test', tip: '' },
    medals: { speed: [600, 800], carnage: [1000, 500, 100], thrift: [1, 3, 5] }, powers: ['smoke'], standardPowers: ['smoke'],
  }
  const burn = (dome: boolean) => {
    Object.assign(POWER_STYLES, { smoke: { as: 'dome' } }); ARMY_MAPS.custom = [...saved, test]
    const s = new Sim(customMission('c-domebeam'), { seed: 3, noRifles: true, powers: ['smoke'] }); s.cp = 99
    const under = place(s, 'khaki', ['rifle'], 450, 300).members[0], front = place(s, 'khaki', ['rifle'], 450, 140).members[0]
    run(s, 7); if (dome) s.callPower('smoke', { x: 450, y: 300 }); run(s, 10)
    return { under: under.alive, front: front.alive }
  }
  it('the dome shelters the men under it; a man in the open still burns', () => {
    expect(burn(false)).toEqual({ under: false, front: false })
    expect(burn(true)).toEqual({ under: true, front: false })
  })
})
