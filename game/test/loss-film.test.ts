import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { LOSS } from '../src/data/loss'
import { BIOMES } from '../src/data/biomes'
import { MAPS } from '../src/data/maps'
import { customMission } from '../src/missions/custom'

describe('Films after a lost battle', () => {
  it('every ground has its own film and its own words from HQ, spoken before the film ends', () => {
    const player = readFileSync('src/ui/loss-film.ts', 'utf8'), acts = /const ACTS[^=]*= \{([^}]*)\}/.exec(player)![1]
    for (const id of Object.keys(BIOMES)) {
      expect(acts, id).toMatch(new RegExp(`\\b${id}:`))
      expect(LOSS.lines[id]?.length, id).toBeGreaterThan(0)
      for (const l of LOSS.lines[id]) expect(l.at + l.text.length * LOSS.film.typing / 1000).toBeLessThan(LOSS.film.seconds - LOSS.film.fade)
    }
  })
  it('the ground a mission names is one with a film', () => {
    for (const m of MAPS.custom) expect(Object.keys(LOSS.lines), m.id).toContain(customMission(m.id).terrain.biome)
  })
})
