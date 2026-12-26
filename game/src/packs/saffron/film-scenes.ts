// SAFFRON & VIOLET's painted film scenes, named by data/cinematics.ts and played by ui/cinematic.ts: far to near.
// One for each chapter as it is built. A scene's first two layers (the sky and the far country) also stand behind the
// film after a lost battle on that ground (loss-acts.ts).
import * as F from '../../render/figures'
import type { FilmLayer } from '../../ui/cinematic'
import { dune, khaki, olive, put, ridge, rng, type G } from '../../ui/scene-paint'
import { banner, chevrons, poly, sunMark } from './title-scene'

const TAU = Math.PI * 2
/** Where each scene's light comes from, across the screen (0 left, 1 right). */
export const FILM_SUN: Record<string, number> = { desert: 0.72 }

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
}
