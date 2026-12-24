// The city's losing film: the squad has wired the enemy's strongpoint, or so it thinks. The engineer pushes the plunger
// (2.2 s), and the charges go off behind them, on the building they are standing in front of (2.9). Its whole front comes
// down flat on the lot of them (6.3), except for one man who was standing where an open window lands. He looks round. A
// bathtub, left on the edge of the third floor, tips off and lands on him (11.7). The enemy's strongpoint hasn't a scratch.
// (How films are played: ui/loss-film.ts.)
import * as F from '../render/figures'
import { foe, put, rng, sandbags, type G } from './scene-paint'
import { at, clamp, ease, glow, K, mix, ourP, TAU, type Act, type Stage } from './loss-stage'

const T = { push: 2.2, blow: [2.9, 3.12, 3.34], turn: 3.5, lean: 4.5, fall: 5.35, slam: 6.3, clear: 7.6, tip: 10.7, off: 11.3, tub: 11.75 }
/** The building behind them: its left edge, width, height, where its foot stands. The open window that saves a man. */
const B = { x: -218, w: 330, h: 250, y: -26 }, HOLE = { x: 178, z: 128, w: 50, h: 74 }
const LUCKY = { x: B.x + HOLE.x, y: 40 }
/** How much a wall lying on the ground is squashed by looking along it. */
const FLAT = 0.42
const MEN: { x: number; y: number; kind: F.FigKind }[] = [{ x: -176, y: 6, kind: 'bazooka' }, { x: -126, y: 22, kind: 'rifle' }, { x: -86, y: 2, kind: 'mg' }]
const BOX = { x: 74, y: 40 }, ENEMY = 322
const TUB = { x: LUCKY.x - 2, floor: 168 }

export const URBAN: Act = {
  still: 2.1,
  cues: [
    [1.0, 'spark', 0.25, 44], [T.push, 'grenade', 1.2, 44], [T.push + 0.02, 'boom', 0.12, 30], ...T.blow.map((t): [number, string, number, number] => [t, 'boom', 0.8, 40]),
    [4.0, 'spark', 0.3, 44], [T.lean, 'engine', 0.7, 44], [4.9, 'spark', 0.4, 44], [T.fall, 'whistle', 0.7, 44], [T.slam, 'boom', 1.4, 90], [T.slam + 0.06, 'whoosh', 0.9, 60], [6.7, 'boom', 0.4, 60],
    [T.tip, 'spark', 0.25, 44], [T.off, 'whistle', 0.4, 44], [T.tub, 'spark', 1.4, 44], [T.tub + 0.02, 'boom', 0.45, 44], [T.tub + 0.3, 'spark', 0.4, 44],
  ],
  cam: [
    [0, 80, 900, 120, 500], [1.0, 60, 880, 90, 470], [2.1, 60, 700, 40, 360], [2.7, 40, 780, 20, 420], [3.6, -10, 860, -40, 450], [5.2, -10, 880, -40, 470],
    [6.4, 20, 880, -10, 480], [7.8, 0, 800, -20, 430], [9.0, 0, 850, -30, 370], [11.2, 0, 870, -30, 380], [12.4, 20, 840, 0, 420], [15.2, 60, 820, 90, 480],
  ],
  jolts: [...T.blow.map((t): [number, number, number] => [t, 0.3, 5]), [T.slam, 0.9, 15], [T.tub, 0.3, 5]],
  flashes: [[T.blow[0], 0.12, 0.25], [T.slam, 0.2, 0.3]],
  above: 300,
  ground(_S, g) {
    const R = rng(19), s = g.createLinearGradient(0, -110, 0, 220); s.addColorStop(0, '#6d5b54'); s.addColorStop(1, '#2a2120')
    g.fillStyle = s; g.fillRect(-800, -104, 1700, 460)
    // pavement along the houses, its kerb, then the cobbles
    g.fillStyle = '#7c6a61'; g.fillRect(-800, -40, 1700, 26); g.fillStyle = '#3a2e2c'; g.fillRect(-800, -14, 1700, 4)
    g.strokeStyle = 'rgba(30,20,20,.5)'; g.lineWidth = 1.6; for (let x = -790; x < 900; x += 44) { g.beginPath(); g.moveTo(x, -40); g.lineTo(x - 8, -14); g.stroke() }
    for (let row = 0; row < 13; row++) { const y = -4 + row * 9 + row * row * 1.5, w = 24 + row * 4; for (let x = -800 + (row % 2) * w / 2; x < 900; x += w) if (R() < 0.62) { g.fillStyle = R() < 0.5 ? 'rgba(255,220,190,.05)' : 'rgba(18,10,10,.16)'; g.beginPath(); g.roundRect(x + 1.5, y, w - 3, 7 + row * 1.6, 3); g.fill() } }
    inside(g); strongpoint(g)
    g.fillStyle = 'rgba(16,10,10,.4)'; g.beginPath(); g.ellipse(-420, 60, 52, 14, 0, 0, TAU); g.fill()
  },
  stage(S, g, t) {
    enemy(g, t); wire(g, t)
    const a = t < T.lean ? 0 : t < T.fall ? 0.07 * ease(at(t, T.lean, T.lean + 0.25)) + 0.1 * ease(at(t, 4.95, 5.15)) : mix(0.17, Math.PI / 2, at(t, T.fall, T.slam) ** 2.2)
    if (t < T.slam) tub(S, g, t) // still behind the front
    if (a < 0.9) front(g, a, t)
    blasts(S, g, t)
    if (t < T.slam) crew(S, g, t)
    if (a >= 0.9) front(g, a, t)
    if (t >= T.slam) { rubble(S, g, t); lucky(S, g, t); tub(S, g, t); dust(S, g, t) }
  },
}

/** The rooms behind the front: three floors with their wallpaper, seen once the front is gone. */
function inside(g: G) {
  const { x, w, h, y } = B, floor = h / 3
  g.fillStyle = '#1d1517'; g.fillRect(x - 6, y - h - 4, w + 12, h + 4)
  const papers = ['#8d5a4b', '#5c7268', '#8a7a4c', '#6b5a78', '#94684a', '#56697c']
  for (let f = 0; f < 3; f++) for (let r = 0; r < 2; r++) {
    const rx = x + 5 + r * w / 2, ry = y - (f + 1) * floor + 5, rw = w / 2 - 10, rh = floor - 12
    g.fillStyle = papers[f * 2 + r]; g.fillRect(rx, ry, rw, rh); g.fillStyle = 'rgba(255,240,210,.12)'; for (let i = 6; i < rw; i += 16) g.fillRect(rx + i, ry, 6, rh)
    const s = g.createLinearGradient(0, ry, 0, ry + rh); s.addColorStop(0, 'rgba(10,6,10,.62)'); s.addColorStop(0.7, 'rgba(10,6,10,.2)'); g.fillStyle = s; g.fillRect(rx, ry, rw, rh)
    g.fillStyle = '#3c2a20'; g.fillRect(rx - 5, ry + rh, rw + 10, 7)
  }
  const at0 = (r: number, f: number) => ({ x: x + 5 + r * w / 2, y: y - f * floor - 7 })
  // a bed, a table with a lamp, a wardrobe, a picture that hangs straight
  let p = at0(0, 1); g.fillStyle = '#2b1c14'; g.fillRect(p.x + 20, p.y - 24, 6, 24); g.fillRect(p.x + 96, p.y - 34, 6, 34); g.fillStyle = '#d8cbb0'; g.fillRect(p.x + 24, p.y - 18, 74, 11); g.fillStyle = '#a5473a'; g.fillRect(p.x + 24, p.y - 19, 48, 12)
  p = at0(1, 0); g.fillStyle = '#2b1c14'; g.fillRect(p.x + 30, p.y - 28, 60, 5); g.fillRect(p.x + 36, p.y - 24, 4, 24); g.fillRect(p.x + 80, p.y - 24, 4, 24); g.fillStyle = '#e8c878'; g.beginPath(); g.moveTo(p.x + 50, p.y - 38); g.lineTo(p.x + 70, p.y - 38); g.lineTo(p.x + 65, p.y - 52); g.lineTo(p.x + 55, p.y - 52); g.fill(); g.fillStyle = '#2b1c14'; g.fillRect(p.x + 58.5, p.y - 38, 3, 10)
  p = at0(0, 2); g.fillStyle = '#4a3020'; g.fillRect(p.x + 22, p.y - 56, 44, 56); g.strokeStyle = '#21150e'; g.lineWidth = 2; g.strokeRect(p.x + 22, p.y - 56, 44, 56); g.beginPath(); g.moveTo(p.x + 44, p.y - 56); g.lineTo(p.x + 44, p.y); g.stroke()
  p = at0(0, 0); g.fillStyle = '#c9a254'; g.fillRect(p.x + 84, p.y - 62, 36, 26); g.fillStyle = '#54707a'; g.fillRect(p.x + 88, p.y - 58, 28, 18)
}
/** The front of the building, painted flat once: brick, windows, a door, a shop sign. Its foot is along the bottom. */
let painted: HTMLCanvasElement | null = null
function frontPicture() {
  if (painted) return painted
  const Q = 2, c = document.createElement('canvas'); c.width = B.w * Q; c.height = (B.h + 14) * Q
  const g = c.getContext('2d')!, R = rng(6); g.setTransform(Q, 0, 0, Q, 0, 14 * Q)
  g.fillStyle = '#8b4f3c'; g.fillRect(0, 0, B.w, B.h)
  for (let y = 0, i = 0; y < B.h; y += 8, i++) for (let x = (i % 2) * -9; x < B.w; x += 18) { const r = R(); if (r < 0.45) { g.fillStyle = r < 0.2 ? 'rgba(40,14,10,.25)' : 'rgba(255,190,150,.1)'; g.fillRect(x + 1, y + 1, 16, 6) } }
  g.fillStyle = '#c4a583'; g.fillRect(-1, -14, B.w + 2, 18); g.fillStyle = 'rgba(40,20,14,.45)'; g.fillRect(0, 4, B.w, 4); g.fillStyle = '#b29474'; for (const y of [84, 167]) g.fillRect(0, y - 3, B.w, 7)
  const pane = (x: number, y: number, w: number, h: number) => { g.fillStyle = '#c4a583'; g.fillRect(x - 5, y - 5, w + 10, h + 11); g.fillStyle = '#20191f'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,170,90,.35)'; g.fillRect(x + 2, y + 2, w * 0.4, h * 0.42); g.strokeStyle = '#d9c3a0'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.moveTo(x, y + h * 0.45); g.lineTo(x + w, y + h * 0.45); g.stroke() }
  for (const x of [28, 106, 262]) { pane(x, 22, 36, 48); pane(x, 104, 36, 48) } pane(HOLE.x - 18, 22, 36, 48)
  // the open window, all the way through
  const hx = HOLE.x - HOLE.w / 2, hy = B.h - HOLE.z - HOLE.h / 2; g.fillStyle = '#c4a583'; g.fillRect(hx - 6, hy - 6, HOLE.w + 12, HOLE.h + 13); g.clearRect(hx, hy, HOLE.w, HOLE.h)
  // the shop
  g.fillStyle = '#2f4a45'; g.fillRect(18, 178, B.w - 36, 20); g.fillStyle = '#e9d8ad'; g.font = '700 15px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('B A K E R Y', B.w / 2, 189)
  pane(30, 206, 84, 36); pane(214, 206, 88, 36); g.fillStyle = '#4b2f20'; g.fillRect(140, 202, 44, 48); g.strokeStyle = '#21140c'; g.lineWidth = 2.5; g.strokeRect(140, 202, 44, 48)
  g.strokeStyle = '#21140f'; g.lineWidth = 4; g.strokeRect(1, -12, B.w - 2, B.h + 11)
  return (painted = c)
}
/** The front, standing (a = 0) to lying in the street (a = a quarter turn), hinged along its foot. */
function front(g: G, a: number, t: number) {
  const up = Math.cos(a) - Math.sin(a) * FLAT, wide = 1 + 0.05 * Math.sin(a)
  if (a > 0.25 && a < 1.57) { g.fillStyle = `rgba(14,8,8,${0.5 * at(a, 0.25, 1.2)})`; g.fillRect(B.x - 6, B.y, B.w + 12, Math.sin(a) * B.h * FLAT) }
  g.save(); g.translate(B.x + B.w / 2, B.y); g.scale(wide, up || 0.001); g.translate(-B.w / 2, -B.h - 14)
  g.drawImage(frontPicture(), 0, 0, B.w, B.h + 14)
  g.restore()
  if (t > T.blow[0] && t < T.slam) { // cracks run up it
    const p = at(t, T.blow[0], 5.2); g.save(); g.translate(B.x, B.y); g.scale(1, up); g.strokeStyle = '#1b0f0c'; g.lineWidth = 2.6; g.lineJoin = 'round'
    for (const [x, seed] of [[40, 1], [104, 2], [285, 3]]) { const R = rng(seed * 31); g.beginPath(); g.moveTo(x, 0); let cx = x; for (let i = 1; i <= 12 * p; i++) { cx += (R() - 0.5) * 34; g.lineTo(clamp(cx, 6, B.w - 6), -i * 19) } g.stroke() }
    g.restore()
  }
}

/** The enemy's strongpoint across the street, painted once: stone, sandbags, a banner. */
function strongpoint(g: G) {
  const x = ENEMY - 76, y = -14, w = 250, h = 128
  g.fillStyle = '#6a625a'; g.strokeStyle = '#1d1816'; g.lineWidth = 4; g.fillRect(x, y - h, w, h); g.strokeRect(x, y - h, w, h)
  g.strokeStyle = 'rgba(20,14,12,.35)'; g.lineWidth = 2; for (let r = 1; r < 5; r++) { g.beginPath(); g.moveTo(x, y - r * 25.6); g.lineTo(x + w, y - r * 25.6); g.stroke(); for (let i = 0; i < 6; i++) { const xx = x + i * 46 + (r % 2) * 23; if (xx > x + 4 && xx < x + w) { g.beginPath(); g.moveTo(xx, y - r * 25.6); g.lineTo(xx, y - r * 25.6 + 25.6); g.stroke() } } }
  g.fillStyle = '#7d746a'; g.fillRect(x - 8, y - h - 12, w + 16, 16); g.strokeStyle = '#1d1816'; g.lineWidth = 3; g.strokeRect(x - 8, y - h - 12, w + 16, 16)
  g.fillStyle = '#15100f'; g.fillRect(x + 44, y - 92, 64, 48); g.strokeStyle = '#a0968a'; g.lineWidth = 5; g.strokeRect(x + 44, y - 92, 64, 48)
  // the banner
  const bx = x + 164; g.fillStyle = '#56602e'; g.strokeStyle = '#1c1c14'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(bx - 21, y - h + 8); g.lineTo(bx + 21, y - h + 8); g.lineTo(bx + 21, y - 40); g.lineTo(bx, y - 52); g.lineTo(bx - 21, y - 40); g.closePath(); g.fill(); g.stroke(); g.strokeStyle = '#d8cfa8'; g.lineWidth = 4; g.beginPath(); g.arc(bx, y - 88, 12, 0, TAU); g.stroke()
}
/** Two of the enemy: one in the window, who leans out for a better look; one behind the sandbags. */
function enemy(g: G, t: number) {
  const x = ENEMY - 76, out = ease(at(t, 7.4, 8)) * 10
  g.save(); g.beginPath(); g.rect(x + 20, -140, 88, 82); g.clip(); put(g, x + 80 - out, -26, K, true, () => foe('rifle')); g.restore()
  put(g, x + 6, 28, K, true, () => foe('rifle')); F.sunFrom('right')
  for (const dx of [-24, 12]) sandbags(g, x + dx, 34, 6.2)
}

/** The wire: out of the plunger box, along the kerb, and up to the wrong wall. */
function wire(g: G, t: number) {
  if (t > T.slam) return
  g.strokeStyle = '#17100e'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(BOX.x - 14, BOX.y - 4); g.bezierCurveTo(20, 66, 30, -2, -30, -12); g.bezierCurveTo(-90, -20, -160, -8, B.x + 26, -22); g.stroke()
}
const CHARGES = [B.x + 44, B.x + 152, B.x + 290]
/** The bundles against the wall, their fuse lights, and their going off. */
function blasts(S: Stage, g: G, t: number) {
  CHARGES.forEach((x, i) => {
    const t0 = T.blow[i], y = B.y - 6
    if (t < t0) { g.fillStyle = '#17100e'; g.fillRect(x - 15, y - 15, 30, 20); for (let k = 0; k < 3; k++) { g.fillStyle = '#b8382b'; g.fillRect(x - 13 + k * 9, y - 13, 7.4, 16) } g.fillStyle = '#d9c9a0'; g.fillRect(x - 14, y - 7, 28, 4); g.fillStyle = t % 0.6 < 0.3 ? '#ff5a3c' : '#5a1c14'; g.beginPath(); g.arc(x, y - 19, 4, 0, TAU); g.fill() }
    const p = at(t, t0, t0 + 0.3); if (p > 0 && p < 1) glow(g, x, y - 10, 84 * (1 - p * 0.5))
    S.puff(g, x, y, 54, at(t, t0, t0 + 1.4), 5 + i); if (t > t0 && t < t0 + 1.5) S.chips(g, x, y - 10, t - t0, 9, 200, '#8b4f3c', 40 + i)
  })
}

function crew(S: Stage, g: G, t: number) {
  // facing the strongpoint; at the bangs they turn round; then they look up
  const view = (d: number): F.View => (t > T.turn + d ? 'back' : 'side')
  MEN.forEach((m, i) => S.man(g, m.x, m.y, m.kind, false, view(i * 0.12)))
  S.man(g, LUCKY.x, LUCKY.y, 'rifle', false, view(0.4))
  // the engineer and his plunger
  const p = at(t, T.push - 0.1, T.push), rise = 1 - p; S.man(g, BOX.x + 36, BOX.y + 4, 'engineer', true, view(0.7))
  const { x, y } = BOX; S.shadow(g, x, y + 1, 20); g.strokeStyle = '#17100e'; g.lineCap = 'round'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y - 24); g.lineTo(x, y - 30 - 22 * rise); g.moveTo(x - 14, y - 30 - 22 * rise); g.lineTo(x + 14, y - 30 - 22 * rise); g.stroke()
  g.fillStyle = '#a8402e'; g.strokeStyle = '#17100e'; g.lineWidth = 3; g.fillRect(x - 17, y - 26, 34, 27); g.strokeRect(x - 17, y - 26, 34, 27); g.fillStyle = '#e8d6a4'; g.fillRect(x - 11, y - 18, 22, 8)
}

/** The front lying in the street, broken up, with bits of the squad showing round its edges. */
function rubble(_S: Stage, g: G, t: number) {
  const s = t - T.slam, R = rng(44), deep = B.h * FLAT, P = ourP(), shapes: F.ChunkShape[] = ['arm', 'leg', 'gun', 'head', 'leg', 'arm', 'gun', 'arm', 'leg']
  // what stuck out in time
  shapes.forEach((shape, i) => { const x = B.x + 14 + i * 38 + R() * 12, y = B.y + deep + 6 + R() * 12, air = 0.35 + R() * 0.4, p = clamp(s / air), up = 60 + R() * 90; if (Math.abs(x - LUCKY.x) < 26) return; put(g, x, y - 4 * up * p * (1 - p), K, false, () => F.drawChunkShape(shape, 'rifle', P), p < 1 ? p * 9 + i : (i * 1.3) % 0.8 - 0.4) })
  F.sunFrom('right')
  for (const [x, y, r] of [[-250, 34, 0.1], [140, 66, -0.2], [-190, 96, 2.9], [156, 20, 0.2]]) { const p = clamp(s / 0.7); put(g, mix(-50, x, p), y - 4 * 130 * p * (1 - p), K, false, () => F.drawHelmet(P), r + (1 - p) * 9) }
  F.sunFrom('right')
  // broken edges and loose bricks
  for (let i = 0; i < 46; i++) { const edge = i % 3, x = edge === 0 ? B.x - 14 + R() * (B.w + 28) : edge === 1 ? B.x - 12 + R() * 22 : B.x + B.w - 8 + R() * 22, y = edge === 0 ? B.y + deep + (R() - 0.4) * 14 : B.y + R() * deep; g.save(); g.translate(x, y); g.rotate((R() - 0.5) * 1.6); const w = 8 + R() * 12; g.fillStyle = '#21140f'; g.fillRect(-w / 2 - 1.5, -5, w + 3, 10); g.fillStyle = R() < 0.6 ? '#94543f' : '#b98a6a'; g.fillRect(-w / 2, -3.5, w, 7); g.restore() }
  g.strokeStyle = 'rgba(24,12,10,.8)'; g.lineWidth = 3; g.lineJoin = 'round'; for (const x0 of [44, 118, 236, 300]) { let x = B.x + x0; g.beginPath(); g.moveTo(x, B.y + 2); for (let y = 12; y <= deep; y += 14) { x += (R() - 0.5) * 30; g.lineTo(x, B.y + y) } g.stroke() }
}
/** The one who was standing where the window came down. He looks left, he looks right; then the tub. */
function lucky(S: Stage, g: G, t: number) {
  const { x, y } = LUCKY
  if (t < T.tub) S.man(g, x, y, 'rifle', t > 8.5 && t < 9.4, t < 8.3 || t > 10 ? 'front' : 'side')
}

/** The bathtub on the third floor: teeters, tips, lands upside down on him. His boots show. */
function tub(S: Stage, g: G, t: number) {
  if (t < T.lean) return
  const edge = B.y - TUB.floor - 5, slide = 0.22 * ease(at(t, T.tip, T.tip + 0.25)) + 0.5 * at(t, T.tip + 0.3, T.off) ** 2, q = at(t, T.off, T.tub)
  const y = t < T.off ? edge - 16 : mix(edge - 8, LUCKY.y - 36, q ** 1.9), rot = t < T.off ? slide + (t > T.slam ? Math.sin(t * 5) * 0.03 : 0) : mix(slide, Math.PI, q)
  const rock = t > T.tub ? Math.sin((t - T.tub) * 20) * 0.12 * (1 - at(t, T.tub, T.tub + 0.8)) : 0
  if (t >= T.tub) { S.shadow(g, TUB.x, LUCKY.y + 2, 44); for (const dx of [-9, 9]) put(g, TUB.x + dx, LUCKY.y - 1, K * 0.9, false, () => F.drawChunkShape('leg', 'rifle', ourP()), 1.45); F.sunFrom('right') }
  else if (t > T.off) S.shadow(g, TUB.x, LUCKY.y + 2, 20 + 26 * q)
  g.save(); g.translate(TUB.x, y); g.rotate(rot + rock)
  g.fillStyle = '#efe9dc'; g.strokeStyle = '#1d1716'; g.lineWidth = 3.2; g.beginPath(); g.moveTo(-48, -19); g.lineTo(48, -23); g.quadraticCurveTo(46, 17, 26, 17); g.lineTo(-28, 17); g.quadraticCurveTo(-44, 17, -46, -19); g.closePath(); g.fill(); g.stroke()
  g.fillStyle = 'rgba(120,110,120,.35)'; g.beginPath(); g.moveTo(-40, 4); g.quadraticCurveTo(0, 12, 40, 2); g.quadraticCurveTo(36, 16, 26, 16); g.lineTo(-28, 16); g.quadraticCurveTo(-38, 16, -40, 4); g.fill()
  g.fillStyle = '#fffaf0'; g.beginPath(); g.roundRect(-52, -25, 104, 9, 4.5); g.fill(); g.stroke()
  g.fillStyle = '#c49a45'; for (const x of [-26, 24]) { g.beginPath(); g.moveTo(x - 7, 16); g.lineTo(x + 7, 16); g.lineTo(x + 3, 26); g.lineTo(x - 3, 26); g.closePath(); g.fill(); g.stroke() }
  g.strokeStyle = '#1d1716'; g.lineWidth = 7; g.beginPath(); g.moveTo(-42, -24); g.lineTo(-42, -38); g.lineTo(-31, -38); g.stroke(); g.strokeStyle = '#c49a45'; g.lineWidth = 3.6; g.stroke()
  g.restore()
  if (t > T.tub) { S.puff(g, TUB.x, LUCKY.y, 46, at(t, T.tub, T.tub + 0.9), 14); S.sparks(g, TUB.x, LUCKY.y - 52, at(t, T.tub, T.tub + 0.3)) }
}

/** The street fills with dust when the front lands, and clears again. */
function dust(S: Stage, g: G, t: number) {
  const s = t - T.slam; if (s > 2.4) return
  const R = rng(3), p = s / 2.4
  for (let i = 0; i < 60; i++) { const a = R() * TAU, d = (0.3 + R()) * (1 - (1 - at(s, 0, 1.1)) ** 3), x = B.x + B.w / 2 + Math.cos(a) * d * 330, y = 30 + Math.sin(a) * d * 74 - p * 60 * R(), r = 26 + R() * 46 + p * 30; g.fillStyle = `rgba(${S.ground.dust},${0.42 * (1 - p) ** 1.2})`; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill() }
}
