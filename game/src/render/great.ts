// The king's great trebuchet, and what it throws. (It is a mousetrap with a wooden spoon tied to its bar, and glass marbles.
// Nobody in the game ever says so.) Map units, drawn live: GREAT in a pack's sculpts.ts.
import type { GreatView } from '../missions/great'

type G = CanvasRenderingContext2D
type P2 = [number, number]
const INK = '#24140a', TAU = Math.PI * 2
const poly = (g: G, l: P2[], c: string, w = 1.6) => { g.beginPath(); l.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = c; g.fill(); if (w) { g.strokeStyle = INK; g.lineWidth = w; g.stroke() } }
/** A bent wire: dark line, bright line, a thin shine. */
function wire(g: G, l: P2[], w: number, c = '#b9c0c6') {
  g.lineJoin = 'round'; g.lineCap = 'round'
  for (const [k, s, d] of [[w + 2.6, INK, 0], [w, c, 0], [w * 0.3, '#f2f6f8', -w * 0.22]] as const) { g.strokeStyle = s; g.lineWidth = k; g.beginPath(); l.forEach(([x, y], i) => (i ? g.lineTo(x, y + d) : g.moveTo(x, y + d))); g.stroke() }
}
/** The colours inside each ball, in turn. */
const HUES = [['#5fa9b0', '#35708a', '#e0603a', '#f4d060'], ['#c9584c', '#7e2a34', '#f7efe0', '#f0a03a'], ['#7fae52', '#3f6e3a', '#f4d060', '#2f6f9a'], ['#8a78c4', '#4a3d86', '#f0a0b8', '#f7efe0'], ['#e0a040', '#96601c', '#3f7f9a', '#f7efe0']]
/** A ball of glass with a storm in it, r across, rolled round by `turn`. */
export function glassBall(g: G, r: number, turn: number, hue: number) {
  const [a, b, c, d] = HUES[hue % HUES.length], f = g.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r)
  f.addColorStop(0, '#eef8f6'); f.addColorStop(0.35, a); f.addColorStop(1, b); g.fillStyle = f; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill()
  g.save(); g.beginPath(); g.arc(0, 0, r * 0.94, 0, TAU); g.clip(); g.rotate(turn); g.scale(r / 10, r / 10)
  poly(g, [[-7, 3], [-2, -2.6], [3, -1], [7.4, -4.4], [6.4, 0.4], [2, 2.6], [-2, 1], [-5.4, 5.4]], c, 0); poly(g, [[-6, 0.4], [-1, -4.6], [4, -3.4], [6.4, -6], [4.6, -1.4], [-1, -1.6], [-6, 3]], d, 0); g.restore()
  g.strokeStyle = 'rgba(20,34,44,.85)'; g.lineWidth = Math.max(1, r * 0.07); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke()
  g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(-r * 0.4, -r * 0.48, r * 0.26, r * 0.15, -0.7, 0, TAU); g.fill()
}
const shadow = (g: G, x: number, y: number, r: number, o: number) => { g.fillStyle = `rgba(24,18,40,${o})`; g.beginPath(); g.ellipse(x, y, r, r * 0.5, 0, 0, TAU); g.fill() }

/** The engine, its middle at (0, 0), about 330 wide, throwing to the left. */
export function greatEngine(g: G, v: Pick<GreatView, 'arm' | 'loaded' | 'hue'>, cloth: string, mark: string) {
  g.save(); g.lineJoin = 'round'
  g.fillStyle = 'rgba(24,18,40,.38)'; g.beginPath(); g.ellipse(14, 60, 186, 56, 0, 0, TAU); g.fill()
  // the board, thick as a man is tall
  const T: P2[] = [[-150, -52], [158, -52], [166, 44], [-160, 44]]
  poly(g, [[-160, 44], [166, 44], [166, 66], [-160, 66]], '#a87a45', 2.4); poly(g, T, '#dcb67c', 2.4)
  g.save(); g.beginPath(); T.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.clip()
  for (let i = 0; i < 9; i++) { const y = -46 + i * 11; g.strokeStyle = i % 3 ? 'rgba(150,100,50,.32)' : 'rgba(120,76,36,.5)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(-164, y); g.bezierCurveTo(-60, y + (i % 2 ? 9 : -7), 50, y - (i % 2 ? 8 : -6), 172, y + 2); g.stroke() }
  g.restore()
  // cloths of the king hung over its front edge
  for (const x of [-118, -40, 44, 124]) { poly(g, [[x - 14, 46], [x + 14, 46], [x + 14, 74], [x, 84], [x - 14, 74]], cloth); g.strokeStyle = mark; g.lineWidth = 3; for (const d of [0, 9]) { g.beginPath(); g.moveTo(x - 8, 62 + d); g.lineTo(x, 55 + d); g.lineTo(x + 8, 62 + d); g.stroke() } }
  // the little plate with something yellow on it, and the long catch
  poly(g, [[-112, -18], [-74, -20], [-72, 12], [-114, 14]], '#c98f4a'); poly(g, [[-106, 6], [-80, -12], [-78, 6]], '#f6cf4a'); poly(g, [[-106, 6], [-78, 6], [-78, 14], [-106, 14]], '#dca92c'); g.fillStyle = '#b8841c'; for (const [x, y, r] of [[-86, 0, 2.6], [-95, 9.6, 2], [-84, 10, 1.6]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill() }
  if (v.arm < 0.02) wire(g, [[-72, -3], [40, -26], [132, -32]], 2.6)
  // the bar: hinged in the middle, wound back to the right (0) or thrown over to the left (1), with a long spoon tied to it
  const a = Math.PI * v.arm, L = 128, at = (r: number, y: number): P2 => [Math.cos(a) * r, y - Math.sin(a) * r * 0.95]
  const coil = (y: number) => { for (let i = 0; i < 7; i++) { g.strokeStyle = INK; g.lineWidth = 6.4; g.beginPath(); g.ellipse(0, y + i * 5, 11, 6, -0.25, 0, TAU); g.stroke(); g.strokeStyle = i % 2 ? '#a4acb3' : '#cfd6db'; g.lineWidth = 3.6; g.stroke() } }
  const spoon = () => {
    const [x0, y0] = at(22, -4), [x1, y1] = at(L + 8, -4), [x2, y2] = at(L + 48, -4)
    wire(g, [[x0, y0], [x1, y1]], 9, '#b07c44'); const ang = Math.atan2(y2 - y1, x2 - x1)
    g.save(); g.translate((x1 + x2) / 2, (y1 + y2) / 2); g.rotate(ang); const flat = 0.55 + 0.45 * Math.abs(Math.sin(a)); g.fillStyle = '#c08c50'; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, 32, 25 * flat, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#93622f'; g.beginPath(); g.ellipse(2, 0, 24, 17 * flat, 0, 0, TAU); g.fill(); g.restore()
    if (v.loaded) { g.save(); g.translate((x1 + x2) / 2 + 2, (y1 + y2) / 2 - 14); glassBall(g, 25, 0.4, v.hue); g.restore() }
    for (const r of [60, 104]) { const [x, y] = at(r, -4); g.save(); g.translate(x, y); g.rotate(ang); for (let i = -2; i <= 2; i++) { g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(i * 4, -8); g.lineTo(i * 4 + 1, 8); g.stroke(); g.strokeStyle = '#e9d9ac'; g.lineWidth = 2.8; g.stroke() } g.restore() }
  }
  const bar = () => wire(g, [[0, -36], at(L, -36), at(L, 30), [0, 30]], 5.4)
  coil(-40); if (v.arm > 0.5) { spoon(); bar() } else { bar(); spoon() } coil(4)
  for (const y of [-42, 36]) { wire(g, [[-7, y + 4], [-7, y - 5], [7, y - 5], [7, y + 4]], 3, '#8d959c') }
  g.restore()
}
/** Where the next one comes down: a ring that closes, and a shadow that grows. */
export function greatMark(g: G, m: NonNullable<GreatView['mark']>, t: number, px: number) {
  const f = 0.5 + 0.5 * Math.sin(t * (6 + m.k * 18))
  g.save(); g.translate(m.x, m.y); g.fillStyle = `rgba(200,40,30,${0.1 + 0.16 * f * m.k})`; g.beginPath(); g.ellipse(0, 0, m.r, m.r * 0.82, 0, 0, TAU); g.fill()
  g.strokeStyle = `rgba(222,52,36,${0.6 + 0.4 * f})`; g.lineWidth = 3.4 * px; g.setLineDash([13 * px, 8 * px]); g.lineDashOffset = -t * 36 * px; g.stroke(); g.setLineDash([])
  const q = 1 + (1 - m.k) * 1.3; g.strokeStyle = 'rgba(255,232,170,.9)'; g.lineWidth = 2.6 * px; g.beginPath(); g.ellipse(0, 0, m.r * q, m.r * 0.82 * q, 0, 0, TAU); g.stroke()
  shadow(g, 0, 0, 8 + 24 * m.k, 0.2 + 0.35 * m.k); g.restore()
}
/** A ball in the air, rolling, or lying where it stopped. */
export function greatBall(g: G, b: NonNullable<GreatView['ball']>) {
  shadow(g, b.x + 5 + b.h * 0.1, b.y + 5, b.r * (1 - Math.min(0.5, b.h / 900)), 0.4); const k = 1 + b.h / 480
  g.save(); g.translate(b.x, b.y - b.h - b.r * 0.6); g.scale(k, k); glassBall(g, b.r, b.turn * Math.sign(Math.cos(b.a) || 1), b.hue); g.restore()
}
