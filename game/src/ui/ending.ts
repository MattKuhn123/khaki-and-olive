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

// ---------------------------------------------------------------- the run
let live: { cleanup: () => void } | null = null
/** Whether the ending is on screen. */
export const endingOpen = () => !!live

export function runEnding(host: HTMLElement, deps: EndingDeps) {
  live?.cleanup()
  const $ = <T extends HTMLElement>(sel: string) => host.querySelector<T>(sel)!
  const floor = $<HTMLCanvasElement>('.e-floor'), zoom = $('.e-zoom'), rim = $('.e-rim'), stage = $('.e-stage'), scene = $('.e-scene'),
    night = $<HTMLCanvasElement>('.e-night'), lit = $<HTMLCanvasElement>('.e-lit'), black = $('.e-black')
  const timers: number[] = []
  const at = (secs: number, f: () => void) => { timers.push(window.setTimeout(f, secs * 1000)) }
  let over = false

  host.hidden = false; zoom.style.cssText = ''; night.style.cssText = 'opacity:0'; lit.style.cssText = 'opacity:0'; black.style.cssText = 'opacity:1;transition:none'
  const paint = () => {
    if (deps.frame) { scene.textContent = ''; deps.frame.className = 'e-frame'; scene.appendChild(deps.frame) } else paintTitleScene(scene)
    rim.style.inset = `-${Math.min(host.clientWidth, host.clientHeight) * 0.14}px`
    paintFloor(floor); paintNight(night, false); paintNight(lit, true)
  }
  requestAnimationFrame(() => { paint(); void black.offsetWidth; black.style.transition = `opacity ${ENDING.fadeIn}s`; black.style.opacity = '0' })

  // 1. a beat on the battle, then the slow pull-back; the room darkens as it goes
  at(ENDING.fadeIn + ENDING.beat, () => {
    if (over) return
    const L = layout(host.clientWidth, host.clientHeight), ease = 'cubic-bezier(.45,.05,.25,1)'
    zoom.style.transition = `transform ${ENDING.pullBack}s ${ease}`
    night.style.transition = `opacity ${ENDING.pullBack * 0.8}s ease-in ${ENDING.pullBack * 0.2}s`
    requestAnimationFrame(() => { zoom.style.transform = `translateY(${L.ty}px) scale(${L.s})`; night.style.opacity = '1' })
  })
  // 2. a dark beat, then the light switches on: it catches once, then holds
  const lightAt = ENDING.fadeIn + ENDING.beat + ENDING.pullBack + ENDING.dark
  at(lightAt - 1.5, () => { if (!over) deps.music.start() })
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
    timers.forEach(clearTimeout); timers.length = 0; stopTitleScene(); deps.music.stop()
    removeEventListener('resize', onResize); removeEventListener('keydown', key, true); host.removeEventListener('click', tap); live = null
  }
  live = { cleanup }
}
