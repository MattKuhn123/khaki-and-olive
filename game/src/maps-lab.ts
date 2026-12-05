// The map and mission lab: move a mission's objectives, cover, sector lines and olive around,
// edit the waves, then see what it does: watch the commander bot play it on the map, run a bot
// report against the game's own version, or open it in the real game. Everything it edits is
// MAPS in src/data/maps.ts, which the real missions read. "Copy settings" gives the changed
// sections to paste to Claude; nothing is saved to the game from here.
import { audioInit, sfx } from './audio/audio'
import { Bot } from './bot/bot'
import type { LabGame } from './bot/lab-games'
import { MAPS, type FrostMap, type GarrisonSpec, type MapBase, type SandboxMap } from './data/maps'
import { POWERS } from './data/powers'
import { STATS, type PowerId, type UnitKind } from './data/stats'
import { guardSliders } from './lab-touch'
import { MISSIONS } from './missions'
import type { ObstacleSpec } from './missions/types'
import { Renderer } from './render/renderer'
import type { Pt } from './sim/geom'
import { gridFor } from './sim/sectors'
import { DT, Sim } from './sim/sim'
import type { Unit } from './sim/types'
import ReportWorker from './maps-worker?worker&inline'
import { mountLabNav } from './ui/lab-nav'
import { wireSend } from './ui/lab-send'
mountLabNav('maps')

type Mid = 'sandbox' | 'frost'
const $ = (id: string) => document.getElementById(id)!
const clone = <T>(o: T): T => JSON.parse(JSON.stringify(o))
const esc = (s: string) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const round = (v: number) => Math.round(v)
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`
const parseT = (v: string) => { const m = /^\s*(\d+)\s*:\s*(\d{1,2})\s*$/.exec(v); return m ? +m[1] * 60 + +m[2] : Number(v) }
const MIDS: Mid[] = ['sandbox', 'frost']
const KINDS: UnitKind[] = ['rifle', 'mg', 'bazooka', 'flame', 'tank']
const KIND_NAME: Record<string, string> = { rifle: 'Rifle', mg: 'MG', bazooka: 'Bazooka', flame: 'Flamer', tank: 'Tank' }
const POWER_IDS = Object.keys(STATS.powers) as PowerId[]

// ---------------- the data being edited ----------------
// DEF is the game's own version. Edits stay in this browser (only the changed sections are kept).
const DEF = clone(MAPS) as Record<Mid, any>
const SAVE = 'kao2-maplab'
let mid: Mid = 'sandbox', tab = 'picked'
try {
  const s = JSON.parse(localStorage.getItem(SAVE) || 'null')
  if (s?.changes) for (const m of MIDS) for (const [k, v] of Object.entries(s.changes[m] ?? {})) if (k in (MAPS as any)[m]) (MAPS as any)[m][k] = v
  if (MIDS.includes(s?.mid)) mid = s.mid
  if (typeof s?.tab === 'string') tab = s.tab
} catch (_) { /* */ }
const D = () => (MAPS as any)[mid] as MapBase & Partial<SandboxMap> & Partial<FrostMap>
const SB = () => MAPS.sandbox, FR = () => MAPS.frost
const mission = () => MISSIONS.find(m => m.id === mid)!

/** The sections that differ from the game, per mission. */
function diff() {
  const out: Partial<Record<Mid, Record<string, unknown>>> = {}
  for (const m of MIDS) for (const k of Object.keys(DEF[m])) if (!same((MAPS as any)[m][k], DEF[m][k])) (out[m] ??= {})[k] = (MAPS as any)[m][k]
  return out
}
const save = () => { try { localStorage.setItem(SAVE, JSON.stringify({ changes: diff(), mid, tab })) } catch (_) { /* private mode */ } }

// ---------------- the map ----------------
const cv = $('field') as HTMLCanvasElement
const rend = new Renderer(cv)
rend.hud = false; rend.reveal = true
let sim: Sim
let watching: { sim: Sim; bot: Bot; acc: number } | null = null
/** Rebuild the edit view from the data: a fresh sim at time 0 (the garrisons placed by the real
 *  mission code) and, when the ground changed, freshly painted terrain. */
function rebuild(repaint = true) {
  const keep = rend.view.init
  sim = new Sim(mission(), { seed: 7, events: false })
  if (repaint) rend.sim = null
  rend.setSim(sim, keep)
}

// ---------------- what can be picked ----------------
type Sel =
  | { t: 'ob'; i: number } | { t: 'pt'; i: number } | { t: 'man'; g: number; m: number } | { t: 'gar'; g: number }
  | { t: 'route'; i: number } | { t: 'lane'; i: number } | { t: 'armor' } | { t: 'rally' } | { t: 'xs'; i: number } | { t: 'ys'; i: number }
let sel: Sel | null = null, hover: Sel | null = null
const PATROL = -1
/** Garrison g, or the Sandbox patrol (g = -1) dressed up as one. */
function gar(g: number): GarrisonSpec | null {
  if (g === PATROL) return mid === 'sandbox' ? { name: 'Patrol', key: 'P', men: SB().patrol.men } : null
  return D().garrisons[g] ?? null
}
const garList = () => [...D().garrisons.map((_, g) => g), ...(mid === 'sandbox' ? [PATROL] : [])]
const centroid = (pts: Pt[]) => ({ x: pts.reduce((a, p) => a + p.x, 0) / Math.max(1, pts.length), y: pts.reduce((a, p) => a + p.y, 0) / Math.max(1, pts.length) })
const tagAt = (g: GarrisonSpec) => { const c = centroid(g.men); return { x: c.x, y: Math.max(...g.men.map(m => m.y)) + 22 } }
const sameSel = (a: Sel | null, b: Sel | null) => same(a, b)

function obCenter(o: ObstacleSpec): Pt { return 'w' in o ? { x: o.x + o.w / 2, y: o.y + o.h / 2 } : { x: o.x, y: o.y } }
function inOb(o: ObstacleSpec, p: Pt, pad: number) {
  if ('w' in o) return p.x >= o.x - pad && p.x <= o.x + o.w + pad && p.y >= o.y - pad && p.y <= o.y + o.h + pad
  return Math.hypot(p.x - o.x, p.y - o.y) <= o.r + pad
}
/** The small square that resizes the picked thing, in world units. */
function sizeHandle(s: Sel | null): Pt | null {
  if (!s) return null
  if (s.t === 'ob') { const o = D().obstacles[s.i]; if (!o) return null; return 'w' in o ? { x: o.x + o.w, y: o.y + o.h } : { x: o.x + o.r * 0.7071, y: o.y + o.r * 0.7071 } }
  if (s.t === 'pt') { const p = D().points[s.i]; return p ? { x: p.x + p.r, y: p.y } : null }
  return null
}

function hitTest(p: Pt): { sel: Sel; resize?: boolean } | null {
  const tol = 9 / rend.view.sc, d = D()
  const near = (q: Pt, r = tol) => Math.hypot(q.x - p.x, q.y - p.y) <= r
  const h = sizeHandle(sel); if (h && near(h, tol * 1.2)) return { sel: sel!, resize: true }
  for (let i = 0; i < d.points.length; i++) if (near(d.points[i], tol * 1.8)) return { sel: { t: 'pt', i } }
  if (mid === 'frost' && near(d.anchors.rally, tol * 1.8)) return { sel: { t: 'rally' } }
  for (const g of garList()) { const G = gar(g)!; for (let m = 0; m < G.men.length; m++) if (near(G.men[m], Math.max(tol, 7))) return { sel: { t: 'man', g, m } } }
  for (const g of garList()) { const G = gar(g)!; if (G.men.length && near(tagAt(G), tol * 1.6)) return { sel: { t: 'gar', g } } }
  if (show.olive) {
    if (mid === 'sandbox') {
      const r = SB().patrol.route; for (let i = 0; i < r.length; i++) if (near(r[i], tol * 1.3)) return { sel: { t: 'route', i } }
      const L = SB().lanes; for (let i = 0; i < L.length; i++) if (near({ x: L[i], y: 22 }, tol * 2)) return { sel: { t: 'lane', i } }
    } else if (near(FR().armorFrom, tol * 2)) return { sel: { t: 'armor' } }
  }
  for (let i = d.obstacles.length - 1; i >= 0; i--) if (inOb(d.obstacles[i], p, 2 / rend.view.sc)) return { sel: { t: 'ob', i } }
  if (show.sectors) {
    const xs = d.sectors.xs, ys = d.sectors.ys
    for (let i = 0; i < xs.length; i++) if (Math.abs(p.x - xs[i]) <= tol) return { sel: { t: 'xs', i } }
    for (let i = 0; i < ys.length; i++) if (Math.abs(p.y - ys[i]) <= tol) return { sel: { t: 'ys', i } }
  }
  return null
}

function describe(s: Sel | null): string {
  if (!s) return ''
  const d = D()
  switch (s.t) {
    case 'ob': { const o = d.obstacles[s.i]; return o ? ({ rock: 'Rock', scrub: 'Scrub', bld: 'Building', bags: 'Sandbags', post: 'Landmark', gorge: 'Gorge' } as any)[o.k] : '' }
    case 'pt': return d.points[s.i]?.base ? `${d.points[s.i].name} (khaki base)` : `${d.points[s.i]?.name} (objective)`
    case 'man': { const G = gar(s.g); return G ? `${KIND_NAME[G.men[s.m]?.k] ?? ''} in ${G.name}` : '' }
    case 'gar': return gar(s.g)?.name ?? ''
    case 'route': return `Patrol route, stop ${s.i + 1}`
    case 'lane': return `Wave lane ${s.i + 1}`
    case 'armor': return 'Where the olive tank comes in'
    case 'rally': return 'Khaki rally point'
    case 'xs': return `Sector line between ${String.fromCharCode(65 + s.i)} and ${String.fromCharCode(66 + s.i)}`
    case 'ys': return `Sector line between rows ${s.i + 1} and ${s.i + 2}`
  }
}

// ---------------- moving things ----------------
let drag: { sel: Sel; resize: boolean; start: Pt; orig: any; units: { u: Unit; x: number; y: number }[]; moved: boolean; ground: boolean } | null = null
let pan: { sx: number; sy: number; cx: number; cy: number } | null = null
const W = () => sim.W, H = () => sim.H
const clampX = (x: number) => Math.max(0, Math.min(W(), round(x))), clampY = (y: number) => Math.max(0, Math.min(H(), round(y)))
/** Olive men in the edit sim standing nearest these spots, so a drag moves them live. */
function unitsAt(men: Pt[]) {
  const out: { u: Unit; x: number; y: number }[] = []
  for (const m of men) {
    let best: Unit | null = null, bd = 40
    for (const u of sim.units) if (u.alive && u.side === 'olive' && !out.some(o => o.u === u)) { const dd = Math.hypot(u.x - m.x, u.y - m.y); if (dd < bd) { bd = dd; best = u } }
    if (best) out.push({ u: best, x: best.x, y: best.y })
  }
  return out
}
function beginDrag(s: Sel, resize: boolean, p: Pt) {
  const d = D()
  let orig: any = null, units: { u: Unit; x: number; y: number }[] = [], ground = false
  switch (s.t) {
    case 'ob': orig = clone(d.obstacles[s.i]); ground = true; break
    case 'pt': orig = { pt: clone(d.points[s.i]), posts: d.obstacles.map((o, i) => ({ i, o: clone(o) })).filter(q => q.o.k === 'post' && Math.hypot(q.o.x - d.points[s.i].x, q.o.y - d.points[s.i].y) < d.points[s.i].r), anchors: clone(d.anchors), tape: clone(d.tape) }; ground = true; break
    case 'man': orig = clone(gar(s.g)!.men[s.m]); units = unitsAt([orig]); break
    case 'gar': orig = clone(gar(s.g)!.men); units = unitsAt(orig); break
    case 'route': orig = clone(SB().patrol.route[s.i]); break
    case 'lane': orig = SB().lanes[s.i]; break
    case 'armor': orig = clone(FR().armorFrom); break
    case 'rally': orig = { anchors: clone(d.anchors), tape: clone(d.tape) }; ground = true; break
    case 'xs': orig = d.sectors.xs[s.i]; break
    case 'ys': orig = d.sectors.ys[s.i]; break
  }
  drag = { sel: s, resize, start: p, orig, units, moved: false, ground }
}
function dragTo(p: Pt) {
  if (!drag) return
  const d = D(), s = drag.sel, o = drag.orig, dx = p.x - drag.start.x, dy = p.y - drag.start.y
  drag.moved = true
  switch (s.t) {
    case 'ob': {
      const ob = d.obstacles[s.i] as any
      if (drag.resize) { if ('w' in ob) { ob.w = Math.max(6, round(p.x - ob.x)); ob.h = Math.max(6, round(p.y - ob.y)) } else ob.r = Math.max(4, round(Math.hypot(p.x - ob.x, p.y - ob.y))) }
      else { ob.x = clampX(o.x + dx); ob.y = clampY(o.y + dy) }
      break
    }
    case 'pt': {
      const pt = d.points[s.i]
      if (drag.resize) { pt.r = Math.max(20, round(Math.hypot(p.x - pt.x, p.y - pt.y))); sim.points[s.i].r = pt.r; break }
      pt.x = clampX(o.pt.x + dx); pt.y = clampY(o.pt.y + dy)
      const ddx = pt.x - o.pt.x, ddy = pt.y - o.pt.y
      for (const q of o.posts) { const ob = d.obstacles[q.i]; ob.x = q.o.x + ddx; ob.y = q.o.y + ddy }
      // the khaki base takes the rally spots and the start tape with it
      if (pt.base) moveStart(o, ddx, ddy)
      sim.points[s.i].x = pt.x; sim.points[s.i].y = pt.y
      break
    }
    case 'man': { const m = gar(s.g)!.men[s.m]; m.x = clampX(o.x + dx); m.y = clampY(o.y + dy); break }
    case 'gar': gar(s.g)!.men.forEach((m, i) => { m.x = clampX(o[i].x + dx); m.y = clampY(o[i].y + dy) }); break
    case 'route': { const r = SB().patrol.route[s.i]; r.x = clampX(o.x + dx); r.y = clampY(o.y + dy); break }
    case 'lane': SB().lanes[s.i] = Math.max(20, Math.min(W() - 20, round(o + dx))); break
    case 'armor': FR().armorFrom = { x: clampX(o.x + dx), y: clampY(o.y + dy) }; break
    case 'rally': moveStart(o, dx, dy); break
    case 'xs': { const xs = d.sectors.xs; xs[s.i] = Math.max((xs[s.i - 1] ?? 0) + 40, Math.min((xs[s.i + 1] ?? W()) - 40, round(o + dx))); break }
    case 'ys': { const ys = d.sectors.ys; ys[s.i] = Math.max((ys[s.i - 1] ?? 0) + 40, Math.min((ys[s.i + 1] ?? H()) - 40, round(o + dy))); break }
  }
  for (const q of drag.units) { q.u.x = q.x + dx; q.u.y = q.y + dy }
  if (s.t === 'xs' || s.t === 'ys') (sim as any)._grid = null
}
function moveStart(o: { anchors: Record<string, Pt>; tape: { x: number; y: number } }, dx: number, dy: number) {
  const d = D()
  for (const k of Object.keys(o.anchors)) d.anchors[k] = { x: clampX(o.anchors[k].x + dx), y: clampY(o.anchors[k].y + dy) }
  d.tape.x = round(o.tape.x + dx); d.tape.y = round(o.tape.y + dy)
}
function endDrag() {
  if (!drag) return
  const moved = drag.moved, ground = drag.ground
  drag = null
  if (moved) changed(ground)
}

// ---------------- adding and removing ----------------
type Tool = 'select' | 'rock' | 'scrub' | 'bld' | 'bags' | 'squad'
let tool: Tool = 'select'
const TOOLS: { id: Tool; label: string; help: string }[] = [
  { id: 'select', label: 'Pick & drag', help: 'Drag things on the map to move them. Click one to see its settings.' },
  { id: 'rock', label: '+ Rock', help: 'Click the map to drop a rock: hard cover, blocks sight and movement.' },
  { id: 'scrub', label: '+ Scrub', help: 'Click the map to drop scrub: soft cover that hides men, walk-through.' },
  { id: 'bld', label: '+ Building', help: 'Click the map to drop a building: hard cover, blocks sight and movement.' },
  { id: 'bags', label: '+ Sandbags', help: 'Click the map to drop a sandbag wall: hard cover, low, see over it.' },
  { id: 'squad', label: '+ Olive squad', help: 'Click the map to drop a new olive squad (3 riflemen, dug in).' },
]
function place(p: Pt) {
  const d = D(), x = clampX(p.x), y = clampY(p.y)
  if (tool === 'squad') {
    const n = d.garrisons.length + 1
    d.garrisons.push({ name: `Olive squad ${n}`, key: 'X', men: [{ k: 'rifle', x: x - 26, y }, { k: 'rifle', x, y }, { k: 'rifle', x: x + 26, y }] })
    sel = { t: 'gar', g: d.garrisons.length - 1 }; tab = 'picked'
    setTool('select'); changed(false); buildTabs(); buildPane(); return
  }
  const ob: ObstacleSpec = tool === 'rock' ? { k: 'rock', x, y, r: 20 } : tool === 'scrub' ? { k: 'scrub', x, y, r: 24 } : tool === 'bld' ? { k: 'bld', x: x - 35, y: y - 25, w: 70, h: 50 } : { k: 'bags', x: x - 28, y: y - 5, w: 56, h: 10 }
  d.obstacles.push(ob); sel = { t: 'ob', i: d.obstacles.length - 1 }; tab = 'picked'
  setTool('select'); changed(true); buildTabs(); buildPane()
}
function remove(s: Sel | null) {
  if (!s) return
  const d = D()
  if (s.t === 'ob') { d.obstacles.splice(s.i, 1); sel = null; changed(true); return }
  if (s.t === 'man') {
    const G = gar(s.g)!
    if (G.men.length > 1) G.men.splice(s.m, 1)
    else if (s.g !== PATROL) d.garrisons.splice(s.g, 1)
    else return
    sel = null; changed(false); return
  }
  if (s.t === 'gar' && s.g !== PATROL) { d.garrisons.splice(s.g, 1); sel = null; changed(false); return }
  if (s.t === 'route' && SB().patrol.route.length > 2) { SB().patrol.route.splice(s.i, 1); sel = null; changed(false); return }
  if (s.t === 'lane' && SB().lanes.length > 1) { SB().lanes.splice(s.i, 1); sel = null; changed(false); return }
  if (s.t === 'xs' || s.t === 'ys') { d.sectors[s.t].splice(s.i, 1); sel = null; changed(false) }
}
function setTool(t: Tool) {
  tool = t
  document.querySelectorAll<HTMLElement>('#tools button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.t === t)))
  $('toolhelp').textContent = TOOLS.find(x => x.id === t)!.help
  cv.style.cursor = t === 'select' ? 'default' : 'crosshair'
}

// ---------------- pointer ----------------
const show = { sectors: true, olive: true, cover: true }
function world(e: PointerEvent | WheelEvent | MouseEvent): Pt {
  const r = cv.getBoundingClientRect(), v = rend.view
  return { x: (e.clientX - r.left - v.ox) / v.sc, y: (e.clientY - r.top - v.oy) / v.sc }
}
cv.addEventListener('pointerdown', e => {
  cv.setPointerCapture(e.pointerId)
  const p = world(e)
  if (!watching && e.button === 0) {
    if (tool !== 'select') { place(p); return }
    const h = hitTest(p)
    if (h) { sel = h.sel; beginDrag(h.sel, !!h.resize, p); buildPane(); return }
    sel = null; buildPane()
  }
  pan = { sx: e.clientX, sy: e.clientY, cx: rend.view.camX, cy: rend.view.camY }
})
cv.addEventListener('pointermove', e => {
  const p = world(e)
  if (drag) { dragTo(p); updateTag(); return }
  if (pan) { const v = rend.view; v.camX = pan.cx - (e.clientX - pan.sx) / v.sc; v.camY = pan.cy - (e.clientY - pan.sy) / v.sc; rend.updateView(); return }
  if (!watching && tool === 'select') {
    const h = hitTest(p); hover = h?.sel ?? null
    cv.style.cursor = h?.resize ? 'nwse-resize' : h?.sel.t === 'xs' ? 'ew-resize' : h?.sel.t === 'ys' ? 'ns-resize' : h ? 'move' : 'grab'
    updateTag()
  }
})
const up = () => { if (drag) { endDrag(); buildPane() } pan = null }
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up)
cv.addEventListener('pointerleave', () => { hover = null; updateTag() })
cv.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(); rend.zoomAt(rend.view.zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX - r.left, e.clientY - r.top) }, { passive: false })
cv.addEventListener('contextmenu', e => e.preventDefault())
document.addEventListener('keydown', e => {
  const t = e.target as HTMLElement
  if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return
  if ((e.key === 'Delete' || e.key === 'Backspace') && sel && !watching) { e.preventDefault(); remove(sel); buildPane() }
  if (e.key === 'Escape') { setTool('select'); sel = null; buildPane() }
})
function updateTag() {
  if (watching) return
  const what = drag ? describe(drag.sel) : hover ? describe(hover) : sel ? describe(sel) : ''
  $('tag').textContent = tool !== 'select' ? TOOLS.find(x => x.id === tool)!.help : what || `${mission().name}: drag anything to move it`
}

// ---------------- drawing on top of the game's map ----------------
function overlay() {
  const ctx = rend.ctx, v = rend.view, sc = v.sc, px = 1 / sc, d = D()
  ctx.save()
  ctx.setTransform(sc * v.dpr, 0, 0, sc * v.dpr, v.ox * v.dpr, v.oy * v.dpr)
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  const isSel = (s: Sel) => sameSel(sel, s) || sameSel(hover, s)
  const label = (text: string, x: number, y: number, col = '#ebe4cf', bg = 'rgba(27,29,22,.82)') => {
    ctx.font = `600 ${12 * px}px "Barlow Condensed", Arial Narrow, sans-serif`
    const w = ctx.measureText(text).width + 8 * px
    ctx.fillStyle = bg; ctx.fillRect(x - w / 2, y - 8 * px, w, 16 * px); ctx.fillStyle = col; ctx.fillText(text, x, y + 0.5 * px)
  }
  const handle = (x: number, y: number, on: boolean, col = '#ebe4cf') => { ctx.fillStyle = on ? '#e27a3b' : col; ctx.strokeStyle = '#1b1d16'; ctx.lineWidth = 1.5 * px; ctx.beginPath(); ctx.arc(x, y, 5 * px, 0, 7); ctx.fill(); ctx.stroke() }
  // sector lines
  if (show.sectors) {
    const g = gridFor(W(), H(), d.sectors)
    ctx.setLineDash([8 * px, 6 * px])
    d.sectors.xs.forEach((x, i) => { ctx.strokeStyle = isSel({ t: 'xs', i }) ? '#e27a3b' : 'rgba(27,29,22,.55)'; ctx.lineWidth = (isSel({ t: 'xs', i }) ? 3 : 1.6) * px; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H()); ctx.stroke() })
    d.sectors.ys.forEach((y, i) => { ctx.strokeStyle = isSel({ t: 'ys', i }) ? '#e27a3b' : 'rgba(27,29,22,.55)'; ctx.lineWidth = (isSel({ t: 'ys', i }) ? 3 : 1.6) * px; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W(), y); ctx.stroke() })
    ctx.setLineDash([])
    for (let i = 0; i < g.cols; i++) for (let j = 0; j < g.rows; j++) {
      ctx.font = `400 ${15 * px}px "Saira Stencil One", Impact, sans-serif`; ctx.fillStyle = 'rgba(27,29,22,.45)'
      ctx.fillText(String.fromCharCode(65 + i) + (j + 1), g.xs[i] + 16 * px, g.ys[j] + 13 * px)
    }
  }
  // cover outlines
  d.obstacles.forEach((o, i) => {
    const on = isSel({ t: 'ob', i }), dragging = drag?.sel.t === 'ob' && drag.sel.i === i
    if (!show.cover && !on && !dragging) return
    ctx.strokeStyle = on ? '#e27a3b' : o.k === 'scrub' ? 'rgba(60,90,40,.6)' : 'rgba(27,29,22,.5)'
    ctx.lineWidth = (on ? 2.2 : 1) * px
    if (dragging) { ctx.fillStyle = 'rgba(226,122,59,.25)' }
    ctx.beginPath()
    if ('w' in o) ctx.rect(o.x, o.y, o.w, o.h); else ctx.arc(o.x, o.y, o.r, 0, 7)
    if (dragging) ctx.fill()
    ctx.stroke()
  })
  // objectives and the base
  d.points.forEach((p, i) => {
    const on = isSel({ t: 'pt', i })
    ctx.strokeStyle = on ? '#e27a3b' : p.base ? 'rgba(205,180,123,.9)' : 'rgba(147,163,90,.95)'
    ctx.lineWidth = (on ? 2.5 : 1.5) * px; ctx.setLineDash([5 * px, 4 * px]); ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.stroke(); ctx.setLineDash([])
    handle(p.x, p.y, on)
    label(p.name, p.x, p.y - 16 * px)
  })
  if (mid === 'frost') { const r = d.anchors.rally; handle(r.x, r.y, isSel({ t: 'rally' }), '#cdb47b'); label('Rally point', r.x, r.y - 15 * px) }
  // olive squads
  for (const g of garList()) {
    const G = gar(g)!; if (!G.men.length) continue
    const on = isSel({ t: 'gar', g }) || (sel?.t === 'man' && sel.g === g)
    for (let m = 0; m < G.men.length; m++) {
      const man = G.men[m], mon = isSel({ t: 'man', g, m })
      ctx.strokeStyle = mon ? '#e27a3b' : on ? '#f4e8c4' : 'rgba(67,79,38,.7)'; ctx.lineWidth = (mon || on ? 2 : 1) * px
      ctx.beginPath(); ctx.arc(man.x, man.y, 8 * px + (man.k === 'tank' ? 10 : 0), 0, 7); ctx.stroke()
    }
    const t = tagAt(G)
    label(`${G.key} · ${G.name}`, t.x, t.y, on ? '#1b1d16' : '#dfe6c8', on ? '#e27a3b' : 'rgba(67,79,38,.92)')
  }
  // the olive plan
  if (show.olive) {
    ctx.strokeStyle = 'rgba(67,79,38,.95)'
    if (mid === 'sandbox') {
      const r = SB().patrol.route
      ctx.lineWidth = 2 * px; ctx.setLineDash([6 * px, 5 * px]); ctx.beginPath(); r.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.closePath(); ctx.stroke(); ctx.setLineDash([])
      r.forEach((q, i) => { handle(q.x, q.y, isSel({ t: 'route', i }), '#93a35a'); label(`Patrol ${i + 1}`, q.x + 30 * px, q.y - 12 * px, '#dfe6c8', 'rgba(67,79,38,.92)') })
      SB().lanes.forEach((x, i) => {
        const on = isSel({ t: 'lane', i })
        ctx.strokeStyle = on ? '#e27a3b' : 'rgba(67,79,38,.9)'; ctx.lineWidth = 3 * px
        ctx.beginPath(); ctx.moveTo(x, 4); ctx.lineTo(x, 60); ctx.moveTo(x - 9, 48); ctx.lineTo(x, 60); ctx.lineTo(x + 9, 48); ctx.stroke()
        handle(x, 22, on, '#93a35a'); label(`Wave lane ${i + 1}`, x, 74, '#dfe6c8', 'rgba(67,79,38,.92)')
      })
    } else {
      const a = FR().armorFrom; handle(a.x, a.y, isSel({ t: 'armor' }), '#93a35a'); label(`Olive tank comes in at ${Math.round(FR().armorAt * 100)}%`, a.x - 60, a.y + 18 * px, '#dfe6c8', 'rgba(67,79,38,.92)')
      const n = (f: string) => FR().ski.filter(s => s.from === f).length
      label(`Ski troops: ${n('north')} waves`, W() / 2, 14 * px, '#dfe6c8', 'rgba(67,79,38,.92)')
      label(`Ski: ${n('west')}`, 30 * px, H() / 2 - 100, '#dfe6c8', 'rgba(67,79,38,.92)')
      label(`Ski: ${n('east')}`, W() - 30 * px, H() / 2, '#dfe6c8', 'rgba(67,79,38,.92)')
    }
  }
  // resize handle for the picked thing
  const h = sizeHandle(sel)
  if (h) { ctx.fillStyle = '#e27a3b'; ctx.strokeStyle = '#1b1d16'; ctx.lineWidth = 1.5 * px; ctx.fillRect(h.x - 5 * px, h.y - 5 * px, 10 * px, 10 * px); ctx.strokeRect(h.x - 5 * px, h.y - 5 * px, 10 * px, 10 * px) }
  ctx.restore()
}

// ---------------- after any change ----------------
function changed(ground: boolean) {
  save()
  if (!watching) rebuild(ground)
  markChanges()
}
function markChanges() {
  const d = diff(), here = d[mid] ?? {}
  const names: Record<string, string> = { obstacles: 'cover', points: 'objectives', sectors: 'sector lines', anchors: 'rally spots', tape: 'start area', garrisons: 'olive squads', patrol: 'patrol', waves: 'waves', lanes: 'wave lanes', mastReveal: 'Mast reveal', medals: 'medals', powers: 'powers', standardPowers: 'standard powers', ski: 'ski waves', sappers: 'sappers', armorAt: 'olive tank', armorFrom: 'olive tank', mortarsFrom: 'mortars' }
  const list = [...new Set(Object.keys(here).map(k => names[k] ?? k))]
  const other = MIDS.filter(m => m !== mid && d[m]).map(m => MISSIONS.find(x => x.id === m)!.name.replace('Operation ', ''))
  $('changed').textContent = (list.length ? `Changed: ${list.join(', ')}` : 'No changes yet') + (other.length ? ` · also changed: ${other.join(', ')}` : '')
  const tabDirty: Record<string, string[]> = { olive: ['garrisons', 'patrol', 'waves', 'lanes', 'ski', 'sappers', 'armorAt', 'armorFrom', 'mortarsFrom'], mission: ['medals', 'powers', 'standardPowers', 'mastReveal', 'sectors'] }
  document.querySelectorAll<HTMLElement>('#tabs button').forEach(b => { const keys = tabDirty[b.dataset.tab!]; b.querySelector('.dot')?.remove(); if (keys?.some(k => k in here)) b.insertAdjacentHTML('beforeend', '<span class="dot">•</span>') })
  document.querySelectorAll<HTMLElement>('#missions button').forEach(b => { const m = b.dataset.m as Mid; b.querySelector('small')!.textContent = d[m] ? 'changed in the lab' : 'as in the game' })
}

// ---------------- the right-hand panel ----------------
const TABS = [{ id: 'picked', label: 'Picked' }, { id: 'olive', label: 'Olive' }, { id: 'mission', label: 'Mission' }, { id: 'report', label: 'Bot report' }]
function buildTabs() {
  $('tabs').innerHTML = TABS.map(t => `<button type="button" role="tab" data-tab="${t.id}" aria-selected="${t.id === tab}">${t.label}</button>`).join('')
  $('tabs').querySelectorAll<HTMLElement>('button').forEach(b => b.addEventListener('click', () => { tab = b.dataset.tab!; save(); buildTabs(); buildPane(); markChanges() }))
}
const num = (id: string, label: string, v: number, opts: { min?: number; max?: number; step?: number; help?: string; was?: number } = {}) =>
  `<div class="row ${opts.was !== undefined && opts.was !== v ? 'changed' : ''}"><label for="${id}">${label}${opts.help ? `<small>${opts.help}</small>` : ''}</label><input type="number" id="${id}" value="${v}" ${opts.min !== undefined ? `min="${opts.min}"` : ''} ${opts.max !== undefined ? `max="${opts.max}"` : ''} step="${opts.step ?? 1}"></div>`
function onNum(id: string, set: (v: number) => void, ground = false) {
  const el = document.getElementById(id) as HTMLInputElement | null
  el?.addEventListener('change', () => { const v = Number(el.value); if (!Number.isFinite(v)) return; set(v); changed(ground); buildPane() })
}
function buildPane() {
  if (tab === 'picked') pickedPane()
  else if (tab === 'olive') olivePane()
  else if (tab === 'mission') missionPane()
  else reportPane()
  updateTag()
}

function pickedPane() {
  const d = D(), pane = $('pane'), s = sel
  if (!s) { pane.innerHTML = `<p class="note">Click something on the map to see its settings here: an objective, an olive squad or one of its men, a rock, a sector line${mid === 'sandbox' ? ', a patrol stop or a wave lane' : ', the rally point or where the olive tank comes in'}.</p><p class="note">Use the tools on the left to add cover or a new olive squad.</p>`; return }
  let h = `<h3>${esc(describe(s))}</h3>`
  const del = (txt: string) => `<div class="btns" style="margin-top:8px"><button id="del">${txt}</button></div>`
  if (s.t === 'ob') {
    const o = d.obstacles[s.i], was = DEF[mid].obstacles[s.i]
    h += num('fx', 'Across (x)', o.x, { was: was?.x }) + num('fy', 'Down (y)', o.y, { was: was?.y })
    if ('w' in o) h += num('fw', 'Width', o.w, { min: 6 }) + num('fh', 'Height', o.h, { min: 6 })
    else h += num('fr', 'Radius', o.r, { min: 4 })
    h += del('Delete it')
    pane.innerHTML = h
    onNum('fx', v => { o.x = v }, true); onNum('fy', v => { o.y = v }, true)
    onNum('fw', v => { (o as any).w = Math.max(6, v) }, true); onNum('fh', v => { (o as any).h = Math.max(6, v) }, true); onNum('fr', v => { (o as any).r = Math.max(4, v) }, true)
  } else if (s.t === 'pt') {
    const p = d.points[s.i], was = DEF[mid].points.find((q: any) => q.id === p.id)
    h += `<p class="note">${p.base ? 'If olive takes this, you lose. Moving it moves the khaki start area and rally spots too.' : 'Khaki has to take this. Its landmark moves with it.'}</p>`
    h += num('fx', 'Across (x)', p.x, { was: was?.x }) + num('fy', 'Down (y)', p.y, { was: was?.y }) + num('fr', 'Capture circle radius', p.r, { min: 20, was: was?.r })
    pane.innerHTML = h
    onNum('fx', v => { beginDrag(s, false, { x: 0, y: 0 }); dragTo({ x: v - p.x, y: 0 }); drag = null }, true)
    onNum('fy', v => { beginDrag(s, false, { x: 0, y: 0 }); dragTo({ x: 0, y: v - p.y }); drag = null }, true)
    onNum('fr', v => { p.r = Math.max(20, v) })
  } else if (s.t === 'man' || s.t === 'gar') {
    const G = gar(s.g)!
    if (s.g !== PATROL) h += `<div class="row"><label for="fname">Name</label><input id="fname" value="${esc(G.name)}" style="width:150px"></div><div class="row"><label for="fkey">Map letter</label><input id="fkey" value="${esc(G.key)}" maxlength="2" style="width:84px"></div>`
    h += `<h3>Men (${G.men.length})</h3>` + KINDS.map(k => `<div class="men"><span>${KIND_NAME[k]}</span><button data-add="${k}" aria-label="Add a ${KIND_NAME[k]}">+</button><button data-rem="${k}" aria-label="Remove a ${KIND_NAME[k]}">−</button><b>${G.men.filter(m => m.k === k).length}</b></div>`).join('')
    if (s.t === 'man') {
      const m = G.men[s.m]
      h += `<h3>This man</h3><div class="row"><label for="fkind">Type</label><select id="fkind">${KINDS.map(k => `<option value="${k}" ${k === m.k ? 'selected' : ''}>${KIND_NAME[k]}</option>`).join('')}</select></div>`
    }
    h += `<p class="note" style="margin-top:6px">${s.g === PATROL ? 'The patrol walks its route on the map. Drag its stops.' : 'Dug in where it stands. Drag the squad’s tag to move them all, or one man to move just him.'}</p>`
    if (s.g !== PATROL) h += del(s.t === 'man' ? 'Delete this man' : 'Delete the squad')
    else if (s.t === 'man' && G.men.length > 1) h += del('Delete this man')
    pane.innerHTML = h
    const fname = document.getElementById('fname') as HTMLInputElement | null, fkey = document.getElementById('fkey') as HTMLInputElement | null
    fname?.addEventListener('change', () => { G.name = fname.value.trim() || G.name; changed(false) })
    fkey?.addEventListener('change', () => { G.key = (fkey.value.trim() || 'X').toUpperCase().slice(0, 2); changed(false) })
    const fkind = document.getElementById('fkind') as HTMLSelectElement | null
    fkind?.addEventListener('change', () => { G.men[(s as any).m].k = fkind.value; changed(false); buildPane() })
    pane.querySelectorAll<HTMLElement>('[data-add]').forEach(b => b.addEventListener('click', () => {
      const c = centroid(G.men), n = G.men.length, a = n * 2.4, r = 22 + 4 * n
      G.men.push({ k: b.dataset.add!, x: round(c.x + Math.cos(a) * r), y: round(c.y + Math.sin(a) * r * 0.6) }); changed(false); buildPane()
    }))
    pane.querySelectorAll<HTMLElement>('[data-rem]').forEach(b => b.addEventListener('click', () => {
      const i = G.men.map(m => m.k).lastIndexOf(b.dataset.rem!); if (i < 0 || G.men.length <= 1) return
      G.men.splice(i, 1); if (s.t === 'man') sel = { t: 'gar', g: s.g }; changed(false); buildPane()
    }))
  } else if (s.t === 'route') {
    const r = SB().patrol.route
    h += `<p class="note">The patrol walks from stop to stop and round again.</p><div class="btns"><button id="addStop">Add a stop after this one</button></div>`
    if (r.length > 2) h += del('Delete this stop')
    pane.innerHTML = h
    $('addStop').addEventListener('click', () => { const a = r[s.i], b = r[(s.i + 1) % r.length]; r.splice(s.i + 1, 0, { x: round((a.x + b.x) / 2 + 30), y: round((a.y + b.y) / 2 + 30) }); sel = { t: 'route', i: s.i + 1 }; changed(false); buildPane() })
  } else if (s.t === 'lane') {
    h += `<p class="note">Wave trucks and tanks come down from the north edge along the lanes, taking turns.</p>` + num('fx', 'Across (x)', SB().lanes[s.i], { min: 20 })
    h += `<div class="btns"><button id="addLane">Add a lane</button></div>`
    if (SB().lanes.length > 1) h += del('Delete this lane')
    pane.innerHTML = h
    onNum('fx', v => { SB().lanes[s.i] = v })
    $('addLane').addEventListener('click', () => { SB().lanes.push(round(W() / 2)); sel = { t: 'lane', i: SB().lanes.length - 1 }; changed(false); buildPane() })
  } else if (s.t === 'armor') {
    h += `<p class="note">The olive tank appears here once the lead truck is far enough along the road (set it on the Olive tab).</p>` + num('fx', 'Across (x)', FR().armorFrom.x) + num('fy', 'Down (y)', FR().armorFrom.y)
    pane.innerHTML = h
    onNum('fx', v => { FR().armorFrom = { ...FR().armorFrom, x: v } }); onNum('fy', v => { FR().armorFrom = { ...FR().armorFrom, y: v } })
  } else if (s.t === 'rally') {
    h += `<p class="note">Where fresh squads gather before the outpost is taken, with the start area tape and the first rifle squads.</p>`
    pane.innerHTML = h
  } else if (s.t === 'xs' || s.t === 'ys') {
    const arr = d.sectors[s.t]
    h += num('fv', s.t === 'xs' ? 'Across (x)' : 'Down (y)', arr[s.i])
    h += del('Delete this line')
    pane.innerHTML = h
    onNum('fv', v => { arr[s.i] = v; arr.sort((a, b) => a - b) })
  }
  document.getElementById('del')?.addEventListener('click', () => { remove(sel); buildPane() })
}

function waveRow(i: number, w: any, was: any, extra: string) {
  const ch = !same(w, was)
  return `<tr class="${ch ? 'changed' : ''}"><td>${i + 1}</td><td><input class="t" data-i="${i}" data-f="at" value="${mmss(w.at)}" aria-label="Wave ${i + 1} time"></td>` +
    ['rifles', 'mg', 'bazooka', ...(extra === 'tanks' ? ['tanks'] : [])].map(f => `<td><input type="number" min="0" max="30" data-i="${i}" data-f="${f}" value="${w[f]}" aria-label="Wave ${i + 1} ${f}"></td>`).join('') +
    (extra === 'tanks' ? `<td><input type="checkbox" data-i="${i}" data-f="mortars" ${w.mortars ? 'checked' : ''} aria-label="Wave ${i + 1} mortars"></td>` :
      `<td><select data-i="${i}" data-f="from" aria-label="Wave ${i + 1} comes from">${['north', 'east', 'west'].map(f => `<option ${f === w.from ? 'selected' : ''}>${f}</option>`).join('')}</select></td>`) +
    `<td><button data-del="${i}" aria-label="Delete wave ${i + 1}">✕</button></td></tr>`
}
function wireWaves(list: any[], blank: () => any) {
  const pane = $('pane')
  pane.querySelectorAll<HTMLInputElement | HTMLSelectElement>('table.waves [data-f]').forEach(el => el.addEventListener('change', () => {
    const w = list[+el.dataset.i!], f = el.dataset.f!
    if (f === 'at') { const t = parseT(el.value); if (Number.isFinite(t)) w.at = Math.max(1, Math.round(t)) }
    else if (f === 'mortars') w.mortars = (el as HTMLInputElement).checked
    else if (f === 'from') w.from = el.value
    else w[f] = Math.max(0, Math.round(Number(el.value) || 0))
    list.sort((a, b) => a.at - b.at)
    changed(false); buildPane()
  }))
  pane.querySelectorAll<HTMLElement>('[data-del]').forEach(b => b.addEventListener('click', () => { if (list.length <= 1) return; list.splice(+b.dataset.del!, 1); changed(false); buildPane() }))
  $('addWave').addEventListener('click', () => { list.push(blank()); changed(false); buildPane() })
}
function olivePane() {
  const pane = $('pane')
  if (mid === 'sandbox') {
    const S = SB(), was = DEF.sandbox
    let h = `<h3>Waves</h3><p class="note">Trucks bring the men down the wave lanes, five to a truck. Time is minutes:seconds into the mission. Waves go for the points khaki holds, or the trucks.</p>`
    h += `<table class="waves"><tr><th>#</th><th>Time</th><th>Rifle</th><th>MG</th><th>Baz</th><th>Tank</th><th>Mortar</th><th></th></tr>` + S.waves.map((w, i) => waveRow(i, w, was.waves[i], 'tanks')).join('') + `</table>`
    h += `<div class="btns" style="margin-top:6px"><button id="addWave">Add a wave</button></div>`
    h += `<h3>Garrisons</h3>` + garrisonList()
    h += `<p class="note">Drag the patrol stops and the wave lanes on the map.</p>`
    pane.innerHTML = h
    wireWaves(S.waves, () => { const l = S.waves[S.waves.length - 1]; return { ...clone(l), at: l.at + 50, banner: undefined } })
  } else {
    const F = FR(), was = DEF.frost
    let h = `<h3>Ski waves</h3><p class="note">Each wave is one squad that hunts the convoy. Bazookas in a wave go for the trucks. Time is minutes:seconds in. Waves stop once the convoy arrives.</p>`
    h += `<table class="waves"><tr><th>#</th><th>Time</th><th>Rifle</th><th>MG</th><th>Baz</th><th>From</th><th></th></tr>` + F.ski.map((w, i) => waveRow(i, w, was.ski[i], 'from')).join('') + `</table>`
    h += `<div class="btns" style="margin-top:6px"><button id="addWave">Add a wave</button></div>`
    h += `<h3>Other olive</h3>`
    h += `<div class="row ${F.armorAt !== was.armorAt ? 'changed' : ''}"><label for="farmor">Olive tank comes when the lead truck is <b id="farmorv">${Math.round(F.armorAt * 100)}%</b> of the way</label><span></span><input type="range" id="farmor" min="0" max="100" step="1" value="${Math.round(F.armorAt * 100)}"></div>`
    h += num('fmort', 'Olive mortars start at (s)', F.mortarsFrom, { min: 0, was: was.mortarsFrom, help: 'Then every 80 to 110 seconds, on the lead truck' })
    h += `<h3>Sappers (go for the bridge)</h3>` + F.sappers.map((t, i) => num(`fsap${i}`, `Team ${i + 1} at (s)`, t, { min: 0, was: was.sappers[i] })).join('')
    h += `<div class="btns"><button id="addSap">Add a team</button>${F.sappers.length ? '<button id="remSap">Remove the last</button>' : ''}</div>`
    h += `<h3>Garrisons and ambushes</h3>` + garrisonList()
    pane.innerHTML = h
    wireWaves(F.ski, () => { const l = F.ski[F.ski.length - 1]; return { ...clone(l), at: l.at + 45 } })
    const r = $('farmor') as HTMLInputElement
    r.addEventListener('input', () => { $('farmorv').textContent = `${r.value}%` })
    r.addEventListener('change', () => { F.armorAt = Number(r.value) / 100; changed(false); buildPane() })
    onNum('fmort', v => { F.mortarsFrom = Math.max(0, v) })
    F.sappers.forEach((_, i) => onNum(`fsap${i}`, v => { F.sappers[i] = Math.max(0, v); F.sappers.sort((a, b) => a - b) }))
    $('addSap').addEventListener('click', () => { F.sappers.push((F.sappers[F.sappers.length - 1] ?? 60) + 120); changed(false); buildPane() })
    document.getElementById('remSap')?.addEventListener('click', () => { F.sappers.pop(); changed(false); buildPane() })
  }
  pane.querySelectorAll<HTMLElement>('[data-gar]').forEach(b => b.addEventListener('click', () => { sel = { t: 'gar', g: +b.dataset.gar! }; tab = 'picked'; buildTabs(); buildPane(); const G = gar(sel.g)!; const c = centroid(G.men); rend.centerOn(c.x, c.y) }))
}
function garrisonList() {
  const count = (G: GarrisonSpec) => KINDS.map(k => [k, G.men.filter(m => m.k === k).length] as const).filter(([, n]) => n).map(([k, n]) => `${n} ${KIND_NAME[k]}`).join(', ')
  return `<div class="btns" style="flex-direction:column;align-items:stretch">` + garList().map(g => { const G = gar(g)!; return `<button data-gar="${g}" style="text-transform:none;letter-spacing:0;text-align:left"><b>${esc(G.key)} · ${esc(G.name)}</b> <small style="color:var(--muted)">${count(G)}</small></button>` }).join('') + `</div><p class="note">Add one with the + Olive squad tool.</p>`
}

function missionPane() {
  const d = D(), was = DEF[mid] as MapBase, pane = $('pane'), M = d.medals
  let h = `<h3>Sector lines</h3><p class="note">${d.sectors.xs.length + 1} columns, ${d.sectors.ys.length + 1} rows. Drag the dashed lines on the map.</p>`
  h += `<div class="btns"><button id="addCol">Add a column line</button><button id="addRow">Add a row line</button></div>`
  h += `<h3>Medals</h3>`
  h += num('ms0', 'Speed: gold if won within (s)', M.speed[0], { was: was.medals.speed[0], help: mmss(M.speed[0]) }) + num('ms1', 'Speed: silver within (s)', M.speed[1], { was: was.medals.speed[1], help: mmss(M.speed[1]) })
  h += ['gold', 'silver', 'bronze'].map((m, i) => num(`mc${i}`, `Carnage: ${m} at olive melted`, M.carnage[i], { was: was.medals.carnage[i] })).join('')
  h += ['gold', 'silver', 'bronze'].map((m, i) => num(`mt${i}`, `Thrift: ${m} with specials lost under`, M.thrift[i], { was: was.medals.thrift[i] })).join('')
  if (mid === 'sandbox') h += `<h3>Mast</h3>` + num('mreveal', 'Taking the Mast shows every olive for (s)', SB().mastReveal, { min: 0, was: DEF.sandbox.mastReveal })
  h += `<h3>Powers</h3><p class="note">Offered: the quartermaster can pick it. Standard: picked by Standard issue, and used by the bots.</p><div class="pw"><span class="hd">Power</span><span class="hd">Offered</span><span class="hd">Standard</span>`
  h += POWER_IDS.map(k => `<span>${esc(POWERS[k].name)}</span><input type="checkbox" data-pw="${k}" ${d.powers.includes(k) ? 'checked' : ''} aria-label="${esc(POWERS[k].name)} offered"><input type="checkbox" data-std="${k}" ${d.standardPowers.includes(k) ? 'checked' : ''} ${d.powers.includes(k) ? '' : 'disabled'} aria-label="${esc(POWERS[k].name)} standard">`).join('') + `</div>`
  pane.innerHTML = h
  const widest = (arr: number[], size: number) => { const e = [0, ...arr, size]; let bi = 0; for (let i = 1; i < e.length - 1; i++) if (e[i + 1] - e[i] > e[bi + 1] - e[bi]) bi = i; return round((e[bi] + e[bi + 1]) / 2) }
  $('addCol').addEventListener('click', () => { d.sectors.xs.push(widest(d.sectors.xs, W())); d.sectors.xs.sort((a, b) => a - b); changed(false); buildPane() })
  $('addRow').addEventListener('click', () => { d.sectors.ys.push(widest(d.sectors.ys, H())); d.sectors.ys.sort((a, b) => a - b); changed(false); buildPane() })
  onNum('ms0', v => { M.speed[0] = v }); onNum('ms1', v => { M.speed[1] = v })
  for (let i = 0; i < 3; i++) { onNum(`mc${i}`, v => { M.carnage[i] = v }); onNum(`mt${i}`, v => { M.thrift[i] = v }) }
  onNum('mreveal', v => { SB().mastReveal = Math.max(0, v) })
  const order = (a: PowerId[]) => a.sort((x, y) => POWER_IDS.indexOf(x) - POWER_IDS.indexOf(y))
  pane.querySelectorAll<HTMLInputElement>('[data-pw]').forEach(c => c.addEventListener('change', () => {
    const k = c.dataset.pw as PowerId
    d.powers = c.checked ? order([...d.powers, k]) : d.powers.filter(x => x !== k)
    if (!c.checked) d.standardPowers = d.standardPowers.filter(x => x !== k)
    changed(false); buildPane()
  }))
  pane.querySelectorAll<HTMLInputElement>('[data-std]').forEach(c => c.addEventListener('change', () => {
    const k = c.dataset.std as PowerId
    d.standardPowers = c.checked ? order([...d.standardPowers, k]) : d.standardPowers.filter(x => x !== k)
    changed(false); buildPane()
  }))
}

// ---------------- bot report ----------------
// Bot games run in background workers. The game's own version is run once per mission and
// game count, then kept, so a new report only has to play your version.
const POOL = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1))
const workers: Worker[] = []
let job = 0, part = 0
interface Rep { games: LabGame[]; want: number }
let rep: { mid: Mid; n: number; grunts: boolean; yours: Record<string, Rep>; game: Record<string, Rep>; running: boolean; t0: number } | null = null
const gameCache = new Map<string, LabGame[]>()
let repN = 10, repGrunts = false
function play(map: unknown, seeds: number[], style: 'commander' | 'grunts', onGame: (g: LabGame) => void) {
  const id = ++part
  while (workers.length < POOL) workers.push(new ReportWorker())
  const parts: number[][] = workers.map(() => [])
  seeds.forEach((s, i) => parts[i % workers.length].push(s))
  workers.forEach((w, k) => {
    if (!parts[k].length) return
    w.addEventListener('message', function on(e: MessageEvent) {
      if (e.data.job !== id) return
      if (e.data.done) { w.removeEventListener('message', on); return }
      onGame(e.data.game)
    })
    w.postMessage({ job: id, mission: mid, map, seeds: parts[k], style })
  })
}
function runReport() {
  for (const w of workers) w.terminate()
  workers.length = 0
  const id = ++job, n = repN, styles: ('commander' | 'grunts')[] = repGrunts ? ['commander', 'grunts'] : ['commander']
  const seeds = Array.from({ length: n }, (_, i) => 1000 + i)
  rep = { mid, n, grunts: repGrunts, yours: {}, game: {}, running: true, t0: performance.now() }
  const R = rep
  // the jobs run in order on each worker: your version first, then the game's own if not cached
  for (const st of styles) {
    R.yours[st] = { games: [], want: n }
    play(clone(D()), seeds, st, g => { if (job === id) { R.yours[st].games.push(g); progress() } })
    const key = `${mid}:${st}:${n}`, cached = gameCache.get(key)
    R.game[st] = { games: cached ? cached.slice() : [], want: n }
    if (!cached) play(clone(DEF[mid]), seeds, st, g => { if (job !== id) return; R.game[st].games.push(g); if (R.game[st].games.length === n) gameCache.set(key, R.game[st].games.slice()); progress() })
  }
  progress()
}
function progress() {
  if (!rep) return
  const all = [...Object.values(rep.yours), ...Object.values(rep.game)]
  const done = all.reduce((a, r) => a + r.games.length, 0), want = all.reduce((a, r) => a + r.want, 0)
  rep.running = done < want
  if (tab === 'report') reportPane()
}
function reportPane() {
  const pane = $('pane')
  let h = `<p class="note">The bots play your version of ${esc(mission().name)} many times in the background, next to the game’s own version, and compare. The commander bot plays like a decent player: the triangle and the standard powers.</p>`
  h += `<div class="btns"><label class="inl">Games <select id="repN">${[6, 10, 20].map(v => `<option ${v === repN ? 'selected' : ''}>${v}</option>`).join('')}</select></label><label class="inl"><input type="checkbox" id="repG" ${repGrunts ? 'checked' : ''}> Also the riflemen-only bot</label></div>`
  h += `<div class="btns" style="margin-top:6px"><button class="primary" id="repRun">${rep?.running ? 'Running…' : 'Run the report'}</button></div>`
  if (rep && rep.mid === mid) {
    const all = [...Object.values(rep.yours), ...Object.values(rep.game)]
    const done = all.reduce((a, r) => a + r.games.length, 0), want = all.reduce((a, r) => a + r.want, 0)
    if (rep.running) h += `<div class="bar" style="margin-top:8px"><i style="width:${(100 * done) / Math.max(1, want)}%"></i></div><p class="note">${done} of ${want} games played</p>`
    for (const st of Object.keys(rep.yours)) {
      const Y = rep.yours[st].games, G = rep.game[st].games
      if (!Y.length) continue
      h += `<h3>${st === 'commander' ? 'Commander bot' : 'Riflemen-only bot'}</h3>` + compare(Y, G)
      if (st === 'commander') h += hotspots(Y)
    }
  } else if (rep && rep.mid !== mid) h += `<p class="note">The last report was for the other mission.</p>`
  pane.innerHTML = h
  ;($('repN') as HTMLSelectElement).addEventListener('change', e => { repN = Number((e.target as HTMLSelectElement).value) })
  ;($('repG') as HTMLInputElement).addEventListener('change', e => { repGrunts = (e.target as HTMLInputElement).checked })
  $('repRun').addEventListener('click', () => { runReport() })
}
function stats(rs: LabGame[]) {
  const avg = (f: (r: LabGame) => number, of = rs) => of.length ? of.reduce((a, r) => a + f(r), 0) / of.length : NaN
  const wins = rs.filter(r => r.result === 'win')
  return { n: rs.length, win: rs.length ? (100 * wins.length) / rs.length : NaN, len: avg(r => r.time), winLen: avg(r => r.time, wins), rifles: avg(r => r.riflesLost), specials: avg(r => r.specialsLost), olive: avg(r => r.oliveLost), losses: rs.filter(r => r.result !== 'win').map(r => r.wave) }
}
function compare(Y: LabGame[], G: LabGame[]) {
  const y = stats(Y), g = stats(G)
  const row = (label: string, a: number, b: number, fmt: (v: number) => string, goodUp: boolean | null) => {
    const cls = goodUp === null || !Number.isFinite(a) || !Number.isFinite(b) || Math.abs(a - b) < 1e-9 ? '' : (a > b) === goodUp ? 'better' : 'worse'
    return `<tr><td>${label}</td><td class="${cls}">${Number.isFinite(a) ? fmt(a) : 'n/a'}</td><td>${Number.isFinite(b) ? fmt(b) : '…'}</td></tr>`
  }
  const pct = (v: number) => `${Math.round(v)}%`, t = (v: number) => mmss(v), n0 = (v: number) => v.toFixed(0), n1 = (v: number) => v.toFixed(1)
  return `<table class="rep"><tr><th></th><th>Yours (${y.n})</th><th>Game (${g.n})</th></tr>` +
    row('Bot wins', y.win, g.win, pct, null) + row('Average length', y.len, g.len, t, null) + row('Length of a win', y.winLen, g.winLen, t, null) +
    row('Riflemen lost', y.rifles, g.rifles, n0, null) + row('Specials lost', y.specials, g.specials, n1, null) + row('Olive melted', y.olive, g.olive, n0, null) +
    `<tr><td>Losses reached wave</td><td>${y.losses.length ? y.losses.join(', ') : 'none'}</td><td>${g.n ? (g.losses.length ? g.losses.join(', ') : 'none') : '…'}</td></tr></table>`
}
function hotspots(Y: LabGame[]) {
  const by: Record<string, number> = {}, wave: Record<string, number> = {}
  for (const r of Y) { for (const [k, v] of Object.entries(r.fellIn)) by[k] = (by[k] ?? 0) + v / Y.length; for (const [k, v] of Object.entries(r.fellInWave)) wave[k] = (wave[k] ?? 0) + v / Y.length }
  const bars = (o: Record<string, number>, name: (k: string) => string, top: number) => {
    const list = Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, top), max = Math.max(1, ...list.map(([, v]) => v))
    return `<div class="hot">` + list.map(([k, v]) => `<span>${name(k)}</span><div class="bar"><i style="width:${(100 * v) / max}%"></i></div><span>${v.toFixed(0)}</span>`).join('') + `</div>`
  }
  const wname = mid === 'sandbox' ? 'wave' : 'ski wave'
  return `<h3>Where your men fell (a game on average)</h3>` + bars(by, k => k, 6) +
    `<h3>When they fell</h3>` + bars(wave, k => (k === '0' ? 'start' : `${wname} ${k}`), 8).replace(/grid-template-columns:44px/g, '')
}

// ---------------- watching the bot ----------------
let speed = 8, soundOn = false
function startWatch() {
  audioInit()
  const m = mission()
  const s = new Sim(m, { seed: (Math.random() * 1e9) | 0, powers: m.standardPowers, events: true })
  watching = { sim: s, bot: new Bot(s, 'commander'), acc: 0 }
  sel = null; hover = null; drag = null
  rend.hud = true; rend.setSim(s, true)
  $('watch').hidden = true; $('stopWatch').hidden = false
  $('tag').textContent = `Watching the commander bot play your ${m.name}. Drag to pan, wheel to zoom.`
}
function stopWatch() {
  watching = null; rend.hud = false
  $('watch').hidden = false; $('stopWatch').hidden = true; $('readout').textContent = ''
  rebuild(false); updateTag()
}
function watchReadout() {
  if (!watching) return
  const s = watching.sim, ms = s.ms
  const wave = mid === 'sandbox' ? `wave ${ms.wave ?? 0}/${SB().waves.length}` : `ski wave ${ms.wave ?? 0}/${FR().ski.length}`
  const res = s.over ? (s.over.result === 'win' ? `Bot won in ${mmss(s.over.t)}` : `Bot lost at ${mmss(s.over.t)}`) : mmss(s.t)
  $('readout').textContent = `${res} · ${wave} · khaki lost ${s.stats.kLost} · olive melted ${s.stats.oLost}`
}
function sound(kind: string, x?: number, _y?: number, r?: number) { if (soundOn && speed <= 2) sfx(kind, x == null ? 1 : 0.8, r) }

// ---------------- the loop ----------------
let last = performance.now(), roT = 0
function frame(now: number) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now
  if (watching && !document.hidden) {
    const w = watching, s = w.sim
    if (!s.over) {
      w.acc += dt * speed; let n = 0
      const t0 = performance.now()
      while (w.acc >= DT && n < 600 && performance.now() - t0 < 12) {
        s.tick(DT); w.acc -= DT; n++
        if (Math.floor(s.t * 2) !== Math.floor((s.t - DT) * 2)) w.bot.think()
      }
      if (w.acc > 0.5) w.acc = 0
    }
    for (const ev of s.drainEvents()) if (ev.e !== 'radio' && ev.e !== 'banner' && ev.e !== 'end') rend.apply(ev, sound)
    rend.step(dt * Math.min(speed, 4))
    roT -= dt; if (roT <= 0) { roT = 0.25; watchReadout() }
  } else rend.step(dt)
  rend.render({ squads: [], all: false }, null)
  if (!watching) overlay()
  requestAnimationFrame(frame)
}

// ---------------- buttons ----------------
function buildMissions() {
  $('missions').innerHTML = MIDS.map(m => { const M = MISSIONS.find(x => x.id === m)!; return `<button class="pick" data-m="${m}" aria-pressed="${m === mid}"><b>${M.name}</b><small></small></button>` }).join('')
  $('missions').querySelectorAll<HTMLElement>('button').forEach(b => b.addEventListener('click', () => {
    if (watching) stopWatch()
    mid = b.dataset.m as Mid; sel = null; hover = null; save()
    $('missions').querySelectorAll<HTMLElement>('button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.m === mid)))
    rend.view.init = false; rebuild(true); buildPane(); markChanges()
  }))
}
$('tools').innerHTML = TOOLS.map(t => `<button type="button" data-t="${t.id}">${t.label}</button>`).join('')
$('tools').querySelectorAll<HTMLElement>('button').forEach(b => b.addEventListener('click', () => setTool(b.dataset.t as Tool)))
;(['sectors', 'olive', 'cover'] as const).forEach(k => {
  const el = $(`show${k[0].toUpperCase()}${k.slice(1)}`) as HTMLInputElement
  el.addEventListener('change', () => { show[k] = el.checked })
})
$('fit').addEventListener('click', () => { rend.view.init = false; rend.resize() })
$('watch').addEventListener('click', startWatch)
$('stopWatch').addEventListener('click', stopWatch)
$('speed').addEventListener('click', () => { speed = speed === 1 ? 2 : speed === 2 ? 4 : speed === 4 ? 8 : speed === 8 ? 16 : 1; $('speed').textContent = `${speed}x` })
$('sound').addEventListener('click', () => { soundOn = !soundOn; $('sound').textContent = soundOn ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', String(soundOn)); if (soundOn) audioInit() })
$('play').addEventListener('click', () => { save(); window.open(`../play/?maplab=${mid}`, '_blank') })
$('reset').addEventListener('click', () => {
  ;(MAPS as any)[mid] = clone(DEF[mid]); sel = null; changed(true); buildPane()
})

/** JSON with one array item per line for lists of objects, so pasted cover lists stay readable. */
function pretty(v: unknown, ind = ''): string {
  if (Array.isArray(v)) {
    if (v.length && v.every(x => x && typeof x === 'object' && !Array.isArray(x))) return '[\n' + v.map(x => ind + '  ' + JSON.stringify(x)).join(',\n') + '\n' + ind + ']'
    return JSON.stringify(v)
  }
  if (v && typeof v === 'object') return '{\n' + Object.entries(v).map(([k, x]) => `${ind}  ${JSON.stringify(k)}: ${pretty(x, ind + '  ')}`).join(',\n') + '\n' + ind + '}'
  return JSON.stringify(v)
}
wireSend('maps', 'Map lab', () => Object.entries(diff()).flatMap(([m, sections]) =>
  Object.entries(sections!).map(([k, value]) => ({ file: 'src/data/maps.ts', path: ['MAPS', m, k], value }))))
$('copy').addEventListener('click', async () => {
  const d = diff(), n = Object.keys(d).length
  const text = n ? 'Map lab (changed sections, for src/data/maps.ts):\n' + pretty(d) : 'Map lab: no changes.'
  const out = $('copied')
  try { await navigator.clipboard.writeText(text); out.textContent = 'Copied. Paste it to Claude to put it in the game.' }
  catch (_) { const ta = $('copytext') as HTMLTextAreaElement; ta.hidden = false; ta.value = text; ta.select(); out.textContent = 'Copy the text below and paste it to Claude.' }
})
new ResizeObserver(() => rend.resize()).observe(cv)

buildMissions(); buildTabs(); setTool('select'); rebuild(true); buildPane(); markChanges()
;(window as any).__maps = { get sim() { return sim }, MAPS, diff, rend, get watching() { return watching } }
requestAnimationFrame(frame)
guardSliders()
