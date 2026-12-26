// The ending: the last frame of the battle just won (the title's painted battle when replayed from the start page),
// then the camera pulls back, slowly, until the battlefield turns out to be a sandbox on a dark floor with a
// flashlight lying beside it. The last beat is the flashlight switching on. No words, no numbers.
// Tap anywhere skips it. Everything is drawn with canvas shapes like the rest of the game.
import { ENDING } from '../data/ending'
import { paintTitleScene, stopTitleScene } from './title'

const TAU = Math.PI * 2
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 } }
type G = CanvasRenderingContext2D

export interface EndingDeps {
  /** the last frame of the battle just won; it is what the camera pulls back from. None (replay from the start page): the title's painted battle stands in. */
  frame?: HTMLCanvasElement | null
  /** music: start the ending's song, play its outro, stop everything */
  music: { start(): void; outro(): void; stop(): void }
  /** called once when the ending is over (or tapped away) */
  done(): void
}

/** Where everything sits for a screen of this size: the sandbox (as it ends up), its wooden rim, and the flashlight. */
export function layout(W: number, H: number) {
  const portrait = H > W, s = portrait ? ENDING.endScalePhone : ENDING.endScale
  const cx = W / 2, cy = portrait ? H * 0.43 : H * 0.5
  const rim = Math.min(W, H) * 0.14 * s, hw = W * s / 2 + rim, hh = H * s / 2 + rim
  // the flashlight's lens, beside the box, pointing at its middle
  const lens = portrait ? { x: cx + W * 0.2, y: cy + hh + H * 0.055 } : { x: cx + hw + W * 0.05, y: cy + H * 0.11 }
  const angle = Math.atan2(cy - lens.y, cx - lens.x)
  const len = portrait ? W * 0.4 : W * 0.21
  return { portrait, s, cx, cy, rim, hw, hh, lens, angle, len, thick: len * 0.2, ty: cy - H / 2 }
}

function sized(cv: HTMLCanvasElement) {
  const W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return null
  const dpr = Math.min(1.5, window.devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr)
  const g = cv.getContext('2d')!; g.setTransform(dpr, 0, 0, dpr, 0, 0); return { g, W, H }
}

// ---------------------------------------------------------------- the floor, with the flashlight on it
function paintFloor(cv: HTMLCanvasElement) {
  const c = sized(cv); if (!c) return
  const { g, W, H } = c, L = layout(W, H), R = rng(11)
  g.fillStyle = '#4a3624'; g.fillRect(0, 0, W, H)
  const plank = Math.max(46, Math.min(W, H) * 0.13)
  for (let y = 0, i = 0; y < H; y += plank, i++) {
    g.fillStyle = `hsl(28 ${28 + R() * 8}% ${22 + R() * 6}%)`; g.fillRect(0, y, W, plank)
    g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke()
    for (let k = 0; k < 7; k++) { g.strokeStyle = `rgba(20,10,0,${0.08 + R() * 0.1})`; g.lineWidth = 1; const yy = y + R() * plank; g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(W * .3, yy + (R() - .5) * 8, W * .6, yy + (R() - .5) * 8, W, yy + (R() - .5) * 6); g.stroke() }
    for (let x = ((i * 0.37) % 1) * W * 0.8 + W * 0.1; x < W; x += W * (0.5 + R() * 0.3)) { g.strokeStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + plank); g.stroke() }
  }
  paintToys(g, W, H, L, R)
  // the flashlight: lens at L.lens, body running away behind it
  g.save(); g.translate(L.lens.x, L.lens.y); g.rotate(L.angle)
  const len = L.len, t = L.thick
  g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(-len * 0.45, t * 0.7, len * 0.62, t * 0.5, 0, 0, TAU); g.fill()
  const body = g.createLinearGradient(0, -t / 2, 0, t / 2); body.addColorStop(0, '#d8523c'); body.addColorStop(0.4, '#a82d1f'); body.addColorStop(1, '#4e120b')
  g.fillStyle = body; g.beginPath(); g.roundRect(-len, -t * 0.4, len * 0.82, t * 0.8, t * 0.22); g.fill()
  g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 2; for (let x = -len * 0.96; x < -len * 0.5; x += t * 0.28) { g.beginPath(); g.moveTo(x, -t * 0.36); g.lineTo(x, t * 0.36); g.stroke() }
  g.fillStyle = '#17181a'; g.beginPath(); g.roundRect(-len * 0.45, -t * 0.55, len * 0.12, t * 0.2, 3); g.fill() // the switch
  g.fillStyle = '#d9dadb'; g.beginPath(); g.roundRect(-len * 0.43, -t * 0.62, len * 0.07, t * 0.12, 3); g.fill()
  const head = g.createLinearGradient(0, -t * 0.7, 0, t * 0.7); head.addColorStop(0, '#eceff1'); head.addColorStop(0.5, '#a9afb5'); head.addColorStop(1, '#4c5157')
  g.fillStyle = head; g.beginPath(); g.moveTo(-len * 0.2, -t * 0.4); g.lineTo(-t * 0.06, -t * 0.72); g.lineTo(-t * 0.06, t * 0.72); g.lineTo(-len * 0.2, t * 0.4); g.closePath(); g.fill()
  g.fillStyle = '#34383d'; g.beginPath(); g.ellipse(-t * 0.06, 0, t * 0.12, t * 0.72, 0, 0, TAU); g.fill()
  const lens = g.createRadialGradient(-t * 0.04, 0, 1, -t * 0.04, 0, t * 0.6); lens.addColorStop(0, '#d9d3b0'); lens.addColorStop(1, '#6e6a52')
  g.fillStyle = lens; g.beginPath(); g.ellipse(-t * 0.04, 0, t * 0.08, t * 0.6, 0, 0, TAU); g.fill()
  g.restore()
}


// ---------------------------------------------------------------- toys strewn about: it is a child's sandbox
function paintToys(g: G, W: number, H: number, L: ReturnType<typeof layout>, R: () => number) {
  const u = Math.min(W, H) * (L.portrait ? 0.085 : 0.075)
  const at = L.portrait
    ? { bucket: [0.2 * W, 0.075 * H], shovel: [0.4 * W, 0.08 * H], ball: [0.62 * W, 0.07 * H], blocks: [0.84 * W, 0.085 * H], car: [0.22 * W, 0.9 * H] }
    : { bucket: [L.cx - L.hw - 0.12 * W, L.cy + 0.06 * H], shovel: [L.cx - L.hw - 0.05 * W, L.cy + 0.22 * H], ball: [L.cx - L.hw - 0.07 * W, L.cy - 0.25 * H], blocks: [L.cx + 0.1 * W, L.cy - L.hh - 0.09 * H], car: [L.cx - 0.16 * W, L.cy + L.hh + 0.08 * H] }
  const shadow = (x: number, y: number, rx: number, ry: number) => { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x + u * 0.12, y + u * 0.18, rx, ry, 0, 0, TAU); g.fill() }
  // spilled sand
  for (const [x, y, n] of [[at.bucket[0], at.bucket[1], 90], [L.cx, L.cy + L.hh + u * 0.5, 70], [L.cx - L.hw - u * 0.5, L.cy, 50]]) for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${196 + R() * 30 | 0},${160 + R() * 24 | 0},${100 + R() * 20 | 0},${0.5 + R() * 0.4})`; g.fillRect(x + (R() - 0.5) * u * 3.4, y + (R() - 0.5) * u * 2.4, 1.6 + R() * 1.6, 1.6 + R() * 1.6) }
  // bucket (on its side, tipped over) and shovel
  { const [x, y] = at.bucket; g.save(); g.translate(x, y); g.rotate(-0.5); shadow(0, 0, u * 0.9, u * 0.5)
    g.fillStyle = '#2f7fd1'; g.beginPath(); g.moveTo(-u * 0.7, -u * 0.55); g.lineTo(u * 0.7, -u * 0.8); g.lineTo(u * 0.7, u * 0.8); g.lineTo(-u * 0.7, u * 0.55); g.closePath(); g.fill()
    g.fillStyle = '#1a4f8c'; g.beginPath(); g.ellipse(u * 0.7, 0, u * 0.22, u * 0.8, 0, 0, TAU); g.fill(); g.fillStyle = '#c9a86a'; g.beginPath(); g.ellipse(u * 0.7, 0, u * 0.14, u * 0.62, 0, 0, TAU); g.fill()
    g.strokeStyle = '#1a4f8c'; g.lineWidth = u * 0.1; g.beginPath(); g.arc(0, -u * 0.6, u * 0.55, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); g.restore() }
  { const [x, y] = at.shovel; g.save(); g.translate(x, y); g.rotate(0.35); shadow(0, 0, u * 1, u * 0.3)
    g.fillStyle = '#f0c030'; g.fillRect(-u * 1.1, -u * 0.09, u * 1.2, u * 0.18); g.beginPath(); g.roundRect(u * 0.1, -u * 0.38, u * 0.8, u * 0.76, u * 0.2); g.fill()
    g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(-u * 1.1, u * 0.02, u * 1.2, u * 0.07); g.restore() }
  { const [x, y] = at.ball; shadow(x, y, u * 0.6, u * 0.55)
    const b = g.createRadialGradient(x - u * 0.2, y - u * 0.2, 1, x, y, u * 0.6); b.addColorStop(0, '#f0584a'); b.addColorStop(1, '#9a1f18'); g.fillStyle = b; g.beginPath(); g.arc(x, y, u * 0.6, 0, TAU); g.fill()
    g.fillStyle = '#f2ead0'; g.beginPath(); g.arc(x, y, u * 0.6, -0.4, 0.5); g.lineTo(x, y); g.fill() }
  { const [x, y] = at.blocks
    for (const [dx, dy, c, a] of [[-u * 0.6, 0, '#e2b43a', -0.2], [u * 0.25, u * 0.15, '#3a8f4c', 0.25], [-u * 0.1, -u * 0.75, '#c8452f', 0.1]] as [number, number, string, number][]) {
      g.save(); g.translate(x + dx, y + dy); g.rotate(a); shadow(0, 0, u * 0.55, u * 0.4); g.fillStyle = c; g.fillRect(-u * 0.4, -u * 0.4, u * 0.8, u * 0.8)
      g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(-u * 0.4, -u * 0.4, u * 0.8, u * 0.14); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.5; g.strokeRect(-u * 0.4, -u * 0.4, u * 0.8, u * 0.8)
      g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(-u * 0.08, -u * 0.2, u * 0.16, u * 0.4); g.restore() } }
  { const [x, y] = at.car; g.save(); g.translate(x, y); g.rotate(L.portrait ? -0.3 : 0.5); shadow(0, 0, u * 1.1, u * 0.55)
    g.fillStyle = '#d6372b'; g.beginPath(); g.roundRect(-u * 1, -u * 0.35, u * 2, u * 0.7, u * 0.18); g.fill(); g.fillStyle = '#e8584a'; g.beginPath(); g.roundRect(-u * 0.4, -u * 0.3, u * 0.9, u * 0.6, u * 0.16); g.fill()
    g.fillStyle = '#bcd7e8'; g.fillRect(-u * 0.25, -u * 0.2, u * 0.55, u * 0.4)
    g.fillStyle = '#17181a'; for (const wx of [-0.62, 0.62]) for (const wy of [-0.42, 0.42]) { g.beginPath(); g.ellipse(u * wx, u * wy, u * 0.2, u * 0.1, 0, 0, TAU); g.fill() }
    g.restore() }
}

// ---------------------------------------------------------------- the dark room, and the same room with the light on
function paintNight(cv: HTMLCanvasElement, lit: boolean) {
  const c = sized(cv); if (!c) return
  const { g, W, H } = c, L = layout(W, H)
  g.fillStyle = `rgba(4,5,12,${ENDING.night})`; g.fillRect(0, 0, W, H)
  if (!lit) return
  const reach = Math.hypot(W, H) * (L.portrait ? 0.62 : 0.55)
  // a cone with soft sides: several wedges, each a little narrower, add up; drawn small and scaled up so the steps blur away
  const K = 4, cone = (a: number, rgb: string) => {
    const m = document.createElement('canvas'); m.width = Math.ceil(W / K); m.height = Math.ceil(H / K); const q = m.getContext('2d')!
    const lx = L.lens.x / K, ly = L.lens.y / K, rr = reach / K, steps = 18
    const r = q.createRadialGradient(lx, ly, 0, lx, ly, rr); r.addColorStop(0, `rgba(${rgb},${a})`); r.addColorStop(0.5, `rgba(${rgb},${a * 0.7})`); r.addColorStop(1, `rgba(${rgb},0)`)
    q.fillStyle = r
    for (let i = 0; i < steps; i++) { const half = 0.62 * (1 - i / (steps + 2)); q.beginPath(); q.moveTo(lx, ly); q.arc(lx, ly, rr, L.angle - half, L.angle + half); q.closePath(); q.fill() }
    return m
  }
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'
  g.globalCompositeOperation = 'destination-out'; g.drawImage(cone(0.16, '255,236,170'), 0, 0, W, H) // the light cuts the dark away
  g.globalCompositeOperation = 'source-over'; g.drawImage(cone(0.02, '255,226,150'), 0, 0, W, H) // and warms what it lights
  const gl = g.createRadialGradient(L.lens.x, L.lens.y, 0, L.lens.x, L.lens.y, L.thick * 1.3); gl.addColorStop(0, 'rgba(255,250,225,.95)'); gl.addColorStop(1, 'rgba(255,230,150,0)')
  g.fillStyle = gl; g.beginPath(); g.arc(L.lens.x, L.lens.y, L.thick * 1.3, 0, TAU); g.fill()
}

/** The sandbox with the light on, as a small picture for the Theater. */
export function endingStill(w: number, h: number): HTMLCanvasElement {
  const layer = (paint: (cv: HTMLCanvasElement) => void) => {
    const cv = document.createElement('canvas'); cv.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px;visibility:hidden;pointer-events:none`
    document.body.appendChild(cv); paint(cv); cv.remove(); return cv
  }
  const out = layer(paintFloor), g = out.getContext('2d')!, L = layout(w, h)
  out.style.cssText = ''
  g.fillStyle = '#7a5630'; g.fillRect(L.cx - L.hw, L.cy - L.hh, L.hw * 2, L.hh * 2)
  g.fillStyle = '#c8a468'; g.fillRect(L.cx - L.hw + L.rim, L.cy - L.hh + L.rim, (L.hw - L.rim) * 2, (L.hh - L.rim) * 2)
  g.drawImage(layer(cv => paintNight(cv, true)), 0, 0, w, h)
  return out
}

// ---------------------------------------------------------------- the run
let live: { cleanup: () => void } | null = null
/** Whether the ending is on screen. */
export const endingOpen = () => !!live

export function runEnding(host: HTMLElement, deps: EndingDeps) {
  live?.cleanup()
  const $ = <T extends HTMLElement>(sel: string) => host.querySelector<T>(sel)!
  const floor = $<HTMLCanvasElement>('.e-floor'), world = $('.e-world'), zoom = $('.e-zoom'), rim = $('.e-rim'), stage = $('.e-stage'), scene = $('.e-scene'),
    night = $<HTMLCanvasElement>('.e-night'), lit = $<HTMLCanvasElement>('.e-lit'), black = $('.e-black')
  const timers: number[] = []
  const at = (secs: number, f: () => void) => { timers.push(window.setTimeout(f, secs * 1000)) }
  let over = false

  host.hidden = false; zoom.style.cssText = ''; world.style.cssText = ''; night.style.cssText = 'opacity:0'; lit.style.cssText = 'opacity:0'; black.style.cssText = 'opacity:1;transition:none'
  const paint = () => {
    if (deps.frame) { scene.textContent = ''; deps.frame.className = 'e-frame'; scene.appendChild(deps.frame) } else paintTitleScene(scene)
    rim.style.inset = `-${Math.min(host.clientWidth, host.clientHeight) * 0.14}px`
    paintFloor(floor); paintNight(night, false); paintNight(lit, true)
    // the sandbox sits where it ends up, on the floor; the camera (the world layer) starts close enough that it fills the screen
    const L = layout(host.clientWidth, host.clientHeight)
    zoom.style.transform = `translateY(${L.ty}px) scale(${L.s})`
    camera(L)
  }
  // The pull-back is a camera move: the floor, the toys and the sandbox all shrink together about one fixed point,
  // at an even rate in log scale (equal times halve the size equally), so nothing slides or drops onto anything.
  let pulled = 0, raf = 0
  const camera = (L = layout(host.clientWidth, host.clientHeight)) => {
    const z0 = 1 / L.s, z = Math.exp(Math.log(z0) * (1 - pulled))
    const f = z0 === 1 ? 0 : (z - 1) / (z0 - 1) // 1 at the start (box centered on screen), 0 at the end (box where layout puts it)
    const qx = L.cx + (host.clientWidth / 2 - L.cx) * f, qy = L.cy + (host.clientHeight / 2 - L.cy) * f
    world.style.transform = `translate(${qx - z * L.cx}px,${qy - z * L.cy}px) scale(${z})`
  }
  requestAnimationFrame(() => { paint(); void black.offsetWidth; black.style.transition = `opacity ${ENDING.fadeIn}s`; black.style.opacity = '0' })

  // 1. a beat on the battle, then the slow pull-back; the room darkens as it goes
  at(ENDING.fadeIn + ENDING.beat, () => {
    if (over) return
    night.style.transition = `opacity ${ENDING.pullBack * 0.8}s ease-in ${ENDING.pullBack * 0.2}s`
    requestAnimationFrame(() => { night.style.opacity = '1' })
    const t0 = performance.now(), ease = (t: number) => t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t) // gentle start, gentle settle
    const step = (now: number) => {
      if (over) return
      const t = Math.min(1, (now - t0) / (ENDING.pullBack * 1000)); pulled = ease(t); camera()
      if (t < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
  })
  // 2. a dark beat, then the light switches on: it catches once, then holds
  const lightAt = ENDING.fadeIn + ENDING.beat + ENDING.pullBack + ENDING.dark
  at(lightAt - ENDING.music.lead, () => { if (!over) deps.music.start() })
  at(lightAt, () => {
    if (over) return
    const set = (v: number, secs: number) => { lit.style.transition = night.style.transition = `opacity ${secs}s`; lit.style.opacity = String(v); night.style.opacity = String(1 - v) }
    set(0.85, 0.06); at(0.14, () => set(0.1, 0.05)); at(0.26, () => set(1, ENDING.lightUp))
    deps.music.outro()
  })
  // 3. the light holds, then black, then back to the game
  at(lightAt + ENDING.hold, () => { if (over) return; black.style.transition = `opacity ${ENDING.fadeOut}s`; black.style.opacity = '1' })
  at(lightAt + ENDING.hold + ENDING.fadeOut + 0.3, finish)

  function finish() { if (over) return; over = true; cleanup(); host.hidden = true; deps.done() }
  const tap = () => finish()
  host.addEventListener('click', tap)
  const key = (e: KeyboardEvent) => { if (!host.hidden && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) { e.stopImmediatePropagation(); e.preventDefault(); finish() } }
  addEventListener('keydown', key, true)
  const onResize = () => { if (!over) paint() }
  addEventListener('resize', onResize)
  function cleanup() {
    timers.forEach(clearTimeout); timers.length = 0; cancelAnimationFrame(raf); stopTitleScene(); deps.music.stop()
    removeEventListener('resize', onResize); removeEventListener('keydown', key, true); host.removeEventListener('click', tap); live = null
  }
  live = { cleanup }
}
