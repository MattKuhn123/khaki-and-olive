// Title screen (decided with Matt, 2026-12-08): a shape-drawn battle scene with the big stencil
// title. It opens silent ("press anywhere": browsers only allow sound after a press); the first
// press starts Theme 5 and slams the title in, Start fades Theme 5 out with the picture and opens the
// operations list.
//
// Parallax (Matt 2026-12-08): the battle is frozen mid-action and the camera slowly pans across
// it. The scene is painted ONCE into depth layers (sky, far mesas, olive ridge, mid dune, near
// charge, foreground wire), each its own canvas a little wider than the screen. The browser then
// slides each layer with a transform animation, the nearer the further. No per-frame drawing in
// JavaScript at all, so the music synth on the main thread isn't disturbed (phones crackled
// when the map kept redrawing) and a laptop without a graphics chip only moves pictures around.
import * as F from '../render/figures'
import { rgba } from '../render/renderer'
import { TITLE, type TitleSettings } from '../data/title'

const TAU = Math.PI * 2
/** The settings in use: src/data/title.ts, or the title lab's while it tunes them. */
let T: TitleSettings = TITLE
export function setTitleSettings(t: TitleSettings) { T = t }
export const titleSettings = () => T

/** The title's lettering, slam, shake and words (CSS variables on #title, read by dossier.css). */
export function applyTitleLook(el: HTMLElement) {
  const v = (k: string, val: string) => el.style.setProperty(k, val)
  v('--t-size', String(T.logo.size)); v('--t-khaki', T.logo.khaki); v('--t-olive', T.logo.olive)
  v('--t-top', T.logo.top + 'vh'); v('--t-faint', String(T.logo.faint))
  v('--t-slam', T.slam.seconds + 's'); v('--t-from', String(T.slam.from)); v('--t-shake', String(T.slam.shake))
  v('--t-start-delay', T.slam.startDelay + 's'); v('--t-blink', T.words.blink + 's')
  const words: [string, string][] = [['.t-k', T.logo.first], ['.t-amp', T.logo.and], ['.t-o', T.logo.second]]
  for (const [sel, text] of words) { const e = el.querySelector<HTMLElement>(sel); if (e) { e.textContent = text; e.hidden = !text } }
  el.querySelector('.t-logo')?.setAttribute('aria-label', [T.logo.first, T.logo.and === '&' ? 'and' : T.logo.and, T.logo.second].filter(Boolean).join(' '))
  const press = el.querySelector('.t-press'), start = el.querySelector('.t-start')
  if (press) press.textContent = T.words.press
  if (start) start.textContent = T.words.start
}
// A fixed seed per layer, so the scene is the same picture every time.
export function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 } }

type G = CanvasRenderingContext2D
/** What a layer painter knows: its own width Lw (screen width + how far it travels), the screen. */
interface Ctx { g: G; Lw: number; W: number; H: number; u: number; hz: number; portrait: boolean }
interface Layer { depth: keyof TitleSettings['depth']; top: (c: Omit<Ctx, 'g' | 'Lw'>) => number; bottom: (c: Omit<Ctx, 'g' | 'Lw'>) => number; paint: (c: Ctx) => void }

let anims: Animation[] = []

/** Builds the layered scene inside host (replacing any earlier one) and starts the slow pan. */
export function paintTitleScene(host: HTMLElement) {
  const W = host.clientWidth, H = host.clientHeight
  if (!W || !H) return
  for (const a of anims) a.cancel()
  anims = []; host.textContent = ''
  const portrait = H > W
  // u = one figure-scale unit; the scene is laid out in fractions of the screen
  const u = Math.min(W / 1000, H / 620) * (portrait ? 1.55 : 1)
  const hz = H * (portrait ? T.ground.horizonPhone : T.ground.horizon) // horizon
  const base = { W, H, u, hz, portrait }
  // how far the nearest layers travel: a share of the screen width (a narrow phone still gets a fair sweep)
  const sweep = Math.max(W, 560) * T.pan.sweep
  // Sharpness: device pixels up to 2x, but keep the total pixel count modest (phones, GPU-less laptops)
  let area = 0
  for (const L of LAYERS) area += (W + T.depth[L.depth] * sweep) * Math.max(1, L.bottom(base) - L.top(base))
  const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1, Math.sqrt(9e6 / area)))
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const t0 = document.timeline?.currentTime ?? null

  for (const L of LAYERS) {
    const travel = Math.max(0, Math.round(T.depth[L.depth] * sweep)), Lw = W + travel
    const y0 = Math.max(0, Math.floor(L.top(base))), y1 = Math.min(H, Math.ceil(L.bottom(base)))
    const cv = document.createElement('canvas'); cv.className = 't-layer'
    cv.width = Math.round(Lw * dpr); cv.height = Math.round((y1 - y0) * dpr)
    cv.style.width = Lw + 'px'; cv.style.height = (y1 - y0) + 'px'; cv.style.top = y0 + 'px'
    const g = cv.getContext('2d')!; g.setTransform(dpr, 0, 0, dpr, 0, -y0 * dpr)
    F.setCtx(g)
    L.paint({ g, Lw, ...base })
    host.appendChild(cv)
    if (travel && !still && cv.animate) {
      const a = cv.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${-travel}px)` }], { duration: T.pan.seconds * 1000, iterations: Infinity, direction: 'alternate', easing: T.pan.ease })
      if (t0 !== null) a.startTime = t0 // every layer on the same clock
      anims.push(a)
    }
  }
  // grain and a dark frame sit still on top, so the title reads
  const ov = document.createElement('canvas'); ov.className = 't-layer'
  const od = Math.min(dpr, 1.25)
  ov.width = Math.round(W * od); ov.height = Math.round(H * od); ov.style.width = W + 'px'; ov.style.height = H + 'px'; ov.style.top = '0'
  const g = ov.getContext('2d')!; g.setTransform(od, 0, 0, od, 0, 0)
  const R = rng(99)
  for (let i = 0; i < 2400 * T.scene.grain; i++) { g.fillStyle = R() < 0.5 ? 'rgba(0,0,0,.07)' : 'rgba(255,240,210,.05)'; g.fillRect(R() * W, R() * H, 1.4, 1.4) }
  const vg = g.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.3, W / 2, H * 0.55, Math.max(W, H) * 0.75)
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(10,9,6,${T.scene.vignette})`); g.fillStyle = vg; g.fillRect(0, 0, W, H)
  host.appendChild(ov)
}

/** Stops the pan (the title is gone); the next paintTitleScene starts it again. */
export function stopTitleScene() { for (const a of anims) a.cancel(); anims = [] }

// ---------------------------------------------------------------- the layers, far to near
const kh = () => F.BASE_PAL.khaki, ol = () => F.BASE_PAL.olive
export const put = (g: G, x: number, y: number, k: number, flip: boolean, draw: () => void, rot = 0) => {
  g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(flip ? -k : k, k); draw(); g.restore()
}

const LAYERS: Layer[] = [
  // ---- sky: a hot dusk, dust in the air; barely moves ----
  {
    depth: 'sky', top: () => 0, bottom: c => c.hz + 2,
    paint: ({ g, Lw, u, hz, portrait }) => {
      const sky = g.createLinearGradient(0, 0, 0, hz)
      sky.addColorStop(0, T.sky.top); sky.addColorStop(0.45, T.sky.mid); sky.addColorStop(0.82, T.sky.low); sky.addColorStop(1, T.sky.horizon)
      g.fillStyle = sky; g.fillRect(0, 0, Lw, hz + 2)
      // the phone's narrower sky keeps the sun a little further right
      const sunX = Lw * Math.min(0.97, T.sky.sunAcross + (portrait ? 0.04 : 0)), sunY = hz - T.sky.sunHeight * u
      const glow = g.createRadialGradient(sunX, sunY, 0, sunX, sunY, 360 * u)
      glow.addColorStop(0, `rgba(255,214,140,${T.sky.sunGlow})`); glow.addColorStop(1, 'rgba(255,170,90,0)')
      g.fillStyle = glow; g.fillRect(0, 0, Lw, hz + 2)
      g.fillStyle = T.sky.sun; g.beginPath(); g.arc(sunX, sunY, T.sky.sunSize * u, 0, TAU); g.fill()
    },
  },
  // ---- far mesas, smoke columns from the fighting beyond, bombers frozen overhead ----
  {
    depth: 'mesas', top: c => c.hz - 440 * c.u, bottom: c => c.hz + 44 * c.u,
    paint: ({ g, Lw, u, hz }) => {
      ridge(g, Lw, hz + 44 * u, hz, 70 * u, T.ground.mesaFar, 3, true, u)
      ridge(g, Lw, hz + 44 * u, hz + 14 * u, 30 * u, T.ground.mesaNear, 11, false, u)
      const R = rng(21)
      for (const [fx, h, w, d, fire] of [[0.1, 300, 34, 1, 1], [0.33, 220, 24, 2, 0], [0.55, 260, 28, 1, 1], [0.8, 340, 40, 0, 1], [0.95, 200, 22, 2, 0]] as const)
      { const y = hz + (2 + R() * 6) * u; if (T.scene.smoke) smoke(g, Lw * fx, y, h * u, w * u, d, !!fire) }
      if (T.scene.bombers) for (const [fx, fy, s] of [[0.3, 0.28, 1], [0.37, 0.24, 0.8], [0.72, 0.18, 0.9]] as const) plane(g, Lw * fx, hz * fy, 9 * u * s)
      // a far shell burst on the skyline and flak puffs, all hanging still
      flash(g, Lw * 0.46, hz + 4 * u, 18 * u)
      g.fillStyle = 'rgba(40,32,26,.55)'
      for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(Lw * (0.25 + R() * 0.55), hz * (0.15 + R() * 0.25), (4 + R() * 5) * u, 0, TAU); g.fill() }
      // heat haze along the skyline
      const haze = g.createLinearGradient(0, hz - 20 * u, 0, hz + 44 * u); haze.addColorStop(0, 'rgba(217,146,74,0)'); haze.addColorStop(0.6, 'rgba(217,146,74,.2)'); haze.addColorStop(1, 'rgba(217,146,74,.1)')
      g.fillStyle = haze; g.fillRect(0, hz - 20 * u, Lw, 64 * u)
    },
  },
  // ---- the olive ridge: armor and dug-in riflemen firing back, a burning wreck ----
  {
    depth: 'ridge', top: c => c.hz - 120 * c.u, bottom: c => c.hz + 150 * c.u,
    paint: ({ g, Lw, u, hz, portrait }) => {
      dune(g, Lw, hz + 30 * u, hz + 150 * u, T.ground.ridgeSand, T.ground.ridgeShade, 2, u)
      const tk = 3.4 * u
      // a burning olive wreck, sagging
      const wx = Lw * 0.22, wy = hz + 40 * u
      smoke(g, wx, wy - 8 * u, 120 * u, 16 * u, 2, true)
      put(g, wx, wy, tk * 0.9, false, () => F.drawTank(Math.PI - 0.6, Math.PI + 0.4, F.CHAR, 0, 0, 0.45))
      // live olive tanks, one taking a hit, one firing
      const tx = Lw * (portrait ? 0.7 : 0.66), ty = hz + 36 * u
      put(g, tx, ty, tk, false, () => F.drawTank(Math.PI - 0.25, Math.PI - 0.1, ol(), 0, 0))
      burst(g, tx - 92 * u, ty - 6 * u, 46 * u)
      flash(g, tx - 62 * u, ty - 24 * u, 14 * u)
      const t2 = Lw * 0.9
      put(g, t2, hz + 44 * u, tk * 1.05, false, () => F.drawTank(Math.PI + 0.2, Math.PI - 0.15, ol(), 0, 2))
      flash(g, t2 - 70 * u, hz + 24 * u, 18 * u)
      // sandbags and olive riflemen behind them, small with distance
      for (const [fx, fy] of [[0.42, 54], [0.47, 58], [0.52, 50], [0.78, 52], [0.83, 56]] as const) {
        put(g, Lw * fx, hz + fy * u, 2.4 * u, true, () => F.figure('rifleAim', 'side', false, ol()))
        flash(g, Lw * fx - 16 * u, hz + (fy - 8) * u, 4 * u)
        sandbags(g, Lw * fx - 6 * u, hz + (fy + 2) * u, 2.4 * u)
      }
      put(g, Lw * 0.36, hz + 62 * u, 2.4 * u, true, () => F.figure('mg', 'side', true, ol()))
      flash(g, Lw * 0.36 - 20 * u, hz + 58 * u, 5 * u)
    },
  },
  // ---- mid dune: khaki working forward, tracers both ways, a rocket in flight, a blast ----
  {
    depth: 'dune', top: c => c.hz - 40 * c.u, bottom: c => c.H,
    paint: ({ g, Lw, H, u, hz, portrait }) => {
      const dy = hz + (portrait ? 120 : 95) * u
      dune(g, Lw, dy, H, T.ground.duneSand, T.ground.duneShade, 5, u)
      const R = rng(31)
      for (let i = 0; i < 70; i++) {
        const x = R() * Lw, y = dy + 20 * u + R() * (H - dy), r = (1 + R() * 3) * u * (y / H)
        g.fillStyle = R() < 0.5 ? 'rgba(70,48,24,.35)' : 'rgba(240,214,160,.25)'; g.beginPath(); g.ellipse(x, y, r * 1.6, r, 0, 0, TAU); g.fill()
      }
      // tracers to and from the ridge
      g.lineCap = 'round'
      tracer(g, Lw * 0.12, dy + 40 * u, Lw * 0.4, hz + 40 * u, '#ffe3a0', u)
      tracer(g, Lw * 0.3, dy + 30 * u, Lw * 0.6, hz + 30 * u, '#ffe3a0', u)
      tracer(g, Lw * 0.62, dy + 50 * u, Lw * 0.85, hz + 36 * u, '#ffe3a0', u)
      tracer(g, Lw * 0.5, hz + 50 * u, Lw * 0.28, dy + 30 * u, '#ff9b6a', u)
      tracer(g, Lw * 0.8, hz + 54 * u, Lw * 0.6, dy + 40 * u, '#ff9b6a', u)
      // a rocket on its way to the tank
      const rx = Lw * (portrait ? 0.6 : 0.56), ry = hz + 62 * u
      g.fillStyle = 'rgba(220,210,190,.5)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(rx - i * 12 * u, ry + i * 4 * u, (3 + i * 1.3) * u, 0, TAU); g.fill() }
      g.fillStyle = '#4a4a3a'; g.beginPath(); g.ellipse(rx, ry, 7 * u, 2.6 * u, -0.3, 0, TAU); g.fill()
      // khaki at the middle distance
      const k = (portrait ? 4 : 3.5) * u * T.scene.duneSize, gy = portrait ? Math.max(dy + 46 * u, H * 0.72) : dy + 30 * u
      const men: [number, number, F.FigKind, boolean][] = [[0.08, 4, 'rifle', false], [0.2, -6, 'mg', true], [0.34, 2, 'rifleAim', false], [0.48, -4, 'rifle', false], [0.66, 6, 'bazooka', false], [0.76, -2, 'rifle', false], [0.9, 4, 'rifleAim', false]]
      for (const [fx, d, kind, prone] of men) {
        const x = Lw * fx, y = gy + d * u
        put(g, x, y, k, false, () => F.figure(kind, 'side', prone, kh()))
        if (kind === 'rifleAim') flash(g, x + 16 * k, y - 8 * k, 3 * k)
        if (kind === 'mg') flash(g, x + 15 * k, y - 3 * k, 3.4 * k)
      }
      // a shell bursting among them, a man's pieces hanging in the air
      const bx = Lw * 0.57, by = gy - 4 * u
      burst(g, bx, by, 34 * u)
      blownApart(g, bx, by, k, kh(), 'rifle', 41)
    },
  },
  // ---- the near charge: big khaki figures storming left to right, a blast beside them ----
  {
    depth: 'charge', top: c => c.H * (c.portrait ? 0.66 : 0.62), bottom: c => c.H,
    paint: ({ g, Lw, H, u, portrait }) => {
      const gy = H * (portrait ? 0.9 : 0.93), lip = gy - 22 * u
      dune(g, Lw, lip, H, T.ground.chargeSand, T.ground.chargeShade, 8, u, 12)
      const R = rng(51)
      for (let i = 0; i < 40; i++) {
        const x = R() * Lw, y = lip + 18 * u + R() * (H - lip), r = (2 + R() * 3) * u
        g.fillStyle = R() < 0.5 ? 'rgba(60,40,20,.3)' : 'rgba(240,214,160,.2)'; g.beginPath(); g.ellipse(x, y, r * 1.6, r, 0, 0, TAU); g.fill()
      }
      const fk = 6.4 * u * T.scene.chargeSize
      const men: [number, number, F.FigKind, boolean, number][] = portrait
        ? [[0.12, 0, 'rifle', false, 1], [0.34, -14, 'bazooka', false, 0.92], [0.52, 6, 'rifle', false, 1.05], [0.72, -10, 'rifleAim', false, 0.95], [0.9, 2, 'rifle', false, 1]]
        : [[0.05, 0, 'rifle', false, 1], [0.19, -14, 'rifleAim', false, 0.95], [0.33, 4, 'bazooka', false, 1.04], [0.47, -8, 'rifle', false, 0.98], [0.7, -12, 'mg', true, 0.95], [0.84, 6, 'rifle', false, 1.06], [0.97, -10, 'rifleAim', false, 0.94]]
      men.sort((a, b) => a[1] - b[1]) // far first
      for (const [fx, dy, kind, prone, sc] of men) {
        const k = fk * sc, x = Lw * fx, y = gy + dy * u
        put(g, x, y, k, false, () => F.figure(kind, 'side', prone, kh()))
        if (kind === 'rifleAim') flash(g, x + 16 * k, y - 8 * k, 3 * k)
        if (kind === 'mg') flash(g, x + 15 * k, y - 3 * k, 3.4 * k)
      }
      // a mortar round landing just ahead of the line, frozen at its brightest
      const bx = Lw * (portrait ? 0.62 : 0.59), by = gy - 26 * u
      burst(g, bx, by, 34 * u)
      blownApart(g, bx, by, fk * 0.7, kh(), 'rifle', 77)
    },
  },
  // ---- foreground: wire and dark stones sliding past close to the lens ----
  {
    depth: 'wire', top: c => c.H * 0.8, bottom: c => c.H,
    paint: ({ g, Lw, H, u }) => {
      const R = rng(61)
      // dark stones and a crater lip along the bottom edge
      g.fillStyle = '#3a2a1a'
      for (let x = -20 * u; x < Lw; x += (90 + R() * 160) * u) {
        const w = (40 + R() * 70) * u, h = (14 + R() * 22) * u
        g.beginPath(); g.ellipse(x, H + 4 * u, w, h, 0, Math.PI, 0); g.fill()
      }
      // barbed-wire posts and strands
      const posts: number[] = []
      for (let x = Lw * 0.03; x < Lw; x += (150 + R() * 120) * u) posts.push(x)
      const py = H - 4 * u
      g.strokeStyle = '#2a2016'; g.lineCap = 'butt'
      for (const x of posts) { g.lineWidth = 6 * u; g.beginPath(); g.moveTo(x, py); g.lineTo(x + 6 * u, py - 64 * u); g.stroke() }
      g.lineWidth = 1.6 * u; g.strokeStyle = 'rgba(30,24,16,.9)'
      for (const sag of [52, 30]) for (let i = 0; i < posts.length - 1; i++) {
        const a = posts[i], b = posts[i + 1], ya = py - sag * u + (sag > 40 ? -6 : 0) * u
        g.beginPath(); g.moveTo(a + 5 * u, ya); g.quadraticCurveTo((a + b) / 2, ya + 14 * u, b + 5 * u, ya); g.stroke()
        for (let t = 0.1; t < 1; t += 0.12) { const x = a + (b - a) * t, y = ya + 14 * u * 2 * t * (1 - t) * 1.0; g.beginPath(); g.moveTo(x - 3 * u, y - 3 * u); g.lineTo(x + 3 * u, y + 3 * u); g.moveTo(x + 3 * u, y - 3 * u); g.lineTo(x - 3 * u, y + 3 * u); g.stroke() }
      }
    },
  },
]

// ---------------------------------------------------------------- painting helpers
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
