// SAFFRON & VIOLET's painted film scenes, named by data/cinematics.ts and played by ui/cinematic.ts: far to near.
// One for each chapter as it is built. A scene's first two layers (the sky and the far country) also stand behind the
// film after a lost battle on that ground (loss-acts.ts).
import * as F from '../../render/figures'
import { wagon } from '../../render/knights'
import type { FilmLayer } from '../../ui/cinematic'
import { dune, khaki, olive, put, ridge, rng, type G } from '../../ui/scene-paint'
import { banner, chevrons, poly, sunMark } from './title-scene'

const TAU = Math.PI * 2
/** Where each scene's light comes from, across the screen (0 left, 1 right). */
export const FILM_SUN: Record<string, number> = { desert: 0.72, swamp: 0.3, alpine: 0.24 }

/** A village church, its door at (x, y); s = a storey. The bell hangs in the open top of the tower. */
function church(g: G, x: number, y: number, s: number) {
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
function cottage(g: G, x: number, y: number, s: number, flip: boolean) {
  g.save(); g.translate(x, y); g.scale(flip ? -1 : 1, 1)
  g.fillStyle = '#e2c79a'; g.fillRect(0, -1.7 * s, 4 * s, 1.7 * s); g.fillStyle = '#7a5038'; for (const d of [0, 1.9, 3.8]) g.fillRect(d * s, -1.7 * s, 0.2 * s, 1.7 * s)
  poly(g, [[-0.5 * s, -1.5 * s], [0.8 * s, -3.5 * s], [3.4 * s, -3.5 * s], [4.6 * s, -1.5 * s]], '#a9803f'); poly(g, [[2.4 * s, -3.5 * s], [3.4 * s, -3.5 * s], [4.6 * s, -1.5 * s], [3.5 * s, -1.5 * s]], '#d8ac58')
  g.fillStyle = '#4a2c22'; g.fillRect(0.7 * s, -1.15 * s, 0.7 * s, 1.15 * s); g.fillStyle = '#ffd98a'; g.fillRect(2.6 * s, -1.1 * s, 0.6 * s, 0.5 * s); g.restore()
}
/** Sheaves of cut wheat stood up together, their feet at (x, y). */
function stook(g: G, x: number, y: number, s: number) {
  g.fillStyle = 'rgba(70,44,14,.32)'; g.beginPath(); g.ellipse(x - s * 0.4, y, s * 1.2, s * 0.2, 0, 0, TAU); g.fill()
  for (const [d, a, c] of [[-0.5, 0.3, '#b98227'], [0.5, -0.3, '#e6b84a'], [0, 0, '#d39c34']] as const) {
    g.save(); g.translate(x + d * s, y); g.rotate(a)
    poly(g, [[-0.42 * s, 0], [-0.16 * s, -0.95 * s], [-0.5 * s, -1.75 * s], [0, -1.95 * s], [0.5 * s, -1.75 * s], [0.16 * s, -0.95 * s], [0.42 * s, 0]], c)
    g.strokeStyle = '#7a4f18'; g.lineWidth = s * 0.12; g.beginPath(); g.moveTo(-0.2 * s, -0.95 * s); g.lineTo(0.2 * s, -0.95 * s); g.stroke(); g.restore()
  }
}
/** Standing wheat from x0 to x1: stalks with heavy ears, all leaning the same way in the wind. */
function wheat(g: G, x0: number, x1: number, y: number, h: number, step: number, seed: number, cols: string[]) {
  const R = rng(seed); g.lineCap = 'round'
  for (let x = x0; x < x1; x += step * (0.6 + R() * 0.8)) {
    const l = h * (0.72 + R() * 0.4), lean = h * (0.1 + R() * 0.12), c = cols[Math.floor(R() * cols.length)], w = step * 0.22
    g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x, y - l * 0.6, x + lean, y - l); g.stroke()
    g.fillStyle = c; g.beginPath(); g.ellipse(x + lean * 1.3, y - l * 0.98, w * 1.5, h * 0.13, 0.5, 0, TAU); g.fill()
  }
}
/** Violet men coming up behind the far hedge under their banners, between f0 and f1 across the field; the film brings each group up later than the last. */
const host = (depth: string, at: number, f0: number, f1: number, seed: number): FilmLayer => ({
  depth, top: c => c.hz - 120 * c.u, bottom: c => c.hz + 82 * c.u, rise: { at, secs: 1.1, from: c => 150 * c.u },
  paint: ({ g, Lw, u, hz }) => {
    const P = olive(), R = rng(seed), k = 2.35 * u, base = hz + 70 * u, n = Math.max(3, Math.round(((f1 - f0) * Lw) / (30 * u)))
    for (let i = 0; i < 2; i++) banner(g, Lw * (f0 + (f1 - f0) * (0.28 + i * 0.44)), base, 150 * u, P, chevrons(g))
    for (let i = 0; i < n; i++) put(g, Lw * (f0 + ((i + 0.2 + R() * 0.5) / n) * (f1 - f0)), base + R() * 8 * u, k, true, () => F.figure((['pike', 'sword', 'pike', 'bow'] as const)[i % 4], 'side', false, P))
    put(g, Lw * (f0 + f1) / 2, base + 6 * u, k * 1.1, true, () => F.figure('lance', 'side', false, P))
  },
})

/** A tree trunk, its foot at (x, y), w wide there, going up out of the picture (to y = top); lit on the sun's side. */
function trunk(g: G, x: number, y: number, top: number, w: number, col: string, lit: string, seed: number, right = false) {
  const R = rng(seed), h = y - top, lean = (R() - 0.5) * w * 1.6, k = right ? 1 : -1, up = (f: number) => x + lean * f, half = (f: number) => w * (0.5 - 0.16 * f)
  poly(g, [[x - w * 1.05, y + w * 0.12], [up(0.06) - w * 0.56, y - h * 0.06], [up(0.3) - half(0.3), y - h * 0.3], [up(1) - half(1), top], [up(1) + half(1), top], [up(0.3) + half(0.3), y - h * 0.3], [up(0.06) + w * 0.56, y - h * 0.06], [x + w * 1.05, y + w * 0.12], [x + w * 0.3, y + w * 0.02], [x - w * 0.2, y + w * 0.16]], col)
  poly(g, [[x + k * w * 0.95, y + w * 0.1], [up(0.06) + k * w * 0.54, y - h * 0.06], [up(0.3) + k * half(0.3), y - h * 0.3], [up(1) + k * half(1), top], [up(1) + k * half(1) * 0.45, top], [up(0.3) + k * half(0.3) * 0.5, y - h * 0.3], [up(0.05) + k * w * 0.2, y - h * 0.04]], lit)
  // a bough or two, angular, going up and out
  for (let i = 0; i < 2; i++) { const f = 0.42 + R() * 0.4, d = R() < 0.5 ? -1 : 1, bx = up(f) + d * half(f) * 0.6, by = y - h * f, l = w * (1.6 + R() * 1.8); poly(g, [[bx, by + w * 0.24], [bx + d * l * 0.55, by - l * 0.34], [bx + d * l, by - l], [bx + d * l * 0.5, by - l * 0.52], [bx, by - w * 0.2]], col) }
}
/** Ferns and brambles along y, from the left edge to the right. */
function brush(g: G, Lw: number, y: number, s: number, step: number, col: string, lit: string, seed: number) {
  const R = rng(seed)
  for (let x = -s; x < Lw + s; x += step * (0.7 + R() * 0.6)) { const r = s * (0.7 + R() * 0.6), cy = y - R() * s * 0.25; for (const [c, k, o] of [[col, 1, 0], [lit, 0.7, -0.12]] as const) for (let i = 0; i < 5; i++) { const a = -Math.PI * (0.12 + 0.19 * i), px = x + Math.cos(a) * r * k, py = cy + Math.sin(a) * r * k; poly(g, [[x + o * r - r * 0.1, cy], [(x + px) / 2 - r * 0.1, (cy + py) / 2 - r * 0.12], [px, py], [(x + px) / 2 + r * 0.1, (cy + py) / 2 + r * 0.08], [x + o * r + r * 0.1, cy]], c) } }
}
/** Violet men standing up out of the ferns between f0 and f1 across the picture; the light finds a helmet here and there. */
const watchers = (at: number, f0: number, f1: number, seed: number): FilmLayer => ({
  depth: 'watchers', top: c => c.hz - 60 * c.u, bottom: c => c.hz + 140 * c.u, rise: { at, secs: 1.3, from: c => 130 * c.u },
  paint: ({ g, Lw, u, hz, portrait, flicks }) => {
    const P = olive(), R = rng(seed), k = 3 * u, base = hz + 104 * u, n = portrait ? 3 : 4
    for (let i = 0; i < n; i++) { const x = Lw * (f0 + ((i + 0.3 + R() * 0.4) / n) * (f1 - f0)); put(g, x, base + R() * 9 * u, k, x > Lw * 0.5, () => F.figure((['bow', 'sword', 'firepot', 'pike'] as const)[(i + seed) % 4], 'side', false, P)); if (i % 2 === 0) flicks.push({ x, y: base - 62 * u, r: 9 * u }) }
  },
})
/** What the violet kingdom is hauling through the wood: something very long under a cloth, with a round wooden end that sticks out. */
function longLoad(g: G, x: number, y: number, k: number) {
  const P = olive(); for (const d of [0, 74]) put(g, x + d * k, y, k, true, () => wagon(P, 0))
  g.save(); g.translate(x, y); g.scale(k, k); g.lineCap = 'round'
  // the round end, hollowed, then the shaft going in under the cloth
  g.strokeStyle = '#3a2412'; g.lineWidth = 7; g.beginPath(); g.moveTo(-34, -31); g.lineTo(4, -31); g.stroke(); g.strokeStyle = '#c08a4e'; g.lineWidth = 4.6; g.beginPath(); g.moveTo(-34, -31); g.lineTo(4, -31); g.stroke()
  g.fillStyle = '#3a2412'; g.beginPath(); g.ellipse(-47, -31, 17, 11.5, 0, 0, TAU); g.fill(); g.fillStyle = '#d29c5c'; g.beginPath(); g.ellipse(-47, -31, 15.2, 9.8, 0, 0, TAU); g.fill(); g.fillStyle = '#85582c'; g.beginPath(); g.ellipse(-46, -30, 11, 6.4, 0, 0, TAU); g.fill()
  poly(g, [[-9, -22], [-6, -39], [18, -45], [46, -40], [78, -46], [98, -37], [103, -20], [84, -24], [66, -18], [44, -24], [20, -17], [4, -23]], '#2b1a44'); poly(g, [[-7, -23], [-4, -38], [18, -43], [46, -38], [78, -44], [96, -36], [101, -22], [84, -26], [66, -20], [44, -26], [20, -19], [4, -25]], P.col)
  poly(g, [[-4, -38], [18, -43], [46, -38], [78, -44], [96, -36], [78, -37], [46, -32], [18, -36]], 'rgba(230,214,255,.35)')
  g.strokeStyle = '#d8c49a'; g.lineWidth = 1.6; for (const d of [16, 44, 74]) { g.beginPath(); g.moveTo(d, -42); g.lineTo(d + 3, -21); g.stroke() }
  g.restore()
}

/** Mountains with sharp tops at the places given (across the picture, how high in u above the horizon), lit from the left, snow down to a ragged line. */
function crags(g: G, Lw: number, u: number, base: number, hz: number, tops: [number, number][], rock: string, lit: string, snow: string, seed: number) {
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
function farFire(g: G, x: number, y: number, s: number) {
  const l = g.createRadialGradient(x, y - 9 * s, 0, x, y - 9 * s, 74 * s); l.addColorStop(0, 'rgba(255,196,96,.85)'); l.addColorStop(0.25, 'rgba(255,146,60,.36)'); l.addColorStop(1, 'rgba(255,120,50,0)'); g.fillStyle = l; g.beginPath(); g.arc(x, y - 9 * s, 74 * s, 0, TAU); g.fill()
  poly(g, [[x - 6 * s, y + 24 * s], [x - 4 * s, y - 3 * s], [x + 4 * s, y - 3 * s], [x + 6 * s, y + 24 * s]], '#2a1c22')
  poly(g, [[x - 6 * s, y - 2 * s], [x - 7 * s, y - 10 * s], [x - 2 * s, y - 17 * s], [x + 1 * s, y - 30 * s], [x + 4 * s, y - 17 * s], [x + 7 * s, y - 9 * s], [x + 5 * s, y - 2 * s]], '#f0702a'); poly(g, [[x - 3.4 * s, y - 2 * s], [x - 3 * s, y - 9 * s], [x + 0.6 * s, y - 19 * s], [x + 3.4 * s, y - 8 * s], [x + 3 * s, y - 2 * s]], '#ffe08a')
}
const PEAKS: [number, number][] = [[0.1, 150], [0.27, 218], [0.47, 176], [0.66, 236], [0.86, 190], [1, 140]]
/** The fire on peak n of PEAKS: it comes up from behind the top. */
const beaconAt = (n: number, at: number): FilmLayer => ({
  depth: 'peaks', top: c => c.hz - 400 * c.u, bottom: c => c.hz + 20 * c.u, rise: { at, secs: 0.9, from: c => 190 * c.u },
  paint: ({ g, Lw, u, hz, flicks }) => { const [f, h] = PEAKS[n]; farFire(g, Lw * f, hz - (h - 4) * u, 1.5 * u); flicks.push({ x: Lw * f, y: hz - (h + 22) * u, r: 17 * u, hot: true }) },
})
const BALL = 58
/** Where the great glass ball is painted, on the road at the left edge; it is only ever seen going by. */
const ballAt = (u: number, hz: number) => ({ x: (BALL + 12) * u, y: hz + 124 * u - BALL * u, r: BALL * u })
const rolls = (turn: boolean): NonNullable<FilmLayer['rise']> => ({ at: 6.3, secs: 4.8, from: c => c.W * 1.3 + 160 * c.u, to: c => -340 * c.u, across: true, ...(turn ? { turn: c => ballAt(c.u, c.hz) } : {}) })

export const FILM_SCENES: Record<string, FilmLayer[]> = {
  // The farmland at harvest: gold wheat at sunrise, the church bell ringing. Then violet banners come up behind the far hedge.
  desert: [
    { depth: 'sky', top: () => 0, bottom: c => c.hz + 40 * c.u,
      paint: ({ g, C, Lw, u, hz }) => {
        const c = C.colours, s = g.createLinearGradient(0, 0, 0, hz); s.addColorStop(0, c.skyTop); s.addColorStop(0.5, c.skyMid); s.addColorStop(1, c.horizon); g.fillStyle = s; g.fillRect(0, 0, Lw, hz + 40 * u)
        const x = Lw * 0.72, y = hz - 26 * u, r = g.createRadialGradient(x, y, 0, x, y, 420 * u); r.addColorStop(0, 'rgba(255,244,190,.95)'); r.addColorStop(0.3, 'rgba(255,214,120,.45)'); r.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = r; g.fillRect(0, 0, Lw, hz + 40 * u)
        g.fillStyle = c.sun; g.beginPath(); g.arc(x, y, 40 * u, 0, TAU); g.fill()
        const R = rng(5); for (let i = 0; i < 9; i++) { const cx = R() * Lw, cy = hz * (0.16 + R() * 0.5), w = (80 + R() * 150) * u, h = (8 + R() * 9) * u; poly(g, [[cx - w, cy], [cx - w * 0.4, cy - h], [cx + w * 0.3, cy - h * 0.7], [cx + w, cy], [cx + w * 0.1, cy + h * 0.5]], 'rgba(255,236,206,.62)') }
        g.strokeStyle = 'rgba(70,44,40,.7)'; g.lineWidth = 1.8 * u // rooks, put up by the bell
        for (let i = 0; i < 9; i++) { const bx = Lw * 0.3 + (R() - 0.3) * 260 * u, by = hz - (120 + R() * 120) * u, w = (5 + R() * 5) * u; g.beginPath(); g.moveTo(bx - w, by - w * 0.5); g.quadraticCurveTo(bx - w * 0.3, by - w * 0.5, bx, by); g.quadraticCurveTo(bx + w * 0.3, by - w * 0.5, bx + w, by - w * 0.4); g.stroke() }
      } },
    { depth: 'hills', top: c => c.hz - 90 * c.u, bottom: c => c.hz + 90 * c.u,
      paint: ({ g, C, Lw, u, hz }) => {
        ridge(g, Lw, hz + 60 * u, hz - 12 * u, 60 * u, C.colours.hillFar, 6, false, u); dune(g, Lw, hz + 8 * u, hz + 90 * u, C.colours.hill, C.colours.hillShade, 2, u, 16)
        // strip fields laid over the hills
        const R = rng(13); for (let i = 0; i < 16; i++) { const x = R() * Lw, y = hz + (16 + R() * 40) * u, w = (30 + R() * 60) * u; g.globalAlpha = 0.5; poly(g, [[x, y], [x + w, y - 5 * u], [x + w * 1.2, y + 6 * u], [x + w * 0.1, y + 11 * u]], i % 2 ? '#e2b94e' : '#7f9440'); g.globalAlpha = 1 }
      } },
    { depth: 'village', top: c => c.hz - 150 * c.u, bottom: c => c.hz + 100 * c.u,
      paint: ({ g, Lw, u, hz, portrait }) => {
        const x = Lw * (portrait ? 0.3 : 0.24), y = hz + 44 * u
        cottage(g, x - 168 * u, y + 2 * u, 13 * u, false); church(g, x, y, 14.5 * u); cottage(g, x + 40 * u, y + 5 * u, 14 * u, false); cottage(g, x + 176 * u, y + 2 * u, 12 * u, true)
        for (const d of [-190, -80, 118, 196]) { g.fillStyle = '#4c5f2a'; g.beginPath(); g.arc(x + d * u, y - 18 * u, 17 * u, 0, TAU); g.fill(); g.fillStyle = '#8aa044'; g.beginPath(); g.arc(x + (d + 5) * u, y - 24 * u, 10 * u, 0, TAU); g.fill() }
      } },
    host('host', 4.3, 0.5, 0.66, 3), host('host', 5.4, 0.7, 0.86, 8), host('host', 6.5, 0.3, 0.46, 14), host('host', 7.4, 0.88, 1.02, 21),
    { depth: 'hedge', top: c => c.hz + 20 * c.u, bottom: c => c.H,
      paint: ({ g, C, Lw, H, u, hz }) => {
        const y = hz + 52 * u, R = rng(27)
        for (let x = -10 * u; x < Lw + 20 * u; x += 15 * u) { g.fillStyle = C.colours.hedge; g.beginPath(); g.arc(x, y + 8 * u, (17 + R() * 7) * u, 0, TAU); g.fill() }
        for (let x = 0; x < Lw; x += 12 * u) { g.fillStyle = C.colours.hedgeLit; g.beginPath(); g.arc(x + R() * 8 * u, y - (1 + R() * 9) * u, (4 + R() * 5) * u, 0, TAU); g.fill() }
        g.fillStyle = C.colours.hedge; g.fillRect(0, y + 8 * u, Lw, 24 * u)
        const s = g.createLinearGradient(0, y + 26 * u, 0, H); s.addColorStop(0, C.colours.stubble); s.addColorStop(1, C.colours.stubbleShade); g.fillStyle = s; g.fillRect(0, y + 26 * u, Lw, H)
        // rows of stubble running to the hedge
        g.strokeStyle = 'rgba(122,82,26,.35)'; for (let i = -14; i < 40; i++) { const x0 = Lw * 0.5 + (i - 13) * 34 * u; g.lineWidth = 2.4 * u; g.beginPath(); g.moveTo(x0, y + 26 * u); g.lineTo(Lw * 0.5 + (x0 - Lw * 0.5) * 4.6, H); g.stroke() }
      } },
    { depth: 'field', top: c => c.hz + 60 * c.u, bottom: c => c.H,
      paint: ({ g, Lw, u, hz, portrait }) => {
        const y = hz + (portrait ? 150 : 124) * u, R = rng(33)
        for (let i = 0; i < 12; i++) stook(g, Lw * ((i + 0.2 + R() * 0.6) / 12), y + (R() * 34 - 14) * u, (15 + R() * 4) * u)
      } },
    // our own men, called in from the harvest, turning to face the hedge
    { depth: 'men', top: c => c.H * (c.portrait ? 0.56 : 0.48), bottom: c => c.H,
      paint: ({ g, C, Lw, H, u, portrait }) => {
        const P = khaki(), y = H * (portrait ? 0.86 : 0.88), k = 4.5 * u * C.look.midSize
        dune(g, Lw, y - 16 * u, H, C.colours.near, C.colours.nearShade, 7, u, 10)
        const men: [number, number, F.FigKind, number][] = portrait
          ? [[0.1, 4, 'sword', 1], [0.3, -6, 'pike', 0.96], [0.52, 4, 'lance', 1], [0.74, -4, 'bow', 0.96], [0.93, 4, 'pike', 1]]
          : [[0.06, 2, 'pike', 0.96], [0.16, -6, 'sword', 0.94], [0.27, 6, 'bow', 0.98], [0.46, -4, 'lance', 1], [0.6, 4, 'pike', 0.96], [0.7, -6, 'sword', 0.94], [0.8, 4, 'bow', 0.98], [0.94, 0, 'sword', 1]]
        for (const f of portrait ? [0.41] : [0.37, 0.88]) banner(g, Lw * f, y, 170 * u, P, sunMark(g))
        for (const [fx, d, kind, sc] of men.sort((a, b) => a[1] - b[1])) { g.fillStyle = 'rgba(50,30,10,.35)'; g.beginPath(); g.ellipse(Lw * fx - 6 * u, y + d * u, (kind === 'lance' ? 62 : 26) * u, 7 * u, 0, 0, TAU); g.fill(); put(g, Lw * fx, y + d * u, k * sc, false, () => F.figure(kind, 'side', false, P)) }
      } },
    // standing wheat right against the lens
    { depth: 'lens', top: c => c.H * 0.74, bottom: c => c.H,
      paint: ({ g, C, Lw, H, u }) => { wheat(g, -20 * u, Lw, H + 6 * u, 92 * u, 9 * u, 41, [C.colours.earShade, '#8a5a1c']); wheat(g, -20 * u, Lw, H + 10 * u, 72 * u, 8 * u, 43, [C.colours.ear, '#d99a2c', '#f0c65a']) } },
  ],
  // The deep forest: green dark and mist, and our own men on the only path. The ferns grow helmets, and something long goes by behind the trees.
  swamp: [
    { depth: 'sky', top: () => 0, bottom: c => c.hz + 60 * c.u,
      paint: ({ g, C, Lw, u, hz }) => {
        const c = C.colours, s = g.createLinearGradient(0, 0, 0, hz + 40 * u); s.addColorStop(0, c.skyTop); s.addColorStop(0.55, c.skyMid); s.addColorStop(1, c.horizon); g.fillStyle = s; g.fillRect(0, 0, Lw, hz + 60 * u)
        const x = Lw * 0.3, y = hz * 0.42, r = g.createRadialGradient(x, y, 0, x, y, 460 * u); r.addColorStop(0, 'rgba(244,250,196,.9)'); r.addColorStop(0.35, 'rgba(206,226,150,.4)'); r.addColorStop(1, 'rgba(160,190,120,0)'); g.fillStyle = r; g.fillRect(0, 0, Lw, hz + 60 * u)
        const R = rng(3); for (let x0 = -20 * u; x0 < Lw + 40 * u; x0 += (26 + R() * 30) * u) trunk(g, x0, hz + 30 * u, 0, (9 + R() * 9) * u, c.farTree, c.farLit, Math.floor(R() * 999), x0 < x)
      } },
    { depth: 'wood', top: () => 0, bottom: c => c.hz + 90 * c.u,
      paint: ({ g, C, Lw, u, hz }) => {
        const c = C.colours, R = rng(9)
        for (let x = 10 * u; x < Lw + 40 * u; x += (64 + R() * 60) * u) trunk(g, x, hz + (30 + R() * 14) * u, 0, (19 + R() * 13) * u, c.tree, c.treeLit, Math.floor(R() * 999), x < Lw * 0.3)
        dune(g, Lw, hz + 26 * u, hz + 90 * u, c.floorFar, c.floor, 4, u, 9)
        // shafts of light coming down between them
        for (let i = 0; i < 6; i++) { const x = Lw * (0.12 + i * 0.13) + R() * 40 * u, w = (16 + R() * 34) * u, a = g.createLinearGradient(0, 0, 0, hz + 60 * u); a.addColorStop(0, 'rgba(240,248,190,.34)'); a.addColorStop(1, 'rgba(240,248,190,0)'); g.fillStyle = a; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x + w * 2 + 90 * u, hz + 60 * u); g.lineTo(x + 70 * u, hz + 60 * u); g.fill() }
      } },
    { depth: 'carts', top: c => c.hz - 120 * c.u, bottom: c => c.hz + 90 * c.u, rise: { at: 6, secs: 7.6, from: c => c.W * 0.62 + 160 * c.u, across: true },
      paint: ({ g, Lw, u, hz, portrait }) => longLoad(g, Lw * (portrait ? 0.3 : 0.4), hz + 66 * u, 2.1 * u) },
    { depth: 'trees', top: () => 0, bottom: c => c.hz + 130 * c.u,
      paint: ({ g, C, Lw, u, hz, portrait }) => {
        const c = C.colours, R = rng(21); for (let x = -10 * u; x < Lw + 60 * u; x += (portrait ? 190 : 230) * u * (0.8 + R() * 0.5)) trunk(g, x, hz + (96 + R() * 18) * u, 0, (40 + R() * 18) * u, c.near, c.nearLit, Math.floor(R() * 999), x < Lw * 0.3)
      } },
    watchers(4.2, 0.06, 0.32, 1), watchers(5.3, 0.62, 0.9, 6),
    { depth: 'ferns', top: c => c.hz + 40 * c.u, bottom: c => c.H,
      paint: ({ g, C, Lw, H, u, hz }) => {
        const c = C.colours, y = hz + 112 * u; brush(g, Lw, y, 52 * u, 24 * u, c.fern, c.fernLit, 15)
        const s = g.createLinearGradient(0, y - 6 * u, 0, H); s.addColorStop(0, c.floor); s.addColorStop(1, c.floorNear); g.fillStyle = s; g.fillRect(0, y - 6 * u, Lw, H); brush(g, Lw, y + 14 * u, 30 * u, 20 * u, c.fern, c.fernLit, 18)
      } },
    // our own column, one behind the other on the path
    { depth: 'men', top: c => c.H * (c.portrait ? 0.56 : 0.46), bottom: c => c.H,
      paint: ({ g, C, Lw, H, u, portrait }) => {
        const P = khaki(), y = H * (portrait ? 0.86 : 0.88), k = 4.5 * u * C.look.midSize, c = C.colours
        dune(g, Lw, y - 26 * u, H, c.floor, c.floorNear, 7, u, 9); poly(g, [[0, y - 8 * u], [Lw, y - 14 * u], [Lw, y + 26 * u], [0, y + 32 * u]], c.path)
        const men: F.FigKind[] = portrait ? ['bow', 'sword', 'lance', 'pike', 'sword'] : ['bow', 'pike', 'sword', 'sword', 'lance', 'pike', 'bow', 'pick', 'sword']
        banner(g, Lw * (portrait ? 0.4 : 0.44), y + 2 * u, 160 * u, P, sunMark(g))
        men.forEach((kind, i) => { const x = Lw * ((i + 0.5) / men.length), d = i % 2 ? 6 * u : 0; g.fillStyle = 'rgba(10,16,8,.42)'; g.beginPath(); g.ellipse(x - 6 * u, y + d, (kind === 'lance' ? 62 : 26) * u, 7 * u, 0, 0, TAU); g.fill(); put(g, x, y + d, k, false, () => F.figure(kind, 'side', false, P)) })
      } },
    // a great trunk and dark ferns right against the lens
    { depth: 'lens', top: () => 0, bottom: c => c.H,
      paint: ({ g, C, Lw, H, u, portrait }) => { const c = C.colours; trunk(g, Lw * (portrait ? 0.5 : 0.46), H + 30 * u, 0, 120 * u, c.lens, c.lensLit, 5); brush(g, Lw, H + 14 * u, 74 * u, 44 * u, c.lens, c.lensLit, 31) } },
  ],
  // The high road at dusk: beacons light one by one along the peaks, a violet cart has lost what it carried, and that comes rolling down past our men.
  alpine: [
    { depth: 'sky', top: () => 0, bottom: c => c.hz + 40 * c.u,
      paint: ({ g, C, Lw, u, hz }) => {
        const c = C.colours, s = g.createLinearGradient(0, 0, 0, hz); s.addColorStop(0, c.skyTop); s.addColorStop(0.55, c.skyMid); s.addColorStop(1, c.horizon); g.fillStyle = s; g.fillRect(0, 0, Lw, hz + 40 * u)
        const R = rng(8); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,250,230,${0.2 + R() * 0.6})`; const r = (0.6 + R() * 1.1) * u; g.beginPath(); g.arc(R() * Lw, R() * hz * 0.62, r, 0, TAU); g.fill() }
        const x = Lw * 0.24, y = hz * 0.86, r = g.createRadialGradient(x, y, 0, x, y, 430 * u); r.addColorStop(0, 'rgba(255,186,140,.75)'); r.addColorStop(0.4, 'rgba(240,140,130,.3)'); r.addColorStop(1, 'rgba(200,110,140,0)'); g.fillStyle = r; g.fillRect(0, 0, Lw, hz + 40 * u)
        for (let i = 0; i < 7; i++) { const cx = R() * Lw, cy = hz * (0.24 + R() * 0.4), w = (90 + R() * 170) * u, h = (6 + R() * 8) * u; poly(g, [[cx - w, cy], [cx - w * 0.3, cy - h], [cx + w * 0.4, cy - h * 0.6], [cx + w, cy], [cx, cy + h * 0.6]], 'rgba(232,170,176,.34)') }
      } },
    { depth: 'far', top: c => c.hz - 200 * c.u, bottom: c => c.hz + 60 * c.u,
      paint: ({ g, C, Lw, u, hz }) => { const c = C.colours; crags(g, Lw, u, hz + 60 * u, hz, [[0.02, 90], [0.17, 128], [0.37, 104], [0.56, 138], [0.76, 112], [0.95, 134]], c.farRock, c.farLit, c.farSnow, 4) } },
    beaconAt(3, 2.3), beaconAt(1, 3.4), beaconAt(4, 4.5), beaconAt(2, 5.4),
    { depth: 'peaks', top: c => c.hz - 250 * c.u, bottom: c => c.hz + 110 * c.u,
      paint: ({ g, C, Lw, u, hz }) => {
        const c = C.colours; crags(g, Lw, u, hz + 110 * u, hz, PEAKS, c.rock, c.rockLit, c.snow, 12)
        const m = g.createLinearGradient(0, hz - 40 * u, 0, hz + 100 * u); m.addColorStop(0, 'rgba(196,186,220,0)'); m.addColorStop(1, 'rgba(206,196,226,.75)'); g.fillStyle = m; g.fillRect(0, hz - 40 * u, Lw, 150 * u)
      } },
    // the road along the mountain, and the violet cart standing on it with its cloth hanging and nothing under it
    { depth: 'road', top: c => c.hz - 70 * c.u, bottom: c => Math.max(c.hz + 230 * c.u, c.H * 0.86),
      paint: ({ g, C, Lw, H, u, hz, portrait }) => {
        const c = C.colours, y = hz + 92 * u, R = rng(40)
        for (let x = 20 * u; x < Lw; x += (90 + R() * 150) * u) { const h = (58 + R() * 48) * u; for (let i = 0; i < 4; i++) { const yy = y + 6 * u - h * (0.1 + i * 0.2), w = h * (0.32 - i * 0.055); poly(g, [[x - w, yy], [x, yy - h * 0.36], [x + w, yy]], c.pine); poly(g, [[x - w * 0.7, yy - h * 0.1], [x, yy - h * 0.36], [x + w * 0.24, yy - h * 0.2], [x - w * 0.1, yy - h * 0.16]], c.snow) } }
        dune(g, Lw, y, Math.max(hz + 230 * u, H * 0.86), c.roadSnow, c.roadShade, 3, u, 6); poly(g, [[0, y + 14 * u], [Lw, y + 10 * u], [Lw, y + 40 * u], [0, y + 46 * u]], c.road)
        const P = olive(), x = Lw * (portrait ? 0.8 : 0.72), k = 2.2 * u
        for (const [d, kind] of [[-86, 'sword'], [78, 'pike'], [104, 'sword']] as const) put(g, x + d * u, y + 26 * u, k * 1.1, d < 0, () => F.figure(kind, 'side', false, P))
        g.save(); g.translate(x, y + 30 * u); g.rotate(-0.17); put(g, 0, 0, k * 1.15, true, () => wagon(P, 0)); g.restore()
        poly(g, [[x - 44 * u, y - 24 * u], [x - 10 * u, y - 44 * u], [x + 40 * u, y - 30 * u], [x + 52 * u, y + 20 * u], [x + 30 * u, y + 6 * u], [x + 12 * u, y + 24 * u], [x - 8 * u, y - 8 * u], [x - 30 * u, y + 2 * u]], '#2b1a44'); poly(g, [[x - 40 * u, y - 24 * u], [x - 9 * u, y - 41 * u], [x + 38 * u, y - 28 * u], [x + 48 * u, y + 14 * u], [x + 30 * u, y + 2 * u], [x + 12 * u, y + 19 * u], [x - 6 * u, y - 11 * u], [x - 28 * u, y - 2 * u]], P.col)
      } },
    // what fell off it: a ball of glass as high as a house, a storm of colour inside, turning as it rolls
    { depth: 'road', top: c => c.hz - 40 * c.u, bottom: c => c.hz + 180 * c.u, rise: rolls(true),
      paint: ({ g, u, hz }) => {
        const b = ballAt(u, hz); g.save(); g.translate(b.x, b.y)
        const f = g.createRadialGradient(0, 0, b.r * 0.1, 0, 0, b.r); f.addColorStop(0, '#a6e0da'); f.addColorStop(0.7, '#5fa9b0'); f.addColorStop(1, '#35708a'); g.fillStyle = f; g.beginPath(); g.arc(0, 0, b.r, 0, TAU); g.fill()
        g.scale(b.r / 10, b.r / 10); poly(g, [[-7, 3], [-2, -2.6], [3, -1], [7.4, -4.4], [6.4, 0.4], [2, 2.6], [-2, 1], [-5.4, 5.4]], '#e0603a'); poly(g, [[-6, 0.4], [-1, -4.6], [4, -3.4], [6.4, -6], [4.6, -1.4], [-1, -1.6], [-6, 3]], '#f4d060'); poly(g, [[-3, 7.4], [1, 4.6], [5.4, 5], [3.4, 7.2]], '#f7efe0'); g.restore()
      } },
    { depth: 'road', top: c => c.hz - 40 * c.u, bottom: c => c.hz + 180 * c.u, rise: rolls(false),
      paint: ({ g, u, hz }) => {
        const b = ballAt(u, hz); g.strokeStyle = '#1d3a4a'; g.lineWidth = 2.6 * u; g.beginPath(); g.arc(b.x, b.y, b.r, 0, TAU); g.stroke()
        g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(b.x - b.r * 0.42, b.y - b.r * 0.5, b.r * 0.26, b.r * 0.14, -0.7, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 4 * u; g.beginPath(); g.arc(b.x, b.y, b.r * 0.82, 0.3, 1.3); g.stroke()
        for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(246,246,255,${0.8 - i * 0.075})`; g.beginPath(); g.arc(b.x + (b.r * 0.3 + i * 15 * u), b.y + b.r - (3 + (i * 7) % 5 * 2.4) * u, (9 + i * 1.6) * u, 0, TAU); g.fill() } // snow thrown up behind it
      } },
    // our own men on the near road; every head is turned to look
    { depth: 'men', top: c => c.H * (c.portrait ? 0.54 : 0.44), bottom: c => c.H,
      paint: ({ g, C, Lw, H, u, portrait }) => {
        const P = khaki(), y = H * (portrait ? 0.86 : 0.88), k = 4.5 * u * C.look.midSize, c = C.colours
        dune(g, Lw, y - 24 * u, H, c.near, c.nearShade, 7, u, 9); poly(g, [[0, y - 6 * u], [Lw, y - 12 * u], [Lw, y + 24 * u], [0, y + 30 * u]], c.road)
        const men: [number, F.FigKind, boolean][] = portrait ? [[0.1, 'bow', false], [0.3, 'sword', false], [0.55, 'lance', false], [0.78, 'pike', true], [0.94, 'sword', true]] : [[0.05, 'sword', false], [0.15, 'pike', false], [0.26, 'bow', false], [0.42, 'lance', false], [0.56, 'pike', false], [0.66, 'sword', false], [0.77, 'bow', true], [0.9, 'pike', true]]
        banner(g, Lw * (portrait ? 0.42 : 0.34), y + 2 * u, 168 * u, P, sunMark(g))
        men.forEach(([fx, kind, flip], i) => { const x = Lw * fx, d = i % 2 ? 6 * u : 0; g.fillStyle = 'rgba(60,60,110,.34)'; g.beginPath(); g.ellipse(x + 8 * u, y + d, (kind === 'lance' ? 62 : 26) * u, 7 * u, 0, 0, TAU); g.fill(); put(g, x, y + d, k, flip, () => F.figure(kind, 'side', false, P)) })
      } },
    // a drift and the falling snow right against the lens
    { depth: 'lens', top: () => 0, bottom: c => c.H,
      paint: ({ g, C, Lw, H, u }) => {
        const c = C.colours, R = rng(51); dune(g, Lw, H - 26 * u, H, c.snow, c.near, 5, u, 14)
        for (let i = 0; i < 130; i++) { g.fillStyle = `rgba(255,255,255,${0.4 + R() * 0.5})`; g.beginPath(); g.arc(R() * Lw, R() * H, (1.2 + R() * 3.4) * u, 0, TAU); g.fill() }
      } },
  ],
}
