// SAFFRON & VIOLET's last chapter in paint: the film that opens the castle town, and the six shots of the victory film
// (their words, order and length: cinematics.ts, ending.ts). Far to near, like every scene in film-scenes.ts.
import * as F from '../../render/figures'
import { glassBall, greatEngine } from '../../render/great'
import type { FilmLayer } from '../../ui/cinematic'
import { dune, khaki, olive, put, ridge, rng, type G } from '../../ui/scene-paint'
import { church, cottage, crags, stook, trunk, wheat } from './film-art'
import { banner, chevrons, poly, sunMark } from './title-scene'

const TAU = Math.PI * 2
/** Where each scene's light comes from, across the screen (0 left, 1 right). */
export const TOWN_SUN: Record<string, number> = { urban: 0.2, gatefall: 0.5, yield: 0.7, raising: 0.76, bells: 0.8, homeward: 0.3, harvest: 0.74 }

/** The colours a town is painted in: its stone and tiles, each with a lit side, and the light in the windows. */
interface Stone { wall: string; lit: string; roof: string; roofLit: string; window: string; flag: string }
const stoneOf = (c: Record<string, string>): Stone => ({ wall: c.wall, lit: c.wallLit, roof: c.roof, roofLit: c.roofLit, window: c.window, flag: c.flag })
/** One stretch of town wall from x0 to x1, its foot at y: battlements, and a tower every so often. The sun is on side k (-1 left, 1 right). */
function townWall(g: G, x0: number, x1: number, y: number, h: number, s: number, p: Stone, towers: number, gate: boolean) {
  g.fillStyle = p.wall; g.fillRect(x0, y - h, x1 - x0, h); for (let x = x0; x < x1 - 2 * s; x += 9 * s) g.fillRect(x, y - h - 5 * s, 5.4 * s, 6 * s)
  g.fillStyle = 'rgba(255,240,214,.14)'; g.fillRect(x0, y - h, x1 - x0, 3 * s); g.fillStyle = 'rgba(20,12,30,.16)'; g.fillRect(x0, y - h * 0.34, x1 - x0, h * 0.34)
  for (let i = 0; i < towers; i++) {
    const x = x0 + ((x1 - x0) * i) / (towers - 1), w = 15 * s, t = y - h * 1.55
    g.fillStyle = p.wall; g.fillRect(x - w, t, w * 2, y - t); g.fillStyle = p.lit; g.fillRect(x - w, t, w * 0.62, y - t); for (let k = 0; k < 4; k++) { g.fillStyle = k ? p.wall : p.lit; g.fillRect(x - w * 1.12 + k * w * 0.62, t - 6 * s, w * 0.38, 7 * s) }
    g.fillStyle = p.window; g.fillRect(x + 1 * s, t + 9 * s, 3.4 * s, 8 * s)
  }
  if (gate) { const x = (x0 + x1) / 2; g.fillStyle = p.wall; g.fillRect(x - 30 * s, y - h * 1.4, 60 * s, h * 1.4); g.fillStyle = p.lit; g.fillRect(x - 30 * s, y - h * 1.4, 9 * s, h * 1.4); g.fillStyle = '#1c1420'; g.beginPath(); g.roundRect(x - 13 * s, y - h * 0.92, 26 * s, h * 0.92, [13 * s, 13 * s, 0, 0]); g.fill() }
}
/** A row of town houses standing shoulder to shoulder from x0 to x1, some with a light on. */
function houseRow(g: G, x0: number, x1: number, y: number, s: number, p: Stone, seed: number) {
  const R = rng(seed)
  for (let x = x0; x < x1 - 14 * s;) {
    const w = (20 + R() * 16) * s, h = (18 + R() * 18) * s, r = (13 + R() * 9) * s
    g.fillStyle = R() < 0.5 ? p.wall : p.lit; g.fillRect(x, y - h, w, h); poly(g, [[x - 2 * s, y - h], [x + w / 2, y - h - r], [x + w + 2 * s, y - h]], p.roof); poly(g, [[x - 2 * s, y - h], [x + w / 2, y - h - r], [x + w * 0.42, y - h]], p.roofLit)
    g.fillStyle = R() < 0.62 ? p.window : 'rgba(24,16,30,.55)'; g.fillRect(x + w * 0.28, y - h * 0.72, 4 * s, 6 * s); if (R() < 0.5) g.fillRect(x + w * 0.62, y - h * 0.72, 4 * s, 6 * s)
    x += w + R() * 5 * s
  }
}
/** The keep: one great tower between two smaller ones, a pointed roof and a flag on each. Its foot at (x, y). */
function keep(g: G, x: number, y: number, s: number, p: Stone, flags = true) {
  for (const [d, w, h] of [[-62, 17, 96], [62, 17, 88], [0, 34, 138]] as const) {
    const cx = x + d * s, t = y - h * s
    g.fillStyle = p.wall; g.fillRect(cx - w * s, t, w * 2 * s, h * s); g.fillStyle = p.lit; g.fillRect(cx - w * s, t, w * 0.6 * s, h * s); poly(g, [[cx - w * 1.24 * s, t], [cx, t - w * 1.9 * s], [cx + w * 1.24 * s, t]], p.roof); poly(g, [[cx - w * 1.24 * s, t], [cx, t - w * 1.9 * s], [cx - w * 0.3 * s, t]], p.roofLit)
    g.fillStyle = p.window; for (let k = 0; k < (d ? 2 : 3); k++) g.fillRect(cx + 1 * s, t + (14 + k * 24) * s, 4.6 * s, 10 * s)
    if (flags) { const f = t - w * 1.9 * s; g.fillStyle = '#2a1a20'; g.fillRect(cx - 0.8 * s, f - 26 * s, 1.6 * s, 27 * s); poly(g, [[cx, f - 26 * s], [cx + 30 * s, f - 20 * s], [cx, f - 12 * s]], p.flag) }
  }
}
/** The whole town on its hill: three walls, one inside the other, streets between them and the keep on top. The first wall's foot is at (x, y). */
function town(g: G, x: number, y: number, s: number, p: Stone, part: 'all' | 'inside' | 'outer wall' = 'all') {
  const outer = () => townWall(g, x - 352 * s, x + 352 * s, y, 36 * s, s, p, 6, true)
  if (part === 'outer wall') { outer(); return }
  keep(g, x, y - 148 * s, s, p); townWall(g, x - 124 * s, x + 124 * s, y - 128 * s, 30 * s, s, p, 3, false)
  houseRow(g, x - 214 * s, x + 214 * s, y - 92 * s, s * 0.94, p, 11); townWall(g, x - 232 * s, x + 232 * s, y - 68 * s, 31 * s, s, p, 4, false)
  houseRow(g, x - 330 * s, x + 330 * s, y - 30 * s, s * 1.08, p, 24); if (part === 'all') outer()
}
const skyOver = (g: G, Lw: number, top: string, mid: string, low: string, to: number) => { const s = g.createLinearGradient(0, 0, 0, to); s.addColorStop(0, top); s.addColorStop(0.55, mid); s.addColorStop(1, low); g.fillStyle = s; g.fillRect(0, 0, Lw, to) }
const glow = (g: G, Lw: number, H: number, x: number, y: number, r: number, c: string, a: number) => { const s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, `rgba(${c},${a})`); s.addColorStop(0.35, `rgba(${c},${a * 0.42})`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = s; g.fillRect(0, 0, Lw, H) }
const clouds = (g: G, Lw: number, hz: number, u: number, c: string, seed: number) => { const R = rng(seed); for (let i = 0; i < 9; i++) { const x = R() * Lw, y = hz * (0.12 + R() * 0.56), w = (90 + R() * 170) * u, h = (7 + R() * 9) * u; poly(g, [[x - w, y], [x - w * 0.35, y - h], [x + w * 0.35, y - h * 0.7], [x + w, y], [x + w * 0.1, y + h * 0.55]], c) } }
const underfoot = (g: G, x: number, y: number, u: number, kind: F.FigKind) => { g.fillStyle = 'rgba(40,24,30,.36)'; g.beginPath(); g.ellipse(x, y, (kind === 'lance' ? 62 : 26) * u, 7 * u, 0, 0, TAU); g.fill() }
/** A line of our own men: where across the picture, which man, turned round or not. */
function ranks(g: G, Lw: number, y: number, k: number, u: number, men: [number, F.FigKind, boolean?][], P = khaki()) { men.forEach(([f, kind, flip], i) => { const d = i % 2 ? 7 * u : 0; underfoot(g, Lw * f, y + d, u, kind); put(g, Lw * f, y + d, k, !!flip, () => F.figure(kind, 'side', false, P)) }) }
/** Rooks put up into the air, all at once. */
function rooks(g: G, x: number, y: number, u: number, n: number, seed: number) {
  const R = rng(seed); g.strokeStyle = 'rgba(52,34,44,.85)'; g.lineWidth = 2 * u; g.lineCap = 'round'
  for (let i = 0; i < n; i++) { const a = -Math.PI * (0.15 + R() * 0.7), d = (24 + R() * 92) * u, bx = x + Math.cos(a) * d * 1.3, by = y + Math.sin(a) * d, w = (5 + R() * 6) * u; g.beginPath(); g.moveTo(bx - w, by - w * 0.6); g.quadraticCurveTo(bx - w * 0.3, by - w * 0.6, bx, by); g.quadraticCurveTo(bx + w * 0.3, by - w * 0.6, bx + w, by - w * 0.5); g.stroke() }
}
const DUST = ['#cdb48c', '#dcc6a0', '#c2a77e', '#e6d3b0']
/** A wall of dust over the whole picture; it rolls in from below, or sinks away. Thick: nothing shows through anywhere; else it is ragged along the top. */
const dust = (seed: number, thick: boolean, rise: NonNullable<FilmLayer['rise']>): FilmLayer => ({
  depth: 'front', top: () => 0, bottom: c => c.H, rise,
  paint: ({ g, Lw, H, u }) => { const R = rng(seed), b = g.createLinearGradient(0, 0, 0, H); b.addColorStop(0, thick ? '#d6bf96' : 'rgba(220,198,160,0)'); b.addColorStop(0.24, '#d6bf96'); b.addColorStop(1, '#c2a77e'); g.fillStyle = b; g.fillRect(0, 0, Lw, H)
    for (let i = 0; i < 150; i++) { const y = H * ((thick ? 0 : 0.12) + R() * 0.95), r = (30 + R() * 78) * u; g.globalAlpha = 0.34 + R() * 0.4; g.fillStyle = DUST[i % 4]; g.beginPath(); g.arc(R() * Lw, y, r, 0, TAU); g.fill() } g.globalAlpha = 1 },
})
/** A shield lying flat, or on its way there. */
const shield = (g: G, x: number, y: number, r: number, a: number, col: string, deep: string) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(r / 10, r / 10); poly(g, [[-9, -5], [9, -5], [8, 2], [0, 8], [-8, 2]], '#22142e'); poly(g, [[-7.8, -4], [7.8, -4], [7, 1.6], [0, 6.8], [-7, 1.6]], col); poly(g, [[-7.8, -4], [0, -4], [0, 6.8], [-7, 1.6]], deep); g.strokeStyle = '#f2ecff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-4, 1); g.lineTo(0, -2.4); g.lineTo(4, 1); g.stroke(); g.restore() }
const falls = (at: number, spots: [number, number, number][]): FilmLayer => ({
  depth: 'yard', top: c => c.hz - 120 * c.u, bottom: c => c.hz + 260 * c.u, rise: { at, secs: 0.5, from: c => -62 * c.u },
  paint: ({ g, Lw, u, hz }) => { const P = olive(); for (const [f, y, a] of spots) shield(g, Lw * f, hz + y * u, 21 * u, a, P.col, P.deep) },
})
/** Where the crown comes to rest, and how big it is. */
const crownAt = (c: { u: number; hz: number; Lw: number }) => ({ x: c.Lw * 0.47, y: c.hz + 206 * c.u, r: 24 * c.u })
/** The mill at Millbrook: where its cap is. */
const capAt = (c: { u: number; hz: number; Lw: number; portrait: boolean }) => ({ x: c.Lw * (c.portrait ? 0.7 : 0.66), y: c.hz - 118 * c.u })
const BELL = { x: 0.2, y: 0.07 }
/** The countryside a bell's sound crosses, or an army: the town, the mountains, the forest, the farms, left to right in four parts. */
function country(g: G, Lw: number, u: number, hz: number, p: Stone, at: [number, number, number, number], size: number) {
  const [a, b, c, d] = at, wide = Lw * (c - b)
  g.save(); g.translate(Lw * b - wide * 0.55, 0); crags(g, wide * 1.1, u * size, hz + 40 * u, hz + 10 * u, [[0.12, 130], [0.33, 200], [0.55, 168], [0.78, 214], [0.96, 126]], '#7d7196', '#b79aa4', '#fbe9da', 12); g.restore()
  ridge(g, Lw, hz + 90 * u, hz + 14 * u, 26 * u, '#8f9a5c', 6, false, u)
  town(g, Lw * a, hz + 42 * u, 0.62 * u * size, p)
  const R = rng(9); for (let i = 0; i < 26; i++) { const x = Lw * c + (R() - 0.5) * wide * 0.95; trunk(g, x, hz + (34 + R() * 22) * u, hz - (70 + R() * 60) * u * size, (8 + R() * 8) * u, '#4a5a34', '#93a04c', Math.floor(R() * 999), true) }
  for (let i = 0; i < 46; i++) { const x = Lw * c + (R() - 0.5) * wide, y = hz - (40 + R() * 92) * u * size, r = (18 + R() * 20) * u * size; g.fillStyle = i % 3 ? '#55683a' : '#8d9c48'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill() }
  const x = Lw * d, y = hz + 50 * u; cottage(g, x - 120 * u, y + 2 * u, 11 * u, false); church(g, x, y, 13 * u); cottage(g, x + 34 * u, y + 4 * u, 12 * u, false)
}
const landOf = (g: G, Lw: number, u: number, hz: number, H: number) => { dune(g, Lw, hz + 46 * u, H, '#e0bc62', '#a3752c', 2, u, 8); const R = rng(13); for (let i = 0; i < 26; i++) { const x = R() * Lw, y = hz + (56 + R() * 40) * u, w = (40 + R() * 80) * u; g.globalAlpha = 0.45; poly(g, [[x, y], [x + w, y - 4 * u], [x + w * 1.2, y + 7 * u], [x + w * 0.1, y + 12 * u]], i % 2 ? '#f0cf74' : '#8f9a48'); g.globalAlpha = 1 } }

export const TOWN_SCENES: Record<string, FilmLayer[]> = {
  // The violet town at dusk: three walls up a hill, a light in every window, and our fires all round it. Banners go up on both sides.
  urban: [
    { depth: 'sky', top: () => 0, bottom: c => c.hz + 60 * c.u,
      paint: ({ g, C, Lw, u, hz }) => {
        const c = C.colours; skyOver(g, Lw, c.skyTop, c.skyMid, c.horizon, hz + 60 * u); glow(g, Lw, hz + 60 * u, Lw * 0.2, hz - 6 * u, 520 * u, '255,176,104', 0.9)
        const R = rng(8); for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,244,226,${0.2 + R() * 0.55})`; g.beginPath(); g.arc(R() * Lw, R() * hz * 0.5, (0.6 + R()) * u, 0, TAU); g.fill() }
        clouds(g, Lw, hz, u, 'rgba(120,62,110,.42)', 5); ridge(g, Lw, hz + 60 * u, hz + 12 * u, 46 * u, c.far, 6, false, u)
      } },
    { depth: 'town', top: c => c.hz - 380 * c.u, bottom: c => c.hz + 90 * c.u,
      paint: ({ g, C, Lw, u, hz, portrait }) => {
        const x = Lw * (portrait ? 0.56 : 0.62), k = u * (portrait ? 0.72 : 1), c = C.colours
        poly(g, [[x - 520 * k, hz + 90 * u], [x - 340 * k, hz + 6 * u], [x - 200 * k, hz - 74 * k], [x - 110 * k, hz - 128 * k], [x + 110 * k, hz - 128 * k], [x + 200 * k, hz - 74 * k], [x + 340 * k, hz + 6 * u], [x + 520 * k, hz + 90 * u]], c.hill)
        town(g, x, hz + 30 * u, k, stoneOf(c), 'inside'); const m = g.createLinearGradient(0, hz - 10 * u, 0, hz + 80 * u); m.addColorStop(0, 'rgba(150,92,120,0)'); m.addColorStop(1, 'rgba(150,92,120,.5)'); g.fillStyle = m; g.fillRect(0, hz - 10 * u, Lw, 100 * u)
      } },
    // violet banners come up from behind the outer wall
    ...([[4.4, -92], [5.3, 104], [6.1, -232], [6.8, 246]] as const).map(([at, d]): FilmLayer => ({
      depth: 'town', top: c => c.hz - 160 * c.u, bottom: c => c.hz + 60 * c.u, rise: { at, secs: 1.1, from: c => 130 * c.u },
      paint: ({ g, Lw, u, hz, portrait }) => { const q = u * (portrait ? 0.72 : 1); banner(g, Lw * (portrait ? 0.56 : 0.62) + d * q, hz + 20 * u, 118 * q, olive(), chevrons(g)) } })),
    { depth: 'town', top: c => c.hz - 60 * c.u, bottom: c => c.hz + 90 * c.u, paint: ({ g, C, Lw, u, hz, portrait }) => { g.fillStyle = C.colours.plain; g.fillRect(0, hz + 29 * u, Lw, 60 * u); town(g, Lw * (portrait ? 0.56 : 0.62), hz + 30 * u, u * (portrait ? 0.72 : 1), stoneOf(C.colours), 'outer wall') } },
    // the plain before the walls, with our tents and fires on it
    { depth: 'plain', top: c => c.hz + 10 * c.u, bottom: c => c.H,
      paint: ({ g, C, Lw, H, u, hz, flicks }) => {
        const c = C.colours, R = rng(31); dune(g, Lw, hz + 46 * u, H, c.plain, c.plainShade, 3, u, 8)
        const P = khaki(); for (let i = 0; i < 15; i++) {
          const x = Lw * ((i + 0.2 + R() * 0.6) / 15), y = hz + (74 + (i % 3) * 26 + R() * 10) * u, s = (0.8 + (i % 3) * 0.22) * u
          poly(g, [[x - 20 * s, y], [x - 16 * s, y - 14 * s], [x, y - 34 * s], [x + 16 * s, y - 14 * s], [x + 20 * s, y]], '#c98a34'); poly(g, [[x - 20 * s, y], [x - 16 * s, y - 14 * s], [x, y - 34 * s], [x - 5 * s, y]], '#f2c26a'); poly(g, [[x + 1 * s, y], [x + 5 * s, y - 16 * s], [x + 9 * s, y]], '#4a2a1c')
          if (i % 2) continue; const fx = x + 38 * s, fy = y + 6 * s, l = g.createRadialGradient(fx, fy, 0, fx, fy, 60 * s); l.addColorStop(0, 'rgba(255,190,96,.8)'); l.addColorStop(1, 'rgba(255,140,60,0)'); g.fillStyle = l; g.beginPath(); g.ellipse(fx, fy, 60 * s, 26 * s, 0, 0, TAU); g.fill()
          poly(g, [[fx - 6 * s, fy], [fx - 5 * s, fy - 8 * s], [fx, fy - 19 * s], [fx + 5 * s, fy - 8 * s], [fx + 6 * s, fy]], '#ff9a3c'); poly(g, [[fx - 3 * s, fy], [fx, fy - 11 * s], [fx + 3 * s, fy]], '#ffe9a6'); flicks.push({ x: fx, y: fy - 8 * s, r: 10 * s, hot: true }); put(g, fx + 20 * s, fy + 3 * s, 1.7 * s, true, () => F.figure((['sword', 'bow', 'pike'] as const)[i % 3], 'side', false, P))
        }
      } },
    { depth: 'men', top: c => c.H * (c.portrait ? 0.54 : 0.42), bottom: c => c.H,
      paint: ({ g, C, Lw, H, u, portrait }) => {
        const y = H * (portrait ? 0.86 : 0.88), k = 4.5 * u * C.look.midSize, c = C.colours; dune(g, Lw, y - 22 * u, H, c.near, c.nearShade, 7, u, 9)
        for (const f of portrait ? [0.4] : [0.31, 0.83]) banner(g, Lw * f, y, 172 * u, khaki(), sunMark(g))
        ranks(g, Lw, y, k, u, portrait ? [[0.1, 'bow'], [0.3, 'sword'], [0.56, 'lance'], [0.78, 'pike'], [0.94, 'sword']] : [[0.05, 'pike'], [0.14, 'sword'], [0.23, 'bow'], [0.4, 'lance'], [0.54, 'pike'], [0.63, 'sword'], [0.73, 'firepot'], [0.92, 'pike']])
      } },
    { depth: 'lens', top: c => c.H * 0.7, bottom: c => c.H, paint: ({ g, Lw, H, u }) => { for (let i = 0; i < 9; i++) { const x = Lw * ((i + 0.5) / 9), d = (i * 37) % 60; g.strokeStyle = '#1a0f16'; g.lineWidth = 9 * u; g.beginPath(); g.moveTo(x, H + 10 * u); g.lineTo(x + 34 * u, H - (74 + d) * u); g.stroke(); poly(g, [[x + 22 * u, H - (70 + d) * u], [x + 42 * u, H - (122 + d) * u], [x + 46 * u, H - (70 + d) * u]], '#3a2a3a') } } },
  ],

  // ---- the victory film
  // One: the last gate. The ram's crew has had its say; the doors go down, and the dust takes the whole picture.
  gatefall: [
    { depth: 'wall', top: () => 0, bottom: c => c.hz + 170 * c.u,
      paint: ({ g, Lw, u, hz }) => { // what is behind the doors: morning, and the keep
        skyOver(g, Lw, '#ffd98a', '#ffe9b8', '#fff4d6', hz + 170 * u); glow(g, Lw, hz + 170 * u, Lw * 0.5, hz - 20 * u, 330 * u, '255,250,226', 1); keep(g, Lw * 0.5, hz + 120 * u, 1.25 * u, { wall: '#b58c86', lit: '#f0c8a0', roof: '#8c5566', roofLit: '#d48c74', window: '#6b4452', flag: olive().col })
        g.fillStyle = '#d9b77c'; g.fillRect(0, hz + 112 * u, Lw, 60 * u)
      } },
    { depth: 'wall', top: c => c.hz - 210 * c.u, bottom: c => c.hz + 190 * c.u, rise: { at: 2.7, secs: 0.6, from: () => 0, to: c => 380 * c.u },
      paint: ({ g, Lw, u, hz }) => {
        const x = Lw * 0.5, y = hz + 160 * u
        for (const d of [-1, 1]) {
          g.fillStyle = '#5b3a24'; g.fillRect(d < 0 ? x - 128 * u : x, y - 330 * u, 128 * u, 330 * u); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#7a5030' : '#8c5e3a'; g.fillRect((d < 0 ? x - 126 * u : x + 2 * u) + i * 21 * u, y - 330 * u, 18.6 * u, 330 * u) }
          g.fillStyle = '#3a3138'; for (const h of [66, 176, 286]) { g.fillRect(d < 0 ? x - 128 * u : x + 6 * u, y - h * u, 122 * u, 15 * u); g.fillStyle = '#8d8590'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc((d < 0 ? x - 112 * u : x + 20 * u) + i * 23 * u, y - (h - 7) * u, 3.2 * u, 0, TAU); g.fill() } g.fillStyle = '#3a3138' }
        }
        g.strokeStyle = '#1c1014'; g.lineWidth = 5 * u; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 330 * u); g.stroke(); g.lineWidth = 4 * u; g.beginPath(); g.moveTo(x - 34 * u, y - 64 * u); g.lineTo(x - 8 * u, y - 96 * u); g.lineTo(x - 22 * u, y - 128 * u); g.lineTo(x + 26 * u, y - 170 * u); g.moveTo(x + 6 * u, y - 60 * u); g.lineTo(x + 40 * u, y - 104 * u); g.stroke()
      } },
    { depth: 'wall', top: () => 0, bottom: c => c.hz + 170 * c.u,
      paint: ({ g, C, Lw, u, hz }) => {
        const x = Lw * 0.5, y = hz + 160 * u, c = C.colours, R = rng(17)
        g.save(); g.beginPath(); g.rect(0, 0, Lw, y + 10 * u); g.moveTo(x - 122 * u, y + 10 * u); g.lineTo(x - 122 * u, y - 190 * u); g.arc(x, y - 190 * u, 122 * u, Math.PI, 0); g.lineTo(x + 122 * u, y + 10 * u); g.closePath(); g.clip('evenodd')
        g.fillStyle = c.wall; g.fillRect(0, 0, Lw, y + 10 * u); for (let r = 0, yy = y; yy > -20 * u; yy -= 34 * u, r++) for (let xx = (r % 2 ? -40 : 0) * u; xx < Lw; xx += 82 * u) { g.fillStyle = ['rgba(255,226,190,.10)', 'rgba(30,14,36,.10)', 'rgba(255,226,190,.04)'][Math.floor(R() * 3)]; g.fillRect(xx + 1.5 * u, yy - 32 * u, 79 * u, 31 * u) }
        g.restore(); g.strokeStyle = c.wallLit; g.lineWidth = 24 * u; g.beginPath(); g.moveTo(x - 134 * u, y + 10 * u); g.lineTo(x - 134 * u, y - 190 * u); g.arc(x, y - 190 * u, 134 * u, Math.PI, 0); g.lineTo(x + 134 * u, y + 10 * u); g.stroke()
        for (const d of [-1, 1]) { const P = olive(), bx = x + d * 236 * u; poly(g, [[bx - 40 * u, y - 330 * u], [bx + 40 * u, y - 330 * u], [bx + 40 * u, y - 110 * u], [bx, y - 76 * u], [bx - 40 * u, y - 110 * u]], P.col); poly(g, [[bx - 40 * u, y - 330 * u], [bx - 18 * u, y - 330 * u], [bx - 18 * u, y - 92 * u], [bx - 40 * u, y - 110 * u]], P.deep); chevrons(g)(bx, y - 220 * u, 22 * u) }
      } },
    { depth: 'front', top: c => c.hz + 80 * c.u, bottom: c => c.H,
      paint: ({ g, C, Lw, H, u, hz }) => { const c = C.colours; dune(g, Lw, hz + 156 * u, H, c.near, c.nearShade, 4, u, 5) } },
    { depth: 'front', top: c => c.hz - 120 * c.u, bottom: c => c.H,
      paint: ({ g, Lw, H, u, portrait }) => { const y = H * 0.9, k = 5 * u; for (const f of portrait ? [0.16] : [0.13, 0.8]) banner(g, Lw * f, y, 200 * u, khaki(), sunMark(g)); ranks(g, Lw, y, k, u, portrait ? [[0.08, 'pike'], [0.3, 'sword'], [0.72, 'sword', true], [0.93, 'bow', true]] : [[0.05, 'bow'], [0.18, 'pike'], [0.28, 'sword'], [0.37, 'sword'], [0.64, 'sword', true], [0.73, 'pike', true], [0.9, 'lance', true]]) } },
    dust(9, true, { at: 3.5, secs: 1.6, from: c => c.H * 1.02 }), dust(3, false, { at: 2.95, secs: 1.5, from: c => c.H * 1.02 }),
  ],
  // Two: the dust goes down again. Violet men are laying down their shields, the king's great trebuchet has sprung for the last time, and a crown rolls up to us.
  yield: [
    { depth: 'sky', top: () => 0, bottom: c => c.hz + 60 * c.u, paint: ({ g, C, Lw, u, hz }) => { const c = C.colours; skyOver(g, Lw, c.skyTop, c.skyMid, c.horizon, hz + 60 * u); glow(g, Lw, hz + 60 * u, Lw * 0.7, hz - 70 * u, 460 * u, '255,236,170', 0.9); clouds(g, Lw, hz, u, 'rgba(255,240,216,.6)', 7) } },
    { depth: 'keep', top: () => 0, bottom: c => c.hz + 70 * c.u, paint: ({ g, C, Lw, u, hz, portrait }) => { const p = stoneOf(C.colours); keep(g, Lw * (portrait ? 0.3 : 0.24), hz + 40 * u, 1.6 * u, p); houseRow(g, Lw * 0.4, Lw, hz + 20 * u, 1.3 * u, p, 5); townWall(g, -20 * u, Lw + 20 * u, hz + 56 * u, 62 * u, 1.6 * u, p, 5, false) } },
    { depth: 'yard', top: c => c.hz - 180 * c.u, bottom: c => c.H,
      paint: ({ g, C, Lw, H, u, hz, portrait }) => {
        const c = C.colours, P = olive(); dune(g, Lw, hz + 50 * u, H, c.near, c.nearShade, 3, u, 4)
        g.save(); g.translate(Lw * (portrait ? 0.62 : 0.68), hz + 74 * u); g.scale((portrait ? 0.95 : 1.2) * u, (portrait ? 0.95 : 1.2) * u); greatEngine(g, { arm: 1, loaded: false, hue: 1 }, P.col, '#f2ecff'); g.restore()
        const men: [number, F.FigKind][] = portrait ? [[0.62, 'pike'], [0.78, 'bow'], [0.93, 'pike']] : [[0.6, 'bow'], [0.69, 'pike'], [0.78, 'bow'], [0.86, 'pike'], [0.95, 'bow']]
        men.forEach(([f, kind], i) => { const y = hz + (178 + (i % 2) * 14) * u; underfoot(g, Lw * f, y, u, kind); put(g, Lw * f, y, 3.7 * u, true, () => F.figure(kind, 'side', false, P)) })
      } },
    falls(2.6, [[0.565, 200, 0.3]]), falls(3.3, [[0.655, 212, -0.4], [0.905, 210, 0.2]]), falls(3.9, [[0.61, 222, -0.1], [0.745, 208, 0.5]]), falls(4.4, [[0.825, 218, -0.3], [0.7, 226, 0.15]]),
    // a crown, off somebody's head and on its way to somebody else's feet
    { depth: 'yard', top: c => c.hz + 40 * c.u, bottom: c => c.hz + 300 * c.u, rise: { at: 5.1, secs: 2.2, from: c => c.W * 0.62 + 40 * c.u, across: true, turn: crownAt },
      paint: c => { const { g } = c, b = crownAt(c); g.save(); g.translate(b.x, b.y); g.scale(b.r / 10, b.r / 10); g.lineJoin = 'round'
        const rim = [[-10, 8], [-12, -7], [-6, -1], [0, -11], [6, -1], [12, -7], [10, 8]]; poly(g, rim, '#f4c542'); poly(g, [[0, 8], [0, -11], [6, -1], [12, -7], [10, 8]], '#ffe08a'); g.strokeStyle = '#5a3810'; g.lineWidth = 1.6; g.beginPath(); rim.forEach(([a, d], i) => (i ? g.lineTo(a, d) : g.moveTo(a, d))); g.closePath(); g.stroke()
        g.fillStyle = '#b07c1e'; g.fillRect(-9.4, 4, 18.8, 3.4); for (const [a, d, col] of [[-12, -8, '#c8342c'], [0, -12, '#7a4fae'], [12, -8, '#c8342c'], [-5, 5.7, '#fff2c0'], [0, 5.7, '#c8342c'], [5, 5.7, '#fff2c0']] as const) { g.fillStyle = col; g.beginPath(); g.arc(a, d, 1.7, 0, TAU); g.fill() }
        g.restore() } },
    { depth: 'front', top: c => c.hz - 40 * c.u, bottom: c => c.H,
      paint: ({ g, Lw, H, u, portrait }) => { const y = H * 0.93, k = 5 * u; banner(g, Lw * (portrait ? 0.2 : 0.17), y, 205 * u, khaki(), sunMark(g)); ranks(g, Lw, y, k, u, portrait ? [[0.1, 'sword'], [0.34, 'lance']] : [[0.05, 'pike'], [0.13, 'bow'], [0.25, 'lance'], [0.36, 'sword']]) } },
    dust(9, true, { at: 0.1, secs: 1.5, from: () => 0, to: c => c.H * 1.02 }), dust(3, false, { at: 0.3, secs: 2.6, from: () => 0, to: c => c.H * 1.02 }),
  ],
  // Three: the top of the keep. The violet banner comes down, and ours goes up in one long pull.
  raising: [
    { depth: 'sky', top: () => 0, bottom: c => c.H, paint: ({ g, C, Lw, H, u, hz }) => { const c = C.colours; skyOver(g, Lw, c.skyTop, c.skyMid, c.horizon, hz + 160 * u); g.fillStyle = c.horizon; g.fillRect(0, hz + 159 * u, Lw, H); glow(g, Lw, H, Lw * 0.76, hz + 40 * u, 560 * u, '255,232,160', 1); g.fillStyle = '#fff8e0'; g.beginPath(); g.arc(Lw * 0.76, hz + 40 * u, 38 * u, 0, TAU); g.fill(); clouds(g, Lw, hz * 1.2, u, 'rgba(255,236,214,.66)', 21); ridge(g, Lw, hz + 250 * u, hz + 118 * u, 50 * u, '#a99aa8', 6, false, u); ridge(g, Lw, H, hz + 160 * u, 30 * u, '#94985e', 9, false, u) } },
    { depth: 'roofs', top: c => c.hz + 60 * c.u, bottom: c => c.H, paint: ({ g, C, Lw, H, u, hz }) => { const p = stoneOf(C.colours); houseRow(g, -30 * u, Lw + 30 * u, hz + 260 * u, 1.5 * u, p, 41); houseRow(g, -10 * u, Lw + 30 * u, hz + 320 * u, 2.1 * u, p, 52); g.fillStyle = p.roof; g.fillRect(0, hz + 318 * u, Lw, H) } },
    { depth: 'pole', top: () => 0, bottom: c => c.H, paint: ({ g, Lw, H, u, hz }) => { const x = Lw * 0.5; g.fillStyle = '#3a2418'; g.fillRect(x - 6 * u, hz - 236 * u, 12 * u, H); g.fillStyle = '#b98a54'; g.fillRect(x - 4 * u, hz - 236 * u, 4 * u, H); g.fillStyle = '#3a2418'; g.beginPath(); g.arc(x, hz - 240 * u, 13 * u, 0, TAU); g.fill(); g.fillStyle = '#f4c542'; g.beginPath(); g.arc(x, hz - 240 * u, 10 * u, 0, TAU); g.fill(); g.strokeStyle = '#e8d8b0'; g.lineWidth = 2.6 * u; g.beginPath(); g.moveTo(x - 9 * u, hz - 228 * u); g.lineTo(x - 62 * u, hz + 210 * u); g.stroke() } },
    { depth: 'pole', top: c => c.hz - 240 * c.u, bottom: c => c.H, rise: { at: 0.9, secs: 2.1, from: () => 0, to: c => 470 * c.u }, paint: ({ g, Lw, u, hz }) => flag(g, Lw * 0.5 + 6 * u, hz - 226 * u, 210 * u, 124 * u, olive(), chevrons(g)) },
    { depth: 'pole', top: c => c.hz - 250 * c.u, bottom: c => c.H, rise: { at: 3.1, secs: 4.6, from: c => 520 * c.u }, paint: ({ g, Lw, u, hz }) => flag(g, Lw * 0.5 + 6 * u, hz - 228 * u, 300 * u, 178 * u, khaki(), sunMark(g)) },
    { depth: 'pole', top: c => c.hz + 40 * c.u, bottom: c => c.H,
      paint: ({ g, C, Lw, H, u, hz, portrait }) => {
        const p = stoneOf(C.colours), w = (portrait ? 230 : 330) * u, x = Lw * 0.5, y = hz + 236 * u
        ranks(g, Lw, y - 4 * u, 4.6 * u, u, portrait ? [[0.27, 'sword'], [0.4, 'sword'], [0.72, 'pike', true]] : [[0.36, 'sword'], [0.43, 'sword'], [0.63, 'pike', true], [0.69, 'bow', true]])
        g.fillStyle = p.wall; g.fillRect(x - w, y - 14 * u, w * 2, H); for (let i = 0; i < 9; i++) { g.fillStyle = p.wall; g.fillRect(x - w + ((i * w * 2) / 9 + 5 * u), y - 52 * u, (w * 2) / 9 - 26 * u, 42 * u); g.fillStyle = p.lit; g.fillRect(x - w + ((i * w * 2) / 9 + 5 * u), y - 52 * u, (w * 2) / 9 - 26 * u, 8 * u) }
        g.fillStyle = p.lit; g.fillRect(x - w, y - 14 * u, w * 2, 7 * u); g.fillRect(x + w - 40 * u, y - 14 * u, 40 * u, H); const R = rng(4); for (let i = 0; i < 40; i++) { g.fillStyle = i % 2 ? 'rgba(255,236,206,.12)' : 'rgba(40,20,40,.12)'; g.fillRect(x - w + R() * (w * 2 - 60 * u), y + (10 + Math.floor(R() * 7) * 26) * u, 50 * u, 23 * u) }
      } },
  ],
  // Four: the bell over the town, and every steeple that hears it: the mountains, the forest, the farms. Rooks go up, one steeple after the other.
  bells: [
    { depth: 'sky', top: () => 0, bottom: c => c.hz + 80 * c.u, paint: ({ g, C, Lw, u, hz }) => { const c = C.colours; skyOver(g, Lw, c.skyTop, c.skyMid, c.horizon, hz + 80 * u); glow(g, Lw, hz + 80 * u, Lw * 0.8, hz - 40 * u, 520 * u, '255,236,170', 0.95); clouds(g, Lw, hz, u, 'rgba(255,242,220,.7)', 12) } },
    ...([[1.4, 0.1, 150, 1], [2.9, 0.38, 200, 5], [4.4, 0.64, 130, 8], [5.9, 0.88, 150, 14]] as const).map(([at, f, h, seed]): FilmLayer => ({ depth: 'land', top: () => 0, bottom: c => c.hz + 60 * c.u, rise: { at, secs: 1.9, from: c => (h + 60) * c.u }, paint: ({ g, Lw, u, hz }) => rooks(g, Lw * f, hz - h * u, u, 13, seed) })),
    { depth: 'land', top: c => c.hz - 300 * c.u, bottom: c => c.H, paint: ({ g, C, Lw, H, u, hz }) => { country(g, Lw, u, hz, stoneOf(C.colours), [0.1, 0.36, 0.63, 0.88], 0.92); landOf(g, Lw, u, hz, H) } },
    // the belfry we are looking out of, and its bell, swung over
    { depth: 'front', top: () => 0, bottom: c => c.H, rise: { at: 0.7, secs: 1.3, from: c => 5 * c.u, across: true, turn: c => ({ x: c.Lw * BELL.x, y: c.H * BELL.y, r: 6.2 * c.u }) },
      paint: ({ g, Lw, H, u }) => { g.save(); g.translate(Lw * BELL.x, H * BELL.y); g.rotate(-0.34); g.scale(1.35 * u, 1.35 * u); g.fillStyle = '#3a2418'; g.fillRect(-64, -8, 128, 20); poly(g, [[-9, 168], [9, 168], [13, 196], [0, 204], [-13, 196]], '#4a3010'); poly(g, [[-26, 12], [26, 12], [46, 44], [54, 116], [80, 160], [80, 174], [-80, 174], [-80, 160], [-54, 116], [-46, 44]], '#6b4310'); poly(g, [[-22, 16], [22, 16], [41, 46], [49, 118], [74, 160], [74, 168], [-74, 168], [-74, 160], [-49, 118], [-41, 46]], '#d8a03a'); poly(g, [[2, 16], [22, 16], [41, 46], [49, 118], [74, 160], [74, 168], [36, 168], [22, 116], [16, 46]], '#ffdc82'); g.fillStyle = '#9a6a1e'; g.fillRect(-52, 116, 104, 6); g.fillRect(-43, 50, 86, 5); g.restore() } },
    { depth: 'front', top: () => 0, bottom: c => c.H,
      paint: ({ g, Lw, H, u, portrait }) => { const w = (portrait ? 40 : 66) * u; for (const [x, k] of [[0, 1], [Lw * (portrait ? 0.46 : 0.4), 0.7]] as const) { g.fillStyle = '#4a3a44'; g.fillRect(x - w * 0.2, 0, w * k, H); g.fillStyle = '#a9826e'; g.fillRect(x - w * 0.2 + w * k * 0.7, 0, w * k * 0.3, H); g.fillStyle = 'rgba(20,10,20,.25)'; for (let y = 0; y < H; y += 44 * u) g.fillRect(x - w * 0.2, y, w * k, 3 * u) } g.fillStyle = '#4a3a44'; g.fillRect(0, H - 54 * u, Lw * (portrait ? 0.5 : 0.436), 60 * u); g.fillStyle = '#c49a80'; g.fillRect(0, H - 54 * u, Lw * (portrait ? 0.5 : 0.436), 9 * u) } },
  ],
  // Five: the way home. The army walks, and the whole campaign goes by behind it the other way round: the town, the mountains, the forest, the farms.
  homeward: [
    { depth: 'sky', top: () => 0, bottom: c => c.hz + 80 * c.u, paint: ({ g, C, Lw, u, hz }) => { const c = C.colours; skyOver(g, Lw, c.skyTop, c.skyMid, c.horizon, hz + 80 * u); glow(g, Lw, hz + 80 * u, Lw * 0.3, hz - 60 * u, 520 * u, '255,226,160', 0.8); clouds(g, Lw, hz, u, 'rgba(255,240,220,.66)', 3) } },
    { depth: 'land', top: c => c.hz - 330 * c.u, bottom: c => c.H,
      paint: ({ g, C, Lw, H, u, hz }) => {
        country(g, Lw, u, hz, stoneOf(C.colours), [0.13, 0.36, 0.63, 0.9], 1.25)
        const s = g.createLinearGradient(0, 0, Lw, 0); for (const [f, c] of [[0, '#b9a27c'], [0.2, '#c0ab90'], [0.3, '#ebe6ee'], [0.44, '#e2dfe6'], [0.54, '#8a9a56'], [0.72, '#7d8f48'], [0.82, '#e2bb5a'], [1, '#ecc866']] as const) s.addColorStop(f, c); g.fillStyle = s; g.fillRect(0, hz + 48 * u, Lw, H)
        const R = rng(33); for (let i = 0; i < 12; i++) stook(g, Lw * (0.8 + R() * 0.2), hz + (76 + R() * 30) * u, (13 + R() * 4) * u)
      } },
    { depth: 'road', top: c => c.H * 0.6, bottom: c => c.H,
      paint: ({ g, Lw, H, u, portrait }) => {
        const y = H * (portrait ? 0.84 : 0.86), s = g.createLinearGradient(0, 0, Lw, 0); for (const [f, c] of [[0, '#a78f6a'], [0.24, '#b09a80'], [0.33, '#d8d2e0'], [0.46, '#cfcad6'], [0.56, '#66783c'], [0.72, '#5f7236'], [0.82, '#c99a3e'], [1, '#d8a848']] as const) s.addColorStop(f, c); g.fillStyle = s; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= Lw + 60 * u; x += 60 * u) g.lineTo(x, y - 40 * u - Math.sin(x / (170 * u)) * 5 * u); g.lineTo(Lw, H); g.fill()
        g.fillStyle = 'rgba(120,86,52,.5)'; g.fillRect(0, y - 14 * u, Lw, 40 * u); const R = rng(20); for (let i = 0; i < Lw / (26 * u); i++) { const x = R() * Lw, f = x / Lw; g.fillStyle = f < 0.24 ? '#7a6448' : f < 0.5 ? '#f6f3fa' : f < 0.78 ? '#46582a' : '#f0cc6a'; g.beginPath(); g.ellipse(x, y + (R() < 0.5 ? -26 - R() * 12 : 34 + R() * 26) * u, (7 + R() * 12) * u, (2.4 + R() * 3) * u, 0, 0, TAU); g.fill() }
      } },
    // somebody at the back is bringing a souvenir
    { depth: 'men', top: c => c.H * 0.5, bottom: c => c.H, rise: { at: 5.2, secs: 6.4, from: c => -190 * c.u, to: c => c.W * 0.22, across: true, turn: c => ({ x: 46 * c.u, y: souvenir(c).y, r: 40 * c.u }) }, paint: c => { const { g, u } = c, y = souvenir(c).y; g.save(); g.translate(46 * u, y); glassBall(g, 40 * u, 0, 1); g.restore() } },
    { depth: 'men', top: c => c.H * 0.34, bottom: c => c.H, rise: { at: 0, secs: 11.5, from: c => -70 * c.u, to: c => 40 * c.u, across: true },
      paint: ({ g, C, Lw, H, u, portrait }) => {
        const y = H * (portrait ? 0.84 : 0.86) + 4 * u, k = 4.5 * u * C.look.midSize; for (const f of portrait ? [0.42] : [0.3, 0.66]) banner(g, Lw * f, y, 172 * u, khaki(), sunMark(g))
        ranks(g, Lw, y, k, u, portrait ? [[0.08, 'pick'], [0.27, 'pike'], [0.54, 'lance'], [0.76, 'sword'], [0.92, 'bow']] : [[0.05, 'firepot'], [0.13, 'pick'], [0.22, 'pike'], [0.4, 'lance'], [0.52, 'sword'], [0.6, 'sword'], [0.75, 'bow'], [0.83, 'pike'], [0.92, 'sword']])
      } },
  ],
  // Six: Millbrook, at harvest. The mill goes round, the clerk closes his book, and something very large goes by overhead.
  harvest: [
    { depth: 'sky', top: () => 0, bottom: c => c.hz + 40 * c.u, paint: ({ g, C, Lw, u, hz }) => { const c = C.colours; skyOver(g, Lw, c.skyTop, c.skyMid, c.horizon, hz + 40 * u); glow(g, Lw, hz + 40 * u, Lw * 0.74, hz - 30 * u, 480 * u, '255,240,180', 0.95); g.fillStyle = '#fff8de'; g.beginPath(); g.arc(Lw * 0.74 + 150 * u, hz - 34 * u, 36 * u, 0, TAU); g.fill(); clouds(g, Lw, hz, u, 'rgba(255,240,214,.62)', 5); rooks(g, Lw * 0.3, hz - 90 * u, u, 7, 6) } },
    { depth: 'land', top: c => c.hz - 170 * c.u, bottom: c => c.H, paint: ({ g, C, Lw, H, u, hz, portrait }) => { ridge(g, Lw, hz + 60 * u, hz - 8 * u, 50 * u, '#b79a78', 6, false, u); dune(g, Lw, hz + 10 * u, H, C.colours.hill, C.colours.near, 2, u, 14); const x = Lw * (portrait ? 0.26 : 0.36), y = hz + 40 * u; cottage(g, x - 110 * u, y, 11 * u, false); church(g, x, y, 12 * u); cottage(g, x + 36 * u, y + 3 * u, 12 * u, false) } },
    { depth: 'mill', top: c => c.hz - 210 * c.u, bottom: c => c.H,
      paint: c => {
        const { g, C, Lw, H, u, hz } = c, m = capAt(c), y = hz + 74 * u, R = rng(33)
        poly(g, [[m.x - 60 * u, y], [m.x - 36 * u, m.y], [m.x + 36 * u, m.y], [m.x + 60 * u, y]], '#b99a78'); poly(g, [[m.x + 14 * u, y], [m.x + 8 * u, m.y], [m.x + 36 * u, m.y], [m.x + 60 * u, y]], '#f2d6a4'); poly(g, [[m.x - 46 * u, m.y + 4 * u], [m.x - 20 * u, m.y - 40 * u], [m.x + 20 * u, m.y - 40 * u], [m.x + 46 * u, m.y + 4 * u]], '#7a4030'); poly(g, [[m.x + 6 * u, m.y + 4 * u], [m.x + 4 * u, m.y - 40 * u], [m.x + 20 * u, m.y - 40 * u], [m.x + 46 * u, m.y + 4 * u]], '#c06a48')
        g.fillStyle = '#4a2c22'; g.beginPath(); g.roundRect(m.x - 14 * u, y - 44 * u, 28 * u, 46 * u, [14 * u, 14 * u, 0, 0]); g.fill(); g.fillStyle = '#ffd98a'; g.fillRect(m.x - 7 * u, y - 96 * u, 14 * u, 18 * u)
        const s = g.createLinearGradient(0, y - 6 * u, 0, H); s.addColorStop(0, C.colours.stubble); s.addColorStop(1, C.colours.stubbleShade); g.fillStyle = s; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= Lw + 50 * u; x += 50 * u) g.lineTo(x, y - 6 * u - Math.sin(x / (Lw * 0.2)) * 7 * u); g.lineTo(Lw, H); g.fill()
        for (let i = 0; i < 13; i++) stook(g, Lw * ((i + 0.2 + R() * 0.6) / 13), y + (34 + R() * 40) * u, (14 + R() * 4) * u)
      } },
    { depth: 'mill', top: () => 0, bottom: c => c.H, rise: { at: 0, secs: 15, from: c => 9 * c.u, across: true, turn: c => ({ ...capAt(c), r: 0.9 * c.u }) },
      paint: c => { const { g, u } = c, m = capAt(c); g.save(); g.translate(m.x, m.y - 14 * u); g.translate(0, 14 * u); for (let i = 0; i < 4; i++) { g.save(); g.rotate((i / 4) * TAU + 0.3); g.fillStyle = '#4a2c1c'; g.fillRect(-3 * u, 0, 6 * u, 138 * u); g.fillStyle = '#f6e6c2'; g.fillRect(3 * u, 28 * u, 27 * u, 106 * u); g.strokeStyle = '#8a5c36'; g.lineWidth = 2 * u; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(0, (28 + k * 21) * u); g.lineTo(30 * u, (28 + k * 21) * u); g.stroke() } g.strokeRect(3 * u, 28 * u, 27 * u, 106 * u); g.restore() } g.fillStyle = '#4a2c1c'; g.beginPath(); g.arc(0, 0, 9 * u, 0, TAU); g.fill(); g.restore() } },
    // nobody looks up
    { depth: 'mill', top: () => 0, bottom: c => c.H, rise: { at: 8.8, secs: 6, from: c => c.W * 1.1, to: c => -c.W * 1.2, across: true },
      paint: ({ g, Lw, u, hz, W }) => { const k = Math.max(1, W / (900 * u)) * u, x = 240 * k, end = (Lw - x) / k, s = g.createLinearGradient(end * 0.55, 0, end, 0); s.addColorStop(0, 'rgba(58,34,46,.42)'); s.addColorStop(1, 'rgba(58,34,46,0)'); g.save(); g.translate(x, hz + 118 * u); g.scale(k, k * 0.62); g.fillStyle = s; g.beginPath()
        // an open hand, and the arm it is on
        g.moveTo(end, -50); g.lineTo(120, -60); g.lineTo(60, -92); g.lineTo(-10, -150); g.lineTo(-40, -138); g.lineTo(-16, -86); g.lineTo(-60, -74); g.lineTo(-190, -96); g.lineTo(-198, -70); g.lineTo(-76, -44); g.lineTo(-228, -44); g.lineTo(-230, -16); g.lineTo(-80, -14); g.lineTo(-212, 14); g.lineTo(-206, 40); g.lineTo(-72, 20); g.lineTo(-164, 62); g.lineTo(-152, 84); g.lineTo(-30, 54); g.lineTo(60, 62); g.lineTo(130, 44); g.lineTo(end, 60); g.closePath(); g.fill(); g.restore() } },
    // the clerk at his table in the stubble, with the book open in front of him
    { depth: 'front', top: c => c.H * 0.4, bottom: c => c.H, paint: c => clerk(c.g, c.Lw * (c.portrait ? 0.4 : 0.3), c.H * 0.98, 2.15 * c.u) },
    { depth: 'front', top: c => c.H * 0.4, bottom: c => c.H, rise: { at: 7.5, secs: 0.45, from: c => 260 * c.u }, paint: c => shutBook(c.g, c.Lw * (c.portrait ? 0.4 : 0.3), c.H * 0.98, 2.15 * c.u) },
    { depth: 'front', top: c => c.H * 0.4, bottom: c => c.H, paint: c => table(c.g, c.Lw * (c.portrait ? 0.4 : 0.3), c.H * 0.98, 2.15 * c.u) },
    { depth: 'lens', top: c => c.H * 0.78, bottom: c => c.H, paint: ({ g, C, Lw, H, u }) => { wheat(g, -20 * u, Lw, H + 14 * u, 74 * u, 10 * u, 41, [C.colours.earShade, '#8a5a1c']); wheat(g, -20 * u, Lw, H + 18 * u, 60 * u, 9 * u, 43, [C.colours.ear, '#d99a2c', '#f0c65a']) } },
  ],
}
/** Where the glass ball rolls along behind the army. */
function souvenir(c: { u: number; H: number; portrait: boolean }) { return { y: c.H * (c.portrait ? 0.84 : 0.86) - 30 * c.u } }
/** A great flag flying from its pole at (x, y), w long and h deep, in the wind. */
function flag(g: G, x: number, y: number, w: number, h: number, P: F.Pal, emblem: (x: number, y: number, r: number) => void) {
  const wave = (f: number) => Math.sin(f * 5.2 + 0.4) * h * 0.09 * (0.35 + f), n = 12, edge = (dy: number) => Array.from({ length: n + 1 }, (_, i) => [x + (w * i) / n, y + dy + wave(i / n)])
  poly(g, [...edge(0), ...edge(h).reverse()], P.col); for (let i = 0; i < n; i++) { const d = wave((i + 1) / n) - wave(i / n); g.fillStyle = d > 0 ? 'rgba(255,250,220,.2)' : 'rgba(50,16,40,.16)'; g.beginPath(); g.moveTo(x + (w * i) / n, y + wave(i / n)); g.lineTo(x + (w * (i + 1)) / n, y + wave((i + 1) / n)); g.lineTo(x + (w * (i + 1)) / n, y + h + wave((i + 1) / n)); g.lineTo(x + (w * i) / n, y + h + wave(i / n)); g.fill() }
  poly(g, [...edge(0).slice(0, 2), ...edge(h).slice(0, 2).reverse()], P.deep); emblem(x + w * 0.52, y + h * 0.5 + wave(0.52), h * 0.24)
}
/** The royal clerk, sitting behind his table: a brown gown, a flat cap, a goose feather. His feet would be at (x, y). */
function clerk(g: G, x: number, y: number, k: number) {
  g.save(); g.translate(x, y); g.scale(k, k); g.lineJoin = 'round'; const ink = '#24140f', part = (pts: number[][], c: string) => { poly(g, pts, c); g.strokeStyle = ink; g.lineWidth = 1.5; g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); g.stroke() }
  part([[-26, 0], [-24, -48], [-16, -66], [10, -66], [20, -48], [24, 0]], '#6b4630'); poly(g, [[8, -64], [19, -47], [23, -2], [10, -2]], '#96684a') // the gown
  part([[-10, -66], [-2, -58], [8, -66], [4, -70], [-6, -70]], '#efe2c4') // his collar
  part([[-13, -72], [-12, -90], [-2, -95], [11, -91], [13, -82], [18, -79], [12, -76], [10, -69], [-6, -68]], '#d9a578'); poly(g, [[3, -93], [11, -90], [12, -82], [16, -79], [11, -77], [9, -70], [3, -70]], '#efc59a') // a long nose for other people's business
  part([[-17, -88], [-15, -98], [0, -102], [13, -98], [15, -90], [6, -92], [-6, -91]], '#7d2f28'); part([[13, -97], [22, -104], [20, -92]], '#e8b33c')
  part([[-14, -88], [-18, -72], [-12, -70], [-9, -82]], '#8d8378') // grey hair
  g.restore(); openBook(g, x, y, k)
  g.save(); g.translate(x, y); g.scale(k, k); const arm: number[][] = [[-20, -56], [-10, -36], [16, -34], [20, -40], [2, -44], [-6, -60]]; poly(g, arm, '#7d5238'); g.strokeStyle = ink; g.lineWidth = 1.5; g.beginPath(); arm.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); g.stroke(); g.fillStyle = '#efc59a'; g.beginPath(); g.arc(20, -37, 4.4, 0, TAU); g.fill(); g.stroke()
  poly(g, [[21, -33], [22, -38], [34, -66], [44, -76], [42, -60], [32, -44]], '#fbf6ea'); g.strokeStyle = '#8a7a66'; g.lineWidth = 1; g.beginPath(); g.moveTo(21, -32); g.lineTo(42, -72); g.stroke(); g.restore()
}
/** The open book: two pages of brown ink, with a drawing of something on the left one. */
function openBook(g: G, x: number, y: number, k: number) {
  g.save(); g.translate(x + 14 * k, y); g.scale(k, k); poly(g, [[-34, -22], [-26, -36], [0, -33], [28, -36], [38, -22], [2, -18]], '#5a2f20'); poly(g, [[-31, -24], [-24, -36], [0, -33], [0, -21]], '#f4e6c4'); poly(g, [[0, -21], [0, -33], [26, -36], [35, -24]], '#fdf3d8')
  g.strokeStyle = '#7a4d2a'; g.lineWidth = 0.9; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(5, -31 + i * 2.6); g.lineTo(26 + i * 1.6, -33.4 + i * 2.5); g.stroke() } g.beginPath(); g.ellipse(-14, -29, 7, 3, -0.1, 0, TAU); g.stroke(); g.restore()
}
/** The same book, shut, with a strap round it. */
function shutBook(g: G, x: number, y: number, k: number) {
  g.save(); g.translate(x + 14 * k, y); g.scale(k, k); g.strokeStyle = '#24140f'; g.lineWidth = 1.5; const b = (pts: number[][], c: string) => { poly(g, pts, c); g.beginPath(); pts.forEach(([a, d], i) => (i ? g.lineTo(a, d) : g.moveTo(a, d))); g.closePath(); g.stroke() }
  b([[-36, -20], [-36, -30], [38, -30], [38, -20]], '#e9d9b2'); b([[-38, -30], [-28, -46], [32, -46], [40, -30]], '#8c3a2a'); b([[-38, -30], [40, -30], [40, -25], [-38, -25]], '#6b2a1e'); poly(g, [[-2, -46], [6, -46], [8, -25], [-3, -25]], '#e8b33c'); g.restore()
}
/** His table, in front of him: a board on two trestles, an ink pot, and the last thing he found. */
function table(g: G, x: number, y: number, k: number) {
  g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = '#24140f'; g.fillRect(-58, -23, 130, 11); g.fillStyle = '#a8733e'; g.fillRect(-56.5, -21.6, 127, 8.4); g.fillStyle = '#dba762'; g.fillRect(-56.5, -21.6, 127, 2.6)
  for (const d of [-46, 58]) poly(g, [[d - 3, -13], [d + 3, -13], [d + 9, 14], [d + 3, 14], [d, -4], [d - 4, 14], [d - 10, 14]], '#6b4526'); poly(g, [[-45, -22], [-47, -32], [-43, -35], [-37, -35], [-33, -32], [-35, -22]], '#3a4a6a'); poly(g, [[-39, -22], [-38, -35], [-37, -35], [-33, -32], [-35, -22]], '#6f86b0')
  g.translate(60, -31); glassBall(g, 9, 0.6, 2); g.restore()
}
