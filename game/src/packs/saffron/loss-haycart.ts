// The farmland's losing film: the hay cart. A quiet camp at the foot of a hill, and a man at the top who leans on the
// cart for a rest (1.9 s). Off it goes (2.6), down through the camp, and everyone it meets goes with it: the archer, the
// pikeman, the knight (horse and all, still quite dignified) and the tent. Out of sight; silence. Then it rolls back,
// takes the man who had come running after it, climbs its hill again and stops just where it stood (11.4).
// And then it starts to roll. (How films are played: ui/loss-film.ts.)
import * as F from '../../render/figures'
import { put, rng, type G } from '../../ui/scene-paint'
import { at, clamp, ease, K, mix, ourP, TAU, type Act, type Stage } from '../../ui/loss-stage'
import { poly, sunMark } from './title-scene'

const T = { lean: 1.9, go: 2.6, away: 5.7, back: 7.5, stop: 11.4, again: 13.2 }
const TOP = -470, FOOT = -205, RISE = 92, WHEEL = 27
/** The ground under x: a hill on the left, flat where the camp is. */
const land = (x: number) => -RISE * ease(clamp((FOOT - x) / (FOOT - TOP)))
/** Where the cart's middle is. */
function cartX(t: number): number {
  if (t < T.go) return TOP
  if (t < T.back) { const s = t - T.go; return s < 1.5 ? TOP + 158 * s * s : TOP + 355.5 + 474 * (s - 1.5) } // gathers way down the hill, then runs straight on
  if (t < T.stop) { const p = at(t, T.back, T.stop); return p < 0.62 ? mix(720, FOOT, p / 0.62) : mix(FOOT, TOP, 1 - (1 - (p - 0.62) / 0.38) ** 1.75) }
  return TOP + 60 * Math.max(0, t - T.again) ** 2
}
/** When the cart's nose first comes to x on its way down. */
const meets = (x: number) => { let t = T.go; while (cartX(t) + 92 < x && t < T.back) t += 1 / 120; return t }
/** Who is in the way: where they stand, and where on the hay they end up (from the cart's middle, and how they lie). */
const MEN: { x: number; y: number; kind: F.FigKind; sx: number; sy: number; rot: number; front?: boolean }[] = [
  { x: -78, y: 6, kind: 'bow', sx: -48, sy: -118, rot: 2.75, front: true },
  { x: 22, y: 2, kind: 'pike', sx: 50, sy: -112, rot: -1.15, front: true },
  { x: 168, y: 8, kind: 'lance', sx: 6, sy: -166, rot: 0 },
]
const HIT = MEN.map(m => meets(m.x)), TENT = { x: 318, hit: 0 }; TENT.hit = meets(TENT.x)
/** The man from the hill, and when the cart meets him coming back. */
const RUNNER = { x: 96, hit: (() => { let t = T.back; while (cartX(t) - 92 > 96) t += 1 / 120; return t })() }

export const HAYCART: Act = {
  look: { far: '#d3ad52', near: '#77692a', stone: '#8a6a34', dust: '232,204,140' },
  still: 1.4,
  above: 330,
  cues: [
    [T.lean, 'thud', 0.4, 30], [T.go, 'cart', 0.9, 44], [T.go + 1.1, 'cart', 1.1, 44], ...HIT.map((t): [number, string, number, number] => [t, 'thud', 1.1, 44]), [HIT[2] + 0.04, 'clash', 0.8, 44], [HIT[1] + 0.03, 'parry', 0.7, 44],
    [TENT.hit, 'whoosh', 1, 60], [T.back + 0.3, 'cart', 0.8, 44], [T.back + 1.6, 'cart', 0.8, 44], [RUNNER.hit, 'thud', 1.1, 44], [T.stop - 0.05, 'thud', 0.5, 30], [T.again, 'cart', 0.8, 44], [T.again + 1.1, 'cart', 1, 44],
  ],
  cam: [
    [0, -215, 920, -420, 460], [T.go, -215, 920, -400, 460], [3.6, -120, 920, -230, 480], [4.3, 0, 920, 0, 490], [5.2, 110, 920, 230, 490], [7.3, 90, 960, 170, 490], [RUNNER.hit, 20, 1000, 60, 520],
    [9.9, -160, 1060, -200, 520], [T.stop, -205, 1160, -420, 520], [T.again + 0.6, -205, 1160, -420, 510], [15.2, -190, 1160, -330, 510],
  ],
  jolts: [...HIT.map((t): [number, number, number] => [t, 0.3, 6]), [TENT.hit, 0.4, 8], [RUNNER.hit, 0.3, 6]],
  flashes: [],
  ground(S, g) {
    const C = S.ground, R = rng(12)
    const far = g.createLinearGradient(0, -112, 0, 190); far.addColorStop(0, C.far); far.addColorStop(1, C.near); g.fillStyle = far; g.fillRect(-800, -104, 1700, 460)
    // stubble rows, then the hill in front of them
    g.strokeStyle = 'rgba(122,84,26,.28)'; g.lineWidth = 3; for (let y = -92, d = 9; y < 350; y += d, d *= 1.17) { g.beginPath(); for (let x = -800; x <= 900; x += 60) g.lineTo(x, y + Math.sin(x / 130 + y) * 2); g.stroke() }
    const hill = g.createLinearGradient(0, -RISE, 0, 40); hill.addColorStop(0, '#b9b04a'); hill.addColorStop(1, '#8a8434')
    g.fillStyle = hill; g.beginPath(); g.moveTo(-800, 60); for (let x = -800; x <= FOOT + 20; x += 12) g.lineTo(x, land(x) + 6); g.quadraticCurveTo(FOOT - 60, 46, -420, 60); g.closePath(); g.fill()
    g.strokeStyle = 'rgba(244,226,130,.7)'; g.lineWidth = 4; g.beginPath(); for (let x = -800; x <= FOOT; x += 12) g.lineTo(x, land(x) + 6); g.stroke()
    for (let i = 0; i < 90; i++) { const x = -790 + R() * 570, y = land(x) + 12 + R() * 40; g.strokeStyle = R() < 0.5 ? 'rgba(74,84,24,.6)' : 'rgba(232,214,110,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3, y - 7 - R() * 7); g.stroke() }
    for (let i = 0; i < 70; i++) { const x = -780 + R() * 1660, y = 50 + R() * R() * 280; g.fillStyle = C.stone; g.globalAlpha = 0.3; g.beginPath(); g.ellipse(x, y, 5 + y / 20, 2 + y / 50, 0, 0, TAU); g.fill(); g.globalAlpha = 1 }
  },
  stage(S, g, t) {
    campfire(S, g, t)
    if (t < TENT.hit) tent(S, g, TENT.x, 4, 1)
    MEN.forEach((m, i) => { if (t < HIT[i]) { const near = cartX(t) > -330 && i > 0; S.man(g, m.x, m.y, m.kind, t > 1.2 && t < 3 ? i % 2 === 0 : near, 'side') } })
    const x = cartX(t), y = land(x), slope = Math.atan2(land(x + 78) - land(x - 78), 156), behind = t > T.stop
    if (!behind) runner(S, g, t)
    // everybody still flying through the air towards the hay is drawn over it; those aboard ride inside it
    cart(S, g, t, x, y, slope)
    MEN.forEach((m, i) => { const p = at(t, HIT[i], HIT[i] + 0.5); if (p > 0 && p < 1) { S.puff(g, m.x, 6, 60, p, 40 + i); const a = seat(x, y, slope, m.sx, m.sy); S.tumble(g, mix(m.x, a.x, p), mix(m.y - 36, a.y, p) - 150 * p * (1 - p) * 2, m.kind, mix(0, m.rot + (m.rot < 0 ? -TAU : TAU), p)) } })
    { const p = at(t, TENT.hit, TENT.hit + 0.5); if (p > 0 && p < 1) { const a = seat(x, y, slope, -20, -150); S.puff(g, TENT.x, 8, 100, p, 51); g.save(); g.translate(mix(TENT.x, a.x, p), mix(0, a.y, p) - 200 * p * (1 - p)); g.rotate(p * 0.8); tent(S, g, 0, 0, 0.8, false); g.restore() } }
    { const p = at(t, RUNNER.hit, RUNNER.hit + 0.5); if (p > 0 && p < 1) { const a = seat(x, y, slope, 88, -92); S.puff(g, RUNNER.x, 8, 60, p, 52); S.tumble(g, mix(RUNNER.x, a.x, p), mix(-30, a.y, p) - 200 * p * (1 - p), 'sword', mix(0, 1.9 - TAU, p)) } }
    // wisps of hay and dust off the wheels
    const v = Math.abs(cartX(t + 0.03) - cartX(t - 0.03)) / 0.06
    if (v > 120) for (let i = 0; i < 4; i++) S.puff(g, x - Math.sign(cartX(t + 0.03) - x) * (70 + i * 26), y + 4, 34, (t * 2.1 + i * 0.27) % 1, 60 + i)
    straws(g, t)
    hat(S, g, t)
  },
}

/** A place on the cart (sx, sy from its middle on the ground) in the stage's own units. */
const seat = (x: number, y: number, a: number, sx: number, sy: number) => ({ x: x + sx * Math.cos(a) - sy * Math.sin(a), y: y + sx * Math.sin(a) + sy * Math.cos(a) })

/** The cart and everyone aboard, its wheels on the ground at x, y, leaning with the hill. */
function cart(S: Stage, g: G, t: number, x: number, y: number, slope: number) {
  const v = cartX(t + 0.02) - cartX(t - 0.02), roll = x / WHEEL, bump = Math.abs(v) > 2 ? Math.sin(x / 19) * 2.4 : 0, R = rng(8)
  g.save(); g.translate(x, y); g.rotate(slope)
  g.fillStyle = 'rgba(40,24,8,.32)'; g.beginPath(); g.ellipse(-8, 3, 122, 9, 0, 0, TAU); g.fill()
  // the far wheels and the shafts, pointing back up the hill
  wheel(g, -52, -WHEEL + 2, roll, 0.8); wheel(g, 56, -WHEEL + 2, roll, 0.8)
  g.translate(0, bump); g.lineCap = 'round'
  for (const [w, c] of [[9, '#24140a'], [5, '#8a5f34']] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-86, -42); g.lineTo(-158, -12); g.stroke() }
  if (t >= TENT.hit + 0.5) { g.save(); g.translate(-22, -146); g.rotate(0.12 + Math.sin(t * 7) * 0.02 * (Math.abs(v) > 1 ? 1 : 0)); tent(S, g, 0, 0, 0.8, false); g.restore() }
  // the hay, with the knight stood on top of it as if he had meant it
  hay(g, 1, R)
  MEN.forEach((m, i) => { if (t < HIT[i] + 0.5) return; if (m.kind === 'lance') { put(g, m.sx + 6, m.sy + 40, K * 0.98, false, () => F.figure('lance', 'side', false, ourP())); F.sunFrom('right') } else S.tumble(g, m.sx, m.sy + Math.sin(t * 9 + i) * 1.5, m.kind, m.rot) })
  if (t >= RUNNER.hit + 0.5) S.tumble(g, 88, -92, 'sword', 1.9)
  hay(g, 0.62, R)
  // the bed: planks and stakes
  poly(g, [[-98, -62], [98, -62], [90, -36], [-90, -36]], '#24140a'); poly(g, [[-94, -58], [94, -58], [87, -40], [-87, -40]], '#9c6b3b'); poly(g, [[-94, -58], [94, -58], [92, -52], [-92, -52]], '#c89254')
  g.strokeStyle = '#5a381c'; g.lineWidth = 3; for (const d of [-60, -20, 20, 60]) { g.beginPath(); g.moveTo(d, -57); g.lineTo(d * 0.95, -41); g.stroke() }
  g.translate(0, -bump); wheel(g, -62, -WHEEL, roll, 1); wheel(g, 62, -WHEEL, roll, 1); g.restore()
}
function wheel(g: G, x: number, y: number, turn: number, k: number) {
  const r = WHEEL * k; g.save(); g.translate(x, y); g.rotate(turn)
  for (const [w, c] of [[10, '#24140a'], [5.5, k < 1 ? '#6a4524' : '#a87443']] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r - 4, 0, TAU); g.stroke(); g.lineWidth = w * 0.6; for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 4; g.beginPath(); g.moveTo(-Math.cos(a) * (r - 5), -Math.sin(a) * (r - 5)); g.lineTo(Math.cos(a) * (r - 5), Math.sin(a) * (r - 5)); g.stroke() } }
  g.fillStyle = '#24140a'; g.beginPath(); g.arc(0, 0, r * 0.24, 0, TAU); g.fill(); g.restore()
}
/** The load of hay: k = 1 the whole heap, less for the part in front of the men. */
function hay(g: G, k: number, R: () => number) {
  const h = (y: number) => -58 + (y + 58) * k
  const heap = (o: number, c: string) => poly(g, [[-104 + o, -54], [-100 + o, h(-86)], [-72 + o, h(-112)], [-34, h(-128) + o], [8, h(-134) + o], [50, h(-124) + o], [86 - o, h(-100)], [106 - o, h(-74)], [102 - o, -54]], c)
  heap(-5, '#4a300f'); heap(0, k === 1 ? '#b98a30' : '#cc9c3a'); poly(g, [[-20, -56], [20, h(-128)], [50, h(-122)], [84, h(-98)], [100, h(-72)], [96, -56]], k === 1 ? '#d8aa48' : '#e8be5c')
  g.lineCap = 'round'; for (let i = 0; i < 26; i++) { const x = -88 + R() * 176, y = -62 - R() * 56 * k * (1 - Math.abs(x) / 150); g.strokeStyle = R() < 0.5 ? '#f3d583' : '#8a6220'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 12 * (R() - 0.3), y - 8 * R() - 2); g.stroke() }
}
/** The commander's round tent, its foot at x, y. */
function tent(S: Stage, g: G, x: number, y: number, k: number, onGround = true) {
  if (onGround) S.shadow(g, x, y, 74)
  g.save(); g.translate(x, y); g.scale(k, k)
  poly(g, [[-72, 3], [-66, -76], [0, -146], [66, -76], [72, 3]], '#24140a'); const P = ourP()
  const top = [[-62, -74], [-31, -74], [0, -74], [31, -74], [62, -74]], foot = [-67, -34, 0, 34, 67]
  for (let i = 0; i < 4; i++) { const c = i % 2 ? P.col : '#f3e6c6'; poly(g, [[0, -140], top[i], top[i + 1]], c); poly(g, [top[i], top[i + 1], [foot[i + 1], 0], [foot[i], 0]], c) }
  poly(g, [[0, -140], [62, -74], [67, 0], [34, 0], [31, -74]], 'rgba(255,240,190,.25)'); poly(g, [[0, -140], [-62, -74], [-67, 0], [-34, 0], [-31, -74]], 'rgba(60,24,10,.25)')
  for (let i = 0; i < 8; i++) poly(g, [[-64 + i * 16, -76], [-48 + i * 16, -76], [-56 + i * 16, -62]], '#b3261c')
  poly(g, [[-13, 0], [0, -58], [13, 0]], '#3a2214')
  g.strokeStyle = '#4a2f1a'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -140); g.lineTo(0, -196); g.stroke(); poly(g, [[0, -196], [54, -188], [44, -174], [54, -160], [0, -152]], P.col); sunMark(g)(22, -174, 9)
  g.restore()
}
/** The pot over the fire: knocked flying with the first of them, and it lands the right way up. */
function campfire(S: Stage, g: G, t: number) {
  const x = -28, y = 24, hit = HIT[0] + 0.12, lit = t < hit
  g.fillStyle = '#4a3420'; for (const d of [-14, 0, 13]) { g.beginPath(); g.ellipse(x + d, y, 13, 5, d * 0.03, 0, TAU); g.fill() }
  if (lit) for (let i = 0; i < 3; i++) { const f = 0.7 + 0.3 * Math.sin(t * 13 + i * 2); poly(g, [[x - 14 + i * 10, y - 1], [x - 9 + i * 9, y - 30 * f], [x + 4 + i * 6, y - 1]], '#f0702a'); poly(g, [[x - 9 + i * 8, y - 1], [x - 5 + i * 7, y - 17 * f], [x + 1 + i * 6, y - 1]], '#ffd45e') }
  const q = at(t, hit, hit + 0.8), px = mix(x, x - 96, q), py = mix(y - 40, y + 16, q) - 190 * q * (1 - q)
  if (lit) { g.strokeStyle = '#3a2716'; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 30, y); g.lineTo(x, y - 74); g.lineTo(x + 30, y); g.stroke(); g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, y - 74); g.lineTo(x, y - 52); g.stroke() }
  g.save(); g.translate(px, py); g.rotate(q * -TAU); g.fillStyle = '#1e1c1c'; g.beginPath(); g.arc(0, 0, 17, -0.2, Math.PI + 0.2); g.closePath(); g.fill(); g.fillRect(-20, -6, 40, 5); g.fillStyle = '#5a5552'; g.fillRect(4, 0, 5, 9); g.restore()
}
/** The man at the top of the hill: he leans on the cart, he falls over, he runs after it, he gets there, he turns round. */
function runner(S: Stage, g: G, t: number) {
  if (t >= RUNNER.hit) return
  const x0 = TOP - 128, start = 3.7, there = 6.9
  if (t < start) {
    const lean = ease(at(t, T.lean, T.lean + 0.4)), fall = at(t, T.go + 0.1, T.go + 0.55) ** 2, y = land(x0) + 4; S.shadow(g, x0, y)
    g.save(); g.translate(x0 + 12 * lean, y); g.rotate(lean * 0.2 + fall * 1.3); put(g, 0, 0, K, false, () => F.figure('sword', 'side', false, ourP())); g.restore(); F.sunFrom('right'); return
  }
  const p = at(t, start, there), x = mix(x0, RUNNER.x, p < 1 ? p : 1), y = land(x) + 6, run = p < 1, hop = run ? Math.abs(Math.sin(t * 11)) * 9 : 0, up = t > RUNNER.hit - 0.35
  S.shadow(g, x, y); g.save(); g.translate(x, y - hop); if (run) g.rotate(0.16 + Math.sin(t * 11) * 0.05); put(g, 0, 0, K, false, () => F.figure('sword', up ? 'front' : 'side', false, ourP())); g.restore(); F.sunFrom('right')
}
/** Hay left hanging in the air where it went through. */
function straws(g: G, t: number) {
  const R = rng(77); g.lineCap = 'round'; g.lineWidth = 2.6
  for (let i = 0; i < 46; i++) {
    const x0 = -120 + R() * 560, t0 = meets(x0) + R() * 0.2, s = (t - t0) / (1.6 + R() * 1.4), h = 60 + R() * 110, d = (R() - 0.3) * 70, spin = R() * 9; if (s <= 0 || s >= 1) continue
    const x = x0 + d * s, y = -40 - h * Math.sin(Math.min(1, s * 1.35) * Math.PI * 0.74) + 60 * s; g.strokeStyle = `rgba(${i % 3 ? '243,213,131' : '184,136,44'},${1 - s ** 3})`; g.beginPath(); g.moveTo(x - Math.cos(spin * s) * 8, y - Math.sin(spin * s) * 8); g.lineTo(x + Math.cos(spin * s) * 8, y + Math.sin(spin * s) * 8); g.stroke()
  }
}
/** The archer's hat, all that is left of the camp for a while. */
function hat(S: Stage, g: G, t: number) {
  const s = at(t, HIT[1], HIT[1] + 1.7); if (s <= 0) return
  const x = mix(30, 206, 1 - (1 - s) ** 2), y = 34 - 130 * Math.max(0, 4 * at(s, 0, 0.45) * (1 - at(s, 0, 0.45))) * 0.7; S.shadow(g, x, 38, 11); S.hat(g, x, y, (1 - (1 - s) ** 2) * TAU * 2)
}
