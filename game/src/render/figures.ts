// The toy soldiers themselves: upright molded-plastic figures on a top-down table,
// ported from the art mock-up. Pure drawing, no game rules. Every function draws into
// the context set with setCtx(), in local coordinates where the figure's feet sit at
// (0, 0), up is -y, and side views face +x.

import { LOOK, type IconMark, type IconShape, type GearColors, type Kit, type Shared, type TankLook, type UnitIcon } from '../data/look'
import { SCULPTS } from '../data/sculpts'
import { lifted } from './light'
import { STATS, bodyOf, handOf, type Hand, type Posture } from '../data/stats'
import { GEAR, GEAR_DEFAULT, HATS, PACKS, TANK_KIT, TURRETS, HULLS, WORN, type VShape, type GearPiece, type GearPt, type GearShape } from '../data/gear'

const TAU = Math.PI * 2
let ctx: CanvasRenderingContext2D
export function setCtx(c: CanvasRenderingContext2D) { ctx = c }

type Team = 'khaki' | 'olive' | 'ally'
type Tones = { col: string; deep: string; light: string; ink: string; tread: string }
/** The colours one figure is drawn in. With gear (see dressed), it is also drawn in light and shade with a bold edge. */
export interface Pal extends Tones { side?: Team; own?: Pal; gear?: Record<keyof GearColors, Tones> }
// team colors live in data/look.ts so the unit lab can tune them
export const BASE_PAL: Record<'khaki' | 'olive' | 'ally', Pal> = { get khaki() { return LOOK.khaki }, get olive() { return LOOK.olive }, get ally() { return LOOK.ally } } as Record<'khaki' | 'olive' | 'ally', Pal>
/** Burnt-out hulls. */
export const CHAR: Pal = LOOK.char

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const rnd = (a: number, b: number) => a + Math.random() * (b - a)
function shade(hex: string, f: number, dirt: number) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255
  r *= f; g *= f; b *= f
  r += (122 - r) * dirt; g += (100 - g) * dirt; b += (68 - b) * dirt
  return '#' + [r, g, b].map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('')
}
// Each figure gets its own slightly different shade and a bit of dirt, like a bag of worn toys.
export function variedPal(side: 'khaki' | 'olive' | 'ally'): Pal {
  const B = BASE_PAL[side], f = 1 - LOOK.colorDrift * 0.57 + Math.random() * LOOK.colorDrift, d = Math.random() * LOOK.dirtDrift
  return { side, col: shade(B.col, f, d), deep: shade(B.deep, f, d), light: shade(B.light, f, d), ink: B.ink, tread: shade(B.tread, f, d) }
}
// a gear colour's own shades: body, dark side, light side, outline
function tones(c: string, by: number): Tones { const s = (f: number) => lifted(shade(c, f, 0), by); return { col: s(1), deep: s(0.72), light: s(1.35), ink: shade(c, 0.3, 0), tread: s(0.55) } }
/** The same man in light and shade, his gear in its own colours. by: how much brighter he is drawn (on dark ground). */
export function dressed(own: Pal, by = 1): Pal {
  const g = LOOK.gearColors[own.side ?? 'khaki'], some = 1 + (by - 1) * 0.5 // gear less than the man, or brown turns orange
  return { ...own, own, col: lifted(own.col, by), deep: lifted(own.deep, by), light: lifted(own.light, by), gear: { helmet: tones(g.helmet, some), gun: tones(g.gun, some), straps: tones(g.straps, some), pack: tones(g.pack, some) } }
}
const wear = (P: Pal, what: keyof GearColors): Pal => P.gear?.[what] ?? P
// ---------- light and shade ----------
// SUNNY while a dressed figure is drawn: its parts get a dark side and a sunlit strip. It is drawn twice, first with every
// outline BOLD wider: what the second drawing leaves showing of that is one bold edge round the whole figure.
let SUNNY = false, BOLD = 0
const EDGE_INK = '#1b1420', line = (ink: string) => (BOLD ? EDGE_INK : ink)
const SUN = [-0.82, -0.57] // towards the sun on the screen: top left, like the shadows on the ground
/** Which side the sun is on from here (the painted scenes have theirs in the picture); the map's is always on the left. */
export function sunFrom(side: 'left' | 'right') { SUN[0] = side === 'left' ? -0.82 : 0.82 }
/** For sculpts drawn elsewhere (knights.ts): the canvas in use, the bold edge being drawn just now (0 = none), and the outline colour to use. */
export const pen = () => ctx
export const boldNow = () => BOLD
export const inkNow = (c: string) => line(c)
export function inSun(P: Pal, f: () => void) {
  if (!P.gear || SUNNY) return f()
  SUNNY = true
  try {
    if (LOOK.edge) { const log = partLog, ghosts = GHOSTS; partLog = null; GHOSTS = false; BOLD = LOOK.edge; try { f() } finally { BOLD = 0; partLog = log; GHOSTS = ghosts } }
    f()
  } finally { SUNNY = false }
}
/** The sun's direction in the coordinates being drawn in (figures are mirrored, turned and squashed). */
function sunHere(): [number, number] {
  const m = ctx.getTransform(), k = (Math.hypot(m.a, m.b) || 1) / ((m.a * m.d - m.b * m.c) || 1)
  return [(m.d * SUN[0] - m.c * SUN[1]) * k, (m.a * SUN[1] - m.b * SUN[0]) * k]
}
const darkSide = () => `rgba(58,26,20,${LOOK.shade})`, sunStrip = () => `rgba(255,232,170,${LOOK.sunlit})`
/** Light and shade on a ball, an oval or (dome) its top half: a crescent away from the sun and a bright spot towards it. */
function roundShade(x: number, y: number, rx: number, ry: number, rot = 0, dome = false) {
  if (!SUNNY || BOLD || Math.min(rx, ry) < 1.2) return
  const [sx, sy] = sunHere(), c = Math.cos(rot), s = Math.sin(rot), away = Math.atan2(-(sy * c - sx * s), -(sx * c + sy * s))
  const at = (u: number, v: number, i: number) => { if (dome) v = Math.min(0, v); const px = u * rx, py = v * ry, X = x + px * c - py * s, Y = y + px * s + py * c; if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y) }
  ctx.fillStyle = darkSide(); ctx.beginPath()
  const N = 10, ca = Math.cos(away), sa = Math.sin(away)
  for (let i = 0; i <= 2 * N; i++) { // out along the rim, back along a flatter curve
    const a = ((i <= N ? i : 2 * N - i) / N - 0.5) * Math.PI, out = Math.cos(a) * (i <= N ? 1 : 0.22), side = Math.sin(a)
    at(out * ca - side * sa, out * sa + side * ca, i)
  }
  ctx.fill()
  if (Math.min(rx, ry) > 2) { ctx.fillStyle = sunStrip(); ctx.beginPath(); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; at(-ca * 0.46 + Math.cos(a) * 0.42, -sa * 0.46 + Math.sin(a) * 0.38, i) } ctx.fill() }
}
export type Grime = { x: number; y: number; r: number; light: boolean }[]
export const makeGrime = (): Grime => Array.from({ length: 9 }, () => ({ x: rnd(-1.4, 1.4), y: rnd(-15.2, -11), r: rnd(0.35, 0.9), light: Math.random() < 0.45 }))
let GRIME: Grime | null = null

// The kit (gear, weapon, pose and own sizes) of the soldier type being drawn. Outside a figure
// it is a blank kit, so tanks and shared shapes follow the All soldiers settings.
const BLANK: Kit = { own: {}, parts: {}, hat: 'pot', pack: 'none', canteen: false, pouches: false, bandolier: false, crossbelts: false, radio: false, plates: false, kneepads: false, gun: '', gunLength: 1, gunThick: 1, bayonet: false, lean: 0, stride: 1 }
let K: Kit = BLANK
// a unit's own kit, or (for a unit with none yet) the kit of the body it uses
export function kitOf(kind: string): Kit | undefined { const k = kind === 'rifleAim' ? 'rifle' : kind === 'engineerWork' ? 'engineer' : kind, kits = LOOK.kits as Record<string, Kit>; return kits[k] ?? kits[handOf(k) ?? bodyOf(k)] }
// a look number for one soldier type: its own value if it has one, else the All soldiers value
export function lk(kind: string, key: Shared): number { return kitOf(kind)?.own[key] ?? LOOK[key] }
const lv = (key: Shared) => K.own[key] ?? LOOK[key]
function withKit<T>(kind: string, f: () => T): T { const was = K; K = kitOf(kind) ?? BLANK; try { return f() } finally { K = was } }

// ---------- posable parts ----------
// Every soldier has the same bones in every pose and facing: head, torso, both arms, both legs
// and shins, and the weapon. Each can be moved and turned in the unit lab, separately for every
// pose (walk = standing or walking, fire = firing) and facing (side, front, back). A kit stores
// them under keys like 'fire.side.weapon'; (px, py) is the pivot the part turns around (neck,
// shoulder, hip, grip). The torso carries the whole upper body. A bone the sculpt hides (a far
// arm, a leg behind the body) is left off until it is posed. The lab asks for the pivots of the
// parts it just drew to place its handles.
export type PartName = 'head' | 'torso' | 'weapon' | 'arm1' | 'arm2' | 'leg1' | 'leg2' | 'shin1' | 'shin2'
let POSE = 'walk.side'
let partLog: { key: string; m: DOMMatrix; px: number; py: number }[] | null = null
export function logParts() { partLog = [] }
export function takeParts() { const l = partLog ?? []; partLog = null; return l }
let REACH = 1 // the posed limb's length (1 = as sculpted)
// the unit lab shows parts that are left off until posed (a far arm, a leg hidden behind the body) faintly
let GHOSTS = false
export function showHiddenParts(on: boolean) { GHOSTS = on }
function part(name: PartName, px: number, py: number, f: () => void, hidden = false) {
  const key = `${POSE}.${name}`, fx = K.parts[key], was = REACH
  if (hidden && !fx && !GHOSTS) return
  if (partLog && !partLog.some(p => p.key === key)) partLog.push({ key, m: ctx.getTransform(), px, py })
  REACH = fx?.len ?? 1
  if (!fx) { if (hidden) { ctx.save(); ctx.globalAlpha *= 0.35 } try { f() } finally { REACH = was; if (hidden) ctx.restore() } return }
  ctx.save(); ctx.translate(px + fx.x, py + fx.y); ctx.rotate((fx.r * Math.PI) / 180); ctx.translate(-px, -py)
  try { f() } finally { ctx.restore(); REACH = was }
}
function mark(name: PartName, px: number, py: number) { const key = `${POSE}.${name}`; if (partLog && !partLog.some(p => p.key === key)) partLog.push({ key, m: ctx.getTransform(), px, py }) }
// a leg from the hip: [hip, foot] or [hip, knee, foot] with widths [thigh, shin]. It turns at the
// hip (legN); a bent leg's shin also turns at the knee (shinN) and follows the thigh.
// A straight leg gets a knee halfway down once its shin is posed.
function leg(n: 1 | 2, p: number[][], w: number[], c: string, ink: string, hidden = false) {
  part(`leg${n}`, p[0][0], p[0][1], () => {
    const [h, k] = p, kx = h[0] + (k[0] - h[0]) * REACH, ky = h[1] + (k[1] - h[1]) * REACH
    if (p.length < 3) {
      const mx = (h[0] + kx) / 2, my = (h[1] + ky) / 2
      if (!K.parts[`${POSE}.shin${n}`]) {
        mark(`shin${n}`, mx, my)
        limb(h[0], h[1], kx, ky, w[0], c, ink)
        if (K.kneepads) pad(h[0] + (kx - h[0]) * 0.48, h[1] + (ky - h[1]) * 0.48, kx - h[0], ky - h[1], w[0], c, ink)
        return
      }
      limb(h[0], h[1], mx, my, w[0], c, ink)
      part(`shin${n}`, mx, my, () => {
        const fx = mx + (kx - mx) * REACH, fy = my + (ky - my) * REACH
        limb(mx, my, fx, fy, w[0], c, ink)
        if (K.kneepads) pad(mx, my, fx - mx, fy - my, w[0], c, ink)
      })
      return
    }
    limb(h[0], h[1], kx, ky, w[0], c, ink)
    const f = p[2]; ctx.save(); ctx.translate(kx - k[0], ky - k[1])
    part(`shin${n}`, k[0], k[1], () => {
      const fx = k[0] + (f[0] - k[0]) * REACH, fy = k[1] + (f[1] - k[1]) * REACH
      limb(k[0], k[1], fx, fy, w[1] ?? w[0], c, ink)
      if (K.kneepads) pad(k[0], k[1], fx - k[0], fy - k[1], w[1] ?? w[0], c, ink)
    })
    ctx.restore()
  }, hidden)
}
// a modern knee pad: a hard-shell block, wider than the leg, over the knee at (x, y), lined up with the leg (dx, dy)
function pad(x: number, y: number, dx: number, dy: number, w: number, c: string, ink: string) {
  const L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, u = Math.min(1.4, L * 0.2)
  limb(x - ux * u * 0.4, y - uy * u * 0.4, x + ux * u, y + uy * u, w + 1, c, ink)
  ctx.strokeStyle = line(ink); ctx.lineWidth = 0.4; ctx.beginPath(); ctx.moveTo(x + ux * u * 0.3 - uy * w * 0.4, y + uy * u * 0.3 + ux * w * 0.4); ctx.lineTo(x + ux * u * 0.3 + uy * w * 0.4, y + uy * u * 0.3 - ux * w * 0.4); ctx.stroke()
}
// boot dirt is painted where the sculpted feet are, so it is left off once the legs are posed
const legsPosed = () => Object.keys(K.parts).some(k => k.startsWith(POSE + '.leg') || k.startsWith(POSE + '.shin'))
// an arm: a limb from the shoulder end (x1, y1), stretched by the posed arm length
const arm = (x1: number, y1: number, x2: number, y2: number, w: number, c: string, ink: string) => limb(x1, y1, x1 + (x2 - x1) * REACH, y1 + (y2 - y1) * REACH, w, c, ink)

// ---------- primitives ----------
// limbs are hard-edged molded slabs with chamfered corners, not rubber tubes (Matt: round ends looked elastic)
export function limb(x1: number, y1: number, x2: number, y2: number, w: number, c: string, ink: string) {
  let dx = x2 - x1, dy = y2 - y1; const L = Math.hypot(dx, dy) || 0.001; dx /= L; dy /= L
  const nx = -dy, ny = dx, h = w / 2, e = h * 0.45, ch = h * lv('chamfer')
  const pts = [[-e, -h * 0.5], [-e + ch, -h], [L + e - ch, -h], [L + e, -h * 0.5], [L + e, h * 0.5], [L + e - ch, h], [-e + ch, h], [-e, h * 0.5]]
  ctx.beginPath()
  pts.forEach(([a, b], i) => { const x = x1 + dx * a + nx * b, y = y1 + dy * a + ny * b; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y) })
  ctx.closePath(); ctx.lineJoin = 'miter'; ctx.fillStyle = c; ctx.fill()
  if (SUNNY && !BOLD && w > 1.3) {
    const [sx, sy] = sunHere(), o = sx * nx + sy * ny > 0 ? 1 : -1 // which long edge faces the sun
    const strip = (col: string, s: number[][]) => { ctx.fillStyle = col; ctx.beginPath(); s.forEach(([a, b], i) => { const x = x1 + dx * a + nx * b * o, y = y1 + dy * a + ny * b * o; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y) }); ctx.fill() }
    strip(darkSide(), [[-e, 0], [L + e, 0], [L + e, -h * 0.5], [L + e - ch, -h], [-e + ch, -h], [-e, -h * 0.5]])
    strip(sunStrip(), [[-e, h * 0.5], [-e + ch, h], [L + e - ch, h], [L + e, h * 0.5]])
    ctx.beginPath(); pts.forEach(([a, b], i) => { const x = x1 + dx * a + nx * b, y = y1 + dy * a + ny * b; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y) }); ctx.closePath()
  }
  ctx.strokeStyle = line(ink); ctx.lineWidth = lv('outline') * (SUNNY && !BOLD ? 0.75 : 1) + BOLD; ctx.stroke()
}
function gun(x1: number, y1: number, x2: number, y2: number, w: number, ink: string) { ctx.lineCap = 'butt'; ctx.strokeStyle = line(ink); ctx.lineWidth = w + BOLD; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke() }
export function ball(x: number, y: number, r: number, c: string, ink?: string | null, lw = 0.8) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); if (SUNNY) { roundShade(x, y, r, r); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU) } if (ink) { ctx.strokeStyle = line(ink); ctx.lineWidth = lw + BOLD; ctx.stroke() } }
export function ell(x: number, y: number, rx: number, ry: number, c: string, ink?: string | null, lw = 0.8, rot = 0) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); ctx.fill(); if (ink) { ctx.strokeStyle = line(ink); ctx.lineWidth = lw + BOLD; ctx.stroke() } }
function rr(x: number, y: number, w: number, h: number, r: number) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath() }
export function blob(x: number, y: number, r: number, n: number[]) {
  ctx.beginPath(); const L = n.length
  for (let i = 0; i <= L; i++) { const a0 = (i / L) * TAU, r0 = r * n[i % L], a1 = ((i + 0.5) / L) * TAU, r1 = (r * (n[i % L] + n[(i + 1) % L])) / 2; const px = x + Math.cos(a0) * r0, py = y + Math.sin(a0) * r0; if (!i) ctx.moveTo(px, py); else ctx.quadraticCurveTo(px, py, x + Math.cos(a1) * r1, y + Math.sin(a1) * r1) }
  ctx.closePath()
}

// upright plastic base: a short disc
function baseDisc(cx: number, rx: number, ry: number, P: Pal) {
  if (P.gear) P = { ...P, col: P.deep, deep: P.tread } // darker, so the man stands out from it
  ctx.fillStyle = P.deep; ctx.beginPath(); ctx.ellipse(cx, 0, rx, ry, 0, 0, Math.PI); ctx.lineTo(cx - rx, -1.6); ctx.lineTo(cx + rx, -1.6); ctx.closePath(); ctx.fill()
  ctx.strokeStyle = line(P.ink); ctx.lineWidth = 0.8 + BOLD; ctx.beginPath(); ctx.ellipse(cx, 0, rx, ry, 0, 0, Math.PI); ctx.moveTo(cx - rx, 0); ctx.lineTo(cx - rx, -1.6); ctx.moveTo(cx + rx, 0); ctx.lineTo(cx + rx, -1.6); ctx.stroke()
  ell(cx, -1.6, rx, ry, P.col, P.ink, 0.6)
  ctx.fillStyle = dirtCol('120,96,62', .38); ctx.beginPath(); ctx.ellipse(cx + rx * 0.15, -1.3, rx * 0.8, ry * 0.7, 0, 0, TAU); ctx.fill()
  ctx.fillStyle = dirtCol('70,55,35', .25); ctx.beginPath(); ctx.ellipse(cx, 0.2, rx, ry * 0.5, 0, 0, Math.PI); ctx.fill()
  ctx.strokeStyle = shineCol(0.77); ctx.lineWidth = 0.7; ctx.beginPath(); ctx.ellipse(cx, -1.6, rx * 0.75, ry * 0.6, 0, Math.PI * 1.05, Math.PI * 1.55); ctx.stroke()
}
const shineCol = (k: number) => `rgba(255,250,235,${(lv('shine') * k).toFixed(3)})`
const dirtCol = (rgb: string, a: number) => `rgba(${rgb},${Math.min(1, a * lv('grime')).toFixed(3)})`
function small(x: number, y: number, f: () => void) { ctx.save(); ctx.translate(x, y + 0.9); ctx.scale(lv('headSize'), lv('headSize')); ctx.translate(-x, -y); f(); ctx.restore() }
export function headSide(x: number, y: number, P: Pal) {
  small(x, y, () => { ball(x, y, 2.3, P.col, P.ink, 0.7); hatSide(x, y, P, K.hat) })
}
// hats come from the shape lists in data/gear.ts (HATS), drawn round the head's centre (x, y)
const hatOf = (): GearPiece => HATS[K.hat] ?? HATS.pot
function hatSide(x: number, y: number, P: Pal, hat: string) { gearAt((HATS[hat] ?? HATS.pot).side, x, y, wear(P, 'helmet'), false, 1) }
function headFront(x: number, y: number, P: Pal) {
  small(x, y, () => {
    const { light, ink } = P
    ball(x, y, 2.5, light, ink, 0.7)
    gearAt(hatOf().front, x, y, wear(P, 'helmet'), false, 1)
  })
}
// from behind: the neck, then the hat's back view (which draws the back of the head unless the hat covers it)
function headBack(x: number, y: number, P: Pal) {
  small(x, y, () => { limb(x, y + 1.5, x, y + 2.6, 2, P.deep, P.ink); gearAt(hatOf().back, x, y, wear(P, 'helmet'), false, 1) })
}
const BRASS = '#b89a4a', STEEL = '#8c8a7c'
// ---------- held gear: drawn from the shape lists in data/gear.ts ----------
export function gearColor(c: string, P: Pal, k = 1): string {
  switch (c) {
    case 'col': return P.col
    case 'deep': return P.deep
    case 'light': return P.light
    case 'ink': return P.ink
    case 'tread': return P.tread
    case 'steel': return STEEL
    case 'brass': return BRASS
    case 'shine': return shineCol(k)
    case 'flame': return 'rgba(255,170,60,.95)'
    default: return c
  }
}
// draw a shape list; m places a point, s scales widths and sizes, flip turns boxes over with a flipped line
function drawShapes(list: GearShape[], m: (p: GearPt) => number[], s: number, flip: number, P: Pal, lit: boolean) {
  for (const g of list) {
    if (g.lit && !lit) continue
    const col = (d: string) => gearColor(g.c ?? d, P, g.k)
    if (g.s === 'slab' || g.s === 'bar') {
      const [a, b] = m(g.a), [c, d] = m(g.b)
      if (g.s === 'slab') limb(a, b, c, d, g.w * s, col('deep'), P.ink); else gun(a, b, c, d, g.w * s, col('ink'))
    } else if (g.s === 'ball') { const [x, y] = m(g.p); ball(x, y, g.r * s, col('ink'), g.line ? P.ink : null, g.line) }
    else if (g.s === 'box') {
      const [x, y] = m(g.p), h = g.h * s * flip
      ctx.fillStyle = col('deep')
      if (!g.r && !g.line) ctx.fillRect(x, Math.min(y, y + h), g.w * s, Math.abs(h))
      else { rr(x, Math.min(y, y + h), g.w * s, Math.abs(h), g.r ?? 0); ctx.fill(); if (g.line) { ctx.strokeStyle = line(P.ink); ctx.lineWidth = g.line + BOLD; ctx.stroke() } }
    } else if (g.s === 'ell') {
      const [x, y] = m(g.p), D = Math.PI / 180
      ctx.beginPath(); ctx.ellipse(x, y, g.rx * s, g.ry * s, (g.rot ?? 0) * D * flip, (g.a0 ?? 0) * D, (g.a1 ?? 360) * D)
      if (g.close) ctx.closePath()
      if (g.open) { ctx.strokeStyle = col('ink'); ctx.lineWidth = g.line ?? 0.6; ctx.stroke() }
      else {
        ctx.fillStyle = col('deep'); ctx.fill()
        const whole = (g.a1 ?? 360) - (g.a0 ?? 0) >= 360, dome = g.a0 === 180 && g.a1 === 360
        if (SUNNY && (whole || dome)) { roundShade(x, y, g.rx * s, g.ry * s, (g.rot ?? 0) * D * flip, dome); ctx.beginPath(); ctx.ellipse(x, y, g.rx * s, g.ry * s, (g.rot ?? 0) * D * flip, (g.a0 ?? 0) * D, (g.a1 ?? 360) * D); if (g.close) ctx.closePath() }
        if (g.line) { ctx.strokeStyle = line(P.ink); ctx.lineWidth = g.line + BOLD; ctx.stroke() } }
    } else {
      const pts = g.pts.map(m), curve = g.curve ?? [], cubic = g.cubic ?? []
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1])
      for (let i = 1; i < pts.length; i++) {
        if (cubic.includes(i) && i + 2 < pts.length) { ctx.bezierCurveTo(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], pts[i + 2][0], pts[i + 2][1]); i += 2 }
        else if (curve.includes(i) && i + 1 < pts.length) { ctx.quadraticCurveTo(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]); i++ }
        else ctx.lineTo(pts[i][0], pts[i][1])
      }
      if (g.open) { ctx.strokeStyle = col('ink'); ctx.lineWidth = g.line ?? 0.6; ctx.stroke() }
      else { ctx.closePath(); ctx.fillStyle = col('deep'); ctx.fill(); if (g.line) { ctx.strokeStyle = line(P.ink); ctx.lineWidth = g.line + BOLD; ctx.stroke() } }
    }
  }
}
// the piece a hand holds (or, for 'tanks', the flamer wears): the kit's style if it fits, else the default
function gearFor(hand: string): GearPiece {
  const want = hand === 'flame' ? GEAR_DEFAULT.flame : K.gun, g = GEAR[want], on = hand === 'tanks' ? 'back' : 'hands'
  return g && g.on === on ? g : GEAR[GEAR_DEFAULT[hand] ?? 'rifle']
}
// a held piece along the line from the grip (x1, y1) to the muzzle (x2, y2), stretched by the kit's length and thickness
function gearLine(g: GearPiece, view: GearShape[] | undefined, x1: number, y1: number, x2: number, y2: number, P: Pal, lit = false) {
  P = wear(P, 'gun')
  const L = K.gunLength, T = K.gunThick
  let ax = x1, ay = y1, bx = x1 + (x2 - x1) * L, by = y1 + (y2 - y1) * L
  if (g.mid) { const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, hx = (x2 - x1) / 2 * L, hy = (y2 - y1) / 2 * L; ax = mx - hx; ay = my - hy; bx = mx + hx; by = my + hy }
  const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1, flip = !g.noFlip && dx < 0 ? -1 : 1, sa = len / (g.len || 1)
  const was = ctx.getTransform(); ctx.translate(ax, ay); ctx.rotate(Math.atan2(dy, dx))
  drawShapes(view ?? g.side, p => [p[2] === 1 ? len + p[0] : p[2] === -1 ? p[0] : p[0] * sa, p[1] * T * flip], T, flip, P, lit)
  ctx.setTransform(was)
}
// a piece seen end-on, or worn on the back, around the point (x, y)
function gearAt(view: GearShape[] | undefined, x: number, y: number, P: Pal, lit = false, scale = K.gunThick) {
  if (!view?.length) return
  drawShapes(view, p => [x + p[0] * scale, y + p[1] * scale], scale, 1, P, lit)
}
// one view of a piece at its own size, for the gear maker: a held piece along x from its grip (0) to its
// muzzle (len), anything else round (0, 0)
export function drawPieceView(g: GearPiece, view: string, P: Pal, line: boolean, lit = true) {
  const list = (g as unknown as Record<string, GearShape[] | undefined>)[view]; if (!list) return
  const was = K; K = BLANK
  try { if (line) gearLine(g, list, 0, 0, g.len, 0, P, lit); else gearAt(list, 0, 0, P, lit, 1) } finally { K = was }
}
// (x1, y1) is the butt, (x2, y2) the muzzle. The kit picks the style, length and thickness.
export function rifle(x1: number, y1: number, x2: number, y2: number, P: Pal) {
  gearLine(gearFor('rifle'), undefined, x1, y1, x2, y2, P)
  if (K.bayonet) gearLine(GEAR.bayonet, undefined, x1, y1, x2, y2, P)
}
function belt(pts: number[][]) { for (const [x, y] of pts) { ctx.fillStyle = '#5a4512'; ctx.fillRect(x - 0.9, y - 0.5, 1.8, 1.2); ctx.fillStyle = BRASS; ctx.fillRect(x - 0.6, y - 0.4, 1.2, 0.9) } }
export function mgSide(x0: number, y0: number, x1: number, y1: number, P: Pal) { gearLine(gearFor('mg'), undefined, x0, y0, x1, y1, P) }
// flamethrower kit: two fuel tanks on the back, a wand with a pilot nozzle
// fuel tanks: twin (two cylinders), single (one fat cylinder) or triple
function tanksSide(x: number, y: number, P: Pal) { gearAt(gearFor('tanks').side, x, y, P) }
function tanksBack(x: number, y: number, P: Pal) { gearAt(gearFor('tanks').rear, x, y, P) }
function wand(x1: number, y1: number, x2: number, y2: number, P: Pal, lit: boolean) { gearLine(gearFor('flame'), undefined, x1, y1, x2, y2, P, lit) }
// ---------- worn gear: packs, straps, pouches, canteen and radio, from the shape lists in data/gear.ts ----------
const packOf = (): GearPiece => PACKS[K.pack] ?? PACKS.none
const WORN_ORDER = ['plates', 'crossbelts', 'bandolier', 'pouches', 'canteen', 'radio'] as const
const worn = () => WORN_ORDER.filter(k => K[k]).map(k => WORN[k]).filter(Boolean)
// packs seen from behind, on a standing torso (dy shifts it down for a kneeling one)
function packBack(dy: number, P: Pal) {
  const pk = packOf(); P = wear(P, 'pack'); gearAt(dy && pk.kneel ? pk.kneel : pk.back, 0, dy, P, false, 1)
  if (K.radio) gearAt(WORN.radio?.back, 0, dy, P, false, 1)
}
// packs seen from the side on a standing figure facing +x (hy = hip height)
function packSide(hy: number, P: Pal) {
  P = wear(P, 'pack'); gearAt(packOf().side, 0, hy, P, false, 1)
  if (K.radio) gearAt(WORN.radio?.side, 0, hy, P, false, 1)
}
// straps, pouches and canteen on a standing torso; dy shifts them down for a kneeling one (the radio's aerial in front)
function strapsFront(dy: number, P: Pal, back: boolean) {
  for (const w of worn()) if (!(back && w === WORN.radio)) gearAt(back ? w.back : w.front, 0, dy, wear(P, 'straps'), false, 1)
}
// the same seen side-on, round the hip (0, hy); the radio is drawn with the pack
function strapsSide(hy: number, P: Pal) {
  for (const w of worn()) if (w !== WORN.radio) gearAt(w.side, 0, hy, wear(P, 'straps'), false, 1)
}
// side-view gear (pack, radio, straps, pouches, canteen) on a torso that isn't upright: the
// standing torso (hip at (0, -10)) is turned by a around the hip and moved to (hx, hy)
function gearSide(hx: number, hy: number, a: number, P: Pal, back: boolean) {
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(a); ctx.translate(0, 10)
  if (back) packSide(-10, P); else strapsSide(-10, P)
  ctx.restore()
}
// straps, pouches and canteen seen side-on on a leaning or lying torso from the hip (hx, hy) to
// the shoulders (sx, sy): the torso view, x = 0 at the hip and 10 at the shoulders, y across towards the chest
function strapsTorso(hx: number, hy: number, sx: number, sy: number, P: Pal) {
  const dx = sx - hx, dy = sy - hy, L = Math.hypot(dx, dy) || 1, flip = -dy / L < 0 ? -1 : 1
  const was = ctx.getTransform(); ctx.translate(hx, hy); ctx.rotate(Math.atan2(dy, dx))
  for (const w of worn()) if (w.torso) drawShapes(w.torso, p => [p[0] * L / 10, p[1] * flip], 1, flip, wear(P, 'straps'), false)
  ctx.setTransform(was)
}
function dirtLegs(pts: number[][]) { if (legsPosed()) return; ctx.lineCap = 'butt'; ctx.strokeStyle = dirtCol('112,86,52', .42); ctx.lineWidth = 3; for (const [a, b, c, d] of pts) { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke() } }
function grime(dx: number) {
  if (!GRIME || BOLD) return
  for (const g of GRIME) { ctx.fillStyle = g.light ? dirtCol('235,225,200', .22) : dirtCol('80,62,36', .38); ctx.beginPath(); ctx.ellipse(g.x * dx, g.y, g.r, g.r * 0.7, 0.6, 0, TAU); ctx.fill() }
  ctx.fillStyle = dirtCol('95,74,45', .22); ctx.beginPath(); ctx.ellipse(0, -11.4, 2.6 * dx, 1.2, 0, 0, TAU); ctx.fill()
}
function shine(x1: number, y1: number, x2: number, y2: number) { ctx.strokeStyle = shineCol(0.77); ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke() }

export type FigKind = Hand | 'rifleAim' | 'engineerWork'
export type View = 'side' | 'front' | 'back'
type Soldier = Hand

// ---------- postures ----------
// Each body stands, kneels or lies prone to move and to fire (an engineer "fires" when he works).
// The bazooka kneels side-on but stands toward or away, and fires as it is; the flamer fires standing.
let STANCE: { walk: Posture; fire: Posture } | null = null // the unit's own stance, while its figure is drawn
const BODY_POSTURE: Record<Soldier, { walk: Posture; fire: Posture }> = {
  rifle: { walk: 'stand', fire: 'kneel' },
  mg: { walk: 'stand', fire: 'prone' },
  bazooka: { walk: 'kneel', fire: 'kneel' },
  flame: { walk: 'stand', fire: 'stand' },
  engineer: { walk: 'stand', fire: 'kneel' },
  sword: { walk: 'stand', fire: 'stand' }, pike: { walk: 'stand', fire: 'stand' }, bow: { walk: 'stand', fire: 'stand' }, lance: { walk: 'stand', fire: 'stand' }, sabre: { walk: 'stand', fire: 'stand' }, ram: { walk: 'stand', fire: 'stand' }, catapult: { walk: 'stand', fire: 'stand' }, firepot: { walk: 'stand', fire: 'stand' }, pick: { walk: 'stand', fire: 'stand' },
}
// how a man stands moving and firing: his own setting (STATS.units[id].stance, from the Look tab), else what his weapon usually does
export const handStance = (hand: Hand): { walk: Posture; fire: Posture } => BODY_POSTURE[hand]
export function stanceOf(kind: string): { walk: Posture; fire: Posture } { return STATS.units[kind]?.stance ?? BODY_POSTURE[handOf(kind) ?? 'rifle'] }
const soldierOf = (kind: FigKind): Soldier => (kind === 'rifleAim' ? 'rifle' : kind === 'engineerWork' ? 'engineer' : kind)

// The whole figure. kind picks the sculpt, view the side we see; prone puts the body in its
// firing pose (the gunner lies down; the bazooka and flamer keep their stance), stump draws a broken neck after the head flew off, lit shows the flamer's pilot light.
// kitKind: the unit whose gear to wear, when it isn't the sculpt's own (a new unit built on this body)
export function figure(kind: FigKind, view: View, prone: boolean, P: Pal, stump = false, lit = false, grimeList: Grime | null = null, kitKind?: string) {
  STANCE = STATS.units[kitKind ?? kind]?.stance ?? null
  withKit(kitKind ?? kind, () => { try { inSun(P, () => { ctx.save(); try { figureBody(kind, view, prone, P, stump, lit, grimeList) } finally { ctx.restore(); GRIME = null } }) } finally { STANCE = null } })
}
function figureBody(kind: FigKind, view: View, prone: boolean, P: Pal, stump: boolean, lit: boolean, grimeList: Grime | null) {
  GRIME = grimeList
  const own = SCULPTS[soldierOf(kind)]
  if (own) { own.body(P, view, lit ? 'hit' : prone ? 'ready' : 'rest', stump); return }
  const body = soldierOf(kind), pose = prone || kind === 'rifleAim' || kind === 'engineerWork' ? 'fire' : 'walk'
  const posture = (STANCE ?? BODY_POSTURE[body])[pose]
  POSE = `${pose}.${view}`
  if (posture === 'prone') { proneBody(body, view, P, lit); return }
  baseDisc(0, 7, 3, P); ctx.translate(0, -1.6)
  // the legs: standing, a deep kneel on the back heel, or the bazooka's tall kneel (side-on only)
  const style = posture === 'stand' ? 'stand' : body === 'bazooka' ? (view === 'side' ? 'tall' : 'stand') : 'deep'
  const nearLeg = legs(style, view, P, body)
  // the upper body: the unit's own sculpt for this posture, or its standing one moved to the hips
  const kneelUpper = posture === 'kneel' && (body === 'rifle' || body === 'engineer')
  const dy = kneelUpper ? 0 : body === 'bazooka' ? (view === 'side' && style === 'stand' ? -2 : 0) : style === 'deep' ? (view === 'side' ? 5.4 : 6.1) : 0
  const hy = style === 'stand' ? (view === 'side' ? -10 : -10.5) : style === 'tall' ? -8 : view === 'side' ? -4.6 : -4.4
  part('torso', 0, hy, () => {
    if (dy) ctx.translate(0, dy)
    if (body === 'engineer') engineerUpper(kneelUpper, view, P, stump)
    else if (kneelUpper) rifleKneelUpper(view, P)
    else standUpper(body, view, P, stump, lit)
  })
  nearLeg()
}
// Draws the far leg and returns a function that draws the near leg (side-on), to run after the torso: the near thigh is in front of the hips.
function legs(style: 'stand' | 'deep' | 'tall', view: View, P: Pal, body: Soldier): () => void {
  const { col, deep, ink } = P, sd = K.stride
  const none = () => {}
  if (style === 'tall') { leg(2, [[-1, -8], [-5.5, -3], [-7.5, 0]], [3, 2.6], deep, ink); return () => { leg(1, [[0, -8], [4.5, -7], [4.5, 0]], [3, 3], col, ink); dirtLegs([[-7.5, 0, -6.6, -2], [4.5, 0, 4.5, -2.6], [-5.5, -3, -5.5, -3]]) } }
  if (style === 'deep') {
    if (view === 'side') {
      leg(2, [[-1, -4.6], [-2.6, -0.9], [-7.8, -0.7]], [3, 2.6], deep, ink)
      return () => {
        leg(1, [[0, -4.6], [5.2, -6], [5.4, 0]], [3, 3], col, ink)
        dirtLegs(body === 'engineer' ? [[-7.8, -0.7, -4.5, -0.8], [5.4, 0, 5.3, -2.4]] : [[-7.8, -0.7, -4.5, -0.8], [5.4, 0, 5.3, -2.4], [-2.6, -0.9, -2.4, -0.9]])
      }
    }
    const front = view === 'front'
    leg(1, [[-2, -4], [-3.4, 0]], [3], front ? deep : col, ink); leg(2, [[2, -4.2], [3.6, -3], [3.4, 0]], [3, 3], front ? col : deep, ink)
    dirtLegs([[-3.4, 0, -3, -2.4], [3.4, 0, 3.4, -2.2]])
    return none
  }
  if (view === 'side') { leg(2, [[-0.5, -10], [-4.5 * sd, 0]], [3], deep, ink); return () => { leg(1, [[0.5, -10], [4 * sd, 0]], [3], col, ink); dirtLegs([[-4.5 * sd, 0, -3.7 * sd, -2.8], [4 * sd, 0, 3.4 * sd, -2.8]]) } }
  const front = view === 'front'
  leg(1, [[-1.2, -10], [-3 * sd, 0]], [3], front ? deep : col, ink); leg(2, [[1.2, -10], [3 * sd, 0]], [3], front ? col : deep, ink); dirtLegs([[-3 * sd, 0, -2.6 * sd, -3], [3 * sd, 0, 2.6 * sd, -3]])
  return none
}
// arms behind the back (or the far arm hidden by the body) are left off until they are posed
function backArms(y: number, col: string, ink: string, w = 2.1) {
  part('arm1', -2.8, y, () => arm(-2.8, y, -3.6, y + 4.4, w, col, ink), true); part('arm2', 2.8, y, () => arm(2.8, y, 3.6, y + 4.4, w, col, ink), true)
}
// prone: lying flat on the belly, weapon out in front
function proneBody(body: Soldier, view: View, P: Pal, lit: boolean) {
  const { col, deep, ink } = P, T = K.gunThick, GL = K.gunLength
  if (view === 'side') {
    baseDisc(-3, 12, 3.2, P); ctx.translate(0, -1.6)
    leg(2, [[-8, -3.4], [-14, -2.6]], [2.8], deep, ink, true)
    part('torso', -8, -2.6, () => {
      part('arm2', 0.4, -4.4, () => arm(0.4, -4.4, 4.8, -3.8, 2, deep, ink), true) // the far arm is behind the body
      gearSide(-8, -2.6, Math.PI / 2 - 0.09, P, true)
      if (body === 'flame') { ctx.save(); ctx.translate(-5, -5.4); ctx.rotate(Math.PI / 2 - 0.09); tanksSide(0, 0, P); ctx.restore() }
      limb(-8, -2.6, 1, -3.4, 5, col, ink); shine(-7, -4.4, 0, -5)
      strapsTorso(-8, -2.6, 1, -3.4, P)
      part('head', 3.4, -3.7, () => headSide(3.4, -6, P))
      part('weapon', 0.2, -2.4, () => {
        if (body === 'mg') { mgSide(0.2, -2.4, 15.5, -2.6, P); if (gearFor('mg').bipod) { gun(11.5, -2.6, 10.4, 0, 1, ink); gun(11.5, -2.6, 12.8, 0, 1, ink) } }
        else if (body === 'rifle') rifle(-1, -3, 13.5, -3.4, P)
        else if (body === 'bazooka') tube(-6, -4.8, 10, -5.2, P)
        else if (body === 'flame') wand(1, -2.6, 12, -2.8, P, lit)
        else shovel(1, -2.6, 13, -1.4, P)
      })
      part('arm1', 1.4, -4.2, () => arm(1.4, -4.2, 5.6, -3.3, 2, col, ink))
    })
    leg(1, [[-8, -2.4], [-14, -1.4]], [2.8], deep, ink) // the near leg is in front of the torso
  } else if (view === 'front') {
    baseDisc(0, 7.5, 3.3, P); ctx.translate(0, -1.6)
    leg(1, [[-1.4, -10], [-1.6, -13]], [2.4], deep, ink, true); leg(2, [[1.4, -10], [1.6, -13]], [2.4], deep, ink, true)
    part('torso', 0, -10.5, () => {
      limb(0, -4, 0, -10.5, 5, deep, ink)
      part('head', 0, -3.1, () => headFront(0, -5.6, P))
      part('arm1', -2.4, -4.2, () => arm(-2.4, -4.2, -3.6, -1.4, 2, col, ink), true); part('arm2', 2.4, -4.2, () => arm(2.4, -4.2, 3.6, -1.4, 2, col, ink), true)
      part('weapon', 0, -2.4, () => {
        const g = gearFor(body)
        if (g.bipod) { ctx.strokeStyle = line(ink); ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(0, -2.4); ctx.lineTo(-4, 0.4); ctx.moveTo(0, -2.4); ctx.lineTo(4, 0.4); ctx.stroke() }
        gearAt(g.low ?? g.end, 0, -1.6, P, lit)
      })
    })
  } else {
    baseDisc(0, 7.5, 3.3, P); ctx.translate(0, -1.6)
    part('torso', 0, -4, () => {
      part('weapon', 0, -11, () => {
        const g = gearFor(body)
        if (body === 'engineer') shovel(0, -10, 0, -17, P)
        else gearLine(g, g.top, 0, -11, 0, -11 - (body === 'mg' ? 6.5 : body === 'bazooka' ? 6 : 5.5), P)
        if (g.bipod) { ctx.strokeStyle = line(ink); ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(-3, -13); ctx.moveTo(0, -15); ctx.lineTo(3, -13); ctx.stroke() }
      })
      if (body === 'flame') tanksBack(0, -4.4, P)
      limb(0, -4, 0, -9.5, 5.2, col, ink)
      strapsFront(6.6, P, true); packBack(7.2, P)
      part('arm1', -2.6, -8.6, () => arm(-2.6, -8.6, -4, -11.6, 2, col, ink), true); part('arm2', 2.6, -8.6, () => arm(2.6, -8.6, 4, -11.6, 2, col, ink), true)
      part('head', 0, -8, () => headBack(0, -10.4, P))
    })
    leg(1, [[-2, -4], [-1.8, -0.6]], [2.4], deep, ink); leg(2, [[2, -4], [1.8, -0.6]], [2.4], deep, ink)
  }
}
// the rifleman's kneeling upper body: rifle low across the chest
function rifleKneelUpper(view: View, P: Pal) {
  const { col, ink } = P, T = K.gunThick
  if (view === 'side') {
    part('arm2', 1.8, -10, () => arm(1.8, -10, 2.4, -8.6, 2.1, col, ink)) // the far arm is behind the body
    gearSide(0, -4.6, 0.535, P, true)
    limb(0, -4.6, 3.2, -10, 5.4, col, ink); shine(-1, -5.2, 1.6, -9.4); ctx.save(); ctx.translate(1.8, 4.2); grime(0.9); ctx.restore()
    strapsTorso(0, -4.6, 3.2, -10, P) // over the far arm: the straps are on the near side
    part('weapon', -0.5, -9.6, () => rifle(-0.5, -9.6, 15.1, -10.2, P))
    part('arm1', 3.2, -9.8, () => arm(3.2, -9.8, 8, -9.6, 2.1, col, ink))
    part('head', 4.6, -10.1, () => headSide(4.6, -12.4, P))
    return
  }
  const front = view === 'front'
  if (!front) part('weapon', 1.2, -9.2, () => rifle(1.2, -9.2, 1.9, -19.2, P))
  limb(0, -4.4, 0, -9.4, 6.4, col, ink); ctx.save(); ctx.translate(0, 3.6); grime(1.4); ctx.restore()
  strapsFront(6.6, P, !front)
  if (front) {
    part('head', 1.3, -9.5, () => headFront(1.3, -12, P))
    part('arm1', -2.8, -8.8, () => arm(-2.8, -8.8, 0.4, -8.4, 2.1, col, ink)); part('arm2', 2.8, -9.2, () => arm(2.8, -9.2, 1.4, -8.6, 2.1, col, ink))
    part('weapon', 1, -8.6, () => gearAt(gearFor('rifle').end, 1, -8.6, P))
  } else {
    packBack(7.2, P)
    part('arm2', -2.6, -9.2, () => arm(-2.6, -9.2, -1.6, -6, 2.1, col, ink), true)
    part('arm1', 2.6, -9.2, () => arm(2.6, -9.2, 1.6, -10.9, 2.1, col, ink))
    part('head', 0.3, -9.4, () => headBack(0.3, -11.8, P))
  }
}
// the standing upper body of the rifleman, gunner, bazooka (sculpted on its tall kneel) and flamer
function standUpper(kind: Soldier, view: View, P: Pal, stump: boolean, lit: boolean) {
  const { col, deep, ink } = P, T = K.gunThick, GL = K.gunLength
  if (view === 'side') {
    const kneel = kind === 'bazooka'
    const hy = kneel ? -8 : -10, top = kneel ? -14.5 : -16.5
    // the upper body leans forward from the hip
    if (K.lean) { ctx.translate(0, hy); ctx.rotate(K.lean * Math.PI / 180); ctx.translate(0, -hy) }
    // the far arm is behind the body: drawn first, then the pack and torso cover its root
    if (!stump) {
      if (kind === 'rifle') { part('arm2', -2.7, -16.2, () => ball(-2.7, -16.2, 1.8, col, ink, 0.7)); part('arm2', -2.7, -16.2, () => arm(0.6, -15.8, 0.2, -15, 2.1, col, ink)) }
      if (kind === 'mg') part('arm2', 1.2, -15.6, () => arm(1.2, -15.6, -1.5, -12.2, 2.3, col, ink))
      if (kind === 'bazooka') part('arm2', 0.6, -13.4, () => arm(0.6, -13.4, -2.8, -15.4, 2.1, deep, ink), true)
      if (kind === 'flame') part('arm2', 0.8, -15.4, () => arm(0.8, -15.4, 2, -11.2, 2.2, col, ink))
    }
    packSide(hy, P)
    if (kind === 'flame') tanksSide(-3, hy - 0.5, P)
    limb(0, hy, 1, top, 5.4, col, ink); shine(-1.4, hy - 0.5, -0.6, top + 1); ctx.save(); ctx.translate(0.5, hy + 10 - (kneel ? 2 : 0)); grime(0.9); ctx.restore()
    strapsSide(hy, P)
    if (stump) { ctx.fillStyle = deep; ctx.strokeStyle = line(ink); ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(-2, top + 1); ctx.lineTo(-1, top - 1.2); ctx.lineTo(0.2, top + 0.4); ctx.lineTo(1.4, top - 1.4); ctx.lineTo(3.6, top + 0.8); ctx.closePath(); ctx.fill(); ctx.stroke(); return }
    const hd = (x: number, y: number) => part('head', x, y + 2.3, () => headSide(x, y, P))
    if (kind === 'rifle') {
      hd(1.6, -19.2)
      part('weapon', -0.8, -16.4, () => rifle(-0.8, -16.4, 12.3, -11.7, P))
      part('arm1', 1, -15.2, () => arm(1, -15.2, 5.6, -13.9, 2.1, col, ink))
    }
    if (kind === 'mg') {
      hd(1.6, -19.2)
      part('weapon', -2.5, -12, () => { mgSide(-2.5, -12, 14, -13, P); const bx = -2.5 + 12.5 * GL; if (gearFor('mg').bipod) { gun(bx, -12.8, bx - 1.5, -8.6, 1, ink); gun(bx, -12.8, bx + 1.8, -8.6, 1, ink) } })
      part('arm1', 1.6, -15.4, () => arm(1.6, -15.4, 6, -12.6, 2.3, col, ink))
    }
    if (kind === 'bazooka') { hd(1.2, -17.4); part('weapon', 0.5, -16, () => tube(-8.5, -15.6, 9.5, -16.4, P)); part('arm1', 1.4, -13, () => arm(1.4, -13, 4.5, -15, 2.1, col, ink)) }
    if (kind === 'flame') {
      hd(1.6, -19.2)
      part('weapon', 1, -11, () => { ctx.strokeStyle = line(ink); ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(-3.4, -9.6); ctx.quadraticCurveTo(-1, -6, 2, -10.4); ctx.stroke(); wand(1, -11, 12, -10, P, lit) })
      part('arm1', 1.4, -15.2, () => arm(1.4, -15.2, 6.4, -10.6, 2.2, col, ink))
    }
  } else if (view === 'front') {
    if (kind === 'flame') gearAt(gearFor('tanks').end, 0, -10.4, P)
    limb(0, -10.5, 0, -16.5, 6.2, col, ink); shine(-2.2, -11, -2.2, -15.6); grime(1.4)
    strapsFront(0, P, false)
    const hf = (x: number) => part('head', x, -16.8, () => headFront(x, -19.3, P))
    if (kind === 'rifle') {
      hf(0); part('weapon', 4.2, -16.2, () => rifle(4.2, -16.2, -8.0, -10.9, P))
      part('arm2', 2.8, -16, () => arm(2.8, -16, 3.4, -15.2, 2.1, col, ink)); part('arm1', -2.8, -16, () => arm(-2.8, -16, -3.4, -13.4, 2.1, col, ink))
    }
    if (kind === 'mg') {
      hf(0); part('arm1', -3, -16, () => arm(-3, -16, -1.8, -11.8, 2.3, col, ink)); part('arm2', 3, -16, () => arm(3, -16, 1.8, -11.8, 2.3, col, ink))
      part('weapon', 0, -11.2, () => gearAt(gearFor('mg').end, 0, -11.2, P))
    }
    if (kind === 'bazooka') {
      hf(-0.6)
      part('weapon', 3.6, -17.2, () => {
        limb(3.6, -17.4, 4.2, -19.5, 3.8 * T, deep, ink)
        gearAt(gearFor('bazooka').end, 3.6, -17.2, P)
      })
      part('arm1', -2.8, -16, () => arm(-2.8, -16, -1.6, -13, 2.1, col, ink))
      part('arm2', 2.8, -16, () => arm(2.8, -16, 3.4, -17.6, 2.1, col, ink), true)
    }
    if (kind === 'flame') {
      hf(0); part('arm1', -2.8, -16, () => arm(-2.8, -16, -0.6, -11.6, 2.2, col, ink)); part('arm2', 2.8, -16, () => arm(2.8, -16, 0.8, -11, 2.2, col, ink))
      part('weapon', 0.2, -10.6, () => gearAt(gearFor('flame').end, 0.2, -10.6, P, lit))
    }
  } else {
    if (kind === 'rifle') part('weapon', 4.6, -15.8, () => rifle(4.6, -15.8, -8.0, -10.8, P))
    if (kind === 'mg') part('weapon', -1.5, -12, () => { const g = gearFor('mg'); gearLine(g, g.top, -1.5, -12, 4.8, -24.5, P) })
    limb(0, -10.5, 0, -16.5, 6.2, col, ink); grime(1.4)
    strapsFront(0, P, true)
    packBack(0, P)
    if (kind === 'flame') tanksBack(0, -10.4, P)
    if (kind === 'mg' && gearFor('mg').belt) part('weapon', -1.5, -12, () => belt([[2.8, -11], [3.6, -9.6], [4, -8]]))
    if (kind === 'flame') part('weapon', 2.6, -11, () => wand(2.6, -11, 3.4, -17, P, false), true)
    backArms(-16, col, ink, kind === 'mg' ? 2.3 : 2.1)
    part('head', 0, -16.8, () => headBack(0, -19.3, P))
    if (kind === 'bazooka') part('weapon', 3.8, -17.6, () => {
      limb(3.8, -17.4, 3.4, -15.2, 3.8 * T, deep, ink)
      const g = gearFor('bazooka'); gearAt(g.rear ?? g.end, 3.8, -17.6, P)
    })
  }
}
// The engineer: shovel over the shoulder on the march; kneeling, digging with it, at a job (`work`).
// His pistol stays in its holster: he only fights when he has to.
function engineerUpper(work: boolean, view: View, P: Pal, stump: boolean) {
  const { col, ink } = P
  if (view === 'side') {
    if (work) {
      gearSide(0, -4.6, 0.7, P, true)
      if (!stump) part('arm2', 3, -9.6, () => arm(3, -9.6, 5.4, -6.4, 2.1, col, ink)) // the far arm is behind the body
      limb(0, -4.6, 4, -9.6, 5.4, col, ink); shine(-1, -5.2, 2, -9)
      holster(-1.2, -5.6, P)
      strapsTorso(0, -4.6, 4, -9.6, P)
      if (stump) return
      part('weapon', 3.6, -9.4, () => shovel(3.6, -9.4, 12.6, 0.4, P))
      part('arm1', 4, -9.4, () => arm(4, -9.4, 8.4, -5.2, 2.1, col, ink))
      part('head', 5.6, -9.7, () => headSide(5.6, -12, P))
      return
    }
    if (!stump) part('arm2', -2.7, -16.2, () => ball(-2.7, -16.2, 1.8, col, ink, 0.7)) // the far arm is behind the body
    packSide(-10, P)
    limb(0, -10, 1, -16.5, 5.4, col, ink); shine(-1.4, -10.5, -0.6, -15.5); ctx.save(); ctx.translate(0.5, 0); grime(0.9); ctx.restore()
    holster(-1.4, -11, P)
    strapsSide(-10, P)
    if (stump) return
    part('head', 1.6, -16.9, () => headSide(1.6, -19.2, P))
    part('weapon', 4.8, -13.2, () => shovel(4.8, -13.2, -5.4, -21.4, P))
    part('arm1', 1, -15.2, () => arm(1, -15.2, 4.8, -13.4, 2.1, col, ink))
    return
  }
  const front = view === 'front'
  if (work) {
    if (!front) part('weapon', 0.6, -8.6, () => shovel(0.6, -8.6, 0.8, 1.4, P))
    limb(0, -4.4, 0, -9.4, 6.4, col, ink); ctx.save(); ctx.translate(0, 3.6); grime(1.4); ctx.restore()
    strapsFront(6.6, P, !front)
    if (stump) return
    if (front) {
      part('head', 0.6, -9.5, () => headFront(0.6, -12, P))
      part('weapon', 0.6, -7.6, () => shovel(0.6, -7.6, 0.8, 1.4, P))
      part('arm1', -2.8, -8.8, () => arm(-2.8, -8.8, 0, -6.4, 2.1, col, ink)); part('arm2', 2.8, -9.2, () => arm(2.8, -9.2, 1.2, -4.6, 2.1, col, ink))
    } else {
      packBack(7.2, P)
      part('arm2', -2.6, -9.2, () => arm(-2.6, -9.2, -1, -6, 2.1, col, ink), true)
      part('arm1', 2.6, -9.2, () => arm(2.6, -9.2, 1, -6, 2.1, col, ink))
      part('head', 0.3, -9.4, () => headBack(0.3, -11.8, P))
    }
    return
  }
  if (!front) part('weapon', -2.6, -12, () => shovel(-2.2, -12.4, 3.4, -22.6, P))
  limb(0, -10.5, 0, -16.5, 6.2, col, ink); shine(-2.2, -11, -2.2, -15.6); grime(1.4)
  strapsFront(0, P, !front)
  if (!front) packBack(0, P)
  if (stump) return
  if (front) {
    part('head', 0, -16.8, () => headFront(0, -19.3, P))
    part('weapon', 3.4, -11.6, () => shovel(3.2, -12, -2.4, -22.4, P))
    part('arm1', -2.8, -16, () => arm(-2.8, -16, -3.4, -13.4, 2.1, col, ink)); part('arm2', 2.8, -16, () => arm(2.8, -16, 3.4, -12.6, 2.1, col, ink))
  } else { backArms(-16, col, ink); part('head', 0, -16.8, () => headBack(0, -19.3, P)) }
}
// a holstered pistol on the hip, side-on
function holster(x: number, y: number, P: Pal) { P = wear(P, 'straps'); ctx.fillStyle = P.deep; ctx.strokeStyle = line(P.ink); ctx.lineWidth = 0.5; rr(x - 1.2, y, 2.4, 3.4, 0.6); ctx.fill(); ctx.stroke() }
// the engineer's tool: a shaft from the grip (x1, y1) to the head (x2, y2). shovel: a D-grip and a pointed
// blade; spade: a long shaft with a square blade; pick: a curved double head across the end.
function shovel(x1: number, y1: number, x2: number, y2: number, P: Pal) { gearLine(gearFor('engineer'), undefined, x1, y1, x2, y2, P) }
// the bazooka tube, side-on: (x1, y1) is the back end; flared adds a blast cone, rocket shows the warhead
function tube(x1: number, y1: number, x2: number, y2: number, P: Pal) { gearLine(gearFor('bazooka'), undefined, x1, y1, x2, y2, P) }

// Pick which side of the figure we see from its heading; flip mirrors side views facing left.
export function viewFor(a: number): { view: View; flip: boolean } {
  const c = Math.cos(a), s = Math.sin(a)
  if (Math.abs(s) > Math.abs(c) * 1.15) return { view: s > 0 ? 'front' : 'back', flip: c < -0.25 }
  return { view: 'side', flip: c < 0 }
}
// small heading arrow painted on the ground at the figure's feet
export function arrowUp(a: number, P: Pal, r0: number, r1: number) {
  const K = 0.43, p = (ang: number, r: number) => [Math.cos(ang) * r, Math.sin(ang) * r * K]
  const tip = p(a, r1), l = p(a + 0.62, r0), rg = p(a - 0.62, r0)
  ctx.fillStyle = P.light; ctx.strokeStyle = line(P.ink); ctx.lineWidth = 0.9; ctx.lineJoin = 'round'
  ctx.beginPath(); ctx.moveTo(tip[0], tip[1]); ctx.lineTo(l[0], l[1]); ctx.lineTo(rg[0], rg[1]); ctx.closePath(); ctx.fill(); ctx.stroke()
}

export function drawPuddle(x: number, y: number, r: number, P: Pal, n: number[], a: number) {
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(1.3, 0.68)
  ctx.fillStyle = P.deep; blob(0, 0, r, n); ctx.fill()
  ctx.fillStyle = P.col; blob(-r * 0.08, -r * 0.1, r * 0.72, n); ctx.fill()
  ctx.fillStyle = shineCol(0.77); ctx.beginPath(); ctx.ellipse(-r * 0.3, -r * 0.35, r * 0.28, r * 0.12, -0.3, 0, TAU); ctx.fill()
  ctx.restore()
}

// pieces that fly off on a blast
export type ChunkShape = 'arm' | 'leg' | 'head' | 'gun'
export function drawChunkShape(shape: ChunkShape, kind: string, P: Pal) { withKit(kind, () => inSun(P, () => chunk(shape, handOf(kind) ?? bodyOf(kind), P))) }
function chunk(shape: ChunkShape, kind: string, P: Pal) {
  if (SCULPTS[kind as Hand]?.chunk(P, shape)) return
  if (shape === 'arm') { limb(-2.8, 0, 2.8, 0, 2.2, P.col, P.ink); ball(-2.8, 0, 1.1, P.deep) }
  else if (shape === 'leg') { limb(-3.4, 0, 3, 0, 3, P.deep, P.ink); limb(3, 0, 3.4, 1.6, 2.2, P.deep, P.ink) }
  else if (shape === 'head') headSide(0, 0, P)
  else if (kind === 'mg') mgSide(-6, 0, 7, 0, P)
  else if (kind === 'bazooka') tube(-7, 0, 7, 0, P)
  else if (kind === 'flame') { ctx.fillStyle = STEEL; rr(-3.4, -2, 6.8, 4, 1.8); ctx.fill(); ctx.strokeStyle = line(P.ink); ctx.lineWidth = 0.7; ctx.stroke() }
  else rifle(-6.5, 0, 6.5, 0, P)
}
export function drawHelmet(P: Pal, kind = 'rifle') { inSun(P, () => helmet(P, kind)) }
function helmet(P: Pal, kind: string) {
  if (SCULPTS[handOf(kind) ?? 'rifle']?.chunk(P, 'helmet')) return
  const hat = kitOf(kind)?.hat ?? 'pot'
  if (hat !== 'pot') return withKit(kind, () => hatSide(0, 0.6, P, hat))
  P = wear(P, 'helmet')
  ctx.fillStyle = P.col; ctx.strokeStyle = line(P.ink); ctx.lineWidth = 0.7 + BOLD; ctx.beginPath(); ctx.ellipse(0, 0, 3.6, 2.8, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); roundShade(0, 0, 3.6, 2.8, 0, true) }

// ---------- tanks: a 3D box hull on a top-down table ----------
// hull and turret are angles; kick recoils the barrel; melt (0..1) sags a burning wreck.
// tanks come from the shape lists in data/gear.ts (HULLS, TURRETS, TANK_KIT), drawn in 3D at a slant
type F3 = (fx: number, fy: number, z: number) => number[]
// a flat-sided block on any outline (points in order, convex): visible walls, then the top.
// A track also gets road wheels on its long walls and tread lines that roll with `tread`.
function vBlock(F: F3, c: number, s: number, pts: number[][], z0: number, z1: number, cTop: string, cSide: string, P: Pal, track: { tread: number; wheels: number; hz: number } | null) {
  let area = 0; pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1] })
  const o = area > 0 ? 1 : -1, xs = pts.map(p => p[0]), ys = pts.map(p => p[1])
  const x0 = (Math.min(...xs) + Math.max(...xs)) / 2, l = Math.max(...xs) - Math.min(...xs), y0 = (Math.min(...ys) + Math.max(...ys)) / 2, w = Math.max(...ys) - Math.min(...ys)
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length]; let nx = (b[1] - a[1]) * o, ny = -(b[0] - a[0]) * o; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl
    const wy = nx * s + ny * c, wx = nx * c - ny * s
    if (wy <= 0.001) return
    const q = [F(a[0], a[1], z0), F(b[0], b[1], z0), F(b[0], b[1], z1), F(a[0], a[1], z1)]
    ctx.fillStyle = cSide; ctx.beginPath(); q.forEach((p, j) => (j ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fill()
    if (SUNNY) { if (wx * -Math.sign(SUN[0]) > -0.3) { ctx.fillStyle = darkSide(); ctx.fill() } } // the walls away from the sun
    else if (wx < 0) { ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fill() }
    ctx.strokeStyle = line(P.ink); ctx.lineWidth = 0.7 + BOLD; ctx.stroke()
    if (track && Math.abs(ny) > 0.5) {
      const n = Math.max(2, Math.round(track.wheels))
      for (let k = 0; k < n; k++) { const fx = x0 - l / 2 + 4 + (k * (l - 8)) / (n - 1), q2 = F(fx, (a[1] + b[1]) / 2, (z0 + z1) / 2); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(q2[0], q2[1], 1.9, 1.9 * track.hz + 0.2, 0, 0, TAU); ctx.fill() }
    }
  })
  const q = pts.map(([a, b]) => F(a, b, z1))
  ctx.fillStyle = cTop; ctx.beginPath(); q.forEach((p, j) => (j ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fill()
  if (SUNNY && !track) { ctx.fillStyle = `rgba(255,232,170,${LOOK.sunlit * 0.5})`; ctx.fill() }
  ctx.strokeStyle = line(P.ink); ctx.lineWidth = 0.7 + BOLD; ctx.stroke()
  if (track) {
    ctx.strokeStyle = 'rgba(20,14,6,.5)'; ctx.lineWidth = 0.8
    const n = Math.ceil((l + 1) / 4), start = x0 - l / 2 + 1.5
    for (let i = 0; i < n; i++) { const fx = start + (((i * 4 + track.tread) % (l + 1)) + (l + 1)) % (l + 1); if (fx > x0 + l / 2 - 1) continue; const p1 = F(fx, y0 - w / 2, z1), p2 = F(fx, y0 + w / 2, z1); ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke() }
  }
}
export function drawTank(hull: number, turret: number, P: Pal, tread: number, kick: number, melt = 0, TK: TankLook = LOOK.tank) {
  // a hull with pointed corners would grow long spikes where its outlines meet
  const was = ctx.miterLimit; if (TK.hull) ctx.miterLimit = 1.8
  try { inSun(P, () => tankBody(hull, turret, P, tread, kick, melt, TK)) } finally { if (TK.hull) ctx.miterLimit = was }
}
function tankBody(hull: number, turret: number, P: Pal, tread: number, kick: number, melt: number, TK: TankLook) {
  const K = 0.5, ch = Math.cos(hull), sh = Math.sin(hull), hz = 1 - melt * 0.85
  const frame = (ox: number, oy: number, c: number, s: number): F3 => (fx, fy, z) => [ox + fx * c - fy * s, oy + (fx * s + fy * c) * K - z * hz]
  const pt = frame(0, 0, ch, sh), hullTop = 2 + 7 * TK.hullHeight, ts = TK.turretSize, far = ch >= 0 ? -1 : 1
  const H = HULLS[TK.hull ?? 'tracked'] ?? HULLS.tracked, T = TURRETS[TK.turret] ?? TURRETS.round
  const kit = (on: 'hull' | 'turret') => (Object.keys(TANK_KIT) as (keyof TankLook)[]).filter(k => TK[k] && TANK_KIT[k].on === on).flatMap(k => TANK_KIT[k].shapes)
  const track = { tread, wheels: TK.wheels, hz }
  // hull shapes; side = which copy of a paired shape (1 = as written, -1 = mirrored across the centreline)
  const hullShape = (g: VShape, side: number) => {
    if (g.s !== 'block') return
    const pts = g.pts.map(p => [p[0], p[1] * side]), z1 = g.z1 === 'top' ? hullTop : g.z1
    const C = g.track ? wear(P, 'gun') : P // tracks are bare steel
    vBlock(pt, ch, sh, pts, g.z0, z1, gearColor(g.top, C), gearColor(g.side, C), C, g.track ? track : null)
  }
  if (!BOLD) for (const g of H.shapes) if (g.s === 'shadow') {
    ctx.fillStyle = 'rgba(70,48,18,.3)'; ctx.beginPath()
    g.pts.forEach(([a, b], i) => { const q = pt(a, b, 0); i ? ctx.lineTo(q[0] + 3, q[1] + 2) : ctx.moveTo(q[0] + 3, q[1] + 2) }); ctx.closePath(); ctx.fill()
  }
  // paired shapes: the far copy first, behind everything; the near one in its place in the list
  for (const g of H.shapes) if (g.s === 'block' && g.pair === 'both') hullShape(g, far)
  for (const g of [...H.shapes, ...kit('hull')]) hullShape(g, g.s === 'block' && g.pair ? -far : 1)
  // the turret: its own frame at the hull's turret point, turned to its aim, z up from the hull top
  const t = turret, ct = Math.cos(t), st = Math.sin(t), tc = pt(H.at ?? 0, 0, 0), F0 = frame(tc[0], tc[1], ct, st)
  const F: F3 = (fx, fy, z) => F0(fx * ts, fy * ts, hullTop + z * ts)
  const main = T.shapes.find(g => g.s === 'gun')
  const barrel = () => {
    if (main?.s !== 'gun') return
    const b0 = F(0, 0, main.z), b1 = F0(main.len * TK.barrelLength - kick * 3, 0, hullTop + main.z * ts), bw = TK.barrelThick
    limb(b0[0], b0[1], b1[0], b1[1], main.w * bw, P.deep, P.ink); ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(b1[0], b1[1], main.muzzle * bw, 0, TAU); ctx.fill()
  }
  if (st < 0) barrel()
  for (const g of [...T.shapes, ...kit('turret')]) {
    if (g.s === 'block') vBlock(F, ct, st, g.pts, g.z0, g.z1 === 'top' ? 0 : g.z1, gearColor(g.top, P), gearColor(g.side, P), P, null)
    else if (g.s === 'drum') {
      const c = F(g.p[0], g.p[1], 0), zb = (hullTop + g.z0 * ts) * hz, zt = (hullTop + g.z1 * ts) * hz, rx = g.r * ts, ry = rx * K, cx = c[0], cy = c[1] + hullTop * hz
      ctx.fillStyle = gearColor(g.side, P); ctx.fillRect(cx - rx, cy - zt, rx * 2, zt - zb)
      ctx.beginPath(); ctx.ellipse(cx, cy - zb, rx, ry, 0, 0, Math.PI); ctx.fill()
      if (SUNNY) { // the drum's wall away from the sun
        const right = SUN[0] < 0, edge = Math.PI * (right ? 0.62 : 0.38), from = right ? 0 : Math.PI
        ctx.fillStyle = darkSide(); ctx.beginPath(); ctx.ellipse(cx, cy - zb, rx, ry, 0, from, edge, !right); ctx.ellipse(cx, cy - zt, rx, ry, 0, edge, from, right); ctx.closePath(); ctx.fill()
      }
      ctx.strokeStyle = line(P.ink); ctx.lineWidth = 0.7 + BOLD; ctx.beginPath(); ctx.ellipse(cx, cy - zb, rx, ry, 0, 0, Math.PI); ctx.moveTo(cx - rx, cy - zb); ctx.lineTo(cx - rx, cy - zt); ctx.moveTo(cx + rx, cy - zb); ctx.lineTo(cx + rx, cy - zt); ctx.stroke()
      ell(cx, cy - zt, rx, ry, gearColor(g.top, P), P.ink, 0.7)
      if (g.k) { ctx.strokeStyle = shineCol(g.k); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(cx, cy - zt, rx * 0.7, ry * 0.6, 0, Math.PI * 1.1, Math.PI * 1.6); ctx.stroke() }
    } else if (g.s === 'disc') { const q = F(g.p[0], g.p[1], g.z); ell(q[0], q[1], g.rx * ts, g.ry * ts, gearColor(g.c, P), g.ink ? gearColor(g.ink, P) : null, g.line) }
    else if (g.s === 'dot') { const q = F(g.p[0], g.p[1], g.p[2] ?? 0); ball(q[0], q[1], g.r, gearColor(g.c, P), g.line ? P.ink : null, g.line) }
    else if (g.s === 'rod') { const a = F(g.a[0], g.a[1], g.a[2] ?? 0), b = F(g.b[0], g.b[1], g.b[2] ?? 0); gun(a[0], a[1], b[0], b[1], g.w, gearColor(g.c ?? 'ink', P)) }
  }
  if (st >= 0) barrel()
}
/** a tank unit's hull and turret look: its own if it has one (the light tank), else the shared one */
export const tankLookOf = (kind: string): TankLook => (LOOK.tankOwn as Record<string, TankLook>)[kind] ?? LOOK.tank
/** its size on the map, as a multiple of the shared tank size */
export const tankSizeOf = (kind: string) => ((LOOK.tankOwn as Record<string, { size: number }>)[kind]?.size ?? LOOK.tankSize) / LOOK.tankSize
export function tankArrow(hull: number, P: Pal) {
  const K = 0.5, ch = Math.cos(hull), sh = Math.sin(hull), pt = (fx: number, fy: number) => [fx * ch - fy * sh, (fx * sh + fy * ch) * K]
  const t = pt(27, 0), l = pt(20, -4.5), r = pt(20, 4.5)
  ctx.fillStyle = P.light; ctx.strokeStyle = line(P.ink); ctx.lineWidth = 0.9; ctx.lineJoin = 'round'
  ctx.beginPath(); ctx.moveTo(t[0], t[1]); ctx.lineTo(l[0], l[1]); ctx.lineTo(r[0], r[1]); ctx.closePath(); ctx.fill(); ctx.stroke()
}

// ---------- zoomed-out map icons: the shape says the role, the notch says the heading ----------
// every unit is a circle with its weapon inside (Matt 2026-12-07: one shape keeps the map and call-in row calm,
// and the weapon gets the most room); the unit lab can still give a unit another shape
const BODY_ICON: Record<string, [IconShape, IconMark]> = { rifle: ['circle', 'rifle'], mg: ['circle', 'mgun'], bazooka: ['circle', 'bazooka'], flame: ['circle', 'flamer'], tank: ['circle', 'tank'], engineer: ['circle', 'shovel'], sword: ['circle', 'sword'], pike: ['circle', 'pike'], bow: ['circle', 'bow'], lance: ['circle', 'horse'], sabre: ['circle', 'rider'], ram: ['circle', 'ram'], catapult: ['circle', 'catapult'], firepot: ['circle', 'firepot'], pick: ['circle', 'pick'] }
// the icon a unit gets from its body alone
export function bodyIcon(kind: string): UnitIcon {
  const [shape, mark] = BODY_ICON[handOf(kind) ?? bodyOf(kind)] ?? ['circle', 'rifle']
  return { shape, mark, letter: '' }
}
// a unit's map icon: its own from the unit lab, else its body's
export function iconOf(kind: string): UnitIcon {
  return (LOOK.icons as Record<string, UnitIcon>)[kind] ?? bodyIcon(kind)
}
// Weapon and vehicle silhouettes: flat stencil shapes in ink, side view, muzzle or nose to the right,
// hard-edged like the figures. Points are in s (half the icon size); holes are cut in the icon's fill.
type Silhouette = 'rifle' | 'rifles' | 'mgun' | 'bazooka' | 'rocket' | 'flamer' | 'tank' | 'truck' | 'mortar' | 'grenade' | 'helmet' | 'shovel' | 'sword' | 'pike' | 'bow' | 'horse' | 'rider' | 'ram' | 'catapult' | 'firepot' | 'pick'
type Pen = (c: CanvasRenderingContext2D, s: number, lw: number, fill: string) => void
const sShape = (c: CanvasRenderingContext2D, s: number, pts: number[][]) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x * s, y * s) : c.moveTo(x * s, y * s))); c.closePath(); c.fill() }
const sBox = (c: CanvasRenderingContext2D, s: number, x: number, y: number, w: number, h: number) => c.fillRect(x * s, y * s, w * s, h * s)
const sDot = (c: CanvasRenderingContext2D, s: number, x: number, y: number, rad: number) => { c.beginPath(); c.arc(x * s, y * s, rad * s, 0, TAU); c.fill() }
const sLine = (c: CanvasRenderingContext2D, s: number, w: number, pts: number[][]) => { c.lineWidth = w; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x * s, y * s) : c.moveTo(x * s, y * s))); c.stroke() }
// Silhouettes are drawn bold and simple (Matt 2026-12-07: they must read at 10px on a phone): one
// fat shape per weapon, no sights, holes or belts. The rifle is a short, chunky carbine.
const sRifle: Pen = (c, s) => {
  sShape(c, s, [[-1.16, -0.07], [-0.51, -0.29], [-0.51, 0.2], [-1.16, 0.58]]) // stock
  sShape(c, s, [[-0.52, -0.29], [0.36, -0.29], [0.36, 0.17], [-0.52, 0.17]]) // receiver
  sShape(c, s, [[0.35, -0.23], [1.16, -0.23], [1.16, -0.03], [0.35, -0.03]]) // barrel
}
// how big a silhouette sits in each outer shape (they are wide, so roomy shapes take them larger)
const SIL_FIT: Partial<Record<IconShape, number>> = { circle: 1.0, square: 1.15, hexagon: 1.1, triangle: 0.88, diamond: 0.9, pill: 1.35, star: 0.75, cross: 0.8 }
const SILHOUETTE: Record<Silhouette, Pen> = {
  sword: (c, s) => { c.save(); c.rotate(-0.8); sShape(c, s, [[-0.55, -0.2], [0.95, -0.2], [1.35, 0], [0.95, 0.2], [-0.55, 0.2]]); sBox(c, s, -0.72, -0.62, 0.26, 1.24); sBox(c, s, -1.3, -0.13, 0.62, 0.26); c.restore() },
  // two crossed pikes with broad heads
  pike: (c, s) => { for (const a of [-0.95, 0.95]) { c.save(); c.rotate(a); if (a > 0) c.scale(-1, 1); sBox(c, s, -1.25, -0.1, 1.9, 0.2); sShape(c, s, [[0.5, -0.32], [1.35, 0], [0.5, 0.32]]); c.restore() } },
  bow: (c, s) => { c.lineCap = 'round'; c.lineWidth = s * 0.27; c.beginPath(); c.arc(-0.55 * s, 0, 1.2 * s, -1.1, 1.1); c.stroke(); sLine(c, s, s * 0.1, [[0, -1.07], [0, 1.07]]); sLine(c, s, s * 0.17, [[-0.95, 0], [0.95, 0]]); sShape(c, s, [[0.8, -0.32], [1.4, 0], [0.8, 0.32]]) },
  // a log with an iron head under a pitched roof
  ram: (c, s) => { sShape(c, s, [[-1.3, -0.3], [-0.95, -1], [0.75, -1], [1.05, -0.3]]); sBox(c, s, -1.35, -0.08, 2.1, 0.36); sShape(c, s, [[0.75, -0.22], [1.2, -0.22], [1.5, 0.1], [1.2, 0.42], [0.75, 0.42]]); sDot(c, s, -0.75, 0.75, 0.33); sDot(c, s, 0.5, 0.75, 0.33) },
  // a throwing arm, half way up, with its stone
  catapult: (c, s) => { sBox(c, s, -1.3, 0.3, 2.5, 0.28); sLine(c, s, s * 0.24, [[0.55, 0.35], [-0.85, -0.65]]); sLine(c, s, s * 0.2, [[0.1, 0.35], [0.5, -0.65], [0.95, 0.35]]); sDot(c, s, -0.95, -0.85, 0.42); sDot(c, s, -0.8, 0.82, 0.33); sDot(c, s, 0.7, 0.82, 0.33) },
  // a round pot with a flame out of its neck
  firepot: (c, s) => { sDot(c, s, 0, 0.45, 0.78); sBox(c, s, -0.42, -0.48, 0.84, 0.26); sShape(c, s, [[-0.42, -0.58], [-0.5, -1], [-0.1, -0.85], [0.05, -1.5], [0.5, -0.95], [0.4, -0.58]]) },
  // a pickaxe
  pick: (c, s) => { c.save(); c.rotate(0.6); sBox(c, s, -0.13, -0.8, 0.26, 2.1); sShape(c, s, [[-1.15, -0.35], [-0.5, -0.95], [0, -1.08], [0.5, -0.95], [1.15, -0.35], [0.45, -0.62], [-0.45, -0.62]]); c.restore() },
  // a chess knight's head
  horse: (c, s) => sShape(c, s, [[-0.75, 1.05], [-0.72, 0.25], [-0.42, -0.5], [-0.1, -0.85], [-0.05, -1.25], [0.25, -0.95], [0.6, -0.65], [1.1, 0.05], [0.95, 0.38], [0.6, 0.4], [0.25, 0.15], [0.32, 0.55], [0.7, 1.05]]),
  // a horseshoe: light horse
  rider: (c, s) => { c.lineCap = 'butt'; c.lineWidth = s * 0.46; c.beginPath(); c.arc(0, -0.12 * s, 0.86 * s, Math.PI * 0.72, Math.PI * 2.28); c.stroke(); for (const d of [-1, 1]) sBox(c, s, d * 0.62 - 0.38, 0.62, 0.76, 0.34) },
  rifle: sRifle,
  rifles: (c, s, lw, fill) => { for (const a of [-0.75, 0.75]) { c.save(); c.rotate(a); if (a > 0) c.scale(-1, 1); c.scale(0.85, 0.85); sRifle(c, s, lw, fill); c.restore() } },
  mgun: (c, s, lw) => {
    sShape(c, s, [[-1.45, -0.43], [-0.07, -0.43], [-0.07, -0.55], [1.45, -0.55], [1.45, 0.12], [-0.07, 0.12], [-0.07, 0.32], [-0.51, 0.32], [-0.51, 0.9], [-1.16, 0.9], [-1.16, 0.32], [-1.45, 0.32]]) // stock, receiver, fat jacket and ammo box in one block
    c.lineCap = 'butt'; sLine(c, s, s * 0.25, [[0.51, 0.0], [0.14, 1.13]]) // bipod legs
    sLine(c, s, s * 0.25, [[0.51, 0.0], [0.99, 1.13]])
    void lw
  },
  // the bazooka man's own tube: long and plain, blast cone at the back, open muzzle (no warhead)
  bazooka: (c, s) => sShape(c, s, [[-1.45, -0.87], [-0.72, -0.32], [1.45, -0.32], [1.45, 0.32], [-0.72, 0.32], [-1.45, 0.87]]), // big blast cone + long fat tube
  // a rocket launcher with the warhead showing (the lab's 'rocket' gun style)
  rocket: (c, s) => {
    sBox(c, s, -1.25, -0.2, 1.95, 0.36) // tube
    sShape(c, s, [[-1.45, -0.32], [-1.2, -0.2], [-1.2, 0.16], [-1.45, 0.28]]) // flared back end
    sShape(c, s, [[0.65, -0.28], [1.05, -0.28], [1.45, -0.02], [1.05, 0.24], [0.65, 0.24]]) // warhead
    sBox(c, s, 0.05, -0.38, 0.1, 0.18) // sight
    sBox(c, s, -0.4, 0.16, 0.14, 0.36); sBox(c, s, 0.1, 0.16, 0.14, 0.28) // grips
  },
  flamer: (c, s) => {
    sShape(c, s, [[-1.45, -0.61], [-0.75, -0.61], [-0.75, 0.72], [-1.45, 0.72]]) // fuel tank
    sShape(c, s, [[-0.65, -0.12], [0.65, -0.12], [0.65, 0.17], [-0.65, 0.17]]) // wand
    c.fillStyle = '#e27a3b'; sShape(c, s, [[0.61, -0.52], [1.45, 0.03], [0.61, 0.58], [0.81, 0.03]]); c.fillStyle = c.strokeStyle // flame tongue
  },
  tank: (c, s) => {
    sShape(c, s, [[-1.45, 0.07], [-1.23, -0.29], [1.16, -0.29], [1.45, 0.07], [1.28, 0.65], [-1.28, 0.65]]) // hull and tracks
    sShape(c, s, [[-0.72, -0.29], [-0.55, -0.8], [0.36, -0.8], [0.55, -0.29]]) // turret
    sShape(c, s, [[0.43, -0.68], [1.52, -0.68], [1.52, -0.48], [0.43, -0.48]]) // barrel
  },
  truck: (c, s, lw, fill) => {
    sShape(c, s, [[-1.45, 0.22], [-1.45, -0.35], [-1.25, -0.55], [0.12, -0.55], [0.12, 0.22]]) // canvas-topped cargo bed
    sShape(c, s, [[0.25, 0.25], [0.25, -0.55], [0.82, -0.55], [1.02, -0.15], [1.42, -0.1], [1.42, 0.25]]) // cab and bonnet
    sBox(c, s, -1.45, 0.18, 2.87, 0.14) // chassis
    c.fillStyle = fill; sShape(c, s, [[0.36, -0.45], [0.75, -0.45], [0.9, -0.18], [0.36, -0.18]]) // window
    sBox(c, s, -0.98, -0.5, 0.07, 0.62); sBox(c, s, -0.45, -0.55, 0.07, 0.67) // canvas bows
    c.fillStyle = c.strokeStyle
    for (const x of [-1.0, -0.42, 0.95]) { sDot(c, s, x, 0.45, 0.28); c.fillStyle = fill; sDot(c, s, x, 0.45, 0.09); c.fillStyle = c.strokeStyle } // wheels
  },
  mortar: (c, s, lw) => {
    sShape(c, s, [[-1.15, 0.72], [-0.15, 0.72], [-0.32, 0.5], [-0.98, 0.5]]) // base plate
    c.lineCap = 'butt'; sLine(c, s, s * 0.34, [[-0.65, 0.55], [0.45, -0.95]]) // tube
    sLine(c, s, lw * 1.3, [[-0.15, 0.72], [0.12, -0.38], [0.55, 0.72]]) // bipod
    sBox(c, s, -0.02, -0.46, 0.34, 0.16) // elevating gear
  },
  grenade: (c, s, lw, fill) => {
    c.beginPath(); c.ellipse(0, 0.2 * s, 0.6 * s, 0.75 * s, 0, 0, TAU); c.fill() // body
    sBox(c, s, -0.22, -0.78, 0.44, 0.3) // fuse
    sShape(c, s, [[0.18, -0.74], [0.55, -0.7], [0.66, -0.12], [0.5, -0.12], [0.4, -0.56], [0.18, -0.56]]) // lever
    c.lineWidth = lw; c.beginPath(); c.arc(-0.42 * s, -0.72 * s, 0.2 * s, 0, TAU); c.stroke() // pin ring
    c.strokeStyle = fill; c.lineCap = 'butt'; sLine(c, s, lw * 0.9, [[-0.6, 0.0], [0.6, 0.0]]); sLine(c, s, lw * 0.9, [[-0.55, 0.45], [0.55, 0.45]]); sLine(c, s, lw * 0.9, [[0, -0.5], [0, 0.92]]) // segments
    c.strokeStyle = c.fillStyle as string
  },
  helmet: (c, s, lw, fill) => {
    c.beginPath(); c.arc(0, 0.3 * s, 0.95 * s, Math.PI, TAU); c.fill() // steel pot
    sShape(c, s, [[-1.35, 0.25], [1.35, 0.25], [1.2, 0.45], [-1.2, 0.45]]) // brim
    c.strokeStyle = fill; sLine(c, s, lw * 0.8, [[-0.75, 0.05], [0.75, 0.05]]); c.strokeStyle = c.fillStyle as string // rim band
  },
  // the engineer's shovel, standing on a slant: D-grip up top, pointed blade down
  shovel: (c, s, lw) => {
    c.save(); c.rotate(0.6)
    sBox(c, s, -0.09, -1.0, 0.18, 1.15) // shaft
    c.lineWidth = lw * 1.2; c.beginPath(); c.moveTo(-0.32 * s, -0.9 * s); c.lineTo(0, -1.22 * s); c.lineTo(0.32 * s, -0.9 * s); c.closePath(); c.stroke() // D-grip
    sShape(c, s, [[-0.42, 0.1], [0.42, 0.1], [0.38, 0.72], [0, 1.08], [-0.38, 0.72]]) // blade
    c.restore()
  },
}
// the mark inside an icon, drawn around (0, y0) in ink; r is the icon's size
function iconMark(m: IconMark, letter: string, r: number, lw: number, y0: number, fill: string, shape: IconShape) {
  const c = ctx, s = r * 0.5
  c.save(); c.translate(0, y0); c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath()
  if (m === 'dot') { c.arc(0, 0, r * 0.25, 0, TAU); c.fill() }
  else if (m === 'dots') for (let i = -1; i <= 1; i++) { c.beginPath(); c.arc(i * r * 0.42, 0, r * 0.16, 0, TAU); c.fill() }
  else if (m === 'ring') { c.lineWidth = lw * 1.2; c.arc(0, 0, r * 0.3, 0, TAU); c.stroke() }
  else if (m === 'bar') { c.lineWidth = lw * 1.4; c.moveTo(-r * 0.42, 0); c.lineTo(r * 0.42, 0); c.stroke() }
  else if (m === 'flame') {
    c.fillStyle = '#e27a3b'; c.moveTo(0, -s * 1.15); c.bezierCurveTo(s * 0.5, -s * 0.5, s * 0.85, 0, s * 0.6, s * 0.5)
    c.quadraticCurveTo(0, s * 1.05, -s * 0.6, s * 0.5); c.bezierCurveTo(-s * 0.85, 0, -s * 0.2, -s * 0.3, 0, -s * 1.15); c.fill()
  }
  else if (m === 'gun') { c.arc(0, 0, r * 0.4, 0, TAU); c.fill() }
  else if (m === 'star') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * TAU) / 10, q = i % 2 ? s * 0.45 : s * 1.05; c.lineTo(Math.cos(a) * q, Math.sin(a) * q) } c.closePath(); c.fill() }
  else if (m === 'knife') {
    // a dagger, point up and to the right: blade, guard, grip
    c.rotate(Math.PI / 4)
    c.moveTo(0, -s * 1.25); c.lineTo(s * 0.26, -s * 0.85); c.lineTo(s * 0.2, s * 0.2); c.lineTo(-s * 0.2, s * 0.2); c.lineTo(-s * 0.26, -s * 0.85); c.closePath(); c.fill()
    c.fillRect(-s * 0.55, s * 0.2, s * 1.1, s * 0.22); c.fillRect(-s * 0.14, s * 0.42, s * 0.28, s * 0.6)
  }
  else if (m === 'plus') { c.lineWidth = lw * 1.5; c.moveTo(-s * 0.8, 0); c.lineTo(s * 0.8, 0); c.moveTo(0, -s * 0.8); c.lineTo(0, s * 0.8); c.stroke() }
  else if (m === 'chevron') { c.lineWidth = lw * 1.5; c.moveTo(-s * 0.8, -s * 0.15); c.lineTo(0, s * 0.55); c.lineTo(s * 0.8, -s * 0.15); c.moveTo(-s * 0.8, -s * 0.75); c.lineTo(0, -s * 0.05); c.lineTo(s * 0.8, -s * 0.75); c.stroke() }
  else if (m === 'bolt') { c.moveTo(s * 0.3, -s * 1.1); c.lineTo(-s * 0.55, s * 0.12); c.lineTo(-s * 0.02, s * 0.12); c.lineTo(-s * 0.3, s * 1.1); c.lineTo(s * 0.55, -s * 0.15); c.lineTo(s * 0.02, -s * 0.15); c.closePath(); c.fill() }
  else if (m === 'crosshair') { c.lineWidth = lw; c.arc(0, 0, s * 0.62, 0, TAU); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.moveTo(dx * s * 0.3, dy * s * 0.3); c.lineTo(dx * s, dy * s) } c.stroke() }
  else if (m === 'skull') {
    c.arc(0, -s * 0.2, s * 0.85, 0, TAU); c.fill(); c.fillRect(-s * 0.5, s * 0.25, s * 1.0, s * 0.62)
    c.fillStyle = fill
    for (const x of [-1, 1]) { c.beginPath(); c.arc(x * s * 0.36, -s * 0.15, s * 0.26, 0, TAU); c.fill() }
    c.fillRect(-s * 0.07, s * 0.5, s * 0.14, s * 0.37)
  }
  else if (m in SILHOUETTE) { const k = SIL_FIT[shape] ?? 1.1; c.scale(k, k); SILHOUETTE[m as Silhouette](c, s, lw / k, fill) }
  else if (m === 'letter' && letter) {
    c.font = `700 ${r * 1.25}px "Barlow Condensed", "Arial Narrow", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText(letter.slice(0, 2).toUpperCase(), 0, r * 0.05)
  }
  c.restore()
}
// the map icon for a unit (kind = unit id): a heading notch, its shape with its inner mark, and its letter
export function glyph(kind: string, face: number, turret: number, P: Pal, side: 'khaki' | 'olive', r: number, lw: number, notch = true) {
  const { shape, mark, letter } = iconOf(kind), fill = side === 'khaki' ? P.light : P.col
  const R0 = shape === 'pill' ? r * 1.5 : r * 1.1, R1 = R0 + r * 0.75
  // the notch shows which way the unit faces (call-in buttons leave it off)
  if (notch) { ctx.fillStyle = P.ink; ctx.beginPath(); ctx.moveTo(Math.cos(face) * R1, Math.sin(face) * R1); ctx.lineTo(Math.cos(face + 0.5) * R0, Math.sin(face + 0.5) * R0); ctx.lineTo(Math.cos(face - 0.5) * R0, Math.sin(face - 0.5) * R0); ctx.closePath(); ctx.fill() }
  ctx.fillStyle = fill; ctx.strokeStyle = line(P.ink); ctx.lineWidth = lw * 1.4; ctx.beginPath()
  const poly = (n: number, rad: number, a0: number, inner = 0) => { for (let i = 0; i < n * (inner ? 2 : 1); i++) { const rr2 = inner && i % 2 ? inner : rad, a = a0 + (i * TAU) / (n * (inner ? 2 : 1)); if (i) ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); else ctx.moveTo(Math.cos(a) * rr2, Math.sin(a) * rr2) } ctx.closePath() }
  if (shape === 'circle') ctx.arc(0, 0, r * 0.85, 0, TAU)
  else if (shape === 'square') ctx.rect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7)
  else if (shape === 'triangle') { ctx.moveTo(0, -r * 1.05); ctx.lineTo(r, r * 0.8); ctx.lineTo(-r, r * 0.8); ctx.closePath() }
  else if (shape === 'diamond') { ctx.moveTo(0, -r * 1.1); ctx.lineTo(r * 1.0, 0); ctx.lineTo(0, r * 1.1); ctx.lineTo(-r * 1.0, 0); ctx.closePath() }
  else if (shape === 'hexagon') poly(6, r * 0.98, 0)
  else if (shape === 'star') poly(5, r * 1.2, -Math.PI / 2, r * 0.55)
  else if (shape === 'cross') { const a = r * 0.38, b = r * 1.0; ctx.moveTo(-a, -b); ctx.lineTo(a, -b); ctx.lineTo(a, -a); ctx.lineTo(b, -a); ctx.lineTo(b, a); ctx.lineTo(a, a); ctx.lineTo(a, b); ctx.lineTo(-a, b); ctx.lineTo(-a, a); ctx.lineTo(-b, a); ctx.lineTo(-b, -a); ctx.lineTo(-a, -a); ctx.closePath() }
  else rr(-r * 1.4, -r * 0.8, r * 2.8, r * 1.6, r * 0.5)
  ctx.fill(); ctx.stroke()
  ctx.fillStyle = P.ink; ctx.strokeStyle = line(P.ink)
  // a tank's icon always shows where its gun points
  if (shape === 'pill' || mark === 'gun') { ctx.lineWidth = lw * 1.8; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(turret) * r * 1.9, Math.sin(turret) * r * 1.9); ctx.stroke() }
  iconMark(mark, letter, r, lw, shape === 'triangle' ? r * 0.2 : 0, fill, shape)
}
