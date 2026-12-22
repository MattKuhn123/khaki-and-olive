// Title screen (decided with Matt, 2026-12-08): a shape-drawn battle scene with the big stencil
// title. It opens silent ("press anywhere": browsers only allow sound after a press); the first
// press starts Theme 5 and slams the title in, Start fades Theme 5 out with the picture and opens the
// operations list.
//
// Parallax (Matt 2026-12-08): the battle is frozen mid-action and the camera slowly pans across
// it. The scene is painted ONCE into depth layers (sky, far mesas, olive ridge, mid dune, near
// charge, foreground wire); ui/scene-paint.ts paints and slides them, for the chapter films too.
import { THEME } from '../data/theme'
import * as F from '../render/figures'
import { TITLE, type TitleSettings } from '../data/title'
import { khaki as kh, foe, foeTank, paintLayers, rng, put, ridge, dune, smoke, plane, tracer, burst, flash, sandbags, blownApart, type Base, type PaintLayer } from './scene-paint'
/** Shots in the painted scene: tracer yellow, or the sides' own beam colours when a game's shots glow. */
const SHOT = THEME.shots.glow ? { khaki: THEME.battle.tracerKhaki, olive: THEME.battle.tracerOlive } : { khaki: '#ffe3a0', olive: '#ff9b6a' }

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

interface Layer { depth: keyof TitleSettings['depth']; top: PaintLayer<Base>['top']; bottom: PaintLayer<Base>['bottom']; paint: PaintLayer<Base>['paint'] }

let anims: Animation[] = []

/** Builds the layered scene inside host (replacing any earlier one) and starts the slow pan. */
export function paintTitleScene(host: HTMLElement) {
  const W = host.clientWidth, H = host.clientHeight
  if (!W || !H) return
  stopTitleScene()
  const portrait = H > W
  // u = one figure-scale unit; the scene is laid out in fractions of the screen
  const u = Math.min(W / 1000, H / 620) * (portrait ? 1.55 : 1)
  const hz = H * (portrait ? T.ground.horizonPhone : T.ground.horizon) // horizon
  anims = paintLayers(host, { W, H, u, hz, portrait }, LAYERS.map(L => ({ ...L, depth: T.depth[L.depth] })), {
    sweep: T.pan.sweep, pan: { duration: T.pan.seconds * 1000, iterations: Infinity, direction: 'alternate', easing: T.pan.ease },
    grain: T.scene.grain, vignette: T.scene.vignette, edge: '10,9,6', sun: T.sky.sunAcross,
  })
}

/** Stops the pan (the title is gone); the next paintTitleScene starts it again. */
export function stopTitleScene() { for (const a of anims) a.cancel(); anims = [] }

// ---------------------------------------------------------------- the layers, far to near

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
      put(g, wx, wy, tk * 0.9, false, () => foeTank(Math.PI - 0.6, Math.PI + 0.4, 0, 0.45, F.CHAR))
      // live olive tanks, one taking a hit, one firing
      const tx = Lw * (portrait ? 0.7 : 0.66), ty = hz + 36 * u
      put(g, tx, ty, tk, false, () => foeTank(Math.PI - 0.25, Math.PI - 0.1))
      burst(g, tx - 92 * u, ty - 6 * u, 46 * u)
      flash(g, tx - 62 * u, ty - 24 * u, 14 * u)
      const t2 = Lw * 0.9
      put(g, t2, hz + 44 * u, tk * 1.05, false, () => foeTank(Math.PI + 0.2, Math.PI - 0.15, 2))
      flash(g, t2 - 70 * u, hz + 24 * u, 18 * u)
      // sandbags and olive riflemen behind them, small with distance
      for (const [fx, fy] of [[0.42, 54], [0.47, 58], [0.52, 50], [0.78, 52], [0.83, 56]] as const) {
        put(g, Lw * fx, hz + fy * u, 2.4 * u, true, () => foe('rifleAim'))
        flash(g, Lw * fx - 16 * u, hz + (fy - 8) * u, 4 * u)
        sandbags(g, Lw * fx - 6 * u, hz + (fy + 2) * u, 2.4 * u)
      }
      put(g, Lw * 0.36, hz + 62 * u, 2.4 * u, true, () => foe('mg', true))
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
      tracer(g, Lw * 0.12, dy + 40 * u, Lw * 0.4, hz + 40 * u, SHOT.khaki, u)
      tracer(g, Lw * 0.3, dy + 30 * u, Lw * 0.6, hz + 30 * u, SHOT.khaki, u)
      tracer(g, Lw * 0.62, dy + 50 * u, Lw * 0.85, hz + 36 * u, SHOT.khaki, u)
      tracer(g, Lw * 0.5, hz + 50 * u, Lw * 0.28, dy + 30 * u, SHOT.olive, u)
      tracer(g, Lw * 0.8, hz + 54 * u, Lw * 0.6, dy + 40 * u, SHOT.olive, u)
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
