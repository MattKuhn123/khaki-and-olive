// The forest's losing film: one tree for a ram. Our sapper fells it, to general satisfaction (2.8 s). It leans on the
// next one, and that one on the next, away out of the picture; then along behind, from right to left, all the way round
// the clearing, while our men turn to watch them go by; and back in from the left (9), on top of them. The knight,
// who had stood a little apart, is not touched at all. There is one small tree left (11.9). (How films are played: ui/loss-film.ts.)
import * as F from '../../render/figures'
import { put, rng, type G } from '../../ui/scene-paint'
import { at, ease, K, ourP, TAU, type Act, type Stage } from '../../ui/loss-stage'
import { poly } from './title-scene'

const FLAT = 1.47, TALL = 300
/** A tree of the ring: where it stands, how big, when it starts to go and how long that takes, which way (1 = right). */
interface Tree { x: number; y: number; k: number; t: number; secs: number; way: 1 | -1; seed: number }
const row = (n: number, x: number, step: number, y: number, k: number, t: number, every: number, seed: number): Tree[] =>
  Array.from({ length: n }, (_, i) => ({ x: x + step * i, y: y + ((i * 7) % 3) * 3 * k, k: k * (1 + ((i * 5) % 4) * 0.04), t: t + every * i, secs: 0.95, way: step > 0 ? 1 : -1, seed: seed + i }))
const CUT: Tree = { x: 74, y: 0, k: 1, t: 2.8, secs: 1.5, way: 1, seed: 1 }
const AWAY = row(4, 240, 165, 0, 1, 3.85, 0.5, 2), BEHIND = row(13, 640, -100, -74, 0.5, 5.9, 0.27, 10), BACK = row(3, -566, 168, 0, 1, 9, 0.5, 30)
const LAST = BACK[2], DOWN = LAST.t + LAST.secs, SMALL = { x: 84, y: 66, t: 11.9, hit: 12.8 }
const CHOPS = [0.7, 1.3, 1.9, 2.5]
/** Where the falling has got to, for our men to look at. */
const front = (t: number) => (t < BEHIND[0].t ? 900 : t < BACK[0].t ? 640 - ((t - BEHIND[0].t) / 0.27) * 100 : -900)
const MEN: { x: number; y: number; kind: F.FigKind; tip: number }[] = [{ x: -176, y: 4, kind: 'pike', tip: -0.12 }, { x: -96, y: 8, kind: 'bow', tip: 0.16 }, { x: 8, y: 4, kind: 'pick', tip: 0.24 }]
const KNIGHT = { x: 192, y: 78 }

export const TREES: Act = {
  look: { far: '#7f9760', near: '#26331b', stone: '#38452a', dust: '186,196,146' },
  still: 1.6,
  cues: [
    ...CHOPS.map((t): [number, string, number, number] => [t, 'thud', 0.6, 30]), [CUT.t, 'cart', 0.9, 44], [CUT.t + CUT.secs, 'thud', 1.1, 60],
    ...AWAY.map((r, i): [number, string, number, number] => [r.t + r.secs, 'thud', 1 - i * 0.2, 60]), ...BEHIND.map((r): [number, string, number, number] => [r.t + r.secs, 'thud', 0.4, 40]),
    ...BACK.map((r, i): [number, string, number, number] => [r.t + r.secs, 'thud', 0.8 + i * 0.25, 60]), [LAST.t, 'whoosh', 0.8, 60], [SMALL.t, 'cart', 0.4, 30], [SMALL.hit, 'parry', 0.6, 30], [SMALL.hit + 1, 'thud', 0.8, 44],
  ],
  cam: [
    [0, 20, 820, 20, 470], [2.8, 20, 820, 20, 470], [4.6, 60, 940, 60, 520], [5.9, 40, 1000, 80, 560], [9, -110, 1000, -130, 560], [10.2, -130, 960, -110, 520],
    [DOWN + 0.4, -20, 900, 10, 490], [12.3, 60, 820, 90, 450], [16, 90, 760, 175, 460],
  ],
  jolts: [[CUT.t + CUT.secs, 0.35, 6], [AWAY[0].t + 0.95, 0.3, 5], [BACK[1].t + 0.95, 0.3, 5], [DOWN, 0.5, 11], [SMALL.hit + 1, 0.25, 5]],
  flashes: [],
  ground(S, g) {
    const C = S.ground, R = rng(17), far = g.createLinearGradient(0, -110, 0, 210); far.addColorStop(0, C.far); far.addColorStop(0.45, '#4c6236'); far.addColorStop(1, C.near); g.fillStyle = far; g.fillRect(-800, -104, 1700, 460)
    for (let i = 0; i < 260; i++) { const f = R(), x = -790 + R() * 1680, y = -92 + f * f * 420, s = 5 + (y + 100) / 14; g.strokeStyle = R() < 0.5 ? 'rgba(24,40,18,.5)' : 'rgba(150,180,96,.4)'; g.lineWidth = 1 + s / 9; g.beginPath(); g.moveTo(x - s * 0.5, y - s); g.lineTo(x, y); g.lineTo(x + s * 0.4, y - s * 1.1); g.stroke() }
    for (let i = 0; i < 26; i++) { const x = -780 + R() * 1660, y = 110 + R() * 200; g.fillStyle = C.stone; g.beginPath(); g.ellipse(x, y, 9 + R() * 12, 4 + R() * 4, 0, 0, TAU); g.fill() }
  },
  stage(S, g, t) {
    for (const r of BEHIND) tree(S, g, r, t)
    // the more of them lie down, the more of the day comes in
    const sun = 0.3 * at(t, BEHIND[0].t, DOWN); if (sun > 0) { const l = g.createLinearGradient(0, -420, 0, 120); l.addColorStop(0, `rgba(255,248,196,${sun})`); l.addColorStop(1, 'rgba(255,240,170,0)'); g.fillStyle = l; g.fillRect(-900, -600, 1900, 720) }
    for (const r of AWAY) tree(S, g, r, t)
    stump(g, CUT.x, CUT.y); tree(S, g, CUT, t, true)
    const chop = CHOPS.reduce((n, c) => Math.max(n, 1 - Math.abs(t - c) / 0.22), 0)
    for (const c of CHOPS) if (t > c && t < c + 0.8) S.chips(g, CUT.x - 10, -34, t - c, 7, 190, '#e2b878', Math.round(c * 10))
    const seen = front(t), under = at(t, DOWN - 0.14, DOWN)
    for (const m of MEN) {
      const cheer = m.kind !== 'pick' && t > 4.4 && t < 5.4 ? Math.abs(Math.sin(t * 9)) * 9 : 0, y = m.y + under * 34 - cheer
      if (!under) S.shadow(g, m.x, m.y)
      g.save(); g.translate(m.x, y); g.rotate(m.tip * under + (m.kind === 'pick' ? chop * 0.26 : 0)); put(g, 0, 0, K, t > 5 && seen < m.x, () => F.figure(m.kind, 'side', false, ourP())); g.restore(); F.sunFrom('right')
    }
    for (const r of BACK) tree(S, g, r, t)
    // leaves and needles, a long time coming down
    const R = rng(5); if (t > DOWN) for (let i = 0; i < 44; i++) { const p = (t - DOWN) / (1.6 + R() * 2.6), x = -330 + R() * 420, h = 90 + R() * 150, w = R() * TAU; if (p >= 1) continue; const y = 20 - h * Math.sin(Math.min(1, 0.25 + p * 0.75) * Math.PI); g.fillStyle = i % 3 ? '#7fa04a' : '#3f5a2a'; g.beginPath(); g.ellipse(x + Math.sin(t * 2.4 + w) * 16, y, 5, 2.2, Math.sin(t * 3 + w), 0, TAU); g.fill() }
    knight(S, g, t, seen)
  },
}

/** One fir: standing, on its way down, or lying where it fell. `cut`: it leaves its foot behind. */
function tree(S: Stage, g: G, r: Tree, t: number, cut = false) {
  const p = at(t, r.t, r.t + r.secs), s = t - r.t - r.secs, bounce = s > 0 && s < 0.4 ? Math.sin((s / 0.4) * Math.PI) * 0.05 : 0, a = r.way * (FLAT * p ** 2.3 - bounce)
  if (p === 0) S.shadow(g, r.x, r.y, 46 * r.k)
  g.save(); g.translate(r.x, r.y); g.scale(r.k, r.k)
  if (!cut && p > 0) poly(g, [[-34, 4], [-22, -10 * p], [-6, -4], [8, -13 * p], [26, -6], [36, 5]], '#3b2c1a') // the earth its roots tore up
  g.rotate(a); fir(g, r.seed, cut ? -26 : 0); g.restore()
  if (s > 0) for (let i = 0; i < 3; i++) S.puff(g, r.x + r.way * TALL * r.k * (0.35 + i * 0.28), r.y + 4, 46 * r.k, s / 0.9, r.seed * 5 + i)
}
/** The fir itself, its foot at 0,0 (or cut off at y = from). */
function fir(g: G, seed: number, from: number) {
  const R = rng(seed + 60), ink = '#142012', dark = '#2b4524', mid = '#3f6231', lit = '#6d8f45', n = 5
  poly(g, [[-13, from], [-8, -96], [8, -96], [13, from]], ink); poly(g, [[-9.6, from - 1], [-6, -96], [6, -96], [9.6, from - 1]], '#5c4128'); poly(g, [[3, from - 1], [2, -96], [6, -96], [9.6, from - 1]], '#8c6840')
  for (const pass of [0, 1]) for (let i = 0; i < n; i++) {
    const y = -52 - i * 45, w = 66 - i * 11 + R() * 5, h = 84 - i * 3, o = pass ? 0 : 4
    if (!pass) { poly(g, [[-w - o, y + o + 5], [-w * 0.42, y - h * 0.42], [0, y - h - o], [w * 0.42, y - h * 0.42], [w + o, y + o + 5], [w * 0.45, y + o + 1], [0, y + o + 10], [-w * 0.45, y + o + 1]], ink); continue }
    poly(g, [[-w, y + 4], [-w * 0.38, y - h * 0.42], [0, y - h], [w * 0.38, y - h * 0.42], [w, y + 4], [w * 0.45, y], [0, y + 9], [-w * 0.45, y]], i % 2 ? mid : dark)
    poly(g, [[0, y - h], [w * 0.38, y - h * 0.42], [w, y + 4], [w * 0.5, y - 1], [w * 0.2, y - h * 0.36]], i % 2 ? lit : mid)
  }
}
function stump(g: G, x: number, y: number) {
  poly(g, [[x - 22, y + 5], [x - 13, y - 27], [x + 13, y - 27], [x + 22, y + 5]], '#1c140c'); poly(g, [[x - 17, y + 3], [x - 10, y - 25], [x + 10, y - 25], [x + 17, y + 3]], '#6a4b2d')
  g.fillStyle = '#e2b878'; g.beginPath(); g.ellipse(x, y - 26, 10.5, 3.6, 0, 0, TAU); g.fill()
}
/** The knight, in the one clear place there is; and the one small tree. */
function knight(S: Stage, g: G, t: number, seen: number) {
  const hit = SMALL.hit, over = at(t, hit + 0.35, hit + 1) ** 2 * 1.5, { x, y } = KNIGHT, tilt = ease(at(t, SMALL.t, hit)) * 0.66 + at(t, hit + 0.6, hit + 1.05) ** 2 * 0.8
  S.shadow(g, x, y, 58); g.save(); g.translate(x + 42 * Math.min(1, over), y); g.rotate(over); g.translate(-42 * Math.min(1, over), 0); put(g, 0, 0, K, t > 5 && seen < x && t < 11.2, () => F.figure('lance', 'side', false, ourP())); g.restore(); F.sunFrom('right')
  S.shadow(g, SMALL.x, SMALL.y + 18, 20); g.save(); g.translate(SMALL.x, SMALL.y + 18); g.rotate(tilt); g.scale(0.5, 0.5); fir(g, 77, 0); g.restore()
  const s = t - hit; if (s > 0 && s < 0.4) S.sparks(g, x - 46, y - 100, s / 0.4)
  if (t > hit + 1) S.puff(g, x + 70, y + 4, 60, (t - hit - 1) / 0.9, 91)
}
