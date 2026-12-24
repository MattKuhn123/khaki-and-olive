import { describe, expect, it, vi } from 'vitest'
import { BIOMES } from '../src/data/biomes'
import { LOSS } from '../src/data/loss'
import { LOSS_ACTS } from '../src/data/loss-acts'
import { MAPS } from '../src/data/maps'
import { customMission } from '../src/missions/custom'
import { LOSS as COBALT } from '../src/packs/cobalt/loss'
import { LOSS_ACTS as COBALT_ACTS } from '../src/packs/cobalt/loss-acts'

// the films are drawn with the battle's figures, whose code asks the window about reduced motion
vi.hoisted(() => { Object.assign(globalThis, { window: globalThis }) })

describe('Films after a lost battle', () => {
  for (const [game, loss, acts] of [['army men', LOSS, LOSS_ACTS], ['Cobalt & Crimson', COBALT, COBALT_ACTS]] as const) it(`${game}: every ground has its own film and its own words from HQ, spoken before the film ends`, () => {
    const grounds = Object.keys(BIOMES)
    expect(new Set(grounds.map(id => acts[id])).size).toBe(grounds.length)
    for (const id of grounds) {
      expect(acts[id], id).toBeTruthy(); expect(loss.lines[id]?.length, id).toBeGreaterThan(0)
      for (const l of loss.lines[id]) expect(l.at + l.text.length * loss.film.typing / 1000, l.text).toBeLessThan(loss.film.seconds - loss.film.fade)
      for (const [when] of acts[id].cues) expect(when, id).toBeLessThan(loss.film.seconds)
    }
  })
  it('the ground a mission names is one with a film', () => {
    for (const m of MAPS.custom) expect(Object.keys(LOSS.lines), m.id).toContain(customMission(m.id).terrain.biome)
  })
})
