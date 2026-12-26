// Draws the battle. The sim says what happened (events); everything purely visual,
// like puddles, flying plastic men, smoke and sparks, lives here and uses Math.random freely.
import { SOUNDS } from '../data/sounds'
import { POWER_STYLES } from '../data/power-styles'
import { ARC, DEPOT, GREAT, SCULPTS, STRAW, WAGON, type Pose } from '../data/sculpts'
import * as FX from './power-fx'
import { ACT_LABEL } from '../data/lines'
import { badgeAlarm, clearOf, edgeMarks, heatOf, placeTag, tagShowsWords, type Box, type EdgeMark, type Heat, type TagStyle } from '../ui/map-tags'
import { behaviourOf, bodyOf, handOf, rowOf, STATS, type Hand } from '../data/stats'
import { LOOK } from '../data/look'
import { THEME } from '../data/theme'
import { POWERS } from '../data/powers'
import { drawParts } from './parts'
import { artySpread, centroid, heading, heliSpot, runSpots, type Sim } from '../sim/sim'
import { clamp } from '../sim/geom'
import { breaker } from '../sim/siege'
import { HUD } from '../data/hud'
import { ease, figuresAt, REF_H, REF_W, startLevel, zoomLevels } from '../ui/zoom-levels'
import { sectorName, sectorRect, type Sector } from '../sim/sectors'
import type { Wall, Heli, Job, Pickup, Side, SimEvent, Smoke, Squad, Unit } from '../sim/types'

/** How high gunships fly above their shadows, in map px. */
const HELI_ALT = 42
/** the enemy's crates on the map: green for health, blue for command points, so they never look like orders (cream) or alarms (orange) */
const star5 = (g: CanvasRenderingContext2D, x: number, y: number, r: number) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.42 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) } g.closePath(); g.fill() }
const PICKUP = { health: '#b9d98a', cp: '#8fc7ea' }
import { biomeLook, type BiomeLook, type LightLook } from '../data/biomes'
import { ut } from '../data/ui-text'
import { castShadow, darkGround, FALL, glow, lightOf, litLook, star, type Lighting } from './light'
import { drawPalisade, drawTower, TOWER_FLOOR } from './forts'
import { drawBuilding, drawCrossing, drawFlakGun, drawTraps, drawWire, paintTerrain, resFor, rr } from './terrain'
import { flakLive } from '../sim/emplacements'
import { hasEngineers } from '../sim/jobs'
import * as F from './figures'
import type { Pal, Grime, ChunkShape, FigKind } from './figures'

/** '#rrggbb' as rgba() with alpha a, each channel shifted by `shade` (negative = darker). */
/** '#e27a3b' as '226,122,59', for rgba() strings built in place. */
const rgbOf = (hex: string) => { const n = parseInt(hex.slice(1, 7), 16); return `${n >> 16},${(n >> 8) & 255},${n & 255}` }
export function rgba(hex: string, a: number, shade = 0) {
  const n = parseInt(hex.slice(1, 7), 16), c = (v: number) => Math.max(0, Math.min(255, v + shade))
  return `rgba(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)},${a})`
}
/** Battlefield colours of this version of the game (theme.ts battle; the theme lab swaps them live). */
export const PAL = THEME.battle
const R = (a: number, b: number) => a + Math.random() * (b - a)
/** The enemy's own version of a sound, when the game has one (data/sounds.ts: 'rifleFoe' beside 'rifle'); else the shared one. */
const voiced = (kind: string, side: Side) => side === 'olive' && SOUNDS[kind + 'Foe'] ? kind + 'Foe' : kind
const angDiff = (a: number, b: number) => { let d = (b - a) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; return d }
const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

type Part = { k: string; x: number; y: number; vx?: number; vy?: number; life: number; max: number; r?: number; rot?: number; vr?: number; col?: string; sz?: number; delay?: number; gray?: number; a?: number }
type Decal = { pal?: Pal; bit?: Bit; k: string; x: number; y: number; t0?: number; col?: string; deep?: string; n?: number[]; face?: number; r?: number; rot?: number; sz?: number; scale?: number; side?: Side }
type Flyer = { x: number; y: number; z: number; vx: number; vy: number; vz: number; rot: number; vr: number; col: string; deep: string; light: string; done?: boolean; bounced?: boolean; n: number[] }
// per-figure look and animation state, purely visual
type Sprite = { cv: HTMLCanvasElement; ox: number; oy: number; made: number; used: number }
type Vis = { sprites?: Map<string, Sprite>; P: Pal; grime: Grime; kick: number; aim: number; setup: number; hull: number; turret: number; tread: number; lx: number; ly: number; fired: number; moving: boolean }
// a fallen figure: tips over (or flies), then melts into a puddle
type Corpse = { sprites?: Map<string, Sprite>; x: number; y: number; kind: string; side: Side; P: Pal; t: number; land: number; dir: number; sign: number; maimed: boolean; burn: boolean; n: number[]; fling: { z: number; vx: number; vy: number; vz: number; rot: number; spin: number } | null; done?: boolean }
// a flying piece of plastic: an arm, a leg, a head, a gun or a helmet
type Bit = { shape: ChunkShape | 'helmet'; kind: string; P: Pal; x: number; y: number; z: number; vx: number; vy: number; vz: number; rot: number; spin: number; b: number; done?: boolean }

/** A screen-sized copy of a big map layer. key: what it shows; zk: at which zoom; ox, oy: the view it was painted for;
 *  sc: at which zoom; mx, my: its margin past the screen (its own px); res: its pixels per screen pixel. */
/** A layer's pixels: its size, and map (x, y) sits at pixel (x * k + ex, y * k + ey). */
type LayerPx = { w: number; h: number; k: number; ex: number; ey: number }
type Layer = { cv: HTMLCanvasElement; g: CanvasRenderingContext2D; key: string; zk: string; ox: number; oy: number; sc: number; mx: number; my: number; res: number }
// colour text for the particles' few shades, made once each
const colMemo = (f: (n: number) => string) => { const m = new Map<number, string>(); return (n: number) => { let c = m.get(n); if (!c) { c = f(n); m.set(n, c) } return c } }
const smokeCol = colMemo(g => `rgb(${g},${g - 6},${g - 14})`), fireCol = colMemo(g => `rgb(255,${g},40)`)
export interface SelState { squads: Squad[]; all: boolean }

/** The red of the chips that point at goals off screen. */
const GOAL_RED = '#c8452f'
export class Renderer {
  ctx: CanvasRenderingContext2D
  view = { sc: 1, sc0: 1, zoom: 1, camX: 0, camY: 0, ox: 0, oy: 0, dpr: 1, cw: 0, ch: 0, init: false }
  sim: Sim | null = null
  terrain: HTMLCanvasElement | null = null; scrubLayer: HTMLCanvasElement | null = null
  mess: HTMLCanvasElement; mctx: CanvasRenderingContext2D; MS = 1.5
  /** Has anything been baked into the mess layer yet? Until then the ground picture skips it (a whole-map copy saved). */
  private messUsed = false
  /** Screen-sized copies of the big map layers (ground, scrub, fog), redrawn only when the view moves.
   *  Scaling a whole-map image every frame is the main cost of a frame without a GPU; a 1:1 copy is cheap. */
  private layers = new Map<string, Layer>()
  /** How far past each screen edge a layer is painted once the view pans (share of the screen). */
  static LAYER_MARGIN = 0.2
  private layerGen = 0; private fogAt = -1; private fogGen = 0; private fogSimT = NaN
  /** How often the fog of war is repainted (seconds); the view moving repaints it at once. */
  static FOG_EVERY = 1 / 20
  /** The fog is soft, so it is painted at this share of the screen's resolution and stretched to fit. */
  static FOG_RES = 0.5
  /** Rough (unsmoothed) ground while zooming, about half the cost of a zoom frame; see render().
   *  Off: while moving, the sand shows a faint grain and the fog can lag at the edges for a moment. */
  /** How sharp the picture is drawn, in canvas pixels per screen pixel (at most). Lower is faster on weak phones: the game's Sharpness setting. */
  maxDpr = 2
  static QUICK_ZOOM = false; static QUICK_ZOOM_REST = 0.15
  private lastSc = 0; private zoomedAt = -1
  parts: Part[] = []; decals: Decal[] = []; flyers: Flyer[] = []
  vis = new Map<Unit, Vis>(); corpses: Corpse[] = []; bits: Bit[] = []
  figMode = true; FS = 1; TS = 1
  /** Labs that should always show figures (the unit lab) set this. */
  forceFigures = false
  /** The game's two fixed zoom levels (Out = icons, In = figures) instead of free zoom. The labs leave this off. */
  useLevels = false
  /** The level settings (the HUD lab swaps in its own). */
  zoomCfg = HUD.zoom
  level = 0
  private glide: { z0: number; z1: number; x0: number; y0: number; x1: number; y1: number; t0: number } | null = null
  tagStyle: TagStyle = 'picked' // squad tags over the men: see src/ui/map-tags.ts
  hud = true // the labs turn off order lines, squad tags and callouts
  reveal = false // the labs can lift the fog of war
  /** electric arcs in the air: from, to, and how they are bent */
  private arcs: { x1: number; y1: number; x2: number; y2: number; life: number; side: Side; seed: number; thin: boolean }[] = []
  tracers: { x1: number; y1: number; x2: number; y2: number; life: number; side: Side; heavy?: boolean; mg?: boolean }[] = []
  callouts: { x: number; y: number; text: string; col: string; t0: number }[] = []
  pings: { x: number; y: number; t0: number }[] = []
  orderFlash: { x: number; y: number; t0: number } | null = null
  shake = 0; flash = 0
  /** name tags of the command posts you can send reinforcements to (only with more than one), in screen space */
  /** the first-time tip that is up: the renderer pulses what it is about ('posts': name tags, 'jobs': the job rings) */
  teach = ''
  postTags: { id: string; x: number; y: number; w: number; h: number }[] = []
  tagRects: { sq: Squad; x: number; y: number; w: number; h: number; edge?: boolean }[] = [] // edge: a chip for a squad off screen
  private requestPlate: Box | null = null // the marker of what a squad asks for: squad tags keep off it
  private iconPath: { d: string; path: Path2D } | null = null
  keepClear: Box | null = null // the zoom buttons over the map: edge chips keep out from under them
  goalRects: { gx: number; gy: number; x: number; y: number; w: number; h: number }[] = [] // chips pointing at goals (and at what a squad asks for) off screen
  /** A spot order being given: pressed at `from`, finger now at `to` (world px); r is the circle's radius so far. */
  /** Area select in progress: the painted trail of circles (map units). */
  sweepAim: { pts: { x: number; y: number }[]; r: number } | null = null
  spotAim: { from: { x: number; y: number }; to: { x: number; y: number }; r: number; face: number | null } | null = null
  mouse: { x: number; y: number } | null = null; armedPreview = false
  /** a pack's beams from orbit and shots stopped by a shield, just now */
  private strikes: { x: number; y: number; t0: number }[] = []; private blocks: { x: number; y: number; t0: number }[] = []
  /** The power being aimed right now: pressed at `from`, finger now at `to` (world px). */
  aim: { k: string; from: { x: number; y: number }; to: { x: number; y: number } } | null = null

  constructor(public cv: HTMLCanvasElement) {
    this.ctx = cv.getContext('2d')!
    this.mess = document.createElement('canvas'); this.mctx = this.mess.getContext('2d')!
    // Browsers may wipe canvases while the page sits in the background (phones do this to save memory)
    // and say so with contextrestored. Paint the ground again then, or the map stays black.
    const restored = () => this.repaintGround()
    for (const c of [cv, this.mess]) c.addEventListener?.('contextrestored', restored)
    globalThis.document?.addEventListener?.('visibilitychange', () => { if (document.visibilityState === 'visible') this.repaintGround() })
  }
  /** How much of the light of the mission's time of day is drawn (Settings > Lighting). */
  lighting: Lighting = 'full'
  /** The light this mission is painted in (null: Lighting is off) and the ground's colours as they look in it. */
  private light: LightLook | null = null; private look: BiomeLook = biomeLook('desert')
  /** Long shadows under the men, and firelight round blasts: the only light drawn every frame. */
  private get live() { return this.lighting === 'full' ? this.light : null }
  setLighting(to: Lighting) {
    const repaint = (to === 'off') !== (this.lighting === 'off')
    this.lighting = to; if (repaint) this.repaintGround()
  }
  /** A man's own colours as they show in this light: gear in its own colours, brighter on dark ground. Lighting off: just the plastic. */
  private seenPal(P: Pal): Pal { const own = P.own ?? P; return this.light ? F.dressed(own, this.light.men) : own }
  private plain: HTMLCanvasElement[] | null = null
  /** The ground for a map on paper (briefing, pause): always in plain colours, so the pencil marks read at night too. */
  paperGround(): (HTMLCanvasElement | null)[] {
    if (!this.light || !this.sim) return [this.terrain, this.scrubLayer]
    if (!this.plain) { const t = paintTerrain(this.sim.mission, this.sim.world, false, 0.5); this.plain = [t.terrain, t.scrubLayer]
      // a fort's walls and towers stand on the paper too (in the battle they are drawn live)
      const g = t.terrain.getContext('2d'); if (g && this.sim.walls.length) { for (const w of this.sim.walls) drawPalisade(g, w, this.sim.t, w.own ? LOOK.khaki.col : LOOK.olive.col, '#f1edf8', false, this.look.walls === 'stone'); if (this.look.ramparts === 'timber') for (const o of this.sim.world.enterOb) if (o.pill) for (const front of [false, true]) drawTower(g, o, front, o.own ? LOOK.khaki.col : LOOK.olive.col, '#f1edf8', this.look.walls === 'stone') } }
    return this.plain
  }
  /** Paint the ground (sand, roads, rocks, scrub) for the current mission from scratch.
   *  It is the same picture every time (seeded), so this is safe whenever the old one may be gone. */
  repaintGround() {
    if (!this.sim) return
    for (const c of [this.terrain, this.scrubLayer]) if (c) { c.width = 0; c.height = 0 } // hand the old memory back now (phones count it)
    const T = this.sim.mission.terrain, light = this.lighting === 'off' ? null : lightOf(T.biome, T.time)
    this.light = light; this.look = light ? litLook(T.biome, light) : biomeLook(T.biome); this.plain = null
    for (const x of [...this.vis.values(), ...this.corpses, ...this.bits]) x.P = this.seenPal(x.P)
    this.dropSprites()
    this.holes.clear() // the fog's ready-made holes could have been wiped too: make them again as needed
    const t = paintTerrain(this.sim.mission, this.sim.world, !!light); this.terrain = t.terrain; this.scrubLayer = t.scrubLayer
    for (const c of [this.terrain, this.scrubLayer]) c.addEventListener?.('contextrestored', () => this.repaintGround())
    this.layerGen++
  }
  /** keepGround: reuse the painted ground (the map lab, redrawing the same map many times while editing). */
  setSim(sim: Sim, keepView = false, keepGround = false) {
    const same = !!this.sim && this.sim.mission === sim.mission && !!this.terrain
    this.sim = sim
    // a fresh ground for every game, even the same mission again: the last picture may have been wiped
    if (!(keepGround && same)) this.repaintGround()
    const ms = resFor(sim.W, sim.H, this.MS); this.mess.width = Math.round(sim.W * ms); this.mess.height = Math.round(sim.H * ms); this.mctx.setTransform(ms, 0, 0, ms, 0, 0); this.messUsed = false
    this.layerGen++; this.fogAt = -1; this.fogSimT = NaN
    this.parts = []; this.decals = []; this.flyers = []; this.tracers = []; this.arcs = []; this.callouts = []; this.pings = []; this.orderFlash = null
    this.dropSprites(); this.strikes = []; this.blocks = []; this.vis = new Map(); this.corpses = []; this.bits = []
    if (!keepView) this.view.init = false
    this.resize()
  }

  /** A screen-sized layer, repainted (in map coordinates) only when the zoom, the screen size or `extra` changes.
   *  Once the view starts sliding (a pan), the layer is painted with a margin round the screen
   *  (LAYER_MARGIN of the screen on each side) and from then on only shifted while the pan stays inside it,
   *  so panning costs a copy instead of a repaint. A zoom step repaints it without the margin (the next
   *  step would repaint it anyway). */
  private layer(name: string, extra: string | number, paint: (g: CanvasRenderingContext2D, px: LayerPx) => void, res = 1, loose = false) {
    const { sc, ox, oy, dpr } = this.view, w = Math.ceil(this.cv.width * res), h = Math.ceil(this.cv.height * res), k = dpr * res
    let L = this.layers.get(name)
    if (!L) { const cv = document.createElement('canvas'); L = { cv, g: cv.getContext('2d')!, key: '', zk: '', ox: 0, oy: 0, sc: 1, mx: 0, my: 0, res }; this.layers.set(name, L) }
    // loose: any zoom will do for now (the picture is stretched to fit), until `loose` is dropped
    const zk = loose ? `${w}x${h}|${k}|loose` : `${w}x${h}|${sc}|${k}`, key = `${this.layerGen}|${extra}|${zk}`
    const dx = Math.round((ox - L.ox) * k), dy = Math.round((oy - L.oy) * k)
    if (L.key !== key || (!loose && (Math.abs(dx) > L.mx || Math.abs(dy) > L.my))) {
      const room = L.zk === zk && (dx !== 0 || dy !== 0 || L.mx > 0)
      const mx = room ? Math.round(w * Renderer.LAYER_MARGIN) : 0, my = room ? Math.round(h * Renderer.LAYER_MARGIN) : 0
      const cw = w + 2 * mx, ch = h + 2 * my
      if (L.cv.width !== cw || L.cv.height !== ch) { L.cv.width = cw; L.cv.height = ch } else { L.g.setTransform(1, 0, 0, 1, 0, 0); L.g.clearRect(0, 0, cw, ch) }
      L.g.setTransform(sc * k, 0, 0, sc * k, ox * k + mx, oy * k + my); paint(L.g, { w: cw, h: ch, k: sc * k, ex: ox * k + mx, ey: oy * k + my })
      L.key = key; L.zk = zk; L.ox = ox; L.oy = oy; L.sc = sc; L.mx = mx; L.my = my; L.res = res
    }
    return L
  }
  private holes = new Map<string, HTMLCanvasElement>()
  private fogMask: { cv: HTMLCanvasElement; g: CanvasRenderingContext2D } | null = null
  /** A soft hole for the fog: solid from the middle out to `inner` of the radius R (in layer pixels), fading to nothing at R. */
  private hole(R: number, inner: number) {
    const key = R + '|' + inner; let h = this.holes.get(key)
    if (!h) {
      if (this.holes.size > 24) this.holes.clear() // zoom levels and sight ranges only ever make a handful
      h = document.createElement('canvas'); h.width = h.height = 2 * R + 2
      const g = h.getContext('2d')!, c = R + 1, gr = g.createRadialGradient(c, c, R * inner, c, c, R)
      gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(c, c, R, 0, 7); g.fill()
      this.holes.set(key, h)
    }
    return h
  }
  /** Copy a screen layer onto the frame, shifted by the screen shake (in map units). */
  private blit(L: Layer, sx: number, sy: number) {
    const ctx = this.ctx, { sc, ox, oy, dpr } = this.view
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0)
    const shx = Math.round(sx * sc * dpr), shy = Math.round(sy * sc * dpr)
    if (L.res === 1 && L.sc === sc) ctx.drawImage(L.cv, Math.round((ox - L.ox) * dpr) - L.mx + shx, Math.round((oy - L.oy) * dpr) - L.my + shy)
    else {
      // a coarse layer (the fog), or one painted at another zoom, is stretched to fit, without smoothing:
      // smoothing a whole screen costs about as much as the rest of the frame, and on a soft picture it doesn't show
      const f = sc / (L.sc * L.res), x = (ox - L.ox * sc / L.sc) * dpr - L.mx * f + shx, y = (oy - L.oy * sc / L.sc) * dpr - L.my * f + shy
      ctx.imageSmoothingEnabled = false; ctx.drawImage(L.cv, x, y, L.cv.width * f, L.cv.height * f)
    }
    ctx.restore()
    ctx.setTransform(sc * dpr, 0, 0, sc * dpr, (ox + sx * sc) * dpr, (oy + sy * sc) * dpr)
  }

  // ---------------- camera ----------------
  /** How much smaller a whole-map fit draws this map than a Sandbox-sized (1500 x 950) one. Zoom is
   *  counted from the fit, so on a bigger map full zoom and the plastic figures come this much later,
   *  and a soldier is as big on screen at full zoom as on Sandbox. 1 on any map Sandbox's size or smaller. */
  get zoomK() { const v = this.view; return v.cw > 0 && v.sc0 > 0 ? Math.max(1, Math.min(v.cw / 1500, v.ch / 950) / v.sc0) : 1 }
  get maxZoom() { return this.useLevels ? Math.max(4 * this.zoomK, this.levelZooms[this.levelZooms.length - 1]) : 4 * this.zoomK }
  /** The zoom of each level on this screen and map. */
  get levelZooms() { return zoomLevels(this.view.cw, this.view.ch, this.sim?.W ?? REF_W, this.sim?.H ?? REF_H, this.zoomCfg) }
  get gliding() { return !!this.glide }
  /** Glide to a level. Centred on (x, y) if given; else the map point under screen point (sx, sy) stays put (default: mid-screen). */
  goLevel(level: number, at?: { x: number; y: number } | null, sx?: number, sy?: number) {
    const v = this.view, z1 = this.levelZooms[level], sc1 = v.sc0 * z1
    sx ??= v.cw / 2; sy ??= v.ch / 2
    let x1: number, y1: number
    if (at) { x1 = at.x; y1 = at.y }
    else { const wx = (sx - v.ox) / v.sc, wy = (sy - v.oy) / v.sc; x1 = wx - (sx - v.cw / 2) / sc1; y1 = wy - (sy - v.ch / 2) / sc1 }
    // where the camera really ends up once kept inside the map
    const W = this.sim?.W ?? REF_W, H = this.sim?.H ?? REF_H, hw = v.cw / (2 * sc1), hh = v.ch / (2 * sc1)
    x1 = W <= 2 * hw ? W / 2 : clamp(x1, hw, W - hw); y1 = H <= 2 * hh ? H / 2 : clamp(y1, hh, H - hh)
    this.level = level
    this.glide = { z0: v.zoom, z1, x0: v.camX, y0: v.camY, x1, y1, t0: performance.now() }
    if (this.zoomCfg.glide <= 0) this.stepGlide()
  }
  /** Moves a step's glide along; with no glide running, keeps the view on its level (after a resize or a HUD lab change). */
  stepGlide() {
    if (!this.useLevels) return
    const v = this.view, g = this.glide
    if (!g) { const z = this.levelZooms[this.level]; if (Math.abs(v.zoom - z) > 1e-6) { v.zoom = z; this.updateView() } return }
    const t = this.zoomCfg.glide > 0 ? (performance.now() - g.t0) / 1000 / this.zoomCfg.glide : 1, e = ease(t)
    v.zoom = g.z0 * Math.pow(g.z1 / g.z0, e); v.camX = g.x0 + (g.x1 - g.x0) * e; v.camY = g.y0 + (g.y1 - g.y0) * e
    if (t >= 1) { v.zoom = g.z1; v.camX = g.x1; v.camY = g.y1; this.glide = null }
    this.updateView()
  }
  updateView() {
    const v = this.view, W = this.sim?.W ?? 1500, H = this.sim?.H ?? 950
    v.zoom = clamp(v.zoom, 1, this.maxZoom); const sc = v.sc0 * v.zoom; v.sc = sc
    const hw = v.cw / (2 * sc), hh = v.ch / (2 * sc)
    v.camX = W <= 2 * hw ? W / 2 : clamp(v.camX, hw, W - hw)
    v.camY = H <= 2 * hh ? H / 2 : clamp(v.camY, hh, H - hh)
    v.ox = v.cw / 2 - v.camX * sc; v.oy = v.ch / 2 - v.camY * sc
  }
  resize() {
    const r = this.cv.getBoundingClientRect(), dpr = Math.min(this.maxDpr, window.devicePixelRatio || 1), v = this.view
    const W = this.sim?.W ?? 1500, H = this.sim?.H ?? 950
    this.cv.width = Math.max(1, Math.round(r.width * dpr)); this.cv.height = Math.max(1, Math.round(r.height * dpr)); this.screenDrawn = false
    v.dpr = dpr; v.cw = r.width; v.ch = r.height; v.sc0 = Math.min(r.width / W, r.height / H) || 1
    if (!v.init && r.width > 0 && this.sim) {
      v.init = true; v.zoom = 1; v.camX = W / 2; v.camY = H / 2
      if (this.useLevels) {
        this.glide = null; this.level = startLevel(r.width); v.zoom = this.levelZooms[this.level]
        if (v.zoom > 1.001) { v.camX = this.sim.mission.phoneCamera.x; v.camY = this.sim.mission.phoneCamera.y }
      } else if (r.width < 600) { v.zoom = Math.max(r.width / W, r.height / H) / v.sc0; v.camX = this.sim.mission.phoneCamera.x; v.camY = this.sim.mission.phoneCamera.y }
    } else if (this.useLevels && !this.glide) v.zoom = this.levelZooms[this.level]
    this.updateView()
  }
  zoomAt(z: number, sx: number, sy: number) {
    const v = this.view, wx = (sx - v.ox) / v.sc, wy = (sy - v.oy) / v.sc
    v.zoom = clamp(z, 1, this.maxZoom); const sc = v.sc0 * v.zoom
    v.camX = wx - (sx - v.cw / 2) / sc; v.camY = wy - (sy - v.ch / 2) / sc; this.updateView()
  }
  centerOn(x: number, y: number) { this.view.camX = x; this.view.camY = y; this.updateView() }
  w2s(x: number, y: number) { return { x: this.view.ox + x * this.view.sc, y: this.view.oy + y * this.view.sc } }
  onScreen(x: number, y: number) { const p = this.w2s(x, y); return p.x > -60 && p.y > -60 && p.x < this.view.cw + 60 && p.y < this.view.ch + 60 }

  // ---------------- events -> effects ----------------
  apply(ev: SimEvent, play: (kind: string, x?: number, y?: number, r?: number) => void) {
    const t = this.sim!.t
    switch (ev.e) {
      case 'shot': {
        const burst = behaviourOf(ev.weapon).sound === 'mg' // machine-gun bursts fire low (the gunner lies prone) and sound heavier
        // gunship rounds start up in the air; rounds fired at a gunship end there
        const z1 = ev.from === 'heli' ? HELI_ALT : !this.figMode ? 0 : ev.heavy ? 11 * this.TS : burst ? 5 * this.FS : 12 * this.FS, z2 = ev.at === 'heli' ? HELI_ALT : this.figMode && ev.hit ? 10 * this.FS : 0
        const from = ev.from === 'turret' ? FX.turretMuzzle(ev.x1, ev.y1, ev.x2, ev.y2) : { x: ev.x1, y: ev.y1 - z1 }
        this.tracers.push({ x1: from.x, y1: from.y, x2: ev.x2, y2: ev.y2 - z2, life: ev.heavy ? 0.12 : burst || ev.from === 'heli' ? 0.12 : 0.09, side: ev.side, heavy: ev.heavy, mg: burst || ev.from === 'heli' })
        if (ev.from !== 'heli') this.parts.push({ k: 'flash', x: from.x, y: from.y, life: 0.06, max: 0.06 })
        if (!ev.hit && ev.at !== 'heli') this.parts.push({ k: 'dust', x: ev.x2, y: ev.y2, life: 0.5, max: 0.5, r: 2 })
        if (ev.at === 'heli' && ev.hit) this.parts.push({ k: 'spark', x: ev.x2, y: ev.y2 - z2, vx: R(-80, 80), vy: R(-80, 80), life: 0.2, max: 0.2 })
        play(ev.from ? 'minigun' : voiced(ev.heavy ? 'cannon' : burst ? 'mg' : 'rifle', ev.side), ev.x1, ev.y1)
        break
      }
      case 'spark':
        for (let i = 0; i < 6; i++) { const a = Math.random() * 6.28, v = R(40, 120); this.parts.push({ k: 'spark', x: ev.x, y: ev.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: R(0.15, 0.3), max: 0.3 }) }
        play('spark', ev.x, ev.y); break
      case 'rocket': play('rocket', ev.x, ev.y); break
      case 'blow': {
        const y = ev.y - (this.figMode ? 13 * this.FS : 0)
        for (let i = 0; i < (ev.charge ? 9 : ev.hit ? 4 : 2); i++) { const a = Math.random() * 6.28, v = R(30, ev.charge ? 150 : 90); this.parts.push({ k: 'spark', x: ev.x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: R(0.1, 0.22), max: 0.22 }) }
        if (ev.charge) { this.parts.push({ k: 'dust', x: ev.x, y: ev.y, life: 0.6, max: 0.6, r: 6 }); this.shake = Math.max(this.shake, reducedMotion ? 0 : 1.5) }
        play(ev.charge ? 'charge' : ev.hit ? 'clash' : 'parry', ev.x, ev.y); break
      }
      case 'wallHit':
        for (let i = 0; i < (ev.big ? 12 : 3); i++) { const a = Math.random() * 6.28, v = R(30, ev.big ? 150 : 70); this.parts.push({ k: 'chip', x: ev.x, y: ev.y - 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, rot: R(0, 6), vr: R(-20, 20), life: 0.6, max: 0.6, col: ['#8a5f36', '#c9995c', '#5a3a1e'][i % 3], sz: R(1.5, 3.4) }) }
        if (ev.big) this.shake = Math.max(this.shake, reducedMotion ? 0 : 1.6)
        play(ev.big ? 'ram' : 'hack', ev.x, ev.y); break
      case 'wallDown':
        for (let i = 0; i < 34; i++) { const a = Math.random() * 6.28, v = R(40, 200); this.parts.push({ k: 'chip', x: ev.x + R(-0.5, 0.5) * ev.w, y: ev.y + R(-0.5, 0.5) * ev.h - 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, rot: R(0, 6), vr: R(-20, 20), life: 0.9, max: 0.9, col: ['#8a5f36', '#c9995c', '#5a3a1e'][i % 3], sz: R(2, 5) }) }
        for (let i = 0; i < 14; i++) this.parts.push({ k: 'smoke', x: ev.x + R(-0.5, 0.5) * ev.w, y: ev.y + R(-0.5, 0.5) * ev.h, vx: R(-26, 26), vy: R(-26, 6), life: R(0.9, 1.8), max: 1.8, r: R(6, 13), delay: 0, gray: 170 })
        this.plain = null; this.shake = Math.max(this.shake, reducedMotion ? 0 : 6); play('crash', ev.x, ev.y); break
      case 'throw': play('throw', ev.x, ev.y); break
      case 'loose': if (!STATS.weapons[ev.weapon]?.fire) play(voiced('bow', ev.side), ev.x, ev.y); break
      case 'potDown':
        for (let i = 0; i < 9; i++) { const a = R(0, 6.3), v = R(20, 90); this.parts.push({ k: 'fire', x: ev.x, y: ev.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - 20, life: R(0.25, 0.5), max: 0.5, r: R(2, 5) }) }
        play('potfire', ev.x, ev.y); break
      case 'arrowDown':
        if (!ev.hit) { this.decals.push({ k: 'arrow', x: ev.x, y: ev.y, rot: Math.PI / 2 + Math.cos(ev.a) * -0.7 }); this.parts.push({ k: 'dust', x: ev.x, y: ev.y, life: 0.35, max: 0.35, r: 1.4 }) }
        play('thud', ev.x, ev.y); break
      case 'block': this.blocks.push({ x: ev.x, y: ev.y, t0: t }); if (this.blocks.length > 40) this.blocks.shift(); play('shield', ev.x, ev.y); break
      case 'strike': this.strikes.push({ x: ev.x, y: ev.y, t0: t }); play('strike', ev.x, ev.y); break
      case 'flame': {
        if (ARC) { this.throwArcs(ev.x, ev.y, ev.a, ev.side); play(voiced('flame', ev.side), ev.x, ev.y); break }
        for (let i = 0; i < 7; i++) { const a = ev.a + R(-0.35, 0.35), v = R(170, 320); this.parts.push({ k: 'fire', x: ev.x + Math.cos(ev.a) * 8, y: ev.y + Math.sin(ev.a) * 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: R(0.25, 0.4), max: 0.4, r: R(3, 6) }) }
        play(voiced('flame', ev.side), ev.x, ev.y); break
      }
      case 'explosion':
        if (ev.air) { this.parts.push({ k: 'boom', x: ev.x, y: ev.y - HELI_ALT, life: 0.3, max: 0.3, r: ev.r }); for (let i = 0; i < 5; i++) this.parts.push({ k: 'smoke', x: ev.x, y: ev.y - HELI_ALT, vx: R(-20, 20), vy: R(-20, 10), life: R(0.8, 1.4), max: 1.4, r: R(3, 6), delay: 0, gray: 90 }) }
        else this.explodeFx(ev.x, ev.y, ev.r, ev.small)
        play('boom', ev.x, ev.y, ev.r); break
      case 'hurt': { const col = ev.side === 'khaki' ? PAL.khaki : PAL.olive; for (let i = 0; i < 2; i++) this.parts.push({ k: 'chip', x: ev.x, y: ev.y, vx: R(-40, 40), vy: R(-40, 40), rot: R(0, 6), vr: R(-10, 10), life: 0.5, max: 0.5, col, sz: 1.4 }); break }
      case 'death': this.death(ev, t, play); break
      case 'callout': if (!ev.text) break; this.callouts.push({ x: ev.x, y: ev.y, text: ev.text, col: ev.col, t0: t }); if (this.callouts.length > 30) this.callouts.shift(); break
      case 'ping': this.pings.push({ x: ev.x, y: ev.y, t0: t }); break
      case 'decal':
        if (ev.k === 'scorch') this.decals.push({ k: 'scorch', x: ev.x, y: ev.y, r: ev.r })
        else if (ev.k === 'crate') this.decals.push({ k: 'crate', x: ev.x, y: ev.y, rot: R(-0.4, 0.4) })
        else this.decals.push({ k: ev.k, x: ev.x, y: ev.y, face: ev.face, side: ev.side })
        break
      case 'orderFlash': this.orderFlash = { x: ev.x, y: ev.y, t0: t }; break
      case 'sfx': play(ev.kind, ev.x, ev.y); break
    }
  }
  private death(ev: Extract<SimEvent, { e: 'death' }>, t: number, play: (k: string, x?: number, y?: number) => void) {
    if (bodyOf(ev.kind) === 'tank' || ev.kind === 'truck') return
    let best: Unit | null = null, bd = 1e9
    for (const u of this.sim!.units) if (u.side === ev.side && u.kind === ev.kind) { const d = Math.hypot(u.x - ev.x, u.y - ev.y); if (d < bd) { bd = d; best = u } }
    const P = (best && this.vis.get(best)?.P) || this.seenPal(F.variedPal(ev.side))
    const n: number[] = []; for (let i = 0; i < 9; i++) n.push(R(0.75, 1.2))
    let dir = Math.atan2(ev.y - ev.by, ev.x - ev.bx); if (!isFinite(dir) || (ev.x === ev.bx && ev.y === ev.by)) dir = ev.face + Math.PI
    dir += R(-0.4, 0.4)
    const c: Corpse = { x: ev.x, y: ev.y, kind: ev.kind, side: ev.side, P, t: 0, land: 0, dir, sign: Math.cos(dir) >= 0 ? 1 : -1, maimed: false, burn: ev.how === 'burn', n, fling: null }
    if (ev.how === 'burst') {
      c.maimed = true
      const v = R(50, 110); c.fling = { z: 2, vx: Math.cos(dir) * v, vy: Math.sin(dir) * v * 0.8, vz: R(150, 230), rot: 0, spin: R(-9, 9) }
      this.bit(c, 'head', 1.2); this.bit(c, 'arm', 1); this.bit(c, 'arm', 1); this.bit(c, 'gun', 0.9); if (Math.random() < 0.6) this.bit(c, 'leg', 0.8)
      for (let i = 0; i < 5; i++) this.parts.push({ k: 'chip', x: ev.x, y: ev.y - 8, vx: R(-70, 70), vy: R(-70, 40), rot: R(0, 6), vr: R(-14, 14), life: 0.6, max: 0.6, col: P.col, sz: R(1.4, 2.4) })
    } else {
      if (ev.how !== 'burn' && Math.random() < 0.35) this.bit(c, 'helmet', 0.8)
      if (ev.how !== 'burn' && Math.random() < 0.3) this.bit(c, 'arm', 0.6)
      for (let i = 0; i < 5; i++) this.parts.push({ k: 'smoke', x: ev.x + R(-3, 3), y: ev.y - 6 + R(-3, 3), vx: R(-4, 4), vy: R(-14, -6), life: R(1.2, 2.2), max: 2.2, r: R(2, 4), delay: 0.8 + i * 0.25, gray: ev.how === 'burn' ? 50 : 90 + Math.random() * 40 })
      play(voiced('sizzle', ev.side), ev.x, ev.y)
    }
    this.corpses.push(c); if (this.corpses.length > 60) this.corpses.shift()
  }
  private bit(c: Corpse, shape: ChunkShape | 'helmet', f: number) {
    const a = c.dir + R(-1.1, 1.1), sp = R(40, 90) * f
    this.bits.push({ shape, kind: c.kind, P: c.P, x: c.x, y: c.y, z: shape === 'head' || shape === 'helmet' ? 20 : shape === 'leg' ? 6 : 15, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.8, vz: R(90, 160) * f, rot: R(0, 6.28), spin: R(-16, 16), b: 0 })
  }
  /** Which side a supply wagon rolls in from: the side your own base is on. */
  private wagonSide(p: { x: number }) { return this.sim!.hq().x > p.x ? 1 : -1 }
  private drawWagon(x: number, y: number, flip: boolean, t: number) {
    const ctx = this.ctx, k = Math.max(1, this.figMode ? this.FS : 0.8 / this.view.sc)
    ctx.save(); ctx.translate(x, y); ctx.scale(flip ? -k : k, k); F.setCtx(ctx); WAGON?.(F.dressed(F.BASE_PAL.khaki), t); ctx.restore()
  }
  /** The heaps of straw a cloud comes from: they turn up at once, smoke by themselves before the cloud is up, and leave a burnt patch. */
  private drawStraw(m: Smoke, out: number) {
    const ctx = this.ctx, t = this.sim!.t, lit = m.t0 - STATS.powers.smoke.fadeIn, burnt = clamp((t - lit) / (m.until - lit), 0, 1), k = Math.max(1.25, this.figMode ? this.FS * 1.1 : 0.9 / this.view.sc)
    const heaps = [0, 1, 2].map(i => { const a = m.seed + i * 2.09; return { x: m.x + Math.cos(a) * m.R * 0.42, y: m.y + Math.sin(a) * m.R * 0.32 } }).sort((a, b) => a.y - b.y)
    if (!this.strawLit.has(m)) { this.strawLit.add(m); for (const h of heaps) this.decals.push({ k: 'scorch', x: h.x, y: h.y, r: 20 * k }) }
    const pop = clamp((t - lit) / 0.18, 0, 1), gone = clamp((m.until - t) / out, 0, 1)
    heaps.forEach((h, n) => {
      ctx.save(); ctx.globalAlpha = Math.min(1, gone * 2); ctx.translate(h.x, h.y); ctx.scale(k * (0.6 + 0.4 * pop), k * (0.6 + 0.4 * pop)); F.setCtx(ctx); STRAW!(burnt, t + n); ctx.restore()
      // its own thick plume, leaning with the wind
      for (let i = 0; i < 7; i++) {
        const f = (t * 0.42 + i / 7 + n * 0.31) % 1; if (t - lit < f / 0.42) continue
        const r = (4 + 15 * f) * k, x = h.x + (Math.sin(i * 2.3 + t * 0.8) * 3 + f * 15) * k, y = h.y - (8 + f * 46) * k
        ctx.globalAlpha = 0.62 * (1 - f) * gone * Math.min(1, f * 6); ctx.fillStyle = i % 2 ? '#efe9d8' : '#c4bca8'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill()
      }
      ctx.globalAlpha = 1
    })
  }
  private strawLit = new WeakSet<Smoke>()
  /** Something heavy comes down and there is no powder in it (thrown stones): earth flies, nothing flashes. */
  private earthFx(x: number, y: number, r: number, small?: boolean) {
    for (let i = 0; i < (small ? 6 : 16); i++) { const a = Math.random() * 6.28, v = R(20, 90); this.parts.push({ k: 'smoke', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - 14, life: R(0.7, 1.5), max: 1.5, r: R(4, 9), delay: 0, gray: 150 + Math.random() * 30 }) }
    for (let i = 0; i < (small ? 8 : 26); i++) { const a = Math.random() * 6.28, v = R(60, 240); this.parts.push({ k: 'chip', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, rot: R(0, 6), vr: R(-20, 20), life: 0.6, max: 0.6, col: i % 3 ? '#7a5a34' : '#a39a86', sz: R(1.5, 3) }) }
    if (!small) this.decals.push({ k: 'crater', x, y, r: r * 0.42, rot: Math.random() * 6 })
    this.shake = Math.max(this.shake, reducedMotion ? 0 : r / (small ? 14 : 6))
  }
  explodeFx(x: number, y: number, r: number, small?: boolean) {
    if (POWER_STYLES.air?.as === 'stones') return this.earthFx(x, y, r, small)
    this.parts.push({ k: 'boom', x, y, life: 0.35, max: 0.35, r: r * 1.05 })
    this.parts.push({ k: 'ring', x, y, life: 0.5, max: 0.5, r })
    this.flash = Math.max(this.flash, Math.min(0.45, r / 120) * (small ? 0.4 : 1))
    for (let i = 0; i < (small ? 5 : 12); i++) { const a = Math.random() * 6.28, v = R(10, 50); this.parts.push({ k: 'smoke', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 6, life: R(1.2, 2.4), max: 2.4, r: R(5, 10), delay: 0, gray: 120 + Math.random() * 50 }) }
    for (let i = 0; i < (small ? 8 : 22); i++) { const a = Math.random() * 6.28, v = R(60, 220); this.parts.push({ k: 'chip', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, rot: R(0, 6), vr: R(-20, 20), life: 0.5, max: 0.5, col: '#b89f72', sz: 1.6 }) }
    this.decals.push({ k: 'scorch', x, y, r: R(0.6, 0.78) * r })
    if (!small) this.decals.push({ k: 'crater', x, y, r: r * 0.42, rot: Math.random() * 6 })
    this.shake = Math.max(this.shake, reducedMotion ? 0 : r / (small ? 12 : 5))
  }
  step(dt: number) {
    const W = this.sim!.W, H = this.sim!.H
    for (const p of this.parts) {
      if (p.delay! > 0) { p.delay! -= dt; continue }
      p.life -= dt
      if (p.vx !== undefined) { p.x += p.vx * dt; p.y += p.vy! * dt; const f = p.k === 'smoke' ? 0.98 : p.k === 'fire' ? 0.93 : 0.9; p.vx *= f; p.vy! *= f }
      if (p.vr) { p.rot! += p.vr * dt; p.vr *= 0.9 }
      if (p.k === 'shard' && p.life <= 0) this.decals.push({ k: 'shard', x: p.x, y: p.y, rot: p.rot, col: p.col, sz: p.sz })
    }
    this.parts = this.parts.filter(p => p.life > 0)
    for (const t of this.tracers) t.life -= dt
    this.tracers = this.tracers.filter(t => t.life > 0)
    if (this.arcs.length) { for (const a of this.arcs) a.life -= dt; this.arcs = this.arcs.filter(a => a.life > 0) }
    this.shake *= 0.86; this.flash *= 0.82
    const sim = this.sim!
    for (const u of sim.units) {
      let v = this.vis.get(u)
      if (!v) { v = { P: this.seenPal(F.variedPal(u.squad?.role === 'ally' ? 'ally' : u.side)), grime: F.makeGrime(), kick: 0, aim: 0, setup: 0, hull: u.face, turret: u.face, tread: 0, lx: u.x, ly: u.y, fired: u.lastFired, moving: false }; this.vis.set(u, v) }
      if (!u.alive) { v.lx = u.x; v.ly = u.y; v.aim = 0; v.setup = 0; v.hull = u.face; v.turret = u.face; continue }
      const d = Math.hypot(u.x - v.lx, u.y - v.ly); v.lx = u.x; v.ly = u.y
      const moving = dt > 0 && d / dt > 3; v.moving = moving
      if (u.lastFired !== v.fired) { v.fired = u.lastFired; v.kick = 1 }
      v.kick = Math.max(0, v.kick - dt * (u.armored ? 4 : 7))
      // a flamer shows its firing pose only while it is actually spraying (not for the whole time it has a target), so the two poses never run together
      const busy = handOf(u.kind) === 'flame' ? sim.t - u.flaming < 0.7 : !!(u.target && u.target.alive) || sim.t - u.lastFired < 2
      const lying = F.stanceOf(u.kind).fire === 'prone'
      v.aim = clamp(v.aim + (!lying && !moving && busy ? dt / 0.2 : -dt / 0.25), 0, 1)
      v.setup = clamp(v.setup + (lying && !moving && busy ? dt / 0.5 : -dt / 0.4), 0, 1)
      if (u.armored) {
        const dh = angDiff(v.hull, u.face); v.hull += clamp(dh, -2 * dt, 2 * dt)
        const aim = u.target && u.target.alive ? Math.atan2(u.target.y - u.y, u.target.x - u.x) : v.hull
        v.turret += clamp(angDiff(v.turret, aim), -2.6 * dt, 2.6 * dt)
        if (moving) v.tread += (d / dt) * dt * 1.2
      }
    }
    for (const c of this.corpses) {
      c.t += dt
      if (c.fling) {
        const f = c.fling; f.vz -= 420 * dt; c.x = clamp(c.x + f.vx * dt, 4, W - 4); c.y = clamp(c.y + f.vy * dt, 4, H - 4); f.z += f.vz * dt; f.rot += f.spin * dt
        if (f.z <= 0) { c.fling = null; c.land = c.t; this.parts.push({ k: 'dust', x: c.x, y: c.y, life: 0.5, max: 0.5, r: 3 }) }
        continue
      }
      const melt = this.meltOf(c)
      if (melt >= 1) { c.done = true; const off = 7 * this.FS; this.decals.push({ k: 'puddle', x: c.x + Math.cos(c.dir) * off, y: c.y + Math.sin(c.dir) * off * 0.5, r: 8.5 * this.FS, pal: c.P, n: c.n } as Decal) }
    }
    this.corpses = this.corpses.filter(c => !c.done)
    for (const b of this.bits) {
      b.vz -= 420 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.rot += b.spin * dt
      if (b.z <= 0) {
        b.z = 0
        if (b.b++ < 1 && b.vz < -60) { b.vz *= -0.35; b.vx *= 0.5; b.vy *= 0.5; b.spin *= 0.4; continue }
        b.done = true; this.decals.push({ k: 'bit', x: b.x, y: b.y, rot: b.rot, bit: b, scale: this.FS } as Decal)
      }
    }
    this.bits = this.bits.filter(b => !b.done)
  }
  private meltOf(c: Corpse) { const start = c.land + (c.burn ? 0.2 : 0.95), dur = c.burn ? 1.1 : LOOK.meltTime; return clamp((c.t - start) / dur, 0, 1) }

  // ---------------- drawing ----------------
  // a soldier type's own size against the All soldiers size (the unit lab Look tab)
  private own(kind: string) { return F.lk(kind, 'figureSize') / LOOK.figureSize }
  private us() { return clamp(0.55 / this.view.sc, 1, 1.7) }
  // Figure scale grows a little when zoomed out. Below LOOK.figureZoom the map shows icons instead.
  private scales() {
    const sc = this.view.sc
    this.FS = clamp(0.7 / sc, LOOK.figureSize, Math.max(2, LOOK.figureSize)); this.TS = clamp(0.6 / sc, LOOK.tankSize, Math.max(1.6, LOOK.tankSize))
    this.figMode = this.forceFigures || (this.useLevels ? figuresAt(this.level) && !this.glide : this.view.zoom >= LOOK.figureZoom * this.zoomK - 1e-6)
  }
  private drawShadow(s: Unit) {
    if (s.armored || s.kind === 'truck') return
    const ctx = this.ctx, v = this.vis.get(s), sh = SCULPTS[handOf(s.kind) ?? 'rifle']?.shadow ?? 1, k = this.FS * this.own(s.kind)
    const prone = v && F.stanceOf(s.kind).fire === 'prone' && v.setup > 0.5
    ctx.fillStyle = 'rgba(70,48,18,.3)'; ctx.beginPath(); ctx.ellipse(s.x + 2.5 * k, s.y + 0.8 * k, (prone ? 12 : 8.5) * sh * k, 3.2 * sh * k, 0, 0, 7); ctx.fill()
  }
  /** Everyone's long shadow in one go: a simple leaning shape each, filled together (a picture per man was twice as slow). */
  private longShadows(men: Unit[], light: LightLook) {
    const ctx = this.ctx
    ctx.beginPath()
    for (const s of men) {
      const v = this.vis.get(s); if (!v || s.kind === 'truck') continue
      if (s.armored) {
        const k = this.TS * F.tankSizeOf(s.kind) * (rowOf(s.kind).size / STATS.units.tank.size), c = Math.cos(v.hull), n = Math.sin(v.hull)
        castShadow(ctx, [[-17, -9], [17, -9], [17, 9], [-17, 9]].map(([u, w]) => [s.x + (u * c - w * n) * k, s.y + (u * n + w * c) * 0.7 * k] as [number, number]), 26 * k * light.shadowLength); continue
      }
      const k = this.FS * this.own(s.kind) * this.sim!.scaleOf(s), prone = F.stanceOf(s.kind).fire === 'prone' && v.setup > 0.5, own = SCULPTS[handOf(s.kind) ?? 'rifle'], wide = own?.shadow ?? 1, long = (prone ? 0.3 : v.aim > 0.5 && !own ? 0.72 : wide > 1 ? 1.3 : 1) * light.shadowLength
      // a slab from a to b along the fall of the shadow, w0 wide at one end and w1 at the other
      const slab = (a: number, b: number, w0: number, w1: number) => {
        const { x, y } = FALL, px = -y * 0.7, py = x * 0.7
        ctx.moveTo(s.x + (x * a + px * w0) * k, s.y + (y * a + py * w0) * k); ctx.lineTo(s.x + (x * a - px * w0) * k, s.y + (y * a - py * w0) * k)
        ctx.lineTo(s.x + (x * b - px * w1) * k, s.y + (y * b - py * w1) * k); ctx.lineTo(s.x + (x * b + px * w1) * k, s.y + (y * b + py * w1) * k); ctx.closePath()
      }
      ctx.moveTo(s.x + ((prone ? 12 : 8.5 * wide) + 1.5) * k, s.y + 0.6 * k); ctx.ellipse(s.x + 1.5 * k, s.y + 0.6 * k, (prone ? 12 : 8.5 * wide) * k, 3.6 * k, 0, 0, 7); ctx.closePath()
      slab(0, 15 * long, 3.2 * wide, 3.6 * wide); slab(14 * long, 27 * long, 5, 4.2); slab(27 * long, 34 * long, 3.4, 1.8) // legs, body, head
    }
    ctx.fillStyle = light.shadow; ctx.fill('nonzero')
  }
  /** How a man with a sculpt of his own stands just now: at rest, ready (a rider at the gallop, a bow drawn), or striking. */
  private poseOf(s: Unit, v: { moving: boolean; aim: number }, hand: Hand): Pose {
    const since = this.sim!.t - s.lastFired, foe = s.target?.alive ? s.target : null, near = !!foe && Math.hypot(foe.x - s.x, foe.y - s.y) < 75
    if (hand === 'bow') return since < 0.25 ? 'hit' : v.aim > 0.5 ? 'ready' : 'rest'
    if (hand === 'firepot') return since < 0.45 ? 'hit' : v.aim > 0.5 ? 'ready' : 'rest'
    if (hand === 'pick') return since < 0.3 ? 'hit' : near || (s.squad.order.wall && !v.moving) ? 'ready' : 'rest'
    if (hand === 'ram') return since < 0.35 ? 'hit' : since < 4 && !v.moving ? 'ready' : 'rest'
    if (hand === 'catapult') return since < 1.6 ? 'hit' : 'rest'
    if (hand === 'lance' || hand === 'sabre') return v.moving ? 'ready' : near || since < 1 ? 'hit' : 'rest'
    return since < 0.24 ? 'hit' : near ? 'ready' : 'rest'
  }
  private drawUnit(s: Unit, ghost = false) {
    if (s.armored) return this.drawTank(s, ghost)
    if (s.kind === 'truck') return this.drawTruck(s, this.TS * 0.8)
    const ctx = this.ctx, v = this.vis.get(s); if (!v) return
    const k = this.FS * this.own(s.kind) * this.sim!.scaleOf(s), P = v.P
    ctx.save(); ctx.translate(s.x, s.y)
    if (ghost) ctx.globalAlpha = 0.62
    ctx.scale(k, k)
    F.setCtx(ctx)
    F.arrowUp(s.face, P, 6.5, 12)
    const c = Math.cos(s.face), sn = Math.sin(s.face), kb = (handOf(s.kind) === 'bazooka' ? 4 : behaviourOf(s.weapon).travel === 'melee' ? -3.5 : 1.4) * F.lk(s.kind, 'recoil')
    ctx.translate(-c * v.kick * kb, -sn * v.kick * kb * 0.5)
    // prone: the body's firing pose (the gunner sets up; the bazooka and flamer aim)
    const hand = handOf(s.kind) ?? 'rifle', vw = F.viewFor(s.face), working = hand === 'engineer' && s.workAt !== undefined && this.sim!.t - s.workAt < 0.4
    // the firing pose: the prone-firing man has his lie-down timer, the others their aim timer; a sapper only "fires" when he works
    const pose = SCULPTS[hand] ? this.poseOf(s, v, hand) : null
    const prone = pose ? pose === 'ready' : hand === 'engineer' ? working : F.stanceOf(s.kind).fire === 'prone' ? v.setup > 0.5 : v.aim > 0.5
    const fk: FigKind = working ? 'engineerWork' : hand
    ctx.scale(F.lk(s.kind, 'bodyWidth') * (vw.flip ? -1 : 1), F.lk(s.kind, 'bodyHeight'))
    if (hand === 'bazooka' && v.kick > 0 && vw.view === 'side') ctx.rotate(-v.kick * 0.18)
    const lit = pose ? pose === 'hit' : this.sim!.t - s.flaming < 0.3, turned = hand === 'bazooka' && v.kick > 0 && vw.view === 'side'
    // The labs change the look while you watch, so only the game keeps ready-made figures
    if (!this.useLevels || !Renderer.SPRITES || turned) F.figure(fk, vw.view, prone, P, false, lit, v.grime, s.kind)
    else {
      const m = ctx.getTransform(), sp = this.sprite(v, `${fk}|${vw.view}|${prone}|${lit}|${m.a.toFixed(3)}|${m.d.toFixed(3)}`, m.a, m.d, () => F.figure(fk, vw.view, prone, P, false, lit, v.grime, s.kind), SCULPTS[hand]?.box)
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(sp.cv, Math.round(m.e) - sp.ox, Math.round(m.f) - sp.oy)
    }
    ctx.restore()
    if (s.supp > 0.6) { ctx.strokeStyle = rgba(THEME.colors.alert, .8); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(s.x, s.y - 12 * k, 10 * k, -2.4, -0.7); ctx.stroke() }
  }
  /** Keep each man's figure as a small picture and copy that, instead of drawing its dozens of shapes every frame. */
  static SPRITES = true
  /** Room round the feet for any figure in any pose, in figure units: to each side, above, below. */
  static SPRITE_BOX = { side: 32, up: 44, down: 12 }
  /** One man's figure in one pose, ready made at this size (a, d: its scale in canvas pixels; a < 0 = facing left). */
  private sprite(v: { sprites?: Map<string, Sprite> }, key: string, a: number, d: number, draw: () => void, box?: { side: number; up: number; down: number }): Sprite {
    const now = performance.now(), all = (v.sprites ??= new Map<string, Sprite>())
    let sp = all.get(key)
    if (!sp) {
      const B = box ?? Renderer.SPRITE_BOX, ox = Math.ceil(B.side * Math.abs(a)), oy = Math.ceil(B.up * d), cv = document.createElement('canvas')
      cv.width = 2 * ox; cv.height = oy + Math.ceil(B.down * d)
      const g = cv.getContext('2d')
      if (g) { g.setTransform(a, 0, 0, d, ox, oy); F.setCtx(g); try { draw() } finally { F.setCtx(this.ctx) } }
      sp = { cv, ox, oy, made: now - Math.random() * 8000, used: now }; all.set(key, sp) // (a head start on ageing, so a crowd isn't all drawn afresh in the same second)
    }
    sp.used = now; return sp
  }
  private spritesAt = 0
  /** Once a second, let go of figures nobody drew lately (a phone counts the memory) and of old ones, which are then
   *  drawn afresh: a phone can quietly wipe a picture, and a wiped man must not stay invisible. */
  private tidySprites(now = performance.now()) {
    if (now < this.spritesAt) return
    this.spritesAt = now + 1000
    for (const v of [...this.vis.values(), ...this.corpses]) if (v.sprites) for (const [k, sp] of v.sprites) if (now - sp.used > 2000 || now - sp.made > 15000) { sp.cv.width = 0; v.sprites.delete(k) }
  }
  private dropSprites() { for (const v of [...this.vis.values(), ...this.corpses]) { if (v.sprites) for (const sp of v.sprites.values()) sp.cv.width = 0; v.sprites = undefined } }
  private drawTank(s: Unit, ghost = false) {
    const ctx = this.ctx, v = this.vis.get(s); if (!v) return
    // a smaller tank (a light tank) is drawn smaller, by its body size against the standard tank's
    const k = this.TS * F.tankSizeOf(s.kind) * (rowOf(s.kind).size / STATS.units.tank.size) * this.sim!.scaleOf(s), kd = s.side === 'khaki'
    ctx.save(); ctx.translate(s.x - Math.cos(v.turret) * v.kick * 1.6 * k, s.y - Math.sin(v.turret) * v.kick * 0.8 * k); ctx.scale(k, k)
    if (ghost) ctx.globalAlpha = 0.62
    F.setCtx(ctx); F.tankArrow(v.hull, v.P); F.drawTank(v.hull, v.turret, v.P, v.tread, v.kick, 0, F.tankLookOf(s.kind))
    ctx.restore()
    if (s.hp < s.maxHp) { const w = 28 * k, f = Math.max(0, s.hp / s.maxHp), y = s.y - 26 * k; ctx.fillStyle = 'rgba(20,22,16,.7)'; ctx.fillRect(s.x - w / 2, y, w, 3.5 * k); ctx.fillStyle = f > 0.4 ? (kd ? PAL.khaki : '#93a35a') : THEME.colors.alert; ctx.fillRect(s.x - w / 2, y, w * f, 3.5 * k) }
  }
  /** A convoy truck: a khaki cargo truck seen from above, cab first. k: scale. */
  private drawTruck(s: Unit, k: number) {
    const ctx = this.ctx
    if (WAGON) { // a wagon stands upright like the men, its horse to the left or the right
      const z = this.figMode ? this.FS * 1.05 : 0.62 / this.view.sc, left = Math.cos(s.face) < 0
      ctx.save(); ctx.translate(s.x, s.y + 6); ctx.scale(left ? -z : z, z); F.setCtx(ctx); WAGON(F.dressed(F.BASE_PAL.khaki), s.moving ? (s.x + s.y) / 40 : 0); ctx.restore()
      if (s.hp < s.maxHp) { const w = 30 * z, h = 3.5 * z, y = s.y - 30 * z; ctx.fillStyle = 'rgba(20,22,16,.7)'; ctx.fillRect(s.x - w / 2, y, w, h); ctx.fillStyle = s.hp > s.maxHp * 0.4 ? PAL.khaki : THEME.colors.alert; ctx.fillRect(s.x - w / 2, y, (w * Math.max(0, s.hp)) / s.maxHp, h) }
      return
    }
    ctx.save(); ctx.translate(s.x, s.y); ctx.scale(k, k); ctx.rotate(s.face - Math.PI / 2)
    ctx.fillStyle = 'rgba(40,40,50,.25)'; ctx.fillRect(-9, -20, 25, 46)
    ctx.fillStyle = PAL.tyre; for (const [x, y] of [[-13, -18], [9, -18], [-13, -6], [9, -6], [-13, 10], [9, 10]]) ctx.fillRect(x, y, 4, 8)
    ctx.fillStyle = PAL.khakiDeep; ctx.fillRect(-11, -24, 22, 46); ctx.fillStyle = PAL.khaki; ctx.fillRect(-9, -22, 18, 26)
    ctx.strokeStyle = 'rgba(90,70,40,.5)'; ctx.lineWidth = 1; for (let y = -18; y < 3; y += 6) { ctx.beginPath(); ctx.moveTo(-8, y); ctx.lineTo(8, y); ctx.stroke() }
    ctx.fillStyle = PAL.khakiLight; ctx.fillRect(-8, 7, 16, 11); ctx.fillStyle = PAL.glass; ctx.fillRect(-6, 10, 12, 4)
    ctx.fillStyle = 'rgba(250,252,255,.75)'; ctx.fillRect(-8, -21, 9, 3)
    ctx.restore()
    if (s.hp < s.maxHp) { const w = 28 * k, f = Math.max(0, s.hp / s.maxHp), y = s.y + 22 * k; ctx.fillStyle = 'rgba(20,22,16,.7)'; ctx.fillRect(s.x - w / 2, y, w, 3.5 * k); ctx.fillStyle = f > 0.4 ? PAL.khaki : THEME.colors.alert; ctx.fillRect(s.x - w / 2, y, w * f, 3.5 * k) }
  }
  /** A burst of electricity from (x, y) along angle a: a bolt to each of the nearest enemies it reaches (three at most),
   *  jumping on from the first to the next, or into the air when there is nobody. */
  private throwArcs(x: number, y: number, a: number, side: Side) {
    const up = this.figMode ? 11 * this.FS : 0, reach = STATS.weapons.flame.range + 12
    const x1 = x + Math.cos(a) * (this.figMode ? 11 * this.FS : 6), y1 = y + Math.sin(a) * 6 - up
    const hit = this.sim!.units.filter(u => u.alive && u.side !== side && Math.hypot(u.x - x, u.y - y) < reach && Math.abs(Math.atan2(Math.sin(Math.atan2(u.y - y, u.x - x) - a), Math.cos(Math.atan2(u.y - y, u.x - x) - a))) < STATS.flameCone + 0.08)
      .sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y)).slice(0, 3)
    const bolt = (ax: number, ay: number, bx: number, by: number, thin = false) => this.arcs.push({ x1: ax, y1: ay, x2: bx, y2: by, life: R(0.2, 0.28), side, seed: Math.random() * 1000, thin })
    const at = (u: Unit) => ({ x: u.x + R(-2, 2), y: u.y - (this.figMode ? R(6, 13) * this.FS : 0) })
    hit.forEach((u, i) => {
      const p = at(u); bolt(x1, y1, p.x, p.y); if (i) { const q = at(hit[i - 1]); bolt(q.x, q.y, p.x, p.y, true) }
      for (let n = 0; n < 3; n++) { const b = R(0, 6.28), v = R(40, 110); this.parts.push({ k: 'spark', x: p.x, y: p.y, vx: Math.cos(b) * v, vy: Math.sin(b) * v, life: 0.18, max: 0.18 }) }
    })
    for (let n = hit.length; n < 2; n++) { const b = a + R(-0.4, 0.4), d = R(0.45, 0.85) * STATS.weapons.flame.range; bolt(x1, y1, x + Math.cos(b) * d, y + Math.sin(b) * d - up * 0.4, n > 0) }
  }
  /** One arc: a jagged line that takes a new shape many times a second, with a fork or two off it. */
  private drawArc(a: { x1: number; y1: number; x2: number; y2: number; life: number; side: Side; seed: number; thin: boolean }) {
    const ctx = this.ctx, col = ARC![a.side], L = Math.hypot(a.x2 - a.x1, a.y2 - a.y1) || 1, nx = -(a.y2 - a.y1) / L, ny = (a.x2 - a.x1) / L, k = this.figMode ? 1 : Math.max(1, 0.7 / this.view.sc)
    let s = Math.floor(a.seed + a.life * 26) * 7919 + 13; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }; rnd()
    const n = Math.max(3, Math.round(L / 13)), pts: number[][] = [], forks: number[][][] = []
    for (let i = 0; i <= n; i++) { const f = i / n, o = i && i < n ? (rnd() - 0.5) * Math.min(20, L * 0.3) : 0, p = [a.x1 + (a.x2 - a.x1) * f + nx * o, a.y1 + (a.y2 - a.y1) * f + ny * o]; pts.push(p); if (!a.thin && i > 1 && i < n && rnd() < 0.35) { const d = 8 + rnd() * 12, w = Math.atan2(a.y2 - a.y1, a.x2 - a.x1) + (rnd() - 0.5) * 2.2, m = [p[0] + Math.cos(w + 0.4) * d * 0.5, p[1] + Math.sin(w + 0.4) * d * 0.5]; forks.push([p, m, [p[0] + Math.cos(w) * d, p[1] + Math.sin(w) * d]]) } }
    const line = (q: number[][]) => { ctx.beginPath(); q.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke() }, fade = Math.min(1, a.life * 9), w = a.thin ? 0.7 : 1
    ctx.lineJoin = 'miter'
    for (const [c, wide] of [[rgba(col, 0.28 * fade), 7 * w * k], [rgba(col, 0.95 * fade), 2.4 * w * k], [rgba('#ffffff', 0.95 * fade), 1 * w * k]] as const) { ctx.strokeStyle = c; ctx.lineWidth = wide; line(pts); ctx.lineWidth = wide * 0.6; for (const f of forks) line(f) }
  }
  /** An arrow with its point at (x, y), flying (or stuck) along angle a. */
  private arrow(x: number, y: number, a: number, n: number) {
    const ctx = this.ctx; ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.lineCap = 'butt'
    ctx.strokeStyle = '#2a1c0c'; ctx.lineWidth = n * 0.22; ctx.beginPath(); ctx.moveTo(-n, 0); ctx.lineTo(0, 0); ctx.stroke()
    ctx.strokeStyle = '#e2cfa0'; ctx.lineWidth = n * 0.1; ctx.stroke(); ctx.fillStyle = '#fff6e2'; ctx.fillRect(-n * 1.05, -n * 0.17, n * 0.3, n * 0.34); ctx.restore()
  }
  /** A clay pot of fire turning over in the air, its rag alight. */
  private pot(x: number, y: number, t: number, n: number) {
    const ctx = this.ctx, r = n * 0.4; ctx.save(); ctx.translate(x, y)
    for (let i = 0; i < 3; i++) { ctx.fillStyle = ['rgba(240,90,30,.55)', 'rgba(255,170,60,.8)', '#fff0b4'][i]; ctx.beginPath(); ctx.arc(0, -r * (0.9 - i * 0.1) + Math.sin(t * 30 + i) * 0.6, r * (1.5 - i * 0.45), 0, 7); ctx.fill() }
    ctx.rotate(t * 9); ctx.fillStyle = '#8a4a2c'; ctx.strokeStyle = '#2a130a'; ctx.lineWidth = n * 0.08; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#c47a4a'; ctx.fillRect(-r * 0.5, -r * 1.25, r, r * 0.4); ctx.restore()
  }
  private drawGlyph(s: Unit) {
    const ctx = this.ctx, v = this.vis.get(s); if (!v) return
    if (s.kind === 'truck') return this.drawTruck(s, Math.max(0.6, LOOK.iconSize / this.view.sc / 9))
    const sc = this.view.sc
    ctx.save(); ctx.translate(s.x, s.y); F.setCtx(ctx)
    F.glyph(s.kind, s.armored ? v.hull : s.face, v.turret, v.P, s.side, LOOK.iconSize / sc, 1 / sc)
    ctx.restore()
  }
  private drawCorpse(c: Corpse) {
    const ctx = this.ctx, k = this.FS * this.own(c.kind)
    F.setCtx(ctx); ctx.save()
    const fk = (handOf(c.kind) ?? 'rifle') as FigKind
    if (!this.figMode) {
      // icon view: a cross marks a fresh death for a moment (puddles only if LOOK.iconPuddles)
      const m = this.meltOf(c)
      if (LOOK.iconPuddles && !c.fling && m > 0) F.drawPuddle(c.x, c.y, 8.5 * k * (0.25 + 0.75 * m), c.P, c.n, 1)
      if (c.t - c.land > 2.5) { ctx.restore(); return }
      const r = LOOK.iconSize / this.view.sc * 0.6; ctx.strokeStyle = c.P.ink; ctx.globalAlpha = 0.55; ctx.lineWidth = 1.6 / this.view.sc; ctx.beginPath(); ctx.moveTo(c.x - r, c.y - r); ctx.lineTo(c.x + r, c.y + r); ctx.moveTo(c.x + r, c.y - r); ctx.lineTo(c.x - r, c.y + r); ctx.stroke(); ctx.restore(); return
    }
    const z = ctx.getTransform().a * k // canvas pixels to a figure unit
    if (c.fling) {
      const f = c.fling
      ctx.fillStyle = 'rgba(70,48,18,.22)'; ctx.beginPath(); ctx.ellipse(c.x, c.y, 6 * k, 2.4 * k, 0, 0, 7); ctx.fill()
      ctx.translate(c.x, c.y - f.z); ctx.scale(k * c.sign, k); ctx.translate(0, -10); ctx.rotate(f.rot * c.sign); ctx.translate(0, 10)
      this.fallen(c, fk, true, z); ctx.restore(); return
    }
    const p = clamp((c.t - c.land) / 0.55, 0, 1)
    const th = p < 0.65 ? 1.5 * (p / 0.65) ** 2 : 1.5 - 0.2 * Math.sin(((p - 0.65) / 0.35) * Math.PI)
    const m = this.meltOf(c), off = 7 * k
    if (m > 0) F.drawPuddle(c.x + Math.cos(c.dir) * off, c.y + Math.sin(c.dir) * off * 0.5, 8.5 * k * (0.25 + 0.75 * m), c.P, c.n, 1)
    ctx.translate(c.x, c.y); ctx.globalAlpha = 1 - m * 0.5
    ctx.scale(1 + m * 0.35, 1 - m * 0.88); ctx.rotate(th * c.sign); ctx.scale(k * c.sign, k)
    this.fallen(c, fk, c.maimed, z)
    ctx.restore()
  }
  /** A fallen man. In light and shade he takes far more drawing, so he is drawn once and that picture is turned and melted. */
  private fallen(c: Corpse, fk: FigKind, stump: boolean, z: number) {
    const draw = () => F.figure(fk, 'side', false, c.P, stump, false, null, c.kind)
    if (!c.P.gear || !this.useLevels || !Renderer.SPRITES) return draw()
    const sp = this.sprite(c, `${stump}|${z.toFixed(2)}`, z, z, draw, SCULPTS[handOf(c.kind) ?? 'rifle']?.box)
    this.ctx.drawImage(sp.cv, -sp.ox / z, -sp.oy / z, sp.cv.width / z, sp.cv.height / z)
  }
  private drawBit(b: Bit) {
    const ctx = this.ctx, k = this.FS; F.setCtx(ctx)
    ctx.fillStyle = 'rgba(70,48,18,.25)'; ctx.beginPath(); ctx.ellipse(b.x, b.y + 0.5, 3.5 * k, 1.3 * k, 0, 0, 7); ctx.fill()
    ctx.save(); ctx.translate(b.x, b.y - b.z); ctx.rotate(b.rot); ctx.scale(k, k)
    if (b.shape === 'helmet') F.drawHelmet(b.P, b.kind); else F.drawChunkShape(b.shape, b.kind, b.P)
    ctx.restore()
  }
  private blob(x: number, y: number, r: number, n: number[]) {
    const ctx = this.ctx; ctx.beginPath(); const L = n.length
    for (let i = 0; i <= L; i++) { const a0 = (i / L) * 6.283, rr0 = r * n[i % L], a1 = ((i + 0.5) / L) * 6.283, rr1 = (r * (n[i % L] + n[(i + 1) % L])) / 2; const px = x + Math.cos(a0) * rr0, py = y + Math.sin(a0) * rr0; if (!i) ctx.moveTo(px, py); else ctx.quadraticCurveTo(px, py, x + Math.cos(a1) * rr1, y + Math.sin(a1) * rr1) }
    ctx.closePath()
  }
  private drawDecal(d: Decal) {
    const ctx = this.ctx
    if (d.k === 'supplyPod' || d.k === 'pod') { FX.drawPodDecal(ctx, d.x, d.y, d.k === 'supplyPod'); return }
    if (d.k === 'crate' && POWER_STYLES.supply?.as === 'wagon') { this.drawWagon(d.x, d.y, this.wagonSide(d) > 0, 0); return }
    if (d.k === 'crate') { ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.rot!); ctx.fillStyle = 'rgba(40,30,10,.3)'; ctx.fillRect(-6, -4, 14, 12); ctx.fillStyle = POWERS.supply.crate!; ctx.fillRect(-7, -6, 14, 12); ctx.strokeStyle = '#5a4322'; ctx.lineWidth = 1; ctx.strokeRect(-7, -6, 14, 12); ctx.beginPath(); ctx.moveTo(-7, -6); ctx.lineTo(7, 6); ctx.moveTo(7, -6); ctx.lineTo(-7, 6); ctx.stroke(); ctx.restore(); return }
    if (d.k === 'arrow') { this.arrow(d.x, d.y, d.rot!, 8); return }
    if (d.k === 'crater') { ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.rot!); ctx.fillStyle = 'rgba(70,52,30,.35)'; ctx.beginPath(); ctx.ellipse(0, 0, d.r! * 1.15, d.r!, 0, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(220,200,160,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(-1, -1, d.r! * 1.15, d.r!, 0, 3.6, 6.0); ctx.stroke(); ctx.restore(); return }
    if (d.k === 'puddle') { F.setCtx(ctx); F.drawPuddle(d.x, d.y, d.r!, d.pal!, d.n!, 0.95); return }
    if (d.k === 'bit') { const b = d.bit!, k = d.scale || 1; F.setCtx(ctx); ctx.save(); ctx.translate(d.x, d.y); ctx.scale(1, 0.75); ctx.rotate(Math.cos(d.rot!) > 0 ? 0.15 : -0.15); ctx.scale(k, k); if (b.shape === 'helmet') F.drawHelmet(b.P, b.kind); else F.drawChunkShape(b.shape, b.kind, b.P); ctx.restore(); return }
    if (d.k === 'wreck') { F.setCtx(ctx); ctx.save(); ctx.translate(d.x, d.y); ctx.scale(1.15, 1.15); F.drawTank(d.face!, d.face! + 0.5, F.CHAR, 0, 0, 0.3, F.tankLookOf((d.side === 'olive' && LOOK.foes.tank) || '')); ctx.restore(); return }
    if (d.k === 'truckwreck') { ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.face! - Math.PI / 2 + 0.25); ctx.fillStyle = PAL.wreck; ctx.fillRect(-11, -24, 22, 46); ctx.fillStyle = PAL.wreckKhaki; ctx.fillRect(-8, -20, 16, 22); ctx.fillStyle = '#3a3a36'; ctx.fillRect(-7, 8, 14, 10); ctx.strokeStyle = 'rgba(20,16,10,.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-8, -16); ctx.lineTo(8, -4); ctx.moveTo(6, -20); ctx.lineTo(-6, 0); ctx.stroke(); ctx.restore(); return }
    if (d.k === 'wreckFlat') { ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.face! + 0.2); ctx.fillStyle = PAL.wreck; rr(ctx, -17, -13, 33, 7, 2); ctx.fill(); rr(ctx, -17, 6, 33, 7, 2); ctx.fill(); ctx.fillStyle = d.side === 'olive' ? PAL.wreckOlive : PAL.wreckKhaki; rr(ctx, -15, -8, 29, 16, 3); ctx.fill(); ctx.fillStyle = PAL.wreckHub; ctx.beginPath(); ctx.arc(-1, 1, 6.5, 0, 7); ctx.fill(); ctx.strokeStyle = PAL.wreck; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(1, 1); ctx.lineTo(14, 8); ctx.stroke(); ctx.restore(); return }
    if (d.k === 'scorch') { const g = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r!); g.addColorStop(0, 'rgba(50,36,22,.55)'); g.addColorStop(0.6, 'rgba(70,52,30,.25)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(d.x, d.y, d.r!, 0, 7); ctx.fill() }
    else if (d.k === 'melt') {
      const p = Math.min(1, (this.sim!.t - d.t0!) / 2.2), r = (4 + 7 * p) * (d.scale || 1)
      ctx.save(); ctx.globalAlpha = 1 - 0.45 * p; ctx.translate(d.x, d.y); ctx.scale(1.3, 0.72); ctx.translate(-d.x, -d.y)
      ctx.fillStyle = d.deep!; this.blob(d.x, d.y, r, d.n!); ctx.fill()
      ctx.globalAlpha *= 0.7; ctx.fillStyle = d.col!; this.blob(d.x - 0.6, d.y - 0.6, r * 0.7, d.n!); ctx.fill()
      ctx.restore()
      if (p < 1) { ctx.fillStyle = d.col!; ctx.globalAlpha = 1 - p * 0.5; ctx.beginPath(); ctx.arc(d.x, d.y - 2 * (1 - p), 4.6 * (1 - p) + 0.5, 0, 7); ctx.fill(); ctx.globalAlpha = 1 }
    } else if (d.k === 'base') { ctx.save(); ctx.globalAlpha = 0.5; ctx.strokeStyle = d.deep!; ctx.lineWidth = 1.6; ctx.setLineDash([2.5, 2]); ctx.beginPath(); ctx.ellipse(d.x, d.y, 6, 4, d.rot!, d.rot!, d.rot! + 4.2); ctx.stroke(); ctx.restore() }
    else if (d.k === 'shard') { ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.rot!); ctx.fillStyle = d.col!; ctx.beginPath(); ctx.moveTo(-d.sz!, -d.sz! * 0.5); ctx.lineTo(d.sz!, 0); ctx.lineTo(-d.sz! * 0.4, d.sz! * 0.7); ctx.closePath(); ctx.fill(); ctx.restore() }
  }

  private groundCheckAt = 0
  /** Is a picture that should be solid ground actually there? A wiped canvas reads back see-through. */
  private static blank(cv: HTMLCanvasElement | null, x: number, y: number) {
    if (!cv || cv.width < 1 || cv.height < 1) return true
    try { const d = cv.getContext('2d')?.getImageData(Math.min(cv.width - 1, Math.max(0, x | 0)), Math.min(cv.height - 1, Math.max(0, y | 0)), 1, 1).data; return !!d && d[3] === 0 } catch (_) { return false }
  }
  /** About once a second, look at the ground: if the browser wiped it (phones do, quietly, to save memory)
   *  paint it again, so the map can't stay black. The middle of the screen is always on the map. */
  checkGround(now = performance.now()) {
    if (!this.sim || now < this.groundCheckAt) return false
    this.groundCheckAt = now + 1000
    const L = this.layers.get('ground')
    const wiped = Renderer.blank(this.terrain, this.terrain!.width / 2, this.terrain!.height / 2)
      || (!!L && L.key !== '' && Renderer.blank(L.cv, L.cv.width / 2, L.cv.height / 2))
    if (wiped) this.repaintGround()
    // the screen itself: every frame starts with a solid fill, so a see-through middle means the browser
    // dropped the screen canvas's memory. Ask for it again and rebuild the screen-sized copies.
    if (this.cv.width > 1 && this.screenDrawn && ((this.ctx as any).isContextLost?.() || Renderer.blank(this.cv, this.cv.width / 2, this.cv.height / 2))) {
      this.screenLost++
      for (const L of this.layers.values()) { L.cv.width = 0; L.cv.height = 0; L.key = '' }
      this.layers.clear()
      const w = this.cv.width, h = this.cv.height; this.cv.width = 0; this.cv.width = w; this.cv.height = h
      this.ctx = this.cv.getContext('2d') ?? this.ctx; this.layerGen++
    }
    return wiped
  }
  /** a frame has been drawn since the last resize (a resize clears the screen until the next frame) */
  screenDrawn = false
  /** how many times the screen canvas had to be brought back (the game reports it) */
  screenLost = 0
  render(sel: SelState, armed: string | null, calling = false) {
    const { sc, ox, oy, dpr } = this.view, sim = this.sim
    let ctx = this.ctx
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    if (!sim || !this.terrain) { ctx.fillStyle = PAL.mapEdge; ctx.fillRect(0, 0, this.view.cw, this.view.ch); return }
    this.stepGlide()
    this.checkGround(); this.tidySprites()
    this.screenDrawn = true
    this.scales()
    const W = sim.W, H = sim.H
    const sx = this.shake > 0.3 ? R(-this.shake, this.shake) : 0, sy = this.shake > 0.3 ? R(-this.shake, this.shake) : 0
    // the dark backdrop only shows where the map doesn't reach the screen's edge (a small map, or a shake):
    // paint just those strips, not the whole screen under the ground
    { const v = this.view, x0 = v.ox + sx * sc, y0 = v.oy + sy * sc
      const x1 = x0 + W * sc, y1 = y0 + H * sc, e = 0.01; ctx.fillStyle = PAL.mapEdge
      // only the strips the ground leaves bare (1 px overlap so no seam is left behind)
      if (y0 > e) ctx.fillRect(0, 0, v.cw, y0 + 1)
      if (y1 < v.ch - e) ctx.fillRect(0, y1 - 1, v.cw, v.ch - y1 + 1)
      if (x0 > e) ctx.fillRect(0, 0, x0 + 1, v.ch)
      if (x1 < v.cw - e) ctx.fillRect(x1 - 1, 0, v.cw - x1 + 1, v.ch) }
    ctx.setTransform(sc * dpr, 0, 0, sc * dpr, (ox + sx * sc) * dpr, (oy + sy * sc) * dpr)
    // While the zoom is changing, the big pictures are scaled without smoothing (about a quarter of the cost);
    // once it rests for QUICK_ZOOM_REST seconds they are painted again, smooth.
    const nowS = performance.now() / 1000; if (sc !== this.lastSc) { this.lastSc = sc; this.zoomedAt = nowS }
    // a level step's glide repaints the ground every frame, so it always takes the quick (unsmoothed) road
    const quick = (Renderer.QUICK_ZOOM || !!this.glide) && nowS - this.zoomedAt < Renderer.QUICK_ZOOM_REST
    // ground = terrain + the mess of battle, kept as one screen-sized picture
    const ground = this.layer('ground', quick ? 1 : 0, g => { g.imageSmoothingEnabled = !quick; g.drawImage(this.terrain!, 0, 0, W, H); if (this.messUsed) g.drawImage(this.mess, 0, 0, W, H) })
    // finished decals are baked into the mess layer (and the ground picture) so they cost nothing per frame
    { const live: Decal[] = []; const main = this.ctx
      try {
        for (const d of this.decals) {
          if (d.k === 'melt' && sim.t - d.t0! < 2.3) { live.push(d); continue }
          this.ctx = this.mctx; this.drawDecal(d); this.messUsed = true; this.ctx = ground.g; this.drawDecal(d)
        }
      } finally { this.ctx = main } // never leave the screen's own pen pointed at a hidden layer
      this.decals = live }
    ctx = this.ctx
    this.blit(ground, sx, sy)
    for (const d of this.decals) this.drawDecal(d)
    for (const c of sim.pickups) this.drawPickup(c)
    for (const pt of sim.points) this.drawPoint(pt)
    for (const br of sim.mission.bridges?.(sim) ?? []) this.drawBridge(br)
    for (const t of sim.mission.targets?.(sim) ?? []) this.drawTarget(t)
    if (sim.jobs.length) this.drawJobs(sel)
    for (const f of sim.flaks) drawFlakGun(ctx, f.x, f.y, f.aim, f.dead)
    // napalm fires
    const FV = POWERS.napalm.visuals.fire!
    for (const f of sim.fires) {
      const life = clamp((f.until - sim.t) / FV.fadeOut, 0, 1)
      for (let i = 0; i < FV.flames; i++) { const a = f.seed + i * 0.9 + sim.t * FV.turn, d = (i ? FV.reach : 0) * f.r * (0.7 + 0.3 * Math.sin(sim.t * 5 + i)), x = f.x + Math.cos(a) * d, y = f.y + Math.sin(a) * d * 0.8, r = f.r * (FV.size + FV.wobble * Math.sin(sim.t * FV.flicker + i * 2)) * (0.6 + 0.4 * life)
        const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(POWERS.napalm.core!, FV.coreAlpha * life)); g.addColorStop(0.45, rgba(POWERS.napalm.flame!, FV.flameAlpha * life)); g.addColorStop(1, rgba(POWERS.napalm.flame!, 0, -40)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill() }
    }
    for (const g of sim.turrets) if (g.down) FX.drawTurretReach(ctx, g, sc)
    for (const sh of sim.shells) { if (sh.beam) continue; const kind = sh.run?.k === 'air' ? 'air' : 'arty', W = POWERS[kind].visuals.warn!, left = sh.land - sim.t; if (left < W.lead) { const f = 1 - left / W.lead; ctx.strokeStyle = rgba(sh.run?.k === 'arty' ? POWERS.arty.ring! : THEME.colors.alert, 0.3 + 0.6 * f); ctx.lineWidth = W.width; ctx.beginPath(); ctx.arc(sh.x, sh.y, W.radius * (1 - f * W.shrink), 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(sh.x, sh.y, 3, 0, 7); ctx.stroke() } }
    this.drawBeam(sim)
    const great = GREAT && sim.mission.great?.(sim)
    if (great) { if (great.mark) GREAT!.mark(ctx, great.mark, sim.t, 1 / Math.min(1, sc)); for (const b of great.rest) GREAT!.ball(ctx, b); ctx.save(); ctx.translate(great.x, great.y); GREAT!.engine(ctx, great, LOOK.olive.col, '#f1edf8'); ctx.restore() }
    const selSet = new Set(sel.squads)
    if (this.hud) this.drawSectors(selSet)
    if (this.hud && sim.walls.length) this.drawWallAims(sel)
    this.drawSpotAim()
    this.drawSweep()
    if (this.hud) for (const sq of sim.squads) if (sq.side === 'khaki' && sq.role !== 'ally') this.drawOrder(sq, selSet.has(sq), selSet.size === 1)
    const showAll = !!sim.over || this.reveal
    ctx.font = '600 10px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    for (const v of sim.seenK.values()) { if (!v.e.alive || sim.visK.has(v.e) || showAll) continue; const age = sim.t - v.t; if (age > 20) continue; const a = 0.55 * (1 - age / 20); ctx.strokeStyle = `rgba(67,79,38,${a})`; ctx.lineWidth = 1.4; ctx.setLineDash([2, 2]); ctx.beginPath(); ctx.arc(v.x, v.y, v.e.armored ? 14 : 6.5, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = `rgba(67,79,38,${a})`; ctx.fillText('?', v.x, v.y + 0.5) }
    ctx.strokeStyle = rgba(PAL.ghost, .7); ctx.lineWidth = 1.2 / Math.min(1, sc); ctx.setLineDash([2 / sc, 4 / sc])
    for (const s of sim.units) if (s.alive && s.holding && s.target?.alive) { ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.target.x, s.target.y); ctx.stroke() }
    ctx.setLineDash([])
    // only what is on screen (plus room for a figure's height, a tank's length or an icon) gets drawn: on a big map
    // zoomed in, most men are off screen
    const pad = Math.max(70 * Math.max(this.FS, this.TS), 3 * LOOK.iconSize / sc), vx0 = -ox / sc - pad, vy0 = -oy / sc - pad, vx1 = (this.view.cw - ox) / sc + pad, vy1 = (this.view.ch - oy) / sc + pad
    const near = (p: { x: number; y: number }) => p.x > vx0 && p.x < vx1 && p.y > vy0 && p.y < vy1
    const timber = this.look.ramparts === 'timber', stone = this.look.walls === 'stone', violet = LOOK.olive.col, chevron = '#f1edf8' // a fort's banners
    const shown = sim.units.filter(s => s.alive && near(s) && (s.side === 'khaki' || showAll || sim.visK.has(s)) && (!sim.world.buildingAt(s)?.pill || (timber && !this.figMode)))
    const corpses = this.corpses.filter(near), bits = this.bits.filter(near)
    // a pillbox hides whoever is inside under its roof; only their guns poke out of the slit, turning to their target
    // (one that fires out of its front only keeps them in that slit)
    if (!timber) for (const o of sim.world.enterOb) if (o.pill) {
      const crew = sim.units.filter(u => u.alive && sim.world.buildingAt(u) === o && (u.side === 'khaki' || showAll || sim.visK.has(u)))
      crew.slice(0, 3).forEach((u, i, crew) => {
        const t = u.target?.alive ? u.target : null, two = crew.length > 1, cx = o.x + o.w / 2, cy = o.y + o.h / 2
        let bx: number, by: number, a: number
        if (o.slit) {
          bx = o.x + o.w * (two ? 0.33 + 0.34 * i : 0.5); by = o.y + o.h - 4
          a = t ? Math.max(0.35, Math.min(Math.PI - 0.35, Math.atan2(t.y - by, t.x - bx))) : Math.PI / 2 + (two ? (i ? -0.35 : 0.35) : 0)
        } else {
          // the round kind: a gun comes out of the slit on whichever side its target is; at rest they watch opposite ways
          a = t ? Math.atan2(t.y - cy, t.x - cx) : Math.PI * (0.85 + i)
          const off = t && two ? (i - (Math.min(3, crew.length) - 1) / 2) * 8 : 0 // side by side on the same target
          bx = cx + Math.cos(a) * (o.w / 2 - 5) - Math.sin(a) * off; by = cy + Math.sin(a) * (o.h / 2 - 3) + Math.cos(a) * off
        }
        const baz = STATS.weapons[STATS.units[u.kind]?.weapon]?.fires === 'rocket', len = baz ? 10 : 12, wd = baz ? 5 : 2.2
        ctx.save(); ctx.translate(bx, by); ctx.rotate(a)
        ctx.fillStyle = u.side === 'olive' ? PAL.crewOlive : PAL.crewKhaki; ctx.strokeStyle = PAL.gunMetal; ctx.lineWidth = 1
        ctx.fillRect(0, -wd / 2, len, wd); ctx.strokeRect(0, -wd / 2, len, wd); if (!baz) { ctx.fillStyle = PAL.gunMetal; ctx.fillRect(len - 3, -wd / 2 - 0.6, 3, wd + 1.2) }
        if (baz) { ctx.fillStyle = PAL.gunMetal; ctx.beginPath(); ctx.arc(len, 0, wd / 2 - 0.6, 0, 7); ctx.fill() }
        ctx.restore()
      })
    }
    const fk = this.FS, fig = this.figMode
    if (this.live) { // firelight on the ground, under the men so neither side changes colour
      ctx.save(); ctx.globalCompositeOperation = 'lighter'
      for (const p of this.parts) if ((p.k === 'boom' || p.k === 'flash') && !(p.delay! > 0) && near(p)) { const r = p.k === 'boom' ? (p.r || 46) * 2.6 : 26; ctx.globalAlpha = p.k === 'boom' ? p.life / p.max : 0.8; ctx.drawImage(glow(), p.x - r, p.y - r, 2 * r, 2 * r) }
      ctx.restore()
    }
    // selection rings sit on the ground under the selected figures
    ctx.strokeStyle = 'rgba(244,232,196,.9)'; ctx.lineWidth = 1.4 * (fig ? fk * 0.8 : 1 / sc)
    for (const q of sel.squads) for (const m of q.members) if (m.alive) {
      ctx.beginPath()
      if (!fig) ctx.arc(m.x, m.y, 10 / sc, 0, 7)
      else if (m.armored) ctx.ellipse(m.x, m.y, 24 * this.TS, 13 * this.TS, 0, 0, 7)
      else ctx.ellipse(m.x, m.y, 11 * fk, 5 * fk, 0, 0, 7)
      ctx.stroke()
    }
    if (fig) {
      if (this.live) this.longShadows(shown, this.live)
      else for (const s of shown) this.drawShadow(s)
      const list: { y: number; f: () => void }[] = []
      for (const s of shown) list.push({ y: s.y, f: () => this.drawUnit(s) })
      for (const c of corpses) list.push({ y: c.y - 0.5, f: () => this.drawCorpse(c) })
      for (const g of sim.turrets) list.push({ y: g.y, f: () => FX.drawTurret(ctx, g, sim.t) })
      for (const w of sim.walls) if (near({ x: w.ob.x + w.ob.w / 2, y: w.ob.y + w.ob.h / 2 })) list.push({ y: w.down ? w.ob.y - 40 : w.ob.w >= w.ob.h ? w.ob.y + w.ob.h : w.ob.y + w.ob.h * 0.8, f: () => drawPalisade(ctx, w, sim.t, w.own ? LOOK.khaki.col : violet, chevron, w.own && w.gate && this.gateUsed(w), stone) })
      if (timber) for (const o of sim.world.enterOb) if (o.pill && near(o)) list.push({ y: o.y + o.h, f: () => {
        drawTower(ctx, o, false, o.own ? LOOK.khaki.col : violet, chevron, stone)
        const crew = sim.units.filter(u => u.alive && (u.side === 'khaki' || showAll || sim.visK.has(u)) && sim.world.buildingAt(u) === o)
        ctx.save(); ctx.translate(0, -TOWER_FLOOR); for (const u of crew) this.drawUnit(u); ctx.restore()
        drawTower(ctx, o, true, o.own ? LOOK.khaki.col : violet, chevron, stone)
      } })
      list.sort((a, b) => a.y - b.y); for (const it of list) it.f()
      for (const b of bits) this.drawBit(b)
    } else {
      for (const w of sim.walls) if (near({ x: w.ob.x + w.ob.w / 2, y: w.ob.y + w.ob.h / 2 })) drawPalisade(ctx, w, sim.t, w.own ? LOOK.khaki.col : violet, chevron, w.own && w.gate && this.gateUsed(w), stone)
      if (timber) for (const o of sim.world.enterOb) if (o.pill && near(o)) { drawTower(ctx, o, false, o.own ? LOOK.khaki.col : violet, chevron, stone); drawTower(ctx, o, true, o.own ? LOOK.khaki.col : violet, chevron, stone) }
      for (const c of corpses) this.drawCorpse(c)
      if (LOOK.iconHelmets) for (const b of bits) this.drawBit(b)
      for (const s of shown) this.drawGlyph(s)
      for (const g of sim.turrets) FX.drawTurret(ctx, g, sim.t)
    }
    for (const w of sim.walls) if (!w.down && sim.t - w.hitAt < 8) this.drawWallBar(w)
    if (fig) for (const s of shown) if (s.hp < s.maxHp && rowOf(s.kind).engine) { const w = 34, y = s.y - 44 * fk; ctx.fillStyle = 'rgba(20,14,8,.8)'; ctx.fillRect(s.x - w / 2 - 1, y - 1, w + 2, 6); ctx.fillStyle = s.side === 'khaki' ? PAL.khaki : PAL.olive; ctx.fillRect(s.x - w / 2, y, (w * s.hp) / s.maxHp, 4) }
    if (POWER_STYLES.napalm) for (const s of shown) if ((s.frozenUntil ?? 0) > sim.t) FX.drawFrozen(ctx, s.x, s.y - (fig ? (s.armored ? 6 : 13) : 0), s.armored, s.frozenUntil! - sim.t, sim.t)
    if (POWER_STYLES.uav && sim.uavs.length) for (const s of shown) if (s.side === 'olive' && sim.uavs.some(u => Math.hypot(u.x - s.x, u.y - s.y) < sim.scanned(u))) FX.drawBracket(ctx, s.x, s.y - (fig ? (s.armored ? 6 : 13) : 0), s.armored ? 24 : 11, fig && !s.armored ? 18 : s.armored ? 20 : 11, sc)
    for (const pg of this.pings) { const f = (sim.t - pg.t0) / 1.2; if (f > 1 || f < 0) continue; ctx.strokeStyle = `rgba(${rgbOf(THEME.colors.alert)},${1 - f})`; ctx.lineWidth = 2 / sc; ctx.beginPath(); ctx.arc(pg.x, pg.y, (8 + f * 22) / Math.min(1, sc * 1.6), 0, 7); ctx.stroke() }
    this.pings = this.pings.filter(pg => sim.t - pg.t0 < 1.2)
    // olive troop trucks
    for (const tr of sim.transports) { ctx.save(); ctx.translate(tr.x, tr.y); ctx.fillStyle = 'rgba(40,30,10,.3)'; ctx.fillRect(-11, -24, 26, 52); ctx.fillStyle = PAL.oliveDeep; ctx.fillRect(-13, -28, 26, 50); ctx.fillStyle = PAL.olive; ctx.fillRect(-11, -26, 22, 30); ctx.fillStyle = PAL.oliveLight; ctx.fillRect(-10, 8, 20, 12); ctx.fillStyle = PAL.glassOlive; ctx.fillRect(-8, 12, 16, 4); ctx.restore() }
    this.blit(this.layer('scrub', quick ? 1 : 0, g => { g.imageSmoothingEnabled = !quick; g.drawImage(this.scrubLayer!, 0, 0, W, H) }), sx, sy)
    // arrows: up and over, nose along the way they fly
    for (const a of sim.arrows) {
      const p = clamp((sim.t - a.t0) / (a.land - a.t0), 0, 1), L = Math.hypot(a.tx - a.x, a.ty - a.y), at = (q: number) => ({ x: a.x + (a.tx - a.x) * q, y: a.y + (a.ty - a.y) * q - (this.figMode ? 14 * this.FS * (1 - q) + 8 * this.FS * q : 0) - Math.sin(q * Math.PI) * L * 0.2 })
      const h = at(p), b = at(p - 0.03), an = Math.atan2(h.y - b.y, h.x - b.x), n = this.figMode ? 9 : 5 / sc
      ctx.strokeStyle = 'rgba(30,24,12,.28)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(a.x + (a.tx - a.x) * p, a.y + (a.ty - a.y) * p); ctx.lineTo(a.x + (a.tx - a.x) * p - Math.cos(an) * n, a.y + (a.ty - a.y) * p - Math.sin(an) * n * 0.6); ctx.stroke()
      if (STATS.weapons[a.weapon]?.fire) this.pot(h.x, h.y, sim.t, n); else this.arrow(h.x, h.y, an, n)
    }
    // rockets: a dart with a smoky trail
    for (const r of sim.rockets) {
      const a = Math.atan2(r.ty - r.sy, r.tx - r.sx)
      if (Math.random() < 0.8) this.parts.push({ k: 'smoke', x: r.x - Math.cos(a) * 6, y: r.y - Math.sin(a) * 6 - (this.figMode ? 15 * this.FS : 0), vx: R(-6, 6), vy: R(-6, 6), life: R(0.5, 0.9), max: 0.9, r: R(1.5, 3), delay: 0, gray: 200 })
      ctx.save(); ctx.translate(r.x, r.y - (r.heli ? HELI_ALT * clamp((sim.t - r.t0) / (r.land - r.t0), 0, 1) : this.figMode ? 15 * this.FS : 0)); ctx.rotate(a); ctx.fillStyle = '#4a4a3c'; rr(ctx, -6, -1.6, 10, 3.2, 1.5); ctx.fill(); ctx.fillStyle = 'rgba(255,200,90,.95)'; ctx.beginPath(); ctx.arc(-7, 0, 2, 0, 7); ctx.fill(); ctx.restore()
    }
    for (const pl of sim.planes) for (const sh of [true, false]) {
      // shot down: it trails black smoke, spins and drops, its shadow closing in under it
      const fall = pl.downAt != null ? clamp((sim.t - pl.downAt) / STATS.flak.fall, 0, 1) : 0
      if (fall && !sh && Math.random() < 0.9) this.parts.push({ k: 'smoke', x: pl.x + R(-4, 4), y: pl.y + R(-4, 4), vx: R(-5, 5), vy: R(-5, 5), life: R(0.8, 1.4), max: 1.4, r: R(3, 6), delay: 0, gray: 60 })
      const M = POWERS[pl.kind].visuals.machine!, k = M.scale * (1 - fall * 0.35)
      ctx.save(); ctx.translate(pl.x + (sh ? M.shadow.x * (1 - fall) : 0), pl.y + (sh ? M.shadow.y * (1 - fall) : 0)); ctx.rotate(Math.atan2(pl.vx, -pl.vy) + fall * fall * 5); ctx.lineWidth = M.lineWidth
      drawParts(ctx, M.parts, k, { fill: POWERS[pl.kind].plane ?? PAL.khaki, stroke: M.stroke, shadow: sh ? rgba('#281e0a', M.shadow.alpha) : undefined })
      ctx.restore()
    }
    for (const h of sim.helis) this.drawHeli(h, sim.t)
    for (const d of sim.domes) FX.drawDome(ctx, d, sim.t)
    for (const b of this.blocks) { const f = 1 - (sim.t - b.t0) / 0.35; if (f > 0 && f <= 1) FX.drawBlock(ctx, b.x, b.y, f) }
    if (this.blocks.length) this.blocks = this.blocks.filter(b => sim.t - b.t0 < 0.35)
    ctx.lineCap = 'round'
    for (const a of this.arcs) this.drawArc(a)
    for (const t of this.tracers) {
      const a = t.life * 9
const col = t.side === 'khaki' ? (t.mg ? PAL.mgKhaki : PAL.tracerKhaki) : t.mg ? PAL.mgOlive : PAL.tracerOlive, w = t.heavy ? 3 : t.mg ? 1.9 : 1.3
      const streak = (c: string, wide: number) => { ctx.strokeStyle = c; ctx.lineWidth = wide; ctx.beginPath(); ctx.moveTo(t.x1, t.y1); ctx.lineTo(t.x2, t.y2); ctx.stroke() }
      const glow = THEME.shots.glow
      if (glow) streak(rgba(col, Math.min(1, a) * 0.3 * glow), w * 3.6)
      streak(rgba(col, t.mg ? Math.min(1, a * 1.2) : a), w)
      if (glow) streak(rgba('#ffffff', Math.min(1, a) * 0.8 * glow), w * 0.4)
    }
    const ppad = 130, px0 = vx0 - ppad, px1 = vx1 + ppad, py0 = vy0 - ppad, py1 = vy1 + ppad
    for (const p of this.parts) {
      // off-screen bits of smoke and debris aren't drawn (pad: the biggest blast's glow)
      if (p.delay! > 0 || p.x < px0 || p.x > px1 || p.y < py0 || p.y > py1) continue; const f = p.life / p.max
      // fade with globalAlpha on a fixed colour instead of a new rgba() string per particle: the same pixels,
      // but no colour text to build and parse hundreds of times a frame
      if (p.k === 'flash') { ctx.fillStyle = 'rgba(255,230,150,.95)'; ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, 7); ctx.fill() }
      else if (p.k === 'dust') { ctx.globalAlpha = 0.7 * f; ctx.fillStyle = 'rgb(200,176,128)'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r! + (1 - f) * 5, 0, 7); ctx.fill(); ctx.globalAlpha = 1 }
      else if (p.k === 'smoke') { ctx.globalAlpha = 0.45 * f; ctx.fillStyle = smokeCol(p.gray! | 0); ctx.beginPath(); ctx.arc(p.x, p.y, p.r! * (1 + (1 - f) * 1.6), 0, 7); ctx.fill(); ctx.globalAlpha = 1 }
      else if (p.k === 'ring') { ctx.globalAlpha = 0.7 * f; ctx.strokeStyle = 'rgb(214,190,140)'; ctx.lineWidth = 6 * f + 1; ctx.beginPath(); ctx.arc(p.x, p.y, p.r! * (0.6 + (1 - f) * 1.4), 0, 7); ctx.stroke(); ctx.globalAlpha = 1 }
      else if (p.k === 'boom' && this.live) { const r = (p.r || 46) * (1.35 - f * 0.35); star(ctx, p.x, p.y, r * 1.12, 11, p.x, '#7a2412'); star(ctx, p.x, p.y, r, 11, p.x, '#f0702a'); star(ctx, p.x, p.y, r * 0.66, 9, p.y, '#ffb53d'); star(ctx, p.x, p.y, r * 0.34, 8, 1, '#fff3c9') }
      else if (p.k === 'boom') { const br = p.r || 46; const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, br * (1.2 - f * 0.4)); g.addColorStop(0, `rgba(255,240,190,${f})`); g.addColorStop(0.4, `rgba(240,150,60,${0.8 * f})`); g.addColorStop(1, 'rgba(240,120,40,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, br * 1.1, 0, 7); ctx.fill() }
      else if (p.k === 'fire') { ctx.globalAlpha = 0.85 * f; ctx.fillStyle = fireCol(120 + 100 * f | 0); ctx.beginPath(); ctx.arc(p.x, p.y, p.r! * (1.6 - f), 0, 7); ctx.fill(); ctx.globalAlpha = 1 }
      else if (p.k === 'spark') { ctx.globalAlpha = f; ctx.strokeStyle = 'rgb(255,240,170)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx! * 0.03, p.y - p.vy! * 0.03); ctx.stroke(); ctx.globalAlpha = 1 }
      else if (p.k === 'shard' || p.k === 'chip') {
        // the little triangle turned by hand (no save/translate/rotate/restore per chip)
        const c = Math.cos(p.rot!), sn = Math.sin(p.rot!), z = p.sz!, pt = (u: number, w: number) => [p.x + u * c - w * sn, p.y + u * sn + w * c]
        const [ax, ay] = pt(-z, -z * 0.5), [bx, by] = pt(z, 0), [qx, qy] = pt(-z * 0.4, z * 0.7)
        ctx.fillStyle = p.col!; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(qx, qy); ctx.closePath(); ctx.fill()
      }
    }
    const CV = POWERS.smoke.visuals.cloud!
    for (const m of sim.smokes) {
      const age = sim.t - m.t0; if (age < 0) continue; const a = clamp(age / CV.bloom, 0, 1) * clamp((m.until - sim.t) / CV.fadeOut, 0, 1)
      for (let i = 0; i < CV.puffs; i++) { const ang = m.seed + i * 0.57 + age * CV.drift * (i % 3 - 1), d = i ? CV.near + ((m.seed * 7 + i * 13) % CV.reach) : 0, x = m.x + Math.cos(ang) * d * (0.6 + 0.4 * Math.min(1, age)), y = m.y + Math.sin(ang) * d * 0.8, r = (CV.size + ((i * 17) % CV.sizeVar)) * (0.7 + 0.3 * Math.min(1, age / 2))
        const g = ctx.createRadialGradient(x, y, 0, x, y, r); const cl = POWERS.smoke.cloud!; g.addColorStop(0, rgba(cl, CV.alpha * a)); g.addColorStop(0.7, rgba(cl, CV.mid * a, -22)); g.addColorStop(1, rgba(cl, 0, -32)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill() }
    }
    if (STRAW) for (const m of sim.smokes) this.drawStraw(m, CV.fadeOut)
    if (!showAll) {
      // the fog is repainted a few times a second (units move slowly), not every frame, straight into its
      // screen-sized layer: only the sight rings near the screen are cut out of it
      const now = performance.now() / 1000
      if (sim.t !== this.fogSimT && now - this.fogAt >= Renderer.FOG_EVERY) { this.fogAt = now; this.fogSimT = sim.t; this.fogGen++ }
      this.blit(this.layer('fog', this.fogGen, (f, px) => {
        const m = 2 * Renderer.LAYER_MARGIN + 1, hw = this.view.cw * m / sc / 2, hh = this.view.ch * m / sc / 2, cx = (this.view.cw / 2 - ox) / sc, cy = (this.view.ch / 2 - oy) / sc
        const seen = (x: number, y: number, r: number) => Math.abs(x - cx) < hw + r && Math.abs(y - cy) < hh + r
        f.fillStyle = this.light?.unseen ?? 'rgba(22,24,16,.36)'; f.fillRect(0, 0, W, H)
        f.globalCompositeOperation = 'destination-out'
        // The sight rings are soft holes. With a big army, painting each as a gradient was most of the frame, so
        // they are stamped (ready-made, see hole()) into a mask at half the fog's resolution, which is then cut out
        // of the fog in one smooth stretch. Stacked holes in the mask cut exactly what cutting them one by one did;
        // the fade of a hole is ~40 px wide here, so the coarser mask doesn't show.
        const mw = Math.ceil(px.w / 2), mh = Math.ceil(px.h / 2)
        const M = this.fogMask ??= (() => { const cv = document.createElement('canvas'); return { cv, g: cv.getContext('2d')! } })()
        if (M.cv.width !== mw || M.cv.height !== mh) { M.cv.width = mw; M.cv.height = mh } else M.g.clearRect(0, 0, mw, mh)
        const k = px.k / 2, ex = px.ex / 2, ey = px.ey / 2
        const stamp = (x: number, y: number, r: number, inner: number) => { const R = Math.max(1, Math.round(r * k)); M.g.drawImage(this.hole(R, inner), Math.round(x * k + ex) - R - 1, Math.round(y * k + ey) - R - 1) }
        for (const u of sim.uavs) { const r = sim.scanned(u); if (r > 4 && seen(u.x, u.y, r)) stamp(u.x, u.y, r, 0.7) }
        for (const g of sim.turrets) { const r = POWER_STYLES.heli!.range; if (g.down && seen(g.x, g.y, r)) stamp(g.x, g.y, r, 0.7) }
        for (const s of sim.units) { if (!s.alive || s.side !== 'khaki') continue; const r = sim.sightOf(s); if (seen(s.x, s.y, r)) stamp(s.x, s.y, r, 0.6) }
        f.setTransform(1, 0, 0, 1, 0, 0); f.imageSmoothingEnabled = true; f.drawImage(M.cv, 0, 0, mw * 2, mh * 2); f.setTransform(px.k, 0, 0, px.k, px.ex, px.ey)
        f.globalCompositeOperation = 'source-over'
      }, Renderer.FOG_RES, quick), sx, sy)
    }
    for (const u of sim.uavs) {
      if (POWER_STYLES.uav) { FX.drawScan(ctx, u, sim.scanned(u), sim.t, sc); continue }
      const V = POWERS.uav.visuals, R_ = V.ring!, O = V.orbit!, M = V.machine!
      const left = u.until - sim.t; ctx.strokeStyle = rgba(POWERS.uav.ring!, left < 3 ? R_.alpha * (0.25 / 0.45) * (1 + Math.sin(sim.t * 12)) : R_.alpha); ctx.lineWidth = R_.width / Math.min(1, sc); ctx.setLineDash([R_.dash, R_.dash]); ctx.beginPath(); ctx.arc(u.x, u.y, u.r, 0, 7); ctx.stroke(); ctx.setLineDash([])
      const a = (sim.t - u.t0) * O.speed, dx = u.x + Math.cos(a) * O.radius, dy = u.y + Math.sin(a) * O.radius
      for (const sh of [true, false]) { ctx.save(); ctx.translate(dx + (sh ? M.shadow.x : 0), dy + (sh ? M.shadow.y : 0)); ctx.rotate(a + Math.PI); ctx.lineWidth = M.lineWidth; drawParts(ctx, M.parts, M.scale, { fill: POWERS.uav.ring!, stroke: M.stroke, shadow: sh ? rgba('#281e0a', M.shadow.alpha) : undefined }); ctx.restore() }
    }
    const chute = (x: number, y: number, f: number, col: string, canopy: string, C: NonNullable<typeof POWERS.supply.visuals.chute>) => { const z = (1 - f) * C.height, k = 1 + (1 - f) * C.grow; ctx.fillStyle = `rgba(60,44,18,${C.shadow * (0.43 + 0.57 * f)})`; ctx.beginPath(); ctx.ellipse(x, y, 6, 4, 0, 0, 7); ctx.fill()
      ctx.save(); ctx.translate(x + Math.sin(sim.t * 3 + x) * C.sway * (1 - f), y - z); ctx.scale(k, k); ctx.strokeStyle = 'rgba(80,70,50,.8)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(-0.9 * C.canopy, -C.cord); ctx.lineTo(0, 0); ctx.lineTo(0.9 * C.canopy, -C.cord); ctx.stroke()
      ctx.fillStyle = canopy; ctx.strokeStyle = '#8f8670'; ctx.beginPath(); ctx.arc(0, -C.cord, C.canopy, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, C.load, 0, 7); ctx.fill(); ctx.restore() }
    if (GREAT) { const b = sim.mission.great?.(sim)?.ball; if (b) GREAT.ball(ctx, b) }
    for (const sh of sim.shells) if (sh.thrown && sh.land - sim.t < sh.thrown.flight) FX.drawThrown(ctx, sh.thrown.from, sh, clamp(1 - (sh.land - sim.t) / sh.thrown.flight, 0, 1), !!sh.thrown.fire, sh.thrown.fire ? 6 : sh.thrown.arc ? 5 : 9, sh.thrown.arc)
    if (POWER_STYLES.supply?.as === 'wagon') for (const c of sim.crates) this.drawWagon(c.x + (1 - clamp((sim.t - c.t0) / (c.land - c.t0), 0, 1)) * 260 * this.wagonSide(c), c.y, this.wagonSide(c) > 0, sim.t)
    else if (POWER_STYLES.supply) for (const c of sim.crates) FX.drawPodFall(ctx, c.x, c.y, clamp((sim.t - c.t0) / (c.land - c.t0), 0, 1), 1.2, '#7dffc8')
    else for (const c of sim.crates) chute(c.x, c.y, clamp((sim.t - c.t0) / (c.land - c.t0), 0, 1), POWERS.supply.crate!, POWERS.supply.canopy!, POWERS.supply.visuals.chute!)
    if (POWER_STYLES.para) for (const g of sim.paraFall) for (const p of g.pts) FX.drawPodFall(ctx, p.x, p.y, clamp((sim.t - g.t0) / (g.land - g.t0), 0, 1), 0.8, POWERS.para.color)
    else for (const g of sim.paraFall) for (const p of g.pts) chute(p.x, p.y, clamp((sim.t - g.t0) / (g.land - g.t0), 0, 1), PAL.khaki, POWERS.para.canopy!, POWERS.para.visuals.chute!)
    // light from orbit shows over the dark of the fog
    for (const e of sim.emps) FX.drawEmp(ctx, e, sim.t)
    if (POWER_STYLES.arty?.as === 'beams') for (const sh of sim.shells) if (sh.beam && sh.land - sim.t < 0.9) FX.drawStrikeAim(ctx, sh.x, sh.y, clamp(1 - (sh.land - sim.t) / 0.9, 0, 1))
    for (const w of sim.sweeps) FX.drawSweepBeam(ctx, w, sim.t)
    for (const b of this.strikes) { const f = 1 - (sim.t - b.t0) / 0.45; if (f > 0 && f <= 1) FX.drawStrike(ctx, b.x, b.y, f) }
    if (this.strikes.length) this.strikes = this.strikes.filter(b => sim.t - b.t0 < 0.45)
    if (this.hud) this.drawOverlay(sel, armed, calling)
    if (this.look.snowfall && !reducedMotion) { // falling snow, in screen space
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = 'rgba(255,255,255,.75)'; const T = performance.now() / 1000, cw = this.view.cw, ch = this.view.ch
      for (let i = 0; i < 70; i++) { const sp = 18 + (i % 5) * 7, x = ((i * 137.5 + T * (6 + (i % 4) * 3) + Math.sin(T + i) * 8) % cw + cw) % cw, y = (i * 91.7 + T * sp) % ch; ctx.beginPath(); ctx.arc(x, y, 0.8 + (i % 3) * 0.5, 0, 7); ctx.fill() }
    }
    if (this.flash > 0.02) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = `rgba(255,246,220,${this.flash})`; ctx.fillRect(0, 0, this.view.cw, this.view.ch) }
  }
  /** A bridge olive sappers come for: planks while it stands (with a damage bar and a sapper's fuse), stumps once it's blown. */
  private drawBridge(B: ReturnType<NonNullable<Sim['mission']['bridges']>>[number]) {
    const ctx = this.ctx, a = Math.atan2(B.y2 - B.y1, B.x2 - B.x1), L = Math.hypot(B.x2 - B.x1, B.y2 - B.y1) + 16, cx = (B.x1 + B.x2) / 2, cy = (B.y1 + B.y2) / 2
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(a)
    if (!B.blown) {
      ctx.fillStyle = 'rgba(30,34,40,.35)'; ctx.fillRect(-L / 2 + 4, -15, L, 34)
      ctx.fillStyle = '#7a5e3e'; ctx.fillRect(-L / 2, -17, L, 34)
      ctx.strokeStyle = 'rgba(60,44,28,.7)'; ctx.lineWidth = 1; for (let x = -L / 2 + 5; x < L / 2; x += 7) { ctx.beginPath(); ctx.moveTo(x, -17); ctx.lineTo(x, 17); ctx.stroke() }
      ctx.fillStyle = '#5a4430'; ctx.fillRect(-L / 2, -19, L, 3); ctx.fillRect(-L / 2, 16, L, 3)
      ctx.fillStyle = 'rgba(250,252,255,.7)'; ctx.fillRect(-L / 2 + 6, -12, L * 0.3, 3)
    } else {
      ctx.fillStyle = '#5a4430'; ctx.fillRect(-L / 2, -17, 14, 34); ctx.fillRect(L / 2 - 14, -17, 14, 34)
      ctx.fillStyle = '#3a2a1c'; for (let i = 0; i < 6; i++) ctx.fillRect(-L / 2 + 12 + i * 3, -14 + i * 5, 6, 3)
    }
    ctx.restore()
    if (!B.blown && (B.hp < B.maxHp || B.charge > 0)) {
      const f = Math.max(0, B.hp / B.maxHp); ctx.fillStyle = 'rgba(20,20,20,.6)'; ctx.fillRect(cx - 22, cy - 30, 44, 5); ctx.fillStyle = f > 0.5 ? PAL.khaki : THEME.colors.alert; ctx.fillRect(cx - 22, cy - 30, 44 * f, 5)
      if (B.charge > 0) { ctx.strokeStyle = THEME.colors.alert; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, 26, -Math.PI / 2, -Math.PI / 2 + B.charge * Math.PI * 2); ctx.stroke() }
    }
  }
  /** Engineer jobs: gates, buildings and bridges marked for engineers, minefields with their warning signs.
   *  While engineers are picked, every job left gets a dashed ring; one being worked on shows its progress. */
  private drawJobs(sel: SelState) {
    const sim = this.sim!, ctx = this.ctx, biome = this.look, t = sim.t
    const eng = sel.squads.some(q => hasEngineers(q))
    const { sc, ox, oy, cw, ch } = this.view, x0 = -ox / sc - 40, y0 = -oy / sc - 40, x1 = (cw - ox) / sc + 40, y1 = (ch - oy) / sc + 40
    for (const j of sim.jobs) {
      if (j.seg) {
        // barbed wire and tank traps, a stretch at a time (only what's on screen); with engineers picked, the stretches
        // left to cut are traced in dashes, and the one being cut shows its progress
        if (j.x + j.r < x0 || j.x - j.r > x1 || j.y + j.r < y0 || j.y - j.r > y1) continue
        if (j.k === 'traps') drawTraps(ctx, j.seg, j.done, biome, sc); else drawWire(ctx, j.seg, j.done, biome, sc)
        if (j.done) continue
        if (eng) { const g = j.seg, nx = -Math.sin(j.a) * (g.w / 2 + 5), ny = Math.cos(j.a) * (g.w / 2 + 5); ctx.strokeStyle = `rgba(${rgbOf(THEME.colors.alert)},${0.45 + 0.3 * Math.sin(t * 4)})`; ctx.lineWidth = (this.teach === 'jobs' ? 3.6 : 1.6) / sc; ctx.setLineDash([5 / sc, 4 / sc]); ctx.beginPath(); for (const k of [1, -1]) { ctx.moveTo(g.a.x + nx * k, g.a.y + ny * k - 5); ctx.lineTo(g.b.x + nx * k, g.b.y + ny * k - 5) } ctx.stroke(); ctx.setLineDash([]) }
        if (j.work > 0) { const R0 = 16; ctx.strokeStyle = 'rgba(20,20,20,.5)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(j.x, j.y - 6, R0, 0, 7); ctx.stroke(); ctx.strokeStyle = '#e6d39e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(j.x, j.y - 6, R0, -Math.PI / 2, -Math.PI / 2 + Math.min(1, j.work / STATS.engineers.work) * Math.PI * 2); ctx.stroke() }
        continue
      }
      if (j.k === 'gate') this.drawGate(j)
      else if (j.k === 'blowBld') { if (!j.done) { if (!j.flak) { const ob = sim.world.ob.find(o => o.k === 'bld' && o.x === j.box!.x && o.y === j.box!.y); drawBuilding(ctx, { ...j.box!, enter: !!ob?.enter, pill: ob?.pill, slit: ob?.slit }, biome) } } else if (!j.flak) this.drawRubble(j) }
      else if (j.k === 'mines') this.drawMinefield(j)
      else {
        const c = { k: 'bridge' as const, x: j.x, y: j.y, r: j.r, a: j.a }
        const up = j.k === 'blowBridge' ? !j.done : j.done
        if (up) drawCrossing(ctx, c, biome); else this.drawBrokenBridge(j)
      }
      if (j.done) continue
      const big = j.box ? Math.hypot(j.box.w, j.box.h) / 2 + 10 : j.k === 'mines' ? j.r + 10 : Math.max(j.r, 30) + 16
      if (eng) { ctx.strokeStyle = `rgba(${rgbOf(THEME.colors.alert)},${0.55 + 0.3 * Math.sin(t * 4)})`; ctx.lineWidth = (this.teach === 'jobs' ? 4 : 2) / this.view.sc; ctx.setLineDash([6 / this.view.sc, 4 / this.view.sc]); ctx.beginPath(); ctx.arc(j.x, j.y, big, 0, 7); ctx.stroke(); ctx.setLineDash([]) }
      if (j.work > 0) { ctx.strokeStyle = 'rgba(20,20,20,.5)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(j.x, j.y, big, 0, 7); ctx.stroke(); ctx.strokeStyle = '#e6d39e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(j.x, j.y, big, -Math.PI / 2, -Math.PI / 2 + Math.min(1, j.work / STATS.engineers.work) * Math.PI * 2); ctx.stroke() }
      // a small badge on every job: a red charge to blow it, a shovel to fix or clear it
      const bx = j.x + big * 0.7, by = j.y - big * 0.7, r = Math.max(6, 7 / Math.sqrt(this.view.sc))
      ctx.fillStyle = rgba(PAL.tagBack, .85); ctx.beginPath(); ctx.arc(bx, by, r, 0, 7); ctx.fill()
      if (j.k.startsWith('blow')) { ctx.fillStyle = '#c0453a'; for (const dx of [-0.45, 0, 0.45]) ctx.fillRect(bx + dx * r - r * 0.18, by - r * 0.5, r * 0.36, r); ctx.strokeStyle = '#e6d39e'; ctx.lineWidth = r * 0.12; ctx.beginPath(); ctx.moveTo(bx, by - r * 0.5); ctx.quadraticCurveTo(bx + r * 0.3, by - r * 0.9, bx + r * 0.6, by - r * 0.75); ctx.stroke() }
      else { ctx.save(); ctx.translate(bx, by); ctx.rotate(0.6); ctx.fillStyle = '#e6d39e'; ctx.fillRect(-r * 0.08, -r * 0.7, r * 0.16, r * 0.8); ctx.beginPath(); ctx.moveTo(-r * 0.3, 0.05 * r); ctx.lineTo(r * 0.3, 0.05 * r); ctx.lineTo(0, r * 0.7); ctx.closePath(); ctx.fill(); ctx.restore() }
    }
  }
  /** With a siege engine or sappers picked, the walls it can be sent at are ringed: the gate boldly, the rest in fine dashes. */
  private drawWallAims(sel: SelState) {
    const sim = this.sim!, ctx = this.ctx, sc = this.view.sc
    if (!sel.squads.some(q => q.members.some(m => m.alive && breaker(m)))) return
    ctx.lineJoin = 'round'
    for (const w of sim.walls) {
      if (w.down || w.own) continue
      const o = w.ob, p = w.gate ? 9 : 5, high = 24, aimed = sel.squads.some(q => q.order.wall === w.id)
      ctx.strokeStyle = `rgba(${rgbOf(THEME.colors.alert)},${aimed ? 1 : w.gate ? 0.65 + 0.3 * Math.sin(sim.t * 4) : 0.5})`; ctx.lineWidth = (aimed ? 4 : w.gate ? 3 : 1.4) / sc; ctx.setLineDash(aimed || w.gate ? [] : [6 / sc, 5 / sc])
      ctx.strokeRect(o.x - p, o.y - p - high, o.w + 2 * p, o.h + 2 * p + high)
    }
    ctx.setLineDash([])
  }
  /** Is one of your own men in or by this gate of yours? Then it stands open. */
  private gateUsed(w: Wall) { const o = w.ob; return this.sim!.units.some(u => u.alive && u.side === 'khaki' && u.moving && u.x > o.x - 26 && u.x < o.x + o.w + 26 && u.y > o.y - 26 && u.y < o.y + o.h + 26) }
  /** How much is left of a wall somebody is breaking. */
  private drawWallBar(w: Wall) {
    const ctx = this.ctx, sc = Math.min(1, this.view.sc), W = 40 / sc, H = 5 / sc, x = w.ob.x + w.ob.w / 2 - W / 2, y = w.ob.y + (w.ob.w >= w.ob.h ? 0 : w.ob.h / 2) - 44 - H
    ctx.fillStyle = 'rgba(20,14,8,.8)'; ctx.fillRect(x - 1 / sc, y - 1 / sc, W + 2 / sc, H + 2 / sc); ctx.fillStyle = THEME.colors.alert; ctx.fillRect(x, y, (W * Math.max(0, w.hp)) / w.max, H)
  }
  /** A gate across a road: a striped steel bar between two posts; swung open once engineers clear it. */
  private drawGate(j: Job) {
    const ctx = this.ctx, b = j.box!, along = b.w >= b.h, L = along ? b.w : b.h, T = Math.max(6, along ? b.h : b.w)
    ctx.save(); ctx.translate(b.x + b.w / 2, b.y + b.h / 2); if (!along) ctx.rotate(Math.PI / 2)
    ctx.fillStyle = '#4c4a42'; ctx.fillRect(-L / 2 - 4, -T / 2 - 2, 7, T + 4); ctx.fillRect(L / 2 - 3, -T / 2 - 2, 7, T + 4)
    if (!j.done) {
      ctx.fillStyle = 'rgba(30,26,20,.3)'; ctx.fillRect(-L / 2 + 6, -T / 2 + 4, L - 6, T)
      ctx.fillStyle = '#6b6656'; ctx.fillRect(-L / 2 + 3, -T / 2, L - 6, T)
      ctx.save(); ctx.beginPath(); ctx.rect(-L / 2 + 3, -T / 2, L - 6, T); ctx.clip(); ctx.fillStyle = '#c9b27a'
      for (let x = -L / 2; x < L / 2 + T; x += 12) { ctx.beginPath(); ctx.moveTo(x, -T / 2); ctx.lineTo(x + 6, -T / 2); ctx.lineTo(x + 6 - T, T / 2); ctx.lineTo(x - T, T / 2); ctx.closePath(); ctx.fill() }
      ctx.restore(); ctx.strokeStyle = 'rgba(30,28,22,.8)'; ctx.lineWidth = 1; ctx.strokeRect(-L / 2 + 3, -T / 2, L - 6, T)
    } else { ctx.fillStyle = '#6b6656'; ctx.save(); ctx.translate(-L / 2, 0); ctx.rotate(-1.3); ctx.fillRect(0, -T / 4, L * 0.5, T / 2); ctx.restore(); ctx.save(); ctx.translate(L / 2, 0); ctx.rotate(Math.PI + 1.3); ctx.fillRect(0, -T / 4, L * 0.5, T / 2); ctx.restore() }
    ctx.restore()
  }
  /** What's left of a blown building: a heap of broken walls. */
  private drawRubble(j: Job) {
    const ctx = this.ctx, b = j.box!
    ctx.fillStyle = 'rgba(40,34,26,.45)'; ctx.fillRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4)
    for (let i = 0; i < 14; i++) { const x = b.x + ((i * 37) % 100) / 100 * b.w, y = b.y + ((i * 61) % 100) / 100 * b.h; ctx.save(); ctx.translate(x, y); ctx.rotate(i * 1.7); ctx.fillStyle = i % 3 ? '#7d6f58' : '#5c5244'; ctx.fillRect(-5, -3, 10 - (i % 4), 6 - (i % 3)); ctx.restore() }
  }
  /** A minefield: little warning signs on posts round its edge (the mines themselves are hidden). */
  private drawMinefield(j: Job) {
    if (j.done) return
    const ctx = this.ctx, n = Math.max(6, Math.round((j.r * Math.PI * 2) / 46))
    ctx.strokeStyle = 'rgba(192,69,58,.35)'; ctx.lineWidth = 1; ctx.setLineDash([3, 5]); ctx.beginPath(); ctx.arc(j.x, j.y, j.r, 0, 7); ctx.stroke(); ctx.setLineDash([])
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, x = j.x + Math.cos(a) * j.r, y = j.y + Math.sin(a) * j.r
      ctx.fillStyle = '#4c4232'; ctx.fillRect(x - 0.8, y - 9, 1.6, 9)
      ctx.fillStyle = '#c0453a'; ctx.beginPath(); ctx.moveTo(x, y - 15); ctx.lineTo(x + 4.5, y - 8); ctx.lineTo(x - 4.5, y - 8); ctx.closePath(); ctx.fill()
      ctx.fillStyle = '#efe6cc'; ctx.fillRect(x - 0.6, y - 13, 1.2, 3); ctx.fillRect(x - 0.6, y - 9.6, 1.2, 1)
    }
  }
  /** A bridge that's down: stumps on both banks, wreckage in the water between. */
  private drawBrokenBridge(j: Job) {
    const ctx = this.ctx, X = this.look.crossing, len = 78
    ctx.save(); ctx.translate(j.x, j.y); ctx.rotate(j.a)
    ctx.fillStyle = X.rails
    ctx.fillRect(-j.r, -len / 2, j.r * 2, 13); ctx.fillRect(-j.r, len / 2 - 13, j.r * 2, 13)
    ctx.fillStyle = X.deck
    for (let i = 0; i < 5; i++) { ctx.save(); ctx.translate(-j.r + 8 + i * (j.r * 2 - 16) / 4, -len / 2 + 15 + (i % 2) * 4); ctx.rotate(0.4 - i * 0.2); ctx.fillRect(-2, 0, 4, 9 + (i % 3) * 3); ctx.restore() }
    for (let i = 0; i < 4; i++) { ctx.save(); ctx.translate(-j.r + 12 + i * (j.r * 2 - 24) / 3, len / 2 - 22 - (i % 2) * 3); ctx.rotate(-0.3 + i * 0.25); ctx.fillRect(-2, 0, 4, 8 + (i % 2) * 3); ctx.restore() }
    ctx.restore()
  }
  /** The light rig's beam: while it charges, a faint wedge shows where the line will sweep and a pulsing
   *  line marks where it starts; while it fires, a white-hot line with a glow crawls across. */
  /** The light rig's beam. Charging: the whole wedge it will sweep (cut short where a cliff casts its safe shadow)
   *  glows and pulses faster and faster, with a hard edge, the line it starts on and arrows showing which way it
   *  will turn; the last moments flash. Firing: the burn line (stopped at a cliff, with a splash of light where it
   *  hits) and, faintly, the part of the wedge still to come. */
  private drawBeam(sim: Sim) {
    const b = sim.mission.beam?.(sim), ctx = this.ctx
    if (!b || b.phase === 'idle' || b.phase === 'dead') return
    const n = b.prof.length, angAt = (i: number) => b.a0 + ((b.a1 - b.a0) * i) / (n - 1), rAt = (i: number) => b.prof[i] ?? b.len
    const pt = (a: number, r: number) => ({ x: b.x + Math.cos(a) * r, y: b.y + Math.sin(a) * r })
    /** the wedge from fraction f0 to f1 of the sweep, following the cliff shadow */
    const wedge = (f0: number) => {
      ctx.beginPath(); ctx.moveTo(b.x, b.y)
      const i0 = Math.floor(f0 * (n - 1))
      const s = pt(b.a0 + (b.a1 - b.a0) * f0, rAt(i0)); ctx.lineTo(s.x, s.y)
      for (let i = i0 + 1; i < n; i++) { const p = pt(angAt(i), rAt(i)); ctx.lineTo(p.x, p.y) }
      ctx.closePath()
    }
    const px = 1 / Math.min(1, this.view.sc)
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'
    if (b.phase === 'wind') {
      const flash = b.k > 0.75 ? (Math.sin(sim.t * 30) > 0 ? 1 : 0.35) : 0.5 + 0.5 * Math.sin(sim.t * (5 + b.k * 16))
      wedge(0)
      ctx.fillStyle = `rgba(255,110,30,${0.16 + 0.24 * b.k * flash})`; ctx.fill()
      ctx.strokeStyle = `rgba(230,70,20,${0.55 + 0.45 * flash})`; ctx.lineWidth = 3.5 * px; ctx.setLineDash([12 * px, 7 * px]); ctx.lineDashOffset = -sim.t * 40 * px; ctx.stroke(); ctx.setLineDash([])
      // the line it starts on: grows from a thread to the beam's own width
      const e0 = pt(b.a0, rAt(0))
      ctx.strokeStyle = `rgba(255,244,200,${0.5 + 0.5 * flash})`; ctx.lineWidth = Math.max(3 * px, b.width * b.k); ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(e0.x, e0.y); ctx.stroke()
      // arrows along the wedge: which way it will turn
      const dir = Math.sign(b.a1 - b.a0) || 1
      ctx.strokeStyle = `rgba(255,236,170,${0.5 + 0.4 * flash})`; ctx.lineWidth = 3 * px
      for (const f of [0.3, 0.55, 0.8]) for (const rf of [0.45, 0.75]) {
        const i = Math.round(f * (n - 1)), r = Math.min(rAt(i) - 20, b.len * rf); if (r < 60) continue
        const a = angAt(i), p = pt(a, r), tx = -Math.sin(a) * dir, ty = Math.cos(a) * dir, nx = Math.cos(a), ny = Math.sin(a), h = 11 * px
        ctx.beginPath(); ctx.moveTo(p.x - tx * h + nx * h, p.y - ty * h + ny * h); ctx.lineTo(p.x, p.y); ctx.lineTo(p.x - tx * h - nx * h, p.y - ty * h - ny * h); ctx.stroke()
      }
    } else {
      wedge(b.k); ctx.fillStyle = 'rgba(255,110,30,.14)'; ctx.fill()
      const e = pt(b.a, b.reach)
      ctx.strokeStyle = 'rgba(255,200,80,.22)'; ctx.lineWidth = b.width * 1.5; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(e.x, e.y); ctx.stroke()
      ctx.strokeStyle = 'rgba(255,236,170,.65)'; ctx.lineWidth = b.width; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(e.x, e.y); ctx.stroke()
      ctx.strokeStyle = 'rgba(255,255,245,.95)'; ctx.lineWidth = b.width * 0.35; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(e.x, e.y); ctx.stroke()
      if (b.reach < b.len - 1) { // it splashes on the cliff face
        const g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, b.width * 1.6); g.addColorStop(0, 'rgba(255,250,220,.9)'); g.addColorStop(1, 'rgba(255,180,60,0)')
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(e.x, e.y, b.width * 1.6, 0, 7); ctx.fill()
      }
    }
    ctx.restore()
  }
  /** A target to blow up (map lab missions): a stack of olive fuel drums and crates, with its damage
   *  bar and the khaki charge fuse; a black heap once it's gone. */
  private drawTarget(T: NonNullable<ReturnType<NonNullable<Sim['mission']['targets']>>>[number]) {
    const ctx = this.ctx
    if (T.rig) { this.drawRig(T); this.drawCharge(T, 1.7); return }
    if (DEPOT) { ctx.save(); ctx.translate(T.x, T.y); DEPOT(ctx, T.dead, T.look, this.sim!.t); ctx.restore(); if (T.dead) return }
    ctx.save(); ctx.translate(T.x, T.y)
    if (T.dead) {
      ctx.fillStyle = 'rgba(30,26,20,.75)'; ctx.beginPath(); ctx.ellipse(0, 2, 22, 15, 0.3, 0, 7); ctx.fill()
      ctx.fillStyle = '#3a342a'; for (const [x, y] of [[-8, -2], [6, 4], [-2, 8], [10, -6]]) { ctx.save(); ctx.translate(x, y); ctx.rotate(x * 0.3); ctx.fillRect(-5, -3, 10, 6); ctx.restore() }
      ctx.restore(); return
    }
    if (!DEPOT) {
    ctx.fillStyle = 'rgba(40,34,20,.3)'; ctx.fillRect(-17, -11, 38, 30)
    ctx.fillStyle = '#6f7f3d'; ctx.strokeStyle = 'rgba(30,36,18,.8)'; ctx.lineWidth = 1
    for (const [x, y] of [[-12, -6], [-3, -6], [6, -6], [-8, 3], [1, 3]]) { ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); ctx.stroke() }
    ctx.fillStyle = '#8a7a4c'; ctx.fillRect(4, 0, 14, 12); ctx.strokeRect(4, 0, 14, 12); ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(18, 12); ctx.stroke()
    }
    ctx.restore()
    ctx.font = '600 11px "Barlow Condensed", Arial Narrow, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = rgba(PAL.tagBack, .85)
    const label = T.name.toUpperCase(), w = ctx.measureText(label).width + 8
    const ly = T.y + (DEPOT ? 32 : 20); ctx.fillRect(T.x - w / 2, ly, w, 13); ctx.fillStyle = PAL.tagText; ctx.fillText(label, T.x, ly + 10)
    if (T.hp < T.maxHp || T.charge > 0) {
      const f = Math.max(0, T.hp / T.maxHp); ctx.fillStyle = 'rgba(20,20,20,.6)'; ctx.fillRect(T.x - 20, T.y - 22, 40, 5); ctx.fillStyle = THEME.colors.alert; ctx.fillRect(T.x - 20, T.y - 22, 40 * f, 5)
    }
    this.drawCharge(T, 1)
  }
  /** The demolition charge on a target. Idle: a faint dashed ring marks how close men must stand. Men on it with no
   *  olive near: a satchel with a burning fuse, a ring that fills round it and the seconds left (it flashes and
   *  speeds up in the last five). Men there but olive too close: the ring stalls grey with a red X and a red
   *  dashed ring showing how far the olive must be. Nobody there: the ring drains back. Sized to the screen so
   *  it reads at every zoom. */
  private drawCharge(T: NonNullable<ReturnType<NonNullable<Sim['mission']['targets']>>>[number], k: number) {
    if (T.dead) return
    const ctx = this.ctx, u = clamp(0.8 / this.view.sc, 1, 3.2), R = 34 * u * k, now = performance.now() / 1000
    const left = Math.ceil((1 - T.charge) * STATS.targets.charge)
    ctx.save(); ctx.translate(T.x, T.y)
    if (T.state === 'idle' && T.charge <= 0) {
      ctx.strokeStyle = 'rgba(223,230,200,.28)'; ctx.lineWidth = 1.5 * u; ctx.setLineDash([5 * u, 5 * u]); ctx.beginPath(); ctx.arc(0, 0, STATS.targets.reach * k, 0, 7); ctx.stroke(); ctx.setLineDash([])
      ctx.restore(); return
    }
    const ticking = T.state === 'charging', blocked = T.state === 'blocked', hurry = ticking && left <= 5
    const flash = hurry ? 0.5 + 0.5 * Math.sin(now * 14) : 1
    // the ring: a dark track, then the filled part
    ctx.lineCap = 'round'; ctx.lineWidth = 6 * u; ctx.strokeStyle = 'rgba(20,20,16,.6)'; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.stroke()
    const a0 = -Math.PI / 2, a1 = a0 + T.charge * Math.PI * 2
    ctx.strokeStyle = ticking ? (hurry ? `rgba(255,${90 + 100 * flash | 0},50,1)` : '#f0a23c') : '#9a9686'; ctx.lineWidth = 4.5 * u
    if (T.charge > 0) { ctx.beginPath(); ctx.arc(0, 0, R, a0, a1); ctx.stroke() }
    // the satchel: a red pack with a stripe, a fuse leading to the burning end that rides the ring
    ctx.save(); ctx.translate(-17 * u * k, 0); const sz = 6 * u * k
    if (T.look === 'beacon') { // men who put it out: a bucket
      ctx.fillStyle = '#8b5a30'; ctx.strokeStyle = 'rgba(30,16,8,.9)'; ctx.lineWidth = 1.2 * u; ctx.beginPath(); ctx.moveTo(-sz * 0.95, -sz * 0.7); ctx.lineTo(sz * 0.95, -sz * 0.7); ctx.lineTo(sz * 0.65, sz); ctx.lineTo(-sz * 0.65, sz); ctx.closePath(); ctx.fill(); ctx.stroke()
      ctx.fillStyle = '#eef5fb'; ctx.beginPath(); ctx.ellipse(0, -sz * 0.75, sz * 0.95, sz * 0.5, 0, 0, 7); ctx.fill(); ctx.stroke()
      ctx.beginPath(); ctx.arc(0, -sz * 0.7, sz, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke()
    } else if (DEPOT) { // men who burn it: a torch
      ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 3.4 * u; ctx.beginPath(); ctx.moveTo(-sz * 0.5, sz * 1.5); ctx.lineTo(sz * 0.2, -sz * 0.3); ctx.stroke()
      ctx.fillStyle = '#f0702a'; ctx.beginPath(); ctx.arc(sz * 0.35, -sz * 0.8, sz * 0.8, 0, 7); ctx.fill(); ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.arc(sz * 0.3, -sz * 0.6, sz * 0.42, 0, 7); ctx.fill()
    } else {
    ctx.fillStyle = '#a8432b'; ctx.strokeStyle = 'rgba(40,16,10,.9)'; ctx.lineWidth = 1.2 * u; ctx.fillRect(-sz, -sz * 0.6, sz * 2, sz * 1.2); ctx.strokeRect(-sz, -sz * 0.6, sz * 2, sz * 1.2)
    ctx.fillStyle = '#e6d39e'; ctx.fillRect(-sz, -1.5 * u, sz * 2, 3 * u)
    }
    ctx.restore()
    if (ticking) {
      const sx = Math.cos(a1) * R, sy = Math.sin(a1) * R
      ctx.fillStyle = '#fff2b0'; ctx.beginPath(); ctx.arc(sx, sy, (3.2 + 1.6 * Math.sin(now * 25)) * u, 0, 7); ctx.fill()
      ctx.fillStyle = 'rgba(255,170,60,.8)'; for (let i = 0; i < 3; i++) { const q = now * 9 + i * 2.1; ctx.beginPath(); ctx.arc(sx + Math.cos(q) * 6 * u, sy + Math.sin(q) * 6 * u - 3 * u, 1.6 * u, 0, 7); ctx.fill() }
    }
    if (ticking || T.charge > 0) {
      ctx.font = `700 ${Math.round(15 * u)}px "Barlow Condensed", Arial Narrow, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      const ty = -R - 12 * u, w = 26 * u
      ctx.fillStyle = rgba(PAL.tagBack, .88); ctx.fillRect(-w / 2, ty - 9 * u, w, 18 * u)
      ctx.fillStyle = ticking ? (hurry ? `rgba(255,${120 + 110 * flash | 0},80,1)` : '#f6d9a0') : '#b8b4a2'; ctx.fillText(String(left), 0, ty + 1)
      ctx.textBaseline = 'alphabetic'
    }
    if (blocked) {
      const p = 0.5 + 0.5 * Math.sin(now * 5), G = STATS.targets.guard * k
      ctx.strokeStyle = `rgba(214,70,50,${0.35 + 0.35 * p})`; ctx.lineWidth = 2.5 * u; ctx.setLineDash([9 * u, 7 * u]); ctx.beginPath(); ctx.arc(0, 0, G, 0, 7); ctx.stroke(); ctx.setLineDash([])
      ctx.strokeStyle = '#e04a34'; ctx.lineWidth = 4 * u; const x = 9 * u
      ctx.beginPath(); ctx.moveTo(-x, -x); ctx.lineTo(x, x); ctx.moveTo(x, -x); ctx.lineTo(-x, x); ctx.stroke()
    }
    ctx.restore()
  }
  /** The light rig: a big smooth lens ring on a turntable, a tall can beside it and a cable between. It
   *  turns toward where it will sweep and glows as it charges; a scorched heap once it's gone. */
  private drawRig(T: NonNullable<ReturnType<NonNullable<Sim['mission']['targets']>>>[number]) {
    const ctx = this.ctx, sim = this.sim!, b = sim.mission.beam?.(sim)
    ctx.save(); ctx.translate(T.x, T.y); ctx.scale(1.5, 1.5)
    if (T.dead) {
      ctx.fillStyle = 'rgba(30,26,20,.75)'; ctx.beginPath(); ctx.ellipse(0, 4, 40, 26, 0.2, 0, 7); ctx.fill()
      ctx.strokeStyle = '#4a4538'; ctx.lineWidth = 7; ctx.beginPath(); ctx.ellipse(0, 0, 22, 14, 0.5, 0.4, 5.2); ctx.stroke()
      ctx.restore(); return
    }
    const glow = b?.phase === 'wind' ? b.k : b?.phase === 'fire' ? 1 : 0, a = b && b.phase !== 'idle' ? b.a : 0
    ctx.fillStyle = 'rgba(40,34,20,.3)'; ctx.beginPath(); ctx.ellipse(2, 8, 42, 24, 0, 0, 7); ctx.fill()
    // the can (battery) and its cable
    ctx.fillStyle = '#7a7a72'; ctx.strokeStyle = 'rgba(30,30,24,.8)'; ctx.lineWidth = 1.2; ctx.fillRect(-46, -10, 16, 30); ctx.strokeRect(-46, -10, 16, 30)
    ctx.fillStyle = '#b8b2a0'; ctx.beginPath(); ctx.ellipse(-38, -10, 8, 4, 0, 0, 7); ctx.fill(); ctx.stroke()
    ctx.strokeStyle = '#2e2a22'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-30, 6); ctx.quadraticCurveTo(-20, 18, -10, 6); ctx.stroke()
    // turntable
    ctx.fillStyle = '#5f5c50'; ctx.beginPath(); ctx.ellipse(0, 6, 22, 12, 0, 0, 7); ctx.fill(); ctx.stroke()
    // the lens ring, turning with the aim: seen edge-on it narrows
    ctx.translate(0, -6); const face = Math.abs(Math.cos(a)) * 0.75 + 0.25
    ctx.strokeStyle = '#d9d2b4'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(0, 0, 24 * face, 24, 0, 0, 7); ctx.stroke()
    ctx.strokeStyle = 'rgba(40,36,26,.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(0, 0, 27 * face, 27, 0, 0, 7); ctx.stroke()
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 22); g.addColorStop(0, `rgba(255,248,210,${0.25 + 0.7 * glow})`); g.addColorStop(1, `rgba(255,200,90,${0.1 + 0.5 * glow})`)
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 21 * face, 21, 0, 0, 7); ctx.fill()
    ctx.restore()
    ctx.font = '600 11px "Barlow Condensed", Arial Narrow, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = rgba(PAL.tagBack, .85)
    const label = T.name.toUpperCase(), w = ctx.measureText(label).width + 8
    ctx.fillRect(T.x - w / 2, T.y + 44, w, 13); ctx.fillStyle = PAL.tagText; ctx.fillText(label, T.x, T.y + 54)
    if (T.hp < T.maxHp || T.charge > 0) {
      const f = Math.max(0, T.hp / T.maxHp); ctx.fillStyle = 'rgba(20,20,20,.6)'; ctx.fillRect(T.x - 24, T.y - 66, 48, 5); ctx.fillStyle = THEME.colors.alert; ctx.fillRect(T.x - 24, T.y - 66, 48 * f, 5)
    }
  }
  /** The sector grid, faint, with every sector a khaki squad is ordered into tinted: red for Attack, blue for Defend. */
  private drawSectors(selSet: Set<Squad>) {
    const sim = this.sim!, ctx = this.ctx, g = sim.grid, sc = this.view.sc
    const tint = new Map<string, { s: Sector; atk: boolean; sel: boolean }>()
    for (const sq of sim.squads) {
      const o = sq.order; if (sq.side !== 'khaki' || sq.role === 'ally' || !o.sector || !sq.members.some(m => m.alive)) continue
      if (o.sector.spot) { this.drawSpot(o.sector.spot, selSet.has(sq) ? 0.85 : 0.45); continue }
      const k = sectorName(o.sector) + '/' + (o.sector.part ?? ''), t = tint.get(k), atk = o.goal === 'attack'
      tint.set(k, { s: o.sector, atk: atk || !!t?.atk, sel: selSet.has(sq) || !!t?.sel })
    }
    for (const t of tint.values()) {
      // a sector split by a cliff: only the ordered side is shaded, the box outline goes faint
      const r = sectorRect(g, t.s), col = t.atk ? '226,122,59' : '80,150,225', half = t.s.part != null
      ctx.fillStyle = `rgba(${col},${t.sel ? 0.16 : 0.09})`; for (const q of sim.secRects(t.s)) ctx.fillRect(q.x, q.y, q.w, q.h)
      ctx.strokeStyle = `rgba(${col},${(t.sel ? 0.85 : 0.45) * (half ? 0.45 : 1)})`; ctx.lineWidth = (t.sel ? 2 : 1.4) / sc; ctx.strokeRect(r.x + 1 / sc, r.y + 1 / sc, r.w - 2 / sc, r.h - 2 / sc)
    }
    ctx.strokeStyle = this.light && darkGround(this.light) ? 'rgba(235,228,207,.2)' : 'rgba(40,34,20,.28)'; ctx.lineWidth = 1 / sc; ctx.setLineDash([6 / sc, 5 / sc]); ctx.beginPath()
    // only the part of each line on screen: a dashed line is drawn dash by dash, and zoomed in on a big map
    // most of it is off screen
    const { ox, oy, cw, ch } = this.view, x0 = Math.max(0, -ox / sc - 8), y0 = Math.max(0, -oy / sc - 8), x1 = Math.min(sim.W, (cw - ox) / sc + 8), y1 = Math.min(sim.H, (ch - oy) / sc + 8)
    // start each line on a whole dash period so the dashes stay put while the view moves
    const per = 11 / sc, a0 = (v: number) => Math.floor(v / per) * per
    for (let i = 1; i < g.cols; i++) if (g.xs[i] >= x0 && g.xs[i] <= x1) { ctx.moveTo(g.xs[i], a0(y0)); ctx.lineTo(g.xs[i], y1) }
    for (let j = 1; j < g.rows; j++) if (g.ys[j] >= y0 && g.ys[j] <= y1) { ctx.moveTo(a0(x0), g.ys[j]); ctx.lineTo(x1, g.ys[j]) }
    ctx.stroke(); ctx.setLineDash([])
  }
  /** A spot order's circle: where they go, how far they may roam from it, the way they face. */
  private drawSpot(sp: { x: number; y: number; r: number; face: number }, a: number) {
    const ctx = this.ctx, sc = this.view.sc, col = '226,122,59'
    ctx.save()
    ctx.fillStyle = `rgba(${col},${a * 0.16})`; ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.r, 0, 7); ctx.fill()
    ctx.strokeStyle = `rgba(${col},${a})`; ctx.lineWidth = 1.6 / sc; ctx.setLineDash([7 / sc, 5 / sc]); ctx.stroke(); ctx.setLineDash([])
    this.drawFacing(sp.x, sp.y, sp.r, sp.face, `rgba(${col},${Math.min(1, a + 0.1)})`)
    ctx.fillStyle = `rgba(${col},${Math.min(1, a + 0.1)})`; ctx.beginPath(); ctx.arc(sp.x, sp.y, 3.2 / sc, 0, 7); ctx.fill()
    ctx.restore()
  }
  /** An arrow from the spot to the circle's edge, pointing the way they face. */
  private drawFacing(x: number, y: number, r: number, face: number, col: string) {
    const ctx = this.ctx, sc = this.view.sc, ex = x + Math.cos(face) * r, ey = y + Math.sin(face) * r, h = 9 / sc
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 2 / sc
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex - Math.cos(face - 0.5) * h, ey - Math.sin(face - 0.5) * h); ctx.lineTo(ex - Math.cos(face + 0.5) * h, ey - Math.sin(face + 0.5) * h); ctx.closePath(); ctx.fill()
  }
  /** Area select: one soft blue-gray blob for the whole painted trail (orders are manila, so it never reads as one). */
  private drawSweep() {
    const a = this.sweepAim; if (!a || !a.pts.length) return
    const ctx = this.ctx, sc = this.view.sc
    ctx.save()
    ctx.beginPath(); for (const p of a.pts) { ctx.moveTo(p.x + a.r, p.y); ctx.arc(p.x, p.y, a.r, 0, 7) }
    ctx.fillStyle = rgba(PAL.ghost, .24); ctx.fill('nonzero')
    // outline only the outer edge: walk each circle and draw the bits that no other circle covers
    ctx.strokeStyle = 'rgba(200,220,235,.9)'; ctx.lineWidth = 2 / sc; ctx.beginPath()
    const N = 48, r2 = (a.r - 0.5 / sc) ** 2
    for (const p of a.pts) {
      let pen = false
      for (let i = 0; i <= N; i++) {
        const t = (i / N) * Math.PI * 2, x = p.x + Math.cos(t) * a.r, y = p.y + Math.sin(t) * a.r
        const hid = a.pts.some(q => q !== p && (x - q.x) ** 2 + (y - q.y) ** 2 < r2)
        if (hid) pen = false; else if (pen) ctx.lineTo(x, y); else { ctx.moveTo(x, y); pen = true }
      }
    }
    ctx.stroke()
    ctx.restore()
  }
  /** While the player presses and drags to give a spot order: the circle and the facing arrow. */
  private drawSpotAim() {
    const a = this.spotAim; if (!a) return
    const ctx = this.ctx, sc = this.view.sc
    ctx.save()
    ctx.fillStyle = 'rgba(244,232,196,.14)'; ctx.beginPath(); ctx.arc(a.from.x, a.from.y, a.r, 0, 7); ctx.fill()
    ctx.strokeStyle = 'rgba(244,232,196,.95)'; ctx.lineWidth = 2 / sc; ctx.stroke()
    if (a.face != null) this.drawFacing(a.from.x, a.from.y, a.r, a.face, 'rgba(244,232,196,.95)')
    ctx.fillStyle = 'rgba(244,232,196,.95)'; ctx.beginPath(); ctx.arc(a.from.x, a.from.y, 3.5 / sc, 0, 7); ctx.fill()
    ctx.restore()
  }
  private drawPoint(pt: Sim['points'][number]) {
    const ctx = this.ctx, own = pt.owner, col = own === 'khaki' ? PAL.khaki : own === 'olive' ? PAL.olive : '#bdb39a'
    ctx.save()
    ctx.fillStyle = own === 'khaki' ? `rgba(${rgbOf(PAL.khaki)},.13)` : own === 'olive' ? `rgba(${rgbOf(PAL.heldFill)},.13)` : 'rgba(230,220,190,.1)'
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, 7); ctx.fill()
    ctx.setLineDash([6, 6]); ctx.strokeStyle = col; ctx.globalAlpha = pt.base ? 0.45 : 0.8; ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1
    if (pt.k && pt.o) { ctx.strokeStyle = `rgba(${rgbOf(THEME.colors.alert)},${0.5 + 0.4 * Math.sin(this.sim!.t * 6)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r + 4, 0, 7); ctx.stroke() }
    ctx.restore()
  }
  /** rings: the sight and weapon-range circles, only when ONE squad is picked (a swept group or All would fill the map with them) */
  private drawOrder(sq: Squad, sel: boolean, rings = true) {
    const ctx = this.ctx, al = sq.members.filter(m => m.alive); if (!al.length) return
    const o = sq.order, c = centroid(al), col = sel ? 'rgba(244,232,196,.95)' : 'rgba(244,232,196,.45)'
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = sel ? 1.8 : 1.2
    if (!o.initial && Math.hypot(o.x - c.x, o.y - c.y) > 30 && !sq.arrived) { ctx.setLineDash([5, 6]); ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(o.x, o.y); ctx.stroke(); ctx.setLineDash([]) }
    if (sel) {
      ctx.strokeStyle = 'rgba(244,232,196,.25)'; ctx.lineWidth = 1
      for (const m of al) if (m.path) { ctx.beginPath(); ctx.moveTo(m.x, m.y); for (let i = m.pi; i < m.path.length; i++) ctx.lineTo(m.path[i].x, m.path[i].y); ctx.stroke() }
      if (!rings) return
      const sight = this.sim!.sightOf(al[0]), range = Math.max(...al.map(m => this.sim!.rangeOf(m))), sc = this.view.sc
      ctx.strokeStyle = 'rgba(159,183,201,.55)'; ctx.lineWidth = 1.5 / sc; ctx.setLineDash([6 / sc, 5 / sc]); ctx.beginPath(); ctx.arc(c.x, c.y, sight, 0, 7); ctx.stroke(); ctx.setLineDash([])
      ctx.strokeStyle = 'rgba(244,232,196,.35)'; ctx.beginPath(); ctx.arc(c.x, c.y, range, 0, 7); ctx.stroke()
    }
  }
  /** Tags over your squads (see src/ui/map-tags.ts). On screen: a tag that keeps clear of every soldier and other tag.
   *  Off screen: only a small letter chip on the edge, notched toward the squad. */
  private drawTags(selSet: Set<Squad>, fs: number) {
    const sim = this.sim!, ctx = this.ctx, v = this.view, fig = this.figMode, h = 18
    const vx = Math.max(v.ox, 0), vy = Math.max(v.oy, 0)
    const view: Box = { x: vx, y: vy, w: Math.min(v.ox + sim.W * v.sc, v.cw) - vx, h: Math.min(v.oy + sim.H * v.sc, v.ch) - vy }
    // every soldier and vehicle on screen, as a box a tag must not sit on
    const men: Box[] = []
    for (const u of sim.units) {
      if (!u.alive) continue; const p = this.w2s(u.x, u.y)
      if (p.x < view.x - 30 || p.y < view.y - 30 || p.x > view.x + view.w + 30 || p.y > view.y + view.h + 30) continue
      if (u.side === 'olive' && !sim.visK.has(u)) continue
      const r = fig ? (u.armored ? 20 * this.TS : 7 * this.FS) * v.sc : u.armored ? 13 : 8, up = fig ? (u.armored ? 22 * this.TS : 31 * this.FS) * v.sc : r
      men.push({ x: p.x - r, y: p.y - up, w: 2 * r, h: up + (fig ? 4 : r) })
    }
    const squads = sim.squads.filter(sq => sq.side === 'khaki' && (sq.role !== 'ally' || sq.cutOff) && sq.members.some(m => m.alive))
    const al = squads.map(sq => sq.members.filter(m => m.alive))
    ctx.font = `400 ${fs}px "Saira Stencil One", Impact, sans-serif`
    const chipW = Math.max(20, ...squads.map(sq => Math.max(16, Math.ceil(ctx.measureText(sq.key).width) + 6) + h - 2))
    // what the mission wants taken or blown up: while it is off screen, a red chip on the edge points the way
    // and so does what a squad is asking for, wearing that power's icon
    const rq = sim.request
    const goals: { x: number; y: number; take: boolean; k?: string }[] = [...(rq ? [{ x: rq.x, y: rq.y, take: false, k: rq.k }] : []), ...(sim.mission.targets?.(sim) ?? []).filter(t => !t.dead).map(t => ({ x: t.x, y: t.y, take: false })), ...sim.points.filter(p => p.owner !== 'khaki' && !p.base).map(p => ({ x: p.x, y: p.y, take: true }))]
    const marks = edgeMarks([...al.map(a => centroid(a)), ...goals].map(c => this.w2s(c.x, c.y)), view, h, 3, chipW)
    if (this.keepClear) clearOf(marks, this.keepClear, view, h, 3, chipW)
    this.goalRects = []
    const notch = (mk: EdgeMark, cw: number) => {
      const ca = Math.cos(mk.ang), sa = Math.sin(mk.ang), nb = Math.abs(ca) * cw / 2 + Math.abs(sa) * h / 2 - 1, tip = nb + 7
      ctx.beginPath(); ctx.moveTo(mk.x + ca * tip, mk.y + sa * tip); ctx.lineTo(mk.x + ca * nb - sa * 5, mk.y + sa * nb + ca * 5); ctx.lineTo(mk.x + ca * nb + sa * 5, mk.y + sa * nb - ca * 5); ctx.fill()
    }
    goals.forEach((g, i) => {
      const mk = marks[al.length + i]; if (!mk) return
      const x = mk.x, y = mk.y
      ctx.fillStyle = g.k ? THEME.colors.alert : GOAL_RED; notch(mk, h); rr(ctx, x - h / 2, y - h / 2, h, h, 3); ctx.fill()
      ctx.strokeStyle = ctx.fillStyle = '#f3e7c8'; ctx.lineWidth = 2; ctx.beginPath()
      // a flag to take, a cross (as on the briefing map) to blow up
      if (g.k) this.powerIcon(g.k, x, y, h - 3, '#231f12')
      else if (g.take) { ctx.moveTo(x - 3.5, y - 5.5); ctx.lineTo(x - 3.5, y + 6); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - 3, y - 5.5); ctx.lineTo(x + 5, y - 2.5); ctx.lineTo(x - 3, y + 0.5); ctx.fill() }
      else { ctx.moveTo(x - 4, y - 4); ctx.lineTo(x + 4, y + 4); ctx.moveTo(x + 4, y - 4); ctx.lineTo(x - 4, y + 4); ctx.stroke() }
      this.goalRects.push({ gx: g.x, gy: g.y, x: x - h / 2, y: y - h / 2, w: h, h })
    })
    const lead = (x: number, y0: number, y1: number) => { ctx.strokeStyle = 'rgba(24,26,19,.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke() }
    squads.forEach((sq, i) => {
      const s = selSet.has(sq), [st, scol, heat] = this.squadStatus(sq), mk = marks[i]
      // the badge holds the squad's name (Rifles 1); a chip on the edge has room only for its unit's icon and number
      const own = sq.role === 'rifle' || sq.role === 'special', icon = !!mk && own, label = !mk ? sq.name : own ? sq.key.slice(1) : sq.key
      ctx.font = `400 ${fs}px "Saira Stencil One", Impact, sans-serif`; const kw = Math.max(16, Math.ceil(ctx.measureText(label).width) + 6) + (icon ? h - 6 : 0)
      const words = !mk && (tagShowsWords(this.tagStyle, s) || (this.tagStyle === 'picked' && !!sq.status)), alarm = !words && badgeAlarm(heat)
      const badge = (x: number, y: number) => {
        ctx.fillStyle = sq.role === 'ally' ? LOOK.ally.col : s ? PAL.khaki : alarm ? THEME.colors.alert : sq.role === 'special' ? '#4a4a2c' : '#3a3e30'; rr(ctx, x + 2, y - h / 2 + 2, kw, h - 4, 2); ctx.fill()
        ctx.textBaseline = 'middle'; ctx.textAlign = 'center'
        ctx.font = `400 ${fs}px "Saira Stencil One", Impact, sans-serif`; ctx.fillStyle = sq.role === 'ally' ? '#f3e7c8' : s || alarm ? '#231f12' : PAL.khaki; ctx.fillText(label, x + 2 + (icon ? (kw + h - 6) / 2 : kw / 2), y + 1)
        if (icon) { ctx.save(); ctx.translate(x + 2 + h / 2 - 1, y); F.setCtx(ctx); F.glyph(sq.members[0].kind, -Math.PI / 2, -Math.PI / 2, F.BASE_PAL.khaki, 'khaki', (h - 7) / 1.7, 1, false); ctx.restore() }
      }
      if (mk) {
        // off screen: a letter chip on the edge with a notch pointing the way to the squad
        const cw = kw + 4, x = mk.x - cw / 2, y = mk.y
        ctx.fillStyle = 'rgba(24,26,19,.9)'; notch(mk, cw)
        rr(ctx, x, y - h / 2, cw, h, 3); ctx.fill(); if (s) { ctx.strokeStyle = PAL.khaki; ctx.lineWidth = 1.5; ctx.stroke() }
        badge(x, y); this.tagRects.push({ sq, x, y: y - h / 2, w: cw, h, edge: true }); return
      }
      const a = al[i], c = centroid(a); let top = a[0], bot = a[0]; for (const m of a) { if (m.y < top.y) top = m; if (m.y > bot.y) bot = m }
      const pt = this.w2s(c.x, top.y), pb = this.w2s(c.x, bot.y)
      const headroom = fig ? (top.armored ? 22 * this.TS : 31 * this.FS) * v.sc + 8 : 21, foot = fig ? (bot.armored ? 14 * this.TS * v.sc : 6) + 12 : 16
      ctx.font = `600 ${fs}px "Barlow Condensed", Arial Narrow, sans-serif`
      const w = words ? kw + 2 + 6 + ctx.measureText(st).width + 22 : kw + 4
      const x = clamp(pt.x - w / 2, view.x + 4, view.x + view.w - w - 4)
      const at = (cy: number): Box => ({ x, y: clamp(cy, view.y + h / 2 + 2, view.y + view.h - h / 2 - 2) - h / 2, w, h })
      // above the men, below them, then further up, whichever covers nobody
      const spots = [at(pt.y - headroom), at(pb.y + foot), ...[1, 2, 3, 4].flatMap(k => [at(pt.y - headroom - k * (h + 3)), at(pb.y + foot + k * (h + 3))])]
      const box = placeTag(spots, men, this.requestPlate ? [...this.tagRects, this.requestPlate] : this.tagRects), y = box.y + h / 2, below = box.y > pb.y
      ctx.fillStyle = 'rgba(24,26,19,.9)'; rr(ctx, x, box.y, w, h, 3); ctx.fill()
      if (s) { ctx.strokeStyle = PAL.khaki; ctx.lineWidth = 1.5; ctx.stroke() }
      badge(x, y)
      const lx = clamp(pt.x, x + 3, x + w - 3)
      if (below) lead(lx, box.y, pb.y + (fig ? 4 : 8)); else lead(lx, box.y + h, pt.y - (fig ? (top.armored ? 18 * this.TS : 27 * this.FS) * v.sc : 8))
      this.tagRects.push({ sq, ...box })
      if (!words) return
      ctx.font = `600 ${fs}px "Barlow Condensed", Arial Narrow, sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
      ctx.fillStyle = scol; ctx.fillText(st, x + kw + 8, y + 1)
      const ex = x + w - 11
      if (a.some(m => sim.visO.has(m))) { ctx.strokeStyle = THEME.colors.alert; ctx.fillStyle = THEME.colors.alert; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(ex, y, 6, 3.6, 0, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(ex, y, 1.8, 0, 7); ctx.fill() }
      else { ctx.strokeStyle = '#7f7a66'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(ex - 6, y - 1); ctx.quadraticCurveTo(ex, y + 4, ex + 6, y - 1); ctx.stroke() }
    })
  }
  /** The squad's map tag: what it is doing right now, coloured by how hot it is. */
  private squadStatus(sq: Squad): [string, string, Heat] {
    if (sq.status) { const h: Heat = /HALTED/.test(sq.status) ? 'hot' : 'calm'; return [sq.status, h === 'hot' ? THEME.colors.alert : /WAITING/.test(sq.status) ? '#f3e3a6' : '#ebe4cf', h] }
    const sim = this.sim!, a = sim.activity(sq), h = heatOf(a)
    const t = ACT_LABEL[a].toUpperCase()
    const col = h === 'hot' ? THEME.colors.alert : h === 'busy' ? '#f3e3a6' : a === 'cover' ? '#9fb7c9' : a === 'waiting' ? '#a29c86' : '#ebe4cf'
    return [t, col, h]
  }
  /** The pulse round whatever a first-time tip is about, the same size at every zoom. */
  private teachRing(x: number, y: number, r: number) {
    const p = 0.5 + 0.5 * Math.sin(performance.now() / 160), ctx = this.ctx
    ctx.strokeStyle = rgba(THEME.colors.alert, 1 - 0.55 * p); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r + 5 * p, 0, 7); ctx.stroke()
  }
  /** A crate the enemy left behind (sim/pickups.ts), lying on the ground. */
  private drawPickup(c: Pickup) {
    const ctx = this.ctx
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(Math.sin(c.x * 3 + c.y) * 0.3)
    ctx.fillStyle = 'rgba(40,30,10,.35)'; ctx.fillRect(-7, -4, 17, 13)
    ctx.fillStyle = POWERS.supply.crate ?? '#8a6a3a'; ctx.fillRect(-8, -6, 16, 12); ctx.strokeStyle = '#5a4322'; ctx.lineWidth = 1; ctx.strokeRect(-8, -6, 16, 12)
    ctx.fillStyle = '#ece4cc'
    if (c.k === 'cp') star5(ctx, 0, 0, 5.2); else { ctx.fillRect(-1.5, -4.5, 3, 9); ctx.fillRect(-4.5, -1.5, 9, 3) }
    ctx.restore()
  }
  /** Its mark, the same size at every zoom: a plus (health) or a star (command points) over the crate, in a ring that runs down with the time left. */
  private drawPickupMarks() {
    const ctx = this.ctx, sim = this.sim!, v = this.view
    for (const c of sim.pickups) {
      const p = this.w2s(c.x, c.y), left = c.until - sim.t, y = p.y - 13 - 7 * v.sc
      if (p.x < -20 || y < -20 || p.x > v.cw + 20 || y > v.ch + 20) continue
      ctx.globalAlpha = left < 6 ? 0.65 + 0.35 * Math.sin(sim.t * 9) : 1
      ctx.fillStyle = 'rgba(24,26,19,.85)'; ctx.beginPath(); ctx.arc(p.x, y, 11, 0, 7); ctx.fill()
      ctx.beginPath(); ctx.moveTo(p.x - 4, y + 10); ctx.lineTo(p.x + 4, y + 10); ctx.lineTo(p.x, y + 15); ctx.closePath(); ctx.fill()
      ctx.strokeStyle = PICKUP[c.k]; ctx.lineWidth = 2.5; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.arc(p.x, y, 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(left / (c.until - c.t0), 0, 1)); ctx.stroke(); ctx.lineCap = 'round'
      ctx.fillStyle = PICKUP[c.k]
      if (c.k === 'cp') star5(ctx, p.x, y, 6.5); else { ctx.fillRect(p.x - 1.5, y - 5, 3, 10); ctx.fillRect(p.x - 5, y - 1.5, 10, 3) }
      ctx.globalAlpha = 1
      if (this.teach === 'crate') this.teachRing(p.x, y, 15)
    }
  }
  /** What a squad is asking for, marked on the map like an objective: a ring on the spot and a name plate over it with
   *  the icon of the power it wants, and a bar that runs down with the time left. Only a marker: nothing to tap. */
  private drawRequest() {
    const q = this.sim!.request, box = this.requestPlate; if (!q || !box) return
    const ctx = this.ctx, p = this.w2s(q.x, q.y), { w, h } = box
    const left = clamp((q.until - this.sim!.t) / (q.until - q.t0), 0, 1), col = THEME.colors.alert
    const below = box.y > p.y
    ctx.lineCap = 'round'; if (this.teach === 'request') this.teachRing(p.x, p.y, 18)
    for (const [c, lw] of [['rgba(24,26,19,.7)', 5], [col, 2.5]] as const) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(p.x, p.y, 12, 0, 7); ctx.moveTo(p.x, p.y + (below ? 12 : -12)); ctx.lineTo(p.x, below ? box.y : box.y + h); ctx.stroke() }
    ctx.fillStyle = rgba(PAL.tagBack, .85); rr(ctx, box.x, box.y, w, h, 3); ctx.fill()
    ctx.fillStyle = col; rr(ctx, box.x, box.y, h, h, 3); ctx.fill()
    this.powerIcon(q.k, box.x + h / 2, box.y + h / 2, 18, '#231f12')
    ctx.fillStyle = '#f3e7c8'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = this.plateFont(); ctx.fillText(this.requestWord(q.k), box.x + h + 7, box.y + h / 2)
    ctx.fillStyle = col; ctx.fillRect(box.x + h, box.y + h - 2.5, (w - h - 2) * left, 2.5)
  }
  private plateFont() { return `400 ${this.view.cw < 600 ? 12 : 15}px "Saira Stencil One", Impact, sans-serif` }
  private requestWord(k: string) { const P = POWERS[k as keyof typeof POWERS]; return (this.view.cw < 600 ? P.short : P.name).toUpperCase() }
  /** Where the request's name plate goes: over its spot, or above an objective's plate that is already there. Null: none, or off screen. */
  private placeRequest(plates: Box[]): Box | null {
    const q = this.sim!.request; if (!q) return null
    const ctx = this.ctx, v = this.view, p = this.w2s(q.x, q.y); if (p.x < 0 || p.y < 0 || p.x > v.cw || p.y > v.ch) return null
    ctx.font = this.plateFont()
    const h = 24, w = h + ctx.measureText(this.requestWord(q.k)).width + 14
    const box = { x: clamp(p.x - w / 2, 4, Math.max(4, v.cw - w - 4)), y: p.y - 24 - h, w, h }
    for (const o of plates) if (box.x < o.x + o.w && box.x + w > o.x && box.y < o.y + o.h + 3 && box.y + h + 3 > o.y) box.y = o.y - h - 4
    if (box.y < 4) box.y = p.y + 24
    return box
  }
  /** A power's button icon (data/powers.ts, a stroked 24x24 path), drawn on the map `size` px across. */
  private powerIcon(k: string, x: number, y: number, size: number, col: string) {
    const ctx = this.ctx, d = POWERS[k as keyof typeof POWERS].icon
    const I = this.iconPath?.d === d ? this.iconPath : (this.iconPath = { d, path: new Path2D(d) })
    ctx.save(); ctx.translate(x - size / 2, y - size / 2); ctx.scale(size / 24, size / 24); ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke(I.path); ctx.restore()
  }
  private drawOverlay(sel: SelState, armed: string | null, calling = false) {
    const sim = this.sim!, ctx = this.ctx, v = this.view, narrow = v.cw < 600, fs = narrow ? 11 : 12
    const selSet = new Set(sel.squads)
    ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0); ctx.lineCap = 'round'
    for (const sq of sim.squads) {
      if (sq.side !== 'khaki' || sq.role === 'ally' || !sq.members.some(m => m.alive)) continue; const o = sq.order; if (o.initial) continue
      const s = selSet.has(sq), p = this.w2s(o.x, o.y), col = s ? 'rgba(244,232,196,.95)' : 'rgba(244,232,196,.5)'
      ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 2; ICON[o.type](ctx, p.x, p.y)
      ctx.font = `600 ${fs}px "Barlow Condensed", Arial Narrow, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'top'
      const label = sq.name
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(20,22,16,.7)'; ctx.strokeText(label, p.x, p.y + 12); ctx.fillText(label, p.x, p.y + 12)
    }
    const flashAge = this.orderFlash ? sim.t - this.orderFlash.t0 : -1
    if (this.orderFlash && flashAge >= 0 && flashAge < 0.6) { const f = flashAge / 0.6, p = this.w2s(this.orderFlash.x, this.orderFlash.y); ctx.strokeStyle = `rgba(244,232,196,${1 - f})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, 8 + f * 26, 0, 7); ctx.stroke() }
    // more than one command post: each post's name tag is a button that sets where reinforcements arrive;
    // the post they come in at wears a lit edge and a pointer (posts with no tag of their own, like a convoy, get one)
    this.postTags = []
    const cps = calling ? sim.commandPosts() : [], pick = calling ? sim.arrivalPost() : null
    const postTag = (id: string, x: number, y: number, w: number) => {
      this.postTags.push({ id, x: x - w / 2, y: y - 12, w, h: 24 })
      if (this.teach === 'posts') {
        const p = 0.5 + 0.5 * Math.sin(performance.now() / 160), g = 3 + 5 * p
        ctx.strokeStyle = rgba(THEME.colors.alert, 1 - 0.55 * p); ctx.lineWidth = 3; rr(ctx, x - w / 2 - g, y - 12 - g, w + 2 * g, 24 + 2 * g, 5); ctx.stroke()
      }
      if (!pick || pick.id !== id) return
      const a = 0.65 + 0.35 * Math.sin(performance.now() / 220)
      ctx.strokeStyle = `rgba(244,232,196,${a})`; ctx.lineWidth = 2; rr(ctx, x - w / 2 - 2, y - 14, w + 4, 28, 4); ctx.stroke()
      ctx.fillStyle = `rgba(244,232,196,${a})`; ctx.beginPath(); ctx.moveTo(x, y - 16); ctx.lineTo(x - 7, y - 26); ctx.lineTo(x + 7, y - 26); ctx.closePath(); ctx.fill()
    }
    const plates: Box[] = []
    for (const pt of sim.points) {
      const own = pt.owner, col = own === 'khaki' ? PAL.khaki : own === 'olive' ? PAL.heldText : '#c9bfa4'
      const q = this.w2s(pt.x, pt.y - pt.r), x = q.x, y = q.y - 14
      ctx.font = `400 ${narrow ? 12 : 15}px "Saira Stencil One", Impact, sans-serif`
      const lbl = (pt.owner === 'khaki' || pt.base ? ut('map.post', { name: pt.name }) : pt.name).toUpperCase(), tw = ctx.measureText(lbl).width
      ctx.fillStyle = rgba(PAL.tagBack, .85); rr(ctx, x - tw / 2 - 26, y - 12, tw + 36, 24, 3); ctx.fill(); plates.push({ x: x - tw / 2 - 26, y: y - 12, w: tw + 36, h: 24 })
      ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(lbl, x - tw / 2 + 2, y + 1)
      const cx = x - tw / 2 - 13, f = (pt.prog + 100) / 200
      ctx.strokeStyle = 'rgba(255,255,255,.15)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, y, 6, 0, 7); ctx.stroke()
      ctx.strokeStyle = PAL.khaki; ctx.beginPath(); ctx.arc(cx, y, 6, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); ctx.stroke()
      if (cps.some(c => c.id === pt.id)) postTag(pt.id, x - 8, y, tw + 36)
    }
    for (const c of cps) if (!sim.points.some(pt => pt.id === c.id)) {
      const q = this.w2s(c.x, c.y), x = q.x, y = q.y - 34
      ctx.font = `400 ${narrow ? 12 : 15}px "Saira Stencil One", Impact, sans-serif`
      const lbl = (c.id === 'convoy' ? c.name : ut('map.post', { name: c.name })).toUpperCase(), tw = ctx.measureText(lbl).width
      ctx.fillStyle = rgba(PAL.tagBack, .85); rr(ctx, x - tw / 2 - 10, y - 12, tw + 20, 24, 3); ctx.fill()
      ctx.fillStyle = PAL.khaki; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(lbl, x, y + 1)
      postTag(c.id, x, y, tw + 20)
    }
    // sector names along the top and left edges of what's on screen
    { const g = sim.grid; ctx.font = `600 ${fs}px "IBM Plex Mono", monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      const top = Math.max(v.oy, 0) + 10, left = Math.max(v.ox, 0) + 10
      const pill = (t: string, x: number, y: number) => { ctx.fillStyle = 'rgba(20,22,16,.72)'; rr(ctx, x - 8, y - 8, 16, 16, 2); ctx.fill(); ctx.fillStyle = '#e6d39e'; ctx.fillText(t, x, y + 0.5) }
      // each column's letter near its left edge, each row's number near its top, kept on screen
      for (let i = 0; i < g.cols; i++) { const x0 = v.ox + g.xs[i] * v.sc, x1 = v.ox + g.xs[i + 1] * v.sc, x = clamp(x0 + 14, left + 20, x1 - 14); if (x1 - 14 > left + 20 && x < v.cw - 14) pill(String.fromCharCode(65 + i), x, top) }
      for (let j = 0; j < g.rows; j++) { const y0 = v.oy + g.ys[j] * v.sc, y1 = v.oy + g.ys[j + 1] * v.sc, y = clamp(y0 + 14, top + 20, y1 - 14); if (y1 - 14 > top + 20 && y < v.ch - 14) pill(String(j + 1), left, y) } }
    this.tagRects = []; this.goalRects = []
    this.requestPlate = this.placeRequest(plates)
    if (this.tagStyle !== 'off') this.drawTags(selSet, fs)
    this.drawPickupMarks()
    this.drawRequest()
    if (this.teach === 'allies') for (const sq of sim.squads) {
      const al = sq.role === 'ally' ? sq.members.filter(m => m.alive) : []; if (!al.length) continue
      const c = centroid(al), p = this.w2s(c.x, c.y); this.teachRing(p.x, p.y, Math.max(20, 26 * this.view.sc))
    }
    ctx.font = `700 ${fs}px "Barlow Condensed", Arial Narrow, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    for (const co of this.callouts) {
      const age = sim.t - co.t0; if (age > 2.4 || age < 0) continue
      const p = this.w2s(co.x, co.y), a = age < 1.6 ? 1 : 1 - (age - 1.6) / 0.8, yy = p.y - 16 - age * 10
      ctx.globalAlpha = a; ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(20,22,16,.85)'; ctx.strokeText(co.text, p.x, yy); ctx.fillStyle = co.col; ctx.fillText(co.text, p.x, yy); ctx.globalAlpha = 1
    }
    this.callouts = this.callouts.filter(c => sim.t - c.t0 < 2.4)
    const at = this.aim ? this.aim.from : armed ? this.mouse : null
    if (armed && at) { const p = this.w2s(at.x, at.y); ctx.strokeStyle = THEME.colors.alert; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, 14, 0, 7); ctx.moveTo(p.x - 20, p.y); ctx.lineTo(p.x + 20, p.y); ctx.moveTo(p.x, p.y - 20); ctx.lineTo(p.x, p.y + 20); ctx.stroke() }
    // an air power is armed: show the reach of every flak gun still shooting, in red
    if (armed && armed !== 'arty' && armed !== 'smoke') for (const f of sim.flaks) if (flakLive(sim, f)) {
      const p = this.w2s(f.x, f.y), rad = f.reach * this.view.sc
      ctx.fillStyle = 'rgba(200,50,40,.10)'; ctx.strokeStyle = 'rgba(200,50,40,.85)'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, 7); ctx.fill(); ctx.stroke(); ctx.setLineDash([])
      ctx.fillStyle = 'rgba(200,50,40,.95)'; ctx.font = '700 13px "Barlow Condensed", Arial Narrow, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(ut('map.flak').toUpperCase(), p.x, p.y - rad + 16); ctx.textAlign = 'left'
    }
    const circle = armed === 'napalm' ? (POWER_STYLES.napalm?.as === 'emp' ? POWER_STYLES.napalm.radius : undefined) : armed === 'heli' ? POWER_STYLES.heli?.range : armed === 'smoke' && POWER_STYLES.smoke ? STATS.powers.smoke.radius : armed === 'uav' && POWER_STYLES.uav ? STATS.powers.uav.radius : undefined
    if (circle && at) { const p = this.w2s(at.x, at.y); ctx.save(); ctx.fillStyle = rgba(THEME.colors.alert, .08); ctx.strokeStyle = rgba(THEME.colors.alert, .85); ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.arc(p.x, p.y, circle * this.view.sc, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore() }
    if ((armed === 'air' || (armed === 'napalm' && !circle)) && at) this.drawRunAim(armed, at, this.aim?.to)
    if (armed === 'arty' && at) this.drawArtyAim(at, this.aim?.to)
    if (armed === 'heli' && !circle && at) this.drawHeliAim(at)
  }
  /** Gunship aim: the circle they will rake, and where each heli hovers. */
  private drawHeliAim(at: { x: number; y: number }) {
    const ctx = this.ctx, sc = this.view.sc, p = this.w2s(at.x, at.y), P = STATS.powers.heli
    ctx.save(); ctx.fillStyle = 'rgba(226,122,59,.10)'; ctx.strokeStyle = rgba(THEME.colors.alert, .8); ctx.lineWidth = 2; ctx.setLineDash([5, 4])
    ctx.beginPath(); ctx.arc(p.x, p.y, P.radius * sc, 0, 7); ctx.fill(); ctx.stroke(); ctx.setLineDash([])
    ctx.fillStyle = THEME.colors.alert
    for (let i = 0; i < P.helis; i++) { const q = this.w2s(heliSpot(at, i, P.helis).x, heliSpot(at, i, P.helis).y); ctx.beginPath(); ctx.arc(q.x, q.y, 3.5, 0, 7); ctx.fill() }
    ctx.restore()
  }
  /** A gunship: its shadow on the ground, and the body, tail and spinning rotor up above it. */
  private drawHeli(h: Heli, t: number) {
    const ctx = this.ctx, P = STATS.powers.heli
    const fall = h.state === 'down' ? clamp((t - h.downAt) / P.fall, 0, 1) : 0
    const bob = h.state === 'hover' ? Math.sin(t * 2.3 + h.id) * POWERS.heli.visuals.bob! : 0, z = HELI_ALT * (1 - fall * fall) + bob
    const V = POWERS.heli.visuals, M = V.machine!, RO = V.rotor!
    // smoke from a hurt or falling heli
    if ((h.hurt || h.state === 'down') && Math.random() < 0.6) this.parts.push({ k: 'smoke', x: h.x + R(-3, 3), y: h.y - z + R(-3, 3), vx: R(-8, 8), vy: R(-14, -4), life: R(0.8, 1.5), max: 1.5, r: R(2.5, 4.5), delay: 0, gray: h.state === 'down' ? 50 : 80 })
    for (const sh of [true, false]) {
      ctx.save(); ctx.translate(h.x + (sh ? M.shadow.x : 0), h.y + (sh ? M.shadow.y : -z)); ctx.rotate(h.face + Math.PI / 2); ctx.lineWidth = M.lineWidth
      drawParts(ctx, M.parts, M.scale, { fill: POWERS.heli.heli ?? PAL.khaki, stroke: M.stroke, shadow: sh ? rgba('#281e0a', M.shadow.alpha * (0.6 + 0.4 * fall)) : undefined })
      if (!sh) {
        // rotor: a faint disc with two blades
        const spin = t * RO.spin + h.id, rr_ = RO.radius * M.scale
        ctx.fillStyle = `rgba(240,235,215,${RO.discAlpha})`; ctx.beginPath(); ctx.arc(0, 0, rr_, 0, 7); ctx.fill()
        ctx.strokeStyle = 'rgba(50,45,35,.7)'; ctx.lineWidth = RO.bladeWidth
        ctx.beginPath(); for (const a of [spin, spin + Math.PI / 2]) { ctx.moveTo(Math.cos(a) * rr_, Math.sin(a) * rr_); ctx.lineTo(-Math.cos(a) * rr_, -Math.sin(a) * rr_) } ctx.stroke()
        ctx.fillStyle = '#3a3528'; ctx.beginPath(); ctx.arc(0, 0, RO.hub, 0, 7); ctx.fill()
      }
      ctx.restore()
    }
  }
  /** Artillery aim: the ring the shells will land in. Drag out from the mark to grow or shrink it. */
  private drawArtyAim(from: { x: number; y: number }, to?: { x: number; y: number }) {
    const ctx = this.ctx, sc = this.view.sc, p = this.w2s(from.x, from.y), sp = artySpread(from, to) * sc
    const r = STATS.powers.arty.radius * sc
    ctx.save(); ctx.fillStyle = 'rgba(226,122,59,.10)'; ctx.strokeStyle = 'rgba(226,122,59,.55)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4])
    ctx.beginPath(); ctx.ellipse(p.x, p.y, sp + r, sp * 0.85 + r, 0, 0, 7); ctx.fill(); ctx.stroke() // where blasts can reach
    ctx.setLineDash([]); ctx.lineWidth = 2.5; ctx.strokeStyle = THEME.colors.alert
    ctx.beginPath(); ctx.ellipse(p.x, p.y, sp, sp * 0.85, 0, 0, 7); ctx.stroke() // where shells land
    if (to) { const q = this.w2s(to.x, to.y); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke() }
    ctx.restore()
  }
  /** Bombing-run aim: a dot where each bomb (or fire) will land and an arrow the way the plane flies. */
  private drawRunAim(k: 'air' | 'napalm', from: { x: number; y: number }, to?: { x: number; y: number }) {
    const ctx = this.ctx, sc = this.view.sc, spots = runSpots(k, from, to).map(q => this.w2s(q.x, q.y)), h = heading(from, to)
    const r = (k === 'air' ? STATS.powers.air.radius : STATS.powers.napalm.radius) * sc
    ctx.save(); ctx.strokeStyle = 'rgba(226,122,59,.9)'; ctx.fillStyle = 'rgba(226,122,59,.16)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4])
    for (const q of spots) { ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, 7); ctx.fill(); ctx.stroke() }
    ctx.setLineDash([]); ctx.lineWidth = 3; ctx.strokeStyle = THEME.colors.alert; ctx.fillStyle = THEME.colors.alert
    const a = spots[0], b = spots[spots.length - 1], tip = { x: b.x + h.x * (r + 18), y: b.y + h.y * (r + 18) }
    ctx.beginPath(); ctx.moveTo(a.x - h.x * (r + 10), a.y - h.y * (r + 10)); ctx.lineTo(tip.x, tip.y); ctx.stroke()
    const ang = Math.atan2(h.y, h.x); ctx.beginPath(); ctx.moveTo(tip.x + Math.cos(ang) * 10, tip.y + Math.sin(ang) * 10)
    ctx.lineTo(tip.x + Math.cos(ang + 2.5) * 12, tip.y + Math.sin(ang + 2.5) * 12); ctx.lineTo(tip.x + Math.cos(ang - 2.5) * 12, tip.y + Math.sin(ang - 2.5) * 12); ctx.closePath(); ctx.fill()
    ctx.restore()
  }
}

const ICON: Record<string, (c: CanvasRenderingContext2D, x: number, y: number) => void> = {
  move: (c, x, y) => { c.beginPath(); c.moveTo(x - 6, y - 4); c.lineTo(x, y + 3); c.lineTo(x + 6, y - 4); c.stroke() },
  attack: (c, x, y) => { c.beginPath(); c.arc(x, y, 7, 0, 7); c.moveTo(x - 11, y); c.lineTo(x - 3, y); c.moveTo(x + 3, y); c.lineTo(x + 11, y); c.moveTo(x, y - 11); c.lineTo(x, y - 3); c.moveTo(x, y + 3); c.lineTo(x, y + 11); c.stroke() },
  defend: (c, x, y) => { c.beginPath(); c.moveTo(x - 7, y - 7); c.lineTo(x + 7, y - 7); c.lineTo(x + 7, y + 1); c.lineTo(x, y + 8); c.lineTo(x - 7, y + 1); c.closePath(); c.stroke() },
  suppress: (c, x, y) => { c.beginPath(); for (const o of [-5, 0, 5]) { c.moveTo(x - 9, y + o); c.lineTo(x - 4, y + o - 2); c.lineTo(x + 1, y + o + 2); c.lineTo(x + 6, y + o - 2) } c.stroke(); c.beginPath(); c.arc(x + 9, y, 2.2, 0, 7); c.fill() },
  flank: (c, x, y) => { c.beginPath(); c.arc(x, y + 2, 8, Math.PI * 0.95, Math.PI * 1.9); c.stroke(); c.beginPath(); c.moveTo(x + 9, y - 6); c.lineTo(x + 7, y + 1); c.lineTo(x + 2, y - 3); c.stroke() },
  escort: (c, x, y) => { c.beginPath(); c.arc(x, y, 9, 0, 7); c.stroke(); c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill() },
}
