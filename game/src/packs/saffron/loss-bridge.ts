// The mountains' losing film: Sir Bors goes first. A rope bridge over a very deep gorge, and one very heavy knight, sent
// ahead to see if it holds. It holds. It also sags, further with every step, and the men behind him slide down after
// him into the middle. He climbs out on the far side (7.6) and the bridge, relieved, goes straight again, all at once.
// The men leave upward. For a while there is only Sir Bors, looking up. They come down where they started, head first
// (10.4 to 11.3). He is a kind man, so he turns round and starts back to help (13). (How films are played: ui/loss-film.ts.)
import * as F from '../../render/figures'
import { put, rng, type G } from '../../ui/scene-paint'
import { at, clamp, ease, K, mix, ourP, TAU, type Act, type Stage } from '../../ui/loss-stage'
import { poly } from './title-scene'

const L = -236, E = 236, DEEP = 92, T = { on: 2.1, mid: 4.7, off: 7.6, fling: 7.72, look: 8.7, turn: 12.2, back: 13 }
const span = (x: number) => clamp((x - L) / (E - L)), bow = (x: number) => 4 * span(x) * (1 - span(x))
/** Where Sir Bors is. */
const bors = (t: number) => (t < T.on ? mix(-330, L, at(t, 0.8, T.on)) : t < T.mid ? mix(L, 0, at(t, T.on, T.mid)) : t < T.off ? mix(0, E + 6, at(t, T.mid, T.off) ** 1.15) : t < T.back ? mix(E + 6, 330, ease(at(t, T.off, T.off + 0.8))) : mix(330, E - 60, at(t, T.back, 15)))
/** The lowest point of the bridge: under him on the way out; then the men in the middle hold it there. */
const low = (t: number) => { const b = bors(t); return t > T.back ? E - 60 : b < 0 ? Math.max(b, L + 26) : b * 0.42 }
/** How far down the bridge hangs at x. */
function sag(x: number, t: number): number {
  const own = 20 * bow(x); if (x <= L || x >= E) return 0
  if (t >= T.fling && t < T.back) { const s = t - T.fling; return own - 74 * Math.exp(-1.7 * s) * Math.sin(s * 13 + 0.2) * bow(x) }
  const l = low(t), load = t > T.back ? 0.55 * ease(at(bors(t), E, E - 60) || at(E - bors(t), 0, 60)) : ease(at(t, T.on, T.mid)) * (1 - 0.35 * at(t, T.off - 0.5, T.off)) * (1 - at(t, T.off + 0.02, T.fling + 0.05) * 0.9)
  return own + DEEP * load * (x < l ? (x - L) / (l - L) : (E - x) / (E - l)) ** 0.92
}
/** The three behind him: how far back they start, where in the air and in the snow they end up. */
const MEN: { kind: F.FigKind; gap: number; up: number; land: number; x: number; turns: number }[] = [
  { kind: 'sword', gap: 96, up: 640, land: 10.4, x: -306, turns: 2.5 }, { kind: 'pike', gap: 160, up: 740, land: 10.85, x: -384, turns: -1.5 }, { kind: 'bow', gap: 226, up: 840, land: 11.3, x: -462, turns: 3.5 },
]
/** Where man i walks, or slides, until the bridge lets go. */
const walk = (i: number, t: number) => { const m = MEN[i], packed = 46 + i * 25, b = Math.min(bors(t), low(t) + 46); return Math.min(b - mix(m.gap, packed, ease(at(t, T.mid - 1.2, T.mid + 1.1))), b - packed) }

export const BRIDGE: Act = {
  look: { far: '#d9d4ea', near: '#8f93c0', stone: '#5a5a80', dust: '240,238,250' },
  still: 4.4,
  cues: [
    [T.on, 'cart', 0.5, 30], [3.3, 'cart', 0.7, 34], [T.mid, 'cart', 0.9, 40], [5.9, 'parry', 0.35, 26], [T.off, 'thud', 0.6, 34], [T.fling, 'whoosh', 1.1, 70], [T.fling + 0.1, 'bow', 1, 60],
    ...MEN.map((m, i): [number, string, number, number] => [m.land, 'thud', 0.8 + i * 0.1, 46]), [T.back + 0.5, 'cart', 0.8, 40],
  ],
  cam: [
    [0, -150, 760, -190, 450], [T.on, -120, 780, -170, 450], [T.mid, 0, 900, 0, 520], [T.off, 80, 900, 120, 520], [9.2, 120, 780, 210, 440], [10.2, -40, 1060, -300, 520], [11.6, -110, 1060, -370, 480], [12.4, -60, 1080, -120, 700], [16, 0, 1020, 40, 720],
  ],
  jolts: [[T.fling, 0.4, 7], [MEN[0].land, 0.2, 4], [MEN[1].land, 0.2, 4], [MEN[2].land, 0.25, 5]],
  flashes: [],
  ground(_S, g) {
    const R = rng(23), deep = g.createLinearGradient(0, -104, 0, 330); deep.addColorStop(0, '#b9b2d6'); deep.addColorStop(0.4, '#6f6d9e'); deep.addColorStop(1, '#2b2c55'); g.fillStyle = deep; g.fillRect(-800, -104, 1700, 460)
    // the far wall of the gorge: its snowy lip, slabs of rock under it, then mist going down
    g.fillStyle = '#d3cde6'; g.fillRect(-800, -104, 1700, 30)
    for (let i = 0, x = -330; x < 330; i++) { const w = 60 + R() * 90, y = -84 + R() * 14, d = 90 + R() * 120, m = x + w * (0.3 + R() * 0.4); poly(g, [[x, y], [x + w, y + 6], [x + w + 8, 340], [x - 6, 340]], '#6d6b9b'); poly(g, [[x, y], [m, y - 4], [m - 14, y + d * 0.5], [m + 8, y + d], [x + 10, y + d * 1.5], [x - 4, y + d * 0.7]], '#8a86b0'); poly(g, [[x - 8, y - 10], [x + w + 8, y - 8], [x + w * 0.8, y + 14], [m, y + 5], [x + w * 0.2, y + 18]], '#e6e0f0'); x += w }
    const mist = g.createLinearGradient(0, 40, 0, 330); mist.addColorStop(0, 'rgba(206,202,232,0)'); mist.addColorStop(1, 'rgba(206,202,232,.92)'); g.fillStyle = mist; g.fillRect(-800, 40, 1700, 310)
    // the two sides: snow on top, rock below
    for (const d of [-1, 1]) {
      const e = d < 0 ? L : E, X = (k: number) => e + d * k
      poly(g, [[X(-2), -4], [X(8), 60], [X(-8), 130], [X(16), 210], [X(4), 350], [d < 0 ? -800 : 900, 350], [d < 0 ? -800 : 900, -4]], '#4a4a72')
      for (let i = 0; i < 16; i++) { const y = 26 + R() * 300, x = X(18 + R() * 300), w = 20 + R() * 46; poly(g, [[x - w, y], [x + w * 0.6, y - 12], [x + w, y + 14], [x - w * 0.5, y + 24]], R() < 0.5 ? '#5b5a86' : '#3d3d64') }
      const s = g.createLinearGradient(0, -104, 0, 60); s.addColorStop(0, '#d3cde6'); s.addColorStop(1, '#f1edf8')
      poly(g, [[X(-6), 4], [X(4), 26], [X(40), 18], [X(90), 40], [X(150), 26], [X(240), 48], [X(330), 30], [d < 0 ? -800 : 900, 50], [d < 0 ? -800 : 900, -104], [X(46), -100], [X(20), -50]], '#e6e0f0'); g.fillStyle = s; g.globalAlpha = 0.6; g.fillRect(d < 0 ? -800 : e + 30, -104, d < 0 ? 800 + e - 30 : 900 - e - 30, 110); g.globalAlpha = 1
    }
    for (let i = 0; i < 40; i++) { const x = (i % 2 ? E + 40 : -790) + R() * 520, y = -86 + R() * 96; g.strokeStyle = 'rgba(140,140,190,.45)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 14, y - 4, x + 30, y); g.stroke() }
  },
  stage(S, g, t) {
    rail(g, t, -9, 0.75); deck(g, t)
    const flung = t >= T.fling
    MEN.forEach((m, i) => {
      if (flung) return
      const x = walk(i, t), step = x > -560 && t > 0.8 && t < T.mid - 0.6 ? Math.abs(Math.sin(t * 8 + i * 2)) * 3 : 0, y = x > L ? sag(x, t) : 0, lean = x > L ? clamp((sag(x + 8, t) - sag(x - 8, t)) / 40, -0.5, 0.5) : 0
      if (x <= L) S.shadow(g, x, y + 3); g.save(); g.translate(x, y + 3 - step); g.rotate(lean * (0.5 + 0.7 * at(t, T.mid - 1, T.mid + 0.6))); put(g, 0, 0, K, false, () => F.figure(m.kind, 'side', false, ourP())); g.restore(); F.sunFrom('right')
    })
    heavy(S, g, t)
    rail(g, t, 7, 1)
    for (const m of MEN) if (flung) lands(S, g, m, t)
    const R = rng(6); for (let i = 0; i < 46; i++) { const x = -640 + ((R() * 1500 + t * (12 + R() * 20)) % 1500), y = -520 + ((R() * 760 + t * (46 + R() * 40)) % 760); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(x, y, 1.6 + R() * 2.4, 0, TAU); g.fill() }
  },
}

/** Up, a long time gone, and down again into a drift: then only the legs show. */
function lands(S: Stage, g: G, m: (typeof MEN)[number], t: number) {
  const i = MEN.indexOf(m), x0 = walk(i, T.fling - 0.01), y0 = sag(x0, T.fling - 0.12), p = at(t, T.fling, m.land), s = t - m.land
  if (p < 1) { S.tumble(g, mix(x0, m.x, p), mix(y0, 0, p) - m.up * 4 * p * (1 - p) - 34, m.kind, m.turns * TAU * p); return }
  const kick = s > 0.7 ? Math.sin(t * 9 + i * 2) * 0.09 : 0
  g.save(); g.beginPath(); g.rect(m.x - 120, -400, 240, 414); g.clip(); g.translate(m.x, -50); g.rotate(Math.PI + kick); put(g, 0, 0, K, i % 2 === 0, () => F.figure(m.kind, 'side', false, ourP())); g.restore(); F.sunFrom('right')
  // the drift he went into, in front of him, and its shadow
  poly(g, [[m.x - 62, 16], [m.x - 44, -10], [m.x - 20, -26], [m.x + 4, -21], [m.x + 24, -27], [m.x + 46, -8], [m.x + 62, 16], [m.x + 34, 24], [m.x - 34, 24]], '#f4f0fa'); poly(g, [[m.x + 4, -21], [m.x + 24, -27], [m.x + 46, -8], [m.x + 62, 16], [m.x + 34, 24], [m.x + 10, 24], [m.x + 24, 6]], '#c9c5e2')
  S.puff(g, m.x, 0, 74, s / 1.1, 40 + i); S.chips(g, m.x, -10, s, 9, 210, '#ffffff', 60 + i)
}
/** Sir Bors: a good deal larger than anybody else, and packed for a long war. */
function heavy(S: Stage, g: G, t: number) {
  const x = bors(t), on = x > L && x < E, y = on ? sag(x, t) : 0, going = (t > 0.8 && t < T.off + 0.8) || t > T.back, back = t > T.turn, k = K * 1.32
  const lean = on ? clamp((sag(x + 14, t) - sag(x - 14, t)) / 34, -0.62, 0.62) : 0, up = !back && t > T.look && t < T.turn - 0.2 ? -0.1 : 0
  if (!on) S.shadow(g, x, 4, 74)
  g.save(); g.translate(x, y + 4 - (going ? Math.abs(Math.sin(t * 6)) * 4 : 0)); g.rotate(lean * 0.8 + up); g.scale(back ? -1 : 1, 1)
  put(g, 0, 0, k, false, () => F.figure('lance', 'side', false, ourP()))
  // his luggage: a chest, a barrel, a roll of blankets and the good pans
  const box = (a: number, b: number, w: number, h: number, c: string) => { g.fillStyle = c; g.strokeStyle = '#24140a'; g.lineWidth = 2.4; g.fillRect(a, b, w, h); g.strokeRect(a, b, w, h) }
  box(-66, -92, 40, 30, '#7a4d2a'); g.fillStyle = '#d9b44a'; g.fillRect(-66, -80, 40, 4); g.fillRect(-50, -84, 8, 11)
  g.fillStyle = '#a8703c'; g.strokeStyle = '#24140a'; g.beginPath(); g.ellipse(-46, -112, 25, 19, 0, 0, TAU); g.fill(); g.stroke(); g.strokeStyle = '#4a4a52'; g.lineWidth = 3; for (const d of [-9, 9]) { g.beginPath(); g.ellipse(-46 + d, -112, 5, 18, 0, 0, TAU); g.stroke() }
  g.fillStyle = '#e6d3a4'; g.strokeStyle = '#24140a'; g.lineWidth = 2.4; g.beginPath(); g.roundRect(-72, -147, 52, 17, 8); g.fill(); g.stroke(); g.fillStyle = '#b3261c'; for (const d of [-60, -36]) g.fillRect(d, -146, 5, 15)
  g.save(); g.translate(-64, -66); g.rotate(Math.sin(t * 6) * (going ? 0.25 : 0.03)); g.strokeStyle = '#24140a'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 12); g.stroke(); g.fillStyle = '#8d9096'; g.beginPath(); g.arc(0, 23, 12, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#c9ccd2'; g.beginPath(); g.arc(-3, 20, 5, 0, TAU); g.fill(); g.restore()
  g.restore(); F.sunFrom('right')
}
function deck(g: G, t: number) {
  const n = 27, w = (E - L) / n
  for (let i = 0; i < n; i++) { const x = L + (i + 0.5) * w, y = sag(x, t), a = Math.atan2(sag(x + 6, t) - sag(x - 6, t), 12); g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#24140a'; g.fillRect(-w * 0.44 - 1, -9, w * 0.88 + 2, 20); g.fillStyle = i % 3 ? '#8a5f36' : '#a87a48'; g.fillRect(-w * 0.44, -8, w * 0.88, 17); g.fillStyle = 'rgba(40,20,10,.4)'; g.fillRect(-w * 0.44, 5, w * 0.88, 4); g.restore() }
}
/** One hand rope with its hangers, between two posts. */
function rail(g: G, t: number, dy: number, o: number) {
  const H = 46, rope = (x: number) => sag(x, t) * 0.96 + dy - H + 13 * bow(x)
  g.globalAlpha = o; g.strokeStyle = '#6a5030'; g.lineWidth = 2; for (let x = L + 22; x < E; x += 29) { g.beginPath(); g.moveTo(x, rope(x)); g.lineTo(x, sag(x, t) + dy); g.stroke() }
  for (const [w, c] of [[6.5, '#2a1a0e'], [3.8, '#c9a56a']] as const) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(L - 12, dy - H - 8); for (let x = L; x <= E; x += 8) g.lineTo(x, rope(x)); g.lineTo(E + 12, dy - H - 8); g.stroke() }
  g.globalAlpha = 1
  for (const x of [L - 12, E + 12]) { g.fillStyle = '#2a1a0e'; g.fillRect(x - 8, dy - H - 26, 16, H + 32); g.fillStyle = '#8a5f36'; g.fillRect(x - 5.5, dy - H - 23.5, 11, H + 28); g.fillStyle = '#f4f0fa'; g.fillRect(x - 8, dy - H - 29, 16, 7) }
}
