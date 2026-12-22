// The battle only looks at the obstacles near a man (World.nearOb), to stay fast on big maps.
// That must never change the answer: here it is checked against looking at every obstacle.
import { describe, expect, it } from 'vitest'
import type { ObstacleSpec } from '../src/missions/types'
import { mulberry32, clamp } from '../src/sim/geom'
import { CELL, edgeDist, World } from '../src/sim/world'

const W = 900, H = 700
/** A crowded made-up map: overlapping rocks, buildings, wire and tank traps, some of them big. */
function crowded(seed: number) {
  const rng = mulberry32(seed), specs: ObstacleSpec[] = []
  for (let i = 0; i < 160; i++) {
    const x = rng() * W, y = rng() * H, r = 5 + rng() * 35, w = 10 + rng() * 90, h = 10 + rng() * 60, k = i % 6
    specs.push((k === 0 ? { k: 'rock', x, y, r } : k === 1 ? { k: 'bld', x, y, w, h } : k === 2 ? { k: 'bld', x, y, w, h, enter: true }
      : k === 3 ? { k: 'wire', x, y, r: 6, ch: 0 } : k === 4 ? { k: 'traps', x, y, r: 6, ch: 0 } : { k: 'water', x, y, r }) as ObstacleSpec)
  }
  return { world: new World(W, H, specs, seed), rng }
}
const all = (w: World, heavy: boolean) => heavy ? [...w.blockOb, ...w.enterOb, ...w.trapOb] : [...w.blockOb, ...w.wireOb]
/** Pushing out of every obstacle on the map, one after the other. */
function pushAll(w: World, p: { x: number; y: number }, rad: number, heavy: boolean) {
  let { x, y } = p
  for (const o of all(w, heavy)) {
    if (o.c) { const dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy), m = o.r + rad; if (d < m && d > 0.01) { x = o.x + (dx / d) * m; y = o.y + (dy / d) * m } continue }
    const nx = clamp(x, o.x, o.x + o.w), ny = clamp(y, o.y, o.y + o.h), dx = x - nx, dy = y - ny, d = Math.hypot(dx, dy)
    if (d >= rad) continue
    if (d > 0.01) { x = nx + (dx / d) * rad; y = ny + (dy / d) * rad; continue }
    const l = x - o.x, r = o.x + o.w - x, t = y - o.y, b = o.y + o.h - y, m = Math.min(l, r, t, b)
    if (m === l) x = o.x - rad; else if (m === r) x = o.x + o.w + rad; else if (m === t) y = o.y - rad; else y = o.y + o.h + rad
  }
  return { x: clamp(x, 6, W - 6), y: clamp(y, 6, H - 6) }
}
const blockedAll = (w: World, p: { x: number; y: number }, heavy: boolean) =>
  w.blockOb.some(o => edgeDist(p, o) < 6) || (heavy ? w.trapOb.some(o => edgeDist(p, o) < 8) : w.wireOb.some(o => edgeDist(p, o) < 6))

function compare(world: World, rng: () => number) {
  for (let i = 0; i < 3000; i++) {
    const heavy = i % 2 === 1, p = { x: -20 + rng() * (W + 40), y: -20 + rng() * (H + 40) }, rad = heavy ? 12 : 5, s = { ...p }
    world.pushOut(s, rad, heavy)
    expect(s).toEqual(pushAll(world, p, rad, heavy))
    expect(world.pointBlocked(p.x, p.y, heavy)).toBe(blockedAll(world, p, heavy))
  }
}
describe('looking only at nearby obstacles', () => {
  it('gives the same answer as looking at them all', () => { for (const seed of [1, 2, 3]) { const { world, rng } = crowded(seed); compare(world, rng) } })
  it('still does after obstacles are taken away and added', () => {
    const { world, rng } = crowded(4); compare(world, rng)
    world.removeObstacles(world.ob.filter((_, i) => i % 3 === 0)); compare(world, rng)
    world.addObstacles([{ k: 'rock', x: 450, y: 350, r: 60 } as ObstacleSpec]); compare(world, rng)
  })
})
/** The grid worked out the slow way: every cell asks every obstacle. */
function gridAll(w: World) {
  const g = { blocked: [] as number[], heavyG: [] as number[], coverG: [] as number[], scrubG: [] as number[], wireG: [] as number[], trapG: [] as number[], mineG: [] as number[] }
  for (let i = 0; i < w.N; i++) {
    const p = { x: (i % w.GW) * CELL + CELL / 2, y: Math.floor(i / w.GW) * CELL + CELL / 2 }, d = w.ob.map(o => ({ o, d: edgeDist(p, o) }))
    const solid = d.filter(q => !['mines', 'wire', 'traps'].includes(q.o.k)), mines = d.filter(q => q.o.k === 'mines' && q.d < 6)
    g.blocked.push(p.x > w.W - 4 || p.y > w.H - 4 || solid.some(q => q.o.block && q.d < 7) ? 1 : 0)
    g.heavyG.push(solid.some(q => q.o.enter && q.d < 9) ? 1 : 0)
    g.coverG.push(solid.some(q => q.o.cover === 'hard' && q.d < 20) ? 1 : 0)
    g.scrubG.push(solid.some(q => q.o.k === 'scrub' && q.d < -2) ? 1 : 0)
    g.wireG.push(d.some(q => q.o.k === 'wire' && q.d < 7) ? 1 : 0)
    g.trapG.push(d.some(q => q.o.k === 'traps' && q.d < 9) ? 1 : 0)
    g.mineG.push(mines.some(q => !q.o.secret) ? 1 : mines.length ? 2 : 0)
  }
  return g
}
describe('marking the grid only near each obstacle', () => {
  const same = (w: World) => { for (const [k, v] of Object.entries(gridAll(w))) expect(Array.from((w as any)[k] as Uint8Array), k).toEqual(v) }
  it('gives the same grid as asking every cell about every obstacle', () => {
    const { world } = crowded(5); same(world)
    world.addObstacles([{ k: 'scrub', x: 200, y: 500, r: 50 }, { k: 'mines', x: 600, y: 100, w: 90, h: 70, secret: true }, { k: 'mines', x: 650, y: 130, w: 90, h: 70 }] as ObstacleSpec[]); same(world)
    world.removeObstacles(world.ob.filter((_, i) => i % 3 === 0)); same(world)
  })
})
