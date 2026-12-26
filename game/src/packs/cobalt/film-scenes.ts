// COBALT & CRIMSON's own film scenes: the four chapter openings (desert, alpine, swamp and urban, the last three in
// place of the army men game's) and the shots of the ending (cinematics.ts says which film uses which, and its words).
// Every scene is a list of layers, far to near, each painted once and slid by the browser (ui/scene-paint.ts).
import * as F from '../../render/figures'
import type { FilmBase, FilmLayer } from '../../ui/cinematic'
import { blownApart, burst, dune, foe, foeTank, khaki, put, rng, sandbags, smoke, tracer, type Flick, type G } from '../../ui/scene-paint'

const TAU = Math.PI * 2
const BLUE = '#8fe6ff', RED = '#ff5a48'

// ---------------------------------------------------------------- light
export function glow(g: G, x: number, y: number, r: number, rgb: string, a = 0.6) {
  const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(0.4, `rgba(${rgb},${a * 0.4})`); q.addColorStop(1, `rgba(${rgb},0)`)
  g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill()
}
function sky(g: G, Lw: number, h: number, stops: string[]) {
  const q = g.createLinearGradient(0, 0, 0, h); stops.forEach((c, i) => q.addColorStop(i / (stops.length - 1), c)); g.fillStyle = q; g.fillRect(0, 0, Lw, h)
}
function stars(g: G, Lw: number, h: number, n: number, u: number, seed: number) {
  const R = rng(seed)
  for (let i = 0; i < n; i++) { const y = R() * R() * h; g.fillStyle = `rgba(235,242,255,${(0.25 + R() * 0.7) * (1 - y / h)})`; g.beginPath(); g.arc(R() * Lw, y, (0.5 + R() * 1.1) * u, 0, TAU); g.fill() }
}
/** A moon or a planet: lit from one side, with bands, and a ring if it has one. */
function moon(g: G, x: number, y: number, r: number, col: string, dark: string, ring?: string) {
  const halfRing = (from: number, to: number) => { if (!ring) return; g.strokeStyle = ring; for (const [k, w] of [[1.55, 0.13], [1.85, 0.07]]) { g.lineWidth = r * w; g.beginPath(); g.ellipse(x, y, r * k, r * k * 0.26, -0.3, from, to); g.stroke() } }
  halfRing(Math.PI, TAU)
  const q = g.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r); q.addColorStop(0, col); q.addColorStop(1, dark); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill()
  g.save(); g.clip(); g.fillStyle = 'rgba(0,0,0,.08)'; for (const [dy, h] of [[-0.5, 0.14], [-0.1, 0.2], [0.42, 0.12]]) g.fillRect(x - r, y + dy * r, r * 2, h * r); g.restore()
  halfRing(0, Math.PI)
}
function haze(g: G, Lw: number, y0: number, y1: number, rgb: string, a: number) {
  const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, `rgba(${rgb},0)`); q.addColorStop(1, `rgba(${rgb},${a})`); g.fillStyle = q; g.fillRect(0, y0, Lw, y1 - y0)
}

// ---------------------------------------------------------------- things
/** A drop ship from the side: hull, cockpit, engines burning blue behind it, under it, or off. */
export function ship(g: G, x: number, y: number, s: number, burn: 'back' | 'down' | 'off' = 'back', tilt = 0) {
  g.save(); g.translate(x, y); g.rotate(tilt); g.scale(s, s)
  if (burn === 'down') for (const dx of [-15, 11]) { const q = g.createLinearGradient(0, 6, 0, 34); q.addColorStop(0, 'rgba(210,245,255,.95)'); q.addColorStop(0.35, 'rgba(90,190,255,.6)'); q.addColorStop(1, 'rgba(60,140,255,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(dx - 4, 6); g.lineTo(dx + 4, 6); g.lineTo(dx, 34); g.closePath(); g.fill() }
  else if (burn === 'back') { const q = g.createLinearGradient(-24, 0, -62, 0); q.addColorStop(0, 'rgba(210,245,255,.95)'); q.addColorStop(0.3, 'rgba(90,190,255,.6)'); q.addColorStop(1, 'rgba(60,140,255,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(-24, -4); g.lineTo(-62, -1); g.lineTo(-24, 3); g.closePath(); g.fill() }
  g.strokeStyle = '#14202c'; g.lineWidth = 1; g.lineJoin = 'round'
  const body = g.createLinearGradient(0, -9, 0, 9); body.addColorStop(0, '#eef4f7'); body.addColorStop(0.5, '#a9b8c4'); body.addColorStop(1, '#566878')
  g.fillStyle = '#5f7486'; g.beginPath(); g.moveTo(-20, -5); g.lineTo(-29, -16); g.lineTo(-21, -16); g.lineTo(-8, -6); g.closePath(); g.fill(); g.stroke()
  g.fillStyle = body; g.beginPath(); g.moveTo(-25, -5); g.lineTo(8, -9); g.lineTo(24, -3); g.lineTo(31, 2); g.lineTo(20, 7); g.lineTo(-22, 7); g.closePath(); g.fill(); g.stroke()
  g.fillStyle = '#2f6fb0'; g.beginPath(); g.moveTo(-18, 0); g.lineTo(10, -1.4); g.lineTo(10, 1); g.lineTo(-18, 2.4); g.closePath(); g.fill()
  g.fillStyle = '#7fe2ff'; g.beginPath(); g.moveTo(12, -6.4); g.lineTo(21, -2.8); g.lineTo(13, -1.4); g.closePath(); g.fill(); g.stroke()
  g.fillStyle = '#3c4c5a'; for (const dx of [-15, 11]) { g.beginPath(); g.roundRect(dx - 6, 4, 12, 5, 1.6); g.fill(); g.stroke() }
  g.restore()
}
/** A ship set down with its ramp out. */
function landed(g: G, x: number, y: number, s: number) {
  g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x, y + 1 * s, 36 * s, 5 * s, 0, 0, TAU); g.fill()
  g.strokeStyle = '#33424f'; g.lineWidth = 2.4 * s; for (const dx of [-17, 13]) { g.beginPath(); g.moveTo(x + dx * s, y - 9 * s); g.lineTo(x + (dx + (dx < 0 ? -4 : 4)) * s, y); g.stroke() }
  ship(g, x, y - 16 * s, s, 'off')
}
/** The ground the machines stand on, and their ranks on it. */
function ranks(g: G, x0: number, x1: number, y: number, k: number, gap: number, kind: F.FigKind = 'rifle', flip = true) {
  for (let x = x0; x < x1; x += gap) put(g, x, y, k, flip, () => foe(kind))
}
/** Machines with the power off: whatever `draw` paints loses its lights, and falls `dim` (0 to 1) into the dark. */
function asleep(g: G, draw: (o: G) => void, dim: number) {
  const cv = g.canvas, sheet = () => { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; return c }
  const a = sheet(), b = sheet(), ga = a.getContext('2d')!, gb = b.getContext('2d')!
  ga.setTransform(g.getTransform()); F.setCtx(ga); draw(ga); F.setCtx(g)
  gb.drawImage(a, 0, 0); gb.globalCompositeOperation = 'saturation'; gb.fillStyle = '#808080'; gb.fillRect(0, 0, b.width, b.height)
  gb.globalCompositeOperation = 'source-over'; gb.fillStyle = `rgba(24,34,72,${dim})`; gb.fillRect(0, 0, b.width, b.height)
  gb.globalCompositeOperation = 'destination-in'; gb.drawImage(a, 0, 0)
  g.save(); g.resetTransform(); g.drawImage(b, 0, 0); g.restore()
}
/** A dome of the colony, lit inside. lit 0 = dark windows. */
export function dome(g: G, x: number, y: number, r: number, lit: number, seed: number) {
  const R = rng(seed), q = g.createLinearGradient(0, y - r, 0, y); q.addColorStop(0, '#5f93c4'); q.addColorStop(1, '#1e3352')
  g.fillStyle = q; g.beginPath(); g.arc(x, y, r, Math.PI, TAU); g.closePath(); g.fill()
  g.strokeStyle = 'rgba(190,220,245,.55)'; g.lineWidth = Math.max(0.7, r * 0.02); for (const k of [0.35, 0.75]) { g.beginPath(); g.ellipse(x, y, r * k, r, 0, Math.PI, TAU); g.stroke() }
  g.beginPath(); g.moveTo(x - r * 0.86, y - r * 0.5); g.lineTo(x + r * 0.86, y - r * 0.5); g.stroke()
  g.fillStyle = 'rgba(240,250,255,.35)'; g.beginPath(); g.ellipse(x - r * 0.4, y - r * 0.68, r * 0.24, r * 0.1, -0.6, 0, TAU); g.fill()
  for (let i = 0; i < 16; i++) { const a = Math.PI * (1.1 + R() * 0.8), d = r * (0.2 + R() * 0.6); if (R() < lit) { g.fillStyle = '#ffd78a'; g.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7 - r * 0.04, r * 0.06, r * 0.05) } }
  g.fillStyle = '#4b5d72'; g.fillRect(x - r * 1.06, y - r * 0.05, r * 2.12, r * 0.12)
}
function towers(g: G, Lw: number, base: number, hMin: number, hMax: number, u: number, col: string, seed: number, lit: number, warm: string) {
  const R = rng(seed)
  for (let x = -20 * u; x < Lw + 20 * u;) {
    const w = (22 + R() * 46) * u, h = (hMin + R() * (hMax - hMin)) * u
    g.fillStyle = col; g.fillRect(x, base - h, w, h); if (R() < 0.5) g.fillRect(x + w * 0.44, base - h - 22 * u, 2 * u, 22 * u); if (R() < 0.4) { g.beginPath(); g.arc(x + w / 2, base - h, w * 0.42, Math.PI, TAU); g.fill() }
    for (let yy = base - h + 8 * u; yy < base - 8 * u; yy += 10 * u) for (let xx = x + 5 * u; xx < x + w - 6 * u; xx += 8 * u) if (R() < lit) { g.fillStyle = R() < 0.75 ? warm : 'rgba(130,220,255,.85)'; g.fillRect(xx, yy, 3.4 * u, 4 * u) }
    x += w + R() * 14 * u
  }
}
/** The Core: a black tower with a burning eye. cracks 0 to 1. */
function core(g: G, x: number, base: number, h: number, cracks: number, dead: boolean, f?: Flick[]) {
  const w = h * 0.2
  if (!dead) glow(g, x, base - h * 0.8, h * 0.9, '255,60,40', 0.55)
  const q = g.createLinearGradient(x - w, 0, x + w, 0); q.addColorStop(0, '#0c0d14'); q.addColorStop(0.45, '#3a3c4c'); q.addColorStop(1, '#0a0a10')
  g.fillStyle = q; g.strokeStyle = '#06060a'; g.lineWidth = h * 0.006
  g.beginPath(); g.moveTo(x - w * 1.5, base); g.lineTo(x - w * 0.62, base - h * 0.62); g.lineTo(x - w * 1.05, base - h * 0.72); g.lineTo(x - w * 0.7, base - h * 0.96); g.lineTo(x, base - h * 1.06); g.lineTo(x + w * 0.7, base - h * 0.96); g.lineTo(x + w * 1.05, base - h * 0.72); g.lineTo(x + w * 0.62, base - h * 0.62); g.lineTo(x + w * 1.5, base); g.closePath(); g.fill(); g.stroke()
  g.strokeStyle = dead ? '#3a1a1c' : '#ff4a38'; g.lineWidth = h * 0.008
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * w * 1.1, base - h * 0.03); g.lineTo(x + s * w * 0.42, base - h * 0.58); g.stroke() }
  const ey = base - h * 0.82
  g.fillStyle = '#08080c'; g.beginPath(); g.arc(x, ey, w * 0.62, 0, TAU); g.fill()
  if (!dead) { glow(g, x, ey, w * 1.5, '255,90,60', 0.95); g.fillStyle = '#ff4a34'; g.beginPath(); g.arc(x, ey, w * 0.4, 0, TAU); g.fill(); g.fillStyle = '#ffe6d0'; g.beginPath(); g.arc(x, ey, w * 0.16, 0, TAU); g.fill(); f?.push({ x, y: ey, r: w * 0.9, hot: true }) }
  const R = rng(5)
  for (let i = 0; i < 9 * cracks; i++) {
    let cx = x + (R() - 0.5) * w, cy = base - h * (0.2 + R() * 0.66)
    g.strokeStyle = '#ffd9a0'; g.lineWidth = h * 0.007; g.shadowColor = '#ff7a30'; g.shadowBlur = h * 0.03; g.beginPath(); g.moveTo(cx, cy)
    for (let j = 0; j < 4; j++) { cx += (R() - 0.5) * w * 0.7; cy -= R() * h * 0.07; g.lineTo(cx, cy) }
    g.stroke(); g.shadowBlur = 0
  }
}
/** A stand of ice crystals. */
export function crystals(g: G, x: number, y: number, s: number, seed: number, far = false) {
  const R = rng(seed)
  for (let i = 0; i < 6; i++) {
    const dx = (i - 2.5) * s * 0.34 + (R() - 0.5) * s * 0.2, h = s * (0.8 + R() * 1.5) * (1 - Math.abs(i - 2.5) * 0.13), w = s * (0.16 + R() * 0.12), lean = (i - 2.5) * s * 0.12
    g.fillStyle = far ? '#5f9dc4' : '#8fe0f4'; g.beginPath(); g.moveTo(x + dx - w, y); g.lineTo(x + dx + lean - w * 0.8, y - h * 0.8); g.lineTo(x + dx + lean, y - h); g.lineTo(x + dx + w * 0.2, y); g.closePath(); g.fill()
    g.fillStyle = far ? '#467fae' : '#4aa0cf'; g.beginPath(); g.moveTo(x + dx + w * 0.2, y); g.lineTo(x + dx + lean, y - h); g.lineTo(x + dx + lean + w * 0.8, y - h * 0.76); g.lineTo(x + dx + w, y); g.closePath(); g.fill()
  }
}
function icePeaks(g: G, Lw: number, base: number, top: number, lit: string, shade: string, seed: number, u: number) {
  const R = rng(seed)
  for (let x = -80 * u; x < Lw + 80 * u; x += (60 + R() * 90) * u) {
    const h = (base - top) * (0.45 + R() * 0.55), w = h * (0.34 + R() * 0.2), px = x + (R() - 0.5) * w * 0.5
    g.fillStyle = lit; g.beginPath(); g.moveTo(x - w, base); g.lineTo(px, base - h); g.lineTo(x + w * 0.1, base); g.closePath(); g.fill()
    g.fillStyle = shade; g.beginPath(); g.moveTo(x + w * 0.1, base); g.lineTo(px, base - h); g.lineTo(x + w, base); g.closePath(); g.fill()
  }
}
/** A giant fungus from the side, glowing under its cap. */
export function fungus(g: G, x: number, y: number, h: number, cap: string, stem: string, light: string, lean: number, dots: boolean, seed: number) {
  const R = rng(seed), w = h * 0.42, tx = x + lean * h, ty = y - h * 0.78
  if (dots) glow(g, tx, ty + h * 0.06, w * 1.5, light, 0.4)
  g.fillStyle = stem; g.beginPath(); g.moveTo(x - h * 0.07, y); g.quadraticCurveTo(x - h * 0.02, y - h * 0.4, tx - h * 0.04, ty); g.lineTo(tx + h * 0.04, ty); g.quadraticCurveTo(x + h * 0.05, y - h * 0.4, x + h * 0.08, y); g.closePath(); g.fill()
  if (dots) { g.fillStyle = `rgba(${light},.75)`; g.beginPath(); g.ellipse(tx, ty, w * 0.9, h * 0.055, 0, 0, TAU); g.fill() }
  g.fillStyle = cap; g.beginPath(); g.moveTo(tx - w, ty); g.bezierCurveTo(tx - w * 0.95, ty - h * 0.3, tx + w * 0.95, ty - h * 0.3, tx + w, ty); g.quadraticCurveTo(tx, ty - h * 0.07, tx - w, ty); g.closePath(); g.fill()
  if (dots) for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(${light},.95)`; g.beginPath(); g.arc(tx + (R() - 0.5) * w * 1.3, ty - h * (0.05 + R() * 0.12), h * (0.008 + R() * 0.012), 0, TAU); g.fill() }
}
function spores(g: G, Lw: number, y0: number, y1: number, n: number, u: number, seed: number, rgb: string) {
  const R = rng(seed); for (let i = 0; i < n; i++) { const x = R() * Lw, y = y0 + R() * (y1 - y0), r = (0.8 + R() * 2) * u; glow(g, x, y, r * 4, rgb, 0.35); g.fillStyle = `rgba(${rgb},.95)`; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill() }
}
function spire(g: G, x: number, y: number, h: number, col: string, dark: string, seed: number) {
  const R = rng(seed), w = h * 0.2
  g.fillStyle = col; g.beginPath(); g.moveTo(x - w, y); g.lineTo(x - w * 0.5, y - h * 0.6); g.lineTo(x - w * 0.6 + R() * w * 0.3, y - h * 0.7); g.lineTo(x + w * 0.1, y - h); g.lineTo(x + w * 0.5, y - h * 0.5); g.lineTo(x + w, y); g.closePath(); g.fill()
  g.fillStyle = dark; g.beginPath(); g.moveTo(x + w * 0.1, y - h); g.lineTo(x + w * 0.5, y - h * 0.5); g.lineTo(x + w, y); g.lineTo(x + w * 0.2, y); g.closePath(); g.fill()
}

// ---------------------------------------------------------------- men
const hover = (hull: number, turret: number) => F.drawTank(hull, turret, khaki(), 0, 0)
type Man = [across: number, dy: number, kind: F.FigKind, prone?: boolean]
/** Our people in a row, far ones first, firing where they aim. */
function squad(g: G, c: { Lw: number; u: number; flicks: Flick[] }, gy: number, k: number, men: Man[], flip = false) {
  for (const [fx, dy, kind, prone] of men.slice().sort((a, b) => a[1] - b[1])) {
    const x = c.Lw * fx, y = gy + dy * c.u, d = flip ? -1 : 1
    put(g, x, y, k, flip, () => F.figure(kind, 'side', !!prone, khaki()))
    if (kind === 'rifleAim') c.flicks.push({ x: x + d * 16 * k, y: y - 8 * k, r: 2.6 * k })
    if (kind === 'mg') c.flicks.push({ x: x + d * 15 * k, y: y - 3 * k, r: 3 * k })
  }
}
const shots = (g: G, Lw: number, u: number, col: string, list: [number, number, number, number][]) => { g.lineCap = 'round'; for (const [a, b, x, y] of list) tracer(g, Lw * a, b, Lw * x, y, col, u * 1.2) }
/** The near men in every battle scene: a charge, close to the lens. */
const CHARGE: Man[] = [[0.05, 0, 'rifle'], [0.18, -12, 'rifleAim'], [0.31, 4, 'rifle'], [0.45, -8, 'bazooka'], [0.66, -12, 'mg', true], [0.8, 6, 'rifle'], [0.94, -10, 'rifleAim']]
const CHARGE_PHONE: Man[] = [[0.1, 0, 'rifle'], [0.32, -12, 'rifleAim'], [0.8, 4, 'bazooka'], [0.97, -6, 'rifle']]
const near = (c: FilmBase) => c.H * (c.portrait ? 0.7 : 0.62)
const nearGround = (c: { H: number; portrait: boolean }) => c.H * (c.portrait ? 0.97 : 0.95)
/** The near ground with the charge on it, and a shell landing among them. */
const charge = (depth: string, boom = true): FilmLayer => ({ depth, top: near, bottom: c => c.H,
  paint: c => {
    const { g, C, Lw, H, u, portrait } = c, gy = nearGround(c), k = 6 * u * C.look.nearSize
    dune(g, Lw, gy - 24 * u, H, C.colours.near, C.colours.nearShade, 8, u, 10)
    squad(g, c, gy, k, portrait ? CHARGE_PHONE : CHARGE)
    if (boom) { const bx = Lw * 0.56, by = gy - 30 * u; burst(g, bx, by, 28 * u); blownApart(g, bx + 22 * u, by, k * 0.6, F.dressed({ ...F.BASE_PAL.olive, side: 'olive' }), 'rifle', 77) }
  } })
/** Dark rocks (or whatever `one` draws) sliding past right in front of the lens. */
const lens = (depth: string, one: (g: G, x: number, y: number, s: number, i: number, col: string) => void, gap = 300): FilmLayer => ({ depth, top: c => c.H * 0.62, bottom: c => c.H,
  paint: ({ g, C, Lw, H, u }) => { const R = rng(61); let i = 0; for (let x = 40 * u; x < Lw; x += (gap * 0.6 + R() * gap) * u) one(g, x, H + 8 * u, (50 + R() * 50) * u, i++, C.colours.lens) } })

const backdrop = (paint: (c: FilmBase & { g: G; Lw: number; flicks: Flick[]; h: number }) => void): FilmLayer => ({ depth: 'sky', top: () => 0, bottom: c => c.hz + 60 * c.u, paint: c => paint({ ...c, h: c.hz + 60 * c.u }) })

// ---------------------------------------------------------------- the museum
// Our people are toys and the things from Old Earth are not: everything here is sized in troopers, by the measurements in
// the intel files (intel.ts), and has to tower over whoever is looking at it.
/** How tall a man is, in units of his own scale k (put's k). */
const MAN = 28
/** How tall each relic stands, in troopers. (The files have the duck smaller and the hydrant taller: they would be lost, or not fit.) */
const TALL: Record<string, number> = { duck: 4.5, cone: 10, gnome: 6.5, plunger: 10, whisk: 6.5, pin: 8, lava: 8, hydrant: 12 }
/** How wide each is, as a share of its height. */
const WIDE: Record<string, number> = { duck: 1, cone: 0.72, gnome: 0.48, plunger: 0.52, whisk: 0.4, pin: 0.4, lava: 0.4, hydrant: 0.64 }
/** A low stone stand, w wide and h high, with a brass plate and something (s tall) on it. */
function plinth(g: G, x: number, y: number, w: number, h: number, thing: (x: number, y: number, s: number) => void, s: number) {
  const lip = h * 0.24, pw = h * 1.5
  glow(g, x, y - h - s * 0.45, s * 0.8, '255,232,180', 0.34)
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x, y + 2, w * 0.62, h * 0.3, 0, 0, TAU); g.fill()
  const q = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); q.addColorStop(0, '#c9c3d6'); q.addColorStop(0.5, '#eeeaf4'); q.addColorStop(1, '#7f7896')
  g.fillStyle = q; g.fillRect(x - w * 0.47, y - h, w * 0.94, h); g.fillRect(x - w / 2, y - h, w, lip); g.fillRect(x - w / 2, y - lip, w, lip)
  g.fillStyle = 'rgba(40,30,70,.28)'; g.fillRect(x - w * 0.47, y - h + lip, w * 0.94, h * 0.06)
  g.fillStyle = '#c99a3e'; g.fillRect(x - pw / 2, y - h * 0.68, pw, h * 0.36); g.fillStyle = 'rgba(60,36,8,.6)'; g.fillRect(x - pw * 0.36, y - h * 0.58, pw * 0.72, h * 0.05); g.fillRect(x - pw * 0.27, y - h * 0.46, pw * 0.54, h * 0.05)
  thing(x, y - h, s)
}
const INK = '#1b1d28'
/** The outline of a thing s big: thinner for its size the bigger it is, so that a giant one doesn't look like a sticker. */
const line = (s: number) => 0.28 * Math.sqrt(s)
const shape = (g: G, col: string, s: number, pts: [number, number][], x: number, y: number) => { g.fillStyle = col; g.strokeStyle = INK; g.lineWidth = line(s); g.lineJoin = 'round'; g.beginPath(); pts.forEach(([a, b]) => g.lineTo(x + a * s, y + b * s)); g.closePath(); g.fill(); g.stroke() }
const disc = (g: G, col: string, s: number, x: number, y: number, rx: number, ry = rx) => { g.fillStyle = col; g.strokeStyle = INK; g.lineWidth = line(s); g.beginPath(); g.ellipse(x, y, rx * s, ry * s, 0, 0, TAU); g.fill(); g.stroke() }
/** The relics as they stand on their plinths: y is the plinth's top, s the height of one. */
const RELICS: Record<string, (g: G, x: number, y: number, s: number) => void> = {
  duck: (g, x, y, s) => { disc(g, '#ffd02e', s, x - s * 0.06, y - s * 0.27, 0.36, 0.27); shape(g, '#f27a1d', s, [[0.34, -0.66], [0.58, -0.58], [0.34, -0.5]], x, y); disc(g, '#ffdc50', s, x + s * 0.2, y - s * 0.64, 0.2); disc(g, '#1b1e23', s, x + s * 0.27, y - s * 0.68, 0.03) },
  cone: (g, x, y, s) => { shape(g, '#c9481a', s, [[-0.36, -0.08], [0.36, -0.08], [0.36, 0], [-0.36, 0]], x, y); shape(g, '#f2641f', s, [[-0.25, -0.08], [-0.05, -0.92], [0.05, -0.92], [0.25, -0.08]], x, y); shape(g, '#f6f1e6', s, [[-0.17, -0.42], [-0.115, -0.64], [0.115, -0.64], [0.17, -0.42]], x, y) },
  gnome: (g, x, y, s) => { shape(g, '#2f6fb0', s, [[-0.24, 0], [-0.18, -0.42], [0.18, -0.42], [0.24, 0]], x, y); disc(g, '#f0c09a', s, x, y - s * 0.5, 0.15); shape(g, '#f6f1e6', s, [[-0.16, -0.5], [0, -0.16], [0.16, -0.5], [0, -0.42]], x, y); shape(g, '#d8342c', s, [[-0.19, -0.56], [0.03, -1.04], [0.19, -0.56]], x, y) },
  plunger: (g, x, y, s) => { shape(g, '#d9a55e', s, [[-0.035, -0.28], [-0.035, -1], [0.035, -1], [0.035, -0.28]], x, y); shape(g, '#c23a2c', s, [[-0.26, 0], [-0.22, -0.2], [-0.07, -0.3], [0.07, -0.3], [0.22, -0.2], [0.26, 0]], x, y) },
  pin: (g, x, y, s) => { shape(g, '#f7f4ea', s, [[-0.1, 0], [-0.2, -0.3], [-0.08, -0.62], [-0.12, -0.84], [0, -0.98], [0.12, -0.84], [0.08, -0.62], [0.2, -0.3], [0.1, 0]], x, y); g.fillStyle = '#d8342c'; g.fillRect(x - s * 0.085, y - s * 0.68, s * 0.17, s * 0.045); g.fillRect(x - s * 0.095, y - s * 0.59, s * 0.19, s * 0.045) },
  lava: (g, x, y, s) => { shape(g, '#b9c4cc', s, [[-0.2, 0], [-0.11, -0.22], [0.11, -0.22], [0.2, 0]], x, y); shape(g, '#7a2fc0', s, [[-0.13, -0.22], [-0.17, -0.4], [-0.08, -0.84], [0.08, -0.84], [0.17, -0.4], [0.13, -0.22]], x, y); disc(g, '#ff8a3a', s, x + s * 0.02, y - s * 0.36, 0.08, 0.07); disc(g, '#ff9a4a', s, x - s * 0.02, y - s * 0.58, 0.05, 0.06); shape(g, '#b9c4cc', s, [[-0.08, -0.84], [-0.05, -1], [0.05, -1], [0.08, -0.84]], x, y) },
  hydrant: (g, x, y, s) => { shape(g, '#b3241c', s, [[-0.24, 0], [-0.24, -0.09], [0.24, -0.09], [0.24, 0]], x, y); shape(g, '#f0b429', s, [[-0.32, -0.42], [0.32, -0.42], [0.32, -0.58], [-0.32, -0.58]], x, y); shape(g, '#de3a2e', s, [[-0.17, -0.09], [-0.17, -0.72], [0.17, -0.72], [0.17, -0.09]], x, y); shape(g, '#de3a2e', s, [[-0.21, -0.72], [-0.12, -0.9], [0.12, -0.9], [0.21, -0.72]], x, y); disc(g, '#f0b429', s, x, y - s * 0.46, 0.1) },
  whisk: (g, x, y, s) => { g.strokeStyle = '#dfe9ef'; g.lineWidth = s * 0.025; for (const k of [0.2, 0.12, 0.04]) { g.beginPath(); g.ellipse(x, y - s * 0.7, s * k, s * 0.28, 0, 0, TAU); g.stroke() } shape(g, '#8b98a3', s, [[-0.045, 0], [-0.045, -0.44], [0.045, -0.44], [0.045, 0]], x, y) },
}
/** The toaster on the last plinth, close up: its two slots seen from a little above. popped: the toast is out, and hanging in the air. */
function toaster(g: G, x: number, y: number, s: number, popped: boolean) {
  const slab = (dx: number, dy: number, a: number) => { g.save(); g.translate(x + dx * s, y + dy * s); g.rotate(a); g.fillStyle = '#d99a4e'; g.strokeStyle = '#5c3312'; g.lineWidth = s * 0.02; g.beginPath(); g.moveTo(-0.24 * s, 0.22 * s); g.lineTo(-0.24 * s, -0.12 * s); g.quadraticCurveTo(-0.3 * s, -0.27 * s, -0.14 * s, -0.27 * s); g.lineTo(0.14 * s, -0.27 * s); g.quadraticCurveTo(0.3 * s, -0.27 * s, 0.24 * s, -0.12 * s); g.lineTo(0.24 * s, 0.22 * s); g.closePath(); g.fill(); g.stroke(); g.fillStyle = 'rgba(120,64,20,.45)'; g.beginPath(); g.roundRect(-0.17 * s, -0.19 * s, 0.34 * s, 0.35 * s, 0.07 * s); g.fill(); g.restore() }
  if (popped) { slab(-0.28, -1.2, -0.3); slab(0.32, -1.07, 0.36); g.strokeStyle = 'rgba(255,244,214,.75)'; g.lineWidth = s * 0.025; g.lineCap = 'round'; for (const [a, b, c, d] of [[-0.38, -0.88, -0.35, -0.77], [-0.2, -0.88, -0.18, -0.77], [0.22, -0.79, 0.2, -0.74], [0.4, -0.79, 0.36, -0.74]]) { g.beginPath(); g.moveTo(x + a * s, y + b * s); g.lineTo(x + c * s, y + d * s); g.stroke() } }
  shape(g, '#23272d', s, [[-0.5, 0], [-0.5, -0.06], [0.5, -0.06], [0.5, 0]], x, y)
  const q = g.createLinearGradient(0, y - s * 0.72, 0, y - s * 0.06); q.addColorStop(0, '#f6fbfd'); q.addColorStop(0.35, '#b9c8d2'); q.addColorStop(0.55, '#6d7f8d'); q.addColorStop(0.7, '#c6d2da'); q.addColorStop(1, '#5b6a76')
  g.fillStyle = q; g.strokeStyle = INK; g.lineWidth = line(s); g.beginPath(); g.moveTo(x - 0.56 * s, y - 0.06 * s); g.lineTo(x - 0.56 * s, y - 0.52 * s); g.quadraticCurveTo(x - 0.56 * s, y - 0.7 * s, x - 0.38 * s, y - 0.7 * s); g.lineTo(x + 0.38 * s, y - 0.7 * s); g.quadraticCurveTo(x + 0.56 * s, y - 0.7 * s, x + 0.56 * s, y - 0.52 * s); g.lineTo(x + 0.56 * s, y - 0.06 * s); g.closePath(); g.fill(); g.stroke()
  g.fillStyle = '#14171c'; g.beginPath(); g.ellipse(x, y - 0.68 * s, 0.36 * s, 0.045 * s, 0, 0, TAU); g.fill()
  if (!popped) { glow(g, x, y - 0.7 * s, 0.4 * s, '255,120,40', 0.6) }
  shape(g, '#23272d', s, [[0.56, popped ? -0.56 : -0.26], [0.7, popped ? -0.56 : -0.26], [0.7, popped ? -0.48 : -0.18], [0.56, popped ? -0.48 : -0.18]], x, y); disc(g, '#23272d', s, x + 0.36 * s, y - 0.2 * s, 0.07)
}
/** The hall: a night sky through the glass roof, pillars, and stars off the mirror ball all over the walls. */
const hallBack = (ball: boolean): FilmLayer => ({ depth: 'hall', top: () => 0, bottom: c => c.H,
  paint: ({ g, C, Lw, W, H, u, hz, flicks }) => {
    sky(g, Lw, H, [C.colours.skyTop, C.colours.wall, C.colours.wallLow])
    const fl = hz + 90 * u, R = rng(33)
    // the long window on the dawn city
    for (let x = 30 * u; x < Lw; x += 210 * u) { g.save(); g.beginPath(); g.roundRect(x, hz - 170 * u, 120 * u, 200 * u, [60 * u, 60 * u, 0, 0]); g.clip(); sky(g, Lw, hz + 30 * u, ['#3b6fb0', '#7fb2d8', '#ffd9a0']); towers(g, Lw, hz + 30 * u, 20, 70, u, '#5d7fa8', 5, 0.1, '#fff0c0'); g.restore(); g.strokeStyle = '#8d86a8'; g.lineWidth = 4 * u; g.beginPath(); g.roundRect(x, hz - 170 * u, 120 * u, 200 * u, [60 * u, 60 * u, 0, 0]); g.stroke(); g.lineWidth = 1.6 * u; g.beginPath(); g.moveTo(x + 60 * u, hz - 170 * u); g.lineTo(x + 60 * u, hz + 30 * u); g.moveTo(x, hz - 70 * u); g.lineTo(x + 120 * u, hz - 70 * u); g.stroke() }
    for (let x = -30 * u; x < Lw + 60 * u; x += 210 * u) { const q = g.createLinearGradient(x, 0, x + 44 * u, 0); q.addColorStop(0, '#bdb6d0'); q.addColorStop(0.5, '#ece8f4'); q.addColorStop(1, '#6f688a'); g.fillStyle = q; g.fillRect(x, 0, 40 * u, fl); g.fillRect(x - 8 * u, fl - 14 * u, 56 * u, 14 * u) }
    const q = g.createLinearGradient(0, fl, 0, H); q.addColorStop(0, C.colours.floor); q.addColorStop(1, C.colours.floorShade); g.fillStyle = q; g.fillRect(0, fl, Lw, H - fl)
    g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = u; for (let y = fl + 12 * u, d = 14 * u; y < H; y += d, d *= 1.35) { g.beginPath(); g.moveTo(0, y); g.lineTo(Lw, y); g.stroke() }
    // the light it throws
    const cols = ['255,255,255', '160,235,255', '255,180,225', '255,236,170']
    for (let i = 0; i < 130; i++) { const x = R() * Lw, y = R() * H, r = (2 + R() * 4) * u; g.fillStyle = `rgba(${cols[Math.floor(R() * 4)]},${0.18 + R() * 0.4})`; g.beginPath(); g.ellipse(x, y, r * 1.5, r * 0.8, (x / Lw - 0.5) * 1.6, 0, TAU); g.fill() }
    if (!ball) return
    const r = 78 * u, bx = Lw * 0.5, by = Math.max(r + 14 * u, hz - 176 * u) // six troopers across, like its file says
    glow(g, bx, by, 240 * u, '220,240,255', 0.5)
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + 0.2; g.strokeStyle = 'rgba(230,245,255,.13)'; g.lineWidth = 9 * u; g.beginPath(); g.moveTo(bx + Math.cos(a) * r, by + Math.sin(a) * r); g.lineTo(bx + Math.cos(a) * W, by + Math.sin(a) * W); g.stroke() }
    g.strokeStyle = '#2b2e36'; g.lineWidth = 2 * u; g.beginPath(); g.moveTo(bx, 0); g.lineTo(bx, by); g.stroke()
    g.save(); g.beginPath(); g.arc(bx, by, r, 0, TAU); g.fillStyle = '#44506a'; g.fill(); g.clip()
    const tile = ['#eaf8ff', '#9fc4e4', '#ff9ad4', '#7f96b4', '#8af0ff', '#fff0b0', '#5f7690', '#c8dcec']
    for (let j = -4; j <= 4; j++) { const yy = (j / 4.6) * r, half = Math.sqrt(Math.max(0, r * r - yy * yy)), n = Math.max(3, Math.round(half / (6 * u))); for (let i = -n; i < n; i++) { const a0 = Math.sin((i / n) * Math.PI / 2), a1 = Math.sin(((i + 0.86) / n) * Math.PI / 2); g.fillStyle = tile[Math.floor(R() * tile.length)]; g.fillRect(bx + a0 * half, by + yy - r * 0.095, (a1 - a0) * half, r * 0.18) } }
    g.restore(); for (const [dx, dy] of [[-0.4, -0.4], [0.5, 0.1], [0, 0.5]]) flicks.push({ x: bx + dx * r, y: by + dy * r, r: 9 * u })
  } })

/** A man at attention with his hand to his helmet. */
function salute(g: G, x: number, y: number, k: number, flip: boolean) {
  put(g, x, y, k, flip, () => {
    const P = F.dressed({ ...F.BASE_PAL.khaki, side: 'khaki' })
    F.figure('rifle', 'back', false, P)
  })
  const d = flip ? -1 : 1
  g.lineCap = 'round'; g.lineJoin = 'round'
  for (const [w, c] of [[3.7, '#1b2530'], [2.3, '#98a2a9']] as const) { g.lineWidth = w * k; g.strokeStyle = c; g.beginPath(); g.moveTo(x + d * 4 * k, y - 14 * k); g.lineTo(x + d * 8.4 * k, y - 15.6 * k); g.lineTo(x + d * 3.8 * k, y - 20 * k); g.stroke() }
}

export const FILM_SUN: Record<string, number> = { desert: 0.64, alpine: 0.3, swamp: 0.7, urban: 0.5, core: 0.5, silence: 0.8, dawn: 0.5, hall: 0.5, wait: 0.5, toast: 0.5 }

export const FILM_SCENES: Record<string, FilmLayer[]> = {
  // Landfall: drop ships burning down through a red dusk, the first of them down already, ranks of machines on the ridge.
  desert: [
    backdrop(({ g, C, Lw, u, hz, h }) => {
      sky(g, Lw, h, [C.colours.skyTop, C.colours.skyMid, C.colours.skyLow, C.colours.horizon]); stars(g, Lw, hz * 0.7, 160, u, 3)
      moon(g, Lw * 0.2, hz * 0.34, 46 * u, '#f0b48c', '#7a3a44'); moon(g, Lw * 0.31, hz * 0.2, 13 * u, '#f6dcc4', '#8a5a5c')
      glow(g, Lw * 0.64, hz - 10 * u, 320 * u, '255,200,140', 0.6); g.fillStyle = C.colours.sun; g.beginPath(); g.arc(Lw * 0.64, hz - 14 * u, 34 * u, 0, TAU); g.fill()
      for (const [fx, fy, s] of [[0.42, 0.24, 0.5], [0.52, 0.42, 0.7], [0.78, 0.2, 0.55], [0.9, 0.44, 0.8], [0.08, 0.5, 0.6]]) {
        const x = Lw * fx, y = hz * fy, q = g.createLinearGradient(x, y, x - 120 * u, y - 150 * u); q.addColorStop(0, 'rgba(255,190,110,.85)'); q.addColorStop(1, 'rgba(255,120,60,0)')
        g.fillStyle = q; g.beginPath(); g.moveTo(x + 5 * u, y); g.lineTo(x - 120 * u * s * 1.6, y - 150 * u * s * 1.6); g.lineTo(x - 8 * u, y + 6 * u); g.closePath(); g.fill(); ship(g, x, y, s * u, 'back', 0.8)
      }
    }),
    { depth: 'spires', top: c => c.hz - 190 * c.u, bottom: c => c.hz + 40 * c.u,
      paint: ({ g, C, Lw, u, hz }) => {
        const R = rng(9); for (let x = 0; x < Lw + 60 * u; x += (60 + R() * 130) * u) spire(g, x, hz + 40 * u, (90 + R() * 130) * u, C.colours.rockFar, C.colours.rockFarShade, x)
        for (const [fx, h] of [[0.12, 170], [0.5, 120], [0.86, 180]]) if (C.look.smoke) smoke(g, Lw * fx, hz + 16 * u, h * u, 20 * u, 1, true)
        haze(g, Lw, hz - 70 * u, hz + 40 * u, '240,130,90', 0.4)
      } },
    { depth: 'ridge', top: c => c.hz - 90 * c.u, bottom: c => c.hz + 130 * c.u,
      paint: ({ g, C, Lw, u, hz, flicks }) => {
        const ry = hz + 34 * u; dune(g, Lw, ry, hz + 130 * u, C.colours.ridge, C.colours.ridgeShade, 3, u, 14)
        for (const [a, b] of [[0.02, 0.26], [0.36, 0.58], [0.7, 0.97]]) { ranks(g, Lw * a, Lw * b, ry - 8 * u, 2 * u, 34 * u); ranks(g, Lw * a + 17 * u, Lw * b, ry + 5 * u, 2.2 * u, 36 * u, 'rifleAim') }
        for (const fx of [0.31, 0.65]) put(g, Lw * fx, ry + 6 * u, 2.5 * u, true, () => foeTank(0, 0))
        for (const fx of [0.08, 0.2, 0.42, 0.54, 0.76, 0.9]) flicks.push({ x: Lw * fx, y: ry - 12 * u, r: 6 * u, hot: true })
      } },
    { depth: 'landing', top: c => c.hz - 40 * c.u, bottom: c => c.H,
      paint: c => {
        const { g, C, Lw, H, u, hz, portrait } = c, gy = hz + (portrait ? 170 : 140) * u, k = 3.1 * u * C.look.midSize
        dune(g, Lw, hz + 84 * u, H, C.colours.sand, C.colours.sandShade, 5, u, 18)
        landed(g, Lw * 0.22, gy - 6 * u, 3 * u); landed(g, Lw * 0.84, gy - 14 * u, 2.6 * u)
        put(g, Lw * 0.56, gy + 6 * u, 3.6 * u, false, () => hover(0, 0))
        shots(g, Lw, u, BLUE, [[0.36, gy - 26 * u, 0.5, hz + 34 * u], [0.6, gy - 34 * u, 0.74, hz + 30 * u], [0.7, gy - 22 * u, 0.92, hz + 36 * u]]); shots(g, Lw, u, RED, [[0.44, hz + 30 * u, 0.3, gy - 20 * u], [0.8, hz + 30 * u, 0.66, gy - 22 * u]])
        squad(g, c, gy, k, [[0.33, 0, 'rifle'], [0.39, -8, 'rifleAim'], [0.46, 4, 'rifle'], [0.68, -4, 'rifleAim'], [0.75, 6, 'bazooka'], [0.95, 2, 'rifle'], [0.06, 4, 'rifle']])
      } },
    charge('charge'),
    lens('lens', (g, x, y, s, i, col) => spire(g, x, y, s * 1.5, col, 'rgba(0,0,0,.35)', i + 4)),
  ],
  // Ice fields: green and violet lights over the crystal peaks, the machines' wall of ice and guns, our people climbing at it.
  alpine: [
    backdrop(({ g, C, Lw, u, hz, h }) => {
      sky(g, Lw, h, [C.colours.skyTop, C.colours.skyMid, C.colours.horizon]); stars(g, Lw, hz, 260, u, 7)
      for (const [seed, rgb, y0, a] of [[1, '90,255,200', 0.2, 0.34], [4, '150,120,255', 0.36, 0.3], [9, '80,220,255', 0.5, 0.26]] as const) {
        for (let x = 0; x < Lw; x += 5 * u) { const w = Math.sin(x / (150 * u) + seed) * 0.5 + Math.sin(x / (61 * u) + seed * 2) * 0.3, y = hz * (y0 + w * 0.13), len = hz * (0.34 + 0.12 * Math.sin(x / (23 * u) + seed)); const q = g.createLinearGradient(0, y - len, 0, y); q.addColorStop(0, `rgba(${rgb},0)`); q.addColorStop(0.8, `rgba(${rgb},${a})`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(x, y - len, 5.5 * u, len) }
      }
      moon(g, Lw * 0.3, hz * 0.3, 26 * u, '#f4fbff', '#8fa9cc')
    }),
    { depth: 'peaks', top: c => c.hz - 250 * c.u, bottom: c => c.hz + 40 * c.u,
      paint: ({ g, C, Lw, u, hz }) => { icePeaks(g, Lw, hz + 40 * u, hz - 240 * u, C.colours.peaksFar, C.colours.peaksFarShade, 3, u); icePeaks(g, Lw, hz + 40 * u, hz - 120 * u, C.colours.peaks, C.colours.peaksShade, 12, u); haze(g, Lw, hz - 70 * u, hz + 40 * u, '190,225,255', 0.4) } },
    { depth: 'wall', top: c => c.hz - 120 * c.u, bottom: c => c.hz + 130 * c.u,
      paint: ({ g, C, Lw, u, hz, flicks }) => {
        const by = hz + 60 * u, wt = hz - 44 * u
        // the wall: blocks of cut ice with gun ports, a rank along the top
        for (let x = -10 * u, i = 0; x < Lw; x += 74 * u, i++) {
          const top = wt - (i % 4 === 1 ? 26 : 0) * u, q = g.createLinearGradient(0, top, 0, by); q.addColorStop(0, '#bfeaff'); q.addColorStop(0.2, '#6fb4e0'); q.addColorStop(1, '#2d5a94')
          g.fillStyle = q; g.fillRect(x, top, 72 * u, by - top); g.strokeStyle = 'rgba(220,245,255,.4)'; g.lineWidth = u; for (let y = top + 22 * u; y < by; y += 22 * u) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 72 * u, y); g.stroke() } g.fillStyle = 'rgba(16,30,60,.55)'; g.fillRect(x + 71 * u, top, 3 * u, by - top)
          if (i % 4 === 1) { g.fillStyle = '#10131c'; g.fillRect(x + 18 * u, top + 18 * u, 36 * u, 11 * u); glow(g, x + 36 * u, top + 24 * u, 24 * u, '255,80,60', 0.7); flicks.push({ x: x + 36 * u, y: top + 24 * u, r: 9 * u, hot: true }) } else ranks(g, x + 12 * u, x + 70 * u, top + 5 * u, 2 * u, 30 * u, i % 2 ? 'rifleAim' : 'rifle')
        }
        dune(g, Lw, by, hz + 130 * u, '#cfe9fb', '#8fb6de', 6, u, 6)
        g.lineCap = 'butt'; for (const [w, col] of [[13, '#16263c'], [10, '#5b7896'], [3, '#bfd8ea']] as const) { g.strokeStyle = col; g.lineWidth = w * u; g.beginPath(); g.moveTo(0, by + 26 * u); g.lineTo(Lw, by + 12 * u); g.stroke() }
        for (let x = 60 * u; x < Lw; x += 150 * u) { g.fillStyle = '#2f8fd0'; const y = by + 26 * u - (x / Lw) * 14 * u; g.fillRect(x, y - 9 * u, 8 * u, 18 * u) }
      } },
    { depth: 'field', top: c => c.hz + 20 * c.u, bottom: c => c.H,
      paint: c => {
        const { g, C, Lw, H, u, hz, portrait } = c, gy = hz + (portrait ? 176 : 146) * u, k = 3.1 * u * C.look.midSize
        dune(g, Lw, hz + 92 * u, H, C.colours.snow, C.colours.snowShade, 5, u, 14)
        for (const [fx, s] of [[0.03, 30], [0.5, 24], [0.9, 34]]) crystals(g, Lw * fx, gy - 8 * u, s * u, 40 + s)
        put(g, Lw * 0.26, gy + 4 * u, 3.6 * u, false, () => hover(0, -0.2))
        shots(g, Lw, u, BLUE, [[0.3, gy - 34 * u, 0.42, hz - 10 * u], [0.5, gy - 24 * u, 0.66, hz - 14 * u], [0.74, gy - 22 * u, 0.9, hz - 8 * u]]); shots(g, Lw, u, RED, [[0.38, hz - 6 * u, 0.2, gy - 16 * u], [0.84, hz - 6 * u, 0.7, gy - 18 * u]])
        squad(g, c, gy, k, [[0.09, 2, 'rifle'], [0.15, -8, 'rifleAim'], [0.39, 4, 'rifle'], [0.45, -6, 'rifleAim'], [0.57, 2, 'bazooka'], [0.67, -4, 'mg', true], [0.77, 4, 'rifle'], [0.96, 0, 'rifleAim']])
        burst(g, Lw * 0.62, gy - 26 * u, 18 * u)
      } },
    charge('slope'),
    { depth: 'squall', top: () => 0, bottom: c => c.H, paint: ({ g, C, Lw, H, u }) => { const R = rng(71); for (let i = 0; i < 260 * (C.look.snow ?? 0); i++) { const r = (0.8 + R() * 2.2) * u; g.fillStyle = `rgba(240,250,255,${0.3 + R() * 0.55})`; g.beginPath(); g.ellipse(R() * Lw, R() * H, r * 2.4, r, 0.35, 0, TAU); g.fill() } } },
    lens('lens', (g, x, y, s, i) => crystals(g, x, y, s * 0.9, i + 90), 420),
  ],
  // Glowing jungle: a ringed planet over giant fungus, the machines in single file on a causeway, our people wading in.
  swamp: [
    backdrop(({ g, C, Lw, u, hz, h }) => { sky(g, Lw, h, [C.colours.skyTop, C.colours.skyMid, C.colours.horizon]); stars(g, Lw, hz, 200, u, 11); glow(g, Lw * 0.7, hz * 0.42, 240 * u, '255,150,210', 0.35); moon(g, Lw * 0.7, hz * 0.42, 64 * u, '#ffb8d8', '#6a2f78', 'rgba(255,214,190,.6)') }),
    { depth: 'far', top: c => c.hz - 250 * c.u, bottom: c => c.hz + 40 * c.u,
      paint: ({ g, C, Lw, u, hz }) => {
        const R = rng(21); for (let x = -30 * u; x < Lw + 40 * u; x += (40 + R() * 70) * u) fungus(g, x, hz + 40 * u, (110 + R() * 150) * u, C.colours.far, C.colours.far, '90,255,220', (R() - 0.5) * 0.2, false, x)
        haze(g, Lw, hz - 90 * u, hz + 40 * u, '60,220,200', 0.35)
        for (let x = 10 * u, i = 0; x < Lw + 40 * u; x += (100 + R() * 150) * u, i++) fungus(g, x, hz + 40 * u, (90 + R() * 120) * u, i % 2 ? C.colours.capA : C.colours.capB, C.colours.stem, i % 2 ? '255,150,220' : '110,255,225', (R() - 0.5) * 0.24, true, x)
      } },
    { depth: 'causeway', top: c => c.hz - 50 * c.u, bottom: c => c.hz + 130 * c.u,
      paint: ({ g, C, Lw, u, hz, flicks }) => {
        const wy = hz + 36 * u, q = g.createLinearGradient(0, wy, 0, hz + 130 * u); q.addColorStop(0, C.colours.waterFar); q.addColorStop(1, C.colours.water); g.fillStyle = q; g.fillRect(0, wy, Lw, 94 * u)
        const cy = hz + 62 * u; g.fillStyle = '#1c1530'; g.beginPath(); g.moveTo(0, cy + 14 * u); for (let x = 0; x <= Lw + 30 * u; x += 30 * u) g.lineTo(x, cy - 2 * u + Math.sin(x / (40 * u)) * 2 * u); g.lineTo(Lw, cy + 14 * u); g.closePath(); g.fill()
        for (let x = 20 * u, i = 0; x < Lw; x += 42 * u, i++) if (i % 9 === 6) { put(g, x + 8 * u, cy + 2 * u, 2.3 * u, true, () => foeTank(0, 0)); x += 38 * u } else { put(g, x, cy, 2.2 * u, true, () => foe(i % 5 === 2 ? 'mg' : i % 3 ? 'rifle' : 'rifleAim')); if (i % 3 === 0) flicks.push({ x: x - 34 * u, y: cy - 17 * u, r: 5 * u, hot: true }) }
        const R = rng(8); g.fillStyle = 'rgba(150,255,235,.3)'; for (let i = 0; i < 60; i++) g.fillRect(R() * Lw, cy + 18 * u + R() * 50 * u, (8 + R() * 40) * u, 1.3 * u)
      } },
    { depth: 'water', top: c => c.hz + 40 * c.u, bottom: c => c.H,
      paint: c => {
        const { g, C, Lw, H, u, hz, portrait, flicks } = c, top = hz + 104 * u, gy = hz + (portrait ? 184 : 156) * u, k = 3.2 * u * C.look.midSize
        const q = g.createLinearGradient(0, top, 0, H); q.addColorStop(0, C.colours.water); q.addColorStop(1, C.colours.waterNear); g.fillStyle = q; g.fillRect(0, top, Lw, H - top)
        const R = rng(23); for (let i = 0; i < 26; i++) glow(g, R() * Lw, top + R() * (H - top) * 0.7, (30 + R() * 60) * u, '70,255,220', 0.16)
        shots(g, Lw, u, BLUE, [[0.14, gy - 30 * u, 0.3, hz + 46 * u], [0.44, gy - 28 * u, 0.6, hz + 46 * u], [0.72, gy - 30 * u, 0.88, hz + 44 * u]]); shots(g, Lw, u, RED, [[0.52, hz + 46 * u, 0.36, gy - 20 * u], [0.94, hz + 46 * u, 0.8, gy - 20 * u]])
        for (const [fx, d, kind] of [[0.05, 2, 'rifle'], [0.12, -6, 'rifleAim'], [0.24, 4, 'bazooka'], [0.42, -4, 'rifleAim'], [0.52, 2, 'rifle'], [0.62, -2, 'mg'], [0.71, 4, 'rifleAim'], [0.85, 0, 'rifle'], [0.96, -4, 'rifle']] as [number, number, F.FigKind][]) {
          const x = Lw * fx, y = gy + d * u, wl = y - 10 * k
          g.save(); g.beginPath(); g.rect(x - 60 * k, wl - 80 * k, 120 * k, 80 * k); g.clip(); put(g, x, y, k, false, () => F.figure(kind, 'side', false, khaki())); g.restore()
          g.strokeStyle = 'rgba(150,255,235,.8)'; g.lineWidth = 0.8 * k; g.beginPath(); g.ellipse(x, wl, 9 * k, 1.8 * k, 0, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(150,255,235,.3)'; g.beginPath(); g.ellipse(x - 4 * k, wl + 1.4 * k, 16 * k, 2.8 * k, 0, 0, TAU); g.stroke()
          if (kind === 'rifleAim') flicks.push({ x: x + 16 * k, y: y - 8 * k, r: 2.8 * k })
        }
      } },
    { depth: 'spores', top: c => c.hz - 120 * c.u, bottom: c => c.H, paint: ({ g, C, Lw, H, u, hz }) => spores(g, Lw, hz - 120 * u, H, 70 * (C.look.mist ?? 0), u, 31, '150,255,230') },
    charge('shore'),
    lens('lens', (g, x, y, s, i, col) => fungus(g, x, y, s * 2, col, col, i % 2 ? '255,150,220' : '110,255,225', i % 2 ? 0.1 : -0.12, true, i), 420),
  ],
  // Colony city: our own streets at night, dark towers, and the Core burning at the end of the avenue.
  urban: [
    backdrop(({ g, C, Lw, u, hz, h }) => { sky(g, Lw, h, [C.colours.skyTop, C.colours.skyMid, C.colours.horizon]); stars(g, Lw, hz * 0.8, 200, u, 5); moon(g, Lw * 0.16, hz * 0.3, 20 * u, '#dfeaff', '#7288b4') }),
    { depth: 'skyline', top: () => 0, bottom: c => c.hz + 40 * c.u,
      paint: ({ g, C, Lw, u, hz, flicks }) => {
        towers(g, Lw, hz + 40 * u, 60, 190, u, C.colours.cityFar, 4, 0.05, 'rgba(255,200,130,.8)')
        core(g, Lw * 0.5, hz + 40 * u, 280 * u, 0, false, flicks)
        towers(g, Lw * 0.36, hz + 40 * u, 40, 130, u, C.colours.city, 14, 0.08, '#ffcf8a'); g.save(); g.translate(Lw * 0.64, 0); towers(g, Lw * 0.36, hz + 40 * u, 40, 130, u, C.colours.city, 19, 0.08, '#ffcf8a'); g.restore()
        haze(g, Lw, hz - 60 * u, hz + 40 * u, '255,90,70', 0.35)
      } },
    { depth: 'avenue', top: c => c.hz - 90 * c.u, bottom: c => c.hz + 130 * c.u,
      paint: ({ g, C, Lw, u, hz, flicks }) => {
        const by = hz + 44 * u; for (const [fx, r, s] of [[0.07, 76, 1], [0.26, 54, 2], [0.76, 58, 3], [0.94, 84, 4]]) dome(g, Lw * fx, by, r * u, 0.25, s)
        const q = g.createLinearGradient(0, by, 0, hz + 130 * u); q.addColorStop(0, '#4a4a66'); q.addColorStop(1, C.colours.street); g.fillStyle = q; g.fillRect(0, by, Lw, 90 * u)
        for (let x = Lw * 0.34; x < Lw * 0.68; x += 30 * u) { g.fillStyle = '#2b2d3c'; g.strokeStyle = '#0c0d14'; g.lineWidth = u; g.beginPath(); g.roundRect(x, by + 6 * u, 27 * u, 16 * u, 2 * u); g.fill(); g.stroke(); g.fillStyle = '#ff5140'; g.fillRect(x + 4 * u, by + 11 * u, 18 * u, 2 * u) }
        ranks(g, Lw * 0.35, Lw * 0.67, by + 8 * u, 2.2 * u, 36 * u, 'rifleAim'); ranks(g, Lw * 0.1, Lw * 0.3, by + 14 * u, 2.3 * u, 38 * u); ranks(g, Lw * 0.74, Lw * 0.98, by + 14 * u, 2.3 * u, 38 * u)
        for (const fx of [0.32, 0.71]) put(g, Lw * fx, by + 22 * u, 2.8 * u, true, () => foeTank(0, 0))
        for (const fx of [0.37, 0.45, 0.53, 0.61]) flicks.push({ x: Lw * fx - 20 * u, y: by - 8 * u, r: 6 * u, hot: true })
      } },
    { depth: 'street', top: c => c.hz + 10 * c.u, bottom: c => c.H,
      paint: c => {
        const { g, C, Lw, H, u, hz, portrait } = c, top = hz + 96 * u, gy = hz + (portrait ? 176 : 148) * u, k = 3.1 * u * C.look.midSize
        const q = g.createLinearGradient(0, top, 0, H); q.addColorStop(0, C.colours.street); q.addColorStop(1, C.colours.streetShade); g.fillStyle = q; g.fillRect(0, top, Lw, H - top)
        g.fillStyle = 'rgba(120,225,255,.5)'; for (let x = 0; x < Lw; x += 90 * u) { g.beginPath(); g.moveTo(x, gy + 26 * u); g.lineTo(x + 46 * u, gy + 26 * u); g.lineTo(x + 42 * u, gy + 31 * u); g.lineTo(x - 5 * u, gy + 31 * u); g.closePath(); g.fill() }
        put(g, Lw * 0.2, gy + 4 * u, 3.7 * u, false, () => hover(0, 0)); put(g, Lw * 0.84, gy, 3.5 * u, false, () => hover(0, 0))
        for (const fx of [0.42, 0.66]) sandbags(g, Lw * fx + 16 * u, gy + 2 * u, 3 * u)
        shots(g, Lw, u, BLUE, [[0.26, gy - 32 * u, 0.4, hz + 40 * u], [0.46, gy - 26 * u, 0.56, hz + 40 * u], [0.68, gy - 24 * u, 0.76, hz + 42 * u]]); shots(g, Lw, u, RED, [[0.44, hz + 40 * u, 0.3, gy - 20 * u], [0.62, hz + 40 * u, 0.5, gy - 24 * u]])
        squad(g, c, gy, k, [[0.05, 2, 'rifle'], [0.11, -6, 'rifle'], [0.32, 4, 'rifle'], [0.42, 0, 'rifleAim'], [0.51, -6, 'bazooka'], [0.66, 0, 'rifleAim'], [0.74, 4, 'rifle'], [0.95, 2, 'rifle']])
      } },
    charge('front'),
    lens('lens', (g, x, y, s, _i, col) => { g.fillStyle = col; g.fillRect(x - 3, y - s * 2.6, s * 0.09, s * 2.6); g.fillRect(x - s * 0.05, y - s * 2.6, s * 0.5, s * 0.07); glow(g, x + s * 0.42, y - s * 2.5, s * 0.6, '150,235,255', 0.6) }, 520),
  ],

  // ---------------------------------------------------------------- the ending
  // The Core cracks: every gun we have on it, from both sides of the street.
  core: [
    backdrop(({ g, C, Lw, u, hz, h }) => { sky(g, Lw, h, [C.colours.skyTop, C.colours.skyMid, C.colours.horizon]); stars(g, Lw, hz * 0.7, 160, u, 5) }),
    { depth: 'city', top: () => 0, bottom: c => c.hz + 50 * c.u, paint: ({ g, C, Lw, u, hz }) => { towers(g, Lw, hz + 50 * u, 50, 150, u, C.colours.city, 4, 0.1, '#ffcf8a'); haze(g, Lw, hz - 100 * u, hz + 50 * u, '255,110,70', 0.5) } },
    { depth: 'tower', top: () => 0, bottom: c => c.H,
      paint: ({ g, Lw, H, u, hz, flicks }) => {
        const x = Lw * 0.5, base = hz + 96 * u, h = Math.min(base * 0.84, 420 * u)
        const q = g.createLinearGradient(0, base - 40 * u, 0, H); q.addColorStop(0, '#55405a'); q.addColorStop(1, '#1b1a2c'); g.fillStyle = q; g.fillRect(0, base - 20 * u, Lw, H - base + 20 * u)
        for (let i = 0; i < 8; i++) { const a = -Math.PI * (0.08 + i * 0.12); g.strokeStyle = 'rgba(255,200,130,.22)'; g.lineWidth = 14 * u; g.beginPath(); g.moveTo(x, base - h * 0.82); g.lineTo(x + Math.cos(a) * Lw, base - h * 0.82 + Math.sin(a) * Lw); g.stroke() }
        core(g, x, base, h, 1, false, flicks)
        for (const [dx, dy, r] of [[-0.2, 0.9, 26], [0.22, 0.7, 32], [-0.14, 0.5, 24], [0.16, 0.34, 34], [-0.26, 0.2, 30]]) { burst(g, x + dx * h, base - dy * h, r * u); flicks.push({ x: x + dx * h, y: base - dy * h, r: r * 1.3 * u, hot: true }) }
        const R = rng(12); g.fillStyle = '#0c0d14'; for (let i = 0; i < 30; i++) { const a = -Math.PI * R(), d = h * (0.2 + R() * 0.55); g.save(); g.translate(x + Math.cos(a) * d, base - h * 0.6 + Math.sin(a) * d * 0.7); g.rotate(R() * 6); g.fillRect(-5 * u, -3 * u, (5 + R() * 12) * u, (4 + R() * 7) * u); g.restore() }
        shots(g, Lw, u * 2, BLUE, [[0.06, base + 40 * u, 0.46, base - h * 0.7], [0.16, base + 60 * u, 0.48, base - h * 0.4], [0.94, base + 40 * u, 0.54, base - h * 0.72], [0.84, base + 60 * u, 0.52, base - h * 0.42]])
      } },
    { depth: 'front', top: c => c.H * 0.45, bottom: c => c.H,
      paint: c => {
        const { g, Lw, H, u, portrait } = c, gy = nearGround(c), k = 5.4 * u * c.C.look.nearSize
        dune(g, Lw, gy - 26 * u, H, c.C.colours.near, c.C.colours.nearShade, 8, u, 6)
        put(g, Lw * 0.06, gy - 8 * u, 6 * u, false, () => hover(0, -0.25)); put(g, Lw * 0.94, gy - 8 * u, 6 * u, true, () => hover(0, -0.25))
        squad(g, c, gy, k, portrait ? [[0.28, 2, 'rifleAim']] : [[0.2, -6, 'bazooka'], [0.31, 4, 'rifleAim'], [0.4, -6, 'rifleAim']]); squad(g, c, gy, k, portrait ? [[0.74, 2, 'rifleAim']] : [[0.8, -6, 'bazooka'], [0.69, 4, 'rifleAim'], [0.6, -6, 'rifleAim']], true)
      } },
  ],
  // Everywhere at once the machines stop: ranks of them on the plain, dark, one toppled over.
  silence: [
    backdrop(({ g, C, Lw, u, hz, h }) => { sky(g, Lw, h, [C.colours.skyTop, C.colours.skyMid, C.colours.horizon]); stars(g, Lw, hz, 320, u, 15); moon(g, Lw * 0.78, hz * 0.34, 52 * u, '#e6eeff', '#6a7cac'); moon(g, Lw * 0.68, hz * 0.2, 12 * u, '#fff', '#8fa0c8') }),
    { depth: 'far', top: c => c.hz - 140 * c.u, bottom: c => c.hz + 60 * c.u, paint: ({ g, C, Lw, u, hz }) => { const R = rng(9); for (let x = 0; x < Lw + 60 * u; x += (90 + R() * 160) * u) spire(g, x, hz + 60 * u, (60 + R() * 90) * u, C.colours.rock, C.colours.rockShade, x); haze(g, Lw, hz - 40 * u, hz + 60 * u, '150,170,220', 0.35) } },
    { depth: 'ranks', top: c => c.hz - 40 * c.u, bottom: c => c.H,
      paint: ({ g, C, Lw, H, u, hz }) => {
        dune(g, Lw, hz + 40 * u, H, C.colours.ground, C.colours.groundShade, 3, u, 6)
        for (let row = 0; row < 5; row++) { const y = hz + (52 + row * row * 9 + row * 16) * u, k = (1.5 + row * 0.55) * u; asleep(g, o => ranks(o, (row % 2) * 12 * k, Lw + 30 * u, y, k, 24 * k), 0.62 - row * 0.09) }
      } },
    { depth: 'front', top: c => c.H * 0.4, bottom: c => c.H,
      paint: ({ g, C, Lw, H, u, portrait }) => {
        const gy = H * (portrait ? 0.97 : 0.95), k = 6.4 * u * C.look.nearSize
        dune(g, Lw, gy - 22 * u, H, C.colours.near, C.colours.nearShade, 8, u, 6)
        asleep(g, o => {
          for (const fx of portrait ? [0.05, 0.92] : [0.08, 0.24, 0.88]) put(o, Lw * fx, gy, k, true, () => foe('rifle'))
          put(o, Lw * (portrait ? 0.7 : 0.62), gy, k, true, () => foe('rifle'), -1.45)
        }, 0.3)
        put(g, Lw * (portrait ? 0.32 : 0.45), gy, k, false, () => F.figure('rifle', 'side', false, khaki()))
      } },
  ],
  // Dawn over the colony: every light on, and ships coming home.
  dawn: [
    backdrop(({ g, C, Lw, u, hz, h }) => {
      sky(g, Lw, h, [C.colours.skyTop, C.colours.skyMid, C.colours.skyLow, C.colours.horizon]); const x = Lw * 0.5, y = hz + 6 * u
      for (let i = 0; i < 13; i++) { const a = -Math.PI * (i / 12); g.fillStyle = 'rgba(255,240,190,.16)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a - 0.05) * Lw, y + Math.sin(a - 0.05) * Lw); g.lineTo(x + Math.cos(a + 0.05) * Lw, y + Math.sin(a + 0.05) * Lw); g.closePath(); g.fill() }
      glow(g, x, y, 300 * u, '255,230,170', 0.85); g.fillStyle = C.colours.sun; g.beginPath(); g.arc(x, y, 60 * u, 0, TAU); g.fill()
      for (const [fx, fy, s] of [[0.1, 0.3, 0.6], [0.2, 0.16, 0.4], [0.34, 0.34, 0.8], [0.62, 0.18, 0.5], [0.72, 0.38, 0.9], [0.86, 0.22, 0.6], [0.95, 0.42, 0.5]]) ship(g, Lw * fx, hz * fy, s * u * 1.3, 'down')
    }),
    { depth: 'city', top: c => c.hz - 170 * c.u, bottom: c => c.hz + 60 * c.u, paint: ({ g, C, Lw, u, hz }) => { towers(g, Lw, hz + 60 * u, 40, 150, u, C.colours.city, 4, 0.35, '#fff0b8'); for (const [fx, r, s] of [[0.06, 60, 1], [0.24, 80, 2], [0.76, 84, 3], [0.94, 62, 4]]) dome(g, Lw * fx, hz + 60 * u, r * u, 0.9, s); haze(g, Lw, hz - 60 * u, hz + 60 * u, '255,214,150', 0.5) } },
    { depth: 'pads', top: c => c.hz - 60 * c.u, bottom: c => c.H,
      paint: c => {
        const { g, C, Lw, H, u, hz, portrait } = c, gy = hz + (portrait ? 160 : 132) * u
        const q = g.createLinearGradient(0, hz + 56 * u, 0, H); q.addColorStop(0, C.colours.ground); q.addColorStop(1, C.colours.groundShade); g.fillStyle = q; g.fillRect(0, hz + 56 * u, Lw, H)
        for (const [fx, s] of [[0.2, 3.4], [0.8, 3.1]]) { g.strokeStyle = '#ffc23c'; g.lineWidth = 3 * u; g.beginPath(); g.ellipse(Lw * fx, gy, 46 * s * u, 9 * s * u, 0, 0, TAU); g.stroke(); landed(g, Lw * fx, gy, s * u) }
        const R = rng(6); for (let i = 0; i < 34; i++) { const x = Lw * (0.3 + R() * 0.4), y = gy + (R() * 34 - 10) * u; put(g, x, y, (2 + (y - gy) / (60 * u)) * u, R() < 0.5, () => F.figure(R() < 0.3 ? 'engineer' : 'rifle', R() < 0.5 ? 'front' : 'back', false, khaki())) }
      } },
    { depth: 'front', top: c => c.H * 0.4, bottom: c => c.H,
      paint: ({ g, C, Lw, H, u, portrait }) => { const gy = H * (portrait ? 0.97 : 0.95), k = 6.4 * u * C.look.nearSize; dune(g, Lw, gy - 20 * u, H, C.colours.near, C.colours.nearShade, 8, u, 6); for (const [fx, kind] of (portrait ? [[0.2, 'engineer'], [0.5, 'rifle'], [0.8, 'bazooka']] : [[0.14, 'rifle'], [0.27, 'engineer'], [0.41, 'rifle'], [0.6, 'bazooka'], [0.74, 'rifle'], [0.88, 'engineer']]) as [number, F.FigKind][]) put(g, Lw * fx, gy, k, fx > 0.5, () => F.figure(kind, 'back', false, khaki())) } },
  ],
  // The Hall of Old Earth: everything you found, on its own plinth, under the small sun.
  hall: [
    hallBack(true),
    { depth: 'plinths', top: () => 0, bottom: c => c.H,
      paint: ({ g, Lw, u, hz, portrait }) => {
        const list = portrait ? ['duck', 'cone', 'gnome', 'hydrant'] : ['duck', 'cone', 'gnome', 'plunger', 'whisk', 'pin', 'lava', 'hydrant']
        const man = (portrait ? 21 : 25) * u, y = hz + (portrait ? 176 : 140) * u, w = list.map(k => TALL[k] * WIDE[k] * man + (portrait ? 14 : 26) * u)
        const gap = (Lw - w.reduce((a, b) => a + b, 0)) / list.length; let x = gap / 2
        list.forEach((k, i) => {
          plinth(g, x + w[i] / 2, y, w[i], 22 * u, (xx, yy, s) => RELICS[k](g, xx, yy, s), TALL[k] * man)
          // somebody at the foot of each, looking up at it
          put(g, x + w[i] * (i % 2 ? 0.98 : 0.04), y + 7 * u, man / MAN, i % 2 === 1, () => F.figure(i % 3 ? 'rifle' : 'engineer', 'back', false, khaki()))
          x += w[i] + gap
        })
      } },
    { depth: 'guests', top: c => c.H * 0.4, bottom: c => c.H,
      paint: ({ g, Lw, H, u, hz, portrait }) => {
        const R = rng(17), y0 = hz + (portrait ? 206 : 168) * u, y1 = H * (portrait ? 0.97 : 0.98), n = Math.round(Lw / (portrait ? 34 * u : 44 * u))
        const men = Array.from({ length: n }, (_, i) => ({ x: Lw * ((i + 0.2 + R() * 0.6) / n), d: ((i * 0.618) % 1) })).sort((a, b) => a.d - b.d)
        men.forEach((m, i) => { const y = y0 + (y1 - y0) * m.d, k = (portrait ? 26 + 16 * m.d : 30 + 24 * m.d) * u / MAN; if (i % 3 === 0) put(g, m.x, y, k, R() < 0.5, () => F.figure('rifle', 'back', false, khaki())); else salute(g, m.x, y, k, false) })
      } },
  ],
  // The last plinth, close up. Nothing happens for a while.
  wait: [hallBack(false), last(false)],
  toast: [hallBack(false), last(true)],
}
/** The toaster on its stand, four troopers high like its file says, and our people round the foot of it. */
function last(popped: boolean): FilmLayer {
  return { depth: 'plinths', top: () => 0, bottom: c => c.H,
    paint: ({ g, W, Lw, H, u, portrait }) => {
      const s = Math.min(250 * u, W * 0.62), man = s * 0.7 / 4, x = Lw * 0.5, y = H * (portrait ? 0.76 : 0.85), k = man / MAN
      plinth(g, x, y, s * 1.5, man * 0.8, (xx, yy) => toaster(g, xx, yy, s, popped), s)
      // [across, in toasters from the middle; nearer the lens, in men; which man]
      const men: [number, number, F.FigKind][] = [[-0.98, 0.1, 'rifle'], [0.94, 0.05, 'rifle'], [-0.62, 0.45, 'bazooka'], [0.6, 0.5, 'rifle'], [-1.3, 0.5, 'rifle'], [1.32, 0.45, 'rifle'], [-0.3, 0.85, 'rifle'], [0.22, 0.9, 'rifle'], [0.98, 0.95, 'rifle'], [-0.95, 1, 'rifle'],
        ...(portrait ? [[-0.55, 1.75, 'rifle'], [0.5, 1.85, 'bazooka'], [-0.08, 2.1, 'rifle']] as [number, number, F.FigKind][] : [])]
      for (const [dx, dy, kind] of men) put(g, x + dx * s, y + dy * man, k * (1 + dy * 0.15), dx > 0, () => F.figure(popped && kind === 'rifle' ? 'rifleAim' : kind, 'side', false, khaki()))
    } }
}
