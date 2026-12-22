// The gear maker, inside the unit lab: every weapon, hat, pack, strap and tank part is a list of
// shapes (data/gear.ts). Pick a piece and a view, drag the points of a shape on the big grid, add,
// reorder and recolour shapes, and watch the soldier (or tank) wear it live. Save as new piece makes
// a copy that shows up in the soldiers' menus. Changes stay in this browser until Send to game.
import { GEAR, HATS, HULLS, PACKS, TANK_KIT, TURRETS, WORN, type GearPiece, type GearPt, type GearShape, type VehiclePart, type VPt, type VShape } from './data/gear'
import { LOOK } from './data/look'
import { PROPS } from './data/props'
import { mapLinks } from './ui/lab-link'
import { BIOMES } from './data/biomes'
import { drawPropShapes, propColor } from './render/props'
import { drawSheet } from './look-panel'
import * as F from './render/figures'
import type { Edit } from './ui/lab-send'

export const GEAR_ID = '@gear' // the roster entry
type Lib = 'GEAR' | 'HATS' | 'PACKS' | 'WORN' | 'TURRETS' | 'HULLS' | 'TANK_KIT' | 'PROPS'
type Obj = Record<string, any>
// newOk: a copy can be worn (soldiers pick weapons, hats, packs and turrets by name; straps, hulls and
// tank extras are switched on by name in the code, so a new one would never show)
const LIBS: { id: Lib; name: string; rec: Obj; vehicle: boolean; newOk: boolean }[] = [
  { id: 'GEAR', name: 'Weapons and fuel tanks', rec: GEAR, vehicle: false, newOk: true },
  { id: 'HATS', name: 'Hats', rec: HATS, vehicle: false, newOk: true },
  { id: 'PACKS', name: 'Packs', rec: PACKS, vehicle: false, newOk: true },
  { id: 'WORN', name: 'Straps and kit', rec: WORN, vehicle: false, newOk: false },
  { id: 'TURRETS', name: 'Tank turrets', rec: TURRETS, vehicle: true, newOk: true },
  { id: 'HULLS', name: 'Tank hull', rec: HULLS, vehicle: true, newOk: false },
  { id: 'TANK_KIT', name: 'Tank extras', rec: TANK_KIT, vehicle: true, newOk: false },
  { id: 'PROPS', name: 'Map props (scenery)', rec: PROPS, vehicle: false, newOk: true },
]
const libOf = (id: Lib) => LIBS.find(l => l.id === id)!
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v))
const DEFAULT: Record<Lib, Obj> = Object.fromEntries(LIBS.map(l => [l.id, clone(l.rec)])) as Record<Lib, Obj>
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

// ---------------- saved tinkering ----------------
const STORE = 'kao-gear-lab'
/** what differs from the game: whole pieces, changed or new, by library */
export function gearDiff(): Partial<Record<Lib, Obj>> {
  const out: Partial<Record<Lib, Obj>> = {}
  for (const l of LIBS) for (const [k, v] of Object.entries(l.rec)) if (!same(v, DEFAULT[l.id][k])) (out[l.id] ??= {})[k] = v
  return out
}
export const gearCount = () => Object.values(gearDiff()).reduce((n, o) => n + Object.keys(o ?? {}).length, 0)
export function saveGear() { try { localStorage.setItem(STORE, JSON.stringify(gearDiff())) } catch (_) { /* */ } }
export function loadGear() {
  try { const s = JSON.parse(localStorage.getItem(STORE) || '{}') as Obj; for (const l of LIBS) for (const [k, v] of Object.entries(s[l.id] ?? {})) l.rec[k] = v } catch (_) { /* */ }
}
export function resetGear() {
  for (const l of LIBS) { for (const k of Object.keys(l.rec)) if (!(k in DEFAULT[l.id])) delete l.rec[k]; for (const [k, v] of Object.entries(DEFAULT[l.id])) l.rec[k] = clone(v) }
  ed.key = Object.keys(libOf(ed.lib).rec)[0]; ed.shape = 0; ed.view = viewsOf()[0][0]
}
/** Send to game: each changed or new piece goes whole into data/gear.ts */
export function gearEdits(): Edit[] {
  const out: Edit[] = []
  for (const [lib, o] of Object.entries(gearDiff())) for (const [k, v] of Object.entries(o ?? {})) out.push({ file: lib === 'PROPS' ? 'src/data/props.ts' : 'src/data/gear.ts', path: [lib, k], value: v })
  return out
}

// ---------------- what's being edited ----------------
const ed = { lib: 'GEAR' as Lib, key: 'rifle', view: 'side', shape: 0, point: -1 }
try { Object.assign(ed, JSON.parse(localStorage.getItem(STORE + '-at') || '{}')) } catch (_) { /* */ }
const remember = () => { try { localStorage.setItem(STORE + '-at', JSON.stringify(ed)) } catch (_) { /* */ } }
const lib = () => libOf(ed.lib)
const piece = (): Obj => lib().rec[ed.key] ?? lib().rec[(ed.key = Object.keys(lib().rec)[0])]
/** a map prop: flat scenery seen from above, in the ground's own colours */
const isProp = () => ed.lib === 'PROPS'
const isBack = () => ed.lib === 'GEAR' && piece().on === 'back'
/** the views a piece has, with their names */
function viewsOf(): [string, string][] {
  if (lib().vehicle || isProp()) return [['shapes', 'Seen from above']]
  if (ed.lib === 'GEAR') return isBack() ? [['side', 'Side'], ['rear', 'Back'], ['end', 'Front (peeking out)']]
    : [['side', 'Side'], ['top', 'From above'], ['end', 'Muzzle at you'], ['low', 'Lying down, muzzle at you'], ['rear', 'Back end at you']]
  if (ed.lib === 'HATS') return [['side', 'Side'], ['front', 'Front'], ['back', 'Back']]
  if (ed.lib === 'PACKS') return [['back', 'Back'], ['kneel', 'Back, kneeling'], ['side', 'Side']]
  return [['front', 'Front'], ['back', 'Back'], ['side', 'Side'], ['torso', 'Leaning or lying']]
}
// a held piece's side and top views run along its length; everything else is drawn round a point
const lineView = () => ed.lib === 'GEAR' && !isBack() && (ed.view === 'side' || ed.view === 'top')
const list = (): (GearShape | VShape)[] => {
  const p = piece(); if (lib().vehicle || isProp()) return p.shapes
  if (!p[ed.view]) p[ed.view] = []
  return p[ed.view]
}
const shape = () => list()[ed.shape] as Obj | undefined

// ---------------- the big grid ----------------
let S = 10, OX = 0, OY = 0 // pixels per unit, screen position of (0, 0)
function frameOf(): { cx: number; cy: number; span: number } {
  const p = piece()
  if (lib().vehicle) return { cx: 0, cy: 0, span: ed.lib === 'HULLS' ? 46 : 30 }
  if (isProp()) return { cx: 0, cy: 0, span: 34 }
  if (lineView()) return { cx: p.len / 2, cy: 0, span: p.len + 12 }
  if (ed.lib === 'GEAR') return isBack() ? { cx: 0, cy: -3, span: 18 } : { cx: 0, cy: 0, span: 14 }
  if (ed.lib === 'HATS') return { cx: 0, cy: -2.5, span: 18 }
  if (ed.view === 'side') return { cx: -2, cy: -4, span: 22 }
  if (ed.view === 'torso') return { cx: 5, cy: 0, span: 20 }
  return { cx: 0, cy: -16, span: 30 }
}
// where a stored point sits on the grid: a held piece's pinned points count from the muzzle or the grip
const toUnit = (p: GearPt | VPt): [number, number] => [lineView() && p[2] === 1 ? piece().len + p[0] : p[0], p[1]]
const fromUnit = (p: GearPt | VPt, x: number, y: number) => { p[0] = lineView() && p[2] === 1 ? x - piece().len : x; p[1] = y }
const scr = (p: GearPt | VPt) => { const [x, y] = toUnit(p); return [OX + x * S, OY + y * S] }
// the points of a shape you can drag
function pointsOf(g: Obj | undefined): (GearPt | VPt)[] {
  if (!g) return []
  if (g.s === 'slab' || g.s === 'bar' || g.s === 'rod') return [g.a, g.b]
  if (g.s === 'poly' || g.s === 'block' || g.s === 'shadow') return g.pts
  if (g.s === 'gun') return []
  return [g.p]
}
const BG = '#dccb9e'
export function drawGearEditor(cv: HTMLCanvasElement) {
  const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1)
  if (!r.width || !r.height) return
  if (cv.width !== Math.round(r.width * dpr) || cv.height !== Math.round(r.height * dpr)) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr) }
  const ctx = cv.getContext('2d')!, f = frameOf()
  S = Math.min(r.width, r.height * 1.6) / f.span; OX = r.width / 2 - f.cx * S; OY = r.height / 2 - f.cy * S
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = isProp() ? propGround().ground.base : BG; ctx.fillRect(0, 0, r.width, r.height)
  // the grid: a line every unit, darker every five
  const x0 = Math.floor(-OX / S), x1 = Math.ceil((r.width - OX) / S), y0 = Math.floor(-OY / S), y1 = Math.ceil((r.height - OY) / S)
  for (let i = x0; i <= x1; i++) { ctx.fillStyle = i % 5 ? 'rgba(120,96,50,.13)' : 'rgba(120,96,50,.3)'; ctx.fillRect(OX + i * S, 0, 1, r.height) }
  for (let j = y0; j <= y1; j++) { ctx.fillStyle = j % 5 ? 'rgba(120,96,50,.13)' : 'rgba(120,96,50,.3)'; ctx.fillRect(0, OY + j * S, r.width, 1) }
  ctx.font = '600 13px "Barlow Condensed", "Arial Narrow", sans-serif'; ctx.fillStyle = '#6b5d3e'
  const P = LOOK.khaki as F.Pal
  if (lineView()) {
    ctx.strokeStyle = '#8a7a55'; ctx.setLineDash([7, 5]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(OX, OY); ctx.lineTo(OX + piece().len * S, OY); ctx.stroke(); ctx.setLineDash([])
    ctx.fillText('GRIP', OX - 12, OY + 18); ctx.fillText('MUZZLE', OX + piece().len * S - 20, OY + 18); ctx.fillText('↓ GROUND SIDE', OX + 4, r.height - 10)
  } else if (isProp()) {
    // its size: the circle the map lab's size is (half the length, for a long one)
    ctx.strokeStyle = 'rgba(60,50,30,.45)'; ctx.setLineDash([6, 5]); ctx.lineWidth = 1.2; ctx.beginPath()
    if (piece().long) { ctx.moveTo(OX - 10 * S, OY); ctx.lineTo(OX + 10 * S, OY) } else ctx.arc(OX, OY, 10 * S, 0, Math.PI * 2)
    ctx.stroke(); ctx.setLineDash([]); ctx.fillText(piece().long ? 'ITS LENGTH' : 'ITS SIZE', OX - 10 * S, OY - 10.6 * S)
  } else if (!lib().vehicle) ghost(ctx, dpr, P)
  F.setCtx(ctx)
  if (isProp()) { ctx.setTransform(S * dpr, 0, 0, S * dpr, OX * dpr, OY * dpr); drawPropShapes(ctx, list() as GearShape[], propGround()) }
  else if (lib().vehicle) drawPlan(ctx, dpr, P)
  else { ctx.setTransform(S * dpr, 0, 0, S * dpr, OX * dpr, OY * dpr); F.drawPieceView(piece() as GearPiece, ed.view, P, lineView()) }
  // handles: every point of the picked shape; the dragged one filled
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  const pts = pointsOf(shape()).map(scr)
  if (pts.length > 1) { ctx.strokeStyle = '#e8762c'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]); ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.setLineDash([]) }
  pts.forEach(([x, y], i) => { ctx.fillStyle = i === ed.point ? '#fff' : '#e8762c'; ctx.strokeStyle = i === ed.point ? '#e8762c' : '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke() })
}
// a faint soldier behind packs and straps, a faint head under hats, so you see where things sit
function ghost(ctx: CanvasRenderingContext2D, dpr: number, P: F.Pal) {
  ctx.save(); ctx.globalAlpha = 0.28; F.setCtx(ctx)
  if (ed.lib === 'HATS') { ctx.setTransform(S * dpr, 0, 0, S * dpr, OX * dpr, OY * dpr); F.ball(0, ed.view === 'back' ? 0.2 : 0, 2.4, P.light, P.ink, 0.7) }
  else if (ed.lib === 'PACKS' || ed.lib === 'WORN') {
    const view = ed.view === 'side' ? 'side' : ed.view === 'front' ? 'front' : ed.view === 'back' ? 'back' : null
    if (view) {
      const dy = view === 'side' ? 10 : 0 // side views sit on the hip (10 up from the feet)
      ctx.setTransform(S * dpr, 0, 0, S * dpr, OX * dpr, (OY + dy * S) * dpr)
      const kit = LOOK.kits.rifle as Obj, keep = { pack: kit.pack, canteen: kit.canteen, pouches: kit.pouches, bandolier: kit.bandolier, crossbelts: kit.crossbelts, radio: kit.radio, plates: kit.plates }
      Object.assign(kit, { pack: 'none', canteen: false, pouches: false, bandolier: false, crossbelts: false, radio: false, plates: false })
      try { F.figure('rifle', view, false, P, false, false, null, 'rifle') } finally { Object.assign(kit, keep) }
    }
  }
  ctx.restore()
}
// a tank part seen from above: footprints, the drum, the gun; z shows in the panel
function drawPlan(ctx: CanvasRenderingContext2D, dpr: number, P: F.Pal) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  const col = (c: string) => F.gearColor(c, P)
  ctx.fillText(ed.lib === 'HULLS' ? 'FRONT →' : 'AIM →', OX + 8 * S, OY - 14 * S)
  if (ed.lib !== 'HULLS') { ctx.strokeStyle = 'rgba(60,50,30,.35)'; ctx.setLineDash([6, 5]); ctx.strokeRect(OX - 15.5 * S, OY - 6 * S, 31 * S, 12 * S); ctx.setLineDash([]); ctx.fillText('THE HULL', OX - 15 * S, OY - 6.4 * S) }
  for (const g of list() as VShape[]) {
    ctx.lineWidth = 1.2; ctx.strokeStyle = P.ink
    const poly = (pts: VPt[]) => { ctx.beginPath(); pts.forEach((p, i) => { const [x, y] = scr(p); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y) }); ctx.closePath() }
    if (g.s === 'shadow') { poly(g.pts); ctx.fillStyle = 'rgba(70,48,18,.18)'; ctx.fill() }
    else if (g.s === 'block') { const draw = (flip: number) => { poly(g.pts.map(p => [p[0], p[1] * flip] as VPt)); ctx.fillStyle = col(g.top); ctx.fill(); ctx.stroke() }; if (g.pair === 'both') { ctx.globalAlpha = 0.45; draw(-1); ctx.globalAlpha = 1 } draw(1) }
    else if (g.s === 'drum') { const [x, y] = scr(g.p); ctx.fillStyle = col(g.top); ctx.beginPath(); ctx.arc(x, y, g.r * S, 0, Math.PI * 2); ctx.fill(); ctx.stroke() }
    else if (g.s === 'disc') { const [x, y] = scr(g.p); ctx.fillStyle = col(g.c); ctx.beginPath(); ctx.ellipse(x, y, g.rx * S, g.ry * S, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke() }
    else if (g.s === 'dot') { const [x, y] = scr(g.p); ctx.fillStyle = col(g.c); ctx.beginPath(); ctx.arc(x, y, g.r * S, 0, Math.PI * 2); ctx.fill(); ctx.stroke() }
    else if (g.s === 'rod') { const [a, b] = scr(g.a), [c, d] = scr(g.b); ctx.strokeStyle = col(g.c ?? 'ink'); ctx.lineWidth = g.w * S; ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke() }
    else if (g.s === 'gun') { ctx.strokeStyle = P.deep; ctx.lineWidth = g.w * S; ctx.beginPath(); ctx.moveTo(OX, OY); ctx.lineTo(OX + g.len * S, OY); ctx.stroke(); ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(OX + g.len * S, OY, g.muzzle * S, 0, Math.PI * 2); ctx.fill() }
  }
}
// dragging points: the picked shape's first, else any shape's nearest point picks that shape
export function attachGearEditor(cv: HTMLCanvasElement, onChange: () => void) {
  let drag = false
  const at = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
  cv.addEventListener('pointerdown', e => {
    const [mx, my] = at(e), near = (pts: (GearPt | VPt)[]) => { let best = -1, bd = 12; pts.forEach((p, i) => { const [x, y] = scr(p), d = Math.hypot(x - mx, y - my); if (d < bd) { bd = d; best = i } }); return best }
    let i = near(pointsOf(shape()))
    if (i < 0) for (let s = list().length - 1; s >= 0; s--) { const j = near(pointsOf(list()[s] as Obj)); if (j >= 0) { ed.shape = s; i = j; rebuild(); break } }
    ed.point = i; drag = i >= 0
    if (drag) { cv.setPointerCapture(e.pointerId); e.preventDefault() }
    rebuild()
  })
  cv.addEventListener('pointermove', e => {
    if (!drag) return
    const [mx, my] = at(e), step = e.shiftKey ? 0.5 : 0.05, snap = (v: number) => Math.round(v / step) * step
    const p = pointsOf(shape())[ed.point]; if (!p) return
    fromUnit(p, +snap((mx - OX) / S).toFixed(2), +snap((my - OY) / S).toFixed(2))
    if (ed.lib === 'GEAR' && lineView() && p[2] === 1) p[0] = +p[0].toFixed(2)
    saveGear(); onChange(); paintPoint()
  })
  const up = () => { if (drag) { drag = false; rebuild() } }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up)
}

// ---------------- the soldier (or tank) wearing it ----------------
/** draw the poses sheet of whoever wears the piece, with the piece put on for the moment */
export function drawGearPreview(cv: HTMLCanvasElement, t: number) {
  if (isProp()) { drawPropGrounds(cv); return }
  const p = piece(), kits = LOOK.kits as Obj, tank = LOOK.tank as Obj
  let who = 'rifle'; const undo: (() => void)[] = []
  const put = (o: Obj, k: string, v: unknown) => { const was = o[k]; o[k] = v; undo.push(() => { o[k] = was }) }
  if (ed.lib === 'GEAR') {
    if (ed.key === 'bayonet') put(kits.rifle, 'bayonet', true)
    else { who = p.fits in kits ? p.fits : 'rifle'; if (p.on === 'hands' && who !== 'flame' || p.on === 'back') put(kits[who], 'gun', ed.key) }
  } else if (ed.lib === 'HATS') put(kits.rifle, 'hat', ed.key)
  else if (ed.lib === 'PACKS') put(kits.rifle, 'pack', ed.key)
  else if (ed.lib === 'WORN') put(kits.rifle, ed.key, true)
  else { who = 'tank'; if (ed.lib === 'TURRETS') put(tank, 'turret', ed.key); if (ed.lib === 'TANK_KIT') put(tank, ed.key, true) }
  try { drawSheet(cv, who, t) } finally { undo.reverse().forEach(f => f()) }
}

/** a prop on each kind of ground, at the size the map lab starts it at */
function drawPropGrounds(cv: HTMLCanvasElement) {
  const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1)
  if (!r.width || !r.height) return
  if (cv.width !== Math.round(r.width * dpr) || cv.height !== Math.round(r.height * dpr)) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr) }
  const ctx = cv.getContext('2d')!, p = piece(), keys = Object.keys(BIOMES) as (keyof typeof BIOMES)[], w = r.width / keys.length
  // as big as the map lab starts it, but never bigger than a tile
  const k = Math.min(p.size?.[2] ?? 40, w * (p.long ? 0.42 : 0.36), r.height * 0.36) / 10
  keys.forEach((b, i) => {
    const L = BIOMES[b]
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = L.ground.base; ctx.fillRect(i * w, 0, w, r.height)
    ctx.fillStyle = 'rgba(40,32,20,.6)'; ctx.font = '600 12px "Barlow Condensed", "Arial Narrow", sans-serif'; ctx.fillText(L.name.toUpperCase(), i * w + 8, r.height - 10)
    ctx.setTransform(k * dpr, 0, 0, k * dpr, (i * w + w / 2) * dpr, (r.height / 2) * dpr)
    drawPropShapes(ctx, p.shapes, L)
  })
}
/** the ground the editor shows a prop on: the one it's made for */
const propGround = () => BIOMES[(piece().ground as keyof typeof BIOMES) ?? 'desert'] ?? BIOMES.desert

// ---------------- the shapes list, under the grid ----------------
const KINDS: Record<string, string> = { slab: 'Slab', bar: 'Bar', ball: 'Ball', box: 'Box', ell: 'Ellipse', poly: 'Outline', block: 'Block', drum: 'Round turret', disc: 'Disc', dot: 'Dot', rod: 'Rod', gun: 'Main gun', shadow: 'Shadow' }
const COLOR_NAME: Record<string, string> = { col: 'body', deep: 'shade', light: 'light', ink: 'line', steel: 'steel', brass: 'brass', shine: 'shine', flame: 'flame', tread: 'treads' }
// a prop's colours: the ground's own, so it sits right on every map
const PROP_COLORS: [string, string][] = [['ground', 'ground'], ['snow', 'snow or ground'], ['snowfall', 'snow, if snowy'], ['water', 'water'], ['waterEdge', 'water edge'], ['ripple', 'ripples'], ['pools', 'mud'], ['reeds', 'reeds'], ['shade', 'shadow'], ['ink', 'outline']]
const PROP_NAMES: Record<string, string> = Object.fromEntries(PROP_COLORS)
const colorOf = (g: Obj) => g.c ?? g.top ?? (isProp() ? (g.s === 'bar' || g.open ? 'ink' : 'shade') : g.s === 'bar' || g.s === 'rod' ? 'ink' : g.s === 'gun' ? 'deep' : 'deep')
let listBox: HTMLElement | null = null, panelBox: HTMLElement | null = null, changedCb: () => void = () => {}
function newShape(kind: string): Obj {
  const g = newShapeOf(kind)
  // a prop has no army colours: a plain grey to start, outlines and strokes in the outline colour
  if (isProp()) g.c = g.s === 'bar' ? 'ink' : '#8d8a80'
  return g
}
function newShapeOf(kind: string): Obj {
  const f = frameOf(), cx = +f.cx.toFixed(1), cy = +f.cy.toFixed(1), name = `New ${KINDS[kind].toLowerCase()}`
  switch (kind) {
    case 'slab': return { s: 'slab', a: [cx - 3, cy], b: [cx + 3, cy], w: 1.5, c: 'deep', name }
    case 'bar': return { s: 'bar', a: [cx - 3, cy], b: [cx + 3, cy], w: 1, c: 'ink', name }
    case 'ball': return { s: 'ball', p: [cx, cy], r: 1.2, c: 'deep', line: 0.6, name }
    case 'box': return { s: 'box', p: [cx - 2, cy - 1.5], w: 4, h: 3, c: 'deep', r: 0.5, line: 0.6, name }
    case 'ell': return { s: 'ell', p: [cx, cy], rx: 2, ry: 1.4, c: 'col', line: 0.6, name }
    case 'poly': return { s: 'poly', pts: [[cx - 2, cy - 2], [cx + 2, cy - 2], [cx + 2, cy + 2], [cx - 2, cy + 2]], c: 'deep', line: 0.6, name }
    case 'block': return { s: 'block', pts: [[4, 3], [4, -3], [-4, -3], [-4, 3]], z0: ed.lib === 'HULLS' ? 2 : 0, z1: 3, top: 'light', side: 'deep', name }
    case 'drum': return { s: 'drum', p: [0, 0], r: 4, z0: 0, z1: 3, top: 'light', side: 'deep', k: 0.9, name }
    case 'disc': return { s: 'disc', p: [0, 0], z: 4.5, rx: 2, ry: 1.2, c: 'col', ink: 'deep', line: 0.6, name }
    case 'dot': return { s: 'dot', p: [0, 0, 3], r: 0.8, c: 'deep', line: 0.4, name }
    default: return { s: 'rod', a: [0, 0, 5], b: [6, 0, 5], w: 1, c: 'ink', name }
  }
}
function buildList() {
  const box = listBox; if (!box) return
  box.innerHTML = ''
  const head = document.createElement('div'); head.className = 'gl-head'
  head.innerHTML = '<h2>Shapes in this view, drawn top to bottom</h2>'
  const adds = document.createElement('div'); adds.className = 'gl-adds'
  for (const k of lib().vehicle ? ['block', 'drum', 'disc', 'dot', 'rod'] : ['slab', 'bar', 'ball', 'box', 'ell', 'poly']) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = '+ ' + KINDS[k]
    b.addEventListener('click', () => { list().push(newShape(k) as never); ed.shape = list().length - 1; ed.point = -1; edited(true) }); adds.appendChild(b)
  }
  head.appendChild(adds); box.appendChild(head)
  const P = LOOK.khaki as Obj
  list().forEach((g0, i) => {
    const g = g0 as Obj, row = document.createElement('div'); row.className = 'gl-row' + (i === ed.shape ? ' on' : '')
    const c = colorOf(g), sw = isProp() ? propColor(c, propGround()) : P[c] ?? (c === 'steel' ? '#8c8a7c' : c === 'brass' ? '#b89a4a' : c === 'shine' ? '#fff8e6' : c === 'flame' ? '#ffaa3c' : c)
    row.innerHTML = `<span class="gl-n">${i + 1}</span><span>${KINDS[g.s] ?? g.s}</span><span class="gl-name"><i class="sw" style="background:${sw}"></i><b></b></span><span class="gl-c">${(isProp() ? PROP_NAMES[c] : COLOR_NAME[c]) ?? c}</span>`
    row.querySelector('b')!.textContent = g.name ?? `${KINDS[g.s] ?? g.s} ${i + 1}`
    const tools = document.createElement('span'); tools.className = 'gl-tools'
    const tool = (label: string, title: string, run: () => void, off = false) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.title = title; b.disabled = off; b.addEventListener('click', e => { e.stopPropagation(); run() }); tools.appendChild(b) }
    const L = list() as Obj[]
    tool('▲', 'Draw earlier (further back)', () => { [L[i - 1], L[i]] = [L[i], L[i - 1]]; ed.shape = i - 1; edited(true) }, i === 0)
    tool('▼', 'Draw later (on top)', () => { [L[i + 1], L[i]] = [L[i], L[i + 1]]; ed.shape = i + 1; edited(true) }, i === L.length - 1)
    tool('Copy', 'Make a copy just after it', () => { L.splice(i + 1, 0, clone(g)); ed.shape = i + 1; edited(true) })
    tool('✕', 'Delete it', () => { L.splice(i, 1); ed.shape = Math.max(0, Math.min(ed.shape, L.length - 1)); ed.point = -1; edited(true) }, g.s === 'gun')
    row.appendChild(tools)
    row.addEventListener('click', () => { ed.shape = i; ed.point = -1; rebuild() })
    box.appendChild(row)
  })
  if (!list().length) { const p = document.createElement('p'); p.className = 'note'; p.textContent = ed.lib === 'GEAR' && ed.view !== 'side' ? 'Empty: this view borrows another one (from above borrows the side, lying down borrows muzzle at you, back end borrows muzzle at you).' : 'No shapes yet: add one above.'; box.appendChild(p) }
}

// ---------------- the right-hand panel ----------------
let uid = 0
function row(box: HTMLElement, cls = 'srow') { const r = document.createElement('div'); r.className = cls; box.appendChild(r); return r }
function h(box: HTMLElement, text: string, note = '') { const e = document.createElement('h2'); e.textContent = text; box.appendChild(e); if (note) { const p = document.createElement('p'); p.className = 'note'; p.textContent = note; box.appendChild(p) } }
function select(box: HTMLElement, label: string, opts: [string, string][], get: () => string, set: (v: string) => void) {
  const r = row(box, 'srow sel'), id = 'g' + uid++
  r.innerHTML = `${label ? `<label for="${id}"></label>` : ''}<select id="${id}"></select>`
  if (label) r.querySelector('label')!.textContent = label
  const s = r.querySelector('select')!
  for (const [v, t] of opts) { const o = document.createElement('option'); o.value = v; o.textContent = t; s.appendChild(o) }
  s.value = get(); s.addEventListener('change', () => set(s.value))
}
function slider(box: HTMLElement, label: string, get: () => number, set: (v: number) => void, min: number, max: number, step: number) {
  const r = row(box), id = 'g' + uid++
  r.innerHTML = `<label for="${id}"></label><span class="sv"></span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}">`
  r.querySelector('label')!.textContent = label
  const inp = r.querySelector('input')!, sv = r.querySelector('.sv')!, paint = () => { sv.textContent = String(+get().toFixed(2)) }
  inp.value = String(get()); paint()
  inp.addEventListener('input', () => { set(+inp.value); paint(); edited(false) })
}
function check(box: HTMLElement, label: string, get: () => boolean, set: (v: boolean) => void) {
  const r = row(box, 'srow check'), id = 'g' + uid++
  r.innerHTML = `<input type="checkbox" id="${id}"><label for="${id}"></label>`; r.querySelector('label')!.textContent = label
  const c = r.querySelector('input')!; c.checked = get(); c.addEventListener('change', () => { set(c.checked); edited(true) })
}
function text(box: HTMLElement, label: string, get: () => string, set: (v: string) => void) {
  const r = row(box, 'srow sel'), id = 'g' + uid++
  r.innerHTML = `<label for="${id}"></label><input type="text" id="${id}">`; r.querySelector('label')!.textContent = label
  const t = r.querySelector('input')!; t.value = get(); t.addEventListener('change', () => { set(t.value.trim()); edited(true) })
}
function chips(box: HTMLElement, opts: [string, string][], get: () => string, set: (v: string) => void) {
  const c = document.createElement('div'); c.className = 'chips'; box.appendChild(c)
  for (const [v, t] of opts) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute('aria-pressed', String(get() === v)); b.addEventListener('click', () => set(v)); c.appendChild(b) }
}
function buttons(box: HTMLElement, list: [string, () => void, boolean?][]) {
  const c = document.createElement('div'); c.className = 'chips'; box.appendChild(c)
  for (const [t, run, off] of list) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.disabled = !!off; b.addEventListener('click', run); c.appendChild(b) }
}
const COLORS = (vehicle: boolean): [string, string][] => [['col', 'body'], ['deep', 'shade'], ['light', 'light'], ['ink', 'line'], ['steel', 'steel'], ['brass', 'brass'], ...(vehicle ? [['tread', 'treads'] as [string, string]] : [['shine', 'shine'], ['flame', 'flame']] as [string, string][])]
function colorPicker(box: HTMLElement, label: string, get: () => string, set: (v: string) => void, vehicle: boolean) {
  h(box, label)
  const opts = isProp() ? PROP_COLORS : COLORS(vehicle), c = document.createElement('div'); c.className = 'chips'; box.appendChild(c)
  for (const [v, t] of opts) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute('aria-pressed', String(get() === v)); b.addEventListener('click', () => { set(v); edited(true) }); c.appendChild(b) }
  const own = document.createElement('input'); own.type = 'color'; own.title = 'Its own colour: stays the same in both armies'
  own.value = /^#[0-9a-f]{6}$/i.test(get()) ? get() : '#222222'; if (isProp()) own.title = 'Its own colour, the same on every ground'; own.addEventListener('change', () => { set(own.value); edited(true) }); c.appendChild(own)
}

export function buildGearPanel(box: HTMLElement, onChange: () => void) {
  panelBox = box; changedCb = onChange; box.innerHTML = ''
  const L = lib(), p = piece(), isNewPiece = !(ed.key in DEFAULT[ed.lib])
  h(box, 'Piece')
  select(box, '', LIBS.map(l => [l.id, l.name]), () => ed.lib, v => { ed.lib = v as Lib; ed.key = Object.keys(lib().rec)[0]; ed.view = viewsOf()[0][0]; ed.shape = 0; ed.point = -1; rebuild() })
  select(box, '', Object.entries(L.rec).map(([k, g]) => [k, (g as Obj).name + (k in DEFAULT[ed.lib] ? '' : ' (new)')]), () => ed.key, v => { ed.key = v; if (!viewsOf().some(([w]) => w === ed.view)) ed.view = viewsOf()[0][0]; ed.shape = 0; ed.point = -1; rebuild() })
  buttons(box, [
    ['Save as new piece', () => {
      let n = 1; while (`custom${n}` in L.rec) n++
      L.rec[`custom${n}`] = { ...clone(p), name: `${p.name} (copy)` }; if (isProp()) delete L.rec[`custom${n}`].ground; ed.key = `custom${n}`; edited(true)
    }, !L.newOk],
    [isNewPiece ? 'Delete piece' : 'Reset piece', () => {
      if (isNewPiece) { delete L.rec[ed.key]; ed.key = Object.keys(L.rec)[0] } else L.rec[ed.key] = clone(DEFAULT[ed.lib][ed.key])
      ed.shape = 0; ed.point = -1; edited(true)
    }, !isNewPiece && same(p, DEFAULT[ed.lib][ed.key])],
  ])
  if (!L.newOk) { const n = document.createElement('p'); n.className = 'note'; n.textContent = 'These are switched on by name in the game, so you can change them but not add new ones here.'; box.appendChild(n) }
  text(box, 'Name in the menus', () => p.name, v => { if (v) p.name = v })
  if (ed.lib === 'GEAR' && p.on === 'hands') {
    select(box, 'Who can carry it', [['rifle', 'Rifleman'], ['mg', 'Machine gunner'], ['bazooka', 'Bazookaman'], ['engineer', 'Engineer'], ...(p.fits === 'flame' ? [['flame', 'Flamer (his wand)'] as [string, string]] : [])], () => p.fits, v => { p.fits = v; edited(true) })
  }
  if (isProp()) {
    h(box, 'On the map', 'The map lab offers every prop here. Sizes are in map pixels.')
    { const maps = mapLinks(c => !!c.props?.some(q => q.k === ed.key), 'picked'), n = document.createElement('p'); n.className = 'note'; n.innerHTML = maps ? `Placed on: ${maps}` : 'Not placed on any map yet.'; box.appendChild(n) }
    const sz = p.size as number[]
    slider(box, 'Smallest size', () => sz[0], v => { sz[0] = v; sz[1] = Math.max(sz[1], v); sz[2] = Math.max(sz[2], v) }, 4, 400, 2)
    slider(box, 'Largest size', () => sz[1], v => { sz[1] = v; sz[0] = Math.min(sz[0], v); sz[2] = Math.min(sz[2], v) }, 4, 600, 2)
    slider(box, 'Size it starts at', () => sz[2], v => { sz[2] = Math.max(sz[0], Math.min(sz[1], v)) }, 4, 600, 2)
    select(box, 'Waits in the Prop tool on', [['', 'No ground (pick it from the menu)'], ['desert', 'Desert'], ['swamp', 'Swamp'], ['alpine', 'Alpine'], ['urban', 'Town']], () => p.ground ?? '', v => {
      // one prop per ground: another that waited there steps aside
      if (v) { for (const q of Object.values(L.rec) as Obj[]) if (q !== p && q.ground === v) delete q.ground; p.ground = v } else delete p.ground
      edited(true)
    })
    check(box, 'Long: drawn along a line (its size is half its length)', () => !!p.long, v => { if (v) p.long = true; else delete p.long })
    check(box, 'Hollow: picked in the map lab by its rim only', () => !!p.hollow, v => { if (v) p.hollow = true; else delete p.hollow })
    text(box, 'A word on it in the map lab', () => p.note ?? '', v => { if (v) p.note = v; else delete p.note })
  }
  if (lineView() || (ed.lib === 'GEAR' && p.on !== 'back')) slider(box, 'Length it is drawn at', () => p.len, v => { p.len = v }, 2, 30, 0.5)
  if (!L.vehicle && !isProp()) {
    h(box, 'View')
    chips(box, viewsOf(), () => ed.view, v => { ed.view = v; ed.shape = 0; ed.point = -1; rebuild() })
    const others = viewsOf().filter(([v]) => v !== ed.view && (p[v]?.length ?? 0) > 0)
    if (others.length) select(box, 'Copy every shape from another view', [['', 'Pick a view…'], ...others], () => '', v => { if (v) { p[ed.view] = clone(p[v]); ed.shape = 0; edited(true) } })
  }
  const g = shape()
  if (!g) { h(box, 'No shape picked', 'Add one under the grid, or click one in the list.'); return }
  h(box, `Picked: ${g.name ?? KINDS[g.s]}`, 'Drag its orange points on the grid. Hold Shift to snap to half units.')
  text(box, 'Its name', () => g.name ?? '', v => { if (v) g.name = v; else delete g.name })
  const num = (label: string, k: string, min: number, max: number, step: number) => slider(box, label, () => g[k] ?? 0, v => { g[k] = v }, min, max, step)
  if (g.s === 'slab' || g.s === 'bar' || g.s === 'rod') num('Width', 'w', 0.1, 10, 0.05)
  if (g.s === 'ball' || g.s === 'drum' || g.s === 'dot') num('Radius', 'r', 0.1, 10, 0.05)
  if (g.s === 'box') { num('Width', 'w', 0.1, 12, 0.05); num('Height', 'h', 0.1, 12, 0.05); num('Round corners', 'r', 0, 3, 0.05) }
  if (g.s === 'ell' || g.s === 'disc') { num('Width (radius)', 'rx', 0.1, 10, 0.05); num('Height (radius)', 'ry', 0.1, 10, 0.05) }
  if (g.s === 'ell') { num('Arc from (degrees)', 'a0', 0, 360, 1); slider(box, 'Arc to (degrees)', () => g.a1 ?? 360, v => { g.a1 = v }, 0, 360, 1); num('Turn (degrees)', 'rot', -90, 90, 1) }
  if (g.s === 'block' || g.s === 'drum') {
    num('Bottom height', 'z0', 0, 12, 0.1)
    if (g.z1 === 'top') check(box, 'Up to the top of the hull (follows hull height)', () => true, v => { g.z1 = v ? 'top' : 9 })
    else { num('Top height', 'z1', 0, 14, 0.1); if (ed.lib === 'HULLS') check(box, 'Up to the top of the hull (follows hull height)', () => false, v => { if (v) g.z1 = 'top' }) }
  }
  if (g.s === 'disc') num('Height it lies at', 'z', 0, 12, 0.1)
  if (g.s === 'dot' || g.s === 'rod') {
    const pts = g.s === 'dot' ? [g.p] : [g.a, g.b]
    pts.forEach((pt: number[], i: number) => slider(box, pts.length > 1 ? `Height of point ${i + 1}` : 'Height', () => pt[2] ?? 0, v => { pt[2] = v }, 0, 14, 0.1))
  }
  if (g.s === 'gun') { num('Height', 'z', 0, 8, 0.1); num('Length', 'len', 4, 40, 0.5); num('Thickness', 'w', 0.5, 8, 0.1); num('Muzzle', 'muzzle', 0, 5, 0.1) }
  if (g.s === 'block') {
    colorPicker(box, 'Top colour', () => g.top, v => { g.top = v }, true); colorPicker(box, 'Side colour', () => g.side, v => { g.side = v }, true)
    if (ed.lib === 'HULLS') { check(box, 'Track (road wheels and rolling treads)', () => !!g.track, v => { if (v) g.track = true; else delete g.track }) }
    select(box, 'Sides', [['', 'Just this one'], ['both', 'A mirrored copy on the far side too'], ['near', 'Only on the side facing you']], () => g.pair ?? '', v => { if (v) g.pair = v; else delete g.pair; edited(true) })
  } else if (g.s === 'drum') { colorPicker(box, 'Top colour', () => g.top, v => { g.top = v }, true); colorPicker(box, 'Side colour', () => g.side, v => { g.side = v }, true) }
  else if (g.s !== 'gun' && g.s !== 'shadow') colorPicker(box, 'Colour', () => colorOf(g), v => { g.c = v }, L.vehicle)
  if (['ball', 'box', 'ell', 'poly', 'disc', 'dot'].includes(g.s)) num(g.open ? 'Line width' : 'Outline width (0 = none)', 'line', 0, 2, 0.05)
  if (g.s === 'ell' || g.s === 'poly') check(box, 'Just the line, not filled', () => !!g.open, v => { if (v) g.open = true; else delete g.open })
  if (g.s === 'ell') check(box, 'Close an arc with a straight edge', () => !!g.close, v => { if (v) g.close = true; else delete g.close })
  if (colorOf(g) === 'shine' || (g.s === 'drum')) num('Shine brightness', 'k', 0, 2, 0.05)
  if (isProp()) slider(box, 'Opacity', () => g.o ?? 1, v => { if (v >= 1) delete g.o; else g.o = v }, 0.05, 1, 0.05)
  if (!L.vehicle && !isProp()) check(box, 'Only while firing', () => !!g.lit, v => { if (v) g.lit = true; else delete g.lit })
  if (g.s === 'poly') {
    buttons(box, [
      ['Add a point', () => { const i = ed.point >= 0 ? ed.point : g.pts.length - 1, a = g.pts[i], b = g.pts[(i + 1) % g.pts.length]; g.pts.splice(i + 1, 0, [+((a[0] + b[0]) / 2).toFixed(2), +((a[1] + b[1]) / 2).toFixed(2), ...(a[2] ? [a[2]] : [])]); ed.point = i + 1; edited(true) }],
      ['Delete the point', () => { g.pts.splice(ed.point, 1); g.curve = (g.curve ?? []).filter((c: number) => c < g.pts.length - 1); g.cubic = (g.cubic ?? []).filter((c: number) => c < g.pts.length - 2); ed.point = -1; edited(true) }, ed.point < 0 || g.pts.length <= 3],
    ])
    if (ed.point > 0 && ed.point < g.pts.length - 1) check(box, 'This point bends the line (a curve handle)', () => (g.curve ?? []).includes(ed.point), v => { const c = new Set<number>(g.curve ?? []); if (v) c.add(ed.point); else c.delete(ed.point); if (c.size) g.curve = [...c].sort((a, b) => a - b); else delete g.curve })
  }
  // a held piece: a point can stretch with the gun, or keep its distance from the muzzle or the grip
  const pt = pointsOf(g)[ed.point] as GearPt | undefined
  if (lineView() && pt) {
    h(box, `Point ${ed.point + 1}`, 'When a soldier\'s gun is longer or shorter: stretch with it, or stay put by the muzzle or the grip.')
    const pin = pt[2] === 1 ? 'muzzle' : pt[2] === -1 ? 'grip' : 'stretch'
    chips(box, [['stretch', 'Stretches'], ['muzzle', 'By the muzzle'], ['grip', 'By the grip']], () => pin, v => {
      const [x] = toUnit(pt), len = piece().len
      pt.length = 2; if (v === 'muzzle') pt.push(1); if (v === 'grip') pt.push(-1)
      pt[0] = +(v === 'muzzle' ? x - len : x).toFixed(2); edited(true)
    })
  }
}

// ---------------- wiring ----------------
let paintPoint = () => {}
function edited(full: boolean) { saveGear(); changedCb(); if (full) rebuild() }
function rebuild() { remember(); buildList(); if (panelBox) buildGearPanel(panelBox, changedCb) }
export function mountGear(listEl: HTMLElement, tagEl: HTMLElement) {
  listBox = listEl
  paintPoint = () => { tagEl.textContent = `${piece().name} · ${(viewsOf().find(([v]) => v === ed.view) ?? ['', ''])[1]} · drag a point` }
  paintPoint(); buildList()
}
/** the tag over the preview */
export const gearPrevTag = () => isProp() ? 'On every ground, at its start size' : 'On the soldier, live'
export function gearTag() { return `${piece().name} · ${lib().vehicle ? 'seen from above' : (viewsOf().find(([v]) => v === ed.view) ?? ['', ''])[1].toLowerCase()} · drag a point` }
