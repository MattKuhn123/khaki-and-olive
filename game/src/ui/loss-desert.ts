// The desert's losing film: our own victory photo, taken too soon. The flag is planted by our tank (2.1 s), the camera
// pops (3.4), the pole tips over onto the turret (4.3), the turret swings round and fires (5.5), the shell takes a leg off
// the water tower (5.65), the tower thinks about it and comes down on the lot of us (8.1). One enemy gets up out of his
// crater to look. (How films are played: ui/loss-film.ts.)
import * as F from '../render/figures'
import { olive, foe, foeTank, put, rng, smoke, sandbags, type G } from './scene-paint'
import { at, clamp, ease, glow, K, mix, ourP, TANK, TAU, type Act, type Stage } from './loss-stage'

const T = { plant: 2.1, photo: 3.4, tip: 3.75, clang: 4.3, spin: 4.5, fire: 5.5, hit: 5.65, creak: 6.1, fall: 7.15, crash: 8.1, rise: 9.5, helmet: 10.6 }
const POLE = { x: -92 }, TOWER = { x: 268, w: 84, h: 274, skid: 92 }
/** Our men: where they stand, their unit, and how far back (drawn smaller, higher). */
const MEN: { x: number; y: number; kind: F.FigKind }[] = [
  { x: -214, y: 6, kind: 'rifle' }, { x: -164, y: 0, kind: 'bazooka' }, { x: 104, y: 10, kind: 'rifle' }, { x: 158, y: 4, kind: 'mg' },
]
const PHOTO = { x: 66, y: 76 } // the camera on its legs; its man stands beside it, his back to us

/** Where the enemy's last man lies low. */
const CRATER = { x: -262, y: 34 }

export const DESERT: Act = {
  still: 3.3,
  cues: [
    [0.25, 'engine', 0.6, 44], [2.1, 'grenade', 1, 44], [2.12, 'boom', 0.12, 30], [3.4, 'spark', 0.9, 44], [4.3, 'spark', 1.2, 44], [4.32, 'boom', 0.18, 30],
    [4.6, 'engine', 0.8, 44], [5.5, 'cannon', 1.1, 60], [5.65, 'boom', 0.9, 44], [6.1, 'spark', 0.5, 44], [6.7, 'spark', 0.6, 44], [7.2, 'whistle', 1, 44],
    [8.1, 'boom', 1.4, 90], [8.18, 'whoosh', 1.1, 60], [8.4, 'boom', 0.6, 60], [11.95, 'spark', 0.25, 44],
  ],
  cam: [
    [0, 50, 900, 60, 480], [0.7, 50, 900, 50, 480], [2.0, -20, 640, -50, 330], [4.2, -10, 620, -30, 330], [5.2, 90, 880, 60, 400],
    [5.9, 110, 890, 190, 440], [7.1, 120, 880, 190, 470], [7.9, 60, 880, 60, 470], [9.0, 20, 880, 10, 450], [10.2, -150, 620, -190, 340], [15.2, -190, 520, -215, 280],
  ],
  jolts: [[T.fire, 0.35, 4], [T.hit, 0.3, 4], [T.crash, 0.9, 15]],
  flashes: [[T.photo, 0.4, 0.42], [T.crash, 0.25, 0.7]],
  marks(_S, g) {
    // what is left of the enemy, or so we thought: a melted tank, helmets, a dropped rifle
    put(g, -330, -46, 2.6, false, () => foeTank(0.5, 2.6, 0, 0.75))
    for (const [x, y, r] of [[-250, -30, 0.3], [-120, 60, 2.7], [60, 62, -0.4], [350, 40, 0.2]] as const) put(g, x, y, K * 0.9, false, () => F.drawHelmet(olive()), r)
    put(g, 20, 100, K, false, () => F.drawChunkShape('gun', 'rifle', olive()), 0.25)
  },
  stage,
}

function stage(S: Stage, g: G, t: number) {
  const C = S.ground, down = t >= T.crash
  smoke(g, -330, -76, 210, 20, 0, true)
  if (!down) {
    const lean = t < T.hit ? 0 : t < T.fall ? creak(t) : creak(T.fall) + (Math.PI / 2 - creak(T.fall)) * at(t, T.fall, T.crash) ** 2.4
    // its shadow races over them as it comes
    const s = at(t, T.fall - 0.7, T.crash)
    if (t < T.fall) tower(S, g, t, lean)
    if (s > 0) { g.fillStyle = `rgba(20,12,8,${0.45 * s})`; g.beginPath(); g.ellipse(mix(180, 20, s), 8, 70 + s * 70, 14 + s * 12, 0, 0, TAU); g.fill() }
    crew(S, g, t)
    if (t >= T.fall) tower(S, g, t, lean)
  } else { wreck(S, g, t); bits(S, g, t) }
  shot(S, g, t)
  cloth(S, g, t)
  survivor(S, g, t, C)
}
/** The tower settling on its bad leg: two lurches, each held. */
function creak(t: number) { return 0.045 * ease(at(t, T.creak, T.creak + 0.18)) + 0.075 * ease(at(t, T.creak + 0.6, T.creak + 0.8)) }

/** Our side before the tower lands: men, tank, flag. */
function crew(S: Stage, g: G, t: number) {
  const look = t < T.photo - 1.5 ? 'side' : t < T.tip + 0.2 ? 'front' : 'side', P = ourP()
  // in turn they look at the pole, then the gun, then up at the tower
  const right = (x: number) => (t < T.photo ? x < 0 : t < T.fire - 0.3 ? x < -40 : true)
  const man = (x: number, y: number, kind: F.FigKind, flip: boolean, view: F.View) => { S.shadow(g, x, y); put(g, x, y, K, flip, () => F.figure(kind, view, false, P, false, false, null)); F.sunFrom('right') }
  // too late, the two on the right start to run
  const run = ease(at(t, T.fall + 0.25, T.crash + 0.3)) * 90
  S.shadow(g, 0, 6, 92)
  const spin = at(t, T.spin, T.spin + 0.7), aim = Math.PI - 0.2 - (Math.PI - 0.14) * ease(spin) - Math.sin(clamp((t - T.spin - 0.7) * 9, 0, 9)) * 0.07 * (1 - at(t, T.spin + 0.7, T.spin + 1.2)) * (spin >= 1 ? 1 : 0)
  const kick = t < T.fire ? 0 : 2.2 * (1 - at(t, T.fire, T.fire + 0.5))
  const jarX = t > T.clang ? Math.sin((t - T.clang) * 40) * 2.5 * (1 - at(t, T.clang, T.clang + 0.3)) : 0
  put(g, jarX - kick * 3, 0, TANK, false, () => F.drawTank(Math.PI - 0.32, aim, P, 0, kick)); F.sunFrom('right')
  for (const m of MEN) man(m.x - (m.x > 0 && t > T.fall ? run : 0), m.y, m.kind, t > T.fall + 0.25 && m.x > 0 ? true : !right(m.x), look)
  // the banner: carried in from the left, planted, and it doesn't hold
  const walk = ease(at(t, 0.5, T.plant - 0.15)), px = mix(-250, POLE.x, walk), stab = t < T.plant ? 14 * (1 - at(t, T.plant - 0.12, T.plant)) * walk : 0
  const q = at(t, T.tip, T.clang), tip = 0.1 * ease(at(t, T.tip - 0.35, T.tip)) + 0.72 * q ** 2.2 + (t > T.clang ? Math.abs(Math.sin((t - T.clang) * 14)) * -0.09 * (1 - at(t, T.clang, T.clang + 0.45)) : 0)
  man(px - 22, 20, 'rifle', t > T.tip && t < T.fire ? false : false, look)
  g.save(); g.translate(px, 18 - stab); g.rotate(tip); S.pole(g, t); g.restore()
  if (t > T.plant) S.puff(g, POLE.x, 18, 26, at(t, T.plant, T.plant + 0.7), 3)
  if (t > T.clang) S.sparks(g, 14, -84, at(t, T.clang, T.clang + 0.35))
  // the camera on its three legs, the man working it, and its flash
  const cx = PHOTO.x, cy = PHOTO.y, top = cy - 58
  S.shadow(g, cx + 46, cy + 2); put(g, cx + 46, cy + 2, K * 1.1, t < T.spin + 0.5, () => F.figure('rifle', t < T.clang ? 'back' : 'side', false, P)); F.sunFrom('right')
  g.lineCap = 'round'
  for (const [w, c] of [[6.5, '#1c140d'], [3.5, '#94683f']] as const) { g.strokeStyle = c; g.lineWidth = w; for (const dx of [-17, 2, 18]) { g.beginPath(); g.moveTo(cx, top + 8); g.lineTo(cx + dx, cy + (dx === 2 ? 5 : 0)); g.stroke() } }
  g.fillStyle = '#17130f'; g.beginPath(); g.roundRect(cx - 16, top - 15, 32, 25, 3); g.fill(); g.fillStyle = '#5a4634'; g.fillRect(cx - 13, top - 12, 26, 19); g.fillStyle = '#2a211a'; g.fillRect(cx - 9, top - 8, 18, 11)
  g.fillStyle = '#17130f'; g.fillRect(cx - 22.5, top - 34, 7, 30); g.fillStyle = '#b08a4c'; g.fillRect(cx - 20.5, top - 34, 3, 29); g.fillStyle = '#cfd3cb'; g.strokeStyle = '#17130f'; g.lineWidth = 2.5; g.beginPath(); g.arc(cx - 19, top - 38, 11, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#ffe28a'; g.beginPath(); g.arc(cx - 19, top - 38, 4, 0, TAU); g.fill()
  if (t >= T.photo && t < T.photo + 0.16) glow(g, cx - 19, top - 36, 85)
}

/** The gun going off, the shell, and the hit on the tower's leg. */
function shot(S: Stage, g: G, t: number) {
  const m = { x: 118, y: -46 }, e = { x: TOWER.x + 2, y: -40 }
  if (t >= T.fire && t < T.fire + 0.18) glow(g, m.x, m.y, 60 * (1 - at(t, T.fire, T.fire + 0.18) * 0.5))
  if (t >= T.fire && t < T.hit) { const p = at(t, T.fire, T.hit), x = mix(m.x, e.x, p), y = mix(m.y, e.y, p); g.strokeStyle = 'rgba(255,230,160,.9)'; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 46, y); g.lineTo(x, y); g.stroke() }
  if (t > T.fire) S.puff(g, m.x - 6, m.y + 6, 34, at(t, T.fire, T.fire + 1.1), 8)
  if (t >= T.hit) { const p = at(t, T.hit, T.hit + 0.35); if (p < 1) glow(g, e.x, e.y, 80 * (1 - p * 0.6)); S.puff(g, e.x, e.y + 10, 52, at(t, T.hit, T.hit + 1.5), 5); S.chips(g, e.x, e.y, t - T.hit, 12, 210, '#4a3524', 4) }
}

/** The water tower, standing or leaning by a (radians, to the left, about its right foot). */
function tower(S: Stage, g: G, t: number, a: number, burst = false) {
  const { x, w, h } = TOWER, hurt = t >= T.hit
  if (hurt && !burst) { g.save(); g.translate(x, -4); g.rotate(0.12); g.lineCap = 'round'; g.strokeStyle = '#21180f'; g.lineWidth = 10; g.beginPath(); g.moveTo(0, 0); g.lineTo(2, -20); g.stroke(); g.strokeStyle = '#6d4e33'; g.lineWidth = 7; g.stroke(); g.restore() } // the stump of the leg
  // it hinges on the good leg, which skids out from under it as it goes over
  g.save(); g.translate(x + w - TOWER.skid * at(t, T.fall, T.crash) ** 2, -4); g.rotate(-a); g.translate(-w, 0)
  g.lineCap = 'round'
  const beam = (x0: number, y0: number, x1: number, y1: number, l: number) => { g.strokeStyle = '#21180f'; g.lineWidth = l + 3; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = '#6d4e33'; g.lineWidth = l; g.stroke() }
  const leg = (s: number) => [w / 2 + s * w / 2, 0, w / 2 + s * w * 0.32, -h * 0.62] as const
  for (const [y0, y1] of [[0, -0.31], [-0.31, -0.62]]) { const s0 = 1 + y0 / 0.62 * 0.36, s1 = 1 + y1 / 0.62 * 0.36, m = w / 2; if (!(hurt && y0 === 0)) beam(m - m * s0, h * y0, m + m * s1, h * y1, 3); beam(m + m * s0, h * y0, m - m * s1, h * y1, 3); beam(m - m * s1, h * y1, m + m * s1, h * y1, 3.5) }
  const L = leg(-1), Rr = leg(1); beam(Rr[0], Rr[1], Rr[2], Rr[3], 7)
  if (!hurt) beam(L[0], L[1], L[2], L[3], 7); else { beam(mix(L[0], L[2], 0.36), h * -0.23, L[2], L[3], 7) }
  // the barrel, its hoops and its hat
  const tw = w * 0.62, y0 = -h * 0.62, y1 = -h * 0.94, cx = w / 2
  if (!burst) {
    beam(cx - tw - 5, y0, cx + tw + 5, y0, 7)
    const wood = g.createLinearGradient(cx - tw, 0, cx + tw, 0); wood.addColorStop(0, '#6b4128'); wood.addColorStop(0.65, '#b67a4b'); wood.addColorStop(1, '#8a5836')
    g.fillStyle = wood; g.strokeStyle = '#21180f'; g.lineWidth = 3; g.beginPath(); g.rect(cx - tw, y1, tw * 2, y0 - y1 - 4); g.fill(); g.stroke()
    g.strokeStyle = 'rgba(40,20,10,.4)'; g.lineWidth = 1.5; for (let i = 1; i < 8; i++) { const xx = cx - tw + i * tw / 4; g.beginPath(); g.moveTo(xx, y1); g.lineTo(xx, y0 - 4); g.stroke() }
    g.fillStyle = '#33261c'; for (const f of [0.14, 0.5, 0.84]) g.fillRect(cx - tw - 1, mix(y1, y0, f), tw * 2 + 2, 4.5)
    g.fillStyle = '#4e5355'; g.strokeStyle = '#21180f'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - tw - 9, y1); g.lineTo(cx, y1 - h * 0.13); g.lineTo(cx + tw + 9, y1); g.closePath(); g.fill(); g.stroke()
    // it leaks as it leans
    if (t > T.creak) { g.strokeStyle = 'rgba(190,224,234,.85)'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - tw, y0 - 20); g.quadraticCurveTo(cx - tw - 26, y0 - 10, cx - tw - 34, y0 + 60); g.stroke() }
  }
  g.restore()
}

/** What's left when it has landed: the flat tank, the legs lying across it, planks, water running off. */
function wreck(S: Stage, g: G, t: number) {
  const s = t - T.crash, R = rng(5)
  // the water: a wave out both ways, then a wide puddle
  const p = at(s, 0, 1.1), wet = 60 + 330 * (1 - (1 - p) ** 2.4)
  g.fillStyle = 'rgba(58,116,138,.62)'; g.beginPath(); g.ellipse(6, 20, wet, 12 + wet * 0.09, 0, 0, TAU); g.fill()
  g.strokeStyle = `rgba(226,242,246,${0.75 - 0.45 * at(s, 0.6, 3)})`; g.lineWidth = 3; g.beginPath(); g.ellipse(6, 20, wet * 0.97, (12 + wet * 0.09) * 0.95, 0, 0, TAU); g.stroke()
  put(g, 0, 8, TANK * 1.12, false, () => F.drawTank(Math.PI - 0.32, 0.5, ourP(), 0, 0, clamp(0.75 + s))); F.sunFrom('right')
  tower(S, g, t, Math.PI / 2 - 0.05, true)
  // planks and the hat where they fell
  for (let i = 0; i < 15; i++) { const x = -92 + R() * 210, y = -12 + R() * 40, r = (R() - 0.5) * 1.5, L = 34 + R() * 34; g.save(); g.translate(x, y); g.rotate(r); g.fillStyle = '#21180f'; g.fillRect(-L / 2 - 1.5, -5, L + 3, 10); g.fillStyle = i % 3 ? '#a36b42' : '#7c4f30'; g.fillRect(-L / 2, -3.5, L, 7); g.restore() }
  g.save(); g.translate(-96, 30); g.rotate(-0.42); g.fillStyle = '#4e5355'; g.strokeStyle = '#21180f'; g.lineWidth = 3; g.beginPath(); g.moveTo(-52, 0); g.lineTo(0, -34); g.lineTo(52, 0); g.closePath(); g.fill(); g.stroke(); g.restore()
  if (s > 0.6) smoke(g, 22, -26, 120 * at(s, 0.6, 2.4), 13, 1, false)
  // the sheet of water thrown up by it
  if (s < 1.5) {
    const q = s / 1.5, up = 4 * q * (1 - q); g.save(); g.globalAlpha = clamp(1.5 - q * 1.5)
    for (let i = 0; i < 80; i++) { const a = -Math.PI * (0.04 + R() * 0.92), v = 0.35 + R() * 0.65, x = 6 + Math.cos(a) * v * 420 * q ** 0.7, y = 8 + Math.sin(a) * v * 235 * up; const r = (5 + R() * 17) * (1 - q * 0.55); g.fillStyle = R() < 0.4 ? 'rgba(240,250,252,.9)' : 'rgba(150,196,210,.75)'; g.beginPath(); g.ellipse(x, Math.min(y, 24), r, r * 0.85, 0, 0, TAU); g.fill() }
    g.restore()
  }
  S.puff(g, 6, 14, 150, at(s, 0, 1.9), 9)
}
/** The men, in pieces, on their way out; they lie where they land. */
function bits(S: Stage, g: G, t: number) {
  const s = t - T.crash, R = rng(12), P = ourP(), all: [F.ChunkShape | 'hat', F.FigKind][] = []
  for (const m of [...MEN, { kind: 'rifle' as const }, { kind: 'rifle' as const }]) all.push(['head', m.kind], ['arm', m.kind], ['arm', m.kind], ['leg', m.kind], ['gun', m.kind], ['hat', m.kind])
  all.forEach(([shape, kind], i) => {
    const from = (i / all.length - 0.5) * 300, land = from * 1.2 + (R() - 0.5) * 560, up = 110 + R() * 230, air = 0.8 + R() * 0.9, y1 = -26 + R() * 100, turn = (R() - 0.5) * 20
    const p = clamp(s / air), x = mix(from, land, p), y = mix(-20, y1, p) - 4 * up * p * (1 - p)
    if (i === 5) return // that helmet has a part to play (survivor)
    put(g, x, y, K, false, () => (shape === 'hat' ? F.drawHelmet(P, kind) : F.drawChunkShape(shape, kind, P)), p < 1 ? turn * p : shape === 'hat' ? (R() < 0.5 ? 0 : 2.9) : (turn % 0.6))
    F.sunFrom('right')
  })
}
/** The banner blown off its pole, drifting down last of all. */
function cloth(S: Stage, g: G, t: number) {
  if (t < T.crash) return
  const s = t - T.crash, up = at(s, 0, 0.8), dn = at(s, 0.8, 4.3), x = 60 + 40 * up - 60 * dn + Math.sin(s * 2.4) * 34 * (1 - dn), y = dn < 1 ? mix(-60, -262, 1 - (1 - up) ** 2) + 246 * dn : -16
  g.save(); g.translate(x + 40, y); g.rotate(Math.sin(s * 2.4 + 1) * 0.32 * (1 - dn)); g.scale(1, 1 - 0.45 * dn); S.flag(g, s, dn < 1 ? 1.8 : 0.5); g.restore()
}
/** An enemy gets up out of his crater, and one of our helmets rolls to his feet. */
function survivor(S: Stage, g: G, t: number, C: { dust: string }) {
  const { x, y } = CRATER
  if (t > T.rise) {
    const p = ease(at(t, T.rise, T.rise + 0.9))
    g.save(); g.beginPath(); g.rect(x - 90, y - 160, 180, 160 + 8); g.clip()
    put(g, x, y + 4 + 78 * (1 - p), K * 1.12, false, () => foe('rifle')); g.restore(); F.sunFrom('right')
  }
  // the crater's near lip and a few sandbags hide him until then
  g.fillStyle = `rgba(${C.dust},.95)`; g.beginPath(); g.ellipse(x, y + 13, 66, 9, 0, 0, TAU); g.fill()
  sandbags(g, x - 26, y + 14, 6.4); sandbags(g, x + 24, y + 17, 6)
  if (t > T.crash) {
    // the helmet: thrown up in the crash, lands on its rim and rolls to him
    const fly = at(t, T.crash, T.helmet), roll = at(t, T.helmet, 11.95), ex = x + 74
    const hx = fly < 1 ? mix(0, 60, fly) : mix(60, ex, 1 - (1 - roll) ** 1.8), hy = fly < 1 ? mix(-20, 40, fly) - 4 * 420 * fly * (1 - fly) : mix(40, y + 22, roll)
    const wob = t > 11.95 ? Math.sin((t - 11.95) * 16) * 0.35 * (1 - at(t, 11.95, 13)) : 0
    S.shadow(g, hx, Math.max(hy, 34) + 4, 11)
    put(g, hx, hy, K * 1.12, false, () => F.drawHelmet(ourP()), fly < 1 ? fly * 14 : roll < 1 ? (1 - roll) * 12.566 : wob); F.sunFrom('right')
  }
}
