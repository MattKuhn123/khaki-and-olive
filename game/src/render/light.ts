// Time of day: the light a map is painted in. Almost all of it goes into the ground picture once, when
// the mission loads (hard-edged bands of ground, long shadows of rocks and houses, warm light from the
// top left and shade at the bottom right), so it costs nothing per frame. The colours are per ground
// and time of day in src/data/biomes.ts (light), tuned in the terrain lab.
import { biomeLook, DEFAULT_TIME, type BiomeLook, type LightLook, type TimeOfDay } from '../data/biomes'
import type { World } from '../sim/world'

/** How much of the light the player's device draws (Settings > Lighting).
 *  full: all of it. simple: only what is painted into the ground. off: the plain ground, no light at all. */
export type Lighting = 'full' | 'simple' | 'off'

/** The light of one ground at one time of day (a time no one knows: the usual one). */
export const lightOf = (biome: string, time?: string): LightLook => { const l = biomeLook(biome).light; return l[(time ?? DEFAULT_TIME) as TimeOfDay] ?? l[DEFAULT_TIME] }

// ---------------- colours ----------------
const channels = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))
const hex = (v: number[]) => '#' + v.map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('')
/** A colour seen in this light (see-through ones stay as see-through). */
export const inLight = (c: string, tint: string) => { const t = channels(tint); return hex(channels(c).map((x, i) => (x * t[i]) / 255)) + c.slice(7) }
/** How bright a colour is, 0 to 1. */
export const brightness = (c: string) => { const [r, g, b] = channels(c); return (0.3 * r + 0.59 * g + 0.11 * b) / 255 }

/** The ground's look as this light shows it: every colour tinted, roads in the light's own colour. */
export function litLook(biome: string, light: LightLook): BiomeLook {
  const tint = (v: unknown): unknown => typeof v === 'string' ? (v[0] === '#' ? inLight(v, light.tint) : v)
    : Array.isArray(v) ? v.map(tint) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, tint(x)])) : v
  const { light: all, ...plain } = biomeLook(biome), L = { ...(tint(plain) as Omit<BiomeLook, 'light'>), light: all }
  L.road = { ...L.road, surface: light.road, edge: light.edge + '66', trackSurface: light.road.slice(0, 7) + '77', trackEdge: light.edge + '55' }
  L.water = { edge: light.edge + 'cc', body: light.water, ripple: light.lit + '59' }; L.paved = { fill: light.ramp[2] }
  L.scrub = { ...L.scrub, shadow: '#00000000' } // the long shadow is theirs
  if (darkGround(light)) L.camp = { ...L.camp, tape: light.lit + 'a0', label: light.lit + 'd0' } // dark tape would vanish at night
  return L
}
/** A plastic colour lifted out of the dark: brighter and a little richer, dark colours more than light ones. */
export function lifted(c: string, by: number) {
  if (by === 1) return c
  const v = channels(c), mid = (v[0] + v[1] + v[2]) / 3, k = 1 + (by - 1) * 1.6 * (1 - brightness(c)), rich = 1 + (by - 1) * 0.6
  return hex(v.map(x => (mid + (x - mid) * rich) * k))
}
/** Is the ground so dark that dark lines on it get lost? */
export const darkGround = (light: LightLook) => brightness(light.ramp[1]) < 0.33

// ---------------- the ground ----------------
type P = [number, number]
/** Smooth noise, 0 to 1, the same for the same seed. */
function noise(seed: number) {
  const N = 64, t = new Float32Array(N * N)
  let a = (seed * 2654435761) >>> 0
  for (let i = 0; i < t.length; i++) { a = (a + 0x6d2b79f5) | 0; let v = Math.imul(a ^ (a >>> 15), 1 | a); v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v; t[i] = ((v ^ (v >>> 14)) >>> 0) / 4294967296 }
  const at = (i: number, j: number) => t[(((j % N) + N) % N) * N + (((i % N) + N) % N)]
  return (x: number, y: number) => {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v)
    return (at(i, j) * (1 - p) + at(i + 1, j) * p) * (1 - q) + (at(i, j + 1) * (1 - p) + at(i + 1, j + 1) * p) * q
  }
}
const CELL = 10
/** The outlines of everything higher than `level` on a grid of heights, as closed loops (marching squares). */
export function outlines(h: Float32Array, cols: number, rows: number, level: number): P[][] {
  const next = new Map<number, number>(), spot = new Map<number, P>()
  const H = (i: number, j: number) => (i <= 0 || j <= 0 || i >= cols - 1 || j >= rows - 1 ? -1 : h[j * cols + i]) // the rim is low, so every loop closes
  const cut = (a: number, b: number) => (a < 0 || b < 0 ? 0.5 : (level - a) / (b - a))
  // crossing points, one per grid edge: even ids lie on level edges, odd ids on upright ones
  const flat = (i: number, j: number) => { const id = (j * cols + i) * 2; if (!spot.has(id)) spot.set(id, [i + cut(H(i, j), H(i + 1, j)), j]); return id }
  const up = (i: number, j: number) => { const id = (j * cols + i) * 2 + 1; if (!spot.has(id)) spot.set(id, [i, j + cut(H(i, j), H(i, j + 1))]); return id }
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
    const c = (H(i, j) >= level ? 1 : 0) | (H(i + 1, j) >= level ? 2 : 0) | (H(i + 1, j + 1) >= level ? 4 : 0) | (H(i, j + 1) >= level ? 8 : 0)
    if (!c || c === 15) continue
    const T = () => flat(i, j), B = () => flat(i, j + 1), L = () => up(i, j), R = () => up(i + 1, j), go = (a: number, b: number) => next.set(a, b)
    // the high ground is always on the same side of the line, so the pieces join head to tail
    switch (c) {
      case 1: go(L(), T()); break; case 2: go(T(), R()); break; case 3: go(L(), R()); break; case 4: go(R(), B()); break
      case 5: go(L(), T()); go(R(), B()); break; case 6: go(T(), B()); break; case 7: go(L(), B()); break; case 8: go(B(), L()); break
      case 9: go(B(), T()); break; case 10: go(T(), R()); go(B(), L()); break; case 11: go(B(), R()); break; case 12: go(R(), L()); break
      case 13: go(R(), T()); break; case 14: go(T(), L()); break
    }
  }
  const loops: P[][] = []
  for (const start of next.keys()) {
    if (!next.has(start)) continue
    const loop: P[] = []
    for (let at: number | undefined = start; at !== undefined && next.has(at);) { loop.push(spot.get(at)!); const to: number = next.get(at)!; next.delete(at); at = to }
    if (loop.length > 2) loops.push(loop)
  }
  return loops
}
/** The bare ground as bands of colour with crisp edges, like the title screen's dunes: each band has a
 *  lit rim toward the sun and a dark one away from it. */
export function paintBands(g: CanvasRenderingContext2D, W: number, H: number, seed: number, light: LightLook) {
  const n = noise(seed), cols = Math.ceil(W / CELL) + 5, rows = Math.ceil(H / CELL) + 5, h = new Float32Array(cols * rows)
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = (i - 2) * CELL, y = (j - 2) * CELL, w = n(x / 170, y / 170) * 60
    h[j * cols + i] = 0.62 * n((x + w) / 230 + 3, (y + w * 0.6) / 105) + 0.28 * n(x / 90 + 9, y / 46) + 0.1 * n(x / 26, y / 14)
  }
  g.fillStyle = light.ramp[0]; g.fillRect(0, 0, W, H)
  for (let k = 1; k < light.ramp.length; k++) {
    const path = new Path2D()
    for (const loop of outlines(h, cols, rows, 0.2 + (0.6 * k) / light.ramp.length)) {
      const q = loop.map(([x, y]) => [(x - 2) * CELL, (y - 2) * CELL]), z = q.length
      path.moveTo((q[z - 1][0] + q[0][0]) / 2, (q[z - 1][1] + q[0][1]) / 2)
      for (let i = 0; i < z; i++) { const a = q[i], b = q[(i + 1) % z]; path.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2) }
      path.closePath()
    }
    const rim = (dx: number, dy: number, col: string) => { g.save(); g.translate(dx, dy); g.fillStyle = col; g.fill(path, 'evenodd'); g.restore() }
    rim(1.5, 2.8, light.edge); rim(-0.8, -1.3, light.lit); rim(0, 0, light.ramp[k])
  }
}
/** Warm light from the top left, shade at the bottom right, over the whole map. */
export function paintSunlight(g: CanvasRenderingContext2D, W: number, H: number, light: LightLook) {
  const clear = (c: string) => c.slice(0, 7) + '00', q = g.createLinearGradient(0, 0, W, H)
  q.addColorStop(0, light.warm); q.addColorStop(0.5, clear(light.warm)); q.addColorStop(0.5, clear(light.cool)); q.addColorStop(1, light.cool)
  g.fillStyle = q; g.fillRect(0, 0, W, H)
}

// ---------------- shadows ----------------
/** The way every shadow falls, for one pixel of length. */
export const FALL = { x: 0.92, y: 0.39 }
/** Add a shape and the shadow it throws (len map pixels long) to the current path. Every piece turns the
 *  same way round, so one 'nonzero' fill paints them all without darker overlaps. */
export function castShadow(g: CanvasRenderingContext2D, shape: P[], len: number) {
  const dx = FALL.x * len, dy = FALL.y * len
  const add = (q: P[]) => {
    let area = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; area += a[0] * b[1] - b[0] * a[1] }
    if (area < 0) q = q.slice().reverse()
    q.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath()
  }
  add(shape); add(shape.map(([x, y]) => [x + dx, y + dy] as P))
  shape.forEach((a, i) => { const b = shape[(i + 1) % shape.length]; add([a, b, [b[0] + dx, b[1] + dy], [a[0] + dx, a[1] + dy]]) })
}
const round = (x: number, y: number, r: number): P[] => Array.from({ length: 10 }, (_, i) => [x + Math.cos(i * Math.PI / 5) * r, y + Math.sin(i * Math.PI / 5) * r])
const box = (x: number, y: number, w: number, h: number): P[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
/** The long shadows of everything that stands on the map: rocks, houses, sandbags, masts and bushes.
 *  (Buildings engineers can blow up are drawn live, so they throw none: it would outlive them.) */
export function paintShadows(g: CanvasRenderingContext2D, world: World, light: LightLook) {
  const L = light.shadowLength
  g.beginPath()
  for (const o of world.ob) {
    if (o.k === 'rock') castShadow(g, o.poly!.map(([x, y]) => [o.x + x, o.y + y] as P), o.r * 1.7 * L)
    else if (o.k === 'bld' && !o.blow) castShadow(g, box(o.x, o.y, o.w, o.h), (o.pill ? 16 : 44) * L)
    else if (o.k === 'bags') castShadow(g, box(o.x, o.y, o.w, o.h), 12 * L)
    else if (o.k === 'post') castShadow(g, round(o.x, o.y, 4), 40 * L)
  }
  for (const w of world.woods) castShadow(g, w.pts.map(p => [p.x, p.y] as P), 40 * L)
  for (const o of world.scrubOb) for (const [x, y, r] of o.blobs!) castShadow(g, round(o.x + x, o.y + y, r * 0.9), o.r * 1.5 * L)
  g.fillStyle = light.shadow; g.fill('nonzero')
}

// ---------------- blasts ----------------
/** A jagged star, like the title screen's explosions. */
export function star(g: CanvasRenderingContext2D, x: number, y: number, r: number, points: number, turn: number, col: string) {
  g.fillStyle = col; g.beginPath()
  for (let i = 0; i < points * 2; i++) { const a = turn + (i * Math.PI) / points, d = i % 2 ? r * 0.5 : r * (0.8 + 0.35 * Math.abs(Math.sin(i * 2.7 + turn))); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d) }
  g.closePath(); g.fill()
}
let glowPic: HTMLCanvasElement | null = null
/** A soft pool of firelight, ready made. */
export function glow(): HTMLCanvasElement {
  if (glowPic?.width) return glowPic
  const c = (glowPic = document.createElement('canvas')); c.width = c.height = 128
  const g = c.getContext('2d')
  if (g) { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,130,50,.6)'); q.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128) }
  return c
}
