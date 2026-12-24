// The film after a lost battle, acted out (data/loss.ts has its words and length; ui/cinematic.ts plays it like any
// other film: bars, radio line, Skip, fade). Unlike the painted chapter films things move here, so it is drawn every
// frame: the sky, the far country and the ground are painted once, only what moves is redrawn. Each ground has its own
// story, always one where our own side comes to grief: ui/loss-desert.ts, loss-swamp.ts, loss-alpine.ts, loss-urban.ts.
import * as F from '../render/figures'
import { rng, type G } from './scene-paint'
import { at, clamp, ease, GROUND, mix, Stage, TAU, type Act, type Cue } from './loss-stage'
import { DESERT } from './loss-desert'
import { SWAMP } from './loss-swamp'
import { ALPINE } from './loss-alpine'
import { URBAN } from './loss-urban'

export type { Cue } from './loss-stage'
const ACTS: Record<string, Act> = { desert: DESERT, swamp: SWAMP, alpine: ALPINE, urban: URBAN }

export class LossFilm {
  private cv = document.createElement('canvas'); private g: G
  private W = 0; private H = 0; private dpr = 1
  private sky!: HTMLCanvasElement; private ground!: HTMLCanvasElement; private shade!: HTMLCanvasElement
  private act: Act; private S: Stage
  private raf = 0; private t0 = 0; private t = 0; private heard = 0

  constructor(private host: HTMLElement, private biome: string, private seconds: number, private vignette: number,
    private backdrop: (g: G, biome: string, W: number, H: number, u: number, hz: number) => void, private cue: Cue) {
    this.act = ACTS[biome] ?? DESERT; this.S = new Stage(GROUND[biome] ?? GROUND.desert)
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
    for (const [when, s, v, r] of this.act.cues) if (when > this.heard && when <= this.t) this.cue(s, v, r)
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
    const portrait = H > W
    const u = portrait ? Math.min(W / 1000 * 2.3, H / 620) : Math.min(W / 1000, H / 620), hz = this.horizon()
    // a fifth wider than the screen, so it can slide a little
    this.sky = sheet(W * 1.2, H, this.dpr, g => this.backdrop(g, this.biome, W * 1.2, H, u, hz))
    // the ground in stage units: x from -800 to 900, y from the horizon down
    const top = this.act.above ?? 110
    this.ground = sheet(1700, 350 + top, Math.min(1.4, this.dpr), g => { g.translate(800, top); (this.act.ground ?? bareGround)(this.S, g); this.act.marks?.(this.S, g) })
    this.shade = sheet(W, H, 0.5, g => { const v = g.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.3, W / 2, H * 0.55, Math.max(W, H) * 0.75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(6,8,8,${this.vignette})`); g.fillStyle = v; g.fillRect(0, 0, W, H) })
  }
  /** Where the men's feet are down the screen, and the horizon a little above. */
  private foot() { return this.H * (this.H > this.W ? 0.68 : 0.76) }
  private horizon() { return this.foot() - 110 * this.W / (this.H > this.W ? 400 : 860) }

  private camera(t: number) {
    const CAM = this.act.cam
    let i = 0; while (i < CAM.length - 2 && CAM[i + 1][0] <= t) i++
    const a = CAM[i], b = CAM[i + 1], p = ease(at(t, a[0], b[0])), o = this.H > this.W ? 3 : 1
    return { x: mix(a[o], b[o], p), w: mix(a[o + 1], b[o + 1], p) }
  }

  private draw() {
    const W = this.host.clientWidth, H = this.host.clientHeight; if (!W || !H) return
    if (W !== this.W || H !== this.H) this.paint(W, H)
    const { g, t, dpr } = this, cam = this.camera(t), k = W / cam.w, foot = this.foot()
    const jolt = (from: number, secs: number, by: number) => (t < from ? 0 : by * (1 - at(t, from, from + secs)) ** 2)
    const J = this.act.jolts.reduce((n, [from, secs, by]) => n + jolt(from, secs, by), 0), jx = Math.sin(t * 71) * J, jy = Math.cos(t * 83) * J
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    const lift = foot - 110 * k - this.horizon() + jy * 0.3, over = Math.max(0, lift) // zoomed out the horizon sits lower: the sky stretches to fill
    g.drawImage(this.sky, -W * 0.1 - clamp(cam.x / 450, -1, 1) * W * 0.08 + jx * 0.3, lift - over, W * 1.2, H + over)
    g.setTransform(dpr * k, 0, 0, dpr * k, dpr * (W / 2 - cam.x * k + jx), dpr * (foot + jy))
    const top = this.act.above ?? 110; g.drawImage(this.ground, -800, -top, 1700, 350 + top)
    F.setCtx(g); F.sunFrom('right')
    this.act.stage(this.S, g, t)
    F.sunFrom('left')
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    const white = this.act.flashes.reduce((n, [from, secs, by]) => Math.max(n, t < from ? 0 : by * (1 - at(t, from, from + secs))), 0)
    if (white > 0) { g.fillStyle = `rgba(255,250,232,${white})`; g.fillRect(0, 0, W, H) }
    g.drawImage(this.shade, 0, 0, W, H)
  }
}

/** Open ground: near darker than far, scattered stones, shell holes. */
function bareGround(S: Stage, g: G) {
  const C = S.ground, R = rng(31), gr = g.createLinearGradient(0, -110, 0, 190); gr.addColorStop(0, C.far); gr.addColorStop(1, C.near)
  g.fillStyle = gr; g.beginPath(); g.moveTo(-800, 350); g.lineTo(-800, -100)
  for (let x = 0; x <= 1700; x += 50) g.lineTo(x - 800, -102 - Math.sin(x / 210) * 5 - R() * 3)
  g.lineTo(900, 350); g.closePath(); g.fill()
  for (let i = 0; i < 170; i++) { const y = 24 + R() * R() * 400, s = 1 + y / 90, x = R() * 1700; g.fillStyle = C.stone; g.globalAlpha = 0.18 + R() * 0.25; g.beginPath(); g.ellipse(x - 800, y - 110, (2 + R() * 4) * s, (0.8 + R() * 1.2) * s, 0, 0, TAU); g.fill() }
  g.globalAlpha = 1
  for (const [x, y, r] of [[-420, -40, 44], [-56, -66, 30], [210, 70, 50], [480, -20, 60], [-262, 34, 62]]) {
    g.fillStyle = 'rgba(30,20,12,.42)'; g.beginPath(); g.ellipse(x, y, r, r * 0.27, 0, 0, TAU); g.fill()
    g.strokeStyle = `rgba(${C.dust},.6)`; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y + 2, r * 1.02, r * 0.28, 0, 0.1, Math.PI - 0.1); g.stroke()
  }
}
