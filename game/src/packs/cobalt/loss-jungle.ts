// The glowing jungle's losing film: something with an appetite. The squad and its hover tank take up a good position in a
// soft pink clearing and open fire (3.2 s). The clearing notices (3.9), and closes (5.0). It chews. It swallows (8.3). It
// brings up a helmet and a bent gun (10.3), and then opens again, looking as nice as ever. The machine they were shooting at
// takes a step back. (How films are played: ui/loss-film.ts.)
import * as F from '../../render/figures'
import { foe, put, rng, type G } from '../../ui/scene-paint'
import { at, clamp, ease, K, mix, ourP, TAU, type Act, type Stage } from '../../ui/loss-stage'
import { fungus, glow } from './film-scenes'

const T = { set: 1.9, fire: 3.2, twitch: 3.9, close: 4.65, shut: 5.0, gulp: 8.2, burp: 10.3, open: 11.6, nice: 13 }
const C = { x: -70, y: 26, r: 214, flat: 0.27 }
const FOE = { x: 330, y: 20 }
const MEN: { dx: number; y: number; kind: F.FigKind }[] = [{ dx: -112, y: 14, kind: 'rifle' }, { dx: 88, y: 20, kind: 'rifle' }, { dx: -58, y: 40, kind: 'mg' }]

export const JUNGLE: Act = {
  look: { far: '#4a3a78', near: '#1c1238', stone: '#120b28', dust: '196,150,230' },
  still: 3.0,
  cues: [
    [0.2, 'engine', 0.6, 44], [T.fire, 'cannon', 1.1, 60], [T.fire + 0.35, 'boom', 0.5, 50], [T.twitch, 'whoosh', 0.3, 40], [T.close, 'whoosh', 1, 50], [T.shut, 'boom', 0.8, 50],
    [5.7, 'boom', 0.3, 30], [6.35, 'spark', 0.7, 44], [7.0, 'boom', 0.3, 30], [7.6, 'spark', 0.6, 44], [T.gulp + 0.5, 'whoosh', 0.7, 40], [T.burp, 'boom', 0.55, 40], [T.burp + 0.05, 'whoosh', 0.9, 60], [11.25, 'spark', 0.6, 44], [T.open, 'whoosh', 0.35, 40],
  ],
  cam: [
    [0, -120, 760, -170, 470], [1.6, -60, 760, -110, 460], [2.9, 20, 860, -40, 470], [4.2, -20, 800, -70, 460], [5.2, -50, 760, -80, 450], [8.0, -60, 660, -80, 420], [9.8, -10, 760, -50, 460], [11.4, 30, 800, 40, 480], [13, 0, 800, -20, 470], [15.2, -10, 740, -50, 450],
  ],
  jolts: [[T.fire, 0.35, 5], [T.shut, 0.4, 9], [5.7, 0.2, 3], [6.35, 0.2, 3], [7.0, 0.2, 3], [7.6, 0.2, 3], [T.burp, 0.4, 6]],
  flashes: [[T.fire, 0.14, 0.25]],
  above: 260,
  ground(_S, g) {
    const R = rng(31), q = g.createLinearGradient(0, -110, 0, 240); q.addColorStop(0, '#33407a'); q.addColorStop(0.3, '#2c2358'); q.addColorStop(1, '#120b28')
    g.fillStyle = q; g.beginPath(); g.moveTo(-800, 360); g.lineTo(-800, -98); for (let x = -800; x <= 900; x += 50) g.lineTo(x, -100 - R() * 8); g.lineTo(900, 360); g.fill()
    // glowing pools and moss
    for (const [x, y, w] of [[-520, -40, 120], [160, -66, 90], [520, 60, 170], [-420, 130, 150], [180, 150, 130]]) { glow(g, x, y, w * 1.2, '70,255,220', 0.22); g.fillStyle = '#1fa8a4'; g.beginPath(); g.ellipse(x, y, w, w * 0.17, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(190,255,240,.6)'; g.lineWidth = 2; g.stroke() }
    for (let i = 0; i < 130; i++) { const x = -800 + R() * 1700, y = -80 + R() * 380; g.fillStyle = R() < 0.4 ? 'rgba(120,255,225,.5)' : R() < 0.6 ? 'rgba(255,150,220,.4)' : 'rgba(10,6,26,.5)'; g.beginPath(); g.ellipse(x, y, 2 + R() * 7, 1.4 + R() * 2, 0, 0, TAU); g.fill() }
    for (const [x, y, h, a, lean, n] of [[-560, -58, 220, 0, 0.05, 3], [-392, -70, 130, 1, -0.06, 4], [470, -56, 240, 1, -0.05, 6], [590, -30, 170, 0, 0.08, 7], [205, -84, 100, 0, 0.05, 8]] as const) fungus(g, x, y, h, a ? '#a03a92' : '#1f8f94', '#4a3a78', a ? '255,150,220' : '110,255,225', lean, true, n)
    // the ledge the machine stands behind
    g.fillStyle = '#1a1036'; g.beginPath(); g.ellipse(FOE.x + 30, FOE.y + 12, 120, 20, 0, 0, TAU); g.fill()
  },
  stage(S, g, t) {
    // c: how far shut it is
    const c = t < T.close ? 0.05 * Math.abs(Math.sin((t - T.twitch) * 13)) * (t > T.twitch ? 1 : 0) + 0.06 * ease(at(t, T.twitch, T.close)) : t < T.open ? at(t, T.close, T.shut) ** 1.8 : 1 - ease(at(t, T.open, T.nice))
    machine(g, t)
    const chew = t > T.shut && t < T.gulp ? Math.sin((t - 5.35) * 9.7) : 0, gulp = Math.sin(Math.PI * at(t, T.gulp, T.gulp + 1.1)), pout = t > T.burp - 0.9 && t < T.burp + 0.5 ? Math.sin(Math.PI * at(t, T.burp - 0.9, T.burp)) : 0
    const wide = 1 + 0.07 * chew - 0.1 * gulp + 0.12 * pout, tall = 1 - 0.06 * chew + 0.12 * gulp - 0.12 * pout, gape = t > T.burp ? 0.17 * (1 - at(t, T.burp + 0.25, T.burp + 0.8)) : 0
    g.save(); g.translate(C.x, C.y); g.scale(wide, tall); g.translate(-C.x, -C.y)
    leaves(g)
    const k = c > 0.5 ? c - gape : c
    petals(g, k, false); throat(g, k, t)
    if (t < T.shut + 0.1) squad(S, g, t)
    petals(g, k, true, t)
    g.restore()
    lure(g, t, k, wide, tall)
    shot(S, g, t)
    if (t > T.shut) S.puff(g, C.x, C.y, 120, at(t, T.shut, T.shut + 1), 12)
    spat(S, g, t)
    motes(g, t)
  },
}

const N = 9
/** Its petals: flat round the middle like a clearing (c = 0), or shut in a bud (c = 1). front: the near ones. */
function petals(g: G, c: number, front: boolean, t = 0) {
  const e = clamp(c), all = Array.from({ length: N }, (_, i) => i / N * TAU + 0.17).filter(a => Math.sin(a) > 0 === front).sort((a, b) => Math.sin(a) - Math.sin(b))
  for (const a of all) {
    const ca = Math.cos(a), sa = Math.sin(a), up = Math.sin(e * Math.PI / 2)
    const base = { x: C.x + ca * 44, y: C.y + sa * 12 }, tip = { x: C.x + ca * mix(C.r, 13, e), y: C.y + sa * C.r * C.flat * (1 - e) - 216 * up - 60 * Math.sin(e * Math.PI) }
    const mid = { x: C.x + ca * mix(C.r * 0.6, 128, e), y: C.y + sa * mix(C.r * C.flat * 0.6, 22, e) - 92 * up }
    const w = 74, px = mix(-sa * w, w * 0.62 * (Math.abs(ca) > 0.75 ? 0.5 : 1), e), py = mix(ca * w * C.flat * 1.5, 12, e)
    const q = g.createLinearGradient(base.x, base.y, tip.x, tip.y); q.addColorStop(0, e > 0.5 ? '#7c2a78' : '#ff9ed2'); q.addColorStop(0.6, e > 0.5 ? '#c24a9c' : '#e667ae'); q.addColorStop(1, e > 0.5 ? '#ff9ed2' : '#a63a8e')
    g.fillStyle = q; g.strokeStyle = '#2a0f34'; g.lineWidth = 4; g.lineJoin = 'round'
    g.beginPath(); g.moveTo(base.x - px * 0.3, base.y - py * 0.3); g.quadraticCurveTo(mid.x - px, mid.y - py, tip.x, tip.y); g.quadraticCurveTo(mid.x + px, mid.y + py, base.x + px * 0.3, base.y + py * 0.3); g.closePath(); g.fill(); g.stroke()
    g.strokeStyle = 'rgba(255,214,238,.45)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(base.x, base.y); g.quadraticCurveTo(mid.x, mid.y, mix(mid.x, tip.x, 0.8), mix(mid.y, tip.y, 0.8)); g.stroke()
    for (let i = 1; i < 4; i++) { const f = i / 4, x = mix(mix(base.x, mid.x, f), mix(mid.x, tip.x, f), f), y = mix(mix(base.y, mid.y, f), mix(mid.y, tip.y, f), f); g.fillStyle = 'rgba(255,240,180,.8)'; g.beginPath(); g.ellipse(x + px * 0.28 * (i % 2 ? 1 : -1), y + py * 0.28 * (i % 2 ? 1 : -1), 4, mix(2, 4, e), 0, 0, TAU); g.fill() }
  }
  // shut, it shows its teeth: where the petals meet
  if (front && c > 0.9) {
    const n = 7; g.fillStyle = '#fff3d8'; g.strokeStyle = '#2a0f34'; g.lineWidth = 2.4
    for (let i = 0; i < n; i++) { const x = C.x + Math.sin(i * 2.1) * 9, y = C.y - 196 + i * 24, s = i % 2 ? 1 : -1; g.beginPath(); g.moveTo(x - 9 * s, y - 8); g.lineTo(x + 13 * s, y); g.lineTo(x - 9 * s, y + 8); g.closePath(); g.fill(); g.stroke() }
    // and whoever is in there shows too: a fist, a boot
    if (t < T.gulp) for (const [when, dx, dy] of [[5.5, -62, -96], [6.2, 64, -120], [6.9, -62, -66], [7.45, 66, -84]]) { const p = Math.sin(Math.PI * at(t, when, when + 0.5)); if (p > 0) { g.fillStyle = '#d963aa'; g.strokeStyle = '#2a0f34'; g.lineWidth = 3.5; g.beginPath(); g.ellipse(C.x + dx + Math.sign(dx) * 10 * p, C.y + dy, 26 * p, 24 * p, 0, dx < 0 ? Math.PI * 0.5 : -Math.PI * 0.5, dx < 0 ? Math.PI * 1.5 : Math.PI * 0.5); g.fill(); g.stroke() } }
  }
}
function throat(g: G, c: number, t: number) {
  if (c > 0.6) return
  glow(g, C.x, C.y, 120, '255,190,230', 0.35 + 0.1 * Math.sin(t * 2.4))
  const q = g.createRadialGradient(C.x, C.y, 4, C.x, C.y, 78); q.addColorStop(0, t > T.open ? '#5c1450' : '#ffd9ec'); q.addColorStop(1, '#f07fbe'); g.fillStyle = q; g.beginPath(); g.ellipse(C.x, C.y, 78, 20, 0, 0, TAU); g.fill()
}
/** Broad dark leaves under it all. */
function leaves(g: G) {
  g.fillStyle = 'rgba(8,4,22,.5)'; g.beginPath(); g.ellipse(C.x, C.y + 8, C.r * 1.12, C.r * 0.31, 0, 0, TAU); g.fill()
  for (let i = 0; i < 11; i++) { const a = i / 11 * TAU, x = C.x + Math.cos(a) * 190, y = C.y + 4 + Math.sin(a) * 52; g.save(); g.translate(x, y); g.rotate(Math.atan2(Math.sin(a) * 0.3, Math.cos(a))); g.fillStyle = i % 2 ? '#1c6a6a' : '#185a62'; g.strokeStyle = '#081c2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(-70, 0); g.quadraticCurveTo(0, -24, 72, 0); g.quadraticCurveTo(0, 24, -70, 0); g.fill(); g.stroke(); g.restore() }
}
/** The light it hangs out over the clearing, on a long stalk from behind. */
function lure(g: G, t: number, c: number, wide: number, tall: number) {
  const bx = C.x - 196 * wide, by = C.y + 2, sway = Math.sin(t * 1.5) * 6, d = ease(clamp(c)), x = mix(C.x - 40, C.x - 168, d) + sway, y = mix(-196, -150, d) * tall + 20
  g.lineCap = 'round'; for (const [w, col] of [[11, '#081c2a'], [6.5, '#2f8f8a']] as const) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(bx, by); g.bezierCurveTo(bx - 30, by - 180, x - 90, y - 90, x, y - 14); g.stroke() }
  const on = 0.75 + 0.25 * Math.sin(t * 3); glow(g, x, y, 74, '255,236,150', 0.7 * on); g.fillStyle = '#fff2ae'; g.strokeStyle = '#6a4a14'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, 12, 15, 0, 0, TAU); g.fill(); g.stroke()
}

/** How far the squad has come in from the left. */
const walk = (t: number) => -430 * (1 - ease(at(t, 0, T.set)))
function squad(S: Stage, g: G, t: number) {
  const x = C.x + walk(t), alarm = t > T.twitch + 0.15, kick = t < T.fire ? 0 : 2.4 * (1 - at(t, T.fire, T.fire + 0.5)), sag = t > T.close ? 14 * at(t, T.close, T.shut) : 0
  S.shadow(g, x + 10, C.y - 12, 84)
  S.tank(g, x + 10 - kick * 3, C.y - 16 + sag, 0.05, mix(0.5, -0.02, ease(at(t, 1.8, 2.6))), kick)
  if (t >= T.fire && t < T.fire + 0.18) glow(g, x + 128, C.y - 66, 66 * (1 - at(t, T.fire, T.fire + 0.18) * 0.5), '190,240,255', 1)
  // when it stirs they look at each other, and at their feet
  MEN.forEach((m, i) => S.man(g, x + m.dx * mix(1, 0.4, at(t, T.close, T.shut)), m.y + sag, m.kind, alarm && i !== 1 ? i === 0 : alarm, alarm && i === 2 ? 'front' : 'side'))
}
function shot(S: Stage, g: G, t: number) {
  if (t >= T.fire && t < T.fire + 0.35) { const p = at(t, T.fire, T.fire + 0.35), x = mix(70, 640, p), y = mix(-42, -110, p); g.lineCap = 'round'; g.strokeStyle = 'rgba(140,230,255,.95)'; g.lineWidth = 7; g.beginPath(); g.moveTo(x - 60, y + 7); g.lineTo(x, y); g.stroke(); glow(g, x, y, 30, '150,235,255', 0.8) }
}
/** The machine they were after: shoots back once, watches, and in the end moves off a little. */
function machine(g: G, t: number) {
  const x = FOE.x + 46 * ease(at(t, 12.6, 13.3)) + 40 * ease(at(t, 13.7, 14.4)), y = FOE.y + 6
  g.fillStyle = 'rgba(8,4,22,.5)'; g.beginPath(); g.ellipse(x - 6, y + 1, 29, 7, 0, 0, TAU); g.fill()
  put(g, x, y, K, true, () => foe('rifle')); F.sunFrom('right')
  if (t > 2.3 && t < 2.5) { const p = at(t, 2.3, 2.5), sx = mix(FOE.x - 50, -330, p); g.strokeStyle = 'rgba(255,90,72,.95)'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(sx + 54, -34 - 12 * p); g.lineTo(sx, -36 - 14 * p); g.stroke() }
}
/** Not everything agreed with it. */
function spat(S: Stage, g: G, t: number) {
  if (t < T.burp) return
  const P = ourP(), top = { x: C.x, y: C.y - 210 }
  // a cloud of spores
  const b = at(t, T.burp, T.burp + 1.8); if (b < 1) { const R = rng(8); for (let i = 0; i < 26; i++) { const a = -Math.PI * (0.12 + R() * 0.76), d = (30 + R() * 150) * (1 - (1 - b) ** 3); g.fillStyle = `rgba(${R() < 0.5 ? '176,255,150' : '255,226,150'},${0.55 * (1 - b)})`; g.beginPath(); g.arc(top.x + Math.cos(a) * d, top.y + Math.sin(a) * d * 0.8, 8 + R() * 20 * (0.5 + b), 0, TAU); g.fill() } }
  ;([[FOE.x - 62, 40, 190, 0.95, 'hat', 0.15], [150, 66, 230, 1.1, 'gun', 0.35], [-300, 52, 170, 1.05, 'hat', 2.9], [200, 92, 130, 1.25, 'pack', 0.1]] as const).forEach(([x1, y1, up, air, what, rest], i) => {
    const q = at(t, T.burp + i * 0.05, T.burp + i * 0.05 + air), x = mix(top.x, x1, q), y = mix(top.y, y1, q) - 4 * up * q * (1 - q) * 0.6
    if (q >= 1) S.shadow(g, x, y + 3, 11)
    if (what === 'gun') { // what the tank had for a gun
      g.save(); g.translate(x, y); g.rotate(q < 1 ? q * 12 : rest); g.lineCap = 'round'; g.lineJoin = 'round'; for (const [w, c] of [[17, '#1b2530'], [11, '#a9b8c4']] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-44, 0); g.lineTo(-6, -2); g.quadraticCurveTo(14, -4, 16, -34); g.stroke() } g.restore()
    } else put(g, x, y, K, false, () => (what === 'hat' ? F.drawHelmet(P) : F.drawChunkShape('arm', 'rifle', P)), q < 1 ? q * 14 : rest)
    F.sunFrom('right')
  })
}
function motes(g: G, t: number) { const R = rng(19); for (let i = 0; i < 34; i++) { const x = -560 + R() * 1120 + Math.sin(t * 0.7 + i) * 16, y = 180 - ((R() * 520 + t * (8 + R() * 14)) % 520), pink = R() < 0.4; g.fillStyle = pink ? 'rgba(255,170,225,.8)' : 'rgba(150,255,230,.8)'; g.beginPath(); g.arc(x, y, 1.4 + R() * 2, 0, TAU); g.fill() } }
