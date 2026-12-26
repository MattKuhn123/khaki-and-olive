// The castle town's losing film: the open gate. Our ram takes a good run at the violet gate and bounces off it (2.6). It
// goes back for a longer run. This time somebody opens the gate for it (5.6), and, being quick, the door at the back as
// well: straight in, straight through, straight out into the moat (7.1). Both doors are shut again. Then a knight rides
// up, alone, and is let in too (10.7). (How films are played: ui/loss-film.ts.)
import * as F from '../../render/figures'
import { olive, put, rng, type G } from '../../ui/scene-paint'
import { at, ease, K, mix, ourP, TAU, type Act, type Stage } from '../../ui/loss-stage'
import { chevrons, poly } from './title-scene'

/** The gatehouse: its front, its back, how high the way through it is, and its roof; where the bank ends and how low the water lies. */
const IN = -40, OUT = 226, WAY = 130, TOP = -244, BANK = 268, WATER = 40
const T = { run: 1, hit: 2.5, back: 3.2, set: 4.5, again: 4.7, open: 5.3, rear: 6.4, wet: 7.1, shutRear: 8.7, shut: 9.2, ride: 9.7, open2: 10.7, go: 11.1, wet2: 12.7 }
/** The ram's crew: how far behind its middle each man runs, and how much later he lands. */
const CREW: { kind: F.FigKind; gap: number; late: number }[] = [{ kind: 'sword', gap: 92, late: 0.22 }, { kind: 'pike', gap: 140, late: 0.42 }, { kind: 'pick', gap: 188, late: 0.62 }]
const HEAD = 74, EDGE = BANK + 8
/** Where the middle of the ram is, until it runs out of ground. */
const ramX = (t: number) => (t < T.hit ? mix(-420, IN - HEAD, at(t, T.run, T.hit) ** 1.8) : t < T.back ? mix(IN - HEAD, IN - HEAD - 46, ease(at(t, T.hit, T.hit + 0.35))) : t < T.again ? mix(IN - HEAD - 46, -520, ease(at(t, T.back, T.set))) : mix(-520, EDGE, at(t, T.again, T.wet) ** 1.5))
const swing = (t: number, a: number, b: number) => 1 - (1 - at(t, a, a + 0.45)) ** 2 - ease(at(t, b, b + 0.35))
/** How far open the front gate and the back door are, 0 to 1. */
const front = (t: number) => (t < T.shut + 1 ? swing(t, T.open, T.shut) : swing(t, T.open2, 99)), rear = (t: number) => (t < T.shutRear + 1 ? swing(t, T.rear, T.shutRear) : swing(t, T.go + 1.1, 99))
const knightX = (t: number) => (t < T.go ? mix(-640, IN - 96, ease(at(t, T.ride - 0.9, T.open2 - 0.3))) : mix(IN - 96, EDGE + 6, at(t, T.go, T.wet2 - 0.25)))

export const GATE: Act = {
  look: { far: '#c99a72', near: '#4c3040', stone: '#6b5060', dust: '214,186,156' },
  still: 1.9,
  cues: [
    [T.run + 0.3, 'cart', 0.8, 40], [T.hit, 'thud', 1.2, 70], [T.back + 0.2, 'cart', 0.5, 30], [T.again + 0.3, 'cart', 1, 50], [T.open, 'cart', 0.5, 30], [T.wet - 0.1, 'whoosh', 0.9, 50],
    [T.wet + 0.55, 'splash', 1.2, 80], ...CREW.map((c, i): [number, string, number, number] => [T.wet + 0.6 + c.late, 'splash', 0.7 - i * 0.1, 44]),
    [T.shutRear + 0.35, 'thud', 0.5, 30], [T.shut + 0.35, 'thud', 0.7, 36], [T.open2, 'cart', 0.5, 30], [T.wet2 + 0.5, 'splash', 1.1, 70],
  ],
  cam: [
    [0, -150, 900, -190, 480], [T.hit, -90, 860, -130, 470], [T.set, -190, 1010, -330, 520], [T.open, -150, 1010, -220, 540], [T.wet, 160, 940, 200, 540], [T.wet + 1.4, 210, 860, 300, 500],
    [T.ride, 120, 900, 120, 560], [T.open2, 0, 860, -70, 520], [T.go, 10, 860, -40, 520], [T.wet2, 170, 860, 250, 520], [16, 200, 820, 300, 480],
  ],
  jolts: [[T.hit, 0.4, 9], [T.wet + 0.55, 0.3, 5], [T.wet2 + 0.5, 0.3, 5]],
  flashes: [],
  ground(S, g) {
    const C = S.ground, R = rng(29), far = g.createLinearGradient(0, -104, 0, 260); far.addColorStop(0, C.far); far.addColorStop(0.4, '#94694f'); far.addColorStop(1, C.near); g.fillStyle = far; g.fillRect(-800, -104, 1700, 460)
    poly(g, [[-800, -14], [IN, -14], [IN, 26], [-800, 34]], '#b08a6c'); for (let i = 0; i < 90; i++) { g.fillStyle = i % 2 ? 'rgba(80,50,50,.32)' : 'rgba(240,210,176,.36)'; g.beginPath(); g.roundRect(-796 + R() * 740, -12 + R() * 36, 14 + R() * 10, 6, 2); g.fill() }
    for (let i = 0; i < 60; i++) { const x = -790 + R() * 1040, y = 48 + R() * 280; g.fillStyle = i % 3 ? 'rgba(60,34,44,.3)' : 'rgba(222,178,140,.28)'; g.beginPath(); g.ellipse(x, y, 10 + R() * 18, 3 + R() * 4, 0, 0, TAU); g.fill() }
    // the moat behind the castle, and the stone bank it lies under
    poly(g, [[BANK, -40], [900, -40], [900, 350], [BANK + 26, 350]], '#35566e'); const w = g.createLinearGradient(0, -40, 0, 330); w.addColorStop(0, '#8fb0b8'); w.addColorStop(0.3, '#54809a'); w.addColorStop(1, '#2c4560'); g.fillStyle = w; g.fillRect(BANK + 14, -36, 640, 390)
    for (let i = 0; i < 46; i++) { const x = BANK + 40 + R() * 560, y = -26 + R() * 330; g.strokeStyle = 'rgba(214,236,240,.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 14, y - 5, x + 30, y); g.stroke() }
    poly(g, [[OUT - 10, -8], [BANK, -8], [BANK + 8, 8], [BANK + 26, 350], [OUT - 10, 350]], '#6b5563'); poly(g, [[OUT - 10, -8], [BANK, -8], [BANK + 8, 8], [OUT - 10, 8]], '#c9a68e'); for (let i = 0; i < 7; i++) { g.fillStyle = 'rgba(30,16,30,.22)'; g.fillRect(OUT - 10, 36 + i * 44, 60, 4) }
  },
  stage(S, g, t) {
    inside(g)
    ramRun(S, g, t)
    knight(S, g, t)
    walls(g, t)
    watchman(g, t)
    afloat(S, g, t)
    const s = t - T.hit; if (s > 0 && s < 1) { S.puff(g, IN - 8, -40, 60, s, 12); S.chips(g, IN - 10, -60, s, 9, 200, '#9c6a40', 33); if (s < 0.4) S.sparks(g, IN - 6, -52, s / 0.4) }
  },
}

/** The way through the gatehouse, seen from the side as if its near wall weren't there. */
function inside(g: G) {
  g.fillStyle = '#2f2232'; g.fillRect(IN, -WAY, OUT - IN, WAY + 14); g.fillStyle = '#8f6c62'; g.fillRect(IN, -10, OUT - IN, 26)
  for (let i = 0; i < 3; i++) { const x = IN + 50 + i * 82; const l = g.createRadialGradient(x, -104, 0, x, -104, 58); l.addColorStop(0, 'rgba(255,190,96,.6)'); l.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = l; g.fillRect(x - 58, -WAY, 116, 100); g.fillStyle = '#8a5c36'; g.fillRect(x - 2.5, -98, 5, 20); poly(g, [[x - 6, -97], [x, -118], [x + 6, -97]], '#ffd27a') }
}
/** What stands round it: battlements, banners, the two doors, hung at the top so that they swing up. */
function walls(g: G, t: number) {
  const top = TOP, shake = t > T.hit && t < T.hit + 0.35 ? Math.sin(t * 70) * 2.5 : 0; g.save(); g.translate(shake, 0)
  const R = rng(8); g.fillStyle = '#24141f'; g.fillRect(IN - 27, top - 4, OUT - IN + 54, -top - WAY + 4); g.fillRect(IN - 27, -WAY, 27, WAY + 14); g.fillRect(OUT, -WAY, 27, WAY + 14)
  g.fillStyle = '#9a7f8a'; g.fillRect(IN - 24, top, OUT - IN + 48, -top - WAY - 3); g.fillStyle = '#c9a89c'; g.fillRect(OUT - 30, top, 54, -top - WAY - 3)
  for (let i = 0; i < 54; i++) { const row = Math.floor(R() * 6), x = IN - 22 + R() * (OUT - IN + 10); g.fillStyle = i % 2 ? 'rgba(255,232,210,.2)' : 'rgba(40,18,40,.15)'; g.fillRect(x, top + 6 + row * 18, 34, 15) }
  for (let i = 0; i < 8; i++) { const x = IN - 27 + i * ((OUT - IN + 54 - 28) / 7); g.fillStyle = '#24141f'; g.fillRect(x, top - 27, 28, 28); g.fillStyle = i > 5 ? '#c9a89c' : '#9a7f8a'; g.fillRect(x + 3, top - 24, 22, 28) }
  g.fillStyle = '#9a7f8a'; g.fillRect(IN - 24, -26, 22, 38); g.fillStyle = '#c9a89c'; g.fillRect(OUT + 2, -26, 22, 38)
  const P = olive(); for (const x of [IN + 44, OUT - 52]) { poly(g, [[x - 19, top + 8], [x + 19, top + 8], [x + 19, top + 84], [x, top + 100], [x - 19, top + 84]], '#24141f'); poly(g, [[x - 16, top + 8], [x + 16, top + 8], [x + 16, top + 82], [x, top + 95], [x - 16, top + 82]], P.col); chevrons(g)(x, top + 48, 11) }
  g.restore(); door(g, IN - 14 + shake, -1, front(t)); door(g, OUT + 13, 1, rear(t))
}
function door(g: G, x: number, way: 1 | -1, o: number) {
  g.save(); g.translate(x, -WAY + 2); g.rotate(-way * o * 1.45); g.fillStyle = '#24140f'; g.fillRect(-9, -2, 18, WAY - 18); g.fillStyle = '#8a5a34'; g.fillRect(-6, 0, 12, WAY - 23); g.fillStyle = '#b98350'; g.fillRect(-6, 0, 4, WAY - 23); g.fillStyle = '#4a4450'; for (const y of [14, 56, 98]) g.fillRect(-9, y, 18, 8); g.restore()
  g.fillStyle = '#24140f'; g.beginPath(); g.arc(x, -WAY + 2, 8, 0, TAU); g.fill()
}
/** A violet man on the roof. He has the rope to both doors, and he looks to see who is coming. */
function watchman(g: G, t: number) {
  const right = t > T.rear - 0.3 && t < T.shut, x = right ? mix(40, 176, ease(at(t, T.rear - 0.3, T.wet))) : t < T.rear ? 40 : t < T.go + 0.7 ? mix(176, 40, ease(at(t, T.shut, T.shut + 1.1))) : mix(40, 176, ease(at(t, T.go + 0.7, T.go + 1.6))), pull = (Math.abs(t - T.open - 0.15) < 0.25 || Math.abs(t - T.open2 - 0.15) < 0.25 ? 10 : 0), up = ease(at(t, T.hit + 0.2, T.hit + 0.6))
  g.save(); g.beginPath(); g.rect(-120, -700, 480, 700 + TOP - 4); g.clip(); put(g, x, TOP + 18 + (1 - up) * 90 + pull, K * 0.94, !(right || t > T.go + 0.7), () => F.figure('sword', 'side', false, olive())); g.restore(); F.sunFrom('right')
}
/** Off the end of the bank and down into the water. p: 0 at the edge, 1 at the surface. */
const drop = (x: number, p: number, far: number) => ({ x: x + far * p, y: -46 * Math.sin(Math.min(1, p) * 2.2) + (WATER + 30) * p * p })
const SEAT = 392
function ramRun(S: Stage, g: G, t: number) {
  const rolls = (t > T.run && t < T.hit) || (t > T.back && t < T.set) || (t > T.again && t < T.wet), hop = rolls ? Math.abs(Math.sin(t * 15)) * 3 : 0
  CREW.forEach((c, i) => {
    const edge = T.wet + c.late, land = edge + 0.55; if (t > land) return
    if (t > edge) { const p = at(t, edge, land), d = drop(EDGE, p, 90 + i * 34); S.tumble(g, d.x, d.y - 40, c.kind, p * (2.2 + i)); return }
    const x = t < T.wet ? ramX(t) - c.gap : mix(EDGE - c.gap, EDGE, at(t, T.wet, edge)); S.man(g, x, 6 - (rolls || t > T.wet ? Math.abs(Math.sin(t * 13 + i * 2)) * 7 : 0), c.kind)
  })
  const p = at(t, T.wet, T.wet + 0.55); if (p >= 1) return
  const d = p > 0 ? drop(EDGE, p, SEAT - EDGE) : { x: ramX(t), y: 0 }; if (!p) S.shadow(g, d.x, 8, 84)
  g.save(); g.translate(d.x, d.y + 6 - hop); g.rotate(p * 0.7); put(g, 0, 0, K * 1.12, false, () => F.figure('ram', 'side', false, ourP())); g.restore(); F.sunFrom('right')
}
/** The four of them afterwards: the ram, wheels up, and whoever has found a seat on it. */
function afloat(S: Stage, g: G, t: number) {
  const s0 = t - T.wet - 0.55; if (s0 < 0) return
  const up = ease(at(s0, 0.5, 1.5)), bob = Math.sin(t * 2.2) * 4, y = WATER + 24 + (1 - up) * 130 + bob, s2 = t - T.wet2 - 0.5
  g.save(); g.beginPath(); g.rect(BANK + 10, -400, 700, 400 + WATER + 22); g.clip()
  CREW.forEach((c, i) => { const u = ease(at(s0, 1.1 + i * 0.35, 1.9 + i * 0.35)); put(g, SEAT - 58 + i * 56, y - 26 + (1 - u) * 130 + Math.sin(t * 2.2 + i) * 2, K, i === 2, () => F.figure(c.kind, 'side', false, ourP())) })
  g.save(); g.translate(SEAT, y - 58); g.rotate(Math.PI + Math.sin(t * 1.7) * 0.05); put(g, 0, 0, K * 1.12, false, () => F.figure('ram', 'side', false, ourP())); g.restore(); F.sunFrom('right')
  if (s2 > 0.4) { const u = ease(at(s2, 0.4, 1)); put(g, SEAT + 130, WATER + 78 + (1 - u) * 120 + bob, K, false, () => F.figure('lance', 'side', false, ourP())); F.sunFrom('right') }
  g.restore()
  g.strokeStyle = 'rgba(226,242,246,.65)'; g.lineWidth = 3; for (let i = 0; i < 2; i++) { const q = (t * 0.45 + i * 0.5) % 1; g.globalAlpha = (1 - q) * up; g.beginPath(); g.ellipse(SEAT, WATER + 24, 96 + q * 70, 14 + q * 14, 0, 0, TAU); g.stroke() } g.globalAlpha = 1
  S.splash(g, SEAT, WATER + 8, 120, s0, 3); CREW.forEach((c, i) => S.splash(g, EDGE + 90 + i * 34, WATER + 10, 62, s0 - c.late, 7 + i)); S.splash(g, SEAT + 120, WATER + 12, 110, s2, 21)
}
/** A knight who has heard that the gate is open. */
function knight(S: Stage, g: G, t: number) {
  if (t < T.ride - 0.9 || t > T.wet2 + 0.5) return
  const p = at(t, T.wet2 - 0.02, T.wet2 + 0.5), x = knightX(t), walks = t < T.open2 - 0.3 || t > T.go, d = p > 0 ? drop(EDGE + 6, p, 96) : { x, y: 0 }
  if (!p) S.shadow(g, d.x, 6, 58)
  g.save(); g.translate(d.x, d.y + 6 - (walks && !p ? Math.abs(Math.sin(t * 7)) * 4 : 0)); g.rotate(p * 0.55); put(g, 0, 0, K, false, () => F.figure('lance', 'side', false, ourP())); g.restore(); F.sunFrom('right')
}
