// The red desert's losing film: our own drop ship. The squad waits in line beside its hover tank while a man with two
// lights waves the ship in: over a bit, over a bit more, and down (4.9 s), right on top of the squad. He is well pleased
// with that. Then the ramp comes down on him (7.4). A machine walks over to see. The ship, its delivery made, leaves again
// (10.4), and what it was standing on is a good deal flatter than it was. (How films are played: ui/loss-film.ts.)
import * as F from '../../render/figures'
import { foe, put, type G } from '../../ui/scene-paint'
import { at, clamp, ease, K, mix, ourP, TANK, TAU, type Act, type Stage } from '../../ui/loss-stage'
import { glow, ship } from './film-scenes'

const T = { over: 2.2, back: 3.3, hold: 4.3, slam: 4.9, creak: 6.7, ramp: 7.35, visit: 7.8, lift: 10.4, gone: 12.6 }
const SHIP = { x: 6, s: 5.4 }
/** The man with the lights. */
const GUIDE = { x: -262, y: 30 }
const MEN: { x: number; y: number; kind: F.FigKind }[] = [{ x: -118, y: 6, kind: 'rifle' }, { x: -74, y: 0, kind: 'bazooka' }, { x: 120, y: 8, kind: 'mg' }]
/** The ramp: where it comes out under the ship's tail, and how long it is. */
const HINGE = { x: SHIP.x - 118, y: -58 }, RAMP = 178

export const LANDING: Act = {
  look: { far: '#c96f48', near: '#6f3530', stone: '#5a2a2c', dust: '236,166,124' },
  still: 4.1,
  cues: [
    [0.3, 'engine', 0.8, 44], [2.2, 'engine', 0.6, 44], [3.3, 'engine', 0.7, 44], [T.hold, 'whistle', 0.9, 44], [T.slam, 'podFall', 1.1, 60], [T.slam + 0.02, 'boom', 1.2, 80],
    [T.slam + 0.4, 'spark', 0.5, 44], [T.creak, 'spark', 0.4, 44], [T.ramp, 'boom', 0.8, 44], [T.ramp + 0.05, 'spark', 0.8, 44], [T.lift, 'engine', 1.1, 44], [T.lift + 0.1, 'whoosh', 0.7, 60],
  ],
  cam: [
    [0, -30, 860, -90, 500], [1.6, -30, 860, -60, 500], [3.2, 0, 880, -20, 520], [T.hold, -20, 860, -60, 500], [5.4, -20, 840, -60, 500],
    [6.4, -160, 600, -215, 330], [7.7, -150, 600, -200, 340], [9.2, -60, 760, -110, 440], [10.6, -30, 860, -50, 500], [12.2, 0, 700, 20, 400], [15.2, 10, 560, 20, 340],
  ],
  jolts: [[T.slam, 0.8, 14], [T.ramp, 0.4, 7], [T.lift, 1.2, 2]],
  flashes: [],
  stage(S, g, t) {
    const p = pose(t), down = t >= T.slam
    // its shadow, small and sharp as it comes down
    const near = clamp(1 + p.y / 300)
    g.fillStyle = `rgba(30,8,14,${0.12 + 0.36 * near})`; g.beginPath(); g.ellipse(p.x, 10, 220 - 60 * near, 24 - 4 * near, 0, 0, TAU); g.fill()
    if (!down) squad(S, g, t); else if (t > T.lift) flat(S, g, t)
    if (t < T.ramp) guide(S, g, t)
    if (down) thrown(S, g, t)
    if (t >= T.lift) guide(S, g, t)
    if (t < T.gone) craft(S, g, t, p)
    if (t >= T.ramp && t < T.lift) guide(S, g, t)
    visitor(g, t)
    // jets blow the sand about
    if (t > 3.4 && t < T.slam) for (let i = 0; i < 3; i++) S.puff(g, p.x - 130 + i * 130, 14, 46 * near, ((t * 1.7 + i * 0.37) % 1), 70 + i)
    if (down) { S.puff(g, 0, 14, 190, at(t, T.slam, T.slam + 2.1), 9); S.puff(g, -130, 18, 110, at(t, T.slam, T.slam + 1.5), 10); S.puff(g, 150, 18, 110, at(t, T.slam, T.slam + 1.5), 11) }
    if (t > T.lift) for (let i = 0; i < 3; i++) S.puff(g, SHIP.x - 110 + i * 110, 12, 90, at(t, T.lift + i * 0.12, T.lift + 1.7), 80 + i)
  },
}

/** Where the ship is: x, y of its feet (0 = on the ground), and how it leans. */
function pose(t: number) {
  if (t >= T.lift) { const q = at(t, T.lift, T.gone); return { x: SHIP.x + 780 * q ** 2.6, y: -430 * q ** 1.5, a: -0.16 * ease(at(q, 0.1, 0.6)) } }
  if (t >= T.slam) return { x: SHIP.x, y: 0, a: 0 }
  // too far right, a bit too far left, and there
  const x = mix(mix(mix(330, 190, ease(at(t, 0.3, 1.9))), -30, ease(at(t, T.over, T.back))), SHIP.x, ease(at(t, T.back + 0.2, T.hold)))
  const y = mix(-430, -168, ease(at(t, 0.2, 2.1))) + 30 * ease(at(t, T.over, T.hold)) + Math.sin(t * 2.6) * 6 * (1 - at(t, T.hold - 0.3, T.hold))
  return { x, y: mix(y, 0, at(t, T.hold, T.slam) ** 2.2), a: 0.05 * Math.sin(t * 1.7) * (1 - at(t, T.back, T.hold)) }
}
function craft(S: Stage, g: G, t: number, p: { x: number; y: number; a: number }) {
  const s = SHIP.s, burning = t < T.hold + 0.1 || t > T.lift, sink = t >= T.slam ? 5 * Math.exp(-(t - T.slam) * 4) * Math.abs(Math.cos((t - T.slam) * 9)) : 0
  ramp(g, t, p)
  g.save(); g.translate(p.x, p.y + sink); g.rotate(p.a)
  // legs, squashed for a moment by the landing
  g.lineCap = 'round'
  for (const [w, c] of [[17, '#14202c'], [11, '#5f7486']] as const) { g.strokeStyle = c; g.lineWidth = w; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 80, -58); g.lineTo(d * 112, -6 - sink); g.stroke() } }
  g.fillStyle = '#33424f'; g.strokeStyle = '#14202c'; g.lineWidth = 4; for (const d of [-1, 1]) { g.beginPath(); g.roundRect(d * 112 - 26, -10 - sink, 52, 12, 4); g.fill(); g.stroke() }
  g.translate(0, -92); ship(g, 0, 0, s, burning ? 'down' : 'off')
  // the belly between the engines
  g.fillStyle = '#3c4c5a'; g.strokeStyle = '#14202c'; g.lineWidth = 5; g.beginPath(); g.roundRect(-46, 34, 72, 18, 5); g.fill(); g.stroke()
  const blink = t % 0.8 < 0.4; g.fillStyle = blink ? '#ff6a50' : '#6a2a24'; g.beginPath(); g.arc(-10, 55, 5, 0, TAU); g.fill(); if (blink) glow(g, -10, 55, 26, '255,100,70', 0.7)
  g.restore()
}
/** So much of the ramp (long) out behind the ship, up by a (radians, 0 = flat out to the left). */
function plank(g: G, x: number, y: number, a: number, long: number) {
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#8b9aa7'; g.strokeStyle = '#14202c'; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath(); g.rect(-long, -8, long, 15); g.fill(); g.stroke(); g.beginPath(); g.rect(-long, -8, long, 15); g.clip()
  g.fillStyle = '#ffb84a'; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-long + 10 + i * 28, -5); g.lineTo(-long + 22 + i * 28, -5); g.lineTo(-long + 16 + i * 28, 4); g.lineTo(-long + 4 + i * 28, 4); g.fill() }
  g.restore()
}
/** It edges out, sticks, then shoots out and slams down; pulled in again as the ship goes. */
function ramp(g: G, t: number, p: { x: number; y: number }) {
  const out = 0.22 * ease(at(t, T.creak, T.creak + 0.15)) + 0.78 * at(t, T.ramp - 0.26, T.ramp - 0.06), long = RAMP * out * (1 - at(t, T.lift, T.lift + 0.5)); if (long < 2) return
  const jar = t > T.ramp && t < T.ramp + 0.5 ? Math.abs(Math.sin((t - T.ramp) * 22)) * 0.05 * (1 - at(t, T.ramp, T.ramp + 0.5)) : 0
  plank(g, p.x + (HINGE.x - SHIP.x) + 22, p.y + HINGE.y, mix(0.32, -0.4, at(t, T.ramp - 0.2, T.ramp) ** 2) + jar, long + 22)
}

/** The squad at ease beside its tank, then all looking up. */
function squad(S: Stage, g: G, t: number) {
  const up = t > 3.7
  S.shadow(g, 30, 4, 88); S.tank(g, 30, 0, 0.1, mix(0.1, -0.5, ease(at(t, 1.2, 2.2))))
  MEN.forEach((m, i) => {
    const run = i === 0 ? 34 * ease(at(t, T.hold + 0.1, T.slam)) : 0 // one of them has seen it. Not soon enough
    S.man(g, m.x - run, m.y, m.kind, run > 0 || (t < 2.4 && i === 2), up && !run ? 'front' : 'side')
  })
}

/** The man with the lights: out to the side, over, over; then down, and quite right too; then the ramp. */
function guide(S: Stage, g: G, t: number) {
  const { x, y } = GUIDE, hit = t >= T.ramp
  if (hit) {
    if (t < T.lift + 0.1) { // all that shows: two hands and two lights sticking out from under the end of it
      for (const [dx, r] of [[-34, 0.3], [26, -0.5]] as const) wand(g, x - 28 + dx, y + 4, r + Math.PI * (dx > 0 ? 0 : 1), t)
      S.puff(g, x - 10, y, 74, at(t, T.ramp, T.ramp + 1.2), 21); S.chips(g, x - 10, y, t - T.ramp, 8, 170, '#87939d', 22)
    } else pancake(S, g, x - 8, y + 2, 'engineer', 1)
    // his helmet rolls off
    const q = at(t, T.ramp, T.ramp + 1.5), hx = mix(x - 30, x - 150, 1 - (1 - q) ** 2); S.shadow(g, hx, y + 26, 11); S.hat(g, hx, y + 24 - 90 * Math.max(0, 4 * at(q, 0, 0.4) * (1 - at(q, 0, 0.4))) * 0.5, -((1 - q) ** 2) * 11)
    return
  }
  S.man(g, x, y, 'engineer', false, t > T.slam + 0.7 ? 'side' : 'back')
  // arms: swing to the left, hold, both down
  const swing = Math.sin(t * 8), left = t < T.over + 1.4
  let a = left ? -2.2 + swing * 0.45 : -1.57 + swing * 0.5, b = left ? -1.2 + swing * 0.45 : -1.57 - swing * 0.5
  const low = ease(at(t, T.hold - 0.5, T.hold)); a = mix(a, -2.75, low); b = mix(b, -0.39, low)
  const rest = ease(at(t, T.slam + 0.6, T.slam + 1)); a = mix(a, -4.2, rest); b = mix(b, 1.06, rest)
  for (const [s, r] of [[-1, a], [1, b]] as const) {
    const sx = x + s * 15, sy = y - 52, hx = sx + Math.cos(r) * 30, hy = sy + Math.sin(r) * 30
    g.lineCap = 'round'; for (const [w, c] of [[14, '#1b2530'], [9, '#aeb9c1']] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(sx, sy); g.lineTo(hx, hy); g.stroke() }
    wand(g, hx, hy, r, t)
  }
}
/** A light on a stick, from the hand at x,y out along r. */
function wand(g: G, x: number, y: number, r: number, t: number) {
  const x1 = x + Math.cos(r) * 34, y1 = y + Math.sin(r) * 34
  g.lineCap = 'round'; g.strokeStyle = '#2a1408'; g.lineWidth = 12; g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = '#ff9a3c'; g.lineWidth = 8; g.stroke(); g.strokeStyle = '#ffe7b0'; g.lineWidth = 3; g.stroke()
  glow(g, (x + x1) / 2, (y + y1) / 2, 34 + Math.sin(t * 20) * 2, '255,170,70', 0.5)
}

/** A man after a ship has stood on him. */
function pancake(S: Stage, g: G, x: number, y: number, kind: F.FigKind, wide: number) {
  g.fillStyle = 'rgba(40,10,14,.35)'; g.beginPath(); g.ellipse(x, y + 1, 50 * wide, 9, 0, 0, TAU); g.fill()
  g.save(); g.translate(x, y + 3); g.scale(1.75 * wide, 0.2); put(g, 0, 0, K, false, () => F.figure(kind, 'front', false, ourP())); g.restore(); F.sunFrom('right')
}
/** What it was standing on. */
function flat(S: Stage, g: G, t: number) {
  g.strokeStyle = 'rgba(50,16,20,.6)'; g.lineWidth = 5; for (const d of [-1, 1]) { g.fillStyle = 'rgba(50,16,20,.45)'; g.beginPath(); g.ellipse(SHIP.x + d * 112, 4, 34, 8, 0, 0, TAU); g.fill() }
  g.save(); g.translate(30, 6); g.scale(1.25, 0.24); S.tank(g, 0, 0, 0.1, -0.5, 0, 0, TANK * 1.05); g.restore()
  MEN.forEach((m, i) => pancake(S, g, m.x - (i === 0 ? 34 : 0) - (i === 1 ? 8 : 0), m.y + 12, m.kind, 1))
  // one of them peels up at the edge, and thinks better of it
  const q = at(t, 13, 14.2), lift = Math.sin(q * Math.PI) * 0.5; if (lift > 0) { g.save(); g.translate(142, 22); g.rotate(-lift); S.hat(g, 26, 0, 0.1); g.restore() } else S.hat(g, 168, 22, 0.1)
}
/** Kit thrown out from under it as it lands. */
function thrown(S: Stage, g: G, t: number) {
  const P = ourP()
  ;([[-150, -330, 34, 170, 'gun', 'rifle', 0.2], [170, 330, 44, 210, 'gun', 'bazooka', -0.25], [150, 268, 62, 130, 'hat', 'mg', 0], [-120, -210, 76, 150, 'hat', 'rifle', 2.9]] as const).forEach(([x0, x1, y1, up, what, kind, rest]) => {
    const q = at(t, T.slam, T.slam + 0.95), x = mix(x0, x1, q), y = mix(-10, y1, q) - 4 * up * q * (1 - q)
    put(g, x, y, K, false, () => (what === 'hat' ? F.drawHelmet(P, kind) : F.drawChunkShape('gun', kind, P)), q < 1 ? q * 13 : rest); F.sunFrom('right')
  })
}

/** A machine walks up, looks the ship over, and watches it go. */
function visitor(g: G, t: number) {
  if (t < T.visit) return
  const x = mix(560, 268, ease(at(t, T.visit, T.visit + 2.1)) * 0.78 + 0.22 * ease(at(t, T.gone - 0.2, T.gone + 0.9))), y = 26
  g.fillStyle = 'rgba(40,10,14,.35)'; g.beginPath(); g.ellipse(x - 6, y + 1, 29, 7, 0, 0, TAU); g.fill()
  put(g, x, y, K * 1.08, !(t > T.lift + 0.8 && t < T.gone - 0.2), () => foe('rifle')); F.sunFrom('right')
}
