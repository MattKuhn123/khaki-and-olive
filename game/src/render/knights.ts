// Medieval soldiers: a man-at-arms, a pikeman, an archer and a mounted knight, for packs that list them in their
// sculpts.ts. Bold cloth over steel: the cloth takes the side's own colour (LOOK.khaki / LOOK.olive), the rest is the
// army's heraldry below. Figure units, feet at (0, 0), facing right side-on, like every sculpt in figures.ts.
import type { Pose, Sculpt } from '../data/sculpts'
import type { Hand } from '../data/stats'
import * as F from './figures'

type P2 = [number, number]
type Tone = { col: string; deep: string; light: string; ink: string }
const tone = (col: string, deep: string, light: string, ink: string): Tone => ({ col, deep, light, ink })
interface Army { cloth: Tone; steel: Tone; hose: Tone; horse: Tone; skin: string; trim: string; wood: string; mark: string; charge: 'sun' | 'chevron' }
/** Everything but the cloth: khaki wears a red sun on its shields, olive white chevrons. */
const KIT: Record<'khaki' | 'olive', Omit<Army, 'cloth'>> = {
  khaki: { steel: tone('#c9ced2', '#878e96', '#f1f4f5', '#3a3f47'), hose: tone('#7a3a22', '#542513', '#9c5334', '#2a1108'), horse: tone('#8a5733', '#5d3820', '#b07a4d', '#2d190d'), skin: '#d9a27a', trim: '#fff3d6', wood: '#8b5a30', mark: '#9c2f16', charge: 'sun' },
  olive: { steel: tone('#8d92a3', '#585c6e', '#c3c7d6', '#20222e'), hose: tone('#34283f', '#1f1628', '#524262', '#100a16'), horse: tone('#34303a', '#1e1b24', '#57515f', '#0c0a10'), skin: '#cf9a78', trim: '#e9e4f4', wood: '#5b4538', mark: '#f1edf8', charge: 'chevron' },
}
const army = (P: F.Pal): Army => ({ ...KIT[P.side === 'olive' ? 'olive' : 'khaki'], cloth: P })
const LEATHER = tone('#6b4124', '#4a2c18', '#8b5a30', '#24120a'), BELT = '#4a2c18', GOLD = '#c99a3a', SKIN_INK = '#4a2a1c', SLIT = '#0c0a10', TAU = Math.PI * 2

// ---------- strokes and plates, shaded like the rest of the figures ----------
const g = () => F.pen()
function trace(p: P2[], open = false) { const c = g(); c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (!open) c.closePath() }
/** A flat plate of cloth or steel with a dark side and a sunlit edge. shade: how much of it is in shadow. */
function plate(p: P2[], t: Pick<Tone, 'col' | 'ink'>, o: { shade?: number; width?: number } = {}) {
  const c = g(), k = o.shade ?? 0.3
  c.lineJoin = 'round'; trace(p); c.fillStyle = t.col; c.fill()
  if (!F.boldNow() && k) {
    const xs = p.map(q => q[0]), ys = p.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = x1 - x0
    c.save(); trace(p); c.clip()
    c.fillStyle = 'rgba(58,26,20,.30)'; c.beginPath(); c.moveTo(x1 - w * k * 0.7, y0); c.lineTo(x1 + 1, y0); c.lineTo(x1 + 1, y1 + 1); c.lineTo(x1 - w * k * 1.5, y1 + 1); c.fill()
    c.fillStyle = 'rgba(255,232,170,.34)'; c.beginPath(); c.moveTo(x0 - 1, y0 - 1); c.lineTo(x0 + w * 0.22, y0 - 1); c.lineTo(x0 + w * 0.12, y1); c.lineTo(x0 - 1, y1); c.fill()
    c.restore()
  }
  trace(p); c.strokeStyle = F.inkNow(t.ink); c.lineWidth = (o.width ?? 0.7) + F.boldNow(); c.stroke()
}
const fill = (p: P2[], col: string) => { if (F.boldNow()) return; trace(p); g().fillStyle = col; g().fill() }
function stroke(p: P2[], col: string, w: number, round = false) { const c = g(); trace(p, true); c.lineCap = round ? 'round' : 'butt'; c.lineJoin = 'round'; c.strokeStyle = F.boldNow() ? F.inkNow(col) : col; c.lineWidth = w + F.boldNow(); c.stroke() }
/** Trim and other fine lines: never part of the bold edge. */
const trim = (p: P2[], col: string, w: number) => { if (!F.boldNow()) stroke(p, col, w) }
const rod = (a: P2, b: P2, w: number, col: string, ink = '#24140a') => { stroke([a, b], ink, w + 0.7); trim([a, b], col, w) }
const limb = (a: P2, b: P2, w: number, t: Tone, far = false) => F.limb(a[0], a[1], b[0], b[1], w, far ? t.deep : t.col, t.ink)
const at = (x: number, y: number, f: () => void) => { const c = g(); c.save(); c.translate(x, y); f(); c.restore() }
/** Points along and across a shaft from a to b, counted from its tip. */
function along(a: P2, b: P2) { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), u: P2 = [dx / l, dy / l], n: P2 = [-u[1], u[0]]; return { l, u, n, p: (f: number, s: number): P2 => [b[0] + u[0] * f + n[0] * s, b[1] + u[1] * f + n[1] * s] } }

// ---------- heraldry ----------
function emblem(A: Army, x: number, y: number, r: number) {
  if (F.boldNow()) return
  if (A.charge === 'sun') {
    const c = g(); c.fillStyle = A.mark; c.beginPath()
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU - Math.PI / 2, q = i % 2 ? r * 0.62 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) }
    c.closePath(); c.fill(); c.fillStyle = A.cloth.light; c.beginPath(); c.arc(x, y, r * 0.34, 0, TAU); c.fill()
  } else for (const d of [-0.5, 0.42]) fill([[x - r, y + r * (d + 0.55)], [x, y + r * (d - 0.35)], [x + r, y + r * (d + 0.55)], [x + r, y + r * (d + 1)], [x, y + r * (d + 0.1)], [x - r, y + r * (d + 1)]], A.mark)
}
function shield(A: Army, x: number, y: number, s = 1, back = false) {
  at(x, y, () => {
    g().scale(s, s)
    const o: P2[] = [[-3.6, -4.6], [3.6, -4.6], [3.7, -0.6], [2.5, 2.8], [0, 5.6], [-2.5, 2.8], [-3.7, -0.6]]
    plate(o, back ? LEATHER : A.cloth, { width: 0.8 })
    if (back) return
    trim([...o, o[0]].map(([a, b]) => [a * 0.84, b * 0.84] as P2), A.trim, 0.6)
    emblem(A, 0, -0.5, 2.5)
  })
}
function pennon(A: Army, q: (f: number, s: number) => P2, down: boolean) {
  plate(down ? [q(-1, -0.7), q(-1.6, -5.4), q(-9.5, -6.4), q(-7.6, -3.8), q(-10.5, -1.6), q(-7, -0.7)] : [q(-1.2, -0.8), q(-1.6, -9.6), q(-3.8, -7), q(-6, -10), q(-7, -0.8)], A.cloth, { shade: 0.15, width: 0.6 })
}

// ---------- the men's clothes ----------
const footing = (A: Army, rx = 7, ry = 3, cx = 0) => {
  const c = g(), t = A.cloth, e = (y: number, k: number, col: string) => { c.fillStyle = col; c.beginPath(); c.ellipse(cx, y, rx * k, ry * k, 0, 0, TAU); c.fill() }
  e(1.2, 1, t.ink)
  if (F.boldNow()) { c.strokeStyle = F.inkNow(t.ink); c.lineWidth = F.boldNow(); c.stroke() } else { e(0, 1, t.deep); e(0.2, 0.8, 'rgba(60,50,30,.35)') }
}
const leg = (hip: P2, foot: P2, t: Tone, boot: Tone, far: boolean, side: boolean) => {
  limb(hip, foot, 3, t, far); limb([foot[0] * 0.8 + hip[0] * 0.2, -2.2], foot, 2.9, boot, far); limb(foot, [foot[0] + (side ? 1.7 : 0), foot[1] + (side ? 0 : 0.5)], 2, boot, far)
}
/** Both legs: side-on the near one is drawn later, over the surcoat. */
function legs(view: F.View, t: Tone, boot: Tone): () => void {
  if (view === 'side') { leg([-0.5, -9], [-4.5, -0.2], t, boot, true, true); return () => leg([0.5, -9], [4.2, -0.2], t, boot, false, true) }
  leg([-1.4, -9], [-2.7, -0.2], t, boot, false, false); leg([1.4, -9], [2.7, -0.2], t, boot, true, false); return () => {}
}
function surcoat(A: Army, view: F.View, hem = -5.6) {
  const side = view === 'side'
  plate(side ? [[-1.7, -16.9], [2.9, -17], [3.7, -12], [3, -10.2], [4.6, hem], [2.2, hem - 0.7], [0.4, hem + 0.3], [-1.6, hem - 0.6], [-3.7, hem], [-2.6, -10.2], [-2.6, -12.5]]
    : [[-3, -17], [3, -17], [3.9, -14.6], [3.1, -10.2], [4.4, hem], [2.2, hem - 0.6], [0, hem + 0.3], [-2.2, hem - 0.6], [-4.4, hem], [-3.1, -10.2], [-3.9, -14.6]], A.cloth)
  trim(side ? [[-3.5, hem - 0.7], [-1.5, hem - 1.4], [0.4, hem - 0.5], [2.2, hem - 1.5], [4.3, hem - 0.8]] : [[-4.2, hem - 0.8], [-2.2, hem - 1.5], [0, hem - 0.6], [2.2, hem - 1.5], [4.2, hem - 0.8]], A.trim, 0.7)
  stroke([[side ? -2.7 : -3.2, -10.3], [3.2, -10.3]], BELT, 1.3)
  emblem(A, side ? 0.5 : 0, -13.7, 1.9)
}

// ---------- heads, round the chin's middle ----------
type Head = (A: Army, view: F.View) => void
const mail = (A: Army, view: F.View) => plate(view === 'side' ? [[-2.6, -1.5], [1.6, -2.4], [2.5, 0.4], [2, 2.6], [3, 4.2], [-3, 4.2], [-2.9, 1]] : [[-2.7, -1.6], [2.7, -1.6], [2.8, 1.4], [3.7, 4.1], [-3.7, 4.1], [-2.8, 1.4]], { col: A.steel.deep, ink: A.steel.ink }, { shade: 0.25 })
const face = (A: Army, view: F.View) => { if (view !== 'back') plate(view === 'side' ? [[0.6, -1.2], [2.7, -1], [2.8, 0.8], [2, 2.2], [0.6, 1.6]] : [[-1.7, -1.2], [1.7, -1.2], [1.6, 1.1], [0, 2.3], [-1.6, 1.1]], { col: A.skin, ink: SKIN_INK }, { shade: 0, width: 0.4 }) }
const kettle: Head = (A, v) => {
  mail(A, v); face(A, v)
  plate([[-2.6, -1.2], [-2.2, -3.4], [-0.2, -4.6], [2, -3.6], [2.7, -1.2]], A.steel)
  plate(v === 'back' ? [[-4.6, 0.3], [-2.8, -1.5], [2.8, -1.5], [4.6, 0.3], [2.4, 0.9], [-2.4, 0.9]] : [[-4.5, -0.3], [-2.6, -1.6], [2.8, -1.6], [4.7, -0.3], [2.6, -0.5], [-2.4, -0.5]], { col: A.steel.light, ink: A.steel.ink }, { shade: 0 })
  stroke([[-0.1, -4.5], [0, -1.7]], A.steel.deep, 0.5)
}
const bascinet: Head = (A, v) => {
  mail(A, v); const sun = A.charge === 'sun'
  if (v === 'side') {
    if (sun) { plate([[-2.8, 1.4], [-3.1, -1.4], [-1.6, -4.2], [0.6, -4.7], [2.4, -2.6], [2.7, -1], [4.6, 0.6], [2.6, 2.2]], A.steel); stroke([[0.6, -0.7], [3, -0.5]], SLIT, 0.8); stroke([[1.6, 1], [3.4, 0.7]], A.steel.deep, 0.5) }
    else { plate([[-2.8, 2.4], [-3, -2.6], [-2, -3.8], [2.2, -3.8], [3.2, -2.4], [3.1, 2.4], [2, 3.4], [-1.6, 3.3]], A.steel); stroke([[0.2, -1], [3.1, -1]], SLIT, 0.9); stroke([[1.6, -3.6], [1.7, 3.2]], A.steel.light, 0.6) }
    return
  }
  plate(sun ? [[-3, 1.6], [-3, -1.6], [-1.7, -3.9], [0, -4.8], [1.7, -3.9], [3, -1.6], [3, 1.6], [0, 3.2]] : [[-3, 2.4], [-3, -2.6], [-2, -3.8], [2, -3.8], [3, -2.6], [3, 2.4], [1.8, 3.3], [-1.8, 3.3]], A.steel)
  if (v === 'back') { stroke([[0, sun ? -4.6 : -3.7], [0, 2.6]], A.steel.deep, 0.5); return }
  stroke([[-2.2, -0.8], [2.2, -0.8]], SLIT, 0.9); stroke([[0, -3.8], [0, 2.8]], sun ? A.steel.deep : A.steel.light, 0.6)
}
const hood: Head = (A, v) => {
  if (v === 'side') { plate([[-3, 3.6], [-3.4, 0], [-5.4, -1.2], [-2.8, -2.8], [0.4, -3.9], [2.3, -2.4], [2.4, -1.2], [1.2, -0.6], [1.5, 2.2], [2.8, 3.7]], A.cloth); plate([[1.2, -1.4], [2.5, -1.2], [2.8, 0.6], [2, 2.2], [1.2, 1.9]], { col: A.skin, ink: SKIN_INK }, { shade: 0, width: 0.4 }); return }
  plate([[-3.7, 4], [-2.9, 0.4], [-2.6, -2.4], [0, -4.1], [2.6, -2.4], [2.9, 0.4], [3.7, 4]], A.cloth); face(A, v)
  if (v === 'back') plate([[-0.9, -3.4], [0.9, -3.4], [0.6, 2.8], [-0.2, 3.6]], A.cloth, { width: 0.5 }) // the hood's tail
}
const cap: Head = (A, v) => { mail(A, v); face(A, v); plate([[-2.8, -0.4], [-2.4, -3], [0, -4.2], [2.3, -2.9], [2.8, -0.6]], A.steel); stroke([[-2.8, -0.8], [2.8, -0.9]], A.cloth.col, 1.1) }
/** A knight's closed helm with its crest: a golden crown of cloth, or a violet plume. */
const helm: Head = (A, v) => {
  const sun = A.charge === 'sun'
  plate(v === 'side' ? [[-2.9, 3.2], [-3.1, -2.8], [-2.2, -3.9], [2.2, -3.9], [3.2, -2.6], [3.5, 0.6], [2.4, 3.6], [-1.4, 3.8]] : [[-3, 2.6], [-3.1, -2.8], [-2.2, -3.9], [2.2, -3.9], [3.1, -2.8], [3, 2.6], [0, 4]], A.steel)
  if (v !== 'back') { stroke(v === 'side' ? [[0.1, -1.1], [3.3, -1]] : [[-2.4, -1], [2.4, -1]], SLIT, 0.95); const x = v === 'side' ? 1.8 : 0; stroke([[x, -3.7], [x, 3.4]], sun ? '#d9a63a' : A.steel.light, 0.7) }
  if (sun) plate(v === 'side' ? [[-1.4, -3.9], [-2.8, -8.4], [0.2, -6.4], [1.6, -9.2], [2, -6], [4, -6.4], [1.6, -3.9]] : [[-1.8, -3.9], [-3.6, -7.6], [-1.2, -6.4], [0, -9.4], [1.2, -6.4], [3.6, -7.6], [1.8, -3.9]], A.cloth)
  else plate(v === 'side' ? [[-0.4, -3.9], [-1, -8], [-4.6, -8.8], [-7.6, -6], [-8.8, -1.8], [-6, -3.2], [-3.4, -4.6], [-2, -3.8]] : [[-1, -3.9], [-2.2, -7.4], [0, -9.4], [2.4, -7.6], [3.4, -3.4], [1.6, -5], [0.8, -3.9]], A.cloth)
}
const head = (h: Head, A: Army, view: F.View, stump: boolean, x: number, y: number) => at(view === 'side' ? x : 0, y, () => { if (stump) F.ell(0, 3.4, 2, 0.9, A.steel.deep, A.steel.ink, 0.6); else h(A, view) })

// ---------- weapons ----------
function blade(A: Army, a: P2, b: P2) {
  const { u, n, p } = along(a, b), s = (q: P2, k: number, w: number): P2 => [q[0] + u[0] * k + n[0] * w, q[1] + u[1] * k + n[1] * w]
  plate([s(a, 0, 0.95), p(-2, 0.7), b, p(-2, -0.7), s(a, 0, -0.95)], { col: A.steel.light, ink: A.steel.ink }, { shade: 0, width: 0.5 })
  stroke([s(a, 0, 2.4), s(a, 0, -2.4)], GOLD, 1.2); rod(a, s(a, -2.8, 0), 1.1, '#5a3420', '#24120a')
}
function longPike(A: Army, a: P2, b: P2) {
  rod(a, b, 1.15, A.wood); const q = along(a, b).p
  plate([q(-0.4, 0.7), q(1.4, 1.5), q(5.4, 0), q(1.4, -1.5), q(-0.4, -0.7)], { col: A.steel.light, ink: A.steel.ink }, { shade: 0, width: 0.5 })
  fill([q(-1, 0.6), q(-1.2, 3.6), q(-4.2, 2), q(-3.6, 0.6)], A.cloth.col)
}
function lance(A: Army, a: P2, b: P2, down: boolean) {
  const { l, u, p } = along(a, b); rod(a, b, 1.4, A.wood)
  for (let i = 2; i < l - 6; i += 5) trim([[a[0] + u[0] * i, a[1] + u[1] * i], [a[0] + u[0] * (i + 2.2), a[1] + u[1] * (i + 2.2)]], A.cloth.light, 1.4)
  plate([p(-0.2, 0.8), p(1.2, 1.3), p(4.6, 0), p(1.2, -1.3), p(-0.2, -0.8)], { col: A.steel.light, ink: A.steel.ink }, { shade: 0, width: 0.5 })
  pennon(A, p, down)
}
/** A bow standing upright at x, from y0 down to y1; pull: how far the string is drawn back. */
function bowAt(A: Army, x: number, y0: number, y1: number, belly: number, pull: P2 | null) {
  const c = g(), m = (y0 + y1) / 2, q = (y1 - y0) / 4
  const arc = (col: string, w: number) => { c.lineCap = 'round'; c.beginPath(); c.moveTo(x - belly, y0); c.quadraticCurveTo(x + belly * 0.8, m - q, x, m); c.quadraticCurveTo(x + belly * 0.8, m + q, x - belly, y1); c.strokeStyle = F.boldNow() ? F.inkNow(col) : col; c.lineWidth = w + F.boldNow(); c.stroke() }
  arc('#24140a', 2); if (!F.boldNow()) arc(A.wood, 1.25)
  stroke(pull ? [[x - belly, y0 + 0.2], pull, [x - belly, y1 - 0.2]] : [[x - belly, y0 + 0.2], [x - belly, y1 - 0.2]], '#efe6cf', 0.4)
}
function arrowRod(A: Army, a: P2, b: P2) { rod(a, b, 0.55, '#d9c39a', '#3a2814'); const q = along(a, b).p; plate([q(-0.4, 1), q(2.6, 0), q(-0.4, -1)], { col: A.steel.light, ink: A.steel.ink }, { shade: 0, width: 0.4 }) }
const hand = (A: Army, x: number, y: number) => F.ball(x, y, 1.15, A.skin, SKIN_INK, 0.5)

// ---------- the four ----------
function manAtArms(P: F.Pal, view: F.View, pose: Pose, stump: boolean) {
  const A = army(P), S = A.steel; footing(A); g().translate(0, -1.4)
  const near = legs(view, S, S)
  if (view === 'side') {
    surcoat(A, view); near(); head(bascinet, A, view, stump, 1.7, -19.6); shield(A, 5.6, -12.2, 1.08)
    if (pose === 'ready') { blade(A, [-3.4, -22.2], [7, -32]); limb([-0.4, -16], [-4.4, -18.6], 2.4, S); limb([-4.4, -18.6], [-3.6, -21.8], 2.2, S) }
    else if (pose === 'hit') { blade(A, [8.6, -15.4], [20.4, -9.6]); limb([-0.6, -16], [4.4, -17.4], 2.4, S); limb([4.4, -17.4], [8.4, -15.6], 2.2, S) }
    else { blade(A, [-3.6, -9], [-9.6, 0.6]); limb([-0.8, -15.8], [-3.2, -12.2], 2.4, S); limb([-3.2, -12.2], [-3.4, -9.2], 2.2, S) }
    F.ball(-0.8, -15.8, 2, S.col, S.ink, 0.6); return
  }
  // front: his sword arm is on the left of the picture; from behind, on the right
  const m = view === 'front' ? -1 : 1, front = view === 'front'
  const arm = () => {
    if (pose === 'ready') { blade(A, [m * 6, -21], [m * 3, -33]); limb([m * 3.4, -15.8], [m * 6.6, -17.2], 2.4, S); limb([m * 6.6, -17.2], [m * 6, -20.8], 2.2, S) }
    else if (pose === 'hit') { blade(A, [m * 3.4, front ? -11.6 : -20], [m * 0.6, front ? 1.6 : -31]); limb([m * 3.4, -15.8], [m * 5.4, -13.4], 2.4, S); limb([m * 5.4, -13.4], [m * 3.6, front ? -11.8 : -19.6], 2.2, S) }
    else { blade(A, [m * 4.8, -8.8], [m * 7, 1.6]); limb([m * 3.4, -15.8], [m * 4.8, -12.4], 2.4, S); limb([m * 4.8, -12.4], [m * 4.8, -9], 2.2, S) }
    F.ball(m * 3.3, -15.9, 1.9, S.col, S.ink, 0.6)
  }
  if (!front) { shield(A, -m * 5, -12, 1, true); if (pose === 'hit') arm() }
  surcoat(A, view); limb([-m * 3.4, -15.8], [-m * 4.8, -12.2], 2.4, S); F.ball(-m * 3.3, -15.9, 1.9, S.col, S.ink, 0.6)
  head(bascinet, A, view, stump, 0, -19.6); if (front || pose !== 'hit') arm()
  if (front) shield(A, -m * 4.6, -11.6, 1.04)
}
function pikeman(P: F.Pal, view: F.View, pose: Pose, stump: boolean) {
  const A = army(P), S = A.steel; footing(A); g().translate(0, -1.4)
  const near = legs(view, A.hose, S), breast = () => plate(view === 'side' ? [[-2.9, -17.4], [3.2, -17.5], [3.6, -14.6], [0.6, -13.6], [-3, -14.4]] : [[-3.9, -17.2], [3.9, -17.2], [4.1, -14.8], [0, -13.4], [-4.1, -14.8]], S)
  if (view === 'side') {
    surcoat(A, view); breast(); near(); head(kettle, A, view, stump, 1.7, -19.6)
    if (pose === 'rest') { limb([1.4, -15.6], [5.4, -15.4], 2.2, S, true); longPike(A, [6, -0.4], [5, -35]); limb([0.4, -15.4], [5.4, -11.2], 2.3, A.cloth); limb([4.4, -11.8], [5.8, -11], 2.4, S); return }
    const x = pose === 'hit' ? 5 : 0
    limb([2, -15.4], [7.6 + x * 0.6, -13.4], 2.2, S, true); longPike(A, [-11 + x, -12.2], [31 + x, -14.6]); limb([-0.4, -15.6], [-3.2 + x * 0.6, -12.4], 2.4, A.cloth); limb([-3.2 + x * 0.6, -12.4], [0.4 + x, -12.6], 2.1, S); return
  }
  const front = view === 'front', m = front ? -1 : 1
  const pole = () => {
    if (pose === 'rest') longPike(A, [m * 5.4, -0.4], [m * 5.2, -35])
    else { const k = pose === 'hit' ? 5 : 0; if (front) longPike(A, [m * 5, -21], [-m * 1.4, 4 + k]); else longPike(A, [m * 4, -9], [-m * 1.6, -36 - k]) }
  }
  if (!front) pole()
  surcoat(A, view); breast(); head(kettle, A, view, stump, 0, -19.6); if (front) pole()
  const grip: P2 = pose === 'rest' ? [m * 5.2, -12] : [m * 2, -12.6]
  limb([m * 3.4, -15.6], [m * 5.6, -13.4], 2.3, A.cloth); limb([m * 5.6, -13.4], grip, 2.1, S)
  limb([-m * 3.4, -15.6], [-m * 4.6, -12.6], 2.3, A.cloth); limb([-m * 4.6, -12.6], pose === 'rest' ? [-m * 4, -9.6] : [m * 0.4, -10.6], 2.1, S)
}
const BOOT: Tone = tone('#5a3a22', '#3f2716', '#7a5232', '#24120a')
function quiver(A: Army, x: number, y: number, a: number) {
  at(x, y, () => { g().rotate(a); for (const d of [-0.9, 0, 0.9]) { stroke([[d, -2], [d, -5.8]], '#d9c39a', 0.5); fill([[d - 0.6, -6.6], [d + 0.6, -6.6], [d + 0.6, -4.6], [d, -4], [d - 0.6, -4.6]], A.trim) } plate([[-1.6, -3], [1.6, -3], [1.3, 4.6], [-1.3, 4.6]], LEATHER) })
}
function archer(P: F.Pal, view: F.View, pose: Pose, stump: boolean) {
  const A = army(P), C = A.cloth, h = A.charge === 'sun' ? hood : cap; footing(A); g().translate(0, -1.4)
  const near = legs(view, A.hose, BOOT)
  if (view === 'side') {
    quiver(A, -3.6, -11.5, -0.42)
    if (pose !== 'rest') limb([1.6, -15.6], [9, -15.9], 2.2, C, true)
    surcoat(A, view, -6.6); stroke([[-2.4, -16.6], [3, -10.8]], BELT, 0.9); near(); head(h, A, view, stump, 1.7, -19.6)
    if (pose === 'rest') { bowAt(A, 7.6, -25.6, -0.6, 2.6, null); limb([0.6, -15.6], [3.4, -12.2], 2.3, C); limb([3.4, -12.2], [7, -13], 2, C); hand(A, 7.4, -13); return }
    const drawn = pose === 'ready'
    bowAt(A, 10.2, -28.4, -3.6, drawn ? 5.2 : 3.6, drawn ? [-0.6, -16.4] : null)
    if (drawn) { arrowRod(A, [-1, -16.4], [13.4, -16]); fill([[-1, -17.3], [1.8, -17], [1.8, -15.8], [-1, -15.5]], A.trim) }
    hand(A, 10, -15.9); limb([-0.6, -15.8], [-5.2, -16.6], 2.3, C); limb([-5.2, -16.6], drawn ? [-1, -16.5] : [-3.4, -18.6], 2, C); hand(A, drawn ? -0.6 : -3.2, drawn ? -16.5 : -18.8); return
  }
  const front = view === 'front', m = front ? 1 : -1
  const bow = () => {
    if (pose === 'rest') { bowAt(A, m * 6.6, -25, -1, 2, null); limb([m * 3.4, -15.6], [m * 5.2, -12.6], 2.2, C); hand(A, m * 6, -13) }
    else { bowAt(A, m * 2.6, -27.6, -4.4, 1.7, null); limb([m * 3.4, -15.6], [m * 2.8, front ? -13.8 : -17], 2.3, C); hand(A, m * 2.6, -15.4); if (pose === 'ready') arrowRod(A, front ? [m * 1.6, -17] : [m * 1.8, -15], front ? [m * 2.4, -9.6] : [m * 2.6, -23.4]) }
  }
  if (!front) bow()
  surcoat(A, view, -6.6); stroke([[-3 * m, -16.6], [3 * m, -10.8]], BELT, 0.9); if (!front) quiver(A, 2, -12.6, 0.35)
  head(h, A, view, stump, 0, -19.6); if (front) bow()
  limb([-m * 3.4, -15.6], [-m * 5.6, pose === 'rest' ? -12.4 : -16], 2.2, C); if (pose !== 'rest') limb([-m * 5.6, -16], [-m * 1.8, -16.6], 2, C); hand(A, -m * (pose === 'rest' ? 5.6 : 1.6), pose === 'rest' ? -11.4 : -16.6)
}
/** A clay pot with a burning rag in its neck. */
function pot(x: number, y: number, r = 2.5, lit = true) {
  if (lit && !F.boldNow()) { fill([[x - r * 0.7, y - r * 0.8], [x - r * 1.1, y - r * 2.1], [x - r * 0.2, y - r * 1.7], [x + r * 0.2, y - r * 3.3], [x + r * 0.7, y - r * 1.9], [x + r * 0.8, y - r * 0.8]], '#f0702a'); fill([[x - r * 0.4, y - r * 0.8], [x - r * 0.4, y - r * 1.6], [x + r * 0.15, y - r * 2.3], [x + r * 0.5, y - r * 0.8]], '#ffe08a') }
  F.ball(x, y, r, '#a5583a', '#3a1a0e', 0.6); plate([[x - r * 0.65, y - r * 1.25], [x + r * 0.65, y - r * 1.25], [x + r * 0.5, y - r * 0.75], [x - r * 0.5, y - r * 0.75]], { col: '#c47a4a', ink: '#3a1a0e' }, { shade: 0, width: 0.45 })
}
/** A leather apron over the surcoat, from the chest to the knee. */
const apron = (view: F.View) => { if (view !== 'back') plate(view === 'side' ? [[0.2, -15.6], [3.4, -15.4], [3.8, -11.4], [4.8, -4.6], [1, -4]] : [[-2.3, -15.6], [2.3, -15.6], [2.8, -10.6], [3.1, -4.6], [0, -3.8], [-3.1, -4.6], [-2.8, -10.6]], LEATHER) }
/** A crate of pots slung on his back. */
const potCrate = (x: number, y: number) => { pot(x - 1.7, y - 3.6, 1.8, false); pot(x + 1.7, y - 3.6, 1.8, false); plate([[x - 3.7, y - 3.4], [x + 3.7, y - 3.4], [x + 3.3, y + 3.4], [x - 3.3, y + 3.4]], { col: '#8b5a30', ink: '#24140a' }); trim([[x - 3.4, y], [x + 3.4, y]], '#5a3a1e', 0.7) }
function firePot(P: F.Pal, view: F.View, pose: Pose, stump: boolean) {
  const A = army(P), C = A.cloth, h = A.charge === 'sun' ? hood : cap; footing(A); g().translate(0, -1.4)
  const near = legs(view, A.hose, BOOT)
  if (view === 'side') {
    potCrate(-4.6, -13); surcoat(A, view, -6.6); near(); apron(view); head(h, A, view, stump, 1.7, -19.6)
    if (pose === 'ready') { limb([1.4, -15.6], [6.4, -18], 2.2, C, true); hand(A, 7.2, -18.6); pot(-7.4, -26.6); limb([-0.4, -16], [-5, -19.4], 2.4, C); limb([-5, -19.4], [-6.8, -23.6], 2.2, LEATHER); hand(A, -7, -24.2) }
    else if (pose === 'hit') { limb([1.4, -15.6], [-2, -12.4], 2.2, C, true); limb([-0.2, -16], [5.4, -19.2], 2.4, C); limb([5.4, -19.2], [10.6, -20.8], 2.2, LEATHER); hand(A, 11.4, -21) }
    else { limb([1.4, -15.6], [6, -13], 2.2, C, true); pot(8, -13.6); limb([-0.4, -15.8], [3, -12.4], 2.4, C); limb([3, -12.4], [6.2, -11.6], 2.2, LEATHER); hand(A, 6.8, -11.6) }
    return
  }
  const front = view === 'front', m = front ? -1 : 1
  const arm = () => {
    if (pose === 'ready') { pot(m * 7.4, -26); limb([m * 3.4, -15.8], [m * 6.8, -18.4], 2.3, C); limb([m * 6.8, -18.4], [m * 7.2, -22.6], 2.1, LEATHER); hand(A, m * 7.3, -23.2) }
    else if (pose === 'hit') { limb([m * 3.4, -15.8], [m * 3.6, front ? -11.6 : -20.6], 2.3, C); limb([m * 3.6, front ? -11.6 : -20.6], [m * 2.4, front ? -7.4 : -24], 2.1, LEATHER); hand(A, m * 2.2, front ? -6.8 : -24.6) }
    else { limb([m * 3.4, -15.8], [m * 5, -12.6], 2.3, C); limb([m * 5, -12.6], [m * 3, -10.8], 2.1, LEATHER); if (front) pot(0, -12); hand(A, m * 2.4, -10.8) }
  }
  if (!front) arm()
  surcoat(A, view, -6.6); apron(view); limb([-m * 3.4, -15.8], [-m * 5, -12.4], 2.3, C); limb([-m * 5, -12.4], [-m * 2.8, -10.8], 2.1, LEATHER)
  if (!front) potCrate(0, -13); head(h, A, view, stump, 0, -19.6); if (front) arm()
}
/** A pickaxe from the grip at a to its head at b. */
function pickaxe(A: Army, a: P2, b: P2) {
  rod(a, b, 1.2, A.wood); const q = along(a, b).p
  plate([q(-1, -5.6), q(0.6, -2.4), q(1.2, 0), q(0.6, 2.4), q(-1, 5.6), q(-0.8, 2), q(-0.7, 0), q(-0.8, -2)], { col: A.steel.light, ink: A.steel.ink }, { shade: 0, width: 0.55 })
}
function sapperMan(P: F.Pal, view: F.View, pose: Pose, stump: boolean) {
  const A = army(P), C = A.cloth; footing(A); g().translate(0, -1.4)
  const near = legs(view, A.hose, BOOT), coil = (x: number, y: number) => { if (!F.boldNow()) for (const r of [3, 1.9]) { const c = g(); c.strokeStyle = r > 2 ? '#b99a62' : '#8a6e40'; c.lineWidth = 1.1; c.beginPath(); c.ellipse(x, y, r * 0.8, r, 0, 0, TAU); c.stroke() } }
  if (view === 'side') {
    surcoat(A, view, -6.6); near(); apron(view); coil(-2.8, -9); head(kettle, A, view, stump, 1.7, -19.6)
    if (pose === 'ready') { pickaxe(A, [2.4, -21], [-7.4, -34]); limb([1.4, -15.8], [4, -19.4], 2.2, C, true); limb([-0.4, -16], [2.2, -19.8], 2.4, C); limb([2.2, -19.8], [0.6, -22.6], 2.2, LEATHER); hand(A, 0.4, -23) }
    else if (pose === 'hit') { pickaxe(A, [4, -13], [18, -7.4]); limb([1.4, -15.6], [6.6, -13], 2.2, C, true); limb([-0.2, -15.8], [4, -14.4], 2.4, C); limb([4, -14.4], [7.2, -11.8], 2.2, LEATHER); hand(A, 7.6, -11.6) }
    else { pickaxe(A, [6.4, -10.4], [-7, -24.6]); limb([-0.4, -15.8], [2.6, -11.8], 2.4, C); limb([2.6, -11.8], [5, -11.4], 2.2, LEATHER); hand(A, 5.4, -11.4) }
    return
  }
  const front = view === 'front', m = front ? -1 : 1
  const tool = () => {
    if (pose === 'ready') { pickaxe(A, [m * 3, -20], [m * 5.4, -36]); limb([m * 3.4, -15.8], [m * 5.6, -18.4], 2.3, C); limb([m * 5.6, -18.4], [m * 3.8, -21.8], 2.1, LEATHER); hand(A, m * 3.6, -22.4) }
    else if (pose === 'hit') { pickaxe(A, [m * 2, -13], front ? [m * 0.4, 1] : [m * 0.4, -28]); limb([m * 3.4, -15.8], [m * 4.6, -12.8], 2.3, C); limb([m * 4.6, -12.8], [m * 2, -10.8], 2.1, LEATHER); hand(A, m * 1.8, -10.6) }
    else { pickaxe(A, [m * 3.4, -9], [m * 5.6, -26.6]); limb([m * 3.4, -15.8], [m * 5.6, -13], 2.3, C); limb([m * 5.6, -13], [m * 4, -11.4], 2.1, LEATHER); hand(A, m * 3.8, -11.2) }
  }
  if (!front) tool()
  surcoat(A, view, -6.6); apron(view); if (!front) coil(0, -11.6); limb([-m * 3.4, -15.8], [-m * 4.8, -12.4], 2.3, C); limb([-m * 4.8, -12.4], pose === 'rest' ? [-m * 4, -9.6] : [m * 0.8, -12], 2.1, LEATHER)
  head(kettle, A, view, stump, 0, -19.6); if (front) tool()
}
function horseLeg(A: Army, p: P2[], far: boolean) {
  const H = A.horse, hoof = tone('#2a211c', '#1a1411', '#3a302a', H.ink), [a, b, c] = p, q = along(b, c).p
  limb(a, b, 3.2, H, far); limb(b, c, 2.3, H, far); limb(q(-0.6, 0), q(0.5, 0), 2.9, hoof, far)
}
const lowered = (pose: Pose) => pose === 'hit'
function knight(P: F.Pal, view: F.View, pose: Pose, stump: boolean) {
  if (view !== 'side') return knightEnd(P, view === 'front', pose, stump)
  // ready: at the gallop, lance couched. hit: standing in the fight, lance still down.
  const A = army(P), H = A.horse, S = A.steel, run = pose === 'ready', down = run || lowered(pose), c = g()
  footing(A, 17, 4.4, 1); c.translate(0, -1.6)
  plate(run ? [[-13, -16.6], [-18, -17.4], [-24, -14.6], [-19, -14.2], [-21, -11.6], [-15, -13]] : [[-13, -16.6], [-16.4, -15], [-17.4, -5], [-15.4, -6.4], [-14.6, -4.4], [-13.2, -11]], { col: H.deep, ink: H.ink }) // tail
  const L: [P2[], boolean][] = run
    ? [[[[-9, -10], [-14, -6], [-19, -3.4]], true], [[[8, -10], [14, -9.6], [18, -5.6]], true], [[[-10.5, -10], [-11, -5], [-16, -0.4]], false], [[[9, -10], [15.5, -7], [21, -3]], false]]
    : [[[[-8, -10], [-9.6, -5], [-8, 0]], true], [[[7, -10], [8, -5], [8, 0]], true], [[[-11, -10], [-13, -5], [-11.6, 0]], false], [[[9.6, -10], [13.6, -7.6], [12.4, -3.4]], false]]
  for (const [p, far] of L) horseLeg(A, p, far)
  // neck and head, in a cloth cover and a steel brow plate
  c.save(); c.translate(8, -15); c.rotate(run ? 0.16 : 0); c.translate(-8, 15)
  plate([[9.6, -27.6], [10, -31.2], [11.9, -28.6]], H); plate([[9.4, -28], [13.6, -28.4], [17, -25], [20.6, -20.8], [20.2, -18.6], [17.4, -18.4], [14, -21.4], [11.4, -20]], H)
  plate([[11.6, -28.6], [13.8, -28.5], [17.2, -25], [19.4, -22.2], [17.6, -21.4], [14.4, -24.6]], S, { shade: 0.15, width: 0.5 }); stroke([[19.4, -19.6], [13.6, -23], [11.4, -26.4]], BELT, 0.7)
  plate([[1.6, -16], [4.6, -21.6], [8, -27.4], [11, -28.6], [12.6, -24.6], [14, -21], [13.4, -15.4], [12, -9]], A.cloth); trim([[10.8, -28], [12.4, -24.6], [13.6, -21]], A.trim, 0.8)
  c.restore()
  const hem: P2[] = run ? [[12.4, -7.6], [9, -6.4], [6.4, -8], [3, -6.6], [0, -8], [-3.4, -6.4], [-6.4, -7.6], [-9.6, -6], [-12.4, -7.4], [-17.4, -8]] : [[12.2, -5.4], [9.4, -4.4], [7, -5.8], [4, -4.4], [1.2, -5.8], [-2, -4.4], [-5, -5.8], [-8, -4.4], [-11, -5.8], [-14.2, -4.8]]
  plate([[-13.4, -14], [-12, -17.4], [-8, -18.2], [3, -17.4], [8, -18.4], [12, -14.6], ...hem], A.cloth, { shade: 0.22 }); trim(hem.map(([x, y]) => [x * 0.985, y - 1.1] as P2), A.trim, 0.9)
  emblem(A, -8.6, -12.6, 3.1); emblem(A, 8, -12.4, 2.5)
  // saddle and rider
  plate([[-6.2, -18], [-6.6, -21.4], [-5, -21.2], [-4, -18.8], [2.4, -18.6], [3.4, -20.8], [4.8, -20.4], [4.2, -17.4]], LEATHER)
  c.save(); if (down) { c.translate(-1, -19); c.rotate(0.2); c.translate(1, 19) }
  plate([[-3.4, -27], [2, -27.1], [2.8, -22.6], [3.4, -17.8], [1, -16.4], [-4.6, -16.8], [-4.2, -20]], A.cloth); stroke([[-3.6, -20.6], [2.8, -20.6]], BELT, 1.2)
  c.restore(); const lean = down ? 1.4 : 0
  limb([-0.6, -18.6], [3.8, -14.4], 3.2, S); limb([3.8, -14.4], [2.8, -8.4], 2.7, S); limb([2.8, -8.2], [5.2, -7.9], 2, S); F.ball(3.8, -14.4, 1.6, S.light, S.ink, 0.5)
  head(helm, A, view, stump, 0.2 + lean, -29.8)
  if (down) lance(A, [-11, -21.6], [36, -24.4], true); else lance(A, [7.4, -13], [8, -43], false)
  shield(A, down ? 6.4 : 3.2, -22.4, 0.98)
  if (down) { limb([-2, -25.4], [-5.4, -22.6], 2.6, S); limb([-5.4, -22.6], [-1.2, -21.6], 2.4, S) } else { limb([-2, -25.4], [-0.6, -21.4], 2.6, S); limb([-0.6, -21.4], [1.4, -21], 2.2, S) }
  F.ball(-1.8 + lean * 0.5, -25.6, 2.2, S.col, S.ink, 0.6)
}
/** The knight coming at you, or riding away. */
function knightEnd(P: F.Pal, front: boolean, pose: Pose, stump: boolean) {
  const A = army(P), H = A.horse, S = A.steel, run = pose === 'ready', down = run || lowered(pose), m = front ? -1 : 1, view: F.View = front ? 'front' : 'back'
  footing(A, 9, 5, 0); g().translate(0, -1.6)
  horseLeg(A, [[-2.4, -10], [-2.8, -6], [-2.8, -2.6]], true); horseLeg(A, [[2.4, -10], [2.8, -6], [2.8, -2.6]], true)
  horseLeg(A, run ? [[-4, -10], [-5, -7.4], [-4.2, -3.6]] : [[-4, -10], [-4.4, -5], [-4.4, 0]], false); horseLeg(A, [[4, -10], [4.6, -5], [4.6, run ? 1 : 0]], false)
  if (!front && down) lance(A, [m * 5.6, -18], [m * 4, -47], true)
  const rider = () => { plate([[-3.6, -27.4], [3.6, -27.4], [4, -24.6], [3.4, -17], [-3.4, -17], [-4, -24.6]], A.cloth); stroke([[-3.4, -20.4], [3.4, -20.4]], BELT, 1.2); emblem(A, 0, -23.8, 2) }
  const cloth = () => {
    const hem: P2[] = [[7.6, -5], [5, -4], [2.6, -5.2], [0, -4], [-2.6, -5.2], [-5, -4], [-7.6, -5]]
    plate([[-6.6, -15], [-4.4, -18.6], [4.4, -18.6], [6.6, -15], ...hem], A.cloth, { shade: 0.24 }); trim(hem.map(([x, y]) => [x, y - 1.1] as P2), A.trim, 0.9)
  }
  const thigh = (k: number) => { limb([k * 3, -18.4], [k * 7, -14.4], 3, S); limb([k * 7, -14.4], [k * 6.8, -8.6], 2.6, S); limb([k * 6.8, -8.4], [k * 7.2, -7.8], 2, S) }
  if (front) {
    rider(); cloth(); emblem(A, 0, -9.6, 2.4); thigh(-1); thigh(1); head(helm, A, view, stump, 0, -30)
    // the horse's neck and long face
    plate([[-3.6, -13], [-3, -20.4], [3, -20.4], [3.6, -13]], A.cloth); plate([[-2.6, -21], [-3, -24.6], [-1.2, -22.2]], H); plate([[2.6, -21], [3, -24.6], [1.2, -22.2]], H)
    plate([[-2.6, -21.6], [2.6, -21.6], [2.5, -17], [1.7, -12.4], [1.4, -10.8], [-1.4, -10.8], [-1.7, -12.4], [-2.5, -17]], H); plate([[-1.7, -21.8], [1.7, -21.8], [1.2, -14.4], [0, -13.4], [-1.2, -14.4]], S, { shade: 0.2, width: 0.5 }); stroke([[-1.7, -12.8], [1.7, -12.8]], BELT, 0.7)
    if (down) lance(A, [m * 5.6, -25], [m * 6.6, 1], true); else lance(A, [m * 7.4, -13], [m * 7.6, -43], false)
    shield(A, -m * 6, -22.6, 0.96)
  } else {
    cloth(); plate([[-1.6, -16.6], [1.6, -16.6], [2, -10], [0.8, -5.4], [-1, -4.6], [-1.8, -10]], { col: H.deep, ink: H.ink }); emblem(A, -4.2, -11.4, 1.7); emblem(A, 4.2, -11.4, 1.7)
    thigh(-1); thigh(1); shield(A, -m * 6, -22.6, 0.96, true); rider(); plate([[-4.4, -20], [4.4, -20], [4, -17], [-4, -17]], LEATHER); head(helm, A, view, stump, 0, -30)
    if (!down) lance(A, [m * 7.4, -13], [m * 7.6, -43], false)
  }
  limb([m * 3.6, -25.6], [m * 6.8, -23], 2.5, S); limb([m * 6.8, -23], [m * (down ? 5.8 : 7.2), -20.6], 2.3, S); F.ball(m * 3.6, -25.9, 2, S.col, S.ink, 0.6); F.ball(-m * 3.6, -25.9, 2, S.col, S.ink, 0.6)
}

/** A light rider: a bare horse, a padded coat, no shield, and a curved blade held out over its neck. */
function outrider(P: F.Pal, view: F.View, pose: Pose, stump: boolean) {
  const A = army(P), H = A.horse, C = A.cloth, run = pose === 'ready', out = run || pose === 'hit', c = g(), hat = A.charge === 'sun' ? hood : cap
  const sabre = (a: P2, b: P2) => { const { p } = along(a, b); plate([a, p(-7, 1.6), p(-2.5, 1.2), b, p(-3, -0.6), p(-8, 0.2)], { col: A.steel.light, ink: A.steel.ink }, { shade: 0, width: 0.5 }); F.ball(a[0], a[1], 1.2, GOLD, '#24120a', 0.5) }
  if (view !== 'side') {
    const front = view === 'front', m = front ? -1 : 1
    footing(A, 8, 4.4, 0); c.translate(0, -1.6)
    for (const k of [-1, 1]) { horseLeg(A, [[k * 2.2, -10], [k * 2.6, -6], [k * 2.6, -2.6]], true); horseLeg(A, [[k * 3.4, -10], [k * 4, -5], [k * 4, run && k > 0 ? 1 : 0]], false) }
    const arm = () => { limb([m * 3.4, -24.6], [m * 6.4, -22], 2.2, C); if (out) sabre([m * 7.4, -24], [m * (front ? 9 : 6), front ? -9 : -39]); else sabre([m * 6.8, -18.6], [m * 8.6, -4]); hand(A, m * 7, out ? -23.6 : -18.8) }
    const rider = () => { plate([[-3.2, -26], [3.2, -26], [3.6, -23], [3, -16.4], [-3, -16.4], [-3.6, -23]], C); stroke([[-3.2, -19.6], [3.2, -19.6]], BELT, 1.2); for (const k of [-1, 1]) { limb([k * 2.8, -17.4], [k * 5.8, -13.6], 2.8, A.hose); limb([k * 5.8, -13.6], [k * 5.6, -8], 2.5, BOOT) } }
    if (!front && out) arm()
    plate([[-5.2, -14], [-3.6, -18], [3.6, -18], [5.2, -14], [4.6, -8.4], [-4.6, -8.4]], H); rider()
    if (front) { plate([[-3, -12], [-2.6, -19.6], [2.6, -19.6], [3, -12]], H); for (const k of [-1, 1]) plate([[k * 2.2, -20], [k * 2.7, -23.4], [k * 1, -21.2]], H); plate([[-2.4, -20.6], [2.4, -20.6], [2.2, -15], [1.3, -10.4], [-1.3, -10.4], [-2.2, -15]], H); fill([[-0.7, -20], [0.7, -20], [0.4, -13], [-0.4, -13]], '#efe6d6') }
    else plate([[-1.4, -16], [1.4, -16], [1.8, -9.4], [0.6, -5], [-1, -4.4], [-1.6, -9.6]], { col: H.deep, ink: H.ink })
    head(hat, A, view, stump, 0, -28.4); if (front || !out) arm(); return
  }
  footing(A, 15, 4, 1); c.translate(0, -1.6)
  plate(run ? [[-12, -15.6], [-17, -17], [-23, -14.6], [-18, -13.8], [-20, -11.2], [-14, -12.4]] : [[-12, -15.6], [-15.4, -14], [-16.4, -5], [-14.4, -6.4], [-13.6, -4.4], [-12.2, -10.4]], { col: H.deep, ink: H.ink })
  const L: [P2[], boolean][] = run
    ? [[[[-8, -9.6], [-14, -7], [-19, -4]], true], [[[7.6, -9.6], [14, -9.6], [19, -6.4]], true], [[[-9.4, -9.6], [-11, -4.6], [-16.6, -0.4]], false], [[[8.4, -9.6], [15, -6.6], [21.4, -3.4]], false]]
    : [[[[-7.4, -9.6], [-9, -5], [-7.6, 0]], true], [[[6.6, -9.6], [7.6, -5], [7.6, 0]], true], [[[-10, -9.6], [-12, -5], [-10.8, 0]], false], [[[8.8, -9.6], [10.6, -5], [10, 0]], false]]
  for (const [p, far] of L) horseLeg(A, p, far)
  plate([[-12.6, -13], [-11, -16], [-5, -16.8], [3, -16], [8, -17.4], [10.6, -13], [9.6, -9.4], [3, -8], [-5, -8.4], [-11, -9]], H)
  c.save(); c.translate(8, -15); c.rotate(run ? 0.24 : 0); c.translate(-8, 15)
  plate([[4, -15.6], [7.4, -22], [10, -26.4], [13.2, -26.6], [16.6, -23.4], [19.8, -19.4], [19.2, -17.4], [16.6, -17.4], [13.4, -20], [12.4, -14], [10, -9.6]], H); plate([[9.4, -25.8], [9.8, -29.4], [11.8, -26.6]], H)
  stroke([[9.6, -25.8], [6.8, -21.4], [4.2, -16.4]], H.deep, 2.2); stroke([[18.6, -18.4], [13.2, -21.6], [11, -24.8]], C.col, 1); c.restore()
  plate([[-6.6, -16], [-5.6, -18.8], [3.4, -18.4], [4.2, -15.6], [3.4, -10.6], [-6, -11]], C, { shade: 0.2 }); trim([[-5.6, -11.8], [3, -11.4]], A.trim, 0.8)
  c.save(); if (out) { c.translate(-1, -18); c.rotate(0.3); c.translate(1, 18) }
  plate([[-3.2, -26], [1.8, -26.1], [2.6, -21.6], [3, -16.8], [0.8, -15.6], [-4.2, -16], [-3.8, -19.4]], C); stroke([[-3.4, -19.8], [2.6, -19.8]], BELT, 1.2); c.restore()
  const lean = out ? 2.6 : 0
  limb([-0.6, -17.6], [3.6, -13.6], 2.9, A.hose); limb([3.6, -13.6], [2.6, -8], 2.6, BOOT); limb([2.6, -7.8], [5, -7.5], 2, BOOT)
  head(hat, A, view, stump, 0.4 + lean, -28.6)
  if (out) { const hitting = pose === 'hit'; limb([1.6, -24], [6.2, -25.4], 2.3, C); limb([6.2, -25.4], [10.4, hitting ? -21 : -27], 2.1, C); sabre([10.8, hitting ? -20.6 : -27.2], hitting ? [25, -13] : [22, -39]); hand(A, 10.6, hitting ? -20.8 : -27) }
  else { limb([-1.6, -24.4], [-3.4, -20.4], 2.3, C); limb([-3.4, -20.4], [-1, -18], 2.1, C); sabre([-0.4, -17.8], [-13, -9.6]); hand(A, -0.8, -18) }
}

// ---------- what flies off ----------
const pieces = (h: Head, weapon: (A: Army) => void): Sculpt['chunk'] => (P, shape) => {
  const A = army(P)
  if (shape === 'head' || shape === 'helmet') { h(A, 'side'); return true }
  if (shape === 'gun') { weapon(A); return true }
  if (shape === 'arm') { limb([-2.8, 0], [2.8, 0], 2.3, A.steel); return true }
  return false
}
const ON_FOOT = { side: 42, up: 44, down: 12 }
export const KNIGHTS: Partial<Record<Hand, Sculpt>> = {
  sword: { body: manAtArms, chunk: pieces(bascinet, A => blade(A, [-5, 0], [7, 0])), box: ON_FOOT, shadow: 1 },
  pike: { body: pikeman, chunk: pieces(kettle, A => longPike(A, [-12, 0], [10, 0])), box: ON_FOOT, shadow: 1 },
  bow: { body: archer, chunk: pieces((A, v) => (A.charge === 'sun' ? hood : cap)(A, v), A => bowAt(A, 0, -9, 9, 2.6, null)), box: ON_FOOT, shadow: 1 },
  lance: { body: knight, chunk: pieces(helm, A => shield(A, 0, 0)), box: { side: 50, up: 60, down: 14 }, shadow: 2.1 },
  sabre: { body: outrider, chunk: pieces((A, v) => (A.charge === 'sun' ? hood : cap)(A, v), A => blade(A, [-5, 0], [6, 0])), box: { side: 46, up: 46, down: 14 }, shadow: 1.8 },
  firepot: { body: firePot, chunk: pieces((A, v) => (A.charge === 'sun' ? hood : cap)(A, v), () => pot(0, 0, 2.6, false)), box: ON_FOOT, shadow: 1 },
  pick: { body: sapperMan, chunk: pieces(kettle, A => pickaxe(A, [-6, 0], [7, 0])), box: ON_FOOT, shadow: 1 },
}

/** A covered supply wagon behind a horse, wheels on the ground at y = 0. t: how far along it is (0 = standing). */
export function wagon(P: F.Pal, t: number) {
  F.inSun(P, () => {
    const A = army(P), H = A.horse, c = g()
    fill([[-30, 2], [34, 2], [30, 5], [-26, 5]], 'rgba(20,16,8,.28)')
    c.save(); c.translate(26, 0)
    horseLeg(A, [[-6, -9], [-7.4, -4.6], [-6, 0]], true); horseLeg(A, [[6, -9], [8, -5], [7, 0]], true); horseLeg(A, [[-8, -9], [-10, -4.6], [-9, 0]], false); horseLeg(A, [[8, -9], [10, -5], [11, -0.6]], false)
    plate([[-11, -14], [-9, -16.8], [4, -16.4], [9, -22.4], [11.4, -23], [17, -17], [16, -14.8], [11.6, -16], [10, -9], [-9, -8.6]], H); stroke([[-12, -12.6], [9, -12.6]], BELT, 1.2); stroke([[7, -19], [9, -10]], BELT, 1.2)
    c.restore()
    rod([10, -8], [32, -11.4], 1.4, A.wood)
    plate([[-24, -13], [11, -13], [9, -6], [-22, -6]], { col: A.wood, ink: '#24140a' })
    plate([[-23, -13], [-22, -22], [-16, -26], [3, -26], [9, -22], [10, -13]], { col: '#efe4c8', ink: '#4a3a22' }, { shade: 0.25 }); trim([[-15.6, -25.6], [-16, -13]], 'rgba(90,70,40,.5)', 0.7); trim([[2.4, -25.6], [3, -13]], 'rgba(90,70,40,.5)', 0.7)
    fill([[-13, -25.8], [0, -25.8], [0, -13], [-13, -13]], A.cloth.col); emblem(A, -6.5, -19, 4)
    for (const x of [-16, 3]) {
      F.ball(x, -5, 5.6, '#5a3a1e', '#24140a', 1); F.ball(x, -5, 3.9, '#b08a56', '#24140a', 0.6)
      for (let i = 0; i < 4; i++) { const a = t * 6 + (i * Math.PI) / 4; stroke([[x - Math.cos(a) * 4.4, -5 - Math.sin(a) * 4.4], [x + Math.cos(a) * 4.4, -5 + Math.sin(a) * 4.4]], '#5a3a1e', 0.9) }
      F.ball(x, -5, 1.3, '#5a3a1e', '#24140a', 0.5)
    }
  })
}

/** A heap of wet straw, alight underneath, its foot at y = 0. burnt: 0 fresh, 1 burnt black and sunk. t: the clock, for the embers. */
export function straw(burnt: number, t: number) {
  const c = g(), h = 1 - burnt * 0.45, mix = (a: number[], b: number[]) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * burnt)).join(',')})`
  const heap = (k: number): P2[] => ([[-13, 0], [-12, -4], [-8, -9.5], [-3, -13], [2, -13.6], [7, -10], [11.4, -4.6], [13, 0], [6, 2.4], [-6, 2.4]] as P2[]).map(([x, y]) => [x * k, y * k * (y < 0 ? h : 1)])
  c.fillStyle = 'rgba(20,16,8,.32)'; c.beginPath(); c.ellipse(4, 1.6, 17, 4.6, 0, 0, TAU); c.fill()
  fill(heap(1.08), '#2c1d0c'); fill(heap(1), mix([190, 146, 58], [54, 44, 34])); fill(heap(0.72).map(([x, y]) => [x - 1.6, y - 2.4 * h]), mix([224, 184, 88], [82, 68, 52]))
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4, x = Math.cos(a) * (3 + (i % 5) * 1.9), y = (-1.5 - ((i * 7) % 10)) * h, w = 3.2 + (i % 3)
    stroke([[x - w / 2, y + Math.sin(a * 3) * 1.6], [x + w / 2, y - Math.sin(a * 3) * 1.6]], i % 3 ? mix([245, 214, 130], [110, 94, 74]) : mix([120, 86, 34], [30, 24, 18]), 0.9, true)
  }
  for (const [x, y, n] of [[-7, -1.6, 0], [0.5, -0.6, 1], [7.5, -2, 2]]) {
    const f = 0.65 + 0.35 * Math.sin(t * 7 + n * 2.1); c.globalAlpha = f * (1 - burnt * 0.6)
    fill([[x - 2.6, y + 1.4], [x - 1.2, y - 2.6 * f], [x, y - 0.8], [x + 1.4, y - 3.4 * f], [x + 2.6, y + 1.4]], '#f0702a'); fill([[x - 1.2, y + 1.2], [x, y - 1.6 * f], [x + 1.2, y + 1.2]], '#ffd45e'); c.globalAlpha = 1
  }
}

// ---------- siege engines, each with its crew ----------
/** One of the crew, his arms out to (hx, hy) from his feet. */
function crewman(A: Army, x: number, y: number, hx: number, hy: number) {
  at(x, y, () => { const near = legs('side', A.hose, BOOT); surcoat(A, 'side', -6.6); near(); head(kettle, A, 'side', false, 1.7, -19.6); limb([0, -15.6], [hx * 0.5, hy * 0.5 - 6], 2.3, A.cloth); limb([hx * 0.5, hy * 0.5 - 6], [hx, hy], 2, A.cloth); hand(A, hx, hy) })
}
const wheel = (x: number, y: number, r: number) => { F.ball(x, y, r, '#5a3a1e', '#24140a', 1); F.ball(x, y, r * 0.68, '#a57c49', '#24140a', 0.6); for (const a of [0.3, 1.87]) stroke([[x - Math.cos(a) * r * 0.75, y - Math.sin(a) * r * 0.75], [x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75]], '#5a3a1e', 1); F.ball(x, y, r * 0.24, '#5a3a1e', '#24140a', 0.5) }
const HIDE: Tone = tone('#8a6a48', '#5f452c', '#ab8a62', '#2a1a0c')
/** A log with an iron ram's head, slung under a long roof of hides on wheels. ready: drawn back. hit: swung home. */
function ram(P: F.Pal, view: F.View, pose: Pose) {
  const A = army(P), k = pose === 'hit' ? 9 : pose === 'ready' ? -7 : 0; footing(A, view === 'side' ? 30 : 14, view === 'side' ? 6 : 8); g().translate(0, -1.4)
  if (view === 'side') {
    for (const x of [-22, 20]) rod([x, -4], [x, -24], 2.4, A.wood)
    crewman(A, -13, -2, 5 + k * 0.4, -12); crewman(A, 6, -2, 5 + k * 0.4, -12)
    rod([-26 + k, -11.4], [28 + k, -11.4], 6, '#7a5230'); for (const x of [-18, -2, 14]) stroke([[x + k, -14.8], [x + k, -8]], '#3a3a40', 1.8)
    plate([[27 + k, -15.6], [33 + k, -15.4], [38 + k, -12], [36 + k, -8.4], [30 + k, -7.4], [27 + k, -8]], A.steel); stroke([[32 + k, -14.4], [35.5 + k, -17.4], [38.6 + k, -14.8]], A.steel.deep, 1.7)
    for (const x of [-16, 12]) stroke([[x, -24], [x + k * 0.8, -14]], '#d9c39a', 0.9)
    rod([-25, -4.6], [24, -4.6], 2.4, A.wood)
    // the roof: hides over a ridge, in the army's cloth along its edge
    plate([[-27, -22], [-22, -33], [20, -33], [26, -22]], HIDE, { shade: 0.2 }); for (const x of [-13, -2, 9]) trim([[x, -33], [x + 1.4, -22]], HIDE.deep, 0.9)
    plate([[-27, -22], [26, -22], [26.6, -18], [21, -20], [15.6, -17.4], [10, -20], [4.6, -17.4], [-1, -20], [-6.4, -17.4], [-12, -20], [-17.4, -17.4], [-23, -20], [-27.6, -18]], A.cloth, { shade: 0.2 }); emblem(A, -1, -27.6, 4.4)
    for (const x of [-18, 15]) wheel(x, -4.6, 5.4)
    return
  }
  const f = view === 'front', y = f ? k * 0.5 : -k * 0.5
  const log = () => { if (f) { F.ball(0, -11 + y, 4.6, '#7a5230', '#24140a', 0.8); plate([[-4, -14 + y], [4, -14 + y], [4.4, -9 + y], [0, -5.4 + y], [-4.4, -9 + y]], A.steel); stroke([[-4, -13 + y], [-7, -11 + y], [-5.6, -8 + y]], A.steel.deep, 1.6); stroke([[4, -13 + y], [7, -11 + y], [5.6, -8 + y]], A.steel.deep, 1.6) } else F.ball(0, -11 + y, 4, '#b98a55', '#24140a', 0.8) }
  for (const x of [-10, 10]) rod([x, -3], [x, -22], 2.4, A.wood)
  crewman(A, -5, -3, 3, -11); crewman(A, 5, -2, -3, -11); log()
  plate([[-14, -20], [0, -34], [14, -20], [11, -18.4], [0, -29], [-11, -18.4]], HIDE, { shade: 0.2 }); plate([[-6, -26], [0, -31.4], [6, -26], [4, -20], [0, -17.6], [-4, -20]], A.cloth, { shade: 0.2 }); emblem(A, 0, -24.6, 2.6)
  for (const x of [-11.4, 11.4]) plate([[x - 1.8, -10], [x + 1.8, -10], [x + 1.8, 0.6], [x - 1.8, 0.6]], { col: '#7a5230', ink: '#24140a' })
}
/** A throwing arm on a wheeled frame. rest and ready: wound down, a stone in its cup. hit: just let go. */
function catapult(P: F.Pal, view: F.View, pose: Pose) {
  const A = army(P), up = pose === 'hit', wood = { col: '#8b5a30', ink: '#24140a' }; footing(A, view === 'side' ? 25 : 14, view === 'side' ? 6 : 8); g().translate(0, -1.4)
  const stone = (x: number, y: number) => { if (!up) { F.ball(x, y, 4, '#8d8778', '#2c2a24', 0.8); F.ball(x - 1.2, y - 1.3, 1.4, '#b5af9e', '#b5af9e', 0) } }
  if (view === 'side') {
    crewman(A, -19, -3, 6, -13)
    rod([-6, -7], [2, -27], 2.6, '#7a5230'); rod([10, -7], [2, -27], 2.6, '#7a5230')
    // the arm turns on the axle by the front wheel: back and low, or up against the crossbar
    const a: P2 = [5, -9], b: P2 = up ? [4, -40] : [-21, -17]; rod(a, b, 3, '#a87443'); plate(up ? [[0, -40], [8.4, -39], [7, -44], [1, -45]] : [[-25.6, -17.6], [-16.6, -19.4], [-18, -14.8], [-24, -13.6]], LEATHER); stone(-21.4, -20)
    if (!up) stroke([[-18, -16], [-14, -7]], '#d9c39a', 1)
    rod([-22, -7], [20, -7], 3.6, A.wood); plate([[-1.4, -29.6], [6, -29.6], [6, -24.4], [-1.4, -24.4]], LEATHER)
    plate([[8, -9.6], [18, -9.6], [18, -1.6], [13, 1.2], [8, -1.6]], A.cloth, { shade: 0.2 }); emblem(A, 13, -5.4, 2.7)
    for (const x of [-15, 2]) wheel(x, -4.6, 5.2)
    crewman(A, 24, 1, -5, -10); return
  }
  const f = view === 'front'
  rod([-9, -4], [-7, -26], 2.6, '#7a5230'); rod([9, -4], [7, -26], 2.6, '#7a5230')
  if (up) { rod([0, -8], [0, -40], 3, '#a87443'); plate([[-4, -39], [4, -39], [3, -44.6], [-3, -44.6]], LEATHER) } else if (!f) { rod([0, -20], [0, -8], 3, '#a87443'); plate([[-4.4, -10], [4.4, -10], [3.4, -5], [-3.4, -5]], LEATHER); stone(0, -10) } else { rod([0, -8], [0, -21], 3, '#a87443'); stone(0, -23) }
  plate([[-9, -29], [9, -29], [9, -24.6], [-9, -24.6]], LEATHER); plate([[-11, -9], [11, -9], [11, -4.4], [-11, -4.4]], wood)
  if (f) { plate([[-5, -10], [5, -10], [5, -2], [0, 1], [-5, -2]], A.cloth, { shade: 0.2 }); emblem(A, 0, -5.8, 2.7) }
  for (const x of [-12.4, 12.4]) plate([[x - 1.8, -10], [x + 1.8, -10], [x + 1.8, 0.6], [x - 1.8, 0.6]], { col: '#7a5230', ink: '#24140a' })
  crewman(A, -19, 0, 6, -10); crewman(A, 18, 1, -5, -10)
}
/** What flies off a wrecked engine: beams and wheels. */
const timber: Sculpt['chunk'] = (_, shape) => { if (shape === 'head' || shape === 'helmet') wheel(0, 0, 5); else rod([-8, 0], [shape === 'gun' ? 14 : 8, 0], 2.8, '#8b5a30'); return true }
KNIGHTS.ram = { body: ram, chunk: timber, box: { side: 46, up: 42, down: 14 }, shadow: 3 }
KNIGHTS.catapult = { body: catapult, chunk: timber, box: { side: 36, up: 52, down: 14 }, shadow: 2.6 }
/** An arrow maker's open shed: a thatched roof on posts, staves leaning on it, bundles of arrows in front. gone: a black frame. */
export function workshop(c: CanvasRenderingContext2D, gone: boolean) {
  const p = (l: P2[], col: string, ink = '#24140a', w = 1.4) => { c.beginPath(); l.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = col; c.fill(); if (ink) { c.strokeStyle = ink; c.lineWidth = w; c.stroke() } }
  const bar = (a: P2, b: P2, w: number, col: string) => { c.lineCap = 'butt'; for (const [k, s] of [[w + 1.6, '#24140a'], [w, col]] as const) { c.strokeStyle = s; c.lineWidth = k; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke() } }
  c.lineJoin = 'round'; c.fillStyle = gone ? 'rgba(26,20,14,.7)' : 'rgba(30,24,10,.32)'; c.beginPath(); c.ellipse(4, 12, 48, 17, 0, 0, TAU); c.fill()
  if (gone) {
    for (const [a, b] of [[[-34, 14], [-30, -14]], [[32, 14], [27, -8]], [[-26, 18], [14, 2]], [[-8, 16], [30, 12]], [[-30, -2], [4, 12]]] as [P2, P2][]) bar(a, b, 4, '#2c241c')
    for (const [x, y] of [[-14, 12], [10, 9], [22, 14]]) { c.fillStyle = '#e06a2a'; c.beginPath(); c.arc(x, y, 2, 0, TAU); c.fill() }
    return
  }
  p([[-34, -14], [34, -14], [34, 8], [-34, 8]], '#4a3522'); for (const x of [-30, -20, -10, 0, 10, 20, 30]) bar([x, 7], [x + 3, -13], 1.6, '#c9a066') // staves, stood along the back wall
  for (const x of [-34, 34]) bar([x, 14], [x, -16], 4.4, '#7a5633')
  p([[-46, -12], [-33, -38], [33, -38], [46, -12], [38, -8], [30, -12], [20, -8], [10, -12], [0, -8], [-10, -12], [-20, -8], [-30, -12], [-38, -8]], '#a88a4a'); p([[-46, -12], [-33, -38], [-14, -38], [-20, -8], [-30, -12], [-38, -8]], '#d0b266', '')
  c.strokeStyle = 'rgba(80,56,20,.5)'; c.lineWidth = 1.2; for (let i = -4; i < 5; i++) { c.beginPath(); c.moveTo(i * 7.6, -37); c.lineTo(i * 10, -11); c.stroke() }
  for (const [x, y] of [[-20, 15], [0, 18], [19, 14]]) { p([[x - 7, y - 13], [x + 7, y - 13], [x + 4, y], [x + 6, y + 8], [x - 6, y + 8], [x - 4, y]], '#e6d3a4'); bar([x - 5, y], [x + 5, y], 2, '#7c3aa8'); c.fillStyle = '#f6f0ff'; for (const d of [-4.5, 0, 4.5]) c.fillRect(x + d - 1.4, y - 15, 2.8, 5) }
}
/** A beacon on a height: a cairn, logs stacked round an iron basket, and the fire that calls riders. gone: it has been put out. */
export function beacon(c: CanvasRenderingContext2D, gone: boolean, t: number) {
  const p = (l: P2[], col: string, w = 1.3) => { c.beginPath(); l.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = col; c.fill(); if (w) { c.strokeStyle = '#24140a'; c.lineWidth = w; c.stroke() } }
  const bar = (a: P2, b: P2, w: number, col: string) => { c.lineCap = 'butt'; for (const [k, s] of [[w + 1.6, '#24140a'], [w, col]] as const) { c.strokeStyle = s; c.lineWidth = k; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke() } }
  c.lineJoin = 'round'
  if (!gone) { const r = 150 + Math.sin(t * 7) * 6 + Math.sin(t * 17) * 4, g = c.createRadialGradient(0, -48, 4, 0, -30, r); g.addColorStop(0, 'rgba(255,190,90,.5)'); g.addColorStop(0.35, 'rgba(255,150,60,.2)'); g.addColorStop(1, 'rgba(255,140,50,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, -30, r, 0, TAU); c.fill() }
  c.fillStyle = 'rgba(20,24,40,.35)'; c.beginPath(); c.ellipse(5, 12, 46, 16, 0, 0, TAU); c.fill()
  // the cairn
  p([[-36, 12], [-27, -12], [27, -12], [37, 12], [14, 19], [-15, 19]], '#8f8d88'); p([[-27, -12], [27, -12], [20, -4], [-21, -4]], '#c9c8c4', 0.8)
  c.strokeStyle = 'rgba(36,28,30,.55)'; c.lineWidth = 1.1; for (const [a, b] of [[[-31, 2], [33, 3]], [[-14, -4], [-16, 3]], [[8, -4], [10, 3]], [[-4, 3], [-5, 18]], [[22, 3], [20, 15]], [[-22, 3], [-24, 14]]] as [P2, P2][]) { c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke() }
  const wood = gone ? ['#2a2420', '#3a322c'] : ['#7a5230', '#96693e']
  for (const x of [-20, -10, 10, 20]) bar([x, -8], [x * 0.42, gone ? -34 : -44], 4.6, wood[(x / 10) & 1])
  bar([0, -7], [0, -46], 4.6, wood[1])
  p([[-19, -46], [19, -46], [13, -32], [-13, -32]], '#3a3a40'); for (const x of [-9, 0, 9]) bar([x, -45], [x * 0.75, -33], 1.2, '#6a6a72')
  if (gone) {
    p([[-17, -47], [-8, -52], [3, -50], [12, -53], [17, -46]], '#e8f0f6')
    for (let i = 0; i < 3; i++) { const k = (t * 0.25 + i / 3) % 1; c.fillStyle = `rgba(120,120,128,${0.32 * (1 - k)})`; c.beginPath(); c.arc(Math.sin(i * 2 + k * 4) * 7, -54 - k * 60, 5 + k * 12, 0, TAU); c.fill() }
    return
  }
  const tongue = (x: number, w: number, h: number, col: string, k: number) => { const s = Math.sin(t * 9 + k) * w * 0.35, H = h * (0.88 + 0.12 * Math.sin(t * 13 + k * 3)); c.fillStyle = col; c.beginPath(); c.moveTo(x - w, -44); c.quadraticCurveTo(x - w * 1.1, -44 - H * 0.5, x + s, -44 - H); c.quadraticCurveTo(x + w * 1.2, -44 - H * 0.45, x + w, -44); c.closePath(); c.fill() }
  tongue(-8, 9, 34, '#d8481c', 0); tongue(8, 9, 38, '#d8481c', 2); tongue(0, 13, 56, '#f0702a', 4); tongue(-3, 8, 38, '#ffb347', 1); tongue(3, 6, 26, '#ffe9a8', 5)
  for (let i = 0; i < 5; i++) { const k = (t * 0.7 + i * 0.21) % 1; c.fillStyle = `rgba(255,200,110,${1 - k})`; c.fillRect(Math.sin(i * 5 + t * 2) * 14, -70 - k * 60, 2, 2) }
}
