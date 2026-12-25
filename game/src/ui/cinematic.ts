// Chapter openings (Matt 2026-12-19): a short film before the briefing of a chapter's first operation,
// in the title screen's style: the same painted, sliding depth layers (ui/scene-paint.ts), but the camera
// goes one way across the film with a slow push in, and muzzle flashes blink. Command speaks over the
// radio (typed out under the picture), then the chapter's number and title slam in like the game's title.
// Tap anywhere skips. The words, song, timing, camera and colours live in src/data/cinematics.ts, tuned in
// the title lab (/title/); which chapter plays which film is set in the campaign lab.
import * as F from '../render/figures'
import { rgba } from '../render/renderer'
import { CINEMATICS, type Cinematic } from '../data/cinematics'
import { LossFilm, type Cue } from './loss-film'
import { FILM_SCENES, FILM_SUN } from '../data/film-scenes'
import { khaki as kh, foe, foeTank, paintLayers, rng, put, smoke, tracer, burst, flash, sandbags, blownApart, dune, plane, type Base, type Flick, type G, type PaintLayer } from './scene-paint'

const TAU = Math.PI * 2
/** Where each painted scene has its sun, across the screen (the capital at dusk is lit by the fires in the middle). */
const SUN_ACROSS: Record<string, number> = { desert: 0.8, swamp: 0.26, alpine: 0.7, urban: 0.5, ...FILM_SUN }
/** The layer painters also know the film's settings, C. */
export interface FilmBase extends Base { C: Cinematic }
/** depth: which of the film's `depth` settings says how far this layer slides */
export interface FilmLayer { depth: string; top: PaintLayer<FilmBase>['top']; bottom: PaintLayer<FilmBase>['bottom']; paint: PaintLayer<FilmBase>['paint']; rise?: PaintLayer<FilmBase>['rise'] }

export interface CineDeps {
  /** start the film's song at full strength */
  music(theme: string): void
  /** fade the song out over secs (skipped: the player tapped it away) */
  fadeMusic(secs: number, skipped: boolean): void
  /** a garbled radio voice for one line */
  voice(from: string, text: string): void
  /** a sound for the title slam */
  slam(): void
  /** a sound in a film that is acted out (the lost battle's) */
  cue?: Cue
  /** called once, when the film ends or is skipped */
  done(skipped: boolean): void
}

/** What a running film's picture answers to: a layer sliding, or a film acted out. */
type Move = Pick<Animation, 'pause' | 'cancel'> & { currentTime: any }

let live: { stop(): void; skip(): void } | null = null
/** The film on hold (title lab): what its picture was painted from, and its camera moves. */
let held: { look: string; anims: Move[] } | null = null

/** The film's own look on #cine, its words cleared, ready for the first frame. */
function dress(root: HTMLElement, C: Cinematic, chapterNo: string, title: string) {
  const q = (s: string) => root.querySelector<HTMLElement>(s)!, v = (k: string, val: string | number) => root.style.setProperty(k, String(val))
  const p = { host: q('.c-scene'), sub: q('.c-sub'), from: q('.c-from'), text: q('.c-text'), black: q('.c-black') }
  q('.c-no').textContent = chapterNo; q('.c-title').textContent = title
  root.classList.remove('slam', 'out', 'quick', 'held', 'mid'); p.sub.classList.remove('on'); p.text.textContent = ''; p.black.style.opacity = ''
  v('--c-bg', C.colours.skyTop); v('--c-ink', C.slam.colour); v('--c-size', C.slam.size); v('--c-fade', C.fade + 's')
  v('--t-slam', C.slam.seconds + 's'); v('--t-from', C.slam.from); v('--t-shake', C.slam.shake)
  void root.offsetWidth // so a film played again fades in and slams again
  root.hidden = false
  return p
}
/** Seconds before the slam when the radio line under the picture clears. */
const CLEAR = 0.3

/** Plays C inside root (#cine). chapterNo like "Chapter II", title like "The bayou". `from`: seconds in to start (title lab). */
export function playCinematic(root: HTMLElement, C: Cinematic, chapterNo: string, title: string, D: CineDeps, from = 0) {
  stopCinematic(root)
  const { host, sub, from: subFrom, text: subText } = dress(root, C, chapterNo, title)
  root.classList.toggle('mid', from > 0)
  const timers: number[] = []
  const later = (s: number, f: () => void) => { if (s >= from) timers.push(window.setTimeout(f, (s - from) * 1000)) }
  let typing = 0, over = false
  const anims = paintFilm(host, C, D.cue)
  if (from) for (const a of anims) a.currentTime = from * 1000
  D.music(C.music)
  // a shot with no title card talks right up to its fade
  const cardAt = title ? C.chapterAt : Infinity
  for (const L of C.lines) later(L.at, () => {
    subFrom.textContent = L.from; subText.textContent = ''; sub.classList.add('on'); D.voice(L.from, L.text)
    clearInterval(typing); let n = 0
    typing = window.setInterval(() => { n += 1; subText.textContent = L.text.slice(0, n); if (n >= L.text.length) clearInterval(typing) }, C.typing)
  })
  if (title) later(cardAt - CLEAR, () => sub.classList.remove('on'))
  if (from > cardAt) root.classList.add('slam')
  if (title) later(cardAt, () => { root.classList.add('slam'); D.slam() })
  later(Math.max(from, C.seconds - C.fade), () => { root.classList.add('out'); D.fadeMusic(C.fade, false) })
  later(Math.max(from, C.seconds), () => finish())
  function stop() {
    over = true; for (const t of timers) clearTimeout(t); clearInterval(typing)
    for (const a of anims) a.cancel()
    host.textContent = ''; root.hidden = true; root.classList.remove('slam', 'out', 'quick', 'mid'); live = null
  }
  function finish(skipped = false) { if (over) return; stop(); D.done(skipped) }
  function skip() {
    if (over || root.classList.contains('quick')) return
    for (const t of timers) clearTimeout(t)
    root.classList.add('out', 'quick'); D.fadeMusic(0.4, true)
    window.setTimeout(() => finish(true), 380)
  }
  live = { stop, skip }
}
/** Shows the film stopped at t seconds, silent (title lab). Repaints only when its picture changed, so the lab's time slider moves freely. */
export function holdCinematic(root: HTMLElement, C: Cinematic, chapterNo: string, title: string, t: number) {
  live?.stop()
  const { host, sub, from, text, black } = dress(root, C, chapterNo, title)
  root.classList.add('held')
  const look = JSON.stringify([C.scene, C.camera, C.depth, C.colours, C.look, C.seconds, host.clientWidth, host.clientHeight])
  if (held?.look !== look) { for (const a of held?.anims ?? []) a.cancel(); held = { look, anims: paintFilm(host, C) }; for (const a of held.anims) a.pause() }
  for (const a of held.anims) a.currentTime = t * 1000
  const L = C.lines.filter(l => l.at <= t).sort((a, b) => a.at - b.at).pop()
  const cardAt = title ? C.chapterAt : Infinity
  if (L && t < cardAt - CLEAR) { from.textContent = L.from; text.textContent = L.text.slice(0, Math.round((t - L.at) * 1000 / C.typing)); sub.classList.add('on') }
  root.classList.toggle('slam', t >= cardAt)
  black.style.opacity = String(Math.max(1 - t, Math.min(1, (t - (C.seconds - C.fade)) / C.fade), 0))
}
/** Takes the film off the screen without calling done. */
export function stopCinematic(root: HTMLElement) {
  live?.stop()
  if (held) { for (const a of held.anims) a.cancel(); held = null; root.querySelector('.c-scene')!.textContent = '' }
  root.hidden = true
}
/** Tap anywhere / Skip / Esc. */
export function skipCinematic() { live?.skip() }
export const cinematicPlaying = () => !!live

/** Paints the film's scene into host as sliding layers; returns the running camera moves. */
function paintFilm(host: HTMLElement, C: Cinematic, cue: Cue = () => {}): Move[] {
  const W = host.clientWidth, H = host.clientHeight; if (!W || !H) return []
  if (C.scene.startsWith('lost-')) return [new LossFilm(host, C.scene.slice(5), C.seconds, C.look.vignette, backdrop, cue)]
  const portrait = H > W
  // an upright phone gets a closer camera than the title's: the film has room to pan across what's off screen
  const u = portrait ? Math.min(W / 1000 * 2.3, H / 620) : Math.min(W / 1000, H / 620)
  const base: FilmBase = { W, H, u, hz: H * (portrait ? C.camera.horizonPhone : C.camera.horizon), portrait, C }
  const duration = C.seconds * 1000
  const layers = (SCENES[C.scene] ?? SCENES.swamp).map((L): PaintLayer<FilmBase> => ({
    ...L, depth: C.depth[L.depth] ?? 0,
    paint: c => { L.paint(c); const n = c.flicks.splice(0); if (C.look.flashes > 0) for (const f of n) c.flicks.push({ ...f, r: f.r * C.look.flashes }) },
  }))
  const anims = paintLayers(host, base, layers, {
    sweep: C.camera.sweep, pan: { duration, easing: 'cubic-bezier(.3,.15,.45,1)', fill: 'forwards' },
    grain: C.look.grain, vignette: C.look.vignette, edge: '6,8,8', sun: SUN_ACROSS[C.scene] ?? 0.5,
  })
  // a slow push in on the whole picture
  if (host.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) anims.push(host.animate([{ transform: 'scale(1)' }, { transform: `scale(${C.camera.push})` }], { duration, easing: 'ease-in', fill: 'forwards' }))
  return anims
}

/** One moment of a film as a small picture, w by h, for the Theater: its layers where they are t seconds in, flattened. */
export function filmStill(C: Cinematic, t: number, w: number, h: number): HTMLCanvasElement {
  const host = document.createElement('div'); host.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px;visibility:hidden;overflow:hidden;pointer-events:none`
  document.body.appendChild(host)
  const dpr = Math.min(2, window.devicePixelRatio || 1), out = document.createElement('canvas'); out.width = Math.round(w * dpr); out.height = Math.round(h * dpr)
  const g = out.getContext('2d')!, anims = paintFilm(host, C)
  for (const a of anims) { a.pause(); a.currentTime = t * 1000 }
  g.fillStyle = C.colours.skyTop; g.fillRect(0, 0, out.width, out.height); g.scale(dpr, dpr)
  const box = host.getBoundingClientRect(), k = w / box.width
  for (const c of host.querySelectorAll('canvas')) { const r = c.getBoundingClientRect(); g.drawImage(c, (r.left - box.left) * k, (r.top - box.top) * k, r.width * k, r.height * k) }
  for (const a of anims) a.cancel()
  host.remove()
  return out
}

/** The sky and the far country of a ground's chapter film, without the battle in front of it. */
function backdrop(g: G, biome: string, W: number, H: number, u: number, hz: number) {
  const scene = SCENES[biome] ? biome : 'desert', C = CINEMATICS[scene] ?? CINEMATICS.desert
  for (const L of SCENES[scene].slice(0, 2)) L.paint({ W, H, u, hz, portrait: H > W, C, g, Lw: W, flicks: [] })
}

// ---------------------------------------------------------------- shared bits
/** A man standing in water up to his waist: only what's above the surface is drawn, with a ripple ring. */
function wading(g: G, x: number, y: number, k: number, kind: F.FigKind, P: F.Pal, depth = 12, flip = false) {
  const wl = y - depth * k
  g.save(); g.beginPath(); g.rect(x - 60 * k, wl - 80 * k, 120 * k, 80 * k); g.clip()
  put(g, x, y, k, flip, () => F.figure(kind, 'side', false, P)); g.restore()
  g.strokeStyle = 'rgba(220,230,220,.45)'; g.lineWidth = 0.9 * k
  g.beginPath(); g.ellipse(x, wl, 9 * k, 1.8 * k, 0, 0, TAU); g.stroke()
  g.strokeStyle = 'rgba(220,230,220,.2)'; g.beginPath(); g.ellipse(x - 4 * k, wl + 1.4 * k, 15 * k, 2.6 * k, 0, 0, TAU); g.stroke()
}
/** A shell landing in the water: a tall white column, frozen at its height. */
function splash(g: G, x: number, y: number, r: number, seed: number) {
  const R = rng(seed)
  for (let i = 0; i < 26; i++) {
    const t = i / 25, cx = x + (R() - 0.5) * r * (0.5 + t * 0.6), cy = y - t * r * 3.2, rad = r * (0.5 - t * 0.28) * (0.8 + R() * 0.5)
    g.fillStyle = `rgba(${225 + R() * 25},${235 + R() * 15},${230 + R() * 20},${0.75 - t * 0.45})`; g.beginPath(); g.arc(cx, cy, rad, 0, TAU); g.fill()
  }
  g.fillStyle = 'rgba(240,248,240,.85)'
  for (let i = 0; i < 14; i++) { const a = -Math.PI * (0.08 + R() * 0.84), d = r * (1 + R() * 1.6); g.beginPath(); g.arc(x + Math.cos(a) * d, y - r * 0.4 + Math.sin(a) * d * 1.3, r * (0.05 + R() * 0.08), 0, TAU); g.fill() }
  g.strokeStyle = 'rgba(230,240,235,.6)'; g.lineWidth = r * 0.08; g.beginPath(); g.ellipse(x, y, r * 1.5, r * 0.3, 0, 0, TAU); g.stroke()
}
/** A cypress: a flared trunk and a ragged flat crown, moss hanging off it. */
function cypress(g: G, x: number, base: number, h: number, col: string, moss: string, R: () => number) {
  const w = h * 0.06
  g.fillStyle = col; g.beginPath()
  g.moveTo(x - w * 2.2, base); g.quadraticCurveTo(x - w * 0.6, base - h * 0.15, x - w * 0.5, base - h * 0.75)
  g.lineTo(x + w * 0.5, base - h * 0.75); g.quadraticCurveTo(x + w * 0.6, base - h * 0.15, x + w * 2.2, base); g.closePath(); g.fill()
  for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(x + (R() - 0.5) * h * 0.45, base - h * (0.7 + R() * 0.3), h * (0.12 + R() * 0.12), h * (0.05 + R() * 0.05), (R() - 0.5) * 0.3, 0, TAU); g.fill() }
  g.strokeStyle = moss; g.lineWidth = Math.max(1, h * 0.012)
  for (let i = 0; i < 9; i++) { const mx = x + (R() - 0.5) * h * 0.5, my = base - h * (0.68 + R() * 0.12); g.beginPath(); g.moveTo(mx, my); g.lineTo(mx + (R() - 0.5) * 3, my + h * (0.08 + R() * 0.16)); g.stroke() }
}
/** A hut on stilts over the water, a tin roof. */
function stiltHut(g: G, x: number, wl: number, s: number, burning: boolean) {
  g.strokeStyle = '#2b241a'; g.lineWidth = 1.6 * s
  for (const dx of [-14, -5, 5, 14]) { g.beginPath(); g.moveTo(x + dx * s, wl + 4 * s); g.lineTo(x + dx * s, wl - 12 * s); g.stroke() }
  g.fillStyle = '#4c4231'; g.fillRect(x - 18 * s, wl - 30 * s, 36 * s, 18 * s)
  g.fillStyle = '#3b3326'; g.fillRect(x - 20 * s, wl - 13 * s, 40 * s, 3 * s)
  g.fillStyle = '#1e1a14'; g.fillRect(x - 6 * s, wl - 26 * s, 8 * s, 8 * s)
  g.fillStyle = '#6d5f4c'; g.beginPath(); g.moveTo(x - 23 * s, wl - 28 * s); g.lineTo(x - 4 * s, wl - 42 * s); g.lineTo(x + 23 * s, wl - 31 * s); g.lineTo(x + 23 * s, wl - 28 * s); g.closePath(); g.fill()
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 0.6 * s; for (let i = -18; i < 22; i += 5) { g.beginPath(); g.moveTo(x + i * s, wl - 29 * s); g.lineTo(x + (i + 2) * s, wl - 38 * s); g.stroke() }
  if (burning) smoke(g, x + 4 * s, wl - 34 * s, 130 * s, 12 * s, 2, true)
}
/** A rusty river barge with a big smooth shape under a tarp on its deck. */
function barge(g: G, x: number, wl: number, s: number, f: Flick[]) {
  g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x, wl + 3 * s, 80 * s, 6 * s, 0, 0, TAU); g.fill()
  const hull = g.createLinearGradient(0, wl - 16 * s, 0, wl + 2 * s); hull.addColorStop(0, '#7a4428'); hull.addColorStop(1, '#3e2215')
  g.fillStyle = hull; g.beginPath(); g.moveTo(x - 78 * s, wl - 16 * s); g.lineTo(x + 84 * s, wl - 16 * s); g.lineTo(x + 70 * s, wl + 2 * s); g.lineTo(x - 72 * s, wl + 2 * s); g.closePath(); g.fill()
  g.fillStyle = 'rgba(30,14,6,.5)'; for (let i = -70; i < 80; i += 17) g.fillRect(x + i * s, wl - 14 * s, 6 * s, 3 * s)
  g.fillStyle = '#5b3420'; g.fillRect(x - 78 * s, wl - 19 * s, 162 * s, 3 * s)
  // the cargo: long, round, smooth, under a tarp roped down
  const tg = g.createLinearGradient(0, wl - 52 * s, 0, wl - 19 * s); tg.addColorStop(0, '#77744e'); tg.addColorStop(1, '#45432c')
  g.fillStyle = tg; g.beginPath(); g.roundRect(x - 46 * s, wl - 50 * s, 92 * s, 32 * s, 16 * s); g.fill()
  g.strokeStyle = 'rgba(30,26,16,.6)'; g.lineWidth = 1 * s
  for (const dx of [-30, -8, 14, 34]) { g.beginPath(); g.moveTo(x + dx * s, wl - 19 * s); g.quadraticCurveTo(x + (dx + 3) * s, wl - 52 * s, x + (dx + 6) * s, wl - 19 * s); g.stroke() }
  // a gun crew at the stern
  sandbags(g, x + 62 * s, wl - 20 * s, 1.6 * s)
  put(g, x + 66 * s, wl - 22 * s, 1.7 * s, true, () => foe('mg', true))
  f.push({ x: x + 46 * s, y: wl - 27 * s, r: 5 * s })
  put(g, x - 64 * s, wl - 19 * s, 1.8 * s, true, () => foe('rifleAim'))
  f.push({ x: x - 92 * s, y: wl - 33 * s, r: 4 * s })
}
/** A khaki assault boat: men crouched behind the gunwale. */
function assaultBoat(g: G, x: number, wl: number, k: number, f: Flick[]) {
  g.strokeStyle = 'rgba(220,230,220,.35)'; g.lineWidth = 1 * k
  for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(x - 30 * k - i * 9 * k, wl + i * 1.4 * k); g.lineTo(x - 26 * k - i * 9 * k, wl - 0.2 * k); g.stroke() }
  for (const [dx, kind] of [[-16, 'rifle'], [-4, 'bazooka'], [9, 'rifleAim']] as const) {
    g.save(); g.beginPath(); g.rect(x - 40 * k, wl - 60 * k, 80 * k, 55 * k); g.clip()
    put(g, x + dx * k, wl + 6 * k, k, false, () => F.figure(kind, 'side', false, kh())); g.restore()
    if (kind === 'rifleAim') f.push({ x: x + (dx + 16) * k, y: wl - 2 * k, r: 2.6 * k })
  }
  g.fillStyle = '#5d5638'; g.beginPath(); g.moveTo(x - 30 * k, wl - 6 * k); g.lineTo(x + 26 * k, wl - 6 * k); g.lineTo(x + 34 * k, wl - 9 * k); g.lineTo(x + 28 * k, wl + 1 * k); g.lineTo(x - 28 * k, wl + 1 * k); g.closePath(); g.fill()
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x - 30 * k, wl - 2 * k, 60 * k, 3 * k)
  g.fillStyle = '#2e2b1e'; g.fillRect(x - 33 * k, wl - 4 * k, 4 * k, 6 * k) // motor
}
function reeds(g: G, x: number, base: number, h: number, col: string, R: () => number) {
  g.strokeStyle = col; g.lineCap = 'round'
  for (let i = 0; i < 9; i++) {
    const lean = (R() - 0.4) * h * 0.4, hh = h * (0.5 + R() * 0.5), x0 = x + (R() - 0.5) * h * 0.25
    g.lineWidth = Math.max(1.2, h * 0.018); g.beginPath(); g.moveTo(x0, base); g.quadraticCurveTo(x0 + lean * 0.2, base - hh * 0.6, x0 + lean, base - hh); g.stroke()
    if (R() < 0.35) { g.fillStyle = '#3a2716'; g.beginPath(); g.ellipse(x0 + lean * 0.92, base - hh * 0.93, h * 0.018, h * 0.07, lean / hh, 0, TAU); g.fill() }
  }
}

/** A pine: stacked dark triangles, snow along the tops. */
function pine(g: G, x: number, base: number, h: number, col: string, snow: string | null) {
  const w = h * 0.36
  g.fillStyle = '#2a2018'; g.fillRect(x - h * 0.025, base - h * 0.12, h * 0.05, h * 0.12)
  for (let i = 0; i < 4; i++) {
    const t = i / 4, y = base - h * (0.1 + t * 0.62), tw = w * (1 - t * 0.6)
    g.fillStyle = col; g.beginPath(); g.moveTo(x - tw, y); g.lineTo(x, y - h * 0.34); g.lineTo(x + tw, y); g.closePath(); g.fill()
    if (snow) { g.fillStyle = snow; g.beginPath(); g.moveTo(x - tw * 0.55, y - h * 0.15); g.lineTo(x, y - h * 0.34); g.lineTo(x + tw * 0.45, y - h * 0.17); g.lineTo(x + tw * 0.1, y - h * 0.2); g.closePath(); g.fill() }
  }
}
/** Jagged peaks with snow caps. */
function peaks(g: G, Lw: number, base: number, top: number, col: string, cap: string, seed: number, u: number) {
  const R = rng(seed), pts: [number, number][] = [[0, base - (base - top) * 0.4]]
  for (let x = 0; x < Lw + 200 * u;) { x += (80 + R() * 160) * u; pts.push([x, top + (base - top) * (R() < 0.5 ? R() * 0.3 : 0.35 + R() * 0.4)]) }
  g.fillStyle = col; g.beginPath(); g.moveTo(0, base); for (const [x, y] of pts) g.lineTo(x, y); g.lineTo(Lw + 200 * u, base); g.closePath(); g.fill()
  g.fillStyle = cap
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i], [x0, y0] = pts[i - 1], [x1, y1] = pts[i + 1]; if (y > y0 || y > y1) continue
    const d = (base - y) * 0.28, a = Math.min(1, d / Math.max(1, y0 - y)), b = Math.min(1, d / Math.max(1, y1 - y))
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (x0 - x) * a, y + (y0 - y) * a); g.lineTo(x + (x0 - x) * a * 0.5, y + d * 0.7); g.lineTo(x, y + d * 0.85); g.lineTo(x + (x1 - x) * b * 0.5, y + d * 0.6); g.lineTo(x + (x1 - x) * b, y + (y1 - y) * b); g.closePath(); g.fill()
  }
}
/** A city block's silhouette with lit and burning windows; returns nothing, pushes window flicks. */
function block(g: G, x: number, base: number, w: number, h: number, col: string, u: number, R: () => number, f: Flick[] | null, fire: number) {
  g.fillStyle = col; g.fillRect(x, base - h, w, h)
  if (R() < 0.5) { g.fillRect(x + w * 0.2, base - h - 10 * u, w * 0.15, 10 * u) } // a chimney or water tank
  const cw = Math.max(5 * u, w / 7), rh = Math.max(7 * u, 14 * u)
  for (let y = base - h + rh * 0.6; y < base - rh; y += rh) for (let xx = x + cw * 0.5; xx < x + w - cw * 0.6; xx += cw) {
    const r = R()
    if (r < fire) { g.fillStyle = '#ff9a40'; g.fillRect(xx, y, cw * 0.55, rh * 0.5); if (f && R() < 0.3) f.push({ x: xx + cw * 0.27, y: y + rh * 0.25, r: cw * 0.8, hot: true }) }
    else if (r < fire + 0.18) { g.fillStyle = 'rgba(255,214,140,.55)'; g.fillRect(xx, y, cw * 0.55, rh * 0.5) }
    else { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(xx, y, cw * 0.55, rh * 0.5) }
  }
}
/** The junta's banner: a long olive cloth with a black band and a pale ring. */
function banner(g: G, x: number, y: number, w: number, h: number) {
  g.fillStyle = '#56602e'; g.fillRect(x - w / 2, y, w, h)
  g.fillStyle = '#1c1c14'; g.fillRect(x - w / 2, y + h * 0.12, w, h * 0.08); g.fillRect(x - w / 2, y + h * 0.8, w, h * 0.08)
  g.strokeStyle = '#d8cfa8'; g.lineWidth = w * 0.09; g.beginPath(); g.arc(x, y + h * 0.45, w * 0.26, 0, TAU); g.stroke()
  g.fillStyle = '#d8cfa8'; g.beginPath(); g.moveTo(x, y + h * 0.45 - w * 0.14); g.lineTo(x + w * 0.12, y + h * 0.45 + w * 0.1); g.lineTo(x - w * 0.12, y + h * 0.45 + w * 0.1); g.closePath(); g.fill()
  g.fillStyle = '#1c1c14'; g.beginPath(); g.moveTo(x - w / 2, y + h); g.lineTo(x - w / 4, y + h + w * 0.2); g.lineTo(x, y + h); g.lineTo(x + w / 4, y + h + w * 0.2); g.lineTo(x + w / 2, y + h); g.closePath(); g.fillStyle = '#56602e'; g.fill()
}
/** Drifting snow: short pale streaks. */
function squall(g: G, Lw: number, y0: number, y1: number, n: number, u: number, seed: number, big: number) {
  const R = rng(seed)
  for (let i = 0; i < n; i++) { const x = R() * Lw, y = y0 + R() * (y1 - y0), r = (0.8 + R() * 1.8) * u * big; g.fillStyle = `rgba(245,248,255,${0.35 + R() * 0.5})`; g.beginPath(); g.ellipse(x, y, r * 2.4, r, 0.35, 0, TAU); g.fill() }
}

/** A flat-topped mesa: steep banded cliffs on a skirt of fallen rock, the side away from the sun darker. */
function mesa(g: G, x: number, base: number, w: number, h: number, col: string, band: string, u: number, seed: number) {
  const R = rng(seed), half = w / 2, top = base - h, skirt = base - h * 0.42
  const wall: [number, number][] = [[x - half * 1.5, base], [x - half * 1.02, skirt]]
  wall.push([x - half * 0.95, top + (4 + R() * 8) * u], [x - half * 0.6, top], [x + half * (0.1 + R() * 0.3), top + 3 * u], [x + half * 0.45, top - (2 + R() * 6) * u], [x + half * 0.92, top + 5 * u])
  wall.push([x + half * 1.02, skirt], [x + half * 1.55, base])
  g.save(); g.beginPath(); for (const [px, py] of wall) g.lineTo(px, py); g.closePath()
  g.fillStyle = col; g.fill(); g.clip()
  g.fillStyle = band
  for (let y = top + 12 * u; y < skirt; y += (12 + R() * 14) * u) g.fillRect(x - half * 2, y, w * 2, (2 + R() * 4) * u)
  // cracks down the cliff, and the shaded side
  g.fillStyle = 'rgba(70,28,18,.22)'
  for (let i = 0; i < 7; i++) { const cx = x - half * 0.9 + R() * w * 0.9, cw = (3 + R() * 6) * u; g.beginPath(); g.moveTo(cx, top); g.lineTo(cx + cw, top); g.lineTo(cx + cw * 0.4, skirt + 6 * u); g.closePath(); g.fill() }
  g.beginPath(); g.moveTo(x - half * 1.6, base); g.lineTo(x - half * 1.02, top - 9 * u); g.lineTo(x - half * 0.45, top - 9 * u); g.lineTo(x - half * 0.7, skirt); g.lineTo(x - half * 0.9, base); g.closePath(); g.fill()
  g.restore()
}
/** An oil derrick: a tapering lattice tower. */
function derrick(g: G, x: number, base: number, h: number, u: number) {
  const w = h * 0.17, at = (t: number) => w * (1 - t * 0.78)
  g.strokeStyle = '#33211a'; g.lineCap = 'butt'; g.lineWidth = 3 * u
  g.beginPath(); g.moveTo(x - w, base); g.lineTo(x - at(1), base - h); g.lineTo(x + at(1), base - h); g.lineTo(x + w, base); g.stroke()
  g.lineWidth = 1.4 * u; g.beginPath()
  for (let i = 0; i < 6; i++) { const a = i / 6, b = (i + 1) / 6; g.moveTo(x - at(a), base - h * a); g.lineTo(x + at(b), base - h * b); g.moveTo(x + at(a), base - h * a); g.lineTo(x - at(b), base - h * b); g.lineTo(x + at(b), base - h * b) }
  g.stroke()
}
/** A pump: the nodding beam on its frame, s tall. */
function pumpjack(g: G, x: number, base: number, s: number) {
  g.strokeStyle = '#38251c'; g.fillStyle = '#38251c'; g.lineCap = 'butt'
  g.lineWidth = s * 0.07; g.beginPath(); g.moveTo(x - s * 0.24, base); g.lineTo(x, base - s * 0.78); g.lineTo(x + s * 0.24, base); g.stroke()
  g.save(); g.translate(x, base - s * 0.8); g.rotate(-0.2)
  g.fillRect(-s * 0.62, -s * 0.05, s * 1.3, s * 0.1)
  g.beginPath(); g.arc(s * 0.56, 0, s * 0.22, -1.2, 1.2); g.closePath(); g.fill() // the horse head
  g.restore()
  g.lineWidth = s * 0.03; g.beginPath(); g.moveTo(x + s * 0.76, base - s * 0.9); g.lineTo(x + s * 0.76, base); g.stroke()
  g.fillRect(x - s * 0.78, base - s * 0.62, s * 0.24, s * 0.3); g.fillRect(x - s * 0.7, base - s * 0.36, s * 0.07, s * 0.36); g.fillRect(x - s * 0.85, base - s * 0.08, s * 1.8, s * 0.08)
}
/** The enemy's heavy truck driving off right, something big, round and smooth roped down under a tarp. */
function haulTruck(g: G, x: number, y: number, k: number) {
  g.fillStyle = '#3d4424'; g.fillRect(x - 52 * k, y - 13 * k, 84 * k, 6 * k)
  g.beginPath(); g.moveTo(x + 32 * k, y - 7 * k); g.lineTo(x + 32 * k, y - 32 * k); g.lineTo(x + 47 * k, y - 32 * k); g.lineTo(x + 52 * k, y - 20 * k); g.lineTo(x + 63 * k, y - 18 * k); g.lineTo(x + 63 * k, y - 7 * k); g.closePath(); g.fill()
  g.fillStyle = '#c9d6cf'; g.beginPath(); g.moveTo(x + 39 * k, y - 29 * k); g.lineTo(x + 46 * k, y - 29 * k); g.lineTo(x + 50 * k, y - 20 * k); g.lineTo(x + 39 * k, y - 20 * k); g.closePath(); g.fill()
  // the load
  const lg = g.createLinearGradient(0, y - 56 * k, 0, y - 13 * k); lg.addColorStop(0, '#8d9390'); lg.addColorStop(1, '#4f5653')
  g.fillStyle = lg; g.beginPath(); g.moveTo(x - 50 * k, y - 13 * k); g.bezierCurveTo(x - 48 * k, y - 68 * k, x + 24 * k, y - 68 * k, x + 27 * k, y - 13 * k); g.closePath(); g.fill()
  g.strokeStyle = 'rgba(30,30,26,.7)'; g.lineWidth = 1.4 * k
  for (const dx of [-30, -11, 8]) { g.beginPath(); g.moveTo(x + dx * k, y - 13 * k); g.quadraticCurveTo(x + (dx * 0.7 - 3) * k, y - 36 * k, x + (dx * 0.8 - 2) * k, y - (dx === -11 ? 54 : 50) * k); g.stroke() }
  for (const dx of [-42, -28, -14, 22, 50]) { g.fillStyle = '#1d1a14'; g.beginPath(); g.arc(x + dx * k, y - 4 * k, 7 * k, 0, TAU); g.fill(); g.fillStyle = '#6b6a50'; g.beginPath(); g.arc(x + dx * k, y - 4 * k, 2.6 * k, 0, TAU); g.fill() }
}
/** A tall cactus with its arms up, dark against the light. */
function cactus(g: G, x: number, base: number, h: number, col: string, R: () => number) {
  const w = h * 0.115
  g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'
  g.lineWidth = w; g.beginPath(); g.moveTo(x, base); g.lineTo(x, base - h); g.stroke()
  g.lineWidth = w * 0.72
  for (const side of R() < 0.5 ? [-1, 1] : [1, -1]) {
    const y = base - h * (0.36 + R() * 0.2), out = side * h * 0.2, up = h * (0.2 + R() * 0.16)
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + out * 0.7, y); g.quadraticCurveTo(x + out, y, x + out, y - h * 0.07); g.lineTo(x + out, y - up); g.stroke()
  }
  g.strokeStyle = 'rgba(255,220,160,.13)'; g.lineWidth = w * 0.1
  for (const d of [-0.22, 0.05, 0.3]) { g.beginPath(); g.moveTo(x + d * w, base); g.lineTo(x + d * w, base - h); g.stroke() }
}

// ---------------------------------------------------------------- the scenes
/** Room above a layer for figures drawn bigger than usual. */
const taller = (c: FilmBase, k: 'midSize' | 'nearSize', by: number) => Math.max(0, c.C.look[k] - 1) * by * c.u
const nearTop = (c: FilmBase) => c.H * (c.portrait ? 0.7 : 0.66) - taller(c, 'nearSize', 180)
const SCENES: Record<string, FilmLayer[]> = {
  // The badlands in hard morning light: red mesas, an oil field burning, the enemy sitting across the road out while
  // a truck hauls something big under a tarp away behind them; khaki breaking out of the outpost with a tank.
  desert: [
    { depth: 'sky', top: () => 0, bottom: c => c.hz + 40 * c.u,
      paint: ({ g, C, Lw, u, hz }) => {
        const sky = g.createLinearGradient(0, 0, 0, hz + 40 * u)
        sky.addColorStop(0, C.colours.skyTop); sky.addColorStop(0.5, C.colours.skyMid); sky.addColorStop(0.85, C.colours.skyLow); sky.addColorStop(1, C.colours.horizon)
        g.fillStyle = sky; g.fillRect(0, 0, Lw, hz + 40 * u)
        const sx = Lw * SUN_ACROSS.desert, sy = hz * 0.42
        const glow = g.createRadialGradient(sx, sy, 0, sx, sy, 320 * u); glow.addColorStop(0, 'rgba(255,248,220,.85)'); glow.addColorStop(0.25, 'rgba(255,240,200,.35)'); glow.addColorStop(1, 'rgba(255,236,190,0)')
        g.fillStyle = glow; g.fillRect(0, 0, Lw, hz + 40 * u)
        g.fillStyle = C.colours.sun; g.beginPath(); g.arc(sx, sy, 26 * u, 0, TAU); g.fill()
        // three planes over the fight, each drawing a long white trail
        for (const [fx, fy, s] of [[0.52, 0.2, 1], [0.58, 0.27, 0.85], [0.47, 0.3, 0.8]] as const) {
          const x = Lw * fx, y = hz * fy, L = 330 * u * s
          const tr = g.createLinearGradient(x - L, 0, x, 0); tr.addColorStop(0, 'rgba(255,255,255,0)'); tr.addColorStop(1, 'rgba(255,255,255,.7)')
          g.fillStyle = tr; g.beginPath(); g.moveTo(x - 24 * u * s, y - 1 * u); g.lineTo(x - L, y + 12 * u); g.lineTo(x - L, y + 22 * u); g.lineTo(x - 24 * u * s, y + 2 * u); g.closePath(); g.fill()
          plane(g, x, y, 8 * u * s)
        }
      } },
    { depth: 'mesas', top: c => c.hz - 330 * c.u, bottom: c => c.hz + 40 * c.u,
      paint: ({ g, C, Lw, u, hz }) => {
        const base = hz + 40 * u
        for (const [fx, w, h] of [[0.02, 150, 90], [0.3, 210, 70], [0.56, 120, 100], [0.83, 230, 84]] as const) mesa(g, Lw * fx, base, w * u, (h + 40) * u, C.colours.mesaFar, 'rgba(255,225,185,.18)', u, Math.round(fx * 100) + 3)
        for (const [fx, w, h] of [[0.14, 170, 150], [0.44, 90, 178], [0.7, 200, 128], [0.98, 150, 170]] as const) mesa(g, Lw * fx, base, w * u, (h + 40) * u, C.colours.mesaNear, 'rgba(255,205,150,.22)', u, Math.round(fx * 100) + 9)
        const haze = g.createLinearGradient(0, hz - 60 * u, 0, base); haze.addColorStop(0, 'rgba(246,222,178,0)'); haze.addColorStop(1, 'rgba(246,222,178,.8)')
        g.fillStyle = haze; g.fillRect(0, hz - 60 * u, Lw, 100 * u)
      } },
    // the oil field and the road: burning derricks, pumps, the roadblock, the truck getting away
    { depth: 'oilfield', top: c => c.hz - 400 * c.u, bottom: c => c.hz + 130 * c.u,
      paint: ({ g, C, Lw, u, hz, portrait, flicks }) => {
        g.miterLimit = 2 // no spikes where a side-on tank's outlines meet
        dune(g, Lw, hz + 24 * u, hz + 130 * u, C.colours.flat, C.colours.flatShade, 3, u, 6)
        for (const [fx, h, fire] of [[0.1, 120, true], [0.27, 96, false], [0.6, 130, true], [0.93, 112, true]] as const) {
          const x = Lw * fx, y = hz + 30 * u
          if (fire && C.look.smoke) smoke(g, x, y - h * u, 250 * u, 26 * u, 0, true)
          derrick(g, x, y, h * u, u)
          if (fire) { flash(g, x, y - (h + 8) * u, 26 * u); flicks.push({ x, y: y - (h + 6) * u, r: 24 * u }) }
        }
        pumpjack(g, Lw * 0.19, hz + 36 * u, 44 * u); pumpjack(g, Lw * 0.36, hz + 32 * u, 36 * u); pumpjack(g, Lw * 0.8, hz + 34 * u, 40 * u)
        // the road out, and the truck on it with its tarped load, dust boiling up behind
        const ry = hz + 74 * u
        g.fillStyle = C.colours.road; g.beginPath(); g.moveTo(0, ry - 7 * u); g.lineTo(Lw, ry - 12 * u); g.lineTo(Lw, ry + 8 * u); g.lineTo(0, ry + 13 * u); g.closePath(); g.fill()
        g.fillStyle = 'rgba(255,236,190,.5)'; for (let x = 10 * u; x < Lw; x += 46 * u) g.fillRect(x, ry + (1 - x / Lw * 5) * u, 22 * u, 2 * u)
        const tx = Lw * (portrait ? 0.86 : 0.72)
        const R = rng(17)
        for (let i = 0; i < 22; i++) { const t = i / 21; g.fillStyle = `rgba(232,204,156,${0.55 - t * 0.45})`; g.beginPath(); g.arc(tx - (62 + t * 170) * u, ry - (4 + t * 26 * R()) * u, (8 + t * 24) * u, 0, TAU); g.fill() }
        haulTruck(g, tx, ry + 2 * u, 1.15 * u)
        // the roadblock: a tank square across the road, sandbags, men firing back at the outpost
        const bx = Lw * (portrait ? 0.5 : 0.46)
        put(g, bx, hz + 88 * u, 2.7 * u, false, () => foeTank(Math.PI - 0.26, Math.PI - 0.08))
        flicks.push({ x: bx - 72 * u, y: hz + 74 * u, r: 12 * u })
        for (const [fx, dy] of portrait ? [[0.16, 98], [0.26, 108], [0.7, 100], [0.8, 110]] as const : [[0.31, 98], [0.36, 104], [0.55, 100], [0.6, 106]] as const) {
          const x = Lw * fx, y = hz + dy * u
          put(g, x, y, 2.3 * u, true, () => foe('rifleAim')); sandbags(g, x - 8 * u, y + 3 * u, 2.3 * u)
          flicks.push({ x: x - 37 * u, y: y - 18 * u, r: 5 * u })
        }
        const gx = Lw * (portrait ? 0.44 : 0.41)
        put(g, gx, hz + 112 * u, 2.3 * u, true, () => foe('mg', true)); flicks.push({ x: gx - 35 * u, y: hz + 105 * u, r: 6 * u })
        // heat coming off the ground
        const heat = g.createLinearGradient(0, hz - 10 * u, 0, hz + 60 * u); heat.addColorStop(0, 'rgba(255,238,200,0)'); heat.addColorStop(0.5, 'rgba(255,238,200,.32)'); heat.addColorStop(1, 'rgba(255,238,200,0)')
        g.fillStyle = heat; g.fillRect(0, hz - 10 * u, Lw, 70 * u)
      } },
    // the open ground in front of the outpost: khaki and their tank going for the road
    { depth: 'sand', top: c => c.hz + 20 * c.u - taller(c, 'midSize', 90), bottom: c => c.H,
      paint: ({ g, C, Lw, H, u, hz, portrait, flicks }) => {
        const top = hz + 122 * u
        g.miterLimit = 2
        dune(g, Lw, top, H, C.colours.sand, C.colours.sandShade, 6, u, 9)
        const R = rng(29)
        for (let i = 0; i < 70; i++) { const x = R() * Lw, y = top + 14 * u + R() * (H - top), r = (1.5 + R() * 4) * u; g.fillStyle = R() < 0.5 ? 'rgba(120,64,30,.3)' : 'rgba(255,236,190,.35)'; g.beginPath(); g.ellipse(x, y, r * 2, r * 0.8, 0, 0, TAU); g.fill() }
        // shell holes
        for (const fx of [0.22, 0.55, 0.88]) { const x = Lw * fx, y = top + 26 * u; g.fillStyle = 'rgba(90,48,24,.55)'; g.beginPath(); g.ellipse(x, y, 30 * u, 8 * u, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,226,175,.5)'; g.lineWidth = 3 * u; g.beginPath(); g.ellipse(x, y + 2 * u, 32 * u, 9 * u, 0, 0.2, Math.PI - 0.2); g.stroke() }
        g.lineCap = 'round'
        tracer(g, Lw * 0.14, top + 34 * u, Lw * 0.33, hz + 84 * u, '#fff0b8', u)
        tracer(g, Lw * 0.62, top + 30 * u, Lw * 0.52, hz + 74 * u, '#fff0b8', u)
        tracer(g, Lw * 0.4, hz + 98 * u, Lw * 0.2, top + 40 * u, '#ff8a50', u)
        tracer(g, Lw * 0.6, hz + 86 * u, Lw * 0.78, top + 42 * u, '#ff8a50', u)
        const k = 3.2 * u * C.look.midSize, gy = top + (portrait ? 72 : 50) * u
        // the khaki tank, dust at its tracks
        const kx = Lw * (portrait ? 0.4 : 0.36)
        for (let i = 0; i < 16; i++) { const t = i / 15; g.fillStyle = `rgba(236,206,156,${0.6 - t * 0.5})`; g.beginPath(); g.arc(kx - (50 + t * 120) * u, gy - (2 + t * 26 * R()) * u, (9 + t * 20) * u, 0, TAU); g.fill() }
        put(g, kx, gy, k * 1.05, true, () => F.drawTank(Math.PI - 0.26, Math.PI - 0.05, kh(), 0, 0, 0))
        flicks.push({ x: kx + 29 * k, y: gy - 6.5 * k, r: 5 * k })
        const men: [number, number, F.FigKind, boolean][] = [[0.04, 6, 'rifle', false], [0.13, -2, 'rifleAim', false], [0.22, 8, 'rifle', false], [0.53, 4, 'bazooka', false], [0.62, -4, 'rifleAim', false], [0.72, 6, 'rifle', false], [0.84, 4, 'mg', true], [0.94, -2, 'rifle', false]]
        for (const [fx, d, kind, prone] of men) {
          const x = Lw * fx, y = gy + d * u
          put(g, x, y, k, false, () => F.figure(kind, 'side', prone, kh()))
          if (kind === 'rifleAim') flicks.push({ x: x + 16 * k, y: y - 8 * k, r: 3 * k })
          if (kind === 'mg') flicks.push({ x: x + 15 * k, y: y - 3 * k, r: 3.4 * k })
        }
        burst(g, Lw * 0.78, gy - 26 * u, 28 * u)
      } },
    // dust blowing across between the two lines
    { depth: 'dust', top: c => c.hz + 60 * c.u, bottom: c => c.H,
      paint: ({ g, C, Lw, H, u, hz }) => {
        const R = rng(43)
        for (let i = 0; i < 34 * C.look.mist!; i++) {
          const x = R() * Lw, y = hz + 110 * u + R() * (H - hz - 150 * u), rx = (70 + R() * 150) * u, ry = (8 + R() * 18) * u
          const mg = g.createRadialGradient(0, 0, 0, 0, 0, rx); mg.addColorStop(0, `rgba(244,214,160,${0.12 + R() * 0.14})`); mg.addColorStop(1, 'rgba(244,214,160,0)')
          g.save(); g.translate(x, y); g.scale(1, ry / rx); g.fillStyle = mg; g.beginPath(); g.arc(0, 0, rx, 0, TAU); g.fill(); g.restore()
        }
      } },
    // the outpost's own wall: khaki going over the sandbags
    { depth: 'outpost', top: nearTop, bottom: c => c.H,
      paint: ({ g, C, Lw, H, u, portrait, flicks }) => {
        const gy = H * (portrait ? 0.97 : 0.95), lip = gy - 24 * u
        dune(g, Lw, lip, H, C.colours.outpost, C.colours.outpostShade, 8, u, 10)
        const R = rng(51)
        for (let i = 0; i < 40; i++) { const x = R() * Lw, y = lip + 14 * u + R() * (H - lip), r = (2 + R() * 4) * u; g.fillStyle = R() < 0.5 ? 'rgba(70,34,14,.35)' : 'rgba(255,222,170,.25)'; g.beginPath(); g.ellipse(x, y, r * 1.8, r * 0.8, 0, 0, TAU); g.fill() }
        const fk = 6.2 * u * C.look.nearSize
        const men: [number, number, F.FigKind, boolean, number][] = portrait
          ? [[0.1, 0, 'rifle', false, 1], [0.32, -12, 'rifleAim', false, 0.94], [0.56, 4, 'rifle', false, 1.04], [0.78, -10, 'bazooka', false, 0.96], [0.95, 2, 'rifle', false, 1]]
          : [[0.04, 0, 'rifle', false, 1], [0.16, -12, 'mg', true, 0.95], [0.31, 4, 'rifle', false, 1.04], [0.43, -8, 'rifleAim', false, 0.98], [0.66, -10, 'bazooka', false, 0.95], [0.8, 6, 'rifle', false, 1.05], [0.94, -10, 'rifleAim', false, 0.94]]
        men.sort((a, b) => a[1] - b[1])
        for (const [fx, dy, kind, prone, sc] of men) {
          const k = fk * sc, x = Lw * fx, y = gy + dy * u
          put(g, x, y, k, false, () => F.figure(kind, 'side', prone, kh()))
          if (kind === 'rifleAim') { flicks.push({ x: x + 16 * k, y: y - 8 * k, r: 3 * k }); for (const dx of [8, 19]) sandbags(g, x + dx * k, y + 1.5 * k, k * 1.3) }
          if (kind === 'mg') { flicks.push({ x: x + 15 * k, y: y - 3 * k, r: 3.4 * k }); sandbags(g, x + 9 * k, y + 3 * k, k * 1.1) }
        }
        const bx = Lw * (portrait ? 0.66 : 0.55), by = gy - 28 * u
        burst(g, bx, by, 30 * u)
        blownApart(g, bx, by, fk * 0.7, kh(), 'rifle', 77)
      } },
    // cactus and dry brush sliding past right in front of the lens
    { depth: 'cactus', top: c => c.H * 0.45, bottom: c => c.H,
      paint: ({ g, C, Lw, H, u }) => {
        const R = rng(62)
        for (let x = 70 * u + R() * 120 * u; x < Lw; x += (560 + R() * 380) * u) cactus(g, x, H + 10 * u, (190 + R() * 70) * u, C.colours.cactus, R)
        g.strokeStyle = C.colours.cactus; g.lineWidth = 2.2 * u; g.lineCap = 'round'
        for (let x = 0; x < Lw; x += (130 + R() * 170) * u) for (let i = 0; i < 13; i++) { const a = -Math.PI * (0.1 + 0.8 * i / 12), L = (22 + R() * 34) * u; g.beginPath(); g.moveTo(x, H + 4 * u); g.quadraticCurveTo(x + Math.cos(a) * L * 0.4, H - L * 0.6, x + Math.cos(a) * L, H + 4 * u + Math.sin(a) * L); g.stroke() }
      } },
  ],
  // Dawn on the bayou: mist on the water, cypress and stilt huts, a rusty barge hauling something under a tarp,
  // khaki wading in and coming up the bank, a red flare hanging over it all.
  swamp: [
    { depth: 'sky', top: () => 0, bottom: c => c.hz + 40 * c.u,
      paint: ({ g, C, Lw, u, hz, flicks }) => {
        const sky = g.createLinearGradient(0, 0, 0, hz + 40 * u)
        sky.addColorStop(0, C.colours.skyTop); sky.addColorStop(0.45, C.colours.skyMid); sky.addColorStop(0.8, C.colours.skyLow); sky.addColorStop(1, C.colours.horizon)
        g.fillStyle = sky; g.fillRect(0, 0, Lw, hz + 40 * u)
        const sx = Lw * 0.26, sy = hz - 6 * u
        const glow = g.createRadialGradient(sx, sy, 0, sx, sy, 300 * u); glow.addColorStop(0, 'rgba(255,214,160,.55)'); glow.addColorStop(1, 'rgba(255,170,110,0)')
        g.fillStyle = glow; g.fillRect(0, 0, Lw, hz + 40 * u)
        g.fillStyle = C.colours.sun; g.beginPath(); g.arc(sx, sy, 30 * u, 0, TAU); g.fill()
        // a red flare hanging on its smoke trail
        const fx = Lw * 0.6, fy = hz * 0.3
        g.strokeStyle = 'rgba(200,190,180,.35)'; g.lineWidth = 3 * u; g.beginPath(); g.moveTo(fx, fy); g.bezierCurveTo(fx - 30 * u, fy + 60 * u, fx - 10 * u, fy + 140 * u, fx - 60 * u, hz); g.stroke()
        const fg = g.createRadialGradient(fx, fy, 0, fx, fy, 70 * u); fg.addColorStop(0, 'rgba(255,90,60,.5)'); fg.addColorStop(1, 'rgba(255,60,40,0)')
        g.fillStyle = fg; g.beginPath(); g.arc(fx, fy, 70 * u, 0, TAU); g.fill()
        flash(g, fx, fy, 6 * u); flicks.push({ x: fx, y: fy, r: 14 * u, hot: true })
      } },
    { depth: 'trees', top: c => c.hz - 240 * c.u, bottom: c => c.hz + 34 * c.u,
      paint: ({ g, C, Lw, u, hz, flicks }) => {
        const R = rng(5)
        for (let x = -20 * u; x < Lw + 40 * u; x += (34 + R() * 50) * u) cypress(g, x, hz + 14 * u, (120 + R() * 90) * u, C.colours.treesFar, 'rgba(110,120,110,.6)', R)
        for (const [fx, h] of [[0.08, 220], [0.47, 180], [0.9, 240]] as const) if (C.look.smoke) smoke(g, Lw * fx, hz + 6 * u, h * u, 22 * u, 1, fx !== 0.47)
        for (let x = -10 * u; x < Lw + 40 * u; x += (40 + R() * 60) * u) cypress(g, x, hz + 30 * u, (90 + R() * 110) * u, C.colours.treesNear, 'rgba(90,100,88,.7)', R)
        for (const fx of [0.2, 0.36, 0.71]) flicks.push({ x: Lw * fx, y: hz + 8 * u, r: 9 * u })
        const haze = g.createLinearGradient(0, hz - 60 * u, 0, hz + 34 * u); haze.addColorStop(0, 'rgba(220,160,120,0)'); haze.addColorStop(1, 'rgba(200,150,120,.35)')
        g.fillStyle = haze; g.fillRect(0, hz - 60 * u, Lw, 94 * u)
      } },
    { depth: 'bank', top: c => c.hz - 120 * c.u, bottom: c => c.hz + 110 * c.u,
      paint: ({ g, C, Lw, u, hz, portrait, flicks }) => {
        const wl = hz + 40 * u
        // the far bank and the water in front of it
        g.fillStyle = '#2f3026'; g.beginPath(); g.moveTo(0, wl + 2 * u)
        for (let x = 0; x <= Lw + 40 * u; x += 40 * u) g.lineTo(x, wl - 8 * u - Math.sin(x / (90 * u)) * 5 * u)
        g.lineTo(Lw, wl + 2 * u); g.closePath(); g.fill()
        const wg = g.createLinearGradient(0, wl, 0, hz + 110 * u); wg.addColorStop(0, '#7b7a6a'); wg.addColorStop(1, '#4f5c57')
        g.fillStyle = wg; g.fillRect(0, wl, Lw, 70 * u)
        const R = rng(17)
        g.fillStyle = 'rgba(240,190,140,.25)'; for (let i = 0; i < 40; i++) g.fillRect(R() * Lw, wl + 3 * u + R() * 60 * u, (10 + R() * 40) * u, 1.2 * u)
        stiltHut(g, Lw * 0.14, wl, 1.5 * u, !!C.look.smoke)
        stiltHut(g, Lw * 0.42, wl, 1.3 * u, false)
        stiltHut(g, Lw * 0.93, wl, 1.6 * u, !!C.look.smoke)
        for (const fx of [0.26, 0.31, 0.5, 0.82, 0.86]) {
          const x = Lw * fx
          put(g, x, wl - 4 * u, 2.1 * u, true, () => foe('rifleAim'))
          sandbags(g, x - 5 * u, wl - 2 * u, 2.1 * u)
          flicks.push({ x: x - 34 * u, y: wl - 22 * u, r: 5 * u })
        }
        barge(g, Lw * (portrait ? 0.66 : 0.64), wl + 30 * u, 1.5 * u, flicks)
      } },
    { depth: 'water', top: c => c.hz + 30 * c.u - taller(c, 'midSize', 90), bottom: c => c.H,
      paint: ({ g, C, Lw, H, u, hz, portrait, flicks }) => {
        const top = hz + 60 * u
        const wg = g.createLinearGradient(0, top, 0, H); wg.addColorStop(0, C.colours.water); wg.addColorStop(0.5, C.colours.waterMid); wg.addColorStop(1, C.colours.waterLow)
        g.fillStyle = wg; g.fillRect(0, top, Lw, H - top)
        const R = rng(23)
        for (let i = 0; i < 90; i++) { const y = top + R() * (H - top), w = (8 + R() * 50) * u * (0.5 + (y - top) / (H - top)); g.fillStyle = R() < 0.6 ? 'rgba(230,180,140,.16)' : 'rgba(10,20,18,.25)'; g.fillRect(R() * Lw, y, w, 1.4 * u) }
        for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(70,96,52,.7)'; g.beginPath(); g.ellipse(R() * Lw, top + 30 * u + R() * (H - top) * 0.5, (6 + R() * 8) * u, (2 + R() * 2) * u, 0, 0.3, TAU - 0.1); g.fill() }
        g.lineCap = 'round'
        tracer(g, Lw * 0.15, top + 70 * u, Lw * 0.3, hz + 30 * u, '#ffe3a0', u)
        tracer(g, Lw * 0.4, top + 60 * u, Lw * 0.62, hz + 36 * u, '#ffe3a0', u)
        tracer(g, Lw * 0.74, top + 64 * u, Lw * 0.86, hz + 30 * u, '#ffe3a0', u)
        tracer(g, Lw * 0.55, hz + 46 * u, Lw * 0.36, top + 60 * u, '#ff9b6a', u)
        tracer(g, Lw * 0.9, hz + 40 * u, Lw * 0.72, top + 74 * u, '#ff9b6a', u)
        const k = 3.2 * u * C.look.midSize, gy = top + (portrait ? 95 : 80) * u
        splash(g, Lw * 0.5, gy - 6 * u, 20 * u, 3)
        assaultBoat(g, Lw * 0.3, gy + 4 * u, k, flicks)
        const men: [number, number, F.FigKind][] = [[0.06, 2, 'rifle'], [0.14, -6, 'rifleAim'], [0.58, -2, 'rifle'], [0.67, 4, 'mg'], [0.77, -4, 'rifleAim'], [0.87, 2, 'rifle'], [0.96, -3, 'rifle']]
        for (const [fx, d, kind] of men) {
          const x = Lw * fx, y = gy + d * u
          wading(g, x, y, k, kind, kh(), kind === 'mg' ? 9 : 11)
          if (kind === 'rifleAim') flicks.push({ x: x + 16 * k, y: y - 8 * k, r: 3 * k })
          if (kind === 'mg') flicks.push({ x: x + 15 * k, y: y - 4 * k, r: 3.4 * k })
        }
        splash(g, Lw * 0.82, gy + 8 * u, 15 * u, 9)
      } },
    // morning mist lying on the water: drifts a little faster than the water under it
    { depth: 'mist', top: c => c.hz - 30 * c.u, bottom: c => c.hz + 200 * c.u,
      paint: ({ g, C, Lw, u, hz }) => {
        const R = rng(41)
        for (let i = 0; i < 46 * C.look.mist!; i++) {
          const x = R() * Lw, y = hz + (10 + R() * 150) * u, rx = (60 + R() * 140) * u, ry = (8 + R() * 16) * u
          const mg = g.createRadialGradient(x, y, 0, x, y, rx); mg.addColorStop(0, `rgba(225,225,215,${0.12 + R() * 0.12})`); mg.addColorStop(1, 'rgba(225,225,215,0)')
          g.fillStyle = mg; g.save(); g.translate(x, y); g.scale(1, ry / rx); g.beginPath(); g.arc(0, 0, rx, 0, TAU); g.fill(); g.restore()
        }
      } },
    // the near bank: mud, khaki coming up out of the water at a run, a shell landing
    { depth: 'shore', top: nearTop, bottom: c => c.H,
      paint: ({ g, C, Lw, H, u, portrait, flicks }) => {
        const gy = H * (portrait ? 0.97 : 0.95), lip = gy - 24 * u
        dune(g, Lw, lip, H, C.colours.shore, C.colours.shoreShade, 8, u, 10)
        const R = rng(51)
        for (let i = 0; i < 40; i++) { const x = R() * Lw, y = lip + 14 * u + R() * (H - lip), r = (2 + R() * 4) * u; g.fillStyle = R() < 0.5 ? 'rgba(20,16,8,.35)' : 'rgba(150,140,100,.18)'; g.beginPath(); g.ellipse(x, y, r * 1.8, r * 0.8, 0, 0, TAU); g.fill() }
        const fk = 6.2 * u * C.look.nearSize
        const men: [number, number, F.FigKind, boolean, number][] = portrait
          ? [[0.1, 0, 'rifle', false, 1], [0.32, -12, 'rifleAim', false, 0.94], [0.56, 4, 'rifle', false, 1.04], [0.78, -10, 'bazooka', false, 0.96], [0.95, 2, 'rifle', false, 1]]
          : [[0.04, 0, 'rifle', false, 1], [0.17, -12, 'rifleAim', false, 0.95], [0.3, 4, 'rifle', false, 1.04], [0.44, -8, 'bazooka', false, 0.98], [0.66, -12, 'mg', true, 0.95], [0.8, 6, 'rifle', false, 1.05], [0.94, -10, 'rifleAim', false, 0.94]]
        men.sort((a, b) => a[1] - b[1])
        for (const [fx, dy, kind, prone, sc] of men) {
          const k = fk * sc, x = Lw * fx, y = gy + dy * u
          put(g, x, y, k, false, () => F.figure(kind, 'side', prone, kh()))
          if (kind === 'rifleAim') flicks.push({ x: x + 16 * k, y: y - 8 * k, r: 3 * k })
          if (kind === 'mg') flicks.push({ x: x + 15 * k, y: y - 3 * k, r: 3.4 * k })
        }
        const bx = Lw * (portrait ? 0.66 : 0.55), by = gy - 28 * u
        burst(g, bx, by, 30 * u)
        blownApart(g, bx, by, fk * 0.7, kh(), 'rifle', 77)
      } },
    // reeds and cattails sliding past right in front of the lens
    { depth: 'reeds', top: c => c.H * 0.6, bottom: c => c.H,
      paint: ({ g, C, Lw, H, u }) => {
        const R = rng(61)
        for (let x = 0; x < Lw; x += (110 + R() * 190) * u) reeds(g, x, H + 6 * u, (110 + R() * 90) * u, C.colours.reeds, R)
      } },
  ],
  // The high pass in a snow squall: grey peaks, pine ridges, a cable car line strung over the gorge, an olive
  // bunker on the ridge and a tank on the switchback; khaki climbing the snowfield toward them.
  alpine: [
    { depth: 'sky', top: () => 0, bottom: c => c.hz + 40 * c.u,
      paint: ({ g, C, Lw, u, hz }) => {
        const sky = g.createLinearGradient(0, 0, 0, hz + 40 * u)
        sky.addColorStop(0, C.colours.skyTop); sky.addColorStop(0.55, C.colours.skyMid); sky.addColorStop(1, C.colours.horizon)
        g.fillStyle = sky; g.fillRect(0, 0, Lw, hz + 40 * u)
        const sx = Lw * 0.7, sy = hz * 0.35
        const glow = g.createRadialGradient(sx, sy, 0, sx, sy, 260 * u); glow.addColorStop(0, 'rgba(255,250,235,.6)'); glow.addColorStop(1, 'rgba(255,250,235,0)')
        g.fillStyle = glow; g.fillRect(0, 0, Lw, hz + 40 * u)
        g.fillStyle = rgba(C.colours.sun, 0.85); g.beginPath(); g.arc(sx, sy, 24 * u, 0, TAU); g.fill()
      } },
    { depth: 'peaks', top: c => c.hz - 300 * c.u, bottom: c => c.hz + 30 * c.u,
      paint: ({ g, C, Lw, u, hz }) => {
        peaks(g, Lw, hz + 30 * u, hz - 290 * u, C.colours.peaksFar, '#eef1f4', 3, u)
        peaks(g, Lw, hz + 30 * u, hz - 170 * u, C.colours.peaksNear, '#dfe5ea', 8, u)
        const haze = g.createLinearGradient(0, hz - 80 * u, 0, hz + 30 * u); haze.addColorStop(0, 'rgba(220,226,232,0)'); haze.addColorStop(1, 'rgba(220,226,232,.55)')
        g.fillStyle = haze; g.fillRect(0, hz - 80 * u, Lw, 110 * u)
      } },
    { depth: 'ridge', top: c => c.hz - 170 * c.u, bottom: c => c.hz + 110 * c.u,
      paint: ({ g, C, Lw, u, hz, portrait, flicks }) => {
        // the far ridge: snow slope, pines, the olive bunker and the cable car line
        const ry = hz + 20 * u
        g.fillStyle = C.colours.ridgeSnow; g.beginPath(); g.moveTo(0, hz + 110 * u); g.lineTo(0, ry + 30 * u)
        for (let x = 0; x <= Lw + 60 * u; x += 60 * u) g.lineTo(x, ry - Math.sin(x / (260 * u)) * 26 * u - (x / Lw) * 40 * u)
        g.lineTo(Lw, hz + 110 * u); g.closePath(); g.fill()
        const R = rng(13)
        for (let x = 0; x < Lw; x += (14 + R() * 26) * u) { const y = ry - Math.sin(x / (260 * u)) * 26 * u - (x / Lw) * 40 * u + 6 * u; if (R() < 0.7) pine(g, x, y + R() * 10 * u, (36 + R() * 30) * u, C.colours.ridgePines, 'rgba(240,244,248,.85)') }
        // cable car: two towers, a sagging line, the car hanging mid-span
        const t1 = Lw * 0.08, t2 = Lw * 0.62, ty = hz - 120 * u
        g.strokeStyle = '#2b2f33'; g.lineWidth = 3 * u
        for (const tx of [t1, t2]) { g.beginPath(); g.moveTo(tx - 8 * u, hz + 20 * u); g.lineTo(tx, ty); g.lineTo(tx + 8 * u, hz + 20 * u); g.stroke(); g.fillRect(tx - 10 * u, ty - 3 * u, 20 * u, 5 * u) }
        g.lineWidth = 1.4 * u; g.beginPath(); g.moveTo(t1, ty); g.quadraticCurveTo((t1 + t2) / 2, ty + 70 * u, t2, ty); g.stroke()
        g.beginPath(); g.moveTo(t2, ty); g.quadraticCurveTo(Lw * 0.85, ty + 40 * u, Lw + 20 * u, ty - 20 * u); g.stroke()
        const cx = t1 + (t2 - t1) * 0.36, cy = ty + 70 * u * 0.46 * 2 * 0.5 * 1.95
        g.beginPath(); g.moveTo(cx, cy - 26 * u); g.lineTo(cx, cy - 8 * u); g.stroke()
        g.fillStyle = '#9b2f22'; g.beginPath(); g.roundRect(cx - 14 * u, cy - 8 * u, 28 * u, 20 * u, 4 * u); g.fill()
        g.fillStyle = '#d9e2e8'; g.fillRect(cx - 10 * u, cy - 4 * u, 8 * u, 7 * u); g.fillRect(cx + 2 * u, cy - 4 * u, 8 * u, 7 * u)
        // the bunker on the ridge, firing
        const bx = Lw * (portrait ? 0.74 : 0.72), by = ry - 30 * u
        g.fillStyle = '#6e7066'; g.beginPath(); g.moveTo(bx - 40 * u, by + 14 * u); g.lineTo(bx - 32 * u, by - 10 * u); g.lineTo(bx + 34 * u, by - 10 * u); g.lineTo(bx + 42 * u, by + 14 * u); g.closePath(); g.fill()
        g.fillStyle = '#eef1f4'; g.fillRect(bx - 34 * u, by - 14 * u, 68 * u, 5 * u)
        g.fillStyle = '#17181a'; g.fillRect(bx - 22 * u, by - 3 * u, 44 * u, 5 * u)
        flicks.push({ x: bx - 14 * u, y: by - 1 * u, r: 7 * u }, { x: bx + 10 * u, y: by - 1 * u, r: 7 * u })
        // the switchback road and an olive tank on it
        g.strokeStyle = 'rgba(120,110,100,.5)'; g.lineWidth = 7 * u; g.beginPath(); g.moveTo(Lw * 0.3, hz + 100 * u); g.lineTo(Lw * 0.5, hz + 50 * u); g.lineTo(Lw * 0.38, hz + 30 * u); g.lineTo(Lw * 0.56, ry - 6 * u); g.stroke()
        put(g, Lw * 0.47, hz + 40 * u, 1.9 * u, false, () => foeTank(Math.PI - 0.3, Math.PI - 0.1))
        flicks.push({ x: Lw * 0.47 - 44 * u, y: hz + 28 * u, r: 8 * u })
        for (const fx of [0.2, 0.25, 0.86, 0.92]) { const x = Lw * fx, y = ry - Math.sin(x / (260 * u)) * 26 * u - (x / Lw) * 40 * u + 4 * u; put(g, x, y, 2 * u, true, () => foe('rifleAim')); flicks.push({ x: x - 32 * u, y: y - 16 * u, r: 4.5 * u }) }
      } },
    { depth: 'snowfield', top: c => c.hz + 40 * c.u - taller(c, 'midSize', 90), bottom: c => c.H,
      paint: ({ g, C, Lw, H, u, hz, portrait, flicks }) => {
        const top = hz + 80 * u
        const sg = g.createLinearGradient(0, top - 20 * u, 0, H); sg.addColorStop(0, C.colours.snow); sg.addColorStop(1, C.colours.snowShade)
        g.fillStyle = sg; g.beginPath(); g.moveTo(0, H); g.lineTo(0, top + 40 * u)
        for (let x = 0; x <= Lw + 60 * u; x += 60 * u) g.lineTo(x, top + 40 * u - (x / Lw) * 60 * u - Math.sin(x / (180 * u)) * 10 * u)
        g.lineTo(Lw, H); g.closePath(); g.fill()
        const R = rng(29)
        for (let i = 0; i < 60; i++) { g.fillStyle = R() < 0.5 ? 'rgba(120,135,150,.25)' : 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(R() * Lw, top + 40 * u + R() * (H - top), (6 + R() * 26) * u, (1.5 + R() * 3) * u, 0, 0, TAU); g.fill() }
        for (let i = 0; i < 6; i++) { const x = R() * Lw, y = top + 50 * u + R() * (H - top) * 0.4; g.fillStyle = '#5b5a55'; g.beginPath(); g.ellipse(x, y, (10 + R() * 14) * u, (5 + R() * 5) * u, 0, Math.PI, 0); g.fill(); g.fillStyle = '#f4f6f8'; g.beginPath(); g.ellipse(x, y - 4 * u, (8 + R() * 10) * u, 3 * u, 0, Math.PI, 0); g.fill() }
        g.lineCap = 'round'
        tracer(g, Lw * 0.12, top + 70 * u, Lw * 0.22, hz + 10 * u, '#ffe3a0', u)
        tracer(g, Lw * 0.4, top + 60 * u, Lw * 0.7, hz - 10 * u, '#ffe3a0', u)
        tracer(g, Lw * 0.72, hz, Lw * 0.5, top + 60 * u, '#ff9b6a', u)
        tracer(g, Lw * 0.88, hz + 10 * u, Lw * 0.8, top + 70 * u, '#ff9b6a', u)
        const k = 3.2 * u * C.look.midSize, gy = top + (portrait ? 95 : 80) * u
        const men: [number, number, F.FigKind, boolean][] = [[0.05, 6, 'rifle', false], [0.15, -2, 'rifleAim', false], [0.27, 4, 'mg', true], [0.4, -6, 'rifle', false], [0.52, 2, 'bazooka', false], [0.64, -4, 'rifle', false], [0.78, 0, 'rifleAim', false], [0.9, -6, 'rifle', false]]
        for (const [fx, d, kind, prone] of men) {
          const x = Lw * fx, y = gy + d * u - (fx * 50) * u
          put(g, x, y, k, false, () => F.figure(kind, 'side', prone, kh()))
          g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(x, y + 1 * u, 9 * k, 1.6 * k, 0, 0, Math.PI); g.fill()
          if (kind === 'rifleAim') flicks.push({ x: x + 16 * k, y: y - 8 * k, r: 3 * k })
          if (kind === 'mg') flicks.push({ x: x + 15 * k, y: y - 3 * k, r: 3.4 * k })
        }
        burst(g, Lw * 0.58, gy - 40 * u, 26 * u)
        squall(g, Lw, gy - 70 * u, gy - 20 * u, 30, u, 4, 2)
      } },
    { depth: 'slope', top: nearTop, bottom: c => c.H,
      paint: ({ g, C, Lw, H, u, portrait, flicks }) => {
        const gy = H * (portrait ? 0.97 : 0.95), lip = gy - 24 * u
        dune(g, Lw, lip, H, C.colours.slope, C.colours.slopeShade, 8, u, 10)
        const fk = 6.2 * u * C.look.nearSize
        const men: [number, number, F.FigKind, boolean, number][] = portrait
          ? [[0.1, 0, 'rifle', false, 1], [0.32, -12, 'rifleAim', false, 0.94], [0.56, 4, 'flame', false, 1.04], [0.78, -10, 'rifle', false, 0.96], [0.95, 2, 'rifle', false, 1]]
          : [[0.04, 0, 'rifle', false, 1], [0.17, -12, 'rifleAim', false, 0.95], [0.3, 4, 'rifle', false, 1.04], [0.44, -8, 'bazooka', false, 0.98], [0.62, -12, 'flame', false, 0.95], [0.8, 6, 'rifle', false, 1.05], [0.94, -10, 'rifleAim', false, 0.94]]
        men.sort((a, b) => a[1] - b[1])
        for (const [fx, dy, kind, prone, sc] of men) {
          const k = fk * sc, x = Lw * fx, y = gy + dy * u
          put(g, x, y, k, false, () => F.figure(kind, 'side', prone, kh()))
          if (kind === 'rifleAim') flicks.push({ x: x + 16 * k, y: y - 8 * k, r: 3 * k })
        }
        const bx = Lw * (portrait ? 0.66 : 0.52), by = gy - 28 * u
        burst(g, bx, by, 30 * u)
        blownApart(g, bx, by, fk * 0.7, kh(), 'rifle', 77)
      } },
    { depth: 'pines', top: c => c.H * 0.5, bottom: c => c.H,
      paint: ({ g, C, Lw, H, u }) => {
        const R = rng(61)
        for (let x = R() * 200 * u; x < Lw; x += (420 + R() * 380) * u) pine(g, x, H + 60 * u, (190 + R() * 110) * u, C.colours.pines, 'rgba(230,236,242,.9)')
      } },
    // the squall: snow streaking past the lens, faster than anything else
    { depth: 'squall', top: () => 0, bottom: c => c.H,
      paint: ({ g, C, Lw, H, u }) => { squall(g, Lw, 0, H, 260 * C.look.snow!, u, 71, 1); squall(g, Lw, 0, H, 40 * C.look.snow!, u, 72, 2.4) } },
  ],
  // The capital at dusk: a burning skyline under a domed palace hung with the junta's banners; an olive tank
  // behind a barricade at the end of the avenue, men in the windows; khaki pushing up the street.
  urban: [
    { depth: 'sky', top: () => 0, bottom: c => c.hz + 40 * c.u,
      paint: ({ g, C, Lw, u, hz, flicks }) => {
        const sky = g.createLinearGradient(0, 0, 0, hz + 40 * u)
        sky.addColorStop(0, C.colours.skyTop); sky.addColorStop(0.5, C.colours.skyMid); sky.addColorStop(0.85, C.colours.skyLow); sky.addColorStop(1, C.colours.horizon)
        g.fillStyle = sky; g.fillRect(0, 0, Lw, hz + 40 * u)
        // searchlights sweeping, frozen
        for (const [fx, a] of [[0.2, -0.35], [0.55, 0.25], [0.8, -0.15]] as const) {
          const x = Lw * fx, y = hz, L = hz * 1.1
          const bg = g.createLinearGradient(x, y, x + Math.sin(a) * L, y - L); bg.addColorStop(0, 'rgba(255,240,200,.28)'); bg.addColorStop(1, 'rgba(255,240,200,0)')
          g.fillStyle = bg; g.beginPath(); g.moveTo(x - 4 * u, y); g.lineTo(x + Math.sin(a) * L - 40 * u, y - L); g.lineTo(x + Math.sin(a) * L + 40 * u, y - L); g.lineTo(x + 4 * u, y); g.closePath(); g.fill()
        }
        const R = rng(3)
        g.fillStyle = 'rgba(40,24,30,.55)'; for (let i = 0; i < 10; i++) { g.beginPath(); g.arc(Lw * (0.15 + R() * 0.7), hz * (0.12 + R() * 0.3), (4 + R() * 5) * u, 0, TAU); g.fill() }
        for (const [fx, fy] of [[0.3, 0.2], [0.68, 0.14]]) flicks.push({ x: Lw * fx, y: hz * fy, r: 8 * u })
      } },
    { depth: 'skyline', top: c => c.hz - 260 * c.u, bottom: c => c.hz + 30 * c.u,
      paint: ({ g, C, Lw, u, hz, flicks }) => {
        const R = rng(11)
        for (let x = -20 * u; x < Lw; x += (30 + R() * 50) * u) block(g, x, hz + 30 * u, (26 + R() * 40) * u, (60 + R() * 120) * u, C.colours.cityFar, u, R, null, 0.05)
        // the palace dome, center, with banners
        const px = Lw * 0.5, py = hz + 30 * u
        g.fillStyle = C.colours.palace; g.fillRect(px - 110 * u, py - 90 * u, 220 * u, 90 * u)
        g.fillRect(px - 40 * u, py - 150 * u, 80 * u, 60 * u)
        g.beginPath(); g.arc(px, py - 150 * u, 46 * u, Math.PI, 0); g.fill()
        g.fillRect(px - 2 * u, py - 214 * u, 4 * u, 20 * u)
        for (let i = -4; i <= 4; i++) { g.fillStyle = 'rgba(255,190,120,.35)'; g.fillRect(px + i * 22 * u - 3 * u, py - 80 * u, 6 * u, 60 * u) }
        for (const dx of [-80, -40, 40, 80]) banner(g, px + dx * u, py - 86 * u, 18 * u, 56 * u)
        for (const fx of [0.12, 0.3, 0.74, 0.9]) if (C.look.smoke) smoke(g, Lw * fx, hz + 10 * u, 220 * u, 22 * u, 1, true)
        for (let x = -10 * u; x < Lw; x += (40 + R() * 60) * u) if (Math.abs(x - px) > 130 * u) block(g, x, hz + 30 * u, (30 + R() * 50) * u, (40 + R() * 80) * u, C.colours.cityNear, u, R, flicks, 0.12)
        const haze = g.createLinearGradient(0, hz - 40 * u, 0, hz + 30 * u); haze.addColorStop(0, 'rgba(228,138,74,0)'); haze.addColorStop(1, 'rgba(228,138,74,.3)')
        g.fillStyle = haze; g.fillRect(0, hz - 40 * u, Lw, 70 * u)
      } },
    { depth: 'avenue', top: c => c.hz - 240 * c.u, bottom: c => c.hz + 120 * c.u,
      paint: ({ g, C, Lw, u, hz, portrait, flicks }) => {
        // the avenue: street, side buildings with men in the windows, the barricade and the tank
        const sy = hz + 30 * u
        g.fillStyle = C.colours.avenue; g.fillRect(0, sy, Lw, 90 * u)
        g.fillStyle = 'rgba(255,200,140,.15)'; for (let x = 0; x < Lw; x += 60 * u) g.fillRect(x, sy + 44 * u, 30 * u, 2 * u)
        const R = rng(19)
        for (const [fx, w, h] of [[0.02, 120, 210], [0.18, 90, 160], [0.78, 110, 190], [0.92, 130, 230]] as const) {
          const x = Lw * fx; block(g, x, sy + 4 * u, w * u, h * u, C.colours.buildings, u * 1.4, R, flicks, 0.15)
          for (let i = 0; i < 2; i++) { const wx = x + (20 + R() * (w - 40)) * u, wy = sy + 4 * u - (50 + R() * (h - 80)) * u; g.fillStyle = '#100c0c'; g.fillRect(wx - 9 * u, wy - 14 * u, 18 * u, 18 * u); put(g, wx, wy + 4 * u, 1.6 * u, true, () => foe('rifleAim')); flicks.push({ x: wx - 22 * u, y: wy - 9 * u, r: 4 * u }) }
          banner(g, x + w * u * 0.5, sy + 4 * u - h * u * 0.85, 16 * u, 48 * u)
        }
        // the barricade: sandbags and steel hedgehogs across the street, the tank behind
        const bx = Lw * (portrait ? 0.6 : 0.55)
        put(g, bx + 40 * u, sy + 20 * u, 3 * u, false, () => foeTank(Math.PI - 0.15, Math.PI - 0.05))
        flicks.push({ x: bx - 40 * u, y: sy + 4 * u, r: 12 * u })
        for (let i = -6; i <= 6; i++) sandbags(g, bx + i * 16 * u, sy + 40 * u, 2 * u)
        g.strokeStyle = '#1b1a1a'; g.lineWidth = 2.4 * u
        for (const dx of [-140, -100, 110, 150]) { const x = bx + dx * u, y = sy + 46 * u; g.beginPath(); g.moveTo(x - 10 * u, y); g.lineTo(x + 10 * u, y - 16 * u); g.moveTo(x + 10 * u, y); g.lineTo(x - 10 * u, y - 16 * u); g.moveTo(x, y + 2 * u); g.lineTo(x, y - 18 * u); g.stroke() }
        for (const dx of [-60, -20, 30]) { put(g, bx + dx * u, sy + 36 * u, 2.2 * u, true, () => foe('rifleAim')); flicks.push({ x: bx + dx * u - 36 * u, y: sy + 18 * u, r: 5 * u }) }
        put(g, bx + 70 * u, sy + 38 * u, 2.2 * u, true, () => foe('mg', true)); flicks.push({ x: bx + 40 * u, y: sy + 32 * u, r: 6 * u })
      } },
    { depth: 'street', top: c => c.hz + 70 * c.u - taller(c, 'midSize', 90), bottom: c => c.H,
      paint: ({ g, C, Lw, H, u, hz, portrait, flicks }) => {
        const top = hz + 110 * u
        const sg = g.createLinearGradient(0, top, 0, H); sg.addColorStop(0, C.colours.street); sg.addColorStop(1, C.colours.streetShade)
        g.fillStyle = sg; g.fillRect(0, top, Lw, H - top)
        const R = rng(37)
        for (let i = 0; i < 26; i++) { const x = R() * Lw, y = top + 20 * u + R() * (H - top) * 0.7, w = (10 + R() * 30) * u; g.fillStyle = R() < 0.5 ? '#6e5e56' : '#4a3d38'; g.beginPath(); g.moveTo(x - w, y); g.lineTo(x - w * 0.4, y - w * 0.5); g.lineTo(x + w * 0.3, y - w * 0.3); g.lineTo(x + w, y); g.closePath(); g.fill() }
        // a burned-out car
        const cx = Lw * 0.36, cy = top + 60 * u
        g.fillStyle = '#231b1a'; g.beginPath(); g.roundRect(cx - 40 * u, cy - 18 * u, 80 * u, 18 * u, 4 * u); g.fill(); g.beginPath(); g.roundRect(cx - 22 * u, cy - 32 * u, 44 * u, 16 * u, 6 * u); g.fill()
        if (C.look.smoke) smoke(g, cx, cy - 30 * u, 120 * u, 14 * u, 2, true)
        g.lineCap = 'round'
        tracer(g, Lw * 0.1, top + 70 * u, Lw * 0.45, hz + 50 * u, '#ffe3a0', u)
        tracer(g, Lw * 0.5, top + 60 * u, Lw * 0.6, hz + 60 * u, '#ffe3a0', u)
        tracer(g, Lw * 0.6, hz + 60 * u, Lw * 0.32, top + 70 * u, '#ff9b6a', u)
        tracer(g, Lw * 0.85, hz - 20 * u, Lw * 0.72, top + 74 * u, '#ff9b6a', u)
        const k = 3.2 * u * C.look.midSize, gy = top + (portrait ? 95 : 80) * u
        const men: [number, number, F.FigKind, boolean][] = [[0.06, 2, 'rifle', false], [0.16, -4, 'rifleAim', false], [0.27, 4, 'flame', false], [0.48, -2, 'rifle', false], [0.6, 4, 'mg', true], [0.72, -4, 'bazooka', false], [0.86, 2, 'rifleAim', false], [0.96, -3, 'rifle', false]]
        for (const [fx, d, kind, prone] of men) {
          const x = Lw * fx, y = gy + d * u
          put(g, x, y, k, false, () => F.figure(kind, 'side', prone, kh()))
          if (kind === 'rifleAim') flicks.push({ x: x + 16 * k, y: y - 8 * k, r: 3 * k })
          if (kind === 'mg') flicks.push({ x: x + 15 * k, y: y - 3 * k, r: 3.4 * k })
        }
        burst(g, Lw * 0.4, gy - 20 * u, 26 * u)
      } },
    { depth: 'rubble', top: nearTop, bottom: c => c.H,
      paint: ({ g, C, Lw, H, u, portrait, flicks }) => {
        const gy = H * (portrait ? 0.97 : 0.95), lip = gy - 24 * u
        dune(g, Lw, lip, H, C.colours.rubble, C.colours.rubbleShade, 8, u, 8)
        const R = rng(53)
        for (let i = 0; i < 30; i++) { const x = R() * Lw, y = lip + 10 * u + R() * (H - lip), w = (4 + R() * 12) * u; g.fillStyle = R() < 0.5 ? '#7a6a60' : '#3a2e2a'; g.fillRect(x, y, w, w * 0.6) }
        const fk = 6.2 * u * C.look.nearSize
        const men: [number, number, F.FigKind, boolean, number][] = portrait
          ? [[0.1, 0, 'rifle', false, 1], [0.32, -12, 'rifleAim', false, 0.94], [0.56, 4, 'rifle', false, 1.04], [0.78, -10, 'bazooka', false, 0.96], [0.95, 2, 'rifle', false, 1]]
          : [[0.04, 0, 'rifle', false, 1], [0.17, -12, 'rifleAim', false, 0.95], [0.3, 4, 'rifle', false, 1.04], [0.44, -8, 'bazooka', false, 0.98], [0.66, -12, 'mg', true, 0.95], [0.8, 6, 'rifle', false, 1.05], [0.94, -10, 'rifleAim', false, 0.94]]
        men.sort((a, b) => a[1] - b[1])
        for (const [fx, dy, kind, prone, sc] of men) {
          const k = fk * sc, x = Lw * fx, y = gy + dy * u
          put(g, x, y, k, false, () => F.figure(kind, 'side', prone, kh()))
          if (kind === 'rifleAim') flicks.push({ x: x + 16 * k, y: y - 8 * k, r: 3 * k })
          if (kind === 'mg') flicks.push({ x: x + 15 * k, y: y - 3 * k, r: 3.4 * k })
        }
        const bx = Lw * (portrait ? 0.66 : 0.55), by = gy - 28 * u
        burst(g, bx, by, 30 * u)
        blownApart(g, bx, by, fk * 0.7, kh(), 'rifle', 77)
      } },
    // the near ruin: a broken wall edge and a bent lamp post sliding past the lens
    { depth: 'ruins', top: c => c.H * 0.3, bottom: c => c.H,
      paint: ({ g, C, Lw, H, u }) => {
        const R = rng(67)
        for (let x = R() * 200 * u; x < Lw; x += (380 + R() * 320) * u) {
          if (R() < 0.5) { // a broken wall stub
            const w = (50 + R() * 40) * u, h = (120 + R() * 140) * u
            g.fillStyle = C.colours.ruins; g.beginPath(); g.moveTo(x, H); g.lineTo(x, H - h); g.lineTo(x + w * 0.4, H - h + 20 * u); g.lineTo(x + w * 0.7, H - h - 10 * u); g.lineTo(x + w, H - h * 0.6); g.lineTo(x + w, H); g.closePath(); g.fill()
          } else { // a lamp post, bent
            g.strokeStyle = '#151112'; g.lineWidth = 6 * u; g.beginPath(); g.moveTo(x, H); g.lineTo(x, H - 220 * u); g.quadraticCurveTo(x + 4 * u, H - 250 * u, x + 36 * u, H - 236 * u); g.stroke()
            g.fillStyle = '#151112'; g.beginPath(); g.ellipse(x + 40 * u, H - 232 * u, 10 * u, 5 * u, 0.4, 0, TAU); g.fill()
          }
        }
      } },
  ],
  // a pack's own scenes (its film-scenes.ts); one with the same name replaces the one here
  ...FILM_SCENES,
}
