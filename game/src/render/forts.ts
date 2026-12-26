// A fort's walls, its gates and its archers' towers, of logs or of stone (BiomeLook.walls): drawn live, since walls
// come down. Map units; everything stands on the ground at the south edge of its box and rises up the picture.
import type { Wall } from '../sim/types'

type G = CanvasRenderingContext2D
type Box = { x: number; y: number; w: number; h: number }
const INK = '#24140a', WOOD = ['#8a5f36', '#7a5230', '#96693e', '#6f4a2a'], CUT = '#e0bd86', ROPE = '#c9b27a', IRON = '#3a3a40'
/** How high a wall and a tower's floor stand. */
const HIGH = 25, FLOOR = 27
const noise = (i: number) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5; return s - Math.floor(s) }

/** One sharpened log standing at (x, y), leaning `lean` px at its top. */
function log(g: G, x: number, y: number, high: number, r: number, i: number, lean = 0) {
  const t = y - high, c = WOOD[i & 3], tip = x + lean
  g.beginPath(); g.moveTo(x - r, y); g.lineTo(tip - r, t + 5); g.lineTo(tip, t - 2); g.lineTo(tip + r, t + 5); g.lineTo(x + r, y); g.closePath()
  g.fillStyle = c; g.fill(); g.strokeStyle = INK; g.lineWidth = 1; g.stroke()
  g.beginPath(); g.moveTo(tip - r, t + 5); g.lineTo(tip, t - 2); g.lineTo(tip + r, t + 5); g.closePath(); g.fillStyle = CUT; g.fill(); g.stroke()
  g.fillStyle = 'rgba(255,226,160,.22)'; g.fillRect(x - r + 0.8, t + 6, 1.2, high - 8)
}
const beam = (g: G, x0: number, y0: number, x1: number, y1: number, w: number, col = WOOD[2]) => { g.lineCap = 'butt'; for (const [c, k] of [[INK, 1.6], [col, 0]] as [string, number][]) { g.strokeStyle = c; g.lineWidth = w + k; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke() } }
/** What's left of a wall: stumps and splinters. */
function ruin(g: G, o: Box, gate: boolean) {
  g.fillStyle = 'rgba(40,26,14,.35)'; g.beginPath(); g.ellipse(o.x + o.w / 2, o.y + o.h / 2 + 2, o.w / 2 + 6, o.h / 2 + 5, 0, 0, 7); g.fill()
  const flat = o.w >= o.h, n = Math.round((flat ? o.w : o.h) / 9)
  for (let i = 0; i < n * 2; i++) {
    const k = noise(i + o.x), x = o.x + o.w * noise(i * 3 + 1) + (flat ? 0 : (k - 0.5) * 34), y = o.y + o.h * noise(i * 5 + 2) + (flat ? (k - 0.5) * 26 : 0), a = k * 6.3, l = 5 + noise(i * 7) * 9
    beam(g, x - Math.cos(a) * l, y - Math.sin(a) * l * 0.6, x + Math.cos(a) * l, y + Math.sin(a) * l * 0.6, 2.6, WOOD[i & 3])
  }
  if (!gate) for (const e of [0.05, 0.95]) { const x = flat ? o.x + o.w * e : o.x + o.w / 2, y = flat ? o.y + o.h : o.y + o.h * e; log(g, x, y, 8, 3, 1) }
}
function posts(g: G, o: Box, flat: boolean, cloth: string, mark: string) {
  const at: [number, number][] = flat ? [[o.x, o.y + o.h], [o.x + o.w, o.y + o.h]] : [[o.x + o.w / 2, o.y + 3], [o.x + o.w / 2, o.y + o.h + 1]]
  for (const [x, y] of at) {
    g.fillStyle = WOOD[1]; g.strokeStyle = INK; g.lineWidth = 1.2; g.fillRect(x - 5, y - HIGH - 15, 10, HIGH + 15); g.strokeRect(x - 5, y - HIGH - 15, 10, HIGH + 15)
    g.fillStyle = 'rgba(255,226,160,.22)'; g.fillRect(x - 4, y - HIGH - 14, 1.8, HIGH + 13)
    g.fillStyle = cloth; g.beginPath(); g.moveTo(x - 4, y - HIGH - 11); g.lineTo(x + 4, y - HIGH - 11); g.lineTo(x + 4, y - 13); g.lineTo(x, y - 9); g.lineTo(x - 4, y - 13); g.closePath(); g.fill(); g.stroke()
    g.strokeStyle = mark; g.lineWidth = 1.5; for (const d of [0, 5]) { g.beginPath(); g.moveTo(x - 3, y - HIGH - 1 + d); g.lineTo(x, y - HIGH - 4 + d); g.lineTo(x + 3, y - HIGH - 1 + d); g.stroke() }
    g.fillStyle = WOOD[2]; g.strokeStyle = INK; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 6.5, y - HIGH - 15); g.lineTo(x, y - HIGH - 22); g.lineTo(x + 6.5, y - HIGH - 15); g.closePath(); g.fill(); g.stroke()
  }
}
// ---- stone ----
const ROCK = ['#a9a69d', '#9b988f', '#b4b1a7', '#908d85'], TOP = '#d2cfc4', DARK = '#2c2c30', TALL = 32
const box = (g: G, x: number, y: number, w: number, h: number, col: string) => { g.fillStyle = col; g.fillRect(x, y, w, h); g.strokeStyle = DARK; g.lineWidth = 1.1; g.strokeRect(x, y, w, h) }
/** A face of cut blocks, some of them gone if it has been hit. */
function blocks(g: G, x: number, y: number, w: number, h: number, seed: number, hurt = 0) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip()
  g.fillStyle = ROCK[1]; g.fillRect(x, y, w, h)
  for (let r = 0; r * 7 < h; r++) for (let c = -1; c * 13 < w; c++) {
    const k = noise(seed + r * 31 + c * 7), bx = x + c * 13 + (r % 2 ? 6.5 : 0), by = y + r * 7
    g.fillStyle = k < hurt * 0.55 ? '#3a3a3e' : ROCK[(k * 40) & 3]; g.fillRect(bx + 0.5, by + 0.5, 12, 6)
  }
  g.fillStyle = 'rgba(40,40,60,.22)'; g.fillRect(x, y + h - 5, w, 5)
  g.restore(); g.strokeStyle = DARK; g.lineWidth = 1.1; g.strokeRect(x, y, w, h)
}
function rubble(g: G, o: Box) {
  g.fillStyle = 'rgba(40,40,48,.35)'; g.beginPath(); g.ellipse(o.x + o.w / 2, o.y + o.h / 2 + 2, o.w / 2 + 9, o.h / 2 + 7, 0, 0, 7); g.fill()
  const flat = o.w >= o.h, n = Math.round((flat ? o.w : o.h) / 4)
  for (let i = 0; i < n; i++) {
    const k = noise(i + o.x + o.y), x = o.x + o.w * noise(i * 3 + 1) + (flat ? 0 : (k - 0.5) * 36), y = o.y + o.h * noise(i * 5 + 2) + (flat ? (k - 0.5) * 28 : 0), r = 2.5 + noise(i * 7) * 4
    g.save(); g.translate(x, y); g.rotate(k * 6); box(g, -r, -r * 0.7, r * 2, r * 1.4, ROCK[i & 3]); g.restore()
  }
}
/** The two stone piers a gate hangs between, each with the banner. */
function piers(g: G, o: Box, flat: boolean, cloth: string, mark: string) {
  const at: [number, number][] = flat ? [[o.x - 3, o.y + o.h + 1], [o.x + o.w + 3, o.y + o.h + 1]] : [[o.x + o.w / 2, o.y + 3], [o.x + o.w / 2, o.y + o.h + 4]]
  for (const [x, y] of at) {
    const h = TALL + 16; blocks(g, x - 9, y - h, 18, h, x + y); box(g, x - 11, y - h - 4, 22, 5, TOP); for (const d of [-11, -3, 5]) box(g, x + d, y - h - 10, 6, 7, TOP)
    g.fillStyle = cloth; g.strokeStyle = INK; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 5, y - h + 5); g.lineTo(x + 5, y - h + 5); g.lineTo(x + 5, y - 15); g.lineTo(x, y - 10); g.lineTo(x - 5, y - 15); g.closePath(); g.fill(); g.stroke()
    g.strokeStyle = mark; g.lineWidth = 1.7; for (const d of [0, 6]) { g.beginPath(); g.moveTo(x - 3.5, y - h + 19 + d); g.lineTo(x, y - h + 15 + d); g.lineTo(x + 3.5, y - h + 19 + d); g.stroke() }
  }
}
function stoneWall(g: G, w: Wall, flat: boolean, hurt: number, shake: number) {
  const o = w.ob, seed = o.x * 3 + o.y
  g.save(); g.lineJoin = 'round'
  if (flat) {
    const b = o.y + o.h + 2, n = Math.max(2, Math.round(o.w / 13)), s = o.w / n
    g.translate(0, shake * 0.5); blocks(g, o.x, b - TALL + 6, o.w, TALL - 6, seed, hurt); box(g, o.x, b - TALL - 3, o.w, 9, TOP)
    for (let i = 0; i < n; i++) if (noise(seed + i) > hurt * 0.8) box(g, o.x + (i + 0.18) * s, b - TALL - 2, s * 0.62, 9, ROCK[2])
  } else {
    // running away from you: its walk on top, teeth down both sides, and its end face
    const c = o.x + o.w / 2, x = c - 9, n = Math.max(2, Math.round(o.h / 13)), s = o.h / n
    g.translate(shake, 0); blocks(g, x, o.y + o.h - TALL + 2, 18, TALL, seed, hurt); box(g, x, o.y - TALL + 2, 18, o.h, TOP)
    g.fillStyle = 'rgba(60,60,80,.25)'; g.fillRect(x + 5, o.y - TALL + 2, 8, o.h)
    for (let i = 0; i < n; i++) for (const e of [0, 1]) if (noise(seed + i * 2 + e) > hurt * 0.8) box(g, x + (e ? 13.5 : -1.5), o.y - TALL + (i + 0.15) * s, 6, s * 0.6, ROCK[e ? 1 : 2])
    if (hurt > 0.3) { g.strokeStyle = '#3a3a3e'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, o.y - TALL + o.h * 0.4); g.lineTo(x + 8, o.y - TALL + o.h * 0.55); g.lineTo(x + 18, o.y - TALL + o.h * 0.42); g.stroke() }
  }
  g.restore()
}
function stoneTower(g: G, o: Box, front: boolean, cloth: string, mark: string) {
  const b = o.y + o.h, x0 = o.x - 1, w = o.w + 2, top = b - FLOOR
  if (!front) { box(g, x0, top - o.h + 4, w, o.h, '#8f8c84'); for (let x = x0; x < x0 + w - 5; x += 12) box(g, x, top - o.h - 3, 8, 9, ROCK[1]); return }
  blocks(g, x0, top + 2, w, FLOOR, o.x + o.y); box(g, x0 - 2, top - 2, w + 4, 6, TOP); for (let x = x0 - 2; x < x0 + w; x += 12) box(g, x, top - 9, 8, 8, ROCK[2])
  const c = o.x + o.w / 2; g.fillStyle = cloth; g.strokeStyle = INK; g.lineWidth = 1; g.beginPath(); g.moveTo(c - 6, top + 2); g.lineTo(c + 6, top + 2); g.lineTo(c + 6, top + 17); g.lineTo(c, top + 22); g.lineTo(c - 6, top + 17); g.closePath(); g.fill(); g.stroke()
  g.strokeStyle = mark; g.lineWidth = 2; for (const d of [0, 5]) { g.beginPath(); g.moveTo(c - 4, top + 12 + d); g.lineTo(c, top + 8 + d); g.lineTo(c + 4, top + 12 + d); g.stroke() }
}
/** A stretch of wall or a gate as it stands now. cloth, mark: the colours its banners fly. */
export function drawPalisade(g: G, w: Wall, t: number, cloth: string, mark: string, open = false, stone = false) {
  const o = w.ob, flat = o.w >= o.h, ends = stone ? piers : posts
  if (w.down) { if (stone && !w.gate) rubble(g, o); else ruin(g, o, w.gate); if (w.gate) ends(g, o, flat, cloth, mark); return }
  const hurt = 1 - w.hp / w.max, shake = t - w.hitAt < 0.25 ? Math.sin(t * 90) * 1.6 : 0
  if (stone && !w.gate) { stoneWall(g, w, flat, hurt, shake); return }
  g.save(); g.lineJoin = 'round'
  if (w.gate && open) {
    // both leaves swung in
    const l = (flat ? o.w : o.h) / 2
    for (const e of [0, 1]) { const x = flat ? o.x + o.w * e : o.x + o.w / 2, y = flat ? o.y + o.h : o.y + o.h * e, dx = flat ? (e ? 5 : -5) : l * 0.5, dy = flat ? -l * 0.5 : e ? 4 : -4
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx, y + dy); g.lineTo(x + dx, y + dy - HIGH); g.lineTo(x, y - HIGH); g.closePath(); g.fillStyle = WOOD[e]; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.2; g.stroke()
      g.strokeStyle = IRON; g.lineWidth = 2.6; for (const d of [7, 18]) { g.beginPath(); g.moveTo(x, y - d); g.lineTo(x + dx, y + dy - d); g.stroke() } }
    g.restore(); ends(g, o, flat, cloth, mark); return
  }
  if (w.gate) {
    g.translate(flat ? 0 : shake, flat ? shake * 0.6 : 0)
    if (flat) {
      const y = o.y + o.h, n = Math.round(o.w / 7), s = o.w / n
      for (let i = 0; i < n; i++) { if (hurt > 0.45 && noise(i + 40) < (hurt - 0.35) * 0.7) { g.fillStyle = '#1a100a'; g.fillRect(o.x + i * s, y - HIGH + 6, s, HIGH - 8) } else { g.fillStyle = WOOD[i & 3]; g.fillRect(o.x + i * s, y - HIGH + 1, s, HIGH - 1) } g.strokeStyle = INK; g.lineWidth = 0.9; g.strokeRect(o.x + i * s, y - HIGH + 1, s, HIGH - 1) }
      g.fillStyle = IRON; for (const d of [6, 17]) g.fillRect(o.x, y - HIGH + d, o.w, 3); g.fillRect(o.x + o.w / 2 - 1, y - HIGH + 1, 2, HIGH - 1)
    } else {
      // a gate seen along its face: planks one behind the other, with iron bands
      const n = Math.round(o.h / 7), s = o.h / n, x = o.x + o.w / 2 - 6
      for (let i = 0; i < n; i++) { const y = o.y + (i + 1) * s, gone = hurt > 0.45 && noise(i + 40) < (hurt - 0.35) * 0.7; g.fillStyle = gone ? '#1a100a' : WOOD[i & 3]; g.fillRect(x, y - HIGH, 12, s + (i === n - 1 ? HIGH : 2)); g.strokeStyle = INK; g.lineWidth = 0.9; g.strokeRect(x, y - HIGH, 12, s + (i === n - 1 ? HIGH : 2)) }
      g.fillStyle = IRON; g.fillRect(x + 2.5, o.y + s - HIGH, 2, o.h + HIGH - s); g.fillRect(x + 8, o.y + s - HIGH, 2, o.h + HIGH - s); g.fillRect(x, o.y + o.h - 9, 12, 2.5)
    }
    g.restore(); ends(g, o, flat, cloth, mark); return
  }
  const long = flat ? o.w : o.h, n = Math.max(2, Math.round(long / 7)), s = long / n
  for (let i = 0; i < n; i++) {
    const k = noise(i * 3 + o.x + o.y), broke = hurt > 0.25 && k < hurt * 0.75, high = broke ? HIGH * (0.35 + k * 0.5) : HIGH - 1 + ((i * 7) % 3) * 1.4, lean = (broke ? (k - 0.3) * 8 : (k - 0.5) * hurt * 7) + (flat ? shake : shake)
    if (flat) log(g, o.x + (i + 0.5) * s, o.y + o.h, high, s * 0.5, i, lean); else log(g, o.x + o.w / 2, o.y + (i + 1) * s, high, 5, i, lean)
  }
  if (flat && hurt < 0.6) { beam(g, o.x, o.y + o.h - 11, o.x + o.w, o.y + o.h - 11, 2.6); g.fillStyle = ROPE; for (let i = 1; i < n; i += 3) g.fillRect(o.x + i * s - 1.2, o.y + o.h - 13.4, 2.4, 5) }
  g.restore()
}
/** An archers' tower, in two halves: what is behind the men on its floor, and the rail in front of them. */
export function drawTower(g: G, o: Box, front: boolean, cloth: string, mark: string, stone = false) {
  if (stone) { stoneTower(g, o, front, cloth, mark); return }
  const b = o.y + o.h, x0 = o.x + 2, x1 = o.x + o.w - 2, top = b - FLOOR
  if (!front) {
    for (const x of [x0 + 5, x1 - 5]) beam(g, x, o.y + 6, x, o.y - 12, 3.6, WOOD[3])
    beam(g, x0 + 3, b, x1 - 3, top, 2.6, WOOD[3]); beam(g, x1 - 3, b, x0 + 3, top, 2.6, WOOD[3])
    for (const x of [x0 + 3, x1 - 3]) beam(g, x, b + 1, x, top, 5)
    const h = o.h - 6, n = Math.round((x1 - x0) / 6), s = (x1 - x0) / n
    for (let i = 0; i < n; i++) { g.fillStyle = WOOD[(i * 3) & 3]; g.strokeStyle = INK; g.lineWidth = 0.8; g.fillRect(x0 + i * s, top - h, s, h); g.strokeRect(x0 + i * s, top - h, s, h) }
    beam(g, x0, top - h - 7, x1, top - h - 7, 2.4); for (const x of [x0 + 1, x1 - 1]) beam(g, x, top - h + 2, x, top - h - 11, 3)
    return
  }
  const n = Math.round((x1 - x0) / 7), s = (x1 - x0) / n
  for (let i = 0; i < n; i++) log(g, x0 + (i + 0.5) * s, top + 5, 13 + (i % 2) * 2, s * 0.5, i)
  const c = o.x + o.w / 2; g.fillStyle = cloth; g.strokeStyle = INK; g.lineWidth = 1; g.beginPath(); g.moveTo(c - 6, top - 5); g.lineTo(c + 6, top - 5); g.lineTo(c + 6, top + 8); g.lineTo(c, top + 13); g.lineTo(c - 6, top + 8); g.closePath(); g.fill(); g.stroke()
  g.strokeStyle = mark; g.lineWidth = 2; for (const d of [0, 5]) { g.beginPath(); g.moveTo(c - 4, top + 3 + d); g.lineTo(c, top - 1 + d); g.lineTo(c + 4, top + 3 + d); g.stroke() }
}
/** How far up the picture the men on a tower stand. */
export const TOWER_FLOOR = FLOOR + 2
