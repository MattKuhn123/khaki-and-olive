import { describe, expect, it } from 'vitest'
import { GEAR, GEAR_DEFAULT, HATS, HULLS, PACKS, TANK_KIT, TURRETS, WORN, type GearPt, type GearShape } from '../src/data/gear'
import { LOOK } from '../src/data/look'

// Gear is drawn from shape lists (data/gear.ts), so a new game can bring its own weapons.
const ROLES = ['col', 'deep', 'light', 'ink', 'steel', 'brass', 'shine', 'flame']
const isColor = (c: string) => ROLES.includes(c) || /^#[0-9a-f]{3,8}$/i.test(c) || /^rgba?\(/.test(c)
const points = (g: GearShape): GearPt[] => (g.s === 'slab' || g.s === 'bar' ? [g.a, g.b] : g.s === 'poly' ? g.pts : [g.p])

describe('gear shape lists', () => {
  const pieces = [...Object.entries(GEAR), ...Object.entries(HATS), ...Object.entries(PACKS), ...Object.entries(WORN)]
  it('every weapon has a side view, every piece a name', () => {
    for (const [k, g] of Object.entries(GEAR)) expect(g.side.length, k).toBeGreaterThan(0)
    for (const [k, g] of pieces) expect(g.name, k).toBeTruthy()
  })
  it('every hat has all three views, every pack a back and side view', () => {
    for (const [k, g] of Object.entries(HATS)) { expect(g.side.length && g.front?.length && g.back?.length, k).toBeTruthy(); expect(g.on, k).toBe('head') }
    for (const [k, g] of Object.entries(PACKS)) { expect(g.back, k).toBeTruthy(); expect(g.on, k).toBe('pack') }
  })
  it('every kit wears a hat and pack that exist, and every switchable piece of kit has a drawing', () => {
    for (const [kind, kit] of Object.entries(LOOK.kits as Record<string, { hat: string; pack: string }>)) { expect(HATS[kit.hat], `${kind} hat`).toBeTruthy(); expect(PACKS[kit.pack], `${kind} pack`).toBeTruthy() }
    for (const k of ['plates', 'crossbelts', 'bandolier', 'pouches', 'canteen', 'radio']) expect(WORN[k], k).toBeTruthy()
  })
  it('every shape is well formed', () => {
    for (const [k, g] of pieces) for (const view of [g.side, g.top, g.end, g.low, g.rear, g.front, g.back, g.kneel, g.torso]) for (const s of view ?? []) {
      for (const p of points(s)) { expect(p.length === 2 || (p.length === 3 && [1, -1].includes(p[2])), k).toBe(true); expect(p.every(Number.isFinite), k).toBe(true) }
      if (s.c) expect(isColor(s.c), `${k}: ${s.c}`).toBe(true)
      if (s.s === 'poly') { expect(s.pts.length, k).toBeGreaterThanOrEqual(2); for (const i of s.curve ?? []) expect(i > 0 && i < s.pts.length - 1, k).toBe(true); for (const i of s.cubic ?? []) expect(i > 0 && i < s.pts.length - 2, k).toBe(true) }
    }
  })
  it('the defaults exist and sit where they belong', () => {
    for (const [hand, k] of Object.entries(GEAR_DEFAULT)) { expect(GEAR[k], k).toBeTruthy(); expect(GEAR[k].on).toBe(hand === 'tanks' ? 'back' : 'hands') }
  })
  it('every kit names a piece its soldier can carry', () => {
    for (const [kind, kit] of Object.entries(LOOK.kits as Record<string, { gun: string }>)) {
      if (!kit.gun) continue
      const g = GEAR[kit.gun]
      expect(g, `${kind}: ${kit.gun}`).toBeTruthy()
      expect(g.on, kind).toBe(g.fits === 'flame' ? 'back' : 'hands')
    }
  })
  it('tanks: every look picks a turret that exists, every turret has a main gun, every extra a switch', () => {
    const looks = [LOOK.tank, ...Object.values(LOOK.tankOwn)] as unknown as Record<string, unknown>[]
    for (const tk of looks) expect(TURRETS[tk.turret as string], String(tk.turret)).toBeTruthy()
    for (const [k, t] of Object.entries(TURRETS)) expect(t.shapes.filter(g => g.s === 'gun').length, k).toBe(1)
    for (const k of Object.keys(TANK_KIT)) expect(typeof (LOOK.tank as unknown as Record<string, unknown>)[k], k).toBe('boolean')
    expect(HULLS.tracked.shapes.some(g => g.s === 'block' && g.track)).toBe(true)
  })
})
