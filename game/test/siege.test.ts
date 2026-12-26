// Forts: walls that fall a stretch at a time, the ram, the catapult and the trebuchet that break them, played by Saffron & Violet's stats.
import { describe, expect, it, vi } from 'vitest'
import type { ObstacleSpec } from '../src/missions/types'
import { arena, place, run } from './helpers'

vi.hoisted(() => { Object.assign(globalThis, { window: globalThis }) })
vi.mock('../src/data/stats', () => import('../src/packs/saffron/stats'))
vi.mock('../src/data/power-styles', () => import('../src/packs/saffron/power-styles'))

import { STATS } from '../src/data/stats'
import { wallMid } from '../src/sim/siege'

/** A wall right across the arena with a gate in it: nobody gets from the south to the north any other way. */
const across = (sim: { W: number }): ObstacleSpec[] => [{ k: 'palisade', x: 0, y: 300, w: 400, h: 10 }, { k: 'palisade', x: 400, y: 299, w: 80, h: 12, gate: true }, { k: 'palisade', x: 480, y: 300, w: sim.W - 480, h: 10 }]
const W0 = arena().W, fort = (seed = 1, specials?: string[]) => arena({ seed, obstacles: across({ W: W0 }), ...(specials ? { specials } : {}) })
const gateOf = (s: ReturnType<typeof fort>) => s.walls.find(w => w.gate)!

describe('A fort', () => {
  it('walls and gates start at full strength', () => { for (const w of fort().walls) expect(w.hp).toBe(w.gate ? STATS.walls.gate : STATS.walls.hp) })
  it('a press near enough to a wall means that wall', () => {
    const by = (off: number) => { const s = fort(), r = place(s, 'khaki', ['ram'], 430, 460); s.spotOrder(r, 440, 311 + off, 60); return r.order.wall }
    expect(by(STATS.walls.press - 1)).toBeTruthy(); expect(by(STATS.walls.press + 5)).toBeUndefined()
  })
  it('a catapult has to stand still a moment before its first stone', () => {
    const s = fort(), q = place(s, 'khaki', ['catapult'], 200, 560), c = wallMid(s.walls[2]); s.spotOrder(q, c.x, 700, 60); let rolled = 0
    while (!s.shells.length && s.t < 90) { s.tick(); if (q.members[0].moving) rolled = s.t }
    expect(rolled).toBeGreaterThan(0); expect(s.t - rolled).toBeGreaterThanOrEqual(STATS.walls.setUp - 0.05)
  })
  it('a long wall is cut into stretches and a gate stays whole', () => {
    const s = fort(); expect(s.walls.filter(w => w.gate).length).toBe(1)
    for (const w of s.walls) if (!w.gate) expect(w.ob.w).toBeLessThanOrEqual(STATS.walls.stretch * 1.5)
  })
  it('men sent inside while it is shut walk up to the wall and stay outside', () => {
    const s = fort(), k = place(s, 'khaki', ['rifle', 'rifle', 'rifle'], 200, 500); s.spotOrder(k, 440, 120, 60); run(s, 40)
    for (const u of k.members) { expect(u.y).toBeGreaterThan(308); expect(u.y).toBeLessThan(400) }
  })
  it('no blade reaches through a wall', () => {
    const s = fort(), k = place(s, 'khaki', ['bazooka'], 200, 322).members[0], o = place(s, 'olive', ['bazooka'], 200, 288).members[0]; run(s, 12)
    expect(k.hp).toBe(k.maxHp); expect(o.hp).toBe(o.maxHp)
  })
  it('a ram sent at the gate breaks it, and then men can walk in', () => {
    const s = fort(), r = place(s, 'khaki', ['ram'], 430, 460), k = place(s, 'khaki', ['rifle'], 300, 460), g = gateOf(s), c = wallMid(g)
    s.spotOrder(r, c.x, c.y, 60); expect(r.order.wall).toBe(g.id); run(s, 90); expect(g.down).toBe(true)
    s.spotOrder(k, 440, 150, 60); run(s, 20); expect(k.members[0].y).toBeLessThan(290)
  })
  it('a catapult breaks a stretch from afar, on its own if nobody tells it which', () => {
    const s = fort(), q = place(s, 'khaki', ['catapult'], 200, 520); run(s, 120)
    expect(s.walls.some(w => w.down)).toBe(true); expect(Math.abs(q.members[0].y - 520)).toBeLessThan(5)
  })
  it('swordsmen can hack through a gate, far slower than a ram, but not through the wall', () => {
    const time = (kind: string) => { const s = fort(), q = place(s, 'khaki', Array(kind === 'ram' ? 1 : 6).fill(kind), 420, 400), g = gateOf(s), c = wallMid(g); s.spotOrder(q, c.x, c.y, 60); while (!g.down && s.t < 400) s.tick(); return s.t }
    const ram = time('ram'), men = time('rifle'); expect(men).toBeLessThan(400); expect(men).toBeGreaterThan(ram * 1.8)
    const s = fort(), q = place(s, 'khaki', ['rifle'], 200, 360); s.spotOrder(q, 200, 305, 60); expect(q.order.wall).toBeUndefined()
  })
  it('sappers dig through any stretch of wall they are sent to', () => {
    const s = fort(), q = place(s, 'khaki', Array(6).fill('sapper'), 200, 400), w = s.walls.find(v => !v.gate)!, c = wallMid(w)
    s.spotOrder(q, c.x, c.y, 60); expect(q.order.wall).toBe(w.id); while (!w.down && s.t < 200) s.tick(); expect(w.down).toBe(true)
  })
  it('a man inside a shut fort is out of reach on foot until something gives way', () => {
    const s = fort(), out = { x: 200, y: 500 }, inside = { x: 200, y: 120 }, g = gateOf(s), c = wallMid(g), r = place(s, 'khaki', ['ram'], 430, 460)
    expect(s.world.cutOff(out, inside, 'khaki')).toBe(true); expect(s.world.cutOff(out, { x: 600, y: 500 }, 'khaki')).toBe(false)
    s.spotOrder(r, c.x, c.y, 60); while (!g.down && s.t < 200) s.tick(); expect(s.world.cutOff(out, inside, 'khaki')).toBe(false)
  })
  it('a trebuchet stone cracks a wall', () => {
    const s = fort(), w = s.walls[1], c = wallMid(w); s.shells.push({ x: c.x, y: c.y, land: s.t + 0.1, r: 40, dmg: 50, wall: STATS.walls.stones, run: { k: 'air', kills: 0, left: 1 } }); run(s, 1)
    expect(w.hp).toBeLessThan(w.max)
  })
  it('siege engines only come where there are walls', () => {
    const have = (s: ReturnType<typeof fort>) => s.roster.filter(k => STATS.specials[k].men.some(m => STATS.units[m].engine)).length
    expect(have(fort())).toBeGreaterThan(0); expect(have(arena())).toBe(0)
  })
})

/** The same wall, but the player's own: he is to the south of it, the enemy comes from the north. */
const ours = (seed = 1) => arena({ seed, obstacles: across({ W: W0 }).map(o => ({ ...o, own: true })) })
describe("The player's own fort", () => {
  it('his men walk out through the gate, and the enemy cannot walk in', () => {
    const s = ours(), k = place(s, 'khaki', ['rifle', 'rifle'], 430, 460); s.spotOrder(k, 440, 150, 60); run(s, 25)
    for (const u of k.members) expect(u.y).toBeLessThan(290)
    const e = ours(), o = place(e, 'olive', ['bazooka', 'bazooka'], 430, 150); e.issue(o, 'attack', 440, 500); run(e, 25)
    for (const u of o.members) expect(u.y).toBeLessThan(306)
  })
  it('nobody breaks his own wall', () => {
    const s = ours(), r = place(s, 'khaki', ['ram'], 430, 460), g = gateOf(s), c = wallMid(g); s.spotOrder(r, c.x, c.y, 60); run(s, 40)
    expect(g.hp).toBe(g.max)
  })
  it('an enemy ram goes for the gate and an enemy catapult for the wall, with nobody telling them', () => {
    for (const [kind, gate] of [['ram', true], ['catapult', false]] as const) {
      const s = ours(), o = place(s, 'olive', [kind], 430, 120); o.ai = 'assault'; run(s, 100)
      expect(s.walls.some(w => w.down), kind).toBe(true); if (gate) expect(gateOf(s).down).toBe(true)
    }
  })
  it('once there is a way in, the whole attack goes through it', () => {
    const s = ours(), o = place(s, 'olive', ['bazooka', 'bazooka'], 430, 120), g = gateOf(s); o.ai = 'assault'; run(s, 5); expect(o.members[0].y).toBeLessThan(306)
    g.hp = 1; const r = place(s, 'olive', ['ram'], 440, 270); r.ai = 'assault'; run(s, 60); expect(g.down).toBe(true)
    expect(o.members.filter(u => u.alive).every(u => u.y > 312)).toBe(true)
  })
  it('sentries on the walls see far over the fields', () => {
    const sees = (off: number) => { const s = ours(), k = place(s, 'khaki', ['rifle'], 200, 330), o = place(s, 'olive', ['ram'], 200, 300 - off); o.members[0].stay = true; k.members[0].stay = true; run(s, 2); return s.visK.has(o.members[0]) }
    expect(sees(Math.min(280, STATS.walls.watch - 20))).toBe(true)
  })
})
