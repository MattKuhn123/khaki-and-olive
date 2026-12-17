// The toy soldiers themselves: upright molded-plastic figures on a top-down table,
// ported from the art mock-up. Pure drawing, no game rules. Every function draws into
// the context set with setCtx(), in local coordinates where the figure's feet sit at
// (0, 0), up is -y, and side views face +x.

import { LOOK, type Hat, type IconMark, type IconShape, type Kit, type Shared, type TankLook, type UnitIcon } from '../data/look'
import { STATS, bodyOf } from '../data/stats'

const TAU = Math.PI * 2
let ctx: CanvasRenderingContext2D
export function setCtx(c: CanvasRenderingContext2D) { ctx = c }

export interface Pal { col: string; deep: string; light: string; ink: string; tread: string }
// team colors live in data/look.ts so the unit lab can tune them
export const BASE_PAL: Record<'khaki' | 'olive' | 'ally', Pal> = { get khaki() { return LOOK.khaki }, get olive() { return LOOK.olive }, get ally() { return LOOK.ally } } as Record<'khaki' | 'olive' | 'ally', Pal>
export const CHAR: Pal = { col: '#4a3c2a', deep: '#2b241b', light: '#5c4b34', ink: '#16120c', tread: '#221c15' }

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
  return { col: shade(B.col, f, d), deep: shade(B.deep, f, d), light: shade(B.light, f, d), ink: B.ink, tread: shade(B.tread, f, d) }
}
export type Grime = { x: number; y: number; r: number; light: boolean }[]
export const makeGrime = (): Grime => Array.from({ length: 9 }, () => ({ x: rnd(-1.4, 1.4), y: rnd(-15.2, -11), r: rnd(0.35, 0.9), light: Math.random() < 0.45 }))
let GRIME: Grime | null = null

// The kit (gear, weapon, pose and own sizes) of the soldier type being drawn. Outside a figure
// it is a blank kit, so tanks and shared shapes follow the All soldiers settings.
const BLANK: Kit = { own: {}, parts: {}, hat: 'pot', pack: 'none', canteen: false, pouches: false, bandolier: false, crossbelts: false, radio: false, plates: false, kneepads: false, gun: '', gunLength: 1, gunThick: 1, bayonet: false, lean: 0, stride: 1 }
let K: Kit = BLANK
// a unit's own kit, or (for a unit with none yet) the kit of the body it uses
export function kitOf(kind: string): Kit | undefined { const k = kind === 'rifleAim' ? 'rifle' : kind === 'engineerWork' ? 'engineer' : kind, kits = LOOK.kits as Record<string, Kit>; return kits[k] ?? kits[bodyOf(k)] }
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
// Equipment: a unit can carry another body's weapon (STATS.units[id].carry). CARRY is set while such a figure is drawn.
let CARRY: Soldier | null = null, CARRY_DRAWN = false, CARRY_PAL: Pal | null = null, CARRY_LIT = false
// the carried weapon drawn from the body's weapon pivot (px, py): pointing ahead when it fires, carried low when it walks, end-on facing us, straight up from behind
function held(c: Soldier, px: number, py: number, P: Pal) {
  const [pose, view] = POSE.split('.'), fire = pose === 'fire', T = K.gunThick
  if (view === 'front') {
    if (c === 'rifle') rifle(px, py, px - 12, py + 5, P)
    else if (c === 'engineer') shovel(px, py, px - 5, py - 10, P)
    else if (c === 'mg') { ball(px, py, 1.7 * T, P.ink); ball(px, py, 0.8 * T, '#111') }
    else { ball(px, py, (c === 'bazooka' ? 2.8 : 1.6) * T, P.deep, P.ink, 0.8); ball(px, py, (c === 'bazooka' ? 1.5 : 0.8) * T, '#111'); if (c === 'flame' && CARRY_LIT) ball(px, py, 1.5, 'rgba(255,170,60,.95)') }
    return
  }
  if (view === 'back') {
    if (c === 'rifle') rifle(px, py, px - 12, py + 5, P)
    else if (c === 'mg') gun(px, py, px + 3, py - 12, 3 * T, P.ink)
    else if (c === 'flame') wand(px, py, px + 1, py - 6, P, false)
    else if (c === 'bazooka') { ball(px, py, 3.3 * T, P.deep, P.ink, 0.8); ball(px, py, 1.9 * T, '#111') }
    else shovel(px, py, px - 5, py - 10, P)
    return
  }
  const dx = 13, dy = fire ? -0.4 : 4.5
  if (c === 'rifle') rifle(px - 0.5, py, px + dx, py + dy, P)
  else if (c === 'mg') mgSide(px - 2, py, px + dx + 1, py + dy, P)
  else if (c === 'bazooka') tube(px - 8, py - dy * 0.6, px + 10, py + dy * 0.6, P)
  else if (c === 'flame') wand(px, py, px + 11, py + dy, P, CARRY_LIT)
  else if (fire) shovel(px, py, px + 9, py + 9, P)
  else shovel(px, py, px - 7, py - 9, P)
}
let REACH = 1 // the posed limb's length (1 = as sculpted)
// the unit lab shows parts that are left off until posed (a far arm, a leg hidden behind the body) faintly
let GHOSTS = false
export function showHiddenParts(on: boolean) { GHOSTS = on }
function part(name: PartName, px: number, py: number, f: () => void, hidden = false) {
  const key = `${POSE}.${name}`, fx = K.parts[key], was = REACH
  if (hidden && !fx && !GHOSTS) return
  if (name === 'weapon' && CARRY) { // a soldier carrying another body's weapon: the first weapon part draws it, the body's own weapon parts are dropped
    if (CARRY_DRAWN) return
    CARRY_DRAWN = true; const c = CARRY, P = CARRY_PAL!; f = () => held(c, px, py, P)
  }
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
  ctx.strokeStyle = ink; ctx.lineWidth = 0.4; ctx.beginPath(); ctx.moveTo(x + ux * u * 0.3 - uy * w * 0.4, y + uy * u * 0.3 + ux * w * 0.4); ctx.lineTo(x + ux * u * 0.3 + uy * w * 0.4, y + uy * u * 0.3 - ux * w * 0.4); ctx.stroke()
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
  ctx.closePath(); ctx.lineJoin = 'miter'; ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = lv('outline'); ctx.stroke()
}
function gun(x1: number, y1: number, x2: number, y2: number, w: number, ink: string) { ctx.lineCap = 'butt'; ctx.strokeStyle = ink; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke() }
export function ball(x: number, y: number, r: number, c: string, ink?: string | null, lw = 0.8) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); if (ink) { ctx.strokeStyle = ink; ctx.lineWidth = lw; ctx.stroke() } }
export function ell(x: number, y: number, rx: number, ry: number, c: string, ink?: string | null, lw = 0.8, rot = 0) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); ctx.fill(); if (ink) { ctx.strokeStyle = ink; ctx.lineWidth = lw; ctx.stroke() } }
function rr(x: number, y: number, w: number, h: number, r: number) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath() }
export function blob(x: number, y: number, r: number, n: number[]) {
  ctx.beginPath(); const L = n.length
  for (let i = 0; i <= L; i++) { const a0 = (i / L) * TAU, r0 = r * n[i % L], a1 = ((i + 0.5) / L) * TAU, r1 = (r * (n[i % L] + n[(i + 1) % L])) / 2; const px = x + Math.cos(a0) * r0, py = y + Math.sin(a0) * r0; if (!i) ctx.moveTo(px, py); else ctx.quadraticCurveTo(px, py, x + Math.cos(a1) * r1, y + Math.sin(a1) * r1) }
  ctx.closePath()
}

// upright plastic base: a short disc
function baseDisc(cx: number, rx: number, ry: number, P: Pal) {
  ctx.fillStyle = P.deep; ctx.beginPath(); ctx.ellipse(cx, 0, rx, ry, 0, 0, Math.PI); ctx.lineTo(cx - rx, -1.6); ctx.lineTo(cx + rx, -1.6); ctx.closePath(); ctx.fill()
  ctx.strokeStyle = P.ink; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(cx, 0, rx, ry, 0, 0, Math.PI); ctx.moveTo(cx - rx, 0); ctx.lineTo(cx - rx, -1.6); ctx.moveTo(cx + rx, 0); ctx.lineTo(cx + rx, -1.6); ctx.stroke()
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
// hats seen from the side (facing +x), sitting on a head centred at (x, y)
function hatSide(x: number, y: number, P: Pal, hat: Hat) {
  const { col, deep, light, ink } = P
  ctx.fillStyle = col; ctx.strokeStyle = ink; ctx.lineWidth = 0.7
  if (hat === 'pot') {
    ctx.beginPath(); ctx.ellipse(x - 0.2, y - 0.5, 3.6, 3.1, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke()
    limb(x - 4.1, y - 0.4, x + 3.9, y - 0.6, 0.9, col, ink)
    ctx.strokeStyle = shineCol(1); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(x - 0.2, y - 0.6, 2.4, 2, 0, Math.PI * 1.15, Math.PI * 1.5); ctx.stroke()
  } else if (hat === 'brodie') {
    ctx.beginPath(); ctx.ellipse(x - 0.2, y - 0.9, 2.6, 2.3, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke()
    limb(x - 5.2, y - 0.8, x + 4.9, y - 1.1, 0.8, col, ink)
    ctx.strokeStyle = shineCol(1); ctx.lineWidth = 0.7; ctx.beginPath(); ctx.ellipse(x - 0.2, y - 1, 1.7, 1.5, 0, Math.PI * 1.15, Math.PI * 1.5); ctx.stroke()
  } else if (hat === 'boonie') {
    rr(x - 2.4, y - 4, 4.7, 3.4, 1.3); ctx.fill(); ctx.stroke()
    ctx.fillStyle = deep; ctx.fillRect(x - 2.35, y - 1.6, 4.6, 0.8)
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - 3.7, y - 0.1); ctx.quadraticCurveTo(x, y - 1.7, x + 3.7, y - 0.1); ctx.lineTo(x + 3.5, y + 0.5); ctx.quadraticCurveTo(x, y - 1, x - 3.5, y + 0.5); ctx.closePath(); ctx.fill(); ctx.stroke()
  } else if (hat === 'shako') {
    ctx.beginPath(); ctx.moveTo(x - 2.2, y - 0.6); ctx.lineTo(x + 2.2, y - 0.6); ctx.lineTo(x + 2.7, y - 7.2); ctx.lineTo(x - 2.7, y - 7.2); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(x - 2.6, y - 6.2); ctx.lineTo(x + 2.6, y - 6.2); ctx.stroke()
    limb(x + 1.4, y - 0.7, x + 4.2, y + 0.3, 0.8, deep, ink)
    ell(x + 0.9, y - 8.5, 1, 1.5, light, ink, 0.5)
    ctx.strokeStyle = shineCol(1); ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(x - 1.4, y - 1.4); ctx.lineTo(x - 1.7, y - 5.6); ctx.stroke()
  } else if (hat === 'ballistic') {
    // modern high-cut helmet: low at the back, cut high over the ear, rails on the side, a
    // night-vision mount on the brow with the goggles folded up, a counterweight pouch behind
    ctx.beginPath(); ctx.moveTo(x - 3.3, y + 0.6); ctx.lineTo(x - 3.3, y - 0.6); ctx.ellipse(x, y - 0.6, 3.3, 3.1, 0, Math.PI, 0)
    ctx.lineTo(x + 3.1, y - 0.3); ctx.lineTo(x + 1.3, y - 0.5); ctx.lineTo(x + 0.5, y - 1.3); ctx.lineTo(x - 1.5, y - 1.3); ctx.lineTo(x - 2.3, y + 0.6); ctx.closePath(); ctx.fill(); ctx.stroke()
    limb(x - 1.6, y - 2, x + 1.7, y - 2, 0.7, deep, ink)
    ctx.fillStyle = deep; rr(x - 4.3, y - 2.6, 1.2, 2, 0.3); ctx.fill(); ctx.stroke()
    rr(x + 2.1, y - 3.3, 1.6, 1.4, 0.3); ctx.fill(); ctx.stroke()
    limb(x + 3.2, y - 3, x + 4.6, y - 5, 1.4, deep, ink); ball(x + 4.6, y - 5, 0.45, ink)
    ctx.strokeStyle = shineCol(1); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(x - 0.2, y - 0.8, 2.2, 2, 0, Math.PI * 1.15, Math.PI * 1.5); ctx.stroke()
  } else if (hat === 'cap') {
    // modern patrol cap: a soft square-ish crown and a stiff bill
    ctx.beginPath(); ctx.moveTo(x - 2.5, y - 0.4); ctx.lineTo(x - 2.5, y - 2.2); ctx.quadraticCurveTo(x - 0.4, y - 3.9, x + 2.1, y - 2.6); ctx.lineTo(x + 2.5, y - 0.6); ctx.closePath(); ctx.fill(); ctx.stroke()
    limb(x + 1.4, y - 0.8, x + 4.6, y - 0.4, 0.8, col, ink)
    ctx.strokeStyle = deep; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(x - 0.3, y - 3.2); ctx.lineTo(x - 0.1, y - 0.6); ctx.stroke()
  } else {
    // worn side to side, so from the side we see its thin rounded edge
    ctx.beginPath(); ctx.ellipse(x - 0.1, y - 0.5, 2.5, 5.6, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke()
    ball(x + 1, y - 3.4, 0.75, light, ink, 0.4)
  }
}
// the bicorne seen from the front or back: worn side to side, a tall fan whose points reach past the
// ears and droop a little, sitting low on the head (not perched above it), with a dark band along
// the bottom, a light trim along the top edge and, in front, a round cockade on one side
function bicorneFace(x: number, y: number, P: Pal, front: boolean) {
  const { col, deep, light, ink } = P
  ctx.fillStyle = col; ctx.strokeStyle = ink; ctx.lineWidth = 0.7; ctx.lineJoin = 'miter'
  // after Matt's reference photo: an almost straight bottom resting low on the brow, pointed tips
  // that lift a little at the ends, sides that sweep up in a hollow curve, and a broad, flattish crown
  ctx.beginPath(); ctx.moveTo(x - 7.6, y - 1.3)
  ctx.quadraticCurveTo(x - 5.9, y - 2, x - 4.9, y - 3.9)
  ctx.bezierCurveTo(x - 3.6, y - 5.6, x + 3.6, y - 5.6, x + 4.9, y - 3.9)
  ctx.quadraticCurveTo(x + 5.9, y - 2, x + 7.6, y - 1.3)
  ctx.quadraticCurveTo(x + 3.8, y - 0.5, x, y - 0.5); ctx.quadraticCurveTo(x - 3.8, y - 0.5, x - 7.6, y - 1.3)
  ctx.closePath(); ctx.fill(); ctx.stroke()
  // band along the bottom edge
  ctx.strokeStyle = deep; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(x - 6.2, y - 1.45); ctx.quadraticCurveTo(x - 3.1, y - 1.05, x, y - 1.05); ctx.quadraticCurveTo(x + 3.1, y - 1.05, x + 6.2, y - 1.45); ctx.stroke()
  // trim just inside the top edge
  ctx.strokeStyle = light; ctx.lineWidth = 0.45; ctx.beginPath(); ctx.moveTo(x - 6.7, y - 1.75); ctx.quadraticCurveTo(x - 5.4, y - 2.4, x - 4.5, y - 3.8); ctx.bezierCurveTo(x - 3.3, y - 4.95, x + 3.3, y - 4.95, x + 4.5, y - 3.8); ctx.quadraticCurveTo(x + 5.4, y - 2.4, x + 6.7, y - 1.75); ctx.stroke()
  // cockade high on one side, as in the photo
  if (front) { ball(x + 3.5, y - 3.2, 1.05, deep, ink, 0.45); ball(x + 3.5, y - 3.2, 0.4, light) }
  ctx.strokeStyle = shineCol(1); ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(x - 1.4, y - 4.6); ctx.quadraticCurveTo(x - 3.2, y - 4.4, x - 4.2, y - 3.4); ctx.stroke()
}
// the modern high-cut helmet seen from the front or back: a dome cut up at the temples with rails
// down each side; in front the night-vision mount with its goggles folded up, behind a counterweight pouch
function ballisticFace(x: number, y: number, P: Pal, front: boolean) {
  const { col, deep, ink } = P
  ctx.fillStyle = col; ctx.strokeStyle = ink; ctx.lineWidth = 0.7
  ctx.beginPath(); ctx.moveTo(x - 3.6, y - 0.6); ctx.ellipse(x, y - 0.6, 3.6, 3.1, 0, Math.PI, 0)
  ctx.lineTo(x + 3.4, y + 0.4); ctx.lineTo(x + 2.5, y - 0.2); ctx.lineTo(x - 2.5, y - 0.2); ctx.lineTo(x - 3.4, y + 0.4); ctx.closePath(); ctx.fill(); ctx.stroke()
  limb(x - 3.4, y - 2.4, x - 3.4, y - 0.6, 0.7, deep, ink); limb(x + 3.4, y - 2.4, x + 3.4, y - 0.6, 0.7, deep, ink)
  ctx.fillStyle = deep
  if (front) {
    rr(x - 1, y - 3.1, 2, 1.3, 0.3); ctx.fill(); ctx.stroke()
    ball(x - 1, y - 4.3, 0.85, deep, ink, 0.5); ball(x + 1, y - 4.3, 0.85, deep, ink, 0.5); ball(x - 1, y - 4.3, 0.35, ink); ball(x + 1, y - 4.3, 0.35, ink)
  } else { rr(x - 1.3, y - 1.9, 2.6, 1.6, 0.3); ctx.fill(); ctx.stroke() }
  ctx.strokeStyle = shineCol(1); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(x, y - 0.8, 2.4, 2, 0, Math.PI * 1.15, Math.PI * 1.5); ctx.stroke()
}
// the modern patrol cap from the front (bill toward us) or back (an adjuster strap)
function capFace(x: number, y: number, P: Pal, front: boolean) {
  const { col, deep, ink } = P
  ctx.fillStyle = col; ctx.strokeStyle = ink; ctx.lineWidth = 0.7
  ctx.beginPath(); ctx.moveTo(x - 2.7, y - 0.6); ctx.lineTo(x - 2.6, y - 2.2); ctx.quadraticCurveTo(x, y - 4, x + 2.6, y - 2.2); ctx.lineTo(x + 2.7, y - 0.6); ctx.closePath(); ctx.fill(); ctx.stroke()
  if (front) { ctx.beginPath(); ctx.moveTo(x - 2.7, y - 0.8); ctx.lineTo(x + 2.7, y - 0.8); ctx.lineTo(x + 2.2, y + 0.3); ctx.lineTo(x - 2.2, y + 0.3); ctx.closePath(); ctx.fill(); ctx.stroke() }
  else { ctx.fillStyle = deep; ctx.fillRect(x - 0.9, y - 1.4, 1.8, 0.7) }
}
function headFront(x: number, y: number, P: Pal) {
  small(x, y, () => {
    const { col, deep, light, ink } = P, hat = K.hat
    ball(x, y, 2.5, light, ink, 0.7)
    ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(x - 0.95, y + 0.3, 0.42, 0, TAU); ctx.arc(x + 0.95, y + 0.3, 0.42, 0, TAU); ctx.fill()
    ctx.fillStyle = col; ctx.strokeStyle = ink; ctx.lineWidth = 0.7
    if (hat === 'pot') {
      ctx.beginPath(); ctx.ellipse(x, y - 0.7, 3.9, 2.9, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke()
      limb(x - 4.3, y - 0.6, x + 4.3, y - 0.6, 0.9, col, ink)
      ctx.strokeStyle = shineCol(1); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(x, y - 0.8, 2.6, 2, 0, Math.PI * 1.15, Math.PI * 1.5); ctx.stroke()
    } else if (hat === 'brodie') {
      ctx.beginPath(); ctx.ellipse(x, y - 1.2, 2.8, 2.3, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke()
      limb(x - 5.6, y - 1.1, x + 5.6, y - 1.1, 0.9, col, ink)
    } else if (hat === 'boonie') {
      ell(x, y - 0.9, 4, 0.95, col, ink, 0.7)
      rr(x - 2.6, y - 4.4, 5.2, 3.4, 1.3); ctx.fillStyle = col; ctx.fill(); ctx.stroke()
      ctx.fillStyle = deep; ctx.fillRect(x - 2.55, y - 2, 5.1, 0.8)
    } else if (hat === 'shako') {
      ctx.beginPath(); ctx.moveTo(x - 2.5, y - 0.9); ctx.lineTo(x + 2.5, y - 0.9); ctx.lineTo(x + 3.1, y - 7.6); ctx.lineTo(x - 3.1, y - 7.6); ctx.closePath(); ctx.fill(); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(x - 3, y - 6.6); ctx.lineTo(x + 3, y - 6.6); ctx.stroke()
      ctx.fillStyle = light; ctx.beginPath(); ctx.moveTo(x, y - 5.2); ctx.lineTo(x + 1.1, y - 3.8); ctx.lineTo(x, y - 2.4); ctx.lineTo(x - 1.1, y - 3.8); ctx.closePath(); ctx.fill(); ctx.stroke()
      ctx.fillStyle = deep; ctx.beginPath(); ctx.ellipse(x, y - 0.9, 2.9, 0.9, 0, 0, Math.PI); ctx.fill(); ctx.stroke()
      ell(x, y - 8.9, 1.1, 1.5, light, ink, 0.5)
    } else if (hat === 'ballistic') {
      ballisticFace(x, y, P, true)
    } else if (hat === 'cap') {
      capFace(x, y, P, true)
    } else {
      bicorneFace(x, y, P, true)
    }
  })
}
function headBack(x: number, y: number, P: Pal) {
  small(x, y, () => {
    const { col, deep, light, ink } = P, hat = K.hat
    limb(x, y + 1.5, x, y + 2.6, 2, deep, ink)
    if (hat === 'pot') {
      ell(x, y - 0.3, 3.9, 3.3, col, ink, 0.7)
      limb(x - 4.1, y + 1.2, x + 4.1, y + 1.2, 0.9, col, ink)
      ctx.strokeStyle = shineCol(1); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(x, y - 0.5, 2.6, 2.2, 0, Math.PI * 1.15, Math.PI * 1.5); ctx.stroke()
      return
    }
    ball(x, y + 0.2, 2.5, col, ink, 0.7)
    ctx.fillStyle = col; ctx.strokeStyle = ink; ctx.lineWidth = 0.7
    if (hat === 'brodie') {
      ctx.beginPath(); ctx.ellipse(x, y - 1, 2.8, 2.3, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke()
      limb(x - 5.6, y - 0.8, x + 5.6, y - 0.8, 0.9, col, ink)
    } else if (hat === 'boonie') {
      ell(x, y - 0.7, 4, 1, col, ink, 0.7)
      rr(x - 2.6, y - 4.2, 5.2, 3.4, 1.3); ctx.fillStyle = col; ctx.fill(); ctx.stroke()
      ctx.fillStyle = deep; ctx.fillRect(x - 2.55, y - 1.8, 5.1, 0.8)
    } else if (hat === 'shako') {
      ctx.beginPath(); ctx.moveTo(x - 2.5, y - 0.7); ctx.lineTo(x + 2.5, y - 0.7); ctx.lineTo(x + 3.1, y - 7.4); ctx.lineTo(x - 3.1, y - 7.4); ctx.closePath(); ctx.fill(); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(x - 3, y - 6.4); ctx.lineTo(x + 3, y - 6.4); ctx.stroke()
      ell(x, y - 8.7, 1.1, 1.5, light, ink, 0.5)
    } else if (hat === 'ballistic') {
      ballisticFace(x, y, P, false)
    } else if (hat === 'cap') {
      capFace(x, y, P, false)
    } else {
      bicorneFace(x, y, P, false)
    }
  })
}
const BRASS = '#b89a4a', STEEL = '#8c8a7c'
// rifle: long and slim in the figure's darker plastic with a fat stock
// (x1, y1) is the butt, (x2, y2) the muzzle. The kit picks the style, length and thickness.
export function rifle(x1: number, y1: number, x2: number, y2: number, P: Pal) {
  const L = K.gunLength, T = K.gunThick, dx = (x2 - x1) * L, dy = (y2 - y1) * L, ex = x1 + dx, ey = y1 + dy
  const len = Math.hypot(dx, dy) || 1; let nx = -dy / len, ny = dx / len; if (ny < 0) { nx = -nx; ny = -ny }
  const at = (t: number, o = 0) => [x1 + dx * t + nx * o, y1 + dy * t + ny * o]
  if (K.gun === 'musket') {
    limb(x1, y1, ex, ey, 1.1 * T, P.deep, P.ink); limb(x1, y1, x1 + dx * 0.2, y1 + dy * 0.2, 2.2 * T, P.deep, P.ink)
    ctx.strokeStyle = P.ink; ctx.lineWidth = 0.5; for (const t of [0.55, 0.8]) { const [a, b] = at(t, -0.8 * T), [c, d] = at(t, 0.8 * T); ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke() }
  } else if (K.gun === 'assault') {
    const [m0, m1] = at(0.4), [m2, m3] = at(0.43, 2.6 * T); limb(m0, m1, m2, m3, 1.2 * T, P.deep, P.ink)
    limb(x1, y1, ex, ey, 1.4 * T, P.deep, P.ink); limb(x1, y1, x1 + dx * 0.18, y1 + dy * 0.18, 2.2 * T, P.deep, P.ink)
    const [h0, h1] = at(0.3, -1.1 * T), [h2, h3] = at(0.46, -1.1 * T); limb(h0, h1, h2, h3, 0.8 * T, P.deep, P.ink)
  } else if (K.gun === 'carbine') {
    // modern carbine: slab stock, thick receiver, railed handguard, curved magazine, foregrip and a dark optic on top
    const L2 = (a: number, oa: number, b: number, ob: number, w: number) => { const [p, q] = at(a, oa), [r, t] = at(b, ob); limb(p, q, r, t, w, P.deep, P.ink) }
    L2(0.34, 0.4, 0.42, 2.8 * T, 1.3 * T) // magazine
    L2(0.26, 0.3, 0.23, 2 * T, 1 * T) // pistol grip
    L2(0.68, 0.5, 0.68, 1.7 * T, 0.9 * T) // foregrip
    L2(0.2, 0, 1, 0, 0.9 * T) // barrel
    L2(0.2, 0, 0.78, 0, 1.9 * T) // receiver and handguard
    L2(0, 0.5, 0.2, 0, 2 * T) // stock
    const [o0, o1] = at(0.36, -1.5 * T), [o2, o3] = at(0.5, -1.5 * T); gun(o0, o1, o2, o3, 1.3 * T, P.ink) // optic
  } else { limb(x1, y1, ex, ey, 1.4 * T, P.deep, P.ink); limb(x1, y1, x1 + dx * 0.22, y1 + dy * 0.22, 2.4 * T, P.deep, P.ink) }
  if (K.bayonet) { const [b0, b1] = at(1 + 3.4 / len); limb(ex, ey, b0, b1, 0.7, P.light, P.ink) }
}
function bedroll(x: number, y: number, w: number, P: Pal) { limb(x - w / 2, y, x + w / 2, y, 2.4, P.col, P.ink); ctx.strokeStyle = P.ink; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(x - w / 4, y - 1.2); ctx.lineTo(x - w / 4, y + 1.2); ctx.moveTo(x + w / 4, y - 1.2); ctx.lineTo(x + w / 4, y + 1.2); ctx.stroke() }
function belt(pts: number[][]) { for (const [x, y] of pts) { ctx.fillStyle = '#5a4512'; ctx.fillRect(x - 0.9, y - 0.5, 1.8, 1.2); ctx.fillStyle = BRASS; ctx.fillRect(x - 0.6, y - 0.4, 1.2, 0.9) } }
// heavy machine gun, side-on: boxy receiver, fat cooling jacket with holes, belt hanging down
export function mgSide(x0: number, y0: number, x1: number, y1: number, P: Pal) {
  const ink = P.ink, T = K.gunThick, dx = (x1 - x0) * K.gunLength, dy = (y1 - y0) * K.gunLength; x1 = x0 + dx; y1 = y0 + dy
  if (K.gun === 'lmg') {
    // modern light machine gun: slab stock, boxy receiver with a dark optic, soft ammo pouch, ribbed handguard, thin barrel
    const at = (t: number) => [x0 + dx * t, y0 + dy * t]
    const [s0, s1] = at(-0.08), [r0, r1] = at(0.14), [r2, r3] = at(0.46), [h2, h3] = at(0.7)
    gun(s0, s1 + 0.5, r0, r1, 2.4 * T, ink); gun(r0, r1, r2, r3, 3.4 * T, ink)
    const [o0, o1] = at(0.22), [o2, o3] = at(0.36); gun(o0, o1 - 2.6 * T, o2, o3 - 2.6 * T, 1.3 * T, ink)
    ctx.fillStyle = P.deep; ctx.strokeStyle = ink; ctx.lineWidth = 0.6; rr(r0 + dx * 0.06 - 0.4, r1 + 1.4 * T, 3.2 * T, 3.2 * T, 0.8); ctx.fill(); ctx.stroke()
    gun(r2, r3, h2, h3, 2.1 * T, ink); ctx.strokeStyle = P.deep; ctx.lineWidth = 0.4; for (const t of [0.52, 0.58, 0.64]) { const [a, b] = at(t); ctx.beginPath(); ctx.moveTo(a, b - 0.8 * T); ctx.lineTo(a, b + 0.8 * T); ctx.stroke() }
    gun(h2, h3, x1, y1, 1 * T, ink); ctx.fillStyle = ink; ctx.fillRect(x1 - 0.6, y1 - 0.9, 1.2, 1.8)
    return
  }
  if (K.gun === 'light') {
    gun(x0 - dx * 0.08, y0 - dy * 0.08 + 0.6, x0 + dx * 0.35, y0 + dy * 0.35, 3.2 * T, ink)
    ctx.fillStyle = ink; ctx.fillRect(x0 + dx * 0.18 - 0.9, y0 + 1, 1.8 * T, 2.6 * T)
    gun(x0 + dx * 0.35, y0 + dy * 0.35, x1, y1, 1.3 * T, ink)
    ctx.fillRect(x1 - 0.6, y1 - 1.1, 1.2, 2.2)
  } else {
    gun(x0, y0, x0 + dx * 0.3, y0 + dy * 0.3, 4.6 * T, ink)
    gun(x0 + dx * 0.3, y0 + dy * 0.3, x0 + dx * 0.85, y0 + dy * 0.85, 3.6 * T, ink)
    for (let i = 0; i < 4; i++) { const t = 0.38 + i * 0.13; ball(x0 + dx * t, y0 + dy * t, 0.55, P.light) }
    gun(x0 + dx * 0.85, y0 + dy * 0.85, x1, y1, 1.6 * T, ink)
    ctx.fillStyle = ink; ctx.fillRect(x1 - 0.8, y1 - 1.6, 1.6, 3.2)
  }
  belt([[x0 + 1, y0 + 2.4], [x0 - 0.2, y0 + 3.8], [x0 - 1.6, y0 + 5], [x0 - 3, y0 + 5.8]])
}
// flamethrower kit: two fuel tanks on the back, a wand with a pilot nozzle
// fuel tanks: twin (two cylinders), single (one fat cylinder) or triple
function tanksSide(x: number, y: number, P: Pal) {
  const T = K.gunThick, w = (K.gun === 'single' ? 4.4 : K.gun === 'modern' ? 3.8 : 3.4) * T
  if (K.gun === 'modern') { limb(x + 0.6, y + 1.2, x + 0.6, y - 7.4, 1, P.deep, P.ink); ball(x + 0.8 - w / 2, y - 7, 1, P.light, P.ink, 0.5) }
  ctx.fillStyle = STEEL; rr(x + 0.8 - w, y - 6.2, w, 7, 1.6); ctx.fill(); ctx.strokeStyle = P.ink; ctx.lineWidth = 0.7; ctx.stroke(); ctx.fillStyle = shineCol(1.4); ctx.fillRect(x + 1.4 - w, y - 5.4, 0.8, 5.4)
}
function tanksBack(x: number, y: number, P: Pal) {
  const T = K.gunThick, set = K.gun === 'single' ? [[0, 5.2]] : K.gun === 'modern' ? [[0, 4.4]] : K.gun === 'triple' ? [[-2.6, 2.5], [0, 2.5], [2.6, 2.5]] : [[-1.9, 3.4], [1.9, 3.4]]
  for (const [o, w] of set) { ctx.fillStyle = STEEL; rr(x + o * T - w * T / 2, y - 7, w * T, 7.6, 1.6); ctx.fill(); ctx.strokeStyle = P.ink; ctx.lineWidth = 0.7; ctx.stroke() }
  ctx.fillStyle = shineCol(1.4); ctx.fillRect(x + set[0][0] * T - set[0][1] * T / 2 + 0.6, y - 6.2, 0.7, 5.6)
  // modern: a backpack frame around the one tank and a pressure gauge on top
  if (K.gun === 'modern') { const h = 2.9 * T; limb(x - h, y + 0.8, x - h, y - 7.6, 0.9, P.deep, P.ink); limb(x + h, y + 0.8, x + h, y - 7.6, 0.9, P.deep, P.ink); limb(x - h, y - 3, x + h, y - 3, 0.8, P.deep, P.ink); ball(x + 1.2, y - 7.4, 1, P.light, P.ink, 0.5); gun(x + 1.2, y - 7.4, x + 1.6, y - 7.9, 0.3, P.ink) }
}
function wand(x1: number, y1: number, x2: number, y2: number, P: Pal, lit: boolean) {
  x2 = x1 + (x2 - x1) * K.gunLength; y2 = y1 + (y2 - y1) * K.gunLength
  gun(x1, y1, x2, y2, 1.5 * K.gunThick, P.ink); ball(x1 + (x2 - x1) * 0.3, y1 + (y2 - y1) * 0.3, 0.9, P.deep, P.ink, 0.5)
  ball(x2, y2, 0.9, P.ink); if (lit) ball(x2 + 0.6, y2, 1.2, 'rgba(255,170,60,.95)')
}
// ---------- gear ----------
// packs seen from behind, on a standing torso (dy shifts it down for a kneeling one)
function packBack(dy: number, P: Pal) {
  const { col, deep, ink } = P, pk = K.pack
  // kneeling: the small packs show as one low box (the head hides the bedroll)
  const small = pk === 'field' || pk === 'bedroll' || pk === 'ammo'
  if (dy && small) { ctx.fillStyle = deep; rr(-2.8, -9.8, 5.6, 5, 1); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.7; ctx.stroke() }
  ctx.save(); ctx.translate(0, dy); ctx.strokeStyle = ink; ctx.lineWidth = 0.7
  if (small && !dy) { ctx.fillStyle = deep; rr(-2.8, -17, 5.6, 5.4, 1); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-2.8, -15.3); ctx.lineTo(2.8, -15.3); ctx.stroke() }
  if (pk === 'ammo' && !dy) { ctx.fillStyle = deep; rr(-3.6, -16.4, 7.2, 6.4, 1); ctx.fill(); ctx.stroke() }
  if (pk === 'bedroll' && !dy) bedroll(0, -17.3, 7.5, P)
  if (pk === 'alice') {
    ctx.fillStyle = deep; rr(-4.7, -14.6, 1.8, 3.2, 0.5); ctx.fill(); ctx.stroke(); rr(2.9, -14.6, 1.8, 3.2, 0.5); ctx.fill(); ctx.stroke()
    rr(-3.3, -18.4, 6.6, 7.4, 1.3); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-3.3, -15.8); ctx.quadraticCurveTo(0, -14.8, 3.3, -15.8); ctx.stroke()
    ctx.fillStyle = col; ctx.fillRect(-0.5, -15.6, 1, 2.2)
  }
  if (pk === 'assault') {
    // modern assault pack: a squared-off bag with rows of webbing loops and a grab handle
    ctx.fillStyle = deep; rr(-3.3, -17.8, 6.6, 7.2, 1); ctx.fill(); ctx.stroke()
    limb(-1, -18.3, 1, -18.3, 0.7, deep, ink)
    ctx.strokeStyle = col; ctx.lineWidth = 0.45; for (const y of [-15.8, -14.4, -13]) { ctx.beginPath(); ctx.moveTo(-2.6, y); ctx.lineTo(2.6, y); ctx.stroke() }
    ctx.strokeStyle = ink; ctx.lineWidth = 0.4; for (const x of [-1.3, 0, 1.3]) { ctx.beginPath(); ctx.moveTo(x, -16.2); ctx.lineTo(x, -12.6); ctx.stroke() }
  }
  if (pk === 'knapsack') {
    ctx.fillStyle = deep; rr(-3.5, -16.9, 7, 6.2, 0.5); ctx.fill(); ctx.stroke()
    ctx.strokeStyle = col; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(-1.8, -16.9); ctx.lineTo(-1.8, -10.7); ctx.moveTo(1.8, -16.9); ctx.lineTo(1.8, -10.7); ctx.stroke()
    bedroll(0, -18, 8.4, P)
  }
  if (K.radio) {
    ctx.fillStyle = deep; ctx.strokeStyle = ink; ctx.lineWidth = 0.7; rr(-2.7, -20.2, 5.4, 7, 0.8); ctx.fill(); ctx.stroke()
    ball(-1.1, -18.6, 0.6, col); ball(1.1, -18.6, 0.6, col)
    ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(1.8, -20.2); ctx.lineTo(2.8, -29.5); ctx.stroke()
  }
  ctx.restore()
}
// packs seen from the side on a standing figure facing +x (hy = hip height); field packs and bedrolls are flat and hide behind the body
function packSide(hy: number, P: Pal) {
  const { col, deep, ink } = P, pk = K.pack
  ctx.fillStyle = deep; ctx.strokeStyle = ink; ctx.lineWidth = 0.7
  if (pk === 'ammo') { ctx.fillRect(-5.6, hy - 5, 3.6, 5); ctx.strokeRect(-5.6, hy - 5, 3.6, 5) }
  if (pk === 'alice') { rr(-6.4, hy - 7, 4.6, 7.2, 1.3); ctx.fill(); ctx.stroke(); rr(-5.6, hy - 3.2, 2.2, 2.6, 0.5); ctx.fill(); ctx.stroke() }
  if (pk === 'assault') { rr(-6, hy - 7.6, 4, 6.8, 1); ctx.fill(); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 0.45; for (const y of [5.6, 4.2, 2.8]) { ctx.beginPath(); ctx.moveTo(-5.5, hy - y); ctx.lineTo(-2.5, hy - y); ctx.stroke() } ctx.strokeStyle = ink; ctx.lineWidth = 0.7 }
  if (pk === 'knapsack') { ctx.fillRect(-5.8, hy - 6, 4, 5.4); ctx.strokeRect(-5.8, hy - 6, 4, 5.4); ell(-3.9, hy - 6.9, 2.6, 1.5, col, ink, 0.6) }
  if (K.radio) { ctx.fillStyle = deep; rr(-5.6, hy - 7.6, 3.4, 5.6, 0.8); ctx.fill(); ctx.stroke(); ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(-4.6, hy - 7.6); ctx.lineTo(-6.8, hy - 16.5); ctx.stroke() }
}
// straps, pouches and canteen on a standing torso; dy shifts them down for a kneeling one
function strapsFront(dy: number, P: Pal, back: boolean) {
  const { deep, light, ink } = P, m = back ? -1 : 1
  ctx.save(); ctx.translate(0, dy)
  if (K.plates) {
    // modern plate carrier: a squared vest over the chest with shoulder straps; magazine pouches in
    // front, rows of webbing loops behind
    ctx.fillStyle = P.col; ctx.strokeStyle = ink; ctx.lineWidth = 0.7
    limb(-2.3, -17.3, -2.3, -15.6, 1.3, P.col, ink); limb(2.3, -17.3, 2.3, -15.6, 1.3, P.col, ink)
    ctx.beginPath(); ctx.moveTo(-3.6, -16.4); ctx.lineTo(3.6, -16.4); ctx.lineTo(3.7, -11.2); ctx.lineTo(-3.7, -11.2); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.fillStyle = deep; ctx.lineWidth = 0.55
    if (!back) for (const x of [-2.8, -0.8, 1.2]) { rr(x, -13.7, 1.6, 2.4, 0.3); ctx.fill(); ctx.stroke() }
    else { ctx.strokeStyle = deep; ctx.lineWidth = 0.5; for (const y of [-15.2, -13.8, -12.4]) { ctx.beginPath(); ctx.moveTo(-3, y); ctx.lineTo(3, y); ctx.stroke() } limb(-0.9, -16.8, 0.9, -16.8, 0.7, deep, ink) }
  }
  if (K.crossbelts) { limb(-2.5, -16.1, 2.4, -11, 1, light, ink); limb(2.5, -16.1, -2.4, -11, 1, light, ink); if (!back) ball(0, -13.5, 0.75, light, ink, 0.4) }
  if (K.bandolier) { limb(-2.5 * m, -16.1, 2.5 * m, -10.9, 1.4, deep, ink); for (const t of [0.25, 0.5, 0.75]) ball((-2.5 + 5 * t) * m, -16.1 + 5.2 * t, 0.45, light) }
  if (K.pouches) { limb(-3, -11.1, 3, -11.1, 0.8, deep, ink); ctx.fillStyle = deep; ctx.strokeStyle = ink; ctx.lineWidth = 0.6; for (const x of back ? [-0.8] : [-2.5, 1]) { rr(x, -12.4, 1.5, 1.7, 0.3); ctx.fill(); ctx.stroke() } }
  if (K.canteen) ell(3.5 * m, -10.7, 1.1, 1.5, deep, ink, 0.6)
  if (K.radio && !back) { ctx.strokeStyle = ink; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(2.4, -17); ctx.lineTo(3.4, -27.5); ctx.stroke() }
  ctx.restore()
}
function strapsSide(hy: number, top: number, P: Pal) {
  const { deep, light, ink } = P
  if (K.plates) {
    // the vest's front and back plates stand proud of the chest and back, with pouches on the front
    limb(-0.1, hy - 0.9, 0.85, top + 0.9, 7, P.col, ink)
    ctx.fillStyle = deep; ctx.strokeStyle = ink; ctx.lineWidth = 0.55; rr(2.4, hy - 3.7, 1.5, 2.6, 0.3); ctx.fill(); ctx.stroke()
  }
  if (K.crossbelts) limb(-0.9, top + 0.8, 2.3, hy - 0.8, 1, light, ink)
  if (K.bandolier) { limb(-0.9, top + 0.8, 2.3, hy - 0.6, 1.4, deep, ink); ball(0.7, (top + hy) / 2, 0.45, light) }
  if (K.pouches) { limb(-2.6, hy - 0.8, 2.8, hy - 1.1, 0.8, deep, ink); ctx.fillStyle = deep; ctx.strokeStyle = ink; ctx.lineWidth = 0.6; rr(0.9, hy - 2.4, 1.6, 1.8, 0.3); ctx.fill(); ctx.stroke() }
  if (K.canteen) ell(-2.4, hy - 0.4, 1.1, 1.5, deep, ink, 0.6)
}
// side-view gear (pack, radio, straps, pouches, canteen) on a torso that isn't upright: the
// standing torso (hip at (0, -10)) is turned by a around the hip and moved to (hx, hy)
function gearSide(hx: number, hy: number, a: number, P: Pal, back: boolean) {
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(a); ctx.translate(0, 10)
  if (back) packSide(-10, P); else strapsSide(-10, -16.5, P)
  ctx.restore()
}
// straps, pouches and canteen seen side-on on a leaning or lying torso from the hip (hx, hy) to
// the shoulders (sx, sy), w wide: belts run corner to corner across it so they read clearly
function strapsTorso(hx: number, hy: number, sx: number, sy: number, w: number, P: Pal) {
  const { deep, light, ink } = P, L = Math.hypot(sx - hx, sy - hy), ux = (sx - hx) / L, uy = (sy - hy) / L
  let nx = -uy, ny = ux; if (nx < 0) { nx = -nx; ny = -ny } // across the torso, toward the chest
  const at = (t: number, o: number) => [hx + (sx - hx) * t + nx * o, hy + (sy - hy) * t + ny * o]
  const h = w / 2 - 0.5, [a, b] = at(0.92, -h), [c, d] = at(0.12, h)
  if (K.plates) {
    const [p0, p1] = at(0.14, 0), [p2, p3] = at(0.86, 0); limb(p0, p1, p2, p3, w + 1.6, P.col, ink)
    const [m0, m1] = at(0.42, w / 2 + 0.5); ctx.fillStyle = deep; ctx.strokeStyle = ink; ctx.lineWidth = 0.55; rr(m0 - 0.8, m1 - 0.9, 1.6, 1.8, 0.3); ctx.fill(); ctx.stroke()
  }
  if (K.crossbelts) { limb(a, b, c, d, 1.1, light, ink); const [e, f] = at(0.92, h), [g, i] = at(0.12, -h); limb(e, f, g, i, 1.1, light, ink); const [m, n] = at(0.52, 0); ball(m, n, 0.7, light, ink, 0.4) }
  if (K.bandolier) { limb(a, b, c, d, 1.4, deep, ink); for (const t of [0.3, 0.55, 0.8]) { const x = a + (c - a) * t, y = b + (d - b) * t; ball(x, y, 0.45, light) } }
  if (K.pouches) { const [p0, p1] = at(0.1, -h - 0.3), [q0, q1] = at(0.1, h + 0.3); limb(p0, p1, q0, q1, 0.8, deep, ink); const [r0, r1] = at(0.18, h * 0.4); ctx.fillStyle = deep; ctx.strokeStyle = ink; ctx.lineWidth = 0.6; rr(r0 - 0.8, r1 - 0.9, 1.6, 1.8, 0.3); ctx.fill(); ctx.stroke() }
  if (K.canteen) { const [c0, c1] = at(0.1, -h - 0.4); ell(c0, c1, 1.1, 1.5, deep, ink, 0.6) }
}
function dirtLegs(pts: number[][]) { if (legsPosed()) return; ctx.lineCap = 'butt'; ctx.strokeStyle = dirtCol('112,86,52', .42); ctx.lineWidth = 3; for (const [a, b, c, d] of pts) { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke() } }
function grime(dx: number) {
  if (!GRIME) return
  for (const g of GRIME) { ctx.fillStyle = g.light ? dirtCol('235,225,200', .22) : dirtCol('80,62,36', .38); ctx.beginPath(); ctx.ellipse(g.x * dx, g.y, g.r, g.r * 0.7, 0.6, 0, TAU); ctx.fill() }
  ctx.fillStyle = dirtCol('95,74,45', .22); ctx.beginPath(); ctx.ellipse(0, -11.4, 2.6 * dx, 1.2, 0, 0, TAU); ctx.fill()
}
function shine(x1: number, y1: number, x2: number, y2: number) { ctx.strokeStyle = shineCol(0.77); ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke() }

export type FigKind = 'rifle' | 'rifleAim' | 'mg' | 'bazooka' | 'flame' | 'engineer' | 'engineerWork'
export type View = 'side' | 'front' | 'back'
type Soldier = 'rifle' | 'mg' | 'bazooka' | 'flame' | 'engineer'

// ---------- postures ----------
// Each body stands, kneels or lies prone to move and to fire (an engineer "fires" when he works).
// The bazooka kneels side-on but stands toward or away, and fires as it is; the flamer fires standing.
type Posture = 'stand' | 'kneel' | 'prone'
const BODY_POSTURE: Record<Soldier, { walk: Posture; fire: Posture }> = {
  rifle: { walk: 'stand', fire: 'kneel' },
  mg: { walk: 'stand', fire: 'prone' },
  bazooka: { walk: 'kneel', fire: 'kneel' },
  flame: { walk: 'stand', fire: 'stand' },
  engineer: { walk: 'stand', fire: 'kneel' },
}
const soldierOf = (kind: FigKind): Soldier => (kind === 'rifleAim' ? 'rifle' : kind === 'engineerWork' ? 'engineer' : kind)

// The whole figure. kind picks the sculpt, view the side we see; prone puts the body in its
// firing pose (the gunner lies down; the bazooka and flamer keep their stance), stump draws a broken neck after the head flew off, lit shows the flamer's pilot light.
// kitKind: the unit whose gear to wear, when it isn't the sculpt's own (a new unit built on this body)
export function figure(kind: FigKind, view: View, prone: boolean, P: Pal, stump = false, lit = false, grimeList: Grime | null = null, kitKind?: string) {
  const carry = STATS.units[kitKind ?? kind]?.carry, own = soldierOf(kind)
  CARRY = carry && carry !== own ? carry : null; CARRY_DRAWN = false; CARRY_PAL = P; CARRY_LIT = lit
  withKit(kitKind ?? kind, () => { ctx.save(); try { figureBody(kind, view, prone, P, stump, lit, grimeList) } finally { ctx.restore(); GRIME = null; CARRY = null } })
}
function figureBody(kind: FigKind, view: View, prone: boolean, P: Pal, stump: boolean, lit: boolean, grimeList: Grime | null) {
  GRIME = grimeList
  const body = soldierOf(kind), pose = prone || kind === 'rifleAim' || kind === 'engineerWork' ? 'fire' : 'walk'
  const posture = BODY_POSTURE[body][pose]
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
      strapsTorso(-8, -2.6, 1, -3.4, 5, P)
      part('head', 3.4, -3.7, () => headSide(3.4, -6, P))
      part('weapon', 0.2, -2.4, () => {
        if (body === 'mg') { mgSide(0.2, -2.4, 15.5, -2.6, P); gun(11.5, -2.6, 10.4, 0, 1, ink); gun(11.5, -2.6, 12.8, 0, 1, ink) }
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
        if (body === 'mg') {
          gun(0, -3.6, 0, -0.6, 2.8, ink); ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(0, -2.4); ctx.lineTo(-4, 0.4); ctx.moveTo(0, -2.4); ctx.lineTo(4, 0.4); ctx.stroke()
          ball(0, -0.6, 1.2 * T, '#111', null)
        } else if (body === 'bazooka') { ball(0, -1.6, 2.8 * T, deep, ink, 0.8); ball(0, -1.6, 1.5 * T, '#111') }
        else if (body === 'flame') { ball(0, -1.6, 1.6, deep, ink, 0.6); ball(0, -1.6, 0.8, '#111'); if (lit) ball(0, -1.6, 1.5, 'rgba(255,170,60,.95)') }
        else { ball(0, -1.6, 1.7 * T, deep, ink, 0.7); ball(0, -1.6, 0.8 * T, '#111') }
      })
    })
  } else {
    baseDisc(0, 7.5, 3.3, P); ctx.translate(0, -1.6)
    part('torso', 0, -4, () => {
      part('weapon', 0, -11, () => {
        if (body === 'mg') { gun(0, -11, 0, -11 - 6.5 * GL, 2.4 * T, ink); ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(-3, -13); ctx.moveTo(0, -15); ctx.lineTo(3, -13); ctx.stroke() }
        else if (body === 'bazooka') gun(0, -11, 0, -11 - 6 * GL, 3.4 * T, ink)
        else if (body === 'engineer') shovel(0, -10, 0, -17, P)
        else gun(0, -11, 0, -11 - 5.5 * GL, (body === 'flame' ? 1.6 : 1.4) * T, ink)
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
    strapsTorso(0, -4.6, 3.2, -10, 5.4, P) // over the far arm: the straps are on the near side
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
    part('weapon', 1, -8.6, () => { ball(1, -8.6, 1.7 * T, P.deep, ink, 0.7); ball(1, -8.6, 0.8 * T, '#111') })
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
    strapsSide(hy, top, P)
    if (stump) { ctx.fillStyle = deep; ctx.strokeStyle = ink; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(-2, top + 1); ctx.lineTo(-1, top - 1.2); ctx.lineTo(0.2, top + 0.4); ctx.lineTo(1.4, top - 1.4); ctx.lineTo(3.6, top + 0.8); ctx.closePath(); ctx.fill(); ctx.stroke(); return }
    const hd = (x: number, y: number) => part('head', x, y + 2.3, () => headSide(x, y, P))
    if (kind === 'rifle') {
      hd(1.6, -19.2)
      part('weapon', -0.8, -16.4, () => rifle(-0.8, -16.4, 12.3, -11.7, P))
      part('arm1', 1, -15.2, () => arm(1, -15.2, 5.6, -13.9, 2.1, col, ink))
    }
    if (kind === 'mg') {
      hd(1.6, -19.2)
      part('weapon', -2.5, -12, () => { mgSide(-2.5, -12, 14, -13, P); const bx = -2.5 + 12.5 * GL; gun(bx, -12.8, bx - 1.5, -8.6, 1, ink); gun(bx, -12.8, bx + 1.8, -8.6, 1, ink) })
      part('arm1', 1.6, -15.4, () => arm(1.6, -15.4, 6, -12.6, 2.3, col, ink))
    }
    if (kind === 'bazooka') { hd(1.2, -17.4); part('weapon', 0.5, -16, () => tube(-8.5, -15.6, 9.5, -16.4, P)); part('arm1', 1.4, -13, () => arm(1.4, -13, 4.5, -15, 2.1, col, ink)) }
    if (kind === 'flame') {
      hd(1.6, -19.2)
      part('weapon', 1, -11, () => { ctx.strokeStyle = ink; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(-3.4, -9.6); ctx.quadraticCurveTo(-1, -6, 2, -10.4); ctx.stroke(); wand(1, -11, 12, -10, P, lit) })
      part('arm1', 1.4, -15.2, () => arm(1.4, -15.2, 6.4, -10.6, 2.2, col, ink))
    }
  } else if (view === 'front') {
    if (kind === 'flame' && K.gun !== 'single' && K.gun !== 'modern') { ctx.fillStyle = STEEL; ctx.fillRect(-4.6, -16, 1.6, 5); ctx.fillRect(3, -16, 1.6, 5) }
    limb(0, -10.5, 0, -16.5, 6.2, col, ink); shine(-2.2, -11, -2.2, -15.6); grime(1.4)
    strapsFront(0, P, false)
    const hf = (x: number) => part('head', x, -16.8, () => headFront(x, -19.3, P))
    if (kind === 'rifle') {
      hf(0); part('weapon', 4.2, -16.2, () => rifle(4.2, -16.2, -8.0, -10.9, P))
      part('arm2', 2.8, -16, () => arm(2.8, -16, 3.4, -15.2, 2.1, col, ink)); part('arm1', -2.8, -16, () => arm(-2.8, -16, -3.4, -13.4, 2.1, col, ink))
    }
    if (kind === 'mg') {
      hf(0); part('arm1', -3, -16, () => arm(-3, -16, -1.8, -11.8, 2.3, col, ink)); part('arm2', 3, -16, () => arm(3, -16, 1.8, -11.8, 2.3, col, ink))
      part('weapon', 0, -11.2, () => {
        if (K.gun === 'light') { ball(0, -11.2, 1.7 * T, ink); ball(0, -11.2, 0.8 * T, '#111') }
        else if (K.gun === 'lmg') { ctx.fillStyle = ink; ctx.fillRect(-1.1 * T, -15.4, 2.2 * T, 1.6); ball(0, -11.2, 1.9 * T, ink); ball(0, -11.2, 0.7 * T, '#111'); ctx.fillStyle = P.deep; ctx.strokeStyle = ink; ctx.lineWidth = 0.6; rr(-4.2, -10.4, 3, 3, 0.8); ctx.fill(); ctx.stroke(); return }
        else { ball(0, -11.2, 3.6 * T, ink); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; ball(Math.cos(a) * 2.5 * T, -11.2 + Math.sin(a) * 2.5 * T, 0.5, P.light) } ball(0, -11.2, 1.3 * T, '#111') }
        belt([[-3.2, -9.4], [-4.2, -8], [-4.8, -6.4], [-5, -4.8]])
      })
    }
    if (kind === 'bazooka') {
      hf(-0.6)
      part('weapon', 3.6, -17.2, () => {
        limb(3.6, -17.4, 4.2, -19.5, 3.8 * T, deep, ink)
        if (K.gun === 'rocket') { ball(3.6, -17.2, 3.2 * T, deep, ink, 0.8); ball(3.6, -17.2, 1 * T, ink) }
        else if (K.gun === 'atgm') { ball(3.6, -17.2, 3.6 * T, deep, ink, 0.8); ball(3.6, -17.2, 2.6 * T, P.col, ink, 0.5); ctx.fillStyle = deep; ctx.strokeStyle = ink; ctx.lineWidth = 0.6; rr(5.8, -18.8, 3 * T, 3 * T, 0.5); ctx.fill(); ctx.stroke(); ball(5.8 + 1.5 * T, -18.8 + 1.5 * T, 0.7 * T, ink) }
        else if (K.gun === 'disposable') { ball(3.6, -17.2, 2.2 * T, deep, ink, 0.8); ball(3.6, -17.2, 1.4 * T, '#111') }
        else { ball(3.6, -17.2, 2.8 * T, deep, ink, 0.8); ball(3.6, -17.2, 1.5 * T, '#111') }
      })
      part('arm1', -2.8, -16, () => arm(-2.8, -16, -1.6, -13, 2.1, col, ink))
      part('arm2', 2.8, -16, () => arm(2.8, -16, 3.4, -17.6, 2.1, col, ink), true)
    }
    if (kind === 'flame') {
      hf(0); part('arm1', -2.8, -16, () => arm(-2.8, -16, -0.6, -11.6, 2.2, col, ink)); part('arm2', 2.8, -16, () => arm(2.8, -16, 0.8, -11, 2.2, col, ink))
      part('weapon', 0.2, -10.6, () => { ball(0.2, -10.6, 1.6, P.deep, ink, 0.6); ball(0.2, -10.6, 0.8, '#111'); if (lit) ball(0.2, -10.6, 1.5, 'rgba(255,170,60,.95)') })
    }
  } else {
    if (kind === 'rifle') part('weapon', 4.6, -15.8, () => rifle(4.6, -15.8, -8.0, -10.8, P))
    if (kind === 'mg') part('weapon', -1.5, -12, () => { const w = K.gun === 'light' ? 2.2 : K.gun === 'lmg' ? 2.8 : 3.8; gun(-1.5, -12, -1.5 + 6.3 * GL, -12 - 12.5 * GL, w * T, ink); if (K.gun !== 'light') for (let i = 0; i < 3; i++) ball(0.5 + i * 1.3, -16 - i * 2.5, 0.5, P.light) })
    limb(0, -10.5, 0, -16.5, 6.2, col, ink); grime(1.4)
    strapsFront(0, P, true)
    packBack(0, P)
    if (kind === 'flame') tanksBack(0, -10.4, P)
    if (kind === 'mg' && K.gun !== 'lmg') part('weapon', -1.5, -12, () => belt([[2.8, -11], [3.6, -9.6], [4, -8]]))
    if (kind === 'flame') part('weapon', 2.6, -11, () => wand(2.6, -11, 3.4, -17, P, false), true)
    backArms(-16, col, ink, kind === 'mg' ? 2.3 : 2.1)
    part('head', 0, -16.8, () => headBack(0, -19.3, P))
    if (kind === 'bazooka') part('weapon', 3.8, -17.6, () => {
      limb(3.8, -17.4, 3.4, -15.2, 3.8 * T, deep, ink)
      const R = (K.gun === 'flared' ? 4.2 : K.gun === 'atgm' ? 3.8 : K.gun === 'disposable' ? 2.6 : 3.3) * T; ball(3.8, -17.6, R, deep, ink, 0.8); ball(3.8, -17.6, 1.9 * T, '#111')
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
      strapsTorso(0, -4.6, 4, -9.6, 5.4, P)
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
    strapsSide(-10, -16.5, P)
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
function holster(x: number, y: number, P: Pal) { ctx.fillStyle = P.deep; ctx.strokeStyle = P.ink; ctx.lineWidth = 0.5; rr(x - 1.2, y, 2.4, 3.4, 0.6); ctx.fill(); ctx.stroke() }
// the engineer's tool: a shaft from the grip (x1, y1) to the head (x2, y2). shovel: a D-grip and a pointed
// blade; spade: a long shaft with a square blade; pick: a curved double head across the end.
function shovel(x1: number, y1: number, x2: number, y2: number, P: Pal) {
  const L = K.gunLength, T = K.gunThick, ex = x1 + (x2 - x1) * L, ey = y1 + (y2 - y1) * L
  const len = Math.hypot(ex - x1, ey - y1) || 1, ux = (ex - x1) / len, uy = (ey - y1) / len, nx = -uy, ny = ux
  limb(x1, y1, ex, ey, 1 * T, P.deep, P.ink)
  if (K.gun === 'pick') {
    ctx.fillStyle = P.deep; ctx.strokeStyle = P.ink; ctx.lineWidth = 0.6; ctx.beginPath()
    ctx.moveTo(ex - nx * 5 * T - ux * 1.6, ey - ny * 5 * T - uy * 1.6); ctx.quadraticCurveTo(ex + ux * 1.4, ey + uy * 1.4, ex + nx * 5 * T - ux * 1.6, ey + ny * 5 * T - uy * 1.6)
    ctx.lineTo(ex + nx * 3 * T, ey + ny * 3 * T); ctx.quadraticCurveTo(ex - ux * 0.4, ey - uy * 0.4, ex - nx * 3 * T, ey - ny * 3 * T); ctx.closePath(); ctx.fill(); ctx.stroke()
    return
  }
  const long = K.gun === 'spade', bw = (long ? 2.3 : 2) * T, bl = (long ? 4.2 : 4.6) * T
  if (!long) { ctx.strokeStyle = P.ink; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(x1 - nx * 1.3, y1 - ny * 1.3); ctx.lineTo(x1 - ux * 1.6, y1 - uy * 1.6); ctx.lineTo(x1 + nx * 1.3, y1 + ny * 1.3); ctx.stroke() }
  ctx.fillStyle = P.col; ctx.strokeStyle = P.ink; ctx.lineWidth = 0.6; ctx.beginPath()
  ctx.moveTo(ex - nx * bw, ey - ny * bw); ctx.lineTo(ex + nx * bw, ey + ny * bw)
  if (long) { ctx.lineTo(ex + nx * bw + ux * bl, ey + ny * bw + uy * bl); ctx.lineTo(ex - nx * bw + ux * bl, ey - ny * bw + uy * bl) }
  else { ctx.lineTo(ex + nx * bw * 0.8 + ux * bl * 0.75, ey + ny * bw * 0.8 + uy * bl * 0.75); ctx.lineTo(ex + ux * bl, ey + uy * bl); ctx.lineTo(ex - nx * bw * 0.8 + ux * bl * 0.75, ey - ny * bw * 0.8 + uy * bl * 0.75) }
  ctx.closePath(); ctx.fill(); ctx.stroke()
  ctx.strokeStyle = shineCol(0.9); ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(ex - nx * bw * 0.5 + ux * 0.8, ey - ny * bw * 0.5 + uy * 0.8); ctx.lineTo(ex - nx * bw * 0.4 + ux * bl * 0.6, ey - ny * bw * 0.4 + uy * bl * 0.6); ctx.stroke()
}
// the bazooka tube, side-on: (x1, y1) is the back end; flared adds a blast cone, rocket shows the warhead
function tube(x1: number, y1: number, x2: number, y2: number, P: Pal) {
  const T = K.gunThick, mx = (x1 + x2) / 2, my = (y1 + y2) / 2, hx = (x2 - x1) / 2 * K.gunLength, hy = (y2 - y1) / 2 * K.gunLength
  const ax = mx - hx, ay = my - hy, bx = mx + hx, by = my + hy, w = (K.gun === 'atgm' ? 4.4 : K.gun === 'disposable' ? 2.8 : 3.8) * T
  limb(ax, ay, bx, by, w, P.deep, P.ink)
  const along = (t: number, o = 0) => { const L = Math.hypot(bx - ax, by - ay) || 1; return [ax + (bx - ax) * t - (by - ay) / L * o, ay + (by - ay) * t + (bx - ax) / L * o] }
  if (K.gun === 'atgm') {
    // modern guided missile launcher: a fat tube with end caps and a boxy sight unit clamped on the side
    for (const t of [0.04, 0.96]) { const [a, b] = along(t - 0.03), [c, d] = along(t + 0.03); limb(a, b, c, d, w * 1.2, P.deep, P.ink) }
    const [c0, c1] = along(0.38, -w * 0.7), [c2, c3] = along(0.62, -w * 0.7); limb(c0, c1, c2, c3, 2.8 * T, P.deep, P.ink)
    const [l0, l1] = along(0.64, -w * 0.7); ball(l0, l1, 0.8 * T, P.ink)
    return
  }
  if (K.gun === 'disposable') {
    // modern disposable launcher: a slim ribbed tube, small flared back end, pop-up sight
    ctx.strokeStyle = P.ink; ctx.lineWidth = 0.45; for (const t of [0.3, 0.45, 0.6]) { const [a, b] = along(t, -w / 2), [c, d] = along(t, w / 2); ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke() }
    const [s0, s1] = along(0.55, -w / 2), [s2, s3] = along(0.55, -w / 2 - 1.4); gun(s0, s1, s2, s3, 0.7, P.ink)
    ctx.fillStyle = P.deep; ctx.strokeStyle = P.ink; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(ax + 1, ay - w / 2); ctx.lineTo(ax - 1, ay - w * 0.75); ctx.lineTo(ax - 1, ay + w * 0.75); ctx.lineTo(ax + 1, ay + w / 2); ctx.closePath(); ctx.fill(); ctx.stroke()
    ball(bx, by, 0.9 * T, '#111')
    return
  }
  if (K.gun === 'flared') { ctx.fillStyle = P.deep; ctx.strokeStyle = P.ink; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(ax + 1.6, ay - w / 2); ctx.lineTo(ax - 1.4, ay - w * 0.85); ctx.lineTo(ax - 1.4, ay + w * 0.85); ctx.lineTo(ax + 1.6, ay + w / 2); ctx.closePath(); ctx.fill(); ctx.stroke() }
  if (K.gun === 'rocket') { ctx.fillStyle = P.deep; ctx.strokeStyle = P.ink; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(bx, by - w * 0.35); ctx.lineTo(bx + 1.6, by - w * 0.62); ctx.lineTo(bx + 4.6, by); ctx.lineTo(bx + 1.6, by + w * 0.62); ctx.lineTo(bx, by + w * 0.35); ctx.closePath(); ctx.fill(); ctx.stroke() }
  else ball(bx, by, 1.1 * T, '#111')
}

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
  ctx.fillStyle = P.light; ctx.strokeStyle = P.ink; ctx.lineWidth = 0.9; ctx.lineJoin = 'round'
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
export function drawChunkShape(shape: ChunkShape, kind: string, P: Pal) { withKit(kind, () => chunk(shape, bodyOf(kind), P)) }
function chunk(shape: ChunkShape, kind: string, P: Pal) {
  if (shape === 'arm') { limb(-2.8, 0, 2.8, 0, 2.2, P.col, P.ink); ball(-2.8, 0, 1.1, P.deep) }
  else if (shape === 'leg') { limb(-3.4, 0, 3, 0, 3, P.deep, P.ink); limb(3, 0, 3.4, 1.6, 2.2, P.deep, P.ink) }
  else if (shape === 'head') headSide(0, 0, P)
  else if (kind === 'mg') mgSide(-6, 0, 7, 0, P)
  else if (kind === 'bazooka') tube(-7, 0, 7, 0, P)
  else if (kind === 'flame') { ctx.fillStyle = STEEL; rr(-3.4, -2, 6.8, 4, 1.8); ctx.fill(); ctx.strokeStyle = P.ink; ctx.lineWidth = 0.7; ctx.stroke() }
  else rifle(-6.5, 0, 6.5, 0, P)
}
export function drawHelmet(P: Pal, kind = 'rifle') {
  const hat = kitOf(kind)?.hat ?? 'pot'
  if (hat !== 'pot') return withKit(kind, () => hatSide(0, 0.6, P, hat))
  ctx.fillStyle = P.col; ctx.strokeStyle = P.ink; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.ellipse(0, 0, 3.6, 2.8, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke() }

// ---------- tanks: a 3D box hull on a top-down table ----------
// hull and turret are angles; kick recoils the barrel; melt (0..1) sags a burning wreck.
export function drawTank(hull: number, turret: number, P: Pal, tread: number, kick: number, melt = 0, TK: TankLook = LOOK.tank) {
  const K = 0.5, ch = Math.cos(hull), sh = Math.sin(hull), hz = 1 - melt * 0.85
  const frame = (ox: number, oy: number, c: number, s: number) => (fx: number, fy: number, z: number) => [ox + fx * c - fy * s, oy + (fx * s + fy * c) * K - z * hz]
  const pt = frame(0, 0, ch, sh)
  ctx.fillStyle = 'rgba(70,48,18,.3)'; ctx.beginPath()
  ;[[19, 13], [19, -13], [-18, -13], [-18, 13]].forEach(([a, b], i) => { const q = pt(a, b, 0); i ? ctx.lineTo(q[0] + 3, q[1] + 2) : ctx.moveTo(q[0] + 3, q[1] + 2) }); ctx.closePath(); ctx.fill()
  const box = (P3: (fx: number, fy: number, z: number) => number[], c: number, s: number, fx0: number, fy0: number, l: number, w: number, z0: number, z1: number, cTop: string, cSide: string, treads: boolean) => {
    const cr = [[fx0 + l / 2, fy0 + w / 2], [fx0 + l / 2, fy0 - w / 2], [fx0 - l / 2, fy0 - w / 2], [fx0 - l / 2, fy0 + w / 2]]
    for (let i = 0; i < 4; i++) {
      const a = cr[i], b = cr[(i + 1) % 4]
      let nx = (a[0] + b[0]) / 2 - fx0, ny = (a[1] + b[1]) / 2 - fy0; const nl = Math.hypot(nx, ny); nx /= nl; ny /= nl
      const wy = nx * s + ny * c, wx = nx * c - ny * s
      if (wy <= 0.001) continue
      const q = [P3(a[0], a[1], z0), P3(b[0], b[1], z0), P3(b[0], b[1], z1), P3(a[0], a[1], z1)]
      ctx.fillStyle = cSide; ctx.beginPath(); q.forEach((p, j) => (j ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fill()
      if (wx < 0) { ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fill() }
      ctx.strokeStyle = P.ink; ctx.lineWidth = 0.7; ctx.stroke()
      const n = Math.max(2, Math.round(TK.wheels))
      if (treads && Math.abs(ny) > 0.5) for (let k = 0; k < n; k++) { const fx = fx0 - l / 2 + 4 + (k * (l - 8)) / (n - 1), q2 = P3(fx, (a[1] + b[1]) / 2, (z0 + z1) / 2); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(q2[0], q2[1], 1.9, 1.9 * hz + 0.2, 0, 0, TAU); ctx.fill() }
    }
    const q = cr.map(([a, b]) => P3(a, b, z1))
    ctx.fillStyle = cTop; ctx.beginPath(); q.forEach((p, j) => (j ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fill(); ctx.strokeStyle = P.ink; ctx.lineWidth = 0.7; ctx.stroke()
    if (treads) {
      ctx.strokeStyle = 'rgba(20,14,6,.5)'; ctx.lineWidth = 0.8
      for (let i = 0; i < 9; i++) { const fx = -16 + (((i * 4 + tread) % 36) + 36) % 36; if (fx > 16.5) continue; const p1 = P3(fx, fy0 - w / 2, z1), p2 = P3(fx, fy0 + w / 2, z1); ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke() }
    }
  }
  // a flat-sided block on any outline (points in order, convex): visible walls, then the top
  const prism = (P3: (fx: number, fy: number, z: number) => number[], c: number, s: number, pts: number[][], z0: number, z1: number, cTop: string, cSide: string) => {
    let area = 0; pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1] })
    const o = area > 0 ? 1 : -1
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length]; let nx = (b[1] - a[1]) * o, ny = -(b[0] - a[0]) * o; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl
      const wy = nx * s + ny * c, wx = nx * c - ny * s
      if (wy <= 0.001) return
      const q = [P3(a[0], a[1], z0), P3(b[0], b[1], z0), P3(b[0], b[1], z1), P3(a[0], a[1], z1)]
      ctx.fillStyle = cSide; ctx.beginPath(); q.forEach((p, j) => (j ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fill()
      if (wx < 0) { ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fill() }
      ctx.strokeStyle = P.ink; ctx.lineWidth = 0.7; ctx.stroke()
    })
    const q = pts.map(([a, b]) => P3(a, b, z1))
    ctx.fillStyle = cTop; ctx.beginPath(); q.forEach((p, j) => (j ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fill(); ctx.strokeStyle = P.ink; ctx.lineWidth = 0.7; ctx.stroke()
  }
  const far = ch >= 0 ? -8.5 : 8.5, near = -far, hullTop = 2 + 7 * TK.hullHeight
  // modern armor skirts: thin plates hung over the outside of each track
  // (only the near one shows: the hull hides the far one)
  const skirt = (fy: number) => box(pt, ch, sh, 0, fy * 1.33, 30, 0.9, 2.4, 6.4, P.col, P.col, false)
  box(pt, ch, sh, 0, far, 35, 6, 0, 6, P.tread, P.tread, true)
  box(pt, ch, sh, 0, 0, 31, 12, 2, hullTop, P.col, P.deep, false)
  box(pt, ch, sh, 0, near, 35, 6, 0, 6, P.tread, P.tread, true)
  if (TK.skirts) skirt(near)
  const t = turret, ts = TK.turretSize, tc = pt(-2, 0, 0), zb = hullTop * hz, zt = (hullTop + 4.5 * ts) * hz, rx = 6.8 * ts, ry = rx * K
  const bl = 20 * TK.barrelLength - kick * 3, bz = (hullTop + 2.2 * ts) * hz, bw = TK.barrelThick
  const b0 = [tc[0], tc[1] - bz], b1 = [tc[0] + Math.cos(t) * bl, tc[1] + Math.sin(t) * bl * K - bz]
  const barrel = () => { limb(b0[0], b0[1], b1[0], b1[1], 3 * bw, P.deep, P.ink); ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(b1[0], b1[1], 1.9 * bw, 0, TAU); ctx.fill() }
  if (Math.sin(t) < 0) barrel()
  const ct = Math.cos(t), st = Math.sin(t)
  if (TK.turret === 'box') {
    box(frame(tc[0], tc[1], ct, st), ct, st, -1, 0, 15 * ts, 11 * ts, hullTop, hullTop + 4.5 * ts, P.light, P.deep, false)
  } else if (TK.turret === 'wedge') {
    // modern turret: low and wide, its front armor swept back into a point, a long bustle behind
    const w = [[9.5, 0], [4.5, 6.2], [-8.5, 6.2], [-10, 4.5], [-10, -4.5], [-8.5, -6.2], [4.5, -6.2]].map(([a, b]) => [a * ts, b * ts])
    prism(frame(tc[0], tc[1], ct, st), ct, st, w, hullTop, hullTop + 4 * ts, P.light, P.deep)
  } else {
    ctx.fillStyle = P.deep; ctx.fillRect(tc[0] - rx, tc[1] - zt, rx * 2, zt - zb)
    ctx.beginPath(); ctx.ellipse(tc[0], tc[1] - zb, rx, ry, 0, 0, Math.PI); ctx.fill()
    ctx.strokeStyle = P.ink; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.ellipse(tc[0], tc[1] - zb, rx, ry, 0, 0, Math.PI); ctx.moveTo(tc[0] - rx, tc[1] - zb); ctx.lineTo(tc[0] - rx, tc[1] - zt); ctx.moveTo(tc[0] + rx, tc[1] - zb); ctx.lineTo(tc[0] + rx, tc[1] - zt); ctx.stroke()
    ell(tc[0], tc[1] - zt, rx, ry, P.light, P.ink, 0.7)
    ctx.strokeStyle = shineCol(0.92); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(tc[0], tc[1] - zt, rx * 0.7, ry * 0.6, 0, Math.PI * 1.1, Math.PI * 1.6); ctx.stroke()
  }
  if (TK.hatch) ell(tc[0] - ct * 2 * ts, tc[1] - zt - st * 1 * ts, 2.4 * ts, 1.3 * ts, P.col, P.deep, 0.6)
  if (TK.smoke) {
    // modern smoke launchers: a little bank of tubes on each side of the turret front
    const F = frame(tc[0], tc[1], ct, st), z = hullTop + 3 * ts
    for (const side of [-1, 1]) for (const k of [0, 1, 2]) { const q = F((1.5 + k * 1.3) * ts, side * 7 * ts, z); ball(q[0], q[1], 0.75, P.deep, P.ink, 0.4) }
  }
  if (TK.turretMg) { const px = tc[0] - st * 3 * ts, py = tc[1] - zt + ct * 1.5 * ts - 1.2; gun(px, py, px + ct * 7, py + st * 3.5, 1, P.ink); gun(px, py + 1.2, px, py, 1.4, P.ink) }
  if (Math.sin(t) >= 0) barrel()
}
/** a tank unit's hull and turret look: its own if it has one (the light tank), else the shared one */
export const tankLookOf = (kind: string): TankLook => (LOOK.tankOwn as Record<string, TankLook>)[kind] ?? LOOK.tank
/** its size on the map, as a multiple of the shared tank size */
export const tankSizeOf = (kind: string) => ((LOOK.tankOwn as Record<string, { size: number }>)[kind]?.size ?? LOOK.tankSize) / LOOK.tankSize
export function tankArrow(hull: number, P: Pal) {
  const K = 0.5, ch = Math.cos(hull), sh = Math.sin(hull), pt = (fx: number, fy: number) => [fx * ch - fy * sh, (fx * sh + fy * ch) * K]
  const t = pt(27, 0), l = pt(20, -4.5), r = pt(20, 4.5)
  ctx.fillStyle = P.light; ctx.strokeStyle = P.ink; ctx.lineWidth = 0.9; ctx.lineJoin = 'round'
  ctx.beginPath(); ctx.moveTo(t[0], t[1]); ctx.lineTo(l[0], l[1]); ctx.lineTo(r[0], r[1]); ctx.closePath(); ctx.fill(); ctx.stroke()
}

// ---------- zoomed-out map icons: the shape says the role, the notch says the heading ----------
// every unit is a circle with its weapon inside (Matt 2026-12-07: one shape keeps the map and call-in row calm,
// and the weapon gets the most room); the unit lab can still give a unit another shape
const BODY_ICON: Record<string, [IconShape, IconMark]> = { rifle: ['circle', 'rifle'], mg: ['circle', 'mgun'], bazooka: ['circle', 'bazooka'], flame: ['circle', 'flamer'], tank: ['circle', 'tank'], engineer: ['circle', 'shovel'] }
// the icon a unit gets from its body alone
export function bodyIcon(kind: string): UnitIcon {
  const [shape, mark] = BODY_ICON[bodyOf(kind)] ?? ['circle', 'rifle']
  return { shape, mark, letter: '' }
}
// a unit's map icon: its own from the unit lab, else its body's
export function iconOf(kind: string): UnitIcon {
  return (LOOK.icons as Record<string, UnitIcon>)[kind] ?? bodyIcon(kind)
}
// Weapon and vehicle silhouettes: flat stencil shapes in ink, side view, muzzle or nose to the right,
// hard-edged like the figures. Points are in s (half the icon size); holes are cut in the icon's fill.
type Silhouette = 'rifle' | 'rifles' | 'mgun' | 'bazooka' | 'rocket' | 'flamer' | 'tank' | 'truck' | 'mortar' | 'grenade' | 'helmet' | 'shovel'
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
  ctx.fillStyle = fill; ctx.strokeStyle = P.ink; ctx.lineWidth = lw * 1.4; ctx.beginPath()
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
  ctx.fillStyle = P.ink; ctx.strokeStyle = P.ink
  // a tank's icon always shows where its gun points
  if (shape === 'pill' || mark === 'gun') { ctx.lineWidth = lw * 1.8; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(turret) * r * 1.9, Math.sin(turret) * r * 1.9); ctx.stroke() }
  iconMark(mark, letter, r, lw, shape === 'triangle' ? r * 0.2 : 0, fill, shape)
}
