// SAFFRON & VIOLET's title picture: a castle at sundown, the violet line on the ridge, saffron coming up the hill
// under crossing arrows, and the knights' charge across the front.
import * as F from '../../render/figures'
import type { TitleLayer } from '../../data/title-scene'
import type { TitleSettings } from '../../data/title'
import { blownApart, dune, khaki, olive, put, ridge, rng, smoke, type G } from '../../ui/scene-paint'

const TAU = Math.PI * 2
export const poly = (g: G, pts: number[][], col: string) => { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill() }

/** A castle against the sky, its feet at (x, y); s = a storey. */
export function castle(g: G, x: number, y: number, s: number, col: string, lit: string, flag: string) {
  const tower = (cx: number, w: number, h: number, roof: boolean) => {
    g.fillStyle = col; g.fillRect(x + (cx - w / 2) * s, y - h * s, w * s, h * s + 4 * s)
    g.fillStyle = lit; g.fillRect(x + (cx + w / 2 - w * 0.22) * s, y - h * s, w * 0.22 * s, h * s + 4 * s)
    g.fillStyle = col
    if (roof) poly(g, [[x + (cx - w * 0.68) * s, y - h * s], [x + cx * s, y - (h + w * 1.3) * s], [x + (cx + w * 0.68) * s, y - h * s]], col)
    else for (let i = 0; i < 4; i++) g.fillRect(x + (cx - w / 2 + (i * w * 1.14) / 4 - w * 0.04) * s, y - (h + 0.5) * s, w * 0.16 * s, 0.6 * s)
    if (roof) { const fy = y - (h + w * 1.3) * s; g.fillRect(x + cx * s - 0.06 * s, fy - 1.2 * s, 0.12 * s, 1.3 * s); poly(g, [[x + cx * s, fy - 1.2 * s], [x + (cx + 1.5) * s, fy - 0.85 * s], [x + cx * s, fy - 0.45 * s]], flag) }
    g.fillStyle = 'rgba(255,214,120,.85)'; g.fillRect(x + (cx - 0.12) * s, y - (h - 1) * s, 0.24 * s, 0.6 * s)
  }
  g.fillStyle = col; g.fillRect(x - 7 * s, y - 2.6 * s, 14 * s, 6.6 * s)
  for (let i = 0; i < 14; i++) g.fillRect(x + (-7 + i * 1.04) * s, y - 3.1 * s, 0.55 * s, 0.7 * s)
  tower(-7, 2.2, 4.6, true); tower(7, 2.2, 4.2, true); tower(-2.6, 1.8, 5.2, false); tower(3, 1.8, 5.8, true); tower(0.2, 3, 7.4, true)
}
/** A tall banner planted at (x, y). */
export function banner(g: G, x: number, y: number, h: number, P: F.Pal, emblem: (x: number, y: number, r: number) => void) {
  g.strokeStyle = '#2a1a10'; g.lineWidth = h * 0.035; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h); g.stroke()
  const w = h * 0.36, t = y - h * 0.97, b = y - h * 0.42
  poly(g, [[x, t], [x + w, t + h * 0.03], [x + w * 0.86, (t + b) / 2], [x + w, b], [x, b - h * 0.03]], P.col)
  poly(g, [[x, t], [x + w * 0.22, t + h * 0.006], [x + w * 0.22, b - h * 0.02], [x, b - h * 0.03]], P.deep)
  emblem(x + w * 0.56, (t + b) / 2, w * 0.24)
}
/** An arrow in flight, its point at (x, y), flying along a. */
export function arrow(g: G, x: number, y: number, a: number, l: number, side: 'khaki' | 'olive') {
  g.save(); g.translate(x, y); g.rotate(a)
  g.strokeStyle = '#3a2616'; g.lineWidth = Math.max(1, l * 0.055); g.beginPath(); g.moveTo(-l, 0); g.lineTo(0, 0); g.stroke()
  poly(g, [[-l, 0], [-l * 1.12, -l * 0.1], [-l * 0.86, -l * 0.1], [-l * 0.74, 0], [-l * 0.86, l * 0.1], [-l * 1.12, l * 0.1]], side === 'khaki' ? '#ffd264' : '#b98ae6')
  poly(g, [[-l * 0.1, -l * 0.07], [l * 0.1, 0], [-l * 0.1, l * 0.07]], '#dfe4e8'); g.restore()
}
export const sunMark = (g: G) => (x: number, y: number, r: number) => { g.fillStyle = '#b3261c'; g.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, q = r * (i % 2 ? 0.72 : 1.25); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) } g.closePath(); g.fill() }
export const chevrons = (g: G) => (x: number, y: number, r: number) => { g.strokeStyle = '#f2ecff'; g.lineWidth = r * 0.5; for (const d of [-0.55, 0.45]) { g.beginPath(); g.moveTo(x - r, y + (d + 0.5) * r); g.lineTo(x, y + (d - 0.4) * r); g.lineTo(x + r, y + (d + 0.5) * r); g.stroke() } }

export const TITLE_LAYERS = (T: TitleSettings): TitleLayer[] => [
  // ---- sky: gold low down, long flat clouds lit from beneath ----
  {
    depth: 'sky', top: () => 0, bottom: c => c.hz + 2,
    paint: ({ g, Lw, u, hz, portrait }) => {
      const sky = g.createLinearGradient(0, 0, 0, hz)
      sky.addColorStop(0, T.sky.top); sky.addColorStop(0.45, T.sky.mid); sky.addColorStop(0.82, T.sky.low); sky.addColorStop(1, T.sky.horizon)
      g.fillStyle = sky; g.fillRect(0, 0, Lw, hz + 2)
      const x = Lw * Math.min(0.97, T.sky.sunAcross + (portrait ? 0.04 : 0)), y = hz - T.sky.sunHeight * u
      const glow = g.createRadialGradient(x, y, 0, x, y, 380 * u)
      glow.addColorStop(0, `rgba(255,226,150,${T.sky.sunGlow})`); glow.addColorStop(1, 'rgba(255,190,90,0)')
      g.fillStyle = glow; g.fillRect(0, 0, Lw, hz + 2)
      g.fillStyle = T.sky.sun; g.beginPath(); g.arc(x, y, T.sky.sunSize * u, 0, TAU); g.fill()
      const R = rng(17)
      for (let i = 0; i < 11; i++) {
        const cx = R() * Lw, cy = hz * (0.3 + R() * 0.55), w = (90 + R() * 190) * u, h = (5 + R() * 8) * u
        poly(g, [[cx - w, cy], [cx - w * 0.5, cy - h], [cx + w * 0.3, cy - h * 0.8], [cx + w, cy], [cx + w * 0.2, cy + h * 0.4]], 'rgba(70,30,70,.35)')
        poly(g, [[cx - w, cy], [cx + w * 0.2, cy + h * 0.4], [cx + w, cy], [cx + w * 0.2, cy + h * 0.75]], 'rgba(255,200,120,.4)')
      }
    },
  },
  // ---- far hills with the castle, smoke from a burning village ----
  {
    depth: 'mesas', top: c => c.hz - 440 * c.u, bottom: c => c.hz + 44 * c.u,
    paint: ({ g, Lw, u, hz, portrait }) => {
      ridge(g, Lw, hz + 44 * u, hz - 6 * u, 150 * u, T.ground.mesaFar, 3, false, u)
      if (T.scene.bombers) {
        const x = Lw * (portrait ? 0.36 : 0.29)
        poly(g, [[x - 230 * u, hz + 40 * u], [x - 110 * u, hz - 34 * u], [x + 100 * u, hz - 38 * u], [x + 260 * u, hz + 40 * u]], '#4a3350')
        castle(g, x, hz - 34 * u, 13 * u, '#3a2746', '#8a5464', '#a867e6')
      }
      ridge(g, Lw, hz + 44 * u, hz + 16 * u, 40 * u, T.ground.mesaNear, 11, false, u)
      if (T.scene.smoke) for (const [fx, h, w] of [[0.06, 240, 22], [0.52, 200, 18], [0.86, 300, 28]] as const) smoke(g, Lw * fx, hz + 6 * u, h * u, w * u, 1, true)
    },
  },
  // ---- the ridge: the violet line, shoulder to shoulder ----
  {
    depth: 'ridge', top: c => c.hz - 150 * c.u, bottom: c => c.hz + 150 * c.u,
    paint: ({ g, Lw, u, hz }) => {
      dune(g, Lw, hz + 30 * u, hz + 150 * u, T.ground.ridgeSand, T.ground.ridgeShade, 2, u)
      const P = olive(), R = rng(23), k = 2.3 * u, men: [number, number, F.FigKind, boolean][] = []
      for (let i = 0; i < 26; i++) men.push([(i + 0.3 + R() * 0.4) / 26, 44 + R() * 16, (['pike', 'sword', 'pike', 'bow', 'sword'] as const)[i % 5], i % 5 === 3])
      for (const f of [0.12, 0.45, 0.78]) banner(g, Lw * f, hz + 42 * u, 92 * u, P, chevrons(g))
      for (const [fx, dy, kind, ready] of men.sort((a, b) => a[1] - b[1])) put(g, Lw * fx, hz + dy * u, k, true, () => F.figure(kind, 'side', ready, P))
      for (const f of [0.3, 0.64, 0.93]) put(g, Lw * f, hz + 66 * u, k * 1.08, true, () => F.figure('lance', 'side', false, P))
    },
  },
  // ---- the slope: saffron going up under crossing arrows ----
  {
    depth: 'dune', top: c => c.hz - 230 * c.u, bottom: c => c.H,
    paint: ({ g, Lw, H, u, hz, portrait }) => {
      const dy = hz + (portrait ? 120 : 95) * u, R = rng(31), P = khaki()
      dune(g, Lw, dy, H, T.ground.duneSand, T.ground.duneShade, 5, u)
      for (let i = 0; i < 130; i++) { const x = R() * Lw, y = dy + 20 * u + R() * (H - dy), l = (4 + R() * 7) * u; g.strokeStyle = R() < 0.5 ? 'rgba(40,60,24,.5)' : 'rgba(226,214,110,.4)'; g.lineWidth = 1.2 * u; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * 0.3, y - l); g.stroke() }
      for (let i = 0; i < 26; i++) { const t = i / 25, x = Lw * (0.03 + t * 0.95) + R() * 30 * u, y = hz - (40 + R() * 150) * u; arrow(g, x, y, i % 3 ? -0.35 + R() * 0.7 : Math.PI - 0.3 + R() * 0.6, (15 + R() * 6) * u, i % 3 ? 'khaki' : 'olive') }
      const k = (portrait ? 3.6 : 3.2) * u * T.scene.duneSize, gy = portrait ? Math.max(dy + 46 * u, H * 0.72) : dy + 34 * u
      for (const f of [0.17, 0.56, 0.88]) banner(g, Lw * f, gy, 128 * u, P, sunMark(g))
      const men: [number, number, F.FigKind, boolean][] = [[0.04, 4, 'sword', false], [0.11, -4, 'bow', true], [0.2, 2, 'bow', true], [0.29, 5, 'pike', false], [0.37, -4, 'sword', true], [0.47, 3, 'pike', false], [0.62, 4, 'sword', false], [0.7, -3, 'bow', true], [0.79, 5, 'pike', false], [0.94, 0, 'sword', true]]
      for (const [fx, d, kind, ready] of men.sort((a, b) => a[1] - b[1])) put(g, Lw * fx, gy + d * u, k, false, () => F.figure(kind, 'side', ready, P))
      blownApart(g, Lw * 0.54, gy + 2 * u, k * 0.9, P, 'sword', 41)
    },
  },
  // ---- the charge: knights at the gallop across the front, men-at-arms running with them ----
  {
    depth: 'charge', top: c => c.H * (c.portrait ? 0.6 : 0.5), bottom: c => c.H,
    paint: ({ g, Lw, H, u, portrait }) => {
      const gy = H * (portrait ? 0.91 : 0.94), P = khaki(), R = rng(51), k = 5.2 * u * T.scene.chargeSize
      dune(g, Lw, gy - 22 * u, H, T.ground.chargeSand, T.ground.chargeShade, 8, u, 12)
      const men: [number, number, F.FigKind, boolean, number][] = portrait
        ? [[0.16, -6, 'lance', true, 1], [0.44, 4, 'sword', false, 0.9], [0.7, -10, 'lance', true, 0.95], [0.95, 4, 'sword', false, 0.92]]
        : [[0.1, -4, 'lance', true, 1], [0.27, 4, 'sword', false, 0.92], [0.45, -12, 'lance', true, 0.96], [0.64, 6, 'sword', false, 0.9], [0.8, -4, 'lance', true, 1.04], [0.96, 2, 'pike', false, 0.9]]
      for (const [fx, dy, kind, ready, sc] of men.sort((a, b) => a[1] - b[1])) {
        const x = Lw * fx, y = gy + dy * u
        if (kind === 'lance') for (let i = 0; i < 12; i++) { g.fillStyle = `rgba(196,170,104,${0.34 - i * 0.022})`; g.beginPath(); g.arc(x - (14 + i * 7) * u, y - R() * 9 * u, (5 + R() * 8) * u, 0, TAU); g.fill() }
        put(g, x, y, k * sc, false, () => F.figure(kind, 'side', ready, P))
      }
    },
  },
  // ---- close to the lens: long grass, arrows in the ground, a broken fence ----
  {
    depth: 'wire', top: c => c.H * 0.8, bottom: c => c.H,
    paint: ({ g, Lw, H, u }) => {
      const R = rng(61)
      for (let x = 60 * u; x < Lw; x += (260 + R() * 220) * u) {
        g.strokeStyle = '#1d1a10'; g.lineWidth = 8 * u; g.beginPath(); g.moveTo(x, H); g.lineTo(x + 5 * u, H - 62 * u); g.moveTo(x + 96 * u, H); g.lineTo(x + 92 * u, H - 54 * u); g.stroke()
        g.lineWidth = 6 * u; g.beginPath(); g.moveTo(x - 14 * u, H - 46 * u); g.lineTo(x + 112 * u, H - 38 * u); g.moveTo(x, H - 22 * u); g.lineTo(x + 58 * u, H - 8 * u); g.stroke()
        arrow(g, x + 150 * u, H - 4 * u, 1.9, 46 * u, R() < 0.5 ? 'olive' : 'khaki')
      }
      for (let x = 0; x < Lw; x += 3.4 * u) { const l = (12 + R() * 26) * u, b = (R() - 0.5) * 14 * u; g.strokeStyle = R() < 0.7 ? '#172310' : '#26381a'; g.lineWidth = 2.4 * u; g.beginPath(); g.moveTo(x, H + 2); g.quadraticCurveTo(x, H - l * 0.6, x + b, H - l); g.stroke() }
    },
  },
]
