// The snow's losing film: the flag goes in at the top of the slope (2.1 s) and shakes loose a snowball the size of a fist.
// It rolls down through the squad, picking up everyone it meets and growing (3.4 to 5.6), swallows the tank (6.0) and
// stops at the bottom. The man with the flag leans over to look (7.4), slips, and comes down as a second ball that hops
// up onto the first (10.0): a snowman, with his helmet for a hat. An enemy walks up to have a look at it.
// (How films are played: ui/loss-film.ts.)
import * as F from '../render/figures'
import { foe, put, rng, type G } from './scene-paint'
import { at, clamp, ease, K, mix, ourP, TAU, type Act, type Stage } from './loss-stage'

const T = { plant: 2.1, go: 2.35, tank: 6.0, stop: 7.0, slip: 7.9, hop: 9.45, land: 10.0, hat: 10.45 }
/** The slope: flat at the top, down to the flat ground at x = 0. */
const TOP = { x: -330, y: -118 }
function slope(x: number) { if (x < TOP.x) return TOP.y; if (x > 20) return 8; const p = (x - TOP.x) / (20 - TOP.x); return mix(TOP.y, 8, p ** 1.35 * (1.6 - 0.6 * p)) }
/** The squad on its way up the slope, and the tank at the bottom. */
const MEN: { x: number; kind: F.FigKind }[] = [{ x: -205, kind: 'rifle' }, { x: -112, kind: 'mg' }, { x: -20, kind: 'bazooka' }, { x: 212, kind: 'rifle' }]
const TANK_X = 122, END = 262
/** The big ball: where it is and how big, by the time. */
function ball(t: number) {
  const p = at(t, T.go, T.stop), q = p < 0.8 ? 0.8 * (p / 0.8) ** 1.55 : 0.8 + 0.2 * (1 - (1 - (p - 0.8) / 0.2) ** 2)
  const x = mix(-292, END, q), r = 5 + 66 * at(x, -292, 230) ** 1.1
  return { x, r, y: slope(x) - r * 0.92, rot: (x + 292) / 34 }
}
/** When the ball reaches a man who stands at x. */
function caught(x: number) { let t = T.go; while (t < T.stop && ball(t).x + ball(t).r * 0.55 < x) t += 0.02; return t }
const WHEN = MEN.map(m => caught(m.x)), WHEN_TANK = caught(TANK_X - 40)

export const ALPINE: Act = {
  still: 2.5,
  cues: [
    [0.3, 'engine', 0.3, 44], [T.plant, 'grenade', 1, 44], [T.plant + 0.02, 'boom', 0.12, 30], ...WHEN.map((t): [number, string, number, number] => [t, 'pop', 0.3, 30]), ...WHEN.map((t): [number, string, number, number] => [t, 'boom', 0.22, 30]),
    [4.2, 'whoosh', 0.35, 40], [5.4, 'whoosh', 0.6, 50], [WHEN_TANK, 'boom', 0.7, 60], [WHEN_TANK + 0.05, 'spark', 0.8, 44], [T.stop, 'boom', 0.5, 60],
    [T.slip, 'whistle', 0.9, 44], [8.6, 'whoosh', 0.5, 40], [T.land, 'boom', 0.9, 60], [T.hat, 'spark', 0.7, 44],
  ],
  cam: [
    [0, -40, 900, -120, 480], [0.9, -120, 860, -200, 450], [2.0, -170, 830, -255, 360], [3.0, -150, 830, -225, 370], [4.6, -30, 860, -60, 430], [6.2, 110, 880, 150, 450],
    [7.1, 60, 900, 200, 450], [7.6, -110, 860, -230, 400], [8.3, -90, 880, -190, 430], [9.3, 100, 880, 150, 450], [10.2, 210, 860, 250, 420], [15.2, 260, 790, 290, 370],
  ],
  jolts: [[WHEN_TANK, 0.4, 7], [T.stop, 0.4, 5], [T.land, 0.5, 9]],
  flashes: [],
  ground(_S, g) {
    const R = rng(17), far = g.createLinearGradient(0, -110, 0, 60); far.addColorStop(0, '#c8d3dc'); far.addColorStop(1, '#e6edf2')
    g.fillStyle = far; g.beginPath(); g.moveTo(-800, 350); g.lineTo(-800, -100); for (let x = -800; x <= 900; x += 60) g.lineTo(x, -102 - R() * 8); g.lineTo(900, 350); g.closePath(); g.fill()
    // a line of small pines at the far edge
    for (let i = 0; i < 34; i++) { const x = -20 + R() * 900, h = 26 + R() * 30; tree(g, x, -84 + R() * 18, h) }
    for (let i = 0; i < 90; i++) { const y = -60 + R() * 330; g.fillStyle = R() < 0.6 ? 'rgba(120,142,160,.2)' : 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(-800 + R() * 1700, y, 10 + R() * 34, 1.5 + R() * 3, 0, 0, TAU); g.fill() }
  },
  stage(S, g, t) {
    hill(g)
    crew(S, g, t)
    bigBall(S, g, t)
    second(S, g, t)
    visitor(g, t)
    snowfall(g, t)
  },
}
function tree(g: G, x: number, y: number, h: number) {
  g.fillStyle = '#2b3a36'; for (let i = 0; i < 3; i++) { const w = h * (0.3 - i * 0.07), yy = y - i * h * 0.26; g.beginPath(); g.moveTo(x - w, yy); g.lineTo(x, yy - h * 0.46); g.lineTo(x + w, yy); g.closePath(); g.fill() }
  g.fillStyle = 'rgba(240,246,250,.85)'; g.beginPath(); g.moveTo(x - h * 0.08, y - h * 0.82); g.lineTo(x, y - h * 0.98); g.lineTo(x + h * 0.07, y - h * 0.8); g.closePath(); g.fill()
}
/** The slope stands well above the horizon, so it is drawn on the stage, not on the ground sheet. */
function hill(g: G) {
  const s = g.createLinearGradient(0, TOP.y, 0, 230); s.addColorStop(0, '#fbfdff'); s.addColorStop(0.42, '#e3ebf1'); s.addColorStop(1, '#b3c2cf')
  g.fillStyle = s; g.strokeStyle = 'rgba(96,118,138,.55)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-900, 320); g.lineTo(-900, TOP.y + 14); g.lineTo(-560, TOP.y + 6)
  for (let x = -500; x <= 20; x += 20) g.lineTo(x, slope(x) + 2)
  g.quadraticCurveTo(80, 14, 160, 20); g.lineTo(900, 24); g.lineTo(900, 350); g.lineTo(-900, 350); g.closePath(); g.fill()
  g.beginPath(); g.moveTo(-900, TOP.y + 14); g.lineTo(-560, TOP.y + 6); for (let x = -500; x <= 20; x += 20) g.lineTo(x, slope(x) + 2); g.stroke()
  const R = rng(23); g.fillStyle = 'rgba(120,142,160,.3)'
  for (let i = 0; i < 46; i++) { const x = -640 + R() * 640, y = slope(x) + 26 + R() * 210; g.beginPath(); g.ellipse(x, y, 7 + R() * 20, 1.6 + R() * 2.4, 0.35, 0, TAU); g.fill() }
  g.fillStyle = '#6f7e8a'; for (const [x, d, r] of [[-430, 60, 22], [-250, 110, 26], [-470, 130, 30]]) { const y = slope(x) + d; g.beginPath(); g.moveTo(x - r, y); g.lineTo(x - r * 0.4, y - r * 0.9); g.lineTo(x + r * 0.5, y - r * 0.7); g.lineTo(x + r, y); g.closePath(); g.fill(); g.fillStyle = '#f4f8fb'; g.beginPath(); g.moveTo(x - r * 0.62, y - r * 0.56); g.lineTo(x - r * 0.4, y - r * 0.95); g.lineTo(x + r * 0.5, y - r * 0.75); g.lineTo(x + r * 0.3, y - r * 0.42); g.closePath(); g.fill(); g.fillStyle = '#6f7e8a' }
}

/** The groove the ball leaves, the squad until it reaches them, the tank, and the man with the flag. */
function crew(S: Stage, g: G, t: number) {
  const b = ball(t)
  if (t > T.go) { g.strokeStyle = 'rgba(128,150,170,.38)'; g.lineCap = 'round'; for (let x = -286; x < b.x - b.r * 0.3; x += 16) { const r = 5 + 66 * at(x, -292, 230) ** 1.1; g.lineWidth = r * 0.5; g.beginPath(); g.moveTo(x, slope(x) + r * 0.3); g.lineTo(x + 16, slope(x + 16) + r * 0.32); g.stroke() } }
  if (t < WHEN_TANK) { S.shadow(g, TANK_X, 14, 88); S.tank(g, TANK_X, 10, Math.PI - 0.26, Math.PI - 0.3 + 0.12 * Math.sin(at(t, 1, 3) * 3)) }
  MEN.forEach((m, i) => {
    if (t >= WHEN[i]) return
    // climbing; then they see it coming; the last one makes a run for it
    const seen = t > WHEN[i] - (i < 2 ? 0.55 : 1.1), x = i === 3 ? m.x + 34 * ease(at(t, WHEN[i] - 1, WHEN[i])) - 34 : m.x
    S.man(g, x, slope(x) + 4, m.kind, i === 3 ? !seen : i > 0 || !seen, seen && i < 3 ? 'front' : 'side')
  })
  // the flag, planted at the top; its man stays to admire it, then leans out to see where everyone went
  const walk = ease(at(t, 0.3, T.plant - 0.2)), px = mix(-520, -352, walk), stab = t < T.plant ? 13 * (1 - at(t, T.plant - 0.12, T.plant)) : 0
  g.save(); g.translate(px, slope(px) + 8 - stab); g.scale(0.74, 0.74); g.rotate(t > T.plant ? Math.sin((t - T.plant) * 26) * 0.05 * (1 - at(t, T.plant, T.plant + 0.7)) : 0); S.pole(g, t); g.restore()
  if (t > T.plant) S.puff(g, px, slope(px) + 8, 24, at(t, T.plant, T.plant + 0.7), 3)
  if (t < T.slip) { const x = px + 26 + 26 * ease(at(t, 6.9, 7.5)); g.save(); g.translate(x, slope(x) + 6); g.rotate(0.5 * at(t, T.slip - 0.3, T.slip) ** 2); S.man(g, 0, 0, 'rifle'); g.restore() }
}

/** A ball of snow with arms, legs and guns sticking out of it. */
function snowball(g: G, x: number, y: number, r: number, rot: number, stuck: [number, F.ChunkShape, F.FigKind, number][]) {
  for (const [a, shape, kind, out] of stuck) { const c = a + rot; put(g, x + Math.cos(c) * r * 0.94, y + Math.sin(c) * r * 0.94, K * out, false, () => F.drawChunkShape(shape, kind, ourP()), c + (shape === 'leg' ? 0 : 0.15)) }
  F.sunFrom('right')
  const f = g.createRadialGradient(x + r * 0.35, y - r * 0.4, r * 0.1, x, y, r); f.addColorStop(0, '#ffffff'); f.addColorStop(0.55, '#e9f0f5'); f.addColorStop(1, '#adbecc')
  g.fillStyle = f; g.strokeStyle = '#5f7387'; g.lineWidth = Math.min(3, 1 + r * 0.05); g.beginPath()
  for (let i = 0; i <= 26; i++) { const a = i / 26 * TAU, rr = r * (1 + 0.025 * Math.sin(i * 5.3 + 1)); g.lineTo(x + Math.cos(a + rot) * rr, y + Math.sin(a + rot) * rr) }
  g.closePath(); g.fill(); g.stroke()
  // creases that turn with it
  g.strokeStyle = 'rgba(110,134,154,.4)'; g.lineWidth = Math.min(3, r * 0.06); g.lineCap = 'round'
  for (const [a, d, l] of [[0.4, 0.6, 0.9], [2.1, 0.45, 1.1], [3.7, 0.7, 0.7], [5.1, 0.3, 1.2]]) { g.beginPath(); g.arc(x, y, r * d, a + rot, a + rot + l); g.stroke() }
}
function bigBall(S: Stage, g: G, t: number) {
  if (t < T.go) return
  const b = ball(t), stuck: [number, F.ChunkShape, F.FigKind, number][] = []
  // everyone it has picked up shows a leg, a boot or a gun
  MEN.forEach((m, i) => { if (t > WHEN[i]) { const a = 0.2 - ball(WHEN[i]).rot; stuck.push([a, 'leg', m.kind, 1.05], [a + 0.32, 'leg', m.kind, 1.05], [a + 1.5, 'arm', m.kind, 1], [a + 2.5, 'gun', m.kind, 1.05]) } })
  S.shadow(g, b.x, slope(b.x) + 4, b.r * 0.95)
  if (t > WHEN_TANK) { // the tank's gun sticks out, going round with it, and ends up as an arm
    const a = b.rot - ball(T.stop).rot - 0.42; g.save(); g.translate(b.x, b.y); g.rotate(a); g.lineCap = 'round'
    for (const [w, c] of [[19, ourP().ink], [13, ourP().col]] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(b.r * 0.7, 0); g.lineTo(b.r + 50, 0); g.stroke() } g.fillStyle = ourP().ink; g.beginPath(); g.arc(b.r + 53, 0, 9, 0, TAU); g.fill(); g.restore()
  }
  snowball(g, b.x, b.y, b.r, b.rot, stuck)
  WHEN.forEach((w, i) => S.puff(g, MEN[i].x, slope(MEN[i].x) - 24, 40 + i * 8, at(t, w, w + 0.7), 11 + i)); S.puff(g, TANK_X, -20, 92, at(t, WHEN_TANK, WHEN_TANK + 1), 5)
  if (t > 3.6 && t < T.stop) { const R = rng(Math.floor(t * 14)); g.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(b.x - b.r * (0.5 + R() * 1.1), slope(b.x) - R() * b.r * 0.9, 2 + R() * b.r * 0.09, 0, TAU); g.fill() } }
  S.puff(g, END, 6, 110, at(t, T.stop - 0.15, T.stop + 1), 6)
}
/** The man with the flag, on his way down after them. */
function second(S: Stage, g: G, t: number) {
  if (t < T.slip) return
  const big = ball(T.stop), topY = big.y - big.r * 0.86, q = at(t, T.slip, T.hop), x0 = mix(-296, 118, q ** 1.7), R = 42
  const h = at(t, T.hop, T.land), r = mix(13, R, at(q, 0, 0.92) ** 1.2), x = h > 0 ? mix(118, END, h) : x0
  const squash = t > T.land ? Math.sin((t - T.land) * 17) * 3.5 * (1 - at(t, T.land, T.land + 0.6)) : 0
  const y = h > 0 ? mix(slope(118) - R * 0.92, topY - R * 0.72, h) - 4 * 92 * h * (1 - h) + squash : slope(x) - r * 0.92
  const rot = h > 0 ? 9 + (12.566 - 9) * h : q ** 1.7 * 9
  if (h < 1) S.shadow(g, x, slope(x) + 4, r * 0.9)
  // legs waving while it rolls; once it sits, a rifle for a nose and two lumps of coal nobody can account for
  snowball(g, x, y, r, rot, h < 1 ? [[0.2, 'leg', 'rifle', 1], [0.75, 'leg', 'rifle', 1], [3.3, 'arm', 'rifle', 1]] : [])
  if (h >= 1) {
    g.fillStyle = '#20242a'; for (const dx of [-15, 11]) { g.beginPath(); g.arc(x + dx, y - 10, 4.8, 0, TAU); g.fill() }
    put(g, x + 26, y + 6, K, false, () => F.drawChunkShape('gun', 'rifle', ourP()), 0.08); F.sunFrom('right')
    g.fillStyle = '#f2f6f9'; g.strokeStyle = '#5f7387'; g.lineWidth = 2; g.beginPath(); g.arc(x - 1, y + 4, 5.5, 0, TAU); g.fill(); g.stroke()
    g.fillStyle = '#20242a'; for (let i = 0; i < 5; i++) { const a = 0.55 + i * 0.5; g.beginPath(); g.arc(x - 2 + Math.cos(a) * 21, y + 4 + Math.sin(a) * 19, 2.5, 0, TAU); g.fill() }
  }
  S.puff(g, END, topY, 70, at(t, T.land, T.land + 0.9), 8)
  // his helmet comes down last
  if (t > T.slip + 0.1) { const f = at(t, T.slip + 0.1, T.hat), hx = mix(-290, END, f), hy = f < 1 ? mix(TOP.y - 60, topY - R * 1.62, f) - 4 * 150 * f * (1 - f) : topY - R * 1.62 + squash; S.hat(g, hx, hy, f < 1 ? f * 25.13 : Math.sin((t - T.hat) * 18) * 0.25 * (1 - at(t, T.hat, T.hat + 0.7)) - 0.08, K * 2.15) }
}
/** An enemy comes over to look, and stops. */
function visitor(g: G, t: number) {
  if (t < 10.7) return
  const x = mix(620, 420, ease(at(t, 10.7, 13)))
  g.fillStyle = 'rgba(70,90,110,.3)'; g.beginPath(); g.ellipse(x - 6, 21, 29, 7, 0, 0, TAU); g.fill()
  put(g, x, 20, K, true, () => foe('rifle')); F.sunFrom('right')
}
function snowfall(g: G, t: number) {
  const R = rng(77); g.fillStyle = 'rgba(255,255,255,.8)'
  for (let i = 0; i < 90; i++) { const v = 34 + R() * 40, x = ((R() * 1500 + t * (30 + v * 0.4)) % 1500) - 800, y = ((R() * 640 + t * v) % 640) - 420, r = 1.2 + R() * 2.2; g.beginPath(); g.arc(x + Math.sin(t * 1.5 + i) * 6, y, clamp(r, 1, 3.4), 0, TAU); g.fill() }
}
