// The swamp's losing film: a tank on a raft. We float in at the enemy's landing, flag flying, and the tank fires (3.5 s).
// It misses, and the kick sends it rolling back down the deck, sweeping the squad off the stern. The raft rears up, the
// tank slides off (5.9), and the raft slaps back down and flings the man with the flag clean over the enemy's head (6.3).
// It all goes quiet. Helmets bob up. One of them leaves with an alligator. (How films are played: ui/loss-film.ts.)
import * as F from '../render/figures'
import { foe, put, rng, type G } from './scene-paint'
import { at, clamp, ease, glow, K, mix, TAU, type Act, type Stage } from './loss-stage'

const T = { stop: 2.6, fire: 3.5, roll: 3.56, stern: 4.5, slip: 5.25, off: 5.9, slap: 6.28, land: 8.0, sink: 8.1, sunk: 10.4, gator: 10.4 }
/** The water where the raft floats; half the raft's length; the enemy's landing. */
const WL = 20, HALF = 182, BANK = 300
/** The squad on the stern, front to back: where on the deck, and who. */
const CREW: { x: number; kind: F.FigKind }[] = [{ x: -62, kind: 'rifle' }, { x: -108, kind: 'bazooka' }, { x: -152, kind: 'mg' }]
/** Where helmets come up, and when. */
const HATS: [number, number, number][] = [[-262, 10, 8.7], [-176, 40, 9.1], [-322, 34, 9.5], [-110, 6, 9.9]]

export const SWAMP: Act = {
  still: 3.0,
  cues: [
    [0.2, 'engine', 0.5, 44], [2.7, 'engine', 0.4, 44], [T.fire, 'cannon', 1.2, 60], [T.fire + 0.5, 'boom', 0.45, 60], [3.75, 'engine', 0.9, 44],
    [4.1, 'whoosh', 0.35, 40], [4.3, 'whoosh', 0.35, 40], [4.5, 'whoosh', 0.35, 40], [T.off, 'boom', 0.7, 70], [T.off + 0.03, 'whoosh', 1.1, 60],
    [T.slap, 'boom', 0.9, 50], [T.slap + 0.1, 'whistle', 0.8, 44], [T.land, 'whoosh', 0.8, 50], [T.land, 'boom', 0.3, 40], [8.7, 'pop', 0.25, 30],
  ],
  cam: [
    [0, 0, 900, -100, 470], [1.2, 0, 880, -80, 460], [2.8, 40, 800, 10, 420], [3.7, 20, 820, -30, 420], [4.5, -90, 760, -150, 420], [5.9, -90, 780, -150, 440],
    [6.5, 40, 860, 60, 460], [7.9, 130, 860, 250, 440], [8.8, -40, 820, -120, 440], [10.2, -170, 640, -205, 350], [15.2, -215, 560, -235, 310],
  ],
  jolts: [[T.fire, 0.35, 6], [T.off, 0.5, 6], [T.slap, 0.5, 9], [T.land, 0.25, 3]],
  flashes: [[T.fire, 0.16, 0.35]],
  ground(_S, g) {
    const w = g.createLinearGradient(0, -110, 0, 230); w.addColorStop(0, '#77857c'); w.addColorStop(0.35, '#4c5d57'); w.addColorStop(1, '#1f2926')
    g.fillStyle = w; g.fillRect(-800, -104, 1700, 460)
    const R = rng(8)
    for (let i = 0; i < 150; i++) { const y = -100 + R() ** 1.6 * 400, s = 0.5 + (y + 110) / 150, x = -800 + R() * 1700; g.fillStyle = R() < 0.55 ? `rgba(226,190,150,${0.05 + R() * 0.14})` : 'rgba(14,20,18,.2)'; g.beginPath(); g.ellipse(x, y, (22 + R() * 50) * s, (0.8 + R() * 1.4) * s, 0, 0, TAU); g.fill() }
    // the far bank under the trees, and the enemy's landing on the right
    g.fillStyle = '#3c3b2a'; g.beginPath(); g.moveTo(-800, -98); for (let x = -800; x <= 900; x += 60) g.lineTo(x, -100 - R() * 7); g.lineTo(900, -90); for (let x = 900; x >= -800; x -= 60) g.lineTo(x, -92 + R() * 5); g.closePath(); g.fill()
    g.fillStyle = 'rgba(12,16,12,.4)'; g.beginPath(); g.ellipse(BANK + 340, 62, 380, 72, 0, 0, TAU); g.fill()
    const m = g.createLinearGradient(0, -20, 0, 120); m.addColorStop(0, '#6d684a'); m.addColorStop(1, '#2f2a1c')
    g.fillStyle = m; g.beginPath(); g.moveTo(BANK - 26, 48); g.bezierCurveTo(BANK + 10, 6, BANK + 90, -16, BANK + 200, -18); g.lineTo(900, -24); g.lineTo(900, 130); g.lineTo(BANK + 260, 122); g.bezierCurveTo(BANK + 120, 116, BANK + 10, 86, BANK - 26, 48); g.fill()
    for (let i = 0; i < 40; i++) { g.fillStyle = R() < 0.5 ? 'rgba(20,16,8,.35)' : 'rgba(170,160,116,.2)'; g.beginPath(); g.ellipse(BANK + 40 + R() * 500, 10 + R() * 85, 3 + R() * 6, 1.5 + R() * 2, 0, 0, TAU); g.fill() }
    // lily pads
    for (const [x, y, r] of [[-420, -40, 13], [-396, -34, 9], [120, -62, 10], [142, -58, 8], [-20, 118, 24], [22, 128, 17], [-330, 150, 26], [-560, 40, 20], [190, 104, 20], [-160, 142, 20]]) { g.fillStyle = '#5a6f3c'; g.strokeStyle = '#232c17'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.ellipse(x, y, r, r * 0.34, 0, 0.35, TAU - 0.1); g.closePath(); g.fill(); g.stroke() }
    hut(g)
  },
  stage(S, g, t) {
    enemy(g, t)
    raft(S, g, t)
    overboard(S, g, t)
    flagman(S, g, t)
    afterwards(S, g, t)
    near(g)
  },
}

/** The enemy's hut on stilts and a pile of crates. */
function hut(g: G) {
  const x = BANK + 178, y = -8
  g.strokeStyle = '#1f1910'; g.lineWidth = 8; for (const d of [-52, -18, 18, 52]) { g.beginPath(); g.moveTo(x + d, y + 6); g.lineTo(x + d, y - 46); g.stroke() }
  g.fillStyle = '#54452f'; g.strokeStyle = '#1f1910'; g.lineWidth = 3; g.fillRect(x - 64, y - 124, 128, 82); g.strokeRect(x - 64, y - 124, 128, 82)
  g.strokeStyle = 'rgba(20,14,8,.4)'; g.lineWidth = 1.5; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(x - 64 + i * 16, y - 124); g.lineTo(x - 64 + i * 16, y - 42); g.stroke() }
  g.fillStyle = '#17130d'; g.fillRect(x - 16, y - 104, 34, 30); g.fillStyle = '#3c3120'; g.fillRect(x - 74, y - 48, 148, 9)
  g.fillStyle = '#7b6a50'; g.strokeStyle = '#1f1910'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 82, y - 120); g.lineTo(x - 22, y - 164); g.lineTo(x + 84, y - 126); g.closePath(); g.fill(); g.stroke()
}

/** How the raft lies: where its middle is, how far the bow is up, how deep it has sunk. */
function pose(t: number) {
  const x = mix(-430, -62, 1 - (1 - at(t, 0, T.stop)) ** 1.7) - 16 * ease(at(t, T.fire, T.fire + 0.6))
  const bob = Math.sin(t * 1.9) * 0.012
  let a = bob
  if (t > T.roll) a = mix(bob, 0.15, ease(at(t, T.roll, T.stern))) // the stern goes down as the tank rolls back
  if (t > T.stern) a = 0.15 + Math.sin((t - T.stern) * 8) * 0.035 * (1 - at(t, T.stern, T.slip)) + 0.05 * at(t, T.stern, T.slip) // hangs there
  if (t > T.slip) a = mix(0.2, 0.72, at(t, T.slip, T.off) ** 1.6)
  if (t > T.off) a = mix(0.72, -0.13, at(t, T.off, T.slap) ** 2)
  if (t > T.slap) a = -0.13 * Math.cos((t - T.slap) * 6) * (1 - at(t, T.slap, T.slap + 1.7)) - 0.32 * at(t, T.sink, T.sunk) ** 1.5
  const y = -44 * at(t, T.slip, T.off) * (1 - at(t, T.off, T.slap)) + 74 * at(t, T.sink, T.sunk) ** 1.6
  return { x, a, y }
}
/** The tank's place on the deck. */
const tankAt = (t: number) => mix(46, -108, at(t, T.roll, T.stern) ** 1.25) - 150 * at(t, T.slip, T.off) ** 1.7
/** Only what is above the water is drawn. */
function above(g: G, wl: number, draw: () => void) { g.save(); g.beginPath(); g.rect(-1500, -900, 3000, 900 + wl); g.clip(); draw(); g.restore() }

function raft(S: Stage, g: G, t: number) {
  if (t > T.sunk) return
  const p = pose(t), gone = at(t, T.sink, T.sunk)
  g.fillStyle = `rgba(12,18,16,${0.35 * (1 - gone)})`; g.beginPath(); g.ellipse(p.x, WL + 12, HALF + 16, 17, 0, 0, TAU); g.fill()
  above(g, WL + 12, () => {
    g.save(); g.translate(p.x, WL + p.y); g.rotate(-p.a)
    // the logs, seen from the side with a little of the deck
    g.fillStyle = '#1f160d'; g.beginPath(); g.roundRect(-HALF - 3, -19, HALF * 2 + 6, 35, 9); g.fill()
    g.fillStyle = '#9a6e42'; g.beginPath(); g.roundRect(-HALF, -16, HALF * 2, 17, 6); g.fill()
    g.strokeStyle = 'rgba(40,24,10,.55)'; g.lineWidth = 1.6; for (const y of [-11, -6]) { g.beginPath(); g.moveTo(-HALF + 6, y); g.lineTo(HALF - 6, y); g.stroke() }
    g.fillStyle = '#6b4526'; g.beginPath(); g.roundRect(-HALF, 1, HALF * 2, 12, 6); g.fill()
    g.fillStyle = '#cbb684'; for (const x of [-140, -48, 48, 140]) { g.fillRect(x - 4, -18, 8, 32); g.fillStyle = 'rgba(60,40,20,.5)'; g.fillRect(x - 4, -2, 8, 2); g.fillStyle = '#cbb684' }
    // who is still aboard: the tank, the men it hasn't reached yet, the man with the flag
    const tx = tankAt(t)
    if (t < T.off) {
      for (const m of [...CREW].reverse()) if (t < sweptAt(m.x)) S.man(g, m.x, -8, m.kind, false, t > T.fire && t < T.roll + 0.35 ? 'front' : 'side')
      const kick = t < T.fire ? 0 : 2.6 * (1 - at(t, T.fire, T.fire + 0.6))
      S.shadow(g, tx, -4, 78); S.tank(g, tx - kick * 3, -8, 0.26, mix(0.9, 0.05, ease(at(t, 2.2, 3.1))), kick)
      if (t >= T.fire && t < T.fire + 0.18) glow(g, tx + 122, -56, 72 * (1 - at(t, T.fire, T.fire + 0.18) * 0.5))
    }
    if (t < T.slap) { g.save(); g.translate(160, -10); S.pole(g, t); g.restore(); S.man(g, 138, -8, 'rifle', t > 4.1 && t < 5.6) }
    g.restore()
  })
  // the bow wave, then the wash where the logs meet the water
  if (t < T.stop + 0.6) { const v = 1 - at(t, 0.8, T.stop + 0.6); g.strokeStyle = `rgba(232,240,232,${0.65 * v})`; g.lineWidth = 3.5; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(p.x + HALF - 6 - i * 16, WL + 12 + i * 5); g.quadraticCurveTo(p.x + HALF + 16 * v, WL + 8 + i * 3, p.x + HALF + 26 * v - i * 10, WL + 2 + i * 6); g.stroke() } }
  g.strokeStyle = `rgba(222,232,224,${0.5 * (1 - gone)})`; g.lineWidth = 2.4; g.beginPath(); g.moveTo(p.x - HALF - 10, WL + 13); g.quadraticCurveTo(p.x, WL + 19, p.x + HALF + 10, WL + 13); g.stroke()
  if (t > T.fire && t < 5) S.puff(g, 98, -44, 40, at(t, T.fire, T.fire + 1.3), 8)
  S.splash(g, p.x + HALF * 0.75, WL + 14, 74, t - T.slap, 7)
  if (t > T.sink) for (let i = 0; i < 9; i++) { const q = (t * 1.4 + i * 0.37) % 1; g.strokeStyle = `rgba(226,238,232,${0.6 * (1 - q)})`; g.lineWidth = 2; g.beginPath(); g.arc(p.x + Math.sin(i * 2.4) * 120, WL + 18 - q * 6, 3 + q * 7, 0, TAU); g.stroke() }
}
/** When the tank, rolling back, reaches a man who stood at x on the deck. */
function sweptAt(x: number) { const f = clamp((46 - 78 - x) / 154); return T.roll + (T.stern - T.roll) * f ** 0.8 }

/** The squad going over the stern, one after another, and the tank after them. */
function overboard(S: Stage, g: G, t: number) {
  CREW.forEach((m, i) => {
    const t0 = sweptAt(m.x), air = 0.75, x0 = pose(t0).x + m.x, x1 = -330 - i * 42 + (i % 2) * 20, y1 = WL + 26 + i * 13, q = at(t, t0, t0 + air)
    if (t >= t0 && q < 1) S.tumble(g, mix(x0, x1, q), mix(-20, y1, q) - (150 + i * 46) * 4 * q * (1 - q) * 0.62, m.kind, -q * (5.2 + i))
    S.splash(g, x1, y1, 38, t - t0 - air, 20 + i)
  })
  if (t > T.off - 0.12) {
    // stern first, gun up, and down it goes
    const q = at(t, T.off - 0.12, T.off + 1.5), x = pose(T.off).x - 196
    above(g, WL + 14, () => { g.save(); g.translate(x - 12 * q, WL + 4 + 150 * q ** 1.3); g.rotate(-0.72 - 0.35 * q); S.tank(g, 0, 0, 0.26, 0.05); g.restore() })
    S.splash(g, x, WL + 16, 118, t - T.off, 3); S.splash(g, x + 30, WL + 22, 76, t - T.off - 0.15, 4)
    if (t > T.off + 0.8 && t < 12) for (let i = 0; i < 6; i++) { const b = (t * 1.1 + i * 0.29) % 1, f = 1 - at(t, 10, 12); g.fillStyle = `rgba(214,230,226,${0.6 * (1 - b) * f})`; g.beginPath(); g.arc(x + Math.sin(i * 3.1) * 34, WL + 16 - b * 7, 2.5 + b * 6, 0, TAU); g.fill() }
  }
}
/** Flung off the bow: up, over the enemy and into the water beyond; his flag comes down after him. */
function flagman(S: Stage, g: G, t: number) {
  if (t < T.slap) return
  const q = at(t, T.slap, T.land), x = mix(76, 268, q), y = mix(-20, WL + 34, q) - 4 * 235 * q * (1 - q)
  if (q < 1) S.tumble(g, x, y, 'rifle', q * 11)
  S.splash(g, 268, WL + 40, 62, t - T.land, 9)
  // the flag plants itself on the enemy's landing
  const f = at(t, T.slap, 8.6), fx = mix(98, BANK + 74, f), fy = mix(0, 26, f) - 4 * 300 * f * (1 - f)
  g.save(); g.translate(fx, fy); g.rotate(f < 1 ? f * 12.566 : 0.16 + Math.sin((t - 8.6) * 22) * 0.12 * (1 - at(t, 8.6, 9.4))); g.scale(0.8, 0.8); S.pole(g, t); g.restore()
}

/** The one enemy at the landing: watches the shell go by, watches our man go by, and goes to look at the flag. */
function enemy(g: G, t: number) {
  const x = BANK + 118, y = 34
  g.fillStyle = 'rgba(16,14,8,.35)'; g.beginPath(); g.ellipse(x - 6, y + 1, 29, 7, 0, 0, TAU); g.fill()
  put(g, x, y, K, !(t > T.fire + 0.1 && t < T.fire + 1.1) , () => foe('rifle')); F.sunFrom('right')
  // the shell, over his head and into the trees
  if (t >= T.fire && t < T.fire + 0.4) { const p = at(t, T.fire, T.fire + 0.4), sx = mix(110, 700, p), sy = mix(-44, -170, p); g.strokeStyle = 'rgba(255,230,160,.9)'; g.lineWidth = 5; g.beginPath(); g.moveTo(sx - 50, sy + 11); g.lineTo(sx, sy); g.stroke() }
}

/** Quiet water: helmets come up one by one, and one of them has eyes under it. */
function afterwards(S: Stage, g: G, t: number) {
  const snout = HATS[1][0] - at(t, T.gator + 0.9, 15.2) ** 1.25 * 190 - 80 // it nudges the helmet in its way along in front of it
  HATS.forEach(([hx, y, t0], i) => {
    if (t < t0) return
    const x = i === 2 ? Math.min(hx, snout) : hx
    const up = ease(at(t, t0, t0 + 0.35)), bob = Math.sin(t * 2.2 + i * 1.7) * 2.2, k = K * (1.05 + y / 260)
    const go = i === 1 ? at(t, T.gator + 0.9, 15.2) ** 1.25 * 190 : 0, rise = i === 1 ? ease(at(t, T.gator, T.gator + 0.7)) * 15 : 0
    if (i === 1 && t > T.gator) gator(g, x - go, y, ease(at(t, T.gator, T.gator + 0.7)), go, t)
    else ring(g, x, y, 17 * k / K, t, i)
    above(g, y + 1, () => S.hat(g, x - go + (i === 1 ? 24 * at(t, T.gator, T.gator + 0.7) : 0), y - 2 + 16 * (1 - up) + bob * (1 - rise / 15) - rise, Math.sin(t * 1.6 + i) * 0.1, k))
  })
}
function ring(g: G, x: number, y: number, r: number, t: number, i: number) { const q = (t * 0.5 + i * 0.3) % 1; g.strokeStyle = `rgba(226,236,228,${0.55 * (1 - q)})`; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y + 1, r * (0.9 + q), r * (0.22 + q * 0.25), 0, 0, TAU); g.stroke() }
/** An alligator facing left, all but its back, eyes and snout under water. up: how far it has surfaced. */
function gator(g: G, x: number, y: number, up: number, go: number, t: number) {
  g.strokeStyle = `rgba(226,236,228,${go > 2 ? 0.5 : 0.25})`; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x + 150, y + 14); g.quadraticCurveTo(x + 10, y + 12, x - 66, y + 2); g.moveTo(x + 150, y - 12); g.quadraticCurveTo(x + 10, y - 9, x - 66, y + 1); g.stroke()
  above(g, y + 2, () => {
    g.save(); g.translate(x, y + 22 * (1 - up)); g.fillStyle = '#4d5c35'; g.strokeStyle = '#1a2012'; g.lineWidth = 3
    // the back, a row of scutes
    g.beginPath(); g.moveTo(34, 6); for (let i = 0; i < 9; i++) { const bx = 40 + i * 11; g.lineTo(bx, -7 + i * 0.6); g.lineTo(bx + 5, -12 + i * 1); } g.lineTo(150, 6); g.closePath(); g.fill(); g.stroke()
    // the head: long snout, a bump for the nostrils, the brow
    g.beginPath(); g.moveTo(-60, 6); g.quadraticCurveTo(-64, -7, -52, -9); g.quadraticCurveTo(-42, -11, -36, -5); g.lineTo(-8, -7); g.quadraticCurveTo(-4, -18, 8, -18); g.quadraticCurveTo(20, -18, 24, -9); g.lineTo(44, -6); g.lineTo(48, 6); g.closePath(); g.fill(); g.stroke()
    const blink = t % 2.3 > 2.15
    g.fillStyle = '#f3d85a'; g.beginPath(); g.arc(5, -11, 5, 0, TAU); g.fill(); g.lineWidth = 2; g.stroke(); g.fillStyle = '#14150c'; g.fillRect(3.4, -15.5, 2.8, 9)
    if (blink) { g.fillStyle = '#4d5c35'; g.beginPath(); g.arc(5, -11, 5.4, 0, TAU); g.fill() }
    g.fillStyle = '#14150c'; g.beginPath(); g.arc(-52, -5, 1.8, 0, TAU); g.fill(); g.restore()
  })
}
/** Reeds close to the lens. */
function near(g: G) {
  const R = rng(61); g.lineCap = 'round'
  for (const [x0, h] of [[-470, 150], [-395, 90], [-10, 70], [180, 105], [420, 140], [520, 160]]) for (let i = 0; i < 8; i++) { const lean = (R() - 0.45) * h * 0.4, x = x0 + (R() - 0.5) * 40, b = 215 - (h < 100 ? 0 : 20), hh = h * (0.5 + R() * 0.5); g.strokeStyle = '#151a10'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(x, b + 60); g.quadraticCurveTo(x + lean * 0.2, b - hh * 0.4, x + lean, b - hh); g.stroke(); if (R() < 0.3) { g.fillStyle = '#2e2013'; g.beginPath(); g.ellipse(x + lean * 0.93, b - hh * 0.93, 4, 13, lean / hh, 0, TAU); g.fill() } }
}
