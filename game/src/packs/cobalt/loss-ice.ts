// The ice fields' losing film: the heater. The squad has set up on a frozen lake, round a heater, and it is still cold. Somebody
// turns it up (1.9 s), and up again (3.0). The ice underneath thinks about it (4.2) and the whole camp goes through (5.2).
// Then the lake freezes over again (6.4). Up comes a block of ice with all of them in it (8.1). A machine walks over,
// has a look, and pushes it home. (How films are played: ui/loss-film.ts.)
import * as F from '../../render/figures'
import { foe, put, rng, type G } from '../../ui/scene-paint'
import { at, clamp, ease, K, mix, TAU, type Act, type Stage } from '../../ui/loss-stage'
import { crystals, glow } from './film-scenes'

const T = { up1: 1.9, up2: 3.0, crack: 4.2, drop: 5.2, freeze: 6.4, frozen: 7.7, rise: 8.1, visit: 8.6, push: 11.6 }
const HEAT = { x: -8, y: 26 }, HOLE = { x: 0, y: 16, r: 222, f: 0.2 }
const MEN: { x: number; y: number; kind: F.FigKind; flip: boolean }[] = [
  { x: -96, y: 4, kind: 'rifle', flip: false }, { x: 64, y: 2, kind: 'mg', flip: true }, { x: -68, y: 42, kind: 'engineer', flip: false }, { x: 58, y: 46, kind: 'bazooka', flip: true },
]
const BLOCK = { w: 268, h: 176 }

export const ICE: Act = {
  look: { far: '#d5ecfb', near: '#6d98cc', stone: '#4a7fb4', dust: '232,246,255' },
  still: 3.8,
  cues: [
    [0.2, 'engine', 0.3, 44], [T.up1, 'spark', 0.5, 44], [T.up1 + 0.05, 'whoosh', 0.4, 40], [T.up2, 'spark', 0.6, 44], [T.up2 + 0.05, 'whoosh', 0.8, 50], [T.crack, 'spark', 0.8, 44], [T.crack + 0.4, 'spark', 0.9, 44], [T.crack + 0.75, 'boom', 0.25, 30],
    [T.drop, 'boom', 0.9, 70], [T.drop + 0.05, 'whoosh', 1, 60], [T.freeze + 0.2, 'shield', 0.4, 44], [T.frozen, 'shield', 0.6, 44], [T.rise, 'boom', 0.8, 50], [T.rise + 0.05, 'shield', 0.9, 44], [T.push, 'spark', 0.4, 44],
  ],
  cam: [
    [0, 0, 760, 0, 430], [1.4, -10, 560, -10, 330], [3.4, -10, 600, -10, 340], [4.4, 0, 760, 0, 430], [5.2, 0, 820, 0, 470], [7.4, 0, 700, 0, 420], [8.3, 0, 760, 0, 460], [10.2, 70, 760, 60, 450], [12, 40, 780, 40, 450], [15.2, -150, 760, -150, 430],
  ],
  jolts: [[T.crack, 0.25, 3], [T.crack + 0.4, 0.25, 4], [T.drop, 0.6, 10], [T.rise, 0.5, 9]],
  flashes: [],
  ground(_S, g) {
    const q = g.createLinearGradient(0, -110, 0, 230); q.addColorStop(0, '#e6f6ff'); q.addColorStop(0.25, '#a8d3f0'); q.addColorStop(1, '#4b82ba'); g.fillStyle = q
    const R = rng(14); g.beginPath(); g.moveTo(-800, 360); g.lineTo(-800, -102); for (let x = -800; x <= 900; x += 50) g.lineTo(x, -101 - R() * 5); g.lineTo(900, 360); g.fill()
    // the lake: polished ice, streaks of sky, old cracks, snow drifted round its edges
    g.fillStyle = 'rgba(30,96,160,.3)'; g.beginPath(); g.ellipse(0, 40, 640, 126, 0, 0, TAU); g.fill()
    for (let i = 0; i < 60; i++) { const y = -60 + R() * 230, s = 0.5 + (y + 110) / 150; g.fillStyle = R() < 0.6 ? 'rgba(255,255,255,.22)' : 'rgba(20,70,130,.16)'; g.beginPath(); g.ellipse(-620 + R() * 1240, y, (30 + R() * 90) * s, 1.8 * s, 0, 0, TAU); g.fill() }
    g.strokeStyle = 'rgba(240,250,255,.55)'; g.lineWidth = 1.8; for (let i = 0; i < 9; i++) { let x = -560 + R() * 1120, y = -30 + R() * 150; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 5; j++) { x += (R() - 0.4) * 80; y += (R() - 0.5) * 22; g.lineTo(x, y) } g.stroke() }
    g.fillStyle = 'rgba(244,251,255,.92)'; for (let i = 0; i < 46; i++) { const a = i / 46 * TAU; g.beginPath(); g.ellipse(Math.cos(a) * (650 + R() * 40), 40 + Math.sin(a) * (128 + R() * 12), 60 + R() * 50, 9 + R() * 8, 0, 0, TAU); g.fill() }
    for (const [x, y, s, n] of [[-420, -48, 44, 3], [-352, -54, 26, 5], [330, -58, 34, 7], [470, -44, 52, 8], [-560, 80, 60, 9]]) crystals(g, x, y, s, n)
  },
  stage(S, g, t) {
    const wet = at(t, T.up2, T.drop), open = t >= T.drop
    if (!open) {
      // the ice sweats: a dark wet patch, wider and wider
      const r = HOLE.r * (0.25 + 0.75 * wet); if (t > T.up1) { g.fillStyle = `rgba(16,60,110,${0.42 * at(t, T.up1, T.crack)})`; g.beginPath(); g.ellipse(HOLE.x, HOLE.y, r, r * HOLE.f, 0, 0, TAU); g.fill(); g.strokeStyle = `rgba(236,250,255,${0.6 * at(t, T.up1, T.crack)})`; g.lineWidth = 2.5; g.stroke() }
      cracks(g, t); camp(S, g, t, 0)
    } else if (t < T.rise) water(S, g, t)
    else { if (t < 15.3) lid(g, 1, 1 - 0.0 * t); block(S, g, t) }
    visitor(g, t)
    // steam off the wet ice, and off the hole
    if (t > T.up2 && t < T.freeze + 1) for (let i = 0; i < 9; i++) { const q = (t * 0.55 + i * 0.27) % 1, a = Math.min(at(t, T.up2, T.crack), 1 - at(t, T.freeze, T.freeze + 1)); g.fillStyle = `rgba(240,250,255,${0.3 * a * (1 - q)})`; g.beginPath(); g.arc(-170 + ((i * 97) % 340) + q * 20, 10 - q * 130, 14 + q * 26, 0, TAU); g.fill() }
    snow(g, t)
  },
}

/** The camp: the tank parked at the back, the men round the heater, and the ice giving under them (tip). */
function camp(S: Stage, g: G, t: number, _tip: number) {
  const give = 5 * ease(at(t, T.crack, T.crack + 0.15)) + 7 * ease(at(t, T.crack + 0.4, T.crack + 0.55))
  g.save(); g.translate(0, give); g.rotate(-0.012 * ease(at(t, T.crack, T.crack + 0.15)) + 0.03 * ease(at(t, T.crack + 0.4, T.crack + 0.55)))
  S.shadow(g, 6, -24, 88); S.tank(g, 6, -28, 0.12, 0.12)
  // shivering, until it warms up
  const cold = t < T.up1 ? 1 : t < T.up2 ? 0.45 : 0, look = t > T.crack + 0.1
  const reach = ease(at(t, T.up1 - 0.4, T.up1 - 0.1)) * (1 - at(t, T.up1 + 0.1, T.up1 + 0.4)) + ease(at(t, T.up2 - 0.4, T.up2 - 0.1)) * (1 - at(t, T.up2 + 0.1, T.up2 + 0.4))
  MEN.slice(0, 2).forEach((m, i) => S.man(g, m.x + Math.sin(t * 46 + i * 2) * 1.1 * cold, m.y, m.kind, m.flip, look ? 'front' : 'side'))
  heater(g, HEAT.x, HEAT.y, t < T.up1 ? 0.25 : t < T.up2 ? 0.6 : 1, t)
  MEN.slice(2).forEach((m, i) => S.man(g, m.x + (i ? 0 : 20 * reach) + Math.sin(t * 46 + 4 + i * 2) * 1.1 * cold, m.y, m.kind, m.flip, look ? 'front' : 'side'))
  g.restore()
}
/** A field heater: a box on feet with a glowing grille and a dial on top. */
function heater(g: G, x: number, y: number, hot: number, t: number) {
  if (hot > 0.3) glow(g, x, y - 24, 60 + 110 * hot, '255,130,50', 0.35 + 0.3 * hot)
  g.fillStyle = '#1b2530'; g.fillRect(x - 24, y - 6, 8, 9); g.fillRect(x + 16, y - 6, 8, 9)
  g.fillStyle = '#aeb9c1'; g.strokeStyle = '#1b2530'; g.lineWidth = 4; g.beginPath(); g.roundRect(x - 29, y - 48, 58, 44, 6); g.fill(); g.stroke()
  g.fillStyle = '#22161a'; g.fillRect(x - 22, y - 38, 44, 28)
  const f = 0.88 + Math.sin(t * 31) * 0.12 * hot
  for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(255,${Math.round(90 + 130 * hot * f)},${Math.round(30 + 110 * hot * f)},${0.45 + 0.55 * hot})`; g.fillRect(x - 20, y - 36 + i * 7, 40, 4) }
  const d = hot < 0.3 ? -2.3 : hot < 0.7 ? -1.2 : 0.2; g.fillStyle = '#2f6fb0'; g.beginPath(); g.arc(x, y - 54, 8, 0, TAU); g.fill(); g.lineWidth = 3; g.stroke(); g.strokeStyle = '#eafaff'; g.beginPath(); g.moveTo(x, y - 54); g.lineTo(x + Math.cos(d) * 7, y - 54 + Math.sin(d) * 7); g.stroke()
}
function cracks(g: G, t: number) {
  const p = at(t, T.crack, T.drop - 0.1); if (p <= 0) return
  g.lineJoin = 'round'
  for (let i = 0; i < 11; i++) {
    const R = rng(90 + i * 7), a = i / 11 * TAU + R() * 0.3, n = Math.ceil(6 * Math.min(1, p * 1.5)); let d = 26
    g.beginPath(); g.moveTo(HOLE.x + Math.cos(a) * d, HOLE.y + Math.sin(a) * d * HOLE.f)
    for (let j = 0; j < n; j++) { d += 34; const b = a + (R() - 0.5) * 0.34; g.lineTo(HOLE.x + Math.cos(b) * d, HOLE.y + Math.sin(b) * d * HOLE.f) }
    g.strokeStyle = '#123a68'; g.lineWidth = 4.5; g.stroke(); g.strokeStyle = 'rgba(240,252,255,.9)'; g.lineWidth = 1.5; g.stroke()
  }
}
/** The outline of the hole, ragged. */
function rim(g: G, k = 1) { const R = rng(55); g.beginPath(); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, d = HOLE.r * (0.9 + R() * 0.16) * k; g.lineTo(HOLE.x + Math.cos(a) * d, HOLE.y + Math.sin(a) * d * HOLE.f) } g.closePath() }
/** The hole, the camp going down in it, and the ice closing over the lot. */
function water(S: Stage, g: G, t: number) {
  const s = t - T.drop
  rim(g, 1.03); g.fillStyle = '#e9f8ff'; g.fill(); rim(g); const q = g.createLinearGradient(0, HOLE.y - 44, 0, HOLE.y + 44); q.addColorStop(0, '#0c2f5a'); q.addColorStop(1, '#1c5f98'); g.fillStyle = q; g.fill()
  // everything above the near edge of the water shows as it goes under
  const down = 230 * at(s, 0, 0.75) ** 1.5
  if (down < 230) {
    g.save(); g.beginPath(); g.moveTo(-600, -700); g.lineTo(600, -700); g.lineTo(600, HOLE.y); g.lineTo(HOLE.x + HOLE.r, HOLE.y); g.ellipse(HOLE.x, HOLE.y, HOLE.r, HOLE.r * HOLE.f, 0, 0, Math.PI); g.lineTo(-600, HOLE.y); g.closePath(); g.clip()
    g.translate(0, down); g.rotate(0.05 + s * 0.1); S.tank(g, 6, -28, 0.12, 0.12)
    MEN.forEach((m, i) => S.tumble(g, m.x, m.y - 36 - 70 * Math.sin(Math.PI * at(s, 0, 0.6)), m.kind, (i % 2 ? 1 : -1) * s * 1.5, m.flip)); g.restore()
  }
  // floes left bobbing
  for (const [x, y, w, a] of [[-140, 6, 46, 0.1], [118, 0, 54, -0.08], [-30, 36, 62, 0.05], [150, 28, 30, 0.2], [-172, 24, 26, -0.1]]) { const b = Math.sin(t * 3 + x) * 2; g.save(); g.translate(x, y + b); g.rotate(a); g.fillStyle = '#4b8cc4'; g.beginPath(); g.ellipse(0, 5, w, 9, 0, 0, TAU); g.fill(); g.fillStyle = '#e4f5ff'; g.beginPath(); g.ellipse(0, 0, w, 9, 0, 0, TAU); g.fill(); g.restore() }
  S.splash(g, 0, HOLE.y + 6, 150, s - 0.1, 3); S.splash(g, -90, HOLE.y + 10, 90, s - 0.2, 4); S.splash(g, 90, HOLE.y + 10, 90, s - 0.28, 5)
  // three bubbles, the last of them late
  for (const [x, t0] of [[-20, 6.0], [14, 6.3], [2, 7.0]]) { const b = at(t, t0, t0 + 0.4); if (b > 0 && b < 1) { g.strokeStyle = `rgba(230,248,255,${1 - b})`; g.lineWidth = 3; g.beginPath(); g.ellipse(x, HOLE.y + 6, 6 + b * 16, 3 + b * 5, 0, 0, TAU); g.stroke() } }
  lid(g, ease(at(t, T.freeze, T.frozen)), 1)
}
/** New ice, growing in from the edges. */
function lid(g: G, p: number, a: number) {
  if (p <= 0) return
  g.save(); g.globalAlpha = a; rim(g); if (p < 1) { const k = 1 - p; const R = rng(5); g.moveTo(HOLE.x + HOLE.r * k, HOLE.y); for (let i = 40; i >= 0; i--) { const b = i / 40 * TAU, d = HOLE.r * k * (0.8 + R() * 0.3); g.lineTo(HOLE.x + Math.cos(b) * d, HOLE.y + Math.sin(b) * d * HOLE.f) } }
  const q = g.createLinearGradient(0, HOLE.y - 44, 0, HOLE.y + 44); q.addColorStop(0, '#d9f0fd'); q.addColorStop(1, '#8cc2e6'); g.fillStyle = q; g.fill('evenodd'); g.strokeStyle = 'rgba(250,254,255,.9)'; g.lineWidth = 2.5; g.stroke(); g.restore()
}
/** Up it comes: one block of ice, squad included. */
function block(S: Stage, g: G, t: number) {
  const s = t - T.rise, hop = at(s, 0, 0.75), up = 1 - (1 - at(s, 0, 0.3)) ** 2, slide = at(t, T.push, 15.2), x = -430 * slide ** 1.35, y = hop < 1 ? mix(120, 0, up) - 46 * Math.sin(Math.PI * clamp((s - 0.12) / 0.6)) : 0
  const { w, h } = BLOCK, foot = 30, d = 34
  // where it broke through
  g.fillStyle = '#123a68'; g.beginPath(); g.ellipse(0, foot - 4, w * 0.56, 24, 0, 0, TAU); g.fill(); g.fillStyle = `rgba(217,240,253,${at(t, T.rise + 0.8, T.push)})`; g.fill()
  if (slide > 0) { g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3; for (const dx of [-w / 2 + 8, w / 2 - 8]) { g.beginPath(); g.moveTo(dx, foot - 2); g.lineTo(x + dx, foot - 2); g.stroke() } }
  g.fillStyle = 'rgba(14,50,92,.35)'; g.beginPath(); g.ellipse(x + 8, foot, w * 0.6, 13, 0, 0, TAU); g.fill()
  g.save(); g.beginPath(); g.rect(-1400, -900, 2800, 900 + foot + 8); g.clip(); g.translate(x, foot + y)
  // back of the block, the squad as it went in, then the front over them
  g.fillStyle = 'rgba(96,170,220,.75)'; g.beginPath(); g.moveTo(-w / 2, 0); g.lineTo(-w / 2 + d, -h - 26); g.lineTo(w / 2 + d * 0.6, -h - 26); g.lineTo(w / 2 + d * 0.6, -20); g.lineTo(w / 2, 0); g.closePath(); g.fill()
  S.tank(g, 8, -92, 0.35, -0.35, 0, 0, 2.7)
  S.tumble(g, -84, -60, 'rifle', -0.35); S.tumble(g, 82, -66, 'mg', 0.4, true); S.tumble(g, -28, -46, 'engineer', 0.12); S.tumble(g, 34, -56, 'bazooka', -0.7, true)
  heater(g, 4, -122, 0.1, 0)
  const q = g.createLinearGradient(-w / 2, -h, w / 2, 0); q.addColorStop(0, 'rgba(214,242,255,.5)'); q.addColorStop(0.5, 'rgba(120,196,238,.34)'); q.addColorStop(1, 'rgba(60,140,200,.5)')
  g.lineJoin = 'round'; g.strokeStyle = 'rgba(244,252,255,.95)'; g.lineWidth = 4
  g.fillStyle = q; g.beginPath(); g.rect(-w / 2, -h, w, h); g.fill(); g.stroke()
  g.fillStyle = 'rgba(236,250,255,.62)'; g.beginPath(); g.moveTo(-w / 2, -h); g.lineTo(-w / 2 + d, -h - 26); g.lineTo(w / 2 + d * 0.6, -h - 26); g.lineTo(w / 2, -h); g.closePath(); g.fill(); g.stroke()
  g.fillStyle = 'rgba(50,120,184,.5)'; g.beginPath(); g.moveTo(w / 2, -h); g.lineTo(w / 2 + d * 0.6, -h - 26); g.lineTo(w / 2 + d * 0.6, -20); g.lineTo(w / 2, 0); g.closePath(); g.fill(); g.stroke()
  g.fillStyle = 'rgba(255,255,255,.55)'; for (const [a, b] of [[-104, 26], [-66, 9]]) { g.beginPath(); g.moveTo(a, -h + 10); g.lineTo(a + b, -h + 10); g.lineTo(a + b - 62, -34); g.lineTo(a - 62 < -w / 2 + 6 ? -w / 2 + 6 : a - 62, -34); g.closePath(); g.fill() }
  g.restore()
  S.puff(g, 0, foot, 130, at(s, 0, 1.2), 31); S.chips(g, 0, foot - 10, s, 16, 300, '#e9f8ff', 32)
}
/** A machine comes to look, thinks, and gives it a push. */
function visitor(g: G, t: number) {
  if (t < T.visit) return
  const go = -430 * at(t, T.push, 15.2) ** 1.35, x = mix(620, 196, ease(at(t, T.visit, T.visit + 2.2))) + go, y = 36
  g.fillStyle = 'rgba(14,50,92,.35)'; g.beginPath(); g.ellipse(x - 6, y + 1, 29, 7, 0, 0, TAU); g.fill()
  put(g, x, y, K * 1.12, true, () => foe('rifle'), t > T.push ? -0.1 : 0); F.sunFrom('right')
}
function snow(g: G, t: number) { const R = rng(71); for (let i = 0; i < 70; i++) { const v = 40 + R() * 60, x = ((R() * 1200 - t * v * 0.7) % 1200 + 1200) % 1200 - 600, y = (R() * 700 + t * v) % 700 - 480; g.fillStyle = `rgba(244,251,255,${0.35 + R() * 0.5})`; g.beginPath(); g.arc(x, y, 1.2 + R() * 2.4, 0, TAU); g.fill() } }
