// What SAFFRON & VIOLET's painted films are built from: churches, cottages, sheaves, wheat, trees, ferns, mountains, fires.
import { rng, type G } from '../../ui/scene-paint'
import { poly } from './title-scene'

const TAU = Math.PI * 2
/** A village church, its door at (x, y); s = a storey. The bell hangs in the open top of the tower. */
export function church(g: G, x: number, y: number, s: number) {
  const wall = '#b98d6a', lit = '#f0cf9c', roof = '#6b3f3a'
  poly(g, [[x - 5.4 * s, y], [x - 5.4 * s, y - 2.6 * s], [x - 0.8 * s, y - 2.6 * s], [x - 0.8 * s, y]], wall)
  poly(g, [[x - 5.9 * s, y - 2.5 * s], [x - 4.8 * s, y - 4.6 * s], [x - 0.6 * s, y - 4.6 * s], [x - 0.6 * s, y - 2.5 * s]], roof)
  g.fillStyle = '#5a3a34'; for (const d of [-4.4, -3.1, -1.8]) { g.beginPath(); g.roundRect(x + d * s, y - 2 * s, 0.5 * s, 1.1 * s, [0.25 * s, 0.25 * s, 0, 0]); g.fill() }
  g.fillStyle = wall; g.fillRect(x - s, y - 6.4 * s, 2 * s, 6.4 * s); g.fillStyle = lit; g.fillRect(x + 0.35 * s, y - 6.4 * s, 0.65 * s, 6.4 * s)
  poly(g, [[x - 1.25 * s, y - 6.3 * s], [x, y - 10 * s], [x + 1.25 * s, y - 6.3 * s]], roof); poly(g, [[x + 0.2 * s, y - 9.4 * s], [x, y - 10 * s], [x + 1.25 * s, y - 6.3 * s], [x + 0.5 * s, y - 6.3 * s]], '#a5604a')
  g.strokeStyle = '#4a2a24'; g.lineWidth = 0.16 * s; g.beginPath(); g.moveTo(x, y - 9.8 * s); g.lineTo(x, y - 11.2 * s); g.moveTo(x - 0.45 * s, y - 10.8 * s); g.lineTo(x + 0.45 * s, y - 10.8 * s); g.stroke()
  g.fillStyle = '#4a2f38'; g.beginPath(); g.roundRect(x - 0.6 * s, y - 6 * s, 1.2 * s, 1.5 * s, [0.6 * s, 0.6 * s, 0, 0]); g.fill()
  g.save(); g.translate(x, y - 5.8 * s); g.rotate(0.34); poly(g, [[-0.12 * s, 0], [0.12 * s, 0], [0.42 * s, 0.9 * s], [-0.42 * s, 0.9 * s]], '#f2c04a'); g.restore() // the bell, swung over
}
/** A thatched cottage, its corner at (x, y). */
export function cottage(g: G, x: number, y: number, s: number, flip: boolean) {
  g.save(); g.translate(x, y); g.scale(flip ? -1 : 1, 1)
  g.fillStyle = '#e2c79a'; g.fillRect(0, -1.7 * s, 4 * s, 1.7 * s); g.fillStyle = '#7a5038'; for (const d of [0, 1.9, 3.8]) g.fillRect(d * s, -1.7 * s, 0.2 * s, 1.7 * s)
  poly(g, [[-0.5 * s, -1.5 * s], [0.8 * s, -3.5 * s], [3.4 * s, -3.5 * s], [4.6 * s, -1.5 * s]], '#a9803f'); poly(g, [[2.4 * s, -3.5 * s], [3.4 * s, -3.5 * s], [4.6 * s, -1.5 * s], [3.5 * s, -1.5 * s]], '#d8ac58')
  g.fillStyle = '#4a2c22'; g.fillRect(0.7 * s, -1.15 * s, 0.7 * s, 1.15 * s); g.fillStyle = '#ffd98a'; g.fillRect(2.6 * s, -1.1 * s, 0.6 * s, 0.5 * s); g.restore()
}
/** Sheaves of cut wheat stood up together, their feet at (x, y). */
export function stook(g: G, x: number, y: number, s: number) {
  g.fillStyle = 'rgba(70,44,14,.32)'; g.beginPath(); g.ellipse(x - s * 0.4, y, s * 1.2, s * 0.2, 0, 0, TAU); g.fill()
  for (const [d, a, c] of [[-0.5, 0.3, '#b98227'], [0.5, -0.3, '#e6b84a'], [0, 0, '#d39c34']] as const) {
    g.save(); g.translate(x + d * s, y); g.rotate(a)
    poly(g, [[-0.42 * s, 0], [-0.16 * s, -0.95 * s], [-0.5 * s, -1.75 * s], [0, -1.95 * s], [0.5 * s, -1.75 * s], [0.16 * s, -0.95 * s], [0.42 * s, 0]], c)
    g.strokeStyle = '#7a4f18'; g.lineWidth = s * 0.12; g.beginPath(); g.moveTo(-0.2 * s, -0.95 * s); g.lineTo(0.2 * s, -0.95 * s); g.stroke(); g.restore()
  }
}
/** Standing wheat from x0 to x1: stalks with heavy ears, all leaning the same way in the wind. */
export function wheat(g: G, x0: number, x1: number, y: number, h: number, step: number, seed: number, cols: string[]) {
  const R = rng(seed); g.lineCap = 'round'
  for (let x = x0; x < x1; x += step * (0.6 + R() * 0.8)) {
    const l = h * (0.72 + R() * 0.4), lean = h * (0.1 + R() * 0.12), c = cols[Math.floor(R() * cols.length)], w = step * 0.22
    g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x, y - l * 0.6, x + lean, y - l); g.stroke()
    g.fillStyle = c; g.beginPath(); g.ellipse(x + lean * 1.3, y - l * 0.98, w * 1.5, h * 0.13, 0.5, 0, TAU); g.fill()
  }
}
/** A tree trunk, its foot at (x, y), w wide there, going up out of the picture (to y = top); lit on the sun's side. */
export function trunk(g: G, x: number, y: number, top: number, w: number, col: string, lit: string, seed: number, right = false) {
  const R = rng(seed), h = y - top, lean = (R() - 0.5) * w * 1.6, k = right ? 1 : -1, up = (f: number) => x + lean * f, half = (f: number) => w * (0.5 - 0.16 * f)
  poly(g, [[x - w * 1.05, y + w * 0.12], [up(0.06) - w * 0.56, y - h * 0.06], [up(0.3) - half(0.3), y - h * 0.3], [up(1) - half(1), top], [up(1) + half(1), top], [up(0.3) + half(0.3), y - h * 0.3], [up(0.06) + w * 0.56, y - h * 0.06], [x + w * 1.05, y + w * 0.12], [x + w * 0.3, y + w * 0.02], [x - w * 0.2, y + w * 0.16]], col)
  poly(g, [[x + k * w * 0.95, y + w * 0.1], [up(0.06) + k * w * 0.54, y - h * 0.06], [up(0.3) + k * half(0.3), y - h * 0.3], [up(1) + k * half(1), top], [up(1) + k * half(1) * 0.45, top], [up(0.3) + k * half(0.3) * 0.5, y - h * 0.3], [up(0.05) + k * w * 0.2, y - h * 0.04]], lit)
  // a bough or two, angular, going up and out
  for (let i = 0; i < 2; i++) { const f = 0.42 + R() * 0.4, d = R() < 0.5 ? -1 : 1, bx = up(f) + d * half(f) * 0.6, by = y - h * f, l = w * (1.6 + R() * 1.8); poly(g, [[bx, by + w * 0.24], [bx + d * l * 0.55, by - l * 0.34], [bx + d * l, by - l], [bx + d * l * 0.5, by - l * 0.52], [bx, by - w * 0.2]], col) }
}
/** Ferns and brambles along y, from the left edge to the right. */
export function brush(g: G, Lw: number, y: number, s: number, step: number, col: string, lit: string, seed: number) {
  const R = rng(seed)
  for (let x = -s; x < Lw + s; x += step * (0.7 + R() * 0.6)) { const r = s * (0.7 + R() * 0.6), cy = y - R() * s * 0.25; for (const [c, k, o] of [[col, 1, 0], [lit, 0.7, -0.12]] as const) for (let i = 0; i < 5; i++) { const a = -Math.PI * (0.12 + 0.19 * i), px = x + Math.cos(a) * r * k, py = cy + Math.sin(a) * r * k; poly(g, [[x + o * r - r * 0.1, cy], [(x + px) / 2 - r * 0.1, (cy + py) / 2 - r * 0.12], [px, py], [(x + px) / 2 + r * 0.1, (cy + py) / 2 + r * 0.08], [x + o * r + r * 0.1, cy]], c) } }
}
/** Mountains with sharp tops at the places given (across the picture, how high in u above the horizon), lit from the left, snow down to a ragged line. */
export function crags(g: G, Lw: number, u: number, base: number, hz: number, tops: [number, number][], rock: string, lit: string, snow: string, seed: number) {
  const R = rng(seed)
  for (const [f, h] of [...tops].sort((a, b) => b[1] - a[1])) {
    const x = Lw * f, y = hz - h * u, w = (h * 0.95 + 70) * u, hh = base - y, side = (d: number, k: number): [number, number] => [x + d * w * k + (R() - 0.5) * 16 * u, y + hh * k + (R() - 0.5) * 9 * u]
    const l = [0.16, 0.34, 0.55, 0.78].map(k => side(-1, k)), r = [0.14, 0.31, 0.52, 0.8].map(k => side(1, k)), rib: [number, number][] = [[x + w * 0.05, y + hh * 0.2], [x - w * 0.05, y + hh * 0.38], [x + w * 0.1, y + hh * 0.62], [x + w * 0.02, base]]
    poly(g, [[x, y], ...r, [x + w, base], [x - w, base], ...l.slice().reverse()], rock)
    poly(g, [[x, y], ...rib, [x - w, base], ...l.slice().reverse()], lit)
    poly(g, [[x, y], r[0], r[1], [x + w * 0.2, y + hh * 0.27], [x + w * 0.13, y + hh * 0.4], [x + w * 0.03, y + hh * 0.29], [x - w * 0.07, y + hh * 0.46], [x - w * 0.16, y + hh * 0.31], [x - w * 0.27, y + hh * 0.43], l[1], l[0]], snow)
    poly(g, [[x, y], r[0], r[1], [x + w * 0.2, y + hh * 0.27], [x + w * 0.13, y + hh * 0.4], [x + w * 0.05, y + hh * 0.2]], 'rgba(70,84,130,.42)')
  }
}
/** A beacon seen from far off, its foot at (x, y): a black stack, a tall flame, and its light on the smoke above. */
export function farFire(g: G, x: number, y: number, s: number) {
  const l = g.createRadialGradient(x, y - 9 * s, 0, x, y - 9 * s, 74 * s); l.addColorStop(0, 'rgba(255,196,96,.85)'); l.addColorStop(0.25, 'rgba(255,146,60,.36)'); l.addColorStop(1, 'rgba(255,120,50,0)'); g.fillStyle = l; g.beginPath(); g.arc(x, y - 9 * s, 74 * s, 0, TAU); g.fill()
  poly(g, [[x - 6 * s, y + 24 * s], [x - 4 * s, y - 3 * s], [x + 4 * s, y - 3 * s], [x + 6 * s, y + 24 * s]], '#2a1c22')
  poly(g, [[x - 6 * s, y - 2 * s], [x - 7 * s, y - 10 * s], [x - 2 * s, y - 17 * s], [x + 1 * s, y - 30 * s], [x + 4 * s, y - 17 * s], [x + 7 * s, y - 9 * s], [x + 5 * s, y - 2 * s]], '#f0702a'); poly(g, [[x - 3.4 * s, y - 2 * s], [x - 3 * s, y - 9 * s], [x + 0.6 * s, y - 19 * s], [x + 3.4 * s, y - 8 * s], [x + 3 * s, y - 2 * s]], '#ffe08a')
}
