// The Intel file: a blueprint is a few solid parts drawn as lines; a file opens when its map is won with all three medals.
import { describe, expect, it } from 'vitest'
import { INTELS } from '../src/data/intel'
import { clampView, partsToSegments, project, reach, startView } from '../src/render/blueprint'
import { intelFile, medalsMissing } from '../src/sim/intel'

describe('Intel blueprints', () => {
  it('a box is 12 edges and a sphere is three rings', () => {
    expect(partsToSegments([{ k: 'box', x: 0, y: 0, z: 0, w: 10, h: 10, d: 10 }])).toHaveLength(12)
    expect(partsToSegments([{ k: 'sphere', x: 0, y: 0, z: 0, r: 10 }])).toHaveLength(60)
  })
  it('a cylinder stands on its axis and can taper to a cone end', () => {
    const s = partsToSegments([{ k: 'cyl', x: 0, y: 0, z: 0, r: 10, h: 20, r2: 4 }])
    const ys = new Set(s.flatMap(([a, b]) => [a[1], b[1]]))
    expect([...ys].sort((a, b) => a - b)).toEqual([-10, 10])
    expect(Math.max(...s.flatMap(([a, b]) => [Math.hypot(a[0], a[2]), Math.hypot(b[0], b[2])]))).toBeCloseTo(10)
  })
  it('turning the view moves a point sideways and zooming scales it; the view is kept in bounds', () => {
    const fit = 50, a = project([20, 0, 0], { yaw: 0, pitch: 0, zoom: 1 }, fit), b = project([20, 0, 0], { yaw: Math.PI / 2, pitch: 0, zoom: 1 }, fit)
    expect(a[0]).toBeGreaterThan(19); expect(Math.abs(b[0])).toBeLessThan(1)
    expect(project([20, 0, 0], { yaw: 0, pitch: 0, zoom: 2 }, fit)[0]).toBeGreaterThan(a[0] * 1.9)
    expect(clampView({ ...startView(), pitch: 9, zoom: 99 })).toMatchObject({ pitch: 1.45, zoom: 4 })
    expect(clampView({ ...startView(), zoom: 0 }).zoom).toBe(0.45)
  })
  it('every object in the Intel file has a name, a tag, a guess and parts that stay finite, in a sensible size', () => {
    for (const [id, i] of Object.entries(INTELS)) {
      expect(i.name.trim(), id).toBeTruthy(); expect(i.tag.trim(), id).toBeTruthy(); expect(i.guess.trim().length, id).toBeGreaterThan(40)
      const segs = partsToSegments(i.parts); expect(segs.length, id).toBeGreaterThan(0)
      expect(segs.flat(2).every(Number.isFinite), id).toBe(true)
      expect(reach(segs), id).toBeLessThan(400)
    }
  })
})

const ids = ['tin', 'cog']
const FILE = Object.fromEntries(ids.map(id => [id, { name: id, tag: id, guess: id, parts: [] }]))
describe('Intel unlocking', () => {
  const M = [{ id: 'a', name: 'Operation A', intel: ids[0] }, { id: 'b', name: 'Operation B', intel: ids[1] }, { id: 'c', name: 'Operation C', intel: ids[0] }, { id: 'd' , name: 'Operation D' }, { id: 'e', name: 'Operation E', intel: 'gone' }]
  const all = { won: true, speed: 1, carnage: 3, thrift: 2 }
  it('lists each file once, in the order the operations use them; none open before a win', () => {
    const f = intelFile(M, () => ({}), FILE)
    expect(f.map(r => r.id)).toEqual([ids[0], ids[1]]); expect(f.every(r => !r.unlocked)).toBe(true)
  })
  it('a win alone is not enough: all three medals, any rank', () => {
    expect(intelFile(M, id => id === 'a' ? { won: true, speed: 1, carnage: 1 } : {}, FILE)[0].unlocked).toBe(false)
    expect(intelFile(M, id => id === 'a' ? all : {}, FILE)[0].unlocked).toBe(true)
    expect(medalsMissing({ won: true, speed: 1, carnage: 1 })).toEqual(['thrift'])
  })
  it('medals without a win do not open it, and a file shared by two maps opens on either', () => {
    expect(intelFile(M, id => id === 'a' ? { speed: 0, carnage: 2, thrift: 2 } : {}, FILE)[0].unlocked).toBe(false)
    expect(intelFile(M, id => id === 'c' ? all : {}, FILE)[0].unlocked).toBe(true)
  })
  it('a locked file names the first map that uses it and says which medals it still needs', () => {
    const r = intelFile(M, id => id === 'a' ? { won: true, speed: 2 } : {}, FILE)[0]
    expect(r.from).toBe('Operation A'); expect(r.won).toBe(true); expect(r.missing).toEqual(['carnage', 'thrift'])
  })
  it('intel that was taken out of the file is not listed', () => { expect(intelFile(M, () => all, FILE).some(r => r.id === 'gone')).toBe(false) })
})
