// The colony city's losing film: the new shield. The dome goes up over the squad (1.7 s) and stops everything the machines
// have got. Splendid. So the man with the launcher fires back (3.9), and it turns out the dome stops that too. Round and
// round it goes. It goes off (6.6), all of it inside. The machine comes over to look in. The dome switches itself off
// (10.0), and the squad, burnt black, comes to bits one at a time. (How films are played: ui/loss-film.ts.)
import * as F from '../../render/figures'
import { LOOK } from './look'
import { foe, put, rng, type G } from '../../ui/scene-paint'
import { at, clamp, ease, K, mix, TAU, type Act, type Stage } from '../../ui/loss-stage'
import { dome as house, glow } from './film-scenes'

const T = { on: 1.7, shots: [2.3, 2.55, 2.8, 3.1], fire: 3.9, boom: 6.6, look: 7.4, off: 10.0, fall: [11.0, 11.6, 12.0, 13.4] }
const D = { x: -40, y: 22, rx: 236, ry: 214 }
const GEN = { x: -218, y: 40 }, FOES = [{ x: 352, y: 6 }, { x: 424, y: 26 }]
const MEN: { x: number; y: number; kind: F.FigKind }[] = [{ x: -146, y: 4, kind: 'rifle' }, { x: -84, y: 30, kind: 'mg' }, { x: 62, y: 28, kind: 'rifle' }, { x: -14, y: 8, kind: 'bazooka' }]

/** The way the rocket goes: from the launcher, wall to wall, a little faster each time. */
const PATH = (() => {
  const wall = (deg: number) => { const a = deg * Math.PI / 180; return { x: D.x + Math.cos(a) * (D.rx - 14), y: D.y - Math.sin(a) * (D.ry - 14) } }
  const pts = [{ x: MEN[3].x + 46, y: MEN[3].y - 54 }, ...[24, 157, 68, 14, 122, 171, 46, 104, 9, 139, 80, 30].map(wall)], out: { x: number; y: number; t: number }[] = []
  let t = T.fire
  pts.forEach((p, i) => { if (i) { const q = pts[i - 1]; t += Math.hypot(p.x - q.x, p.y - q.y) / (1050 + i * 90) } out.push({ ...p, t }) })
  const k = (T.boom - T.fire) / (t - T.fire); for (const p of out) p.t = T.fire + (p.t - T.fire) * k
  return out
})()

export const CITY: Act = {
  look: { far: '#454a6c', near: '#181a30', stone: '#0f1122', dust: '150,156,196' },
  still: 2.7,
  cues: [
    [0.6, 'charge', 0.5, 44], [T.on, 'shieldUp', 1, 60], ...T.shots.flatMap((t): [number, string, number, number][] => [[t, 'rifleFoe', 0.7, 44], [t + 0.12, 'shield', 0.8, 44]]),
    [T.fire, 'rocket', 1.1, 44], ...PATH.slice(1, -1).map((p, i): [number, string, number, number] => [p.t, 'shield', 0.55 + i * 0.05, 44]),
    [T.boom, 'boom', 1.1, 70], [T.off, 'emp', 0.4, 44], ...T.fall.map((t): [number, string, number, number] => [t, 'spark', 0.45, 44]),
  ],
  cam: [
    [0, 40, 880, -30, 520], [1.4, 20, 860, -40, 500], [2.2, 60, 880, 60, 640], [3.2, 40, 840, 50, 620], [3.9, -20, 720, -40, 500], [4.4, -40, 640, -40, 490], [6.4, -40, 700, -40, 500], [7.4, 10, 800, 0, 540], [9.4, 10, 740, 20, 540], [10.6, -20, 680, -20, 480], [15.2, -40, 540, -40, 370],
  ],
  jolts: [[T.on, 0.25, 3], [T.boom, 0.9, 12]],
  flashes: [[T.boom, 0.2, 0.55]],
  above: 260,
  ground(_S, g) {
    // the colony's domes and towers along the far side of the street
    for (const [x, r, lit, n] of [[-600, 120, 0.7, 2], [-300, 78, 0.6, 3], [170, 96, 0.7, 6], [620, 130, 0.6, 8]]) house(g, x, -86, r, lit, n)
    const R = rng(4), q = g.createLinearGradient(0, -110, 0, 250); q.addColorStop(0, '#565c82'); q.addColorStop(0.25, '#343852'); q.addColorStop(1, '#14162a'); g.fillStyle = q; g.fillRect(-800, -90, 1700, 460)
    g.fillStyle = '#6d7398'; g.fillRect(-800, -92, 1700, 15); g.fillStyle = 'rgba(10,12,28,.6)'; g.fillRect(-800, -77, 1700, 5)
    // paving, seams closer together the farther off
    g.strokeStyle = 'rgba(10,12,28,.45)'; g.lineWidth = 2.4; for (let y = -58, d = 16; y < 350; y += d, d *= 1.3) { g.beginPath(); g.moveTo(-800, y); g.lineTo(900, y); g.stroke() } for (let i = -16; i <= 16; i++) { g.beginPath(); g.moveTo(i * 52, -72); g.lineTo(i * 150, 350); g.stroke() }
    // a strip of lights along the kerb
    for (let x = -760; x < 900; x += 95) { glow(g, x, -70, 36, '130,220,255', 0.4); g.fillStyle = '#c8f2ff'; g.fillRect(x - 13, -73, 26, 5) }
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(200,215,255,.12)'; g.beginPath(); g.ellipse(-800 + R() * 1700, -40 + R() * 300, 16 + R() * 40, 2 + R() * 2, 0, 0, TAU); g.fill() }
    // the machines' barrier
    g.fillStyle = '#2e2a38'; g.strokeStyle = '#0c0b14'; g.lineWidth = 4; g.beginPath(); g.moveTo(286, 34); g.lineTo(302, -8); g.lineTo(334, -8); g.lineTo(344, 34); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#ff5a48'; g.fillRect(304, 2, 26, 5)
  },
  stage(S, g, t) {
    const on = at(t, T.on, T.on + 0.35) * (t < T.off ? 1 : t < T.off + 0.3 ? (t % 0.1 < 0.05 ? 0.8 : 0.2) : 0), burnt = t >= T.boom
    generator(S, g, t)
    if (on > 0) shell(g, t, on, false)
    if (!burnt) { crew(S, g, t); rocket(S, g, t) } else ashes(S, g, t)
    if (burnt) smokeIn(g, t)
    if (on > 0) shell(g, t, on, true)
    machines(g, t)
    fireAt(g, t)
  },
}

/** The dome's edge: half a ball on the ground. */
function bowl(g: G, k = 1) { g.beginPath(); g.moveTo(D.x - D.rx * k, D.y); g.ellipse(D.x, D.y, D.rx * k, D.ry * k, 0, Math.PI, TAU); g.ellipse(D.x, D.y, D.rx * k, 34 * k, 0, 0, Math.PI); g.closePath() }
/** The shield: its back rim and floor, or (front) the skin, its shine, and the places it has just been hit. */
function shell(g: G, t: number, on: number, front: boolean) {
  const grow = t < T.on + 0.35 ? ease(at(t, T.on, T.on + 0.35)) : 1, k = Math.max(0.02, grow) * (1 + 0.035 * Math.exp(-Math.max(0, t - T.boom) * 5) * (t > T.boom ? Math.cos((t - T.boom) * 30) : 0))
  g.save(); g.globalAlpha = on
  if (!front) { g.fillStyle = 'rgba(90,200,255,.16)'; g.beginPath(); g.ellipse(D.x, D.y, D.rx * k, 34 * k, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(150,232,255,.6)'; g.lineWidth = 3; g.beginPath(); g.ellipse(D.x, D.y, D.rx * k, 34 * k, 0, Math.PI, TAU); g.stroke(); g.restore(); return }
  const q = g.createRadialGradient(D.x, D.y - 60, 60, D.x, D.y - 40, D.rx * 1.02); q.addColorStop(0, 'rgba(90,200,255,.03)'); q.addColorStop(0.75, 'rgba(90,200,255,.12)'); q.addColorStop(1, 'rgba(150,235,255,.5)')
  bowl(g, k); g.fillStyle = q; g.fill(); g.strokeStyle = 'rgba(190,244,255,.95)'; g.lineWidth = 4; g.stroke()
  g.save(); g.clip(); g.strokeStyle = 'rgba(170,236,255,.2)'; g.lineWidth = 1.8; for (const f of [0.34, 0.72]) { g.beginPath(); g.ellipse(D.x, D.y, D.rx * k * f, D.ry * k, 0, Math.PI, TAU); g.stroke() } for (const f of [0.35, 0.7]) { g.beginPath(); g.ellipse(D.x, D.y - D.ry * k * f, D.rx * k * Math.sqrt(1 - f * f), 30 * k * Math.sqrt(1 - f * f), 0, 0, Math.PI); g.stroke() }
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.ellipse(D.x, D.y, D.rx * k * 0.86, D.ry * k * 0.86, 0, Math.PI * 1.13, Math.PI * 1.32); g.stroke(); g.restore()
  const mark = (x: number, y: number, s: number, rgb: string) => { if (s < 0 || s > 0.4) return; const p = s / 0.4; glow(g, x, y, 60 * (0.5 + p), rgb, 0.8 * (1 - p)); g.strokeStyle = `rgba(${rgb},${1 - p})`; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, 8 + 30 * p, 14 + 44 * p, 0, 0, TAU); g.stroke() }
  T.shots.forEach((s, i) => { const h = hitAt(i); mark(h.x, h.y, t - s - 0.12, '255,170,150') }); for (const p of PATH.slice(1, -1)) mark(p.x, p.y, t - p.t, '190,244,255')
  g.restore()
}
/** Where each of the machines' shots meets the dome. */
const hitAt = (i: number) => { const a = [0.24, 0.42, 0.3, 0.55][i]; return { x: D.x + Math.cos(a) * D.rx, y: D.y - Math.sin(a) * D.ry } }
function fireAt(g: G, t: number) {
  T.shots.forEach((s, i) => { const f = FOES[i % 2], h = hitAt(i), p = at(t, s, s + 0.12); if (p <= 0 || p >= 1) return; const x0 = f.x - 44, y0 = f.y - 50, x = mix(x0, h.x, p), y = mix(y0, h.y, p); glow(g, x0, y0, 34, '255,90,70', 0.9); g.strokeStyle = 'rgba(255,100,80,.95)'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(mix(x0, x, 0.6), mix(y0, y, 0.6)); g.lineTo(x, y); g.stroke() })
}

/** The box that makes it: a drum on legs, a lit ring, a light that is green when it works. */
function generator(S: Stage, g: G, t: number) {
  const { x, y } = GEN, on = t > T.on && t < T.off; S.shadow(g, x, y, 26)
  g.fillStyle = '#5f7486'; g.strokeStyle = '#1b2530'; g.lineWidth = 4; g.beginPath(); g.roundRect(x - 22, y - 38, 44, 38, 6); g.fill(); g.stroke(); g.fillStyle = '#2f6fb0'; g.fillRect(x - 20, y - 24, 40, 8)
  g.fillStyle = '#aeb9c1'; g.beginPath(); g.moveTo(x - 13, y - 38); g.lineTo(x - 7, y - 56); g.lineTo(x + 7, y - 56); g.lineTo(x + 13, y - 38); g.closePath(); g.fill(); g.stroke()
  if (on || (t > 0.6 && t < T.on && t % 0.2 < 0.1)) glow(g, x, y - 58, 44, '140,230,255', 0.9); g.fillStyle = on ? '#dff8ff' : '#3b5566'; g.beginPath(); g.arc(x, y - 59, 7, 0, TAU); g.fill(); g.lineWidth = 3; g.stroke()
  g.fillStyle = on ? '#7dff9a' : '#ff5a48'; g.beginPath(); g.arc(x + 13, y - 8, 3.4, 0, TAU); g.fill()
}

/** Where the rocket is. */
function rocketAt(t: number) { let i = 0; while (i < PATH.length - 2 && PATH[i + 1].t <= t) i++; const a = PATH[i], b = PATH[i + 1], p = at(t, a.t, b.t); return { x: mix(a.x, b.x, p), y: mix(a.y, b.y, p), r: Math.atan2(b.y - a.y, b.x - a.x) } }
/** The squad inside: easy, pleased with it, then following the rocket round, then flat on the ground. */
function crew(S: Stage, g: G, t: number) {
  const r = t > T.fire ? rocketAt(t) : null
  ;[...MEN].sort((a, b) => a.y - b.y).forEach((m) => {
    const i = MEN.indexOf(m), duck = t > 4.9 + i * 0.16 && i !== 3, flip = r ? r.x < m.x : false
    S.man(g, m.x, m.y, m.kind, flip, r && !duck && r.y < -120 ? 'front' : 'side', duck)
  })
}
function rocket(S: Stage, g: G, t: number) {
  if (t < T.fire) return
  // the trail it leaves, wall to wall
  for (let i = 72; i > 0; i--) { const s = t - i * 0.011; if (s < T.fire) continue; const p = rocketAt(s); g.fillStyle = `rgba(220,232,250,${0.3 * (1 - i / 72)})`; g.beginPath(); g.arc(p.x, p.y, 5 + i * 0.13, 0, TAU); g.fill() }
  const p = rocketAt(t); glow(g, p.x - Math.cos(p.r) * 20, p.y - Math.sin(p.r) * 20, 34, '255,200,110', 0.95)
  g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = '#e6ecef'; g.strokeStyle = '#1b2530'; g.lineWidth = 3; g.beginPath(); g.moveTo(20, 0); g.quadraticCurveTo(12, -7, 2, -7); g.lineTo(-16, -7); g.lineTo(-22, -13); g.lineTo(-22, 13); g.lineTo(-16, 7); g.lineTo(2, 7); g.quadraticCurveTo(12, 7, 20, 0); g.fill(); g.stroke(); g.fillStyle = '#ff5a48'; g.fillRect(0, -5.5, 5, 11); g.restore()
  S.puff(g, PATH[0].x - 70, PATH[0].y + 6, 30, at(t, T.fire, T.fire + 0.9), 6)
}

const BLACK = { ...LOOK.char, side: 'khaki' } as F.Pal
/** Burnt black, still standing as they were; then one by one they aren't. */
function ashes(S: Stage, g: G, t: number) {
  g.fillStyle = 'rgba(6,6,14,.6)'; g.beginPath(); g.ellipse(D.x, D.y + 2, 190, 26, 0, 0, TAU); g.fill()
  ;[...MEN].sort((a, b) => a.y - b.y).forEach(m => {
    const i = MEN.indexOf(m), t0 = T.fall[i], s = t - t0
    if (s < 0) {
      S.shadow(g, m.x, m.y); put(g, m.x, m.y, K, false, () => F.figure(m.kind, i === 3 && t > 12.4 ? 'front' : 'side', false, BLACK)); F.sunFrom('right')
      const w = (t * 0.8 + i * 0.3) % 1; g.fillStyle = `rgba(120,124,146,${0.4 * (1 - w)})`; g.beginPath(); g.arc(m.x + Math.sin(w * 5 + i) * 7, m.y - 88 - w * 54, 5 + w * 11, 0, TAU); g.fill(); return
    }
    const R = rng(60 + i * 9)
    for (const [shape, h] of [['head', 78], ['arm', 58], ['arm', 54], ['gun', 48], ['leg', 24], ['leg', 20]] as [F.ChunkShape, number][]) { const p = at(s, 0, 0.28 + h * 0.003), side = (R() - 0.5) * 64, spin = (R() - 0.5) * 3; put(g, m.x + side * p, m.y - h * (1 - p * p), K, false, () => F.drawChunkShape(shape, m.kind, BLACK), spin * p); F.sunFrom('right') }
    S.puff(g, m.x, m.y, 34, at(s, 0.1, 1.1), 90 + i)
  })
}
/** The blast, and the smoke with nowhere to go; when the dome goes off it leaves as a dome. */
function smokeIn(g: G, t: number) {
  const s = t - T.boom, free = at(t, T.off + 0.2, T.off + 2.6), k = 1 + free * 0.45, a = Math.min(1, s * 6) * (1 - free) * (1 - 0.18 * at(t, 8.4, T.off))
  g.save(); g.translate(0, -150 * free ** 1.2); if (free <= 0) { bowl(g, 0.985); g.clip() }
  const R = rng(17), hot = 1 - at(s, 0.1, 1.1)
  for (let i = 0; i < 46; i++) { const b = R() * Math.PI, d = Math.sqrt(R()), x = D.x + Math.cos(b) * D.rx * d * k + Math.sin(t * 0.9 + i) * 7, y = D.y - Math.sin(b) * D.ry * d * k + Math.cos(t * 0.7 + i * 2) * 6, v = 44 + R() * 44; g.fillStyle = `rgba(${v + 190 * hot},${v + 100 * hot},${v + 22 + 20 * hot},${0.8 * a})`; g.beginPath(); g.arc(x, y, (38 + R() * 34) * (0.6 + 0.4 * Math.min(1, s * 4)) * k, 0, TAU); g.fill() }
  if (hot > 0) glow(g, D.x, D.y - 90, 260, '255,214,130', 0.9 * hot)
  g.restore()
}
/** Two machines at the barrier; one comes over and puts its face to the glass. */
function machines(g: G, t: number) {
  FOES.forEach((f, i) => {
    const x = i ? f.x : mix(f.x, D.x + D.rx + 34, ease(at(t, T.look, T.look + 1.6))) + 44 * ease(at(t, T.off + 0.1, T.off + 0.5)), y = f.y + (i ? 0 : 24 * ease(at(t, T.look, T.look + 1.6)))
    g.fillStyle = 'rgba(8,8,20,.5)'; g.beginPath(); g.ellipse(x - 6, y + 1, 29, 7, 0, 0, TAU); g.fill()
    put(g, x, y, K, true, () => foe('rifle'), i === 0 && t > T.look + 1.6 && t < T.off + 0.1 ? -0.12 * clamp(ease(at(t, T.look + 1.6, T.look + 2))) : 0); F.sunFrom('right')
  })
}
