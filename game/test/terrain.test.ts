// How each kind of ground looks (src/data/biomes.ts, tuned in the terrain lab /terrain/).
// These rules check the looks are complete and sensible, never the colours themselves: Matt tunes those.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BIOMES, biomeLook } from '../src/data/biomes'

type Leaf = [path: string, value: unknown]
const leaves = (o: any, pre = ''): Leaf[] => Object.entries(o).flatMap(([k, v]) =>
  v && typeof v === 'object' ? leaves(v, pre + k + '.') : [[pre + k, v] as Leaf])
const ids = Object.keys(BIOMES) as (keyof typeof BIOMES)[]
const shape = (id: keyof typeof BIOMES) => leaves(BIOMES[id]).map(([p]) => p)
/** The settings that aren't one of the times of day (test/light.test.ts has those). */
const plain = () => shape('desert').filter(p => !p.startsWith('light.'))
const COLOUR = /^#([0-9a-f]{6}|[0-9a-f]{8})$/i
const CHOICES: Record<string, string[]> = {
  'ground.marks': ['curve', 'reed', 'none'], 'scrub.style': ['bush', 'pine'], 'buildings.solid': ['roof', 'yard'],
  'road.style': ['dirt', 'street', 'packed', 'causeway'], 'cliff.touch': ['sand', 'snow', 'moss', 'brick', 'none'],
}

describe('The look of each kind of ground', () => {
  it('there are four grounds today: desert, alpine, swamp and town, each with its own name', () => {
    expect(ids.sort()).toEqual(['alpine', 'desert', 'swamp', 'urban'])
    const names = ids.map(id => BIOMES[id].name.trim())
    expect(names.every(n => n.length > 0)).toBe(true)
    expect(new Set(names).size).toBe(names.length)
  })
  it('every ground sets every look setting (none can be missing or extra)', () => {
    for (const id of ids) expect(shape(id), id).toEqual(shape('desert'))
  })
  it('every colour is #rrggbb, or #rrggbbaa when see-through', () => {
    for (const id of ids) for (const [p, v] of leaves(BIOMES[id])) if (typeof v === 'string' && p !== 'name' && !(p in CHOICES)) expect(v, `${id}.${p}`).toMatch(COLOUR)
  })
  it('the drawing choices are ones the painter knows', () => {
    for (const id of ids) for (const [p, opts] of Object.entries(CHOICES)) expect(opts, `${id}.${p}`).toContain(leaves(BIOMES[id]).find(l => l[0] === p)![1])
  })
  it('counts and sizes are never negative; the light share of patches is between 0 and 1', () => {
    for (const id of ids) {
      const G = BIOMES[id].ground
      for (const k of ['patches', 'patchSize', 'markCount', 'markLength', 'markSpread', 'markWidth', 'specks'] as const) expect(G[k], `${id}.ground.${k}`).toBeGreaterThanOrEqual(0)
      expect(G.patchLightShare).toBeGreaterThanOrEqual(0); expect(G.patchLightShare).toBeLessThanOrEqual(1)
      expect(BIOMES[id].buildings.roofs.length, `${id} roofs`).toBeGreaterThan(0)
    }
  })
  it('a map with an unknown ground is painted as desert rather than failing', () => {
    expect(biomeLook('moon')).toBe(BIOMES.desert)
  })
  it('every look setting is used by the painter, so no dead setting can hide in the file', () => {
    const painter = readFileSync('src/render/terrain.ts', 'utf8') + readFileSync('src/render/renderer.ts', 'utf8')
    const unused = plain().filter(p => p !== 'name' && !/\.\d+$/.test(p) && !painter.includes('.' + p.split('.').pop()))
    expect(unused, 'look settings nothing draws').toEqual([])
  })
  it('the terrain lab has a control for every look setting', () => {
    const lab = readFileSync('src/terrain-lab.ts', 'utf8')
    const missing = plain().filter(p => !lab.includes(`path: '${p}'`))
    expect(missing, 'settings with no control in the terrain lab').toEqual([])
  })
})
