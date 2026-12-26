// The painted battle scenes of the title screen (ui/title.ts) and the chapter films (ui/cinematic.ts).
// A scene is painted ONCE into depth layers, each its own canvas a little wider than the screen. The
// browser then slides each layer with a transform animation, the nearer the further. No per-frame
// drawing in JavaScript at all, so the music synth on the main thread isn't disturbed (phones
// crackled when the map kept redrawing) and a laptop without a graphics chip only moves pictures around.
import * as F from '../render/figures'
import { LOOK } from '../data/look'
import { rgba } from '../render/renderer'

const TAU = Math.PI * 2
export type G = CanvasRenderingContext2D
/** The screen a scene is laid out for: u = one figure-scale unit, hz = the horizon's height. */
export interface Base { W: number; H: number; u: number; hz: number; portrait: boolean }
/** A muzzle flash or signal light that blinks (by CSS): where, how big, what colour. */
export interface Flick { x: number; y: number; r: number; hot?: boolean }
/** depth: how far it slides, as a share of the sweep. The painter also gets its own width Lw (screen width + how far it travels). */
export interface PaintLayer<B extends Base> { depth: number; top: (c: B) => number; bottom: (c: B) => number
  paint: (c: B & { g: G; Lw: number; flicks: Flick[] }) => void
  /** it comes into its place, hidden behind a nearer layer until then: when, for how long (seconds), from how far below (px);
   *  or `across`, from how far to the right, rolling at one steady pace */
  rise?: { at: number; secs: number; from: (c: B) => number; across?: boolean
    /** where it ends up instead of its place, px to the right (less than 0: to the left, out of the picture) */
    to?: (c: B) => number
    /** rolling (with `across`): it turns as it goes, about this point, r px wide from its middle to its rim */
    turn?: (c: B & { Lw: number }) => { x: number; y: number; r: number } }
}
export interface SceneLook {
  /** how far the camera travels, in screen widths */
  sweep: number
  /** the slide: how long, once or back and forth, eased or steady */
  pan: KeyframeAnimationOptions
  /** film grain (0 = none) and the dark frame around the edges (0 = none, "r,g,b" its colour) */
  grain: number; vignette: number; edge: string
  /** where the light comes from, across the screen (0 left, 1 right): men are lit on the side facing it */
  sun: number
}

/** Paints the layers into host, far to near (replacing what was there), and starts them sliding on one clock. Returns the running slides. */
export function paintLayers<B extends Base>(host: HTMLElement, base: B, layers: PaintLayer<B>[], o: SceneLook): Animation[] {
  host.textContent = ''
  const { W, H } = base
  // how far the nearest layers travel: a share of the screen width (a narrow phone still gets a fair sweep)
  const sweep = Math.max(W, 560) * o.sweep
  // Sharpness: device pixels up to 2x, but keep the total pixel count modest (phones, GPU-less laptops)
  let area = 0
  for (const L of layers) area += (W + L.depth * sweep) * Math.max(1, L.bottom(base) - L.top(base))
  const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1, Math.sqrt(9e6 / area)))
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const anims: Animation[] = [], t0 = document.timeline?.currentTime ?? null
  const R = rng(7)
  for (const L of layers) {
    const travel = Math.max(0, Math.round(L.depth * sweep)), Lw = W + travel
    const y0 = Math.max(0, Math.floor(L.top(base))), y1 = Math.min(H, Math.ceil(L.bottom(base)))
    const wrap = document.createElement('div'); wrap.className = 'p-layer'
    wrap.style.width = Lw + 'px'; wrap.style.height = (y1 - y0) + 'px'; wrap.style.top = y0 + 'px'
    const cv = document.createElement('canvas')
    cv.width = Math.round(Lw * dpr); cv.height = Math.round((y1 - y0) * dpr); cv.style.width = Lw + 'px'; cv.style.height = (y1 - y0) + 'px'
    const g = cv.getContext('2d')!; g.setTransform(dpr, 0, 0, dpr, 0, -y0 * dpr)
    F.setCtx(g)
    const flicks: Flick[] = []
    sunX = W * o.sun + travel / 2 // as the scene looks halfway through the slide
    try { L.paint({ ...base, g, Lw, flicks }) } finally { F.sunFrom('left') }
    wrap.appendChild(cv)
    for (const f of flicks) {
      const d = document.createElement('i'); d.className = 'p-flick' + (f.hot ? ' hot' : '')
      d.style.left = (f.x - f.r) + 'px'; d.style.top = (f.y - y0 - f.r) + 'px'; d.style.width = d.style.height = f.r * 2 + 'px'
      d.style.animationDuration = (0.7 + R() * 0.9).toFixed(2) + 's'; d.style.animationDelay = (-R() * 2).toFixed(2) + 's'
      wrap.appendChild(d)
    }
    host.appendChild(wrap)
    const T = L.rise?.turn?.({ ...base, Lw }), far = Math.round(L.rise?.from(base) ?? 0), end = Math.round(L.rise?.to?.(base) ?? 0), axis = L.rise?.across ? 'X' : 'Y', spun = (d: number) => (T ? ` rotate(${(d / T.r).toFixed(3)}rad)` : '')
    if (T) cv.style.transformOrigin = `${T.x}px ${T.y - y0}px`
    if (L.rise && !still && cv.animate) anims.push(cv.animate([{ transform: `translate${axis}(${far}px)${spun(far)}` }, { transform: `translate${axis}(${end}px)${spun(end)}` }], { delay: L.rise.at * 1000, duration: L.rise.secs * 1000, easing: L.rise.across ? 'linear' : 'cubic-bezier(.2,.9,.3,1)', fill: 'both' }))
    else if (end) cv.style.transform = `translate${axis}(${end}px)`
    // its lights only flicker once it has come up
    if (L.rise && !still) for (const d of wrap.querySelectorAll('i')) anims.push(d.animate([{ visibility: 'hidden' }, { visibility: 'hidden' }], (L.rise.at + L.rise.secs * 0.6) * 1000))
    if (travel && !still && wrap.animate) {
      const a = wrap.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${-travel}px)` }], o.pan)
      if (t0 !== null) a.startTime = t0 // every layer on the same clock
      anims.push(a)
    }
  }
  // grain and a dark frame sit still on top, so the words read
  const ov = document.createElement('canvas'); ov.className = 'p-layer'
  const od = Math.min(dpr, 1.25)
  ov.width = Math.round(W * od); ov.height = Math.round(H * od); ov.style.width = W + 'px'; ov.style.height = H + 'px'; ov.style.top = '0'
  const g = ov.getContext('2d')!; g.setTransform(od, 0, 0, od, 0, 0)
  const RG = rng(99)
  for (let i = 0; i < 2400 * o.grain; i++) { g.fillStyle = RG() < 0.5 ? 'rgba(0,0,0,.07)' : 'rgba(255,240,210,.05)'; g.fillRect(RG() * W, RG() * H, 1.4, 1.4) }
  const vg = g.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.3, W / 2, H * 0.55, Math.max(W, H) * 0.75)
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(${o.edge},${o.vignette})`); g.fillStyle = vg; g.fillRect(0, 0, W, H)
  host.appendChild(ov)
  return anims
}

// ---------------------------------------------------------------- painting helpers
// A fixed seed per layer, so the scene is the same picture every time.
export function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 } }
let sunX = 0
/** The two sides as they look in the battle: light and shade, gear in its own colours. */
export const khaki = () => F.dressed({ ...F.BASE_PAL.khaki, side: 'khaki' }), olive = () => F.dressed({ ...F.BASE_PAL.olive, side: 'olive' })
/** The enemy's man, or tank: drawn as the enemy's own unit where the game names one (LOOK.foes). */
export const foe = (kind: F.FigKind, prone = false, P = olive()) => F.figure(kind, 'side', prone, P, false, false, null, LOOK.foes[(kind === 'rifleAim' ? 'rifle' : kind) as keyof typeof LOOK.foes])
export const foeTank = (hull: number, turret: number, kick = 0, melt = 0, P = olive()) => F.drawTank(hull, turret, P, 0, kick, melt, F.tankLookOf(LOOK.foes.tank ?? ''))
export const put = (g: G, x: number, y: number, k: number, flip: boolean, draw: () => void, rot = 0) => {
  F.sunFrom(x < sunX ? 'right' : 'left')
  g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(flip ? -k : k, k); draw(); g.restore()
}
export function ridge(g: G, Lw: number, yBot: number, y0: number, amp: number, col: string, seed: number, flat: boolean, u: number) {
  const r = rng(seed); g.fillStyle = col; g.beginPath(); g.moveTo(0, yBot)
  let x = 0, y = y0
  g.lineTo(0, y)
  while (x < Lw) {
    const step = (40 + r() * 120) * u; x += step
    if (flat && r() < 0.35) { const top = y0 - amp * (0.7 + r() * 0.5); g.lineTo(x - step * 0.75, top); g.lineTo(x, top) }
    else { y = y0 - r() * amp * 0.35; g.lineTo(x, y) }
  }
  g.lineTo(Lw, yBot); g.closePath(); g.fill()
}
export function dune(g: G, Lw: number, y0: number, yBot: number, c0: string, c1: string, seed: number, u: number, amp = 22) {
  const r = rng(seed), gr = g.createLinearGradient(0, y0 - 30 * u, 0, yBot); gr.addColorStop(0, c0); gr.addColorStop(1, c1)
  g.fillStyle = gr; g.beginPath(); g.moveTo(0, yBot); g.lineTo(0, y0)
  for (let x = 0; x <= Lw + 60 * u; x += 60 * u) g.lineTo(x, y0 - Math.sin(x / (Lw * 0.22) + r() * 0.4 + seed) * amp * u - r() * 6 * u)
  g.lineTo(Lw, yBot); g.closePath(); g.fill()
}
export function smoke(g: G, x: number, y: number, h: number, wide: number, dark: number, fire: boolean) {
  const r = rng(Math.round(x + y))
  for (let i = 0; i < 26; i++) {
    const t = i / 25, cx = x + Math.sin(t * 3 + r()) * wide * 0.3 + t * t * wide * 1.6, cy = y - t * h, rad = wide * (0.35 + t * 0.9) * (0.8 + r() * 0.4)
    g.fillStyle = `rgba(${40 + dark * 30},${34 + dark * 26},${28 + dark * 20},${0.5 - t * 0.38})`
    g.beginPath(); g.arc(cx, cy, rad, 0, TAU); g.fill()
  }
  if (fire) { const fg = g.createRadialGradient(x, y, 0, x, y, wide * 0.9); fg.addColorStop(0, 'rgba(255,190,90,.9)'); fg.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = fg; g.beginPath(); g.arc(x, y, wide * 0.9, 0, TAU); g.fill() }
}
export function tracer(g: G, x0: number, y0: number, x1: number, y1: number, col: string, u: number) {
  const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, rgba(col, 0)); gr.addColorStop(1, rgba(col, 0.95))
  g.strokeStyle = gr; g.lineWidth = 2.2 * u; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke()
}
export function plane(g: G, x: number, y: number, s: number) {
  g.fillStyle = 'rgba(30,24,18,.8)'; g.beginPath()
  g.moveTo(x - 3 * s, y); g.lineTo(x + 3 * s, y - 0.25 * s); g.lineTo(x + 3 * s, y + 0.25 * s); g.closePath(); g.fill()
  g.beginPath(); g.moveTo(x + 0.4 * s, y); g.lineTo(x - 0.6 * s, y - 2.4 * s); g.lineTo(x - 1.2 * s, y - 2.4 * s); g.lineTo(x - 0.9 * s, y); g.closePath(); g.fill()
  g.beginPath(); g.moveTo(x - 2.4 * s, y); g.lineTo(x - 3 * s, y - 1 * s); g.lineTo(x - 3.3 * s, y - 1 * s); g.lineTo(x - 3 * s, y); g.closePath(); g.fill()
}
export function sandbags(g: G, x: number, y: number, k: number) {
  for (let i = 0; i < 3; i++) F.ell(x + (i - 1) * 3.2 * k, y, 1.9 * k, 1.1 * k, '#8f7a52', 'rgba(40,30,18,.7)', 0.4 * k)
  F.ell(x - 1.6 * k, y - 1.7 * k, 1.9 * k, 1.1 * k, '#9c875c', 'rgba(40,30,18,.7)', 0.4 * k)
  F.ell(x + 1.6 * k, y - 1.7 * k, 1.9 * k, 1.1 * k, '#94805a', 'rgba(40,30,18,.7)', 0.4 * k)
}
/** A soldier caught by a blast: his stump toppling, arms, legs, head, helmet and gun hanging in the air. */
export function blownApart(g: G, x: number, y: number, k: number, P: F.Pal, kind: F.FigKind, seed: number) {
  const R = rng(seed)
  put(g, x + 9 * k, y + 2 * k, k, false, () => F.figure(kind, 'side', false, P, true), 0.5)
  const bits: F.ChunkShape[] = ['arm', 'leg', 'head', 'gun', 'arm']
  bits.forEach((b, i) => {
    const a = -Math.PI * (0.15 + (i / bits.length) * 0.7) + (R() - 0.5) * 0.3, d = (14 + R() * 12) * k
    put(g, x + Math.cos(a) * d, y - 8 * k + Math.sin(a) * d, k, R() < 0.5, () => F.drawChunkShape(b, kind, P), R() * TAU)
  })
  put(g, x - 6 * k, y - 30 * k, k, false, () => F.drawHelmet(P, kind), 2.4)
}
export function burst(g: G, x: number, y: number, r: number) {
  const R = rng(Math.round(x * 3 + y))
  const gr = g.createRadialGradient(x, y, 0, x, y, r * 1.6); gr.addColorStop(0, 'rgba(255,236,170,.95)'); gr.addColorStop(0.35, 'rgba(255,150,60,.8)'); gr.addColorStop(1, 'rgba(120,50,20,0)')
  g.fillStyle = gr; g.beginPath()
  for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU, rr = r * (i % 2 ? 0.55 : 1.1 + R() * 0.5); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8) }
  g.closePath(); g.fill()
  g.fillStyle = '#2a2014'
  for (let i = 0; i < 12; i++) { const a = -Math.PI * (0.1 + R() * 0.8), d = r * (0.9 + R() * 1.1); g.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, (2 + R() * 4) * r / 40, (2 + R() * 3) * r / 40) }
}
export function flash(g: G, x: number, y: number, r: number) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,245,200,1)'); gr.addColorStop(0.5, 'rgba(255,190,80,.8)'); gr.addColorStop(1, 'rgba(255,120,40,0)')
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill()
}
