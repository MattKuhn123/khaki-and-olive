// Draws a pack's own support powers (src/sim/power-styles.ts): the scan's opening ring, the shield dome,
// pods and beams from orbit, the EMP pulse and the guard turret. Everything is in map pixels.
import { POWERS } from '../data/powers'
import { POWER_STYLES } from '../data/power-styles'
import { STATS } from '../data/stats'
import type { Dome, Emp, Sweep, Turret } from '../sim/power-styles'
import type { Uav } from '../sim/types'

type G = CanvasRenderingContext2D
type P2 = [number, number]
const TAU = Math.PI * 2, INK = '#0d1318', PALE = '#dff6ff'
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const rgba = (hex: string, a: number) => { const n = parseInt(hex.slice(1, 7), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})` }
/** The same "random" numbers every frame for one spot, so a drawing doesn't boil. */
function dice(seed: number) { let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1; return (a: number, b: number) => { s = (s * 16807) % 2147483647; return a + (s / 2147483647) * (b - a) } }

function glow(g: G, x: number, y: number, r: number, c: string, a = 1) {
  if (r <= 0 || a <= 0) return
  const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, 'rgba(0,0,0,0)')
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, a); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.restore()
}
function ring(g: G, x: number, y: number, r: number, c: string, w: number, a = 1, dash?: number[]) {
  if (r <= 0) return
  g.save(); g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = w; if (dash) g.setLineDash(dash); g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.restore()
}
function poly(g: G, pts: P2[], fill: string, lw = 1.3) {
  g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fillStyle = fill; g.fill()
  if (lw) { g.strokeStyle = INK; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke() }
}
function streak(g: G, x0: number, y0: number, x1: number, y1: number, c: string, w: number) {
  g.lineCap = 'round'; g.strokeStyle = rgba(c, 0.3); g.lineWidth = w * 3.6; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = c; g.lineWidth = w; g.stroke()
}
function zap(g: G, R: (a: number, b: number) => number, x0: number, y0: number, x1: number, y1: number, amp: number, c: string, w = 1.1) {
  const n = 6; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x0, y0)
  for (let i = 1; i < n; i++) { const t = i / n; g.lineTo(x0 + (x1 - x0) * t + R(-amp, amp), y0 + (y1 - y0) * t + R(-amp, amp)) }
  g.lineTo(x1, y1); g.strokeStyle = rgba(c, 0.35); g.lineWidth = w * 4; g.stroke(); g.strokeStyle = PALE; g.lineWidth = w; g.stroke()
}
const groundShadow = (g: G, x: number, y: number, rx: number, ry: number, a = 0.35) => { g.fillStyle = `rgba(30,12,20,${a})`; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill() }

/** Broken ground under something that came down hard. */
function crater(g: G, x: number, y: number, r: number) {
  const R = dice(x * 31 + y * 17)
  g.fillStyle = 'rgba(40,16,20,.45)'; g.beginPath(); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, d = r * R(0.85, 1.15); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7) } g.fill()
}
/** A drop pod standing at (x, y). open: its hatch is down and lit in `tint`. */
export function drawPod(g: G, x: number, y: number, k: number, open: boolean, tint: string) {
  g.save(); g.translate(x, y); g.scale(k, k)
  if (open) { poly(g, [[-11, -4], [-24, 3], [-20, 8], [-8, 1]], '#9fb0bc'); poly(g, [[11, -4], [24, 3], [20, 8], [8, 1]], '#7d8e9b') }
  poly(g, [[-12, 0], [-15, 5], [-9, 5], [-7, 0]], '#5a6a76'); poly(g, [[12, 0], [15, 5], [9, 5], [7, 0]], '#4c5a65')
  poly(g, [[-12, 0], [-12, -25], [-6, -35], [6, -35], [12, -25], [12, 0], [6, 4], [-6, 4]], '#e4ecf0', 1.6)
  poly(g, [[4, 4], [4, -35], [6, -35], [12, -25], [12, 0], [6, 4]], '#a9b9c4', 0)
  if (open) { poly(g, [[-8, 1], [-8, -22], [8, -22], [8, 1]], '#16222c'); poly(g, [[-5, -3], [-5, -18], [5, -18], [5, -3]], tint, 0) }
  else { poly(g, [[-7, -8], [-7, -20], [7, -20], [7, -8]], '#1d2c38', 1); poly(g, [[-5, -12], [-5, -16], [5, -16], [5, -12]], tint, 0) }
  poly(g, [[-12, -25], [12, -25], [12, -28], [10, -28], [-10, -28]], '#3f7fb8', 0.8); g.restore()
}
/** What a pod leaves on the ground for good. */
export function drawPodDecal(g: G, x: number, y: number, supply: boolean) {
  crater(g, x, y + 3, supply ? 24 : 16); groundShadow(g, x + (supply ? 20 : 13), y + 3, supply ? 26 : 17, supply ? 8 : 5)
  drawPod(g, x, y, supply ? 1.2 : 0.8, true, supply ? '#7dffc8' : POWERS.para.color)
}
/** A pod on its way down: f runs 0 to 1. Its shadow tightens on the spot while it burns in from the top of the sky. */
export function drawPodFall(g: G, x: number, y: number, f: number, k: number, tint: string) {
  const z = (1 - f) * (1 - f) * 460
  ring(g, x, y, 17 * k, PALE, 1.4, 0.4 + 0.5 * f, [5, 4]); groundShadow(g, x, y, 14 * k * f, 7 * k * f, 0.5 * f)
  if (f < 0.35) return
  const top = y - z - 30 * k, len = 130 * k
  g.save(); g.globalCompositeOperation = 'lighter'; const q = g.createLinearGradient(0, top, 0, top - len); q.addColorStop(0, 'rgba(255,190,110,.95)'); q.addColorStop(0.35, 'rgba(255,110,60,.5)'); q.addColorStop(1, 'rgba(255,90,50,0)')
  g.fillStyle = q; g.beginPath(); g.moveTo(x - 12 * k, top + 6); g.lineTo(x - 4 * k, top - len); g.lineTo(x + 4 * k, top - len); g.lineTo(x + 12 * k, top + 6); g.fill(); g.restore()
  drawPod(g, x, y - z, k, false, tint); glow(g, x, y - z + 5, 26 * k, '#ffb070', 0.9)
}
/** A beam from orbit standing on (x, y), `w` wide at its foot, `a` bright. lean: how far its far end sits to the side. */
export function drawBeamDown(g: G, x: number, y: number, w: number, a: number, col: string, lean = 0) {
  const top = y - 1400, l = lean * 6
  g.save(); g.globalCompositeOperation = 'lighter'
  for (const [k, o, c] of [[3.2, 0.16, col], [1.8, 0.3, col], [1, 0.75, '#9be4ff'], [0.42, 1, '#ffffff']] as [number, number, string][]) {
    if (k <= 1) g.globalCompositeOperation = 'source-over' // the core stays bright on any ground
    g.globalAlpha = o * a; g.fillStyle = c; g.beginPath(); g.moveTo(x - (w * k) / 2, y); g.lineTo(x + l - w * k * 0.4, top); g.lineTo(x + l + w * k * 0.4, top); g.lineTo(x + (w * k) / 2, y); g.arc(x, y, (w * k) / 2, 0, Math.PI); g.fill()
  }
  g.restore(); glow(g, x, y, w * 4.2, '#7fd8ff', 0.9 * a); glow(g, x, y, w * 1.8, '#ffffff', 0.9 * a)
}
/** Sparks thrown up from a beam's foot. */
function sparks(g: G, x: number, y: number, n: number, near: number, far: number, seed: number) {
  const R = dice(seed); g.save()
  for (let i = 0; i < n; i++) { const q = R(Math.PI * 0.95, Math.PI * 2.05), d = R(near, far); streak(g, x + Math.cos(q) * d * 0.6, y + Math.sin(q) * d * 0.6, x + Math.cos(q) * d, y + Math.sin(q) * d, '#ffd08a', 0.8) }
  g.restore()
}

/** The orbital scan: a ring opening out from the mark with a line sweeping round inside it. */
export function drawScan(g: G, u: Uav, r: number, t: number, sc: number) {
  const col = POWERS.uav.ring!, left = u.until - t, a = left < 3 ? 0.5 + 0.5 * Math.sin(t * 12) : 1, w = 1 / Math.min(1, sc), turn = (t - u.t0) * 1.7
  if (r < 2) return
  g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = col
  for (let i = 0; i < 14; i++) { g.globalAlpha = 0.02 * (14 - i) * a; g.beginPath(); g.moveTo(u.x, u.y); g.arc(u.x, u.y, r, turn - (i + 1) * 0.07, turn - i * 0.07); g.closePath(); g.fill() }
  g.restore()
  ring(g, u.x, u.y, r / 3, col, w, 0.25 * a); ring(g, u.x, u.y, (r * 2) / 3, col, w, 0.3 * a); ring(g, u.x, u.y, r, col, 7 * w, 0.2 * a); ring(g, u.x, u.y, r, PALE, 1.8 * w, 0.85 * a)
  g.save(); g.strokeStyle = col; g.globalAlpha = 0.7 * a; g.lineWidth = 1.2 * w; g.beginPath()
  for (let i = 0; i < 48; i++) { const q = (i / 48) * TAU, l = (i % 4 ? 5 : 12) * w; g.moveTo(u.x + Math.cos(q) * r, u.y + Math.sin(q) * r); g.lineTo(u.x + Math.cos(q) * (r - l), u.y + Math.sin(q) * (r - l)) } g.stroke(); g.restore()
}
/** Red corner brackets round an enemy the scan has found. */
export function drawBracket(g: G, x: number, y: number, s: number, h: number, sc: number) {
  const k = Math.min(6, s * 0.6); g.strokeStyle = POWERS.uav.color; g.lineWidth = 1.5 / Math.min(1, sc); g.beginPath()
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(x + a * s, y + b * (h - k)); g.lineTo(x + a * s, y + b * h); g.lineTo(x + a * (s - k), y + b * h) } g.stroke()
}
/** The shield dome, drawn over the men inside it. */
export function drawDome(g: G, d: Dome, t: number) {
  const up = clamp((t - (d.t0 - STATS.powers.smoke.fadeIn)) / STATS.powers.smoke.fadeIn, 0, 1), left = d.until - t
  const r = d.r * (0.2 + 0.8 * up * (2 - up)), a = left < 3 ? 0.55 + 0.45 * Math.sin(t * 14) : up, col = POWERS.smoke.color, { x, y } = d
  g.save(); g.globalAlpha = a; g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip()
  const q = g.createRadialGradient(x - r * 0.23, y - r * 0.33, r * 0.1, x, y, r); q.addColorStop(0, rgba(col, 0.04)); q.addColorStop(0.7, rgba(col, 0.15)); q.addColorStop(1, rgba(col, 0.55)); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2)
  const s = 11, n = Math.ceil(r / (s * 1.5)); g.strokeStyle = 'rgba(200,240,255,.3)'; g.lineWidth = 0.8
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
    const cx = x + (i + (j & 1) / 2) * s * 1.73, cy = y + j * s * 1.5, e = Math.hypot(cx - x, cy - y); if (e < r * 0.45 || e > r + s) continue
    g.globalAlpha = a * Math.min(1, (e / r - 0.4) * 1.6); g.beginPath(); for (let k = 0; k < 6; k++) { const v = (k / 6) * TAU + Math.PI / 6; g.lineTo(cx + Math.cos(v) * s, cy + Math.sin(v) * s) } g.closePath(); g.stroke()
  }
  g.restore()
  ring(g, x, y, r, col, 8, 0.22 * a); ring(g, x, y, r, PALE, 2, 0.9 * a)
  g.save(); g.globalAlpha = a; g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, r * 0.88, Math.PI * 1.1, Math.PI * 1.42); g.stroke(); g.restore()
}
/** Where a shot just hit a shield. f runs 1 to 0. */
export function drawBlock(g: G, x: number, y: number, f: number) { glow(g, x, y, 16, '#ff9a80', 0.9 * f); ring(g, x, y, 4 + 10 * (1 - f), '#ffd9cf', 1.2, 0.8 * f) }

/** The beam sweep: a target line while it charges, then the beam and the ground glowing behind it. */
export function drawSweepBeam(g: G, s: Sweep, t: number) {
  const S = POWER_STYLES.air; if (S?.as !== 'sweep') return
  const col = POWERS.air.color, dx = s.x1 - s.x0, dy = s.y1 - s.y0, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L
  g.save(); g.setLineDash([8, 7]); g.strokeStyle = PALE; g.globalAlpha = 0.85; g.lineWidth = 1.8; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x1, s.y1); g.stroke(); g.restore()
  poly(g, [[s.x1 + ux * 14, s.y1 + uy * 14], [s.x1 - uy * 7, s.y1 + ux * 7], [s.x1 + uy * 7, s.y1 - ux * 7]], PALE, 1)
  if (t < s.start) { const f = clamp((t - s.t0) / Math.max(0.01, s.start - s.t0), 0, 1); drawBeamDown(g, s.x0, s.y0, 1.2 + 2 * f, 0.3 + 0.4 * f, col); ring(g, s.x0, s.y0, S.width * (2 - f), PALE, 1.6, 0.8); return }
  const far = Math.hypot(s.x - s.x0, s.y - s.y0), R = dice(s.x0 + s.y0)
  for (let d = Math.max(0, far - 190); d < far; d += 9) { const k = 1 - (far - d) / 190; glow(g, s.x0 + ux * d + R(-4, 4), s.y0 + uy * d + R(-4, 4), 12 + 11 * k, k > 0.6 ? '#ffb060' : '#e0502a', 0.75 * k) }
  drawBeamDown(g, s.x, s.y, S.width * 0.8 + 2 * Math.sin(t * 40), 1, col, 30); sparks(g, s.x, s.y, 16, 24, 58, t * 30)
}
/** One beam of an orbital strike: a thin aiming line, then (f from 1 to 0) the hit. */
export function drawStrikeAim(g: G, x: number, y: number, f: number) { ring(g, x, y, 22 - 12 * f, PALE, 1.4, 0.4 + 0.5 * f); drawBeamDown(g, x, y, 0.8 + f, 0.15 + 0.35 * f, POWERS.arty.ring!) }
export function drawStrike(g: G, x: number, y: number, f: number) { const w = POWER_STYLES.arty?.as === 'beams' ? POWER_STYLES.arty.width : 0; drawBeamDown(g, x, y, w * (0.35 + 0.65 * f), Math.min(1, f * 1.6), POWERS.arty.ring!); if (f > 0.4) sparks(g, x, y, 10, 16, 42, x + y) }

/** The EMP: a ring that draws in while it charges, then a pulse bursting out. */
export function drawEmp(g: G, e: Emp, t: number) {
  const col = POWERS.napalm.color
  if (t < e.at) { const f = clamp((t - e.t0) / Math.max(0.01, e.at - e.t0), 0, 1); ring(g, e.x, e.y, e.r, PALE, 1.8, 0.8, [9, 7]); ring(g, e.x, e.y, e.r * (1 - f), col, 3, 0.8); glow(g, e.x, e.y, 10 + 24 * f, '#bfe6ff', f); return }
  const f = clamp(t - e.at, 0, 1), r = e.r * Math.min(1, f * 5), a = 1 - f, R = dice(Math.floor(t * 24) + e.x)
  g.save(); g.globalAlpha = a; const q = g.createRadialGradient(e.x, e.y, r * 0.3, e.x, e.y, r + 1); q.addColorStop(0, rgba(col, 0.05)); q.addColorStop(1, rgba(col, 0.38)); g.fillStyle = q; g.beginPath(); g.arc(e.x, e.y, r, 0, TAU); g.fill()
  for (let i = 0; i < 9; i++) { const v = (i / 9) * TAU + R(0, 0.4); zap(g, R, e.x + Math.cos(v) * r, e.y + Math.sin(v) * r, e.x + Math.cos(v + 0.5) * r, e.y + Math.sin(v + 0.5) * r, 5, col, 1) } g.restore()
  ring(g, e.x, e.y, r, col, 9, 0.3 * a); ring(g, e.x, e.y, r, '#ffffff', 2, 0.95 * a); glow(g, e.x, e.y, 40 * a, '#bfe6ff', a)
}
/** Sparks crawling over a frozen enemy; they thin out as it wakes. */
export function drawFrozen(g: G, x: number, y: number, big: boolean, left: number, t: number) {
  const s = big ? 24 : 9, col = POWERS.napalm.color, R = dice(Math.floor(t * 14) * 7 + x * 3)
  g.save(); g.globalAlpha = clamp(left / 1.2, 0.25, 1); glow(g, x, y, s * 1.9, col, 0.35)
  zap(g, R, x - s, y + s, x + s * 0.7, y - s, 3, col, 0.9); if (big || R(0, 1) < 0.6) zap(g, R, x + s, y + s * 0.8, x - s * 0.6, y - s * 1.1, 3, col, 0.9); g.restore()
}
/** The guard turret: falling, then standing with its guns on its target. */
export function drawTurret(g: G, T: Turret, t: number) {
  const { x, y } = T
  if (!T.down) { drawPodFall(g, x, y, clamp((t - T.t0) / (T.land - T.t0), 0, 1), 1, POWERS.heli.color); return }
  const c = Math.cos(T.face), s = Math.sin(T.face), col = POWERS.heli.color, left = T.until - t, dim = left < 4 && Math.sin(t * 12) < 0, kick = t - T.lastShot < 0.06 ? 3 : 0
  groundShadow(g, x + 14, y + 7, 26, 8)
  for (const [a, b] of [[-23, 8], [23, 8], [0, 14]]) poly(g, [[x - 4, y - 2], [x + 4, y - 2], [x + a + 4, y + b], [x + a - 4, y + b]], '#8fa1ae', 1.3)
  const guns = () => { for (const o of [-4.5, 4.5]) { const gx = x - s * o, gy = y - 21 + c * o * 0.8, l = 32 - kick; g.lineCap = 'butt'; g.strokeStyle = INK; g.lineWidth = 6.4; g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx + c * l, gy + s * l * 0.85); g.stroke(); g.strokeStyle = '#43535f'; g.lineWidth = 3.8; g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx + c * (l - 1.3), gy + s * (l - 1.3) * 0.85); g.stroke() } }
  if (s < 0) guns()
  poly(g, [[x - 11, y + 1], [x - 9, y - 12], [x + 9, y - 12], [x + 11, y + 1], [x, y + 7]], '#c9d5dc', 1.4); poly(g, [[x - 5, y - 1], [x - 4, y - 8], [x + 4, y - 8], [x + 5, y - 1]], dim ? '#2a3a46' : col, 0.8)
  poly(g, [[x - 14, y - 12], [x - 16, y - 23], [x - 8, y - 31], [x + 8, y - 31], [x + 16, y - 23], [x + 14, y - 12]], '#eef4f7', 1.6); poly(g, [[x - 14, y - 12], [x - 15, y - 17], [x + 15, y - 17], [x + 14, y - 12]], '#a9b9c4', 0)
  if (s >= 0) guns()
  poly(g, [[x + c * 8 - 5, y - 25 + s * 3], [x + c * 8 + 5, y - 25 + s * 3], [x + c * 8 + 4, y - 21 + s * 3], [x + c * 8 - 4, y - 21 + s * 3]], dim ? '#2a3a46' : col, 0.9)
}
/** The ground a turret covers. */
export const drawTurretReach = (g: G, T: Turret, sc: number) => ring(g, T.x, T.y, POWER_STYLES.heli!.range, POWERS.heli.color, 1.6 / Math.min(1, sc), 0.45, [8, 7])
/** The muzzle a turret's shot leaves from. */
export const turretMuzzle = (x: number, y: number, x2: number, y2: number) => { const a = Math.atan2(y2 - y, x2 - x); return { x: x + Math.cos(a) * 34, y: y - 21 + Math.sin(a) * 29 } }

/** A stone (or a burning pot of pitch) from off the map: f runs from 0, just thrown, to 1, down. */
export function drawThrown(g: G, from: { x: number; y: number }, to: { x: number; y: number }, f: number, fire: boolean, r: number, arc = 260) {
  const at = (q: number) => ({ x: from.x + (to.x - from.x) * q, y: from.y + (to.y - from.y) * q - Math.sin(Math.PI * q) * arc }), p = at(f)
  g.save(); g.fillStyle = `rgba(20,16,8,${0.12 + 0.3 * f})`; g.beginPath(); g.ellipse(from.x + (to.x - from.x) * f, from.y + (to.y - from.y) * f, r * (1.5 - 0.5 * f), r * 0.6, 0, 0, TAU); g.fill()
  if (fire) for (let i = 6; i > 0; i--) { const q = at(Math.max(0, f - i * 0.018)); g.fillStyle = i > 3 ? 'rgba(70,58,50,.35)' : 'rgba(240,130,40,.6)'; g.beginPath(); g.arc(q.x, q.y, r * (1.1 - i * 0.1), 0, TAU); g.fill() }
  g.translate(p.x, p.y); g.rotate(f * 9)
  const n = 7, pts: P2[] = Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, k = r * (i % 2 ? 0.86 : 1.06); return [Math.cos(a) * k, Math.sin(a) * k] })
  poly(g, pts, fire ? '#4a3020' : '#8d8778', 1.6); g.fillStyle = fire ? '#f0a030' : 'rgba(255,245,220,.35)'; g.beginPath(); g.arc(-r * 0.3, -r * 0.35, r * 0.4, 0, TAU); g.fill(); g.restore()
}
