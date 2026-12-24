// The film after a lost battle, acted out (data/loss.ts has its words and length; ui/cinematic.ts plays it like any
// other film: bars, radio line, Skip, fade). Unlike the painted chapter films things move here, so it is drawn every
// frame: the sky, the far country and the ground are painted once, only the men, the tank and the tower are redrawn.
//
// The story: our own victory photo, taken too soon. The flag is planted by our tank (2.1 s), the camera pops (3.4), the
// pole tips over onto the turret (4.3), the turret swings round and fires (5.5), the shell takes a leg off the water tower
// (5.65), the tower thinks about it and comes down on the lot of us (8.1). One enemy gets up out of his crater to look.
//
// Units: 1 = one unit of the stage; y = 0 is the line the men stand on, up is negative.
import * as F from '../render/figures'
import { khaki, olive, foe, foeTank, put, rng, smoke, sandbags, type G } from './scene-paint'

const TAU = Math.PI * 2
/** How each ground looks: the ground near and far, its stones, the dust it throws up. */
const GROUND: Record<string, { far: string; near: string; stone: string; dust: string }> = {
  desert: { far: '#e0ae6c', near: '#a9692f', stone: '#8d5a30', dust: '226,190,136' },
  swamp: { far: '#67654a', near: '#2c2619', stone: '#29261a', dust: '150,146,116' },
  alpine: { far: '#eef2f5', near: '#9fb0be', stone: '#75838f', dust: '240,245,250' },
  urban: { far: '#6a5850', near: '#2b2220', stone: '#241c1b', dust: '158,136,124' },
}
/** Sounds the film asks for: the name of a sound (data/sounds.ts), how loud, how big. */
export type Cue = (sound: string, v?: number, r?: number) => void
const CUES: [number, string, number, number][] = [
  [0.25, 'engine', 0.6, 44], [2.1, 'grenade', 1, 44], [2.12, 'boom', 0.12, 30], [3.4, 'spark', 0.9, 44], [4.3, 'spark', 1.2, 44], [4.32, 'boom', 0.18, 30],
  [4.6, 'engine', 0.8, 44], [5.5, 'cannon', 1.1, 60], [5.65, 'boom', 0.9, 44], [6.1, 'spark', 0.5, 44], [6.7, 'spark', 0.6, 44], [7.2, 'whistle', 1, 44],
  [8.1, 'boom', 1.4, 90], [8.18, 'whoosh', 1.1, 60], [8.4, 'boom', 0.6, 60], [11.95, 'spark', 0.25, 44],
]
/** The camera: when, where it looks, how many units wide it sees (laptop); then the same for an upright phone. */
const CAM: [number, number, number, number, number][] = [
  [0, 50, 900, 60, 480], [0.7, 50, 900, 50, 480], [2.0, -20, 640, -50, 330], [4.2, -10, 620, -30, 330], [5.2, 90, 880, 60, 400],
  [5.9, 110, 890, 190, 440], [7.1, 120, 880, 190, 470], [7.9, 60, 880, 60, 470], [9.0, 20, 880, 10, 450], [10.2, -150, 620, -190, 340], [15.2, -190, 520, -215, 280],
]
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
/** How far through a..b the time is, 0 to 1. */
const at = (t: number, a: number, b: number) => clamp((t - a) / (b - a))
const ease = (p: number) => p * p * (3 - 2 * p)
const mix = (a: number, b: number, p: number) => a + (b - a) * p

const T = { plant: 2.1, photo: 3.4, tip: 3.75, clang: 4.3, spin: 4.5, fire: 5.5, hit: 5.65, creak: 6.1, fall: 7.15, crash: 8.1, rise: 9.5, helmet: 10.6 }
/** Man and tank size on the stage; where things stand. */
const K = 3.3, TANK = 3.4, POLE = { x: -92, h: 184 }, TOWER = { x: 268, w: 84, h: 274, skid: 92 }
/** Our men: where they stand, their unit, and how far back (drawn smaller, higher). */
const MEN: { x: number; y: number; kind: F.FigKind }[] = [
  { x: -214, y: 6, kind: 'rifle' }, { x: -164, y: 0, kind: 'bazooka' }, { x: 104, y: 10, kind: 'rifle' }, { x: 158, y: 4, kind: 'mg' },
]
const PHOTO = { x: 66, y: 76 } // the camera on its legs; its man stands beside it, his back to us

export class LossFilm {
  private cv = document.createElement('canvas'); private g: G
  private W = 0; private H = 0; private dpr = 1
  private sky!: HTMLCanvasElement; private ground!: HTMLCanvasElement; private shade!: HTMLCanvasElement
  private raf = 0; private t0 = 0; private t = 0; private heard = 0

  constructor(private host: HTMLElement, private biome: string, private seconds: number, private vignette: number,
    private backdrop: (g: G, biome: string, W: number, H: number, u: number, hz: number) => void, private cue: Cue) {
    this.cv.className = 'p-layer'; this.cv.style.cssText = 'top:0;width:100%;height:100%'
    this.g = this.cv.getContext('2d')!; host.textContent = ''; host.appendChild(this.cv)
    this.t0 = performance.now(); this.loop()
  }
  // the few things ui/cinematic.ts asks of a running camera move
  get currentTime() { return this.t * 1000 }
  set currentTime(ms: number) { this.t = ms / 1000; this.heard = this.t; this.t0 = performance.now() - ms; this.draw() }
  pause() { cancelAnimationFrame(this.raf); this.raf = 0 }
  cancel() { this.pause(); this.cv.remove() }

  private loop = () => {
    this.t = Math.min(this.seconds, (performance.now() - this.t0) / 1000)
    for (const [when, s, v, r] of CUES) if (when > this.heard && when <= this.t) this.cue(s, v, r)
    this.heard = this.t; this.draw(); this.raf = requestAnimationFrame(this.loop)
  }

  /** The sky, the ground and the dark edges, painted once for this screen (again if the phone is turned). */
  private paint(W: number, H: number) {
    this.W = W; this.H = H; this.dpr = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(2.4e6 / (W * H)))
    this.cv.width = Math.round(W * this.dpr); this.cv.height = Math.round(H * this.dpr)
    const sheet = (w: number, h: number, k: number, paint: (g: G) => void) => {
      const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k)
      const g = c.getContext('2d')!; g.setTransform(k, 0, 0, k, 0, 0); F.setCtx(g); paint(g); return c
    }
    const portrait = H > W, C = GROUND[this.biome] ?? GROUND.desert
    const u = portrait ? Math.min(W / 1000 * 2.3, H / 620) : Math.min(W / 1000, H / 620), hz = this.horizon()
    // a fifth wider than the screen, so it can slide a little
    this.sky = sheet(W * 1.2, H, this.dpr, g => this.backdrop(g, this.biome, W * 1.2, H, u, hz))
    // the ground in stage units: x from -800 to 900, y from the horizon down
    this.ground = sheet(1700, 460, Math.min(1.4, this.dpr), g => {
      const R = rng(31), gr = g.createLinearGradient(0, 0, 0, 300); gr.addColorStop(0, C.far); gr.addColorStop(1, C.near)
      g.fillStyle = gr; g.beginPath(); g.moveTo(0, 460); g.lineTo(0, 10)
      for (let x = 0; x <= 1700; x += 50) g.lineTo(x, 8 - Math.sin(x / 210) * 5 - R() * 3)
      g.lineTo(1700, 460); g.closePath(); g.fill()
      for (let i = 0; i < 170; i++) { const y = 24 + R() * R() * 400, s = 1 + y / 90, x = R() * 1700; g.fillStyle = C.stone; g.globalAlpha = 0.18 + R() * 0.25; g.beginPath(); g.ellipse(x, y, (2 + R() * 4) * s, (0.8 + R() * 1.2) * s, 0, 0, TAU); g.fill() }
      g.globalAlpha = 1
      const crater = (x: number, y: number, r: number) => { g.fillStyle = 'rgba(30,20,12,.42)'; g.beginPath(); g.ellipse(x + 800, y + 110, r, r * 0.27, 0, 0, TAU); g.fill(); g.strokeStyle = `rgba(${C.dust},.6)`; g.lineWidth = 3; g.beginPath(); g.ellipse(x + 800, y + 112, r * 1.02, r * 0.28, 0, 0.1, Math.PI - 0.1); g.stroke() }
      crater(-420, -40, 44); crater(-56, -66, 30); crater(210, 70, 50); crater(480, -20, 60); crater(CRATER.x, CRATER.y, 62)
      // what is left of the enemy, or so we thought: a melted tank, helmets, a dropped rifle
      put(g, 800 - 330, 110 - 46, 2.6, false, () => foeTank(0.5, 2.6, 0, 0.75))
      for (const [x, y, r] of [[-250, -30, 0.3], [-120, 60, 2.7], [60, 62, -0.4], [350, 40, 0.2]] as const) put(g, 800 + x, 110 + y, K * 0.9, false, () => F.drawHelmet(olive()), r)
      put(g, 800 + 20, 110 + 100, K, false, () => F.drawChunkShape('gun', 'rifle', olive()), 0.25)
    })
    this.shade = sheet(W, H, 0.5, g => { const v = g.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.3, W / 2, H * 0.55, Math.max(W, H) * 0.75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(6,8,8,${this.vignette})`); g.fillStyle = v; g.fillRect(0, 0, W, H) })
  }
  /** Where the men's feet are down the screen, and the horizon a little above. */
  private foot() { return this.H * (this.H > this.W ? 0.68 : 0.76) }
  private horizon() { return this.foot() - 110 * this.W / (this.H > this.W ? 400 : 860) }

  private camera(t: number) {
    let i = 0; while (i < CAM.length - 2 && CAM[i + 1][0] <= t) i++
    const a = CAM[i], b = CAM[i + 1], p = ease(at(t, a[0], b[0])), o = this.H > this.W ? 3 : 1
    return { x: mix(a[o], b[o], p), w: mix(a[o + 1], b[o + 1], p) }
  }

  private draw() {
    const W = this.host.clientWidth, H = this.host.clientHeight; if (!W || !H) return
    if (W !== this.W || H !== this.H) this.paint(W, H)
    const { g, t, dpr } = this, cam = this.camera(t), k = W / cam.w, foot = this.foot()
    // the ground jumps when the gun goes off and when the tower lands
    const jolt = (from: number, secs: number, by: number) => (t < from ? 0 : by * (1 - at(t, from, from + secs)) ** 2)
    const J = jolt(T.fire, 0.35, 4) + jolt(T.hit, 0.3, 4) + jolt(T.crash, 0.9, 15), jx = Math.sin(t * 71) * J, jy = Math.cos(t * 83) * J
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    const lift = foot - 110 * k - this.horizon() + jy * 0.3, over = Math.max(0, lift) // zoomed out the horizon sits lower: the sky stretches to fill
    g.drawImage(this.sky, -W * 0.1 - clamp(cam.x / 450, -1, 1) * W * 0.08 + jx * 0.3, lift - over, W * 1.2, H + over)
    g.setTransform(dpr * k, 0, 0, dpr * k, dpr * (W / 2 - cam.x * k + jx), dpr * (foot + jy))
    g.drawImage(this.ground, -800, -110, 1700, 460)
    F.setCtx(g); F.sunFrom('right')
    this.stage(g, t)
    F.sunFrom('left')
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    const pop = t < T.photo ? 0 : 1 - at(t, T.photo, T.photo + 0.4), blast = t < T.crash ? 0 : 0.7 * (1 - at(t, T.crash, T.crash + 0.25))
    if (pop + blast > 0) { g.fillStyle = `rgba(255,250,232,${Math.max(pop * 0.42, blast)})`; g.fillRect(0, 0, W, H) }
    g.drawImage(this.shade, 0, 0, W, H)
  }

  private stage(g: G, t: number) {
    const C = GROUND[this.biome] ?? GROUND.desert, down = t >= T.crash
    smoke(g, -330, -76, 210, 20, 0, true)
    if (!down) {
      const lean = t < T.hit ? 0 : t < T.fall ? this.creak(t) : this.creak(T.fall) + (Math.PI / 2 - this.creak(T.fall)) * at(t, T.fall, T.crash) ** 2.4
      // its shadow races over them as it comes
      const s = at(t, T.fall - 0.7, T.crash)
      if (t < T.fall) this.tower(g, t, lean)
      if (s > 0) { g.fillStyle = `rgba(20,12,8,${0.45 * s})`; g.beginPath(); g.ellipse(mix(180, 20, s), 8, 70 + s * 70, 14 + s * 12, 0, 0, TAU); g.fill() }
      this.crew(g, t)
      if (t >= T.fall) this.tower(g, t, lean)
    } else { this.wreck(g, t); this.bits(g, t) }
    this.shot(g, t)
    this.cloth(g, t)
    this.survivor(g, t, C)
  }
  /** The tower settling on its bad leg: two lurches, each held. */
  private creak(t: number) { return 0.045 * ease(at(t, T.creak, T.creak + 0.18)) + 0.075 * ease(at(t, T.creak + 0.6, T.creak + 0.8)) }

  /** Our side before the tower lands: men, tank, flag. */
  private crew(g: G, t: number) {
    const look = t < T.photo - 1.5 ? 'side' : t < T.tip + 0.2 ? 'front' : 'side', P = ourP()
    // in turn they look at the pole, then the gun, then up at the tower
    const right = (x: number) => (t < T.photo ? x < 0 : t < T.fire - 0.3 ? x < -40 : true)
    const man = (x: number, y: number, kind: F.FigKind, flip: boolean, view: F.View) => { this.shadow(g, x, y); put(g, x, y, K, flip, () => F.figure(kind, view, false, P, false, false, null)); F.sunFrom('right') }
    // too late, the two on the right start to run
    const run = ease(at(t, T.fall + 0.25, T.crash + 0.3)) * 90
    this.shadow(g, 0, 6, 92)
    const spin = at(t, T.spin, T.spin + 0.7), aim = Math.PI - 0.2 - (Math.PI - 0.14) * ease(spin) - Math.sin(clamp((t - T.spin - 0.7) * 9, 0, 9)) * 0.07 * (1 - at(t, T.spin + 0.7, T.spin + 1.2)) * (spin >= 1 ? 1 : 0)
    const kick = t < T.fire ? 0 : 2.2 * (1 - at(t, T.fire, T.fire + 0.5))
    const jarX = t > T.clang ? Math.sin((t - T.clang) * 40) * 2.5 * (1 - at(t, T.clang, T.clang + 0.3)) : 0
    put(g, jarX - kick * 3, 0, TANK, false, () => F.drawTank(Math.PI - 0.32, aim, P, 0, kick)); F.sunFrom('right')
    for (const m of MEN) man(m.x - (m.x > 0 && t > T.fall ? run : 0), m.y, m.kind, t > T.fall + 0.25 && m.x > 0 ? true : !right(m.x), look)
    // the banner: carried in from the left, planted, and it doesn't hold
    const walk = ease(at(t, 0.5, T.plant - 0.15)), px = mix(-250, POLE.x, walk), stab = t < T.plant ? 14 * (1 - at(t, T.plant - 0.12, T.plant)) * walk : 0
    const q = at(t, T.tip, T.clang), tip = 0.1 * ease(at(t, T.tip - 0.35, T.tip)) + 0.72 * q ** 2.2 + (t > T.clang ? Math.abs(Math.sin((t - T.clang) * 14)) * -0.09 * (1 - at(t, T.clang, T.clang + 0.45)) : 0)
    man(px - 22, 20, 'rifle', t > T.tip && t < T.fire ? false : false, look)
    g.save(); g.translate(px, 18 - stab); g.rotate(tip); this.pole(g, true, t); g.restore()
    if (t > T.plant) this.puff(g, POLE.x, 18, 26, at(t, T.plant, T.plant + 0.7), 3)
    if (t > T.clang) this.sparks(g, 14, -84, at(t, T.clang, T.clang + 0.35))
    // the camera on its three legs, the man working it, and its flash
    const cx = PHOTO.x, cy = PHOTO.y, top = cy - 58
    this.shadow(g, cx + 46, cy + 2); put(g, cx + 46, cy + 2, K * 1.1, t < T.spin + 0.5, () => F.figure('rifle', t < T.clang ? 'back' : 'side', false, P)); F.sunFrom('right')
    g.lineCap = 'round'
    for (const [w, c] of [[6.5, '#1c140d'], [3.5, '#94683f']] as const) { g.strokeStyle = c; g.lineWidth = w; for (const dx of [-17, 2, 18]) { g.beginPath(); g.moveTo(cx, top + 8); g.lineTo(cx + dx, cy + (dx === 2 ? 5 : 0)); g.stroke() } }
    g.fillStyle = '#17130f'; g.beginPath(); g.roundRect(cx - 16, top - 15, 32, 25, 3); g.fill(); g.fillStyle = '#5a4634'; g.fillRect(cx - 13, top - 12, 26, 19); g.fillStyle = '#2a211a'; g.fillRect(cx - 9, top - 8, 18, 11)
    g.fillStyle = '#17130f'; g.fillRect(cx - 22.5, top - 34, 7, 30); g.fillStyle = '#b08a4c'; g.fillRect(cx - 20.5, top - 34, 3, 29); g.fillStyle = '#cfd3cb'; g.strokeStyle = '#17130f'; g.lineWidth = 2.5; g.beginPath(); g.arc(cx - 19, top - 38, 11, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#ffe28a'; g.beginPath(); g.arc(cx - 19, top - 38, 4, 0, TAU); g.fill()
    if (t >= T.photo && t < T.photo + 0.16) glow(g, cx - 19, top - 36, 85)
  }
  private shadow(g: G, x: number, y: number, r = 25) { g.fillStyle = 'rgba(30,18,10,.28)'; g.beginPath(); g.ellipse(x - r * 0.25, y + 1, r * 1.15, r * 0.27, 0, 0, TAU); g.fill() }

  /** The pole and its banner, foot at 0,0. */
  private pole(g: G, cloth: boolean, t: number) {
    g.strokeStyle = '#241a12'; g.lineWidth = 6.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -POLE.h); g.stroke()
    g.strokeStyle = '#8a6d47'; g.lineWidth = 3.6; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -POLE.h); g.stroke()
    g.fillStyle = '#d9b44a'; g.beginPath(); g.arc(0, -POLE.h - 3, 5, 0, TAU); g.fill()
    if (cloth) { g.save(); g.translate(0, -POLE.h + 8); this.flag(g, t, 1); g.restore() }
  }
  /** Our flag, a star on khaki, flying off to the left of the pole; the ends ripple. */
  private flag(g: G, t: number, wave: number) {
    const w = 92, h = 58, n = 12, dy = (x: number) => Math.sin(x / 15 + t * 6) * 4.5 * wave * (x / w), P = ourP()
    const strip = (y0: number, y1: number, c: string) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i <= n; i++) { const x = i / n * w; g.lineTo(-x, y0 + dy(x)) } for (let i = n; i >= 0; i--) { const x = i / n * w; g.lineTo(-x, y1 + dy(x)) } g.closePath(); g.fill() }
    strip(-1.5, h + 1.5, '#1c1c14'); strip(0, h, P.col); strip(0, h * 0.17, '#7c3b26'); strip(h * 0.83, h, '#7c3b26')
    const cx = -w * 0.5, cy = h * 0.5 + dy(w * 0.5); g.fillStyle = '#f0e4bd'; g.strokeStyle = '#33261a'; g.lineWidth = 2; g.beginPath()
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? 6.2 : 15; g.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d) }
    g.closePath(); g.fill(); g.stroke()
  }

  /** The gun going off, the shell, and the hit on the tower's leg. */
  private shot(g: G, t: number) {
    const m = { x: 118, y: -46 }, e = { x: TOWER.x + 2, y: -40 }
    if (t >= T.fire && t < T.fire + 0.18) glow(g, m.x, m.y, 60 * (1 - at(t, T.fire, T.fire + 0.18) * 0.5))
    if (t >= T.fire && t < T.hit) { const p = at(t, T.fire, T.hit), x = mix(m.x, e.x, p), y = mix(m.y, e.y, p); g.strokeStyle = 'rgba(255,230,160,.9)'; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 46, y); g.lineTo(x, y); g.stroke() }
    if (t > T.fire) this.puff(g, m.x - 6, m.y + 6, 34, at(t, T.fire, T.fire + 1.1), 8)
    if (t >= T.hit) { const p = at(t, T.hit, T.hit + 0.35); if (p < 1) glow(g, e.x, e.y, 80 * (1 - p * 0.6)); this.puff(g, e.x, e.y + 10, 52, at(t, T.hit, T.hit + 1.5), 5); this.chips(g, e.x, e.y, t - T.hit, 12, 210, '#4a3524', 4) }
  }

  /** The water tower, standing or leaning by a (radians, to the left, about its right foot). */
  private tower(g: G, t: number, a: number, burst = false) {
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
  private wreck(g: G, t: number) {
    const s = t - T.crash, R = rng(5)
    // the water: a wave out both ways, then a wide puddle
    const p = at(s, 0, 1.1), wet = 60 + 330 * (1 - (1 - p) ** 2.4)
    g.fillStyle = 'rgba(58,116,138,.62)'; g.beginPath(); g.ellipse(6, 20, wet, 12 + wet * 0.09, 0, 0, TAU); g.fill()
    g.strokeStyle = `rgba(226,242,246,${0.75 - 0.45 * at(s, 0.6, 3)})`; g.lineWidth = 3; g.beginPath(); g.ellipse(6, 20, wet * 0.97, (12 + wet * 0.09) * 0.95, 0, 0, TAU); g.stroke()
    put(g, 0, 8, TANK * 1.12, false, () => F.drawTank(Math.PI - 0.32, 0.5, ourP(), 0, 0, clamp(0.75 + s))); F.sunFrom('right')
    this.tower(g, t, Math.PI / 2 - 0.05, true)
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
    this.puff(g, 6, 14, 150, at(s, 0, 1.9), 9)
  }
  /** The men, in pieces, on their way out; they lie where they land. */
  private bits(g: G, t: number) {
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
  private cloth(g: G, t: number) {
    if (t < T.crash) return
    const s = t - T.crash, up = at(s, 0, 0.8), dn = at(s, 0.8, 4.3), x = 60 + 40 * up - 60 * dn + Math.sin(s * 2.4) * 34 * (1 - dn), y = dn < 1 ? mix(-60, -262, 1 - (1 - up) ** 2) + 246 * dn : -16
    g.save(); g.translate(x + 40, y); g.rotate(Math.sin(s * 2.4 + 1) * 0.32 * (1 - dn)); g.scale(1, 1 - 0.45 * dn); this.flag(g, s, dn < 1 ? 1.8 : 0.5); g.restore()
  }
  /** An enemy gets up out of his crater, and one of our helmets rolls to his feet. */
  private survivor(g: G, t: number, C: { dust: string }) {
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
      this.shadow(g, hx, Math.max(hy, 34) + 4, 11)
      put(g, hx, hy, K * 1.12, false, () => F.drawHelmet(ourP()), fly < 1 ? fly * 14 : roll < 1 ? (1 - roll) * 12.566 : wob); F.sunFrom('right')
    }
  }

  // ---- small effects
  /** Dust thrown out from x,y; p = how far through its life. */
  private puff(g: G, x: number, y: number, r: number, p: number, seed: number) {
    if (p <= 0 || p >= 1) return
    const R = rng(seed), C = GROUND[this.biome] ?? GROUND.desert, o = 1 - (1 - p) ** 3
    for (let i = 0; i < 18; i++) { const a = R() * TAU, d = r * (0.4 + R()) * o; g.fillStyle = `rgba(${C.dust},${0.6 * (1 - p)})`; g.beginPath(); g.arc(x + Math.cos(a) * d * 1.5, y - Math.abs(Math.sin(a)) * d * 0.7, r * (0.22 + R() * 0.3) * (0.5 + o * 0.7), 0, TAU); g.fill() }
  }
  private sparks(g: G, x: number, y: number, p: number) {
    if (p >= 1) return
    const R = rng(4); g.strokeStyle = `rgba(255,226,130,${1 - p})`; g.lineWidth = 3; g.lineCap = 'round'
    for (let i = 0; i < 11; i++) { const a = -Math.PI * R(), d = 14 + 52 * p * (0.5 + R()); g.beginPath(); g.moveTo(x + Math.cos(a) * d * 0.6, y + Math.sin(a) * d * 0.6); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); g.stroke() }
  }
  private chips(g: G, x: number, y: number, s: number, n: number, v: number, col: string, seed: number) {
    const R = rng(seed); g.fillStyle = col
    for (let i = 0; i < n; i++) { const a = -Math.PI * (0.05 + R() * 0.9), vv = v * (0.4 + R() * 0.7), L = 8 + R() * 16, turn = (R() - 0.5) * 18, yy = y + Math.sin(a) * vv * s + 260 * s * s; if (yy > 16) continue; g.save(); g.translate(x + Math.cos(a) * vv * s, yy); g.rotate(turn * s); g.fillRect(-L / 2, -2.5, L, 5); g.restore() }
  }
}
/** Where the enemy's last man lies low. */
const CRATER = { x: -262, y: 34 }
let ourPal: F.Pal | null = null
const ourP = () => (ourPal ??= khaki())
function glow(g: G, x: number, y: number, r: number) {
  const f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, 'rgba(255,248,214,1)'); f.addColorStop(0.4, 'rgba(255,190,80,.85)'); f.addColorStop(1, 'rgba(255,110,40,0)')
  g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill()
}
