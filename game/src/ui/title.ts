// Title screen (decided with Matt, 2026-12-08): a still, shape-drawn battle scene with the big
// stencil title. It opens silent ("press anywhere": browsers only allow sound after a press);
// the first press starts Theme 5 and slams the title in, Start plays Theme 5's outro and opens
// the operations list.
import * as F from '../render/figures'
import { rgba } from '../render/renderer'

const TAU = Math.PI * 2
// A fixed seed, so the scene is the same picture every time.
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 } }

/** Paints the scene to fill the canvas (CSS size w x h, at device pixel ratio). */
export function paintTitleScene(cv: HTMLCanvasElement) {
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight
  if (!W || !H) return
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr)
  const g = cv.getContext('2d')!; g.setTransform(dpr, 0, 0, dpr, 0, 0)
  const R = rng(7), portrait = H > W
  // u = one figure-scale unit; the scene is laid out in fractions of the screen
  const u = Math.min(W / 1000, H / 620) * (portrait ? 1.55 : 1)
  const hz = H * (portrait ? 0.5 : 0.56) // horizon

  // ---- sky: a hot dusk, dust in the air ----
  const sky = g.createLinearGradient(0, 0, 0, hz)
  sky.addColorStop(0, '#1d1b14'); sky.addColorStop(0.45, '#4a2f1a'); sky.addColorStop(0.82, '#a5582a'); sky.addColorStop(1, '#d9924a')
  g.fillStyle = sky; g.fillRect(0, 0, W, hz + 2)
  const sunX = W * (portrait ? 0.7 : 0.66), sunY = hz - 40 * u
  const glow = g.createRadialGradient(sunX, sunY, 0, sunX, sunY, 360 * u)
  glow.addColorStop(0, 'rgba(255,214,140,.55)'); glow.addColorStop(1, 'rgba(255,170,90,0)')
  g.fillStyle = glow; g.fillRect(0, 0, W, hz + 2)
  g.fillStyle = '#f3d79a'; g.beginPath(); g.arc(sunX, sunY, 46 * u, 0, TAU); g.fill()

  // ---- far mesas ----
  const ridge = (y0: number, amp: number, col: string, seed: number, flat: boolean) => {
    const r = rng(seed); g.fillStyle = col; g.beginPath(); g.moveTo(0, H)
    let x = 0, y = y0
    g.lineTo(0, y)
    while (x < W) {
      const step = (40 + r() * 120) * u; x += step
      if (flat && r() < 0.35) { const top = y0 - amp * (0.7 + r() * 0.5); g.lineTo(x - step * 0.75, top); g.lineTo(x, top) }
      else { y = y0 - r() * amp * 0.35; g.lineTo(x, y) }
    }
    g.lineTo(W, H); g.closePath(); g.fill()
  }
  ridge(hz, 70 * u, '#5a3a24', 3, true)
  ridge(hz + 14 * u, 30 * u, '#7a5232', 11, false)

  // ---- smoke columns from the fighting beyond ----
  const smoke = (x: number, y: number, h: number, wide: number, dark: number, fire: boolean) => {
    const r = rng(Math.round(x + y))
    for (let i = 0; i < 26; i++) {
      const t = i / 25, cx = x + Math.sin(t * 3 + r()) * wide * 0.3 + t * t * wide * 1.6, cy = y - t * h, rad = wide * (0.35 + t * 0.9) * (0.8 + r() * 0.4)
      g.fillStyle = `rgba(${40 + dark * 30},${34 + dark * 26},${28 + dark * 20},${0.5 - t * 0.38})`
      g.beginPath(); g.arc(cx, cy, rad, 0, TAU); g.fill()
    }
    if (fire) { const fg = g.createRadialGradient(x, y, 0, x, y, wide * 0.9); fg.addColorStop(0, 'rgba(255,190,90,.9)'); fg.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = fg; g.beginPath(); g.arc(x, y, wide * 0.9, 0, TAU); g.fill() }
  }
  smoke(W * 0.16, hz + 4 * u, 300 * u, 34 * u, 1, true)
  smoke(W * 0.42, hz + 8 * u, 220 * u, 24 * u, 2, false)
  smoke(W * 0.9, hz + 2 * u, 340 * u, 40 * u, 0, true)

  // ---- the near desert: two dune bands and scattered stones ----
  const dune = (y0: number, c0: string, c1: string, seed: number) => {
    const r = rng(seed), gr = g.createLinearGradient(0, y0 - 30 * u, 0, H); gr.addColorStop(0, c0); gr.addColorStop(1, c1)
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, H); g.lineTo(0, y0)
    for (let x = 0; x <= W + 60; x += 60 * u) g.lineTo(x, y0 - Math.sin(x / (W * 0.33) + r() * 0.4 + seed) * 22 * u - r() * 6 * u)
    g.lineTo(W, H); g.closePath(); g.fill()
  }
  dune(hz + 30 * u, '#a77a46', '#8a6236', 2)
  dune(hz + (portrait ? 120 : 95) * u, '#c49a5e', '#9c7444', 5)
  for (let i = 0; i < 90; i++) {
    const x = R() * W, y = hz + 40 * u + R() * (H - hz), r = (1 + R() * 3) * u * (y / H)
    g.fillStyle = R() < 0.5 ? 'rgba(70,48,24,.35)' : 'rgba(240,214,160,.25)'; g.beginPath(); g.ellipse(x, y, r * 1.6, r, 0, 0, TAU); g.fill()
  }

  // ---- figures: drawn with the game's own figure code, just much bigger ----
  F.setCtx(g)
  const put = (x: number, y: number, k: number, flip: boolean, draw: () => void) => {
    g.save(); g.translate(x, y); g.scale(flip ? -k : k, k); draw(); g.restore()
  }
  const kh = F.BASE_PAL.khaki, ol = F.BASE_PAL.olive
  // olive armor on the far ridge, firing back, with a hit bursting beside it
  const tx = W * (portrait ? 0.74 : 0.76), ty = hz + 34 * u, tk = 3.4 * u
  put(tx, ty, tk, false, () => F.drawTank(Math.PI - 0.25, Math.PI - 0.1, ol, 0, 0))
  burst(g, tx - 92 * u, ty - 6 * u, 46 * u)
  flash(g, tx - 62 * u, ty - 24 * u, 14 * u)
  // olive riflemen dug in on the ridge, small with distance
  for (const [fx, fy] of [[0.58, 46], [0.63, 52], [0.86, 50]] as const) put(W * fx, hz + fy * u, 2.4 * u, true, () => F.figure('rifleAim', 'side', false, ol))

  // tracer fire across the scene
  g.lineCap = 'round'
  const tracer = (x0: number, y0: number, x1: number, y1: number, col: string) => {
    const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, rgba(col, 0)); gr.addColorStop(1, rgba(col, 0.95))
    g.strokeStyle = gr; g.lineWidth = 2.2 * u; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke()
  }
  tracer(W * 0.2, H * 0.8, W * 0.52, hz + 30 * u, '#ffe3a0')
  tracer(W * 0.28, H * 0.76, W * 0.66, hz + 20 * u, '#ffe3a0')
  tracer(W * 0.6, hz + 40 * u, W * 0.36, H * 0.72, '#ff9b6a')

  // khaki charging up the near dune, left to right
  const gy = H * (portrait ? 0.9 : 0.93), fk = 6.4 * u
  const men: [number, number, F.FigKind, boolean, number][] = portrait
    ? [[0.2, 0, 'rifle', false, 1], [0.5, -30, 'bazooka', false, 0.9], [0.78, 6, 'rifle', false, 1.05], [0.34, -66, 'rifle', false, 0.72], [0.64, -72, 'mg', true, 0.7]]
    : [[0.1, 0, 'rifle', false, 1], [0.27, -18, 'rifleAim', false, 0.95], [0.43, -6, 'bazooka', false, 1], [0.6, 8, 'rifle', false, 1.08], [0.22, -64, 'rifle', false, 0.72], [0.36, -78, 'mg', true, 0.66], [0.52, -70, 'rifle', false, 0.7]]
  men.sort((a, b) => a[1] - b[1]) // far first
  for (const [fx, dy, kind, prone, sc] of men) {
    const k = fk * sc, x = W * fx, y = gy + dy * u
    put(x, y, k, false, () => F.figure(kind, 'side', prone, kh))
    if (kind === 'rifleAim') flash(g, x + 16 * k, y - 8 * k, 3 * k)
  }
  // a rocket on its way to the tank
  const rx = W * (portrait ? 0.62 : 0.6), ry = hz + 62 * u
  g.fillStyle = 'rgba(220,210,190,.5)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(rx - i * 12 * u, ry + i * 4 * u, (3 + i * 1.3) * u, 0, TAU); g.fill() }
  g.fillStyle = '#4a4a3a'; g.beginPath(); g.ellipse(rx, ry, 7 * u, 2.6 * u, -0.3, 0, TAU); g.fill()

  // ---- haze, grain and a dark frame, so the title reads on top ----
  const haze = g.createLinearGradient(0, hz - 20 * u, 0, hz + 60 * u); haze.addColorStop(0, 'rgba(217,146,74,0)'); haze.addColorStop(0.5, 'rgba(217,146,74,.18)'); haze.addColorStop(1, 'rgba(217,146,74,0)')
  g.fillStyle = haze; g.fillRect(0, hz - 20 * u, W, 80 * u)
  for (let i = 0; i < 2400; i++) { g.fillStyle = R() < 0.5 ? 'rgba(0,0,0,.07)' : 'rgba(255,240,210,.05)'; g.fillRect(R() * W, R() * H, 1.4, 1.4) }
  const vg = g.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.3, W / 2, H * 0.55, Math.max(W, H) * 0.75)
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,9,6,.7)'); g.fillStyle = vg; g.fillRect(0, 0, W, H)
}

function burst(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
  const R = rng(Math.round(x * 3 + y))
  const gr = g.createRadialGradient(x, y, 0, x, y, r * 1.6); gr.addColorStop(0, 'rgba(255,236,170,.95)'); gr.addColorStop(0.35, 'rgba(255,150,60,.8)'); gr.addColorStop(1, 'rgba(120,50,20,0)')
  g.fillStyle = gr; g.beginPath()
  for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU, rr = r * (i % 2 ? 0.55 : 1.1 + R() * 0.5); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8) }
  g.closePath(); g.fill()
  g.fillStyle = '#2a2014'
  for (let i = 0; i < 12; i++) { const a = -Math.PI * (0.1 + R() * 0.8), d = r * (0.9 + R() * 1.1); g.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, (2 + R() * 4) * r / 40, (2 + R() * 3) * r / 40) }
}
function flash(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,245,200,1)'); gr.addColorStop(0.5, 'rgba(255,190,80,.8)'); gr.addColorStop(1, 'rgba(255,120,40,0)')
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill()
}
