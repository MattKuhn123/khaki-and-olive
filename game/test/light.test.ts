// Time of day: the light a map is painted in (src/render/light.ts, colours in src/data/biomes.ts).
// Like the ground looks, these check it's complete and sensible, never the colours themselves.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BIOMES, DEFAULT_TIME, TIMES, type TimeOfDay } from '../src/data/biomes'
import { LOOK } from '../src/data/look'
import { MAPS } from '../src/data/maps'
import { customMission } from '../src/missions/custom'
import { SK_BIOMES, skirmishMap, skirmishTime } from '../src/missions/skirmish'
import { dressed, variedPal } from '../src/render/figures'
import { inLight, lightOf, litLook, outlines } from '../src/render/light'

const times = Object.keys(TIMES) as TimeOfDay[], grounds = Object.keys(BIOMES) as (keyof typeof BIOMES)[]
describe('Time of day', () => {
  it('every ground has a light for every time of day, with four bands of ground', () => {
    for (const b of grounds) { expect(Object.keys(BIOMES[b].light).sort(), b).toEqual([...times].sort()); for (const t of times) { expect(BIOMES[b].light[t].ramp.length, `${b} ${t}`).toBe(4); expect(BIOMES[b].light[t].shadowLength).toBeGreaterThanOrEqual(0) } }
  })
  it('a map with no time of day, or one nobody knows, gets the usual light', () => {
    expect(lightOf('desert')).toBe(BIOMES.desert.light[DEFAULT_TIME])
    expect(lightOf('swamp', 'teatime')).toBe(BIOMES.swamp.light[DEFAULT_TIME])
  })
  it('every map in the game is fought at a time of day the game knows, and the painter gets it', () => {
    for (const m of MAPS.custom) { if (m.time) expect(times, m.id).toContain(m.time); expect(customMission(m.id).terrain.time).toBe(m.time) }
  })
  it('a Skirmish code always has the same time of day, and every one comes up', () => {
    for (const biome of SK_BIOMES) expect(skirmishMap({ biome, n: 5 }).time).toBe(skirmishTime({ biome, n: 5 }))
    expect(new Set(Array.from({ length: 60 }, (_, n) => skirmishTime({ biome: 'desert', n }))).size).toBe(times.length)
  })
  it('tinting keeps a colour see-through, white changes nothing, and the ground settings are left as they were', () => {
    expect(inLight('#80402059', '#ffffff')).toBe('#80402059')
    expect(inLight('#ffffff', '#336699')).toBe('#336699')
    const was = JSON.stringify(BIOMES.desert); litLook('desert', BIOMES.desert.light.night); expect(JSON.stringify(BIOMES.desert)).toBe(was)
  })
  it('the bands of ground are closed loops, also where high ground runs off the map', () => {
    const cols = 12, rows = 9, all = new Float32Array(cols * rows).fill(1), [loop, ...rest] = outlines(all, cols, rows, 0.5)
    expect(rest).toEqual([]); expect(loop.length).toBe(2 * (cols - 2 + rows - 2))
    // two separate hills: two loops
    const two = new Float32Array(cols * rows); two[3 * cols + 3] = 1; two[5 * cols + 8] = 1
    expect(outlines(two, cols, rows, 0.5).length).toBe(2)
  })
  it('gear gets its own side\'s colours, also when both sides are drawn brighter, and the man\'s own colours are left as they were', () => {
    for (const side of ['khaki', 'olive', 'ally'] as const) for (const by of [1, 1.5]) {
      const own = variedPal(side), was = JSON.stringify(own), P = dressed(own, by)
      expect(JSON.stringify(own)).toBe(was); expect(own.gear).toBeUndefined()
      expect(Object.keys(P.gear!).sort()).toEqual(Object.keys(LOOK.gearColors[side]).sort())
      if (by === 1) for (const k of ['helmet', 'gun', 'straps', 'pack'] as const) expect(P.gear![k].col).toBe(LOOK.gearColors[side][k])
      for (const t of [P, ...Object.values(P.gear!)]) expect(t.col).toMatch(/^#[0-9a-f]{6}$/)
    }
  })
  it('the terrain lab has a control for every light setting', () => {
    const lab = readFileSync('src/terrain-lab.ts', 'utf8')
    for (const k of Object.keys(BIOMES.desert.light.noon)) expect(lab, k).toContain('path: `light.${t}.' + k)
  })
})
