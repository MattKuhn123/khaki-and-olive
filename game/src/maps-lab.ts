// The map and mission lab: move a mission's objectives, cover, sector lines and olive around,
// script olive's steps and the briefing folder's pencil marks, then see what it does: watch the commander bot play it on the map, run a bot
// report against the game's own version, or open it in the real game. Everything it edits is
// MAPS in src/data/maps.ts, which the real missions read. "Copy settings" gives the changed
// sections to paste to Claude; nothing is saved to the game from here.
// Boot camp is here too (MAPS.bootcamp): its ground, plus a Drills tab for the drill order, each
// drill's olive and every line Command says.
import { themeId } from './audio/theme'
import { INTELS } from './data/intel'
import { THEMES } from './data/songs'
import { audioInit, sfx } from './audio/audio'
import { Bot, type BotStyle } from './bot/bot'
import { loadPlans, needsWho, PlanBot, storePlans, type Do, type Plan, type Step, type When } from './bot/plan'
import { inTargetLength, measuredTier, TIER_LABEL, TIERS, TOOLKIT, type Tier } from './sim/difficulty'
import type { LabGame } from './bot/lab-games'
import { BRIEFINGS, type Briefing, type Mark, type MarkSide } from './data/briefings'
import { MAPS, oliveSteps, PROP_KINDS, type Biome, type BootDrill, type BootKind, type BootMap, type CustomMap, type GarrisonSpec, type MapBase, type OliveDo, type OliveStep, type OliveWhen, type OliveWho, type Prop, type PropKind } from './data/maps'
import { dropPitch, labMaps } from './data/maplab-save'
import { BOOT_KINDS, BOOT_STEPS, bootcamp, dropCutDrills, placeDrillOlive } from './missions/bootcamp'
import { MAP_SIZE, overRecommended, resizeMap, resizeMarks } from './data/map-size'
import { POWERS } from './data/powers'
import { bodyOf, rowOf, STATS, type PowerId, type UnitKind } from './data/stats'
import { guardSliders } from './lab-touch'
import { allMissions } from './missions'
import { goalName, oliveProblems } from './missions/custom'
import { inPoly } from './sim/world'
import { segPointDist } from './sim/geom'
import type { ObstacleSpec } from './missions/types'
import { BIOMES } from './data/biomes'
import { Renderer } from './render/renderer'
import type { Pt } from './sim/geom'
import { gridFor, sectorAt, sectorCenter, sectorName } from './sim/sectors'
import { DT, Sim } from './sim/sim'
import { deleteRecent, deleteReplay, describe as describeOrder, makeReplay, MAX_RECENT, Player, recentReplays, renameReplay, replayDrift, savedReplays, saveReplay, type Replay } from './sim/replay'
import type { Unit } from './sim/types'
import ReportWorker from './maps-worker?worker&inline'
import { mountLabNav } from './ui/lab-nav'
import { smallEdits, wireSend } from './ui/lab-send'
import { briefingFor, drawBriefMap, marksSvg } from './ui/dossier'
import { arrowPath, hitMark, markName, movedMark, noteBox, resizedMark, sizeHandleOf, type MarkHit } from './ui/marks-edit'
mountLabNav('maps')

/** 'bootcamp', or the id of a map in MAPS.custom ('sandbox', 'frost', or 'c-...' for one made here). */
type Mid = string
const $ = (id: string) => document.getElementById(id)!
const clone = <T>(o: T): T => JSON.parse(JSON.stringify(o))
const esc = (s: string) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const round = (v: number) => Math.round(v)
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`
const parseT = (v: string) => { const m = /^\s*(\d+)\s*:\s*(\d{1,2})\s*$/.exec(v); return m ? +m[1] * 60 + +m[2] : Number(v) }
/** Boot camp has its own map format and its own tab; every other mission is a map in MAPS.custom. */
const MIDS: Mid[] = ['bootcamp']
const KINDS: UnitKind[] = ['rifle', 'mg', 'bazooka', 'flame', 'tank', 'ltank']
const KIND_NAME: Record<string, string> = { rifle: 'Rifle', mg: 'MG', bazooka: 'Bazooka', flame: 'Flamer', tank: 'Tank', ltank: 'Light tank' }
const POWER_IDS = Object.keys(STATS.powers) as PowerId[]
/** The call-in specials, in the game's order (STATS.specials). */
const SPECIAL_IDS = Object.keys(STATS.specials)
/** The squads a map brings: its own roster, else two rifle squads that start and every special it offers arriving later. */
function effectiveRoster(d: { roster?: { id: string; start?: boolean }[]; specials?: string[] }): { id: string; start?: boolean }[] {
  if (d.roster) return d.roster
  const sp = (d.specials ?? SPECIAL_IDS).filter(k => STATS.specials[k] && !isEngineers(k))
  return [{ id: 'rifles', start: true }, { id: 'rifles', start: true }, ...sp.map(id => ({ id }))].slice(0, STATS.fieldCap)
}
const isEngineers = (k: string) => STATS.specials[k].men.every(m => STATS.units[m]?.engineer)

// ---------------- the data being edited ----------------
// DEF is the game's own version. Edits stay in this browser (only the changed sections are kept).
const DEF = clone(MAPS) as any
/** The briefing folders (commander's orders + grease-pencil marks), the game's and the lab's. */
const DEFB = clone(BRIEFINGS) as Record<string, Briefing>
const BRIEF = clone(BRIEFINGS) as Record<string, Briefing>
const SAVE = 'kao2-maplab'
let mid: Mid = MAPS.custom[0]?.id ?? 'bootcamp', tab = 'picked'
try {
  const s = JSON.parse(localStorage.getItem(SAVE) || 'null')
  if (s?.changes) for (const m of MIDS) for (const [k, v] of Object.entries(s.changes[m] ?? {})) if (k in (MAPS as any)[m] || k === 'tier' || k === 'specials' || k === 'roster' || k === 'reserves') (MAPS as any)[m][k] = v
  dropCutDrills(MAPS.bootcamp)
  // every other map: the lab keeps its whole list
  dropPitch(MAPS.bootcamp.briefing)
  const list = labMaps(s); if (list) MAPS.custom = list
  // maps kept here from before olive steps: their waves become steps
  for (const c of MAPS.custom) if (!c.olive) { c.olive = oliveSteps(c); delete c.waves }
  if (s?.briefs && typeof s.briefs === 'object') Object.assign(BRIEF, s.briefs)
  if (MIDS.includes(s?.mid) || MAPS.custom.some(c => c.id === s?.mid)) mid = s.mid
  if (typeof s?.tab === 'string') tab = s.tab === 'mission' ? 'ground' : s.tab
} catch (_) { /* */ }
const isCustom = (m: Mid = mid) => m !== 'bootcamp'
/** A mission's map: boot camp's, or one in the list. */
const mapOf = (m: Mid, root: any = MAPS) => (isCustom(m) ? root.custom.find((c: CustomMap) => c.id === m) : root[m])
const D = () => mapOf(mid) as MapBase & Partial<CustomMap> & Partial<BootMap>
const C = () => mapOf(mid) as CustomMap
/** The game's own version of a mission's map (none for a map made here and not sent yet). */
const DEFof = (m: Mid = mid) => mapOf(m, DEF) as any
const BC = () => MAPS.bootcamp
const isBoot = (m: Mid = mid) => m === 'bootcamp'
const missionOf = (m: Mid) => (isBoot(m) ? bootcamp : allMissions().find(x => x.id === m)!)
const mission = () => missionOf(mid)
const allMids = () => [...MIDS, ...MAPS.custom.map(c => c.id)]

/** The sections that differ from the game, per mission (every section of a new map). */
function diff() {
  const out: Record<Mid, Record<string, unknown>> = {}
  for (const m of allMids()) {
    const now = mapOf(m), was = DEFof(m)
    for (const k of Object.keys(now)) if (!was || !same(now[k], was[k])) (out[m] ??= {})[k] = now[k]
  }
  return out
}
/** Maps deleted here that the game still has. */
const deleted = () => (DEF.custom as CustomMap[]).filter(c => !MAPS.custom.some(x => x.id === c.id)).map(c => c.name)
/** The briefing folders of the missions the lab has now (a deleted map's folder goes with it). */
const briefsNow = () => Object.fromEntries(Object.entries(BRIEF).filter(([k]) => allMids().includes(k)))
/** The briefing folders that differ from the game. */
const briefDiff = () => Object.fromEntries(Object.entries(briefsNow()).filter(([k, v]) => !same(v, DEFB[k])))
const save = () => {
  const changes = diff(); for (const k of Object.keys(changes)) if (isCustom(k)) delete changes[k]
  try { localStorage.setItem(SAVE, JSON.stringify({ changes, custom: same(MAPS.custom, DEF.custom) ? undefined : MAPS.custom, briefs: briefDiff(), mid, tab })) } catch (_) { /* private mode */ }
}

// ---------------- the map ----------------
const cv = $('field') as HTMLCanvasElement
const rend = new Renderer(cv)
rend.hud = false; rend.reveal = true
let sim: Sim
/** A bot playing (bot) or a saved game playing back (play). seekTo: the tick a replay is winding to. */
let watching: { sim: Sim; bot: { think(): void } | null; play: Player | null; acc: number; paused: boolean; seekTo: number | null; who: string; seed: number; powers: PowerId[]; map: CustomMap; kept: string | null } | null = null
/** Rebuild the edit view from the data: a fresh sim at time 0 (the garrisons placed by the real
 *  mission code) and, when the ground changed, freshly painted terrain. */
function rebuild(repaint = true) {
  const keep = rend.view.init
  sim = new Sim(mission(), { seed: 7, events: false })
  // boot camp's drill olive only turn up when their drill starts: show them all where they'll stand
  if (isBoot()) for (const d of BC().drills) placeDrillOlive(sim, d)
  rend.setSim(sim, keep, !repaint)
}

// ---------------- what can be picked ----------------
type Sel =
  | { t: 'ob'; i: number } | { t: 'pt'; i: number } | { t: 'man'; g: number; m: number } | { t: 'gar'; g: number }
  // a patrol's stop (olive squad g's route), the rally point on a map with no khaki base
  | { t: 'route'; g: number; i: number } | { t: 'rally' } | { t: 'xs'; i: number } | { t: 'ys'; i: number }
  // painted ground on maps made here: a line or an outline (or one of its dots), a ford or bridge,
  // a target to blow up, a spot where olive waves come in
  | { t: 'line'; i: number; p?: number } | { t: 'area'; i: number; p?: number } | { t: 'cross'; i: number } | { t: 'prop'; i: number } | { t: 'target'; i: number } | { t: 'entry'; i: number }
let sel: Sel | null = null, hover: Sel | null = null
/** In boot camp, g = DRILL + i is drill i's olive, dressed up as a squad (its men are the drill's own list). */
const DRILL = 1000
const drillOf = (g: number): BootDrill | null => (isBoot() && g >= DRILL ? BC().drills[g - DRILL] ?? null : null)
/** Garrison g, or a boot camp drill's olive. */
function gar(g: number): GarrisonSpec | null {
  const d = drillOf(g); if (d) return { name: d.name, key: String(g - DRILL + 1), men: d.men }
  return D().garrisons[g] ?? null
}
const garList = () => isBoot() ? BC().drills.map((d, i) => (BOOT_KINDS[d.k].olive && d.men.length ? DRILL + i : -2)).filter(g => g >= DRILL) : D().garrisons.map((_, g) => g)
/** Has the map a khaki base? Without one the rally point is picked and moved on its own. */
const hasBase = () => D().points.some(p => p.base)
const centroid = (pts: Pt[]) => ({ x: pts.reduce((a, p) => a + p.x, 0) / Math.max(1, pts.length), y: pts.reduce((a, p) => a + p.y, 0) / Math.max(1, pts.length) })
const tagAt = (g: GarrisonSpec) => { const c = centroid(g.men); return { x: c.x, y: Math.max(...g.men.map(m => m.y)) + 22 } }
const sameSel = (a: Sel | null, b: Sel | null) => same(a, b)

const AREA_NAME: Record<string, string> = { marsh: 'Marsh', water: 'Lake', paved: 'Town ground' }
function obCenter(o: ObstacleSpec): Pt { return 'w' in o ? { x: o.x + o.w / 2, y: o.y + o.h / 2 } : { x: o.x, y: o.y } }
function inOb(o: ObstacleSpec, p: Pt, pad: number) {
  if (o.k === 'flak') return Math.hypot(p.x - o.x, p.y - o.y) <= STATS.flak.size + pad // pick the gun, not its whole reach
  if ('w' in o) return p.x >= o.x - pad && p.x <= o.x + o.w + pad && p.y >= o.y - pad && p.y <= o.y + o.h + pad
  return Math.hypot(p.x - o.x, p.y - o.y) <= o.r + pad
}
/** The small square that resizes the picked thing, in world units. */
function sizeHandle(s: Sel | null): Pt | null {
  if (!s) return null
  if (s.t === 'ob') { const o = D().obstacles[s.i]; if (!o) return null; return 'w' in o ? { x: o.x + o.w, y: o.y + o.h } : { x: o.x + o.r * 0.7071, y: o.y + o.r * 0.7071 } }
  if (s.t === 'pt') { const p = D().points[s.i]; return p ? { x: p.x + p.r, y: p.y } : null }
  if (s.t === 'cross') { const c = C().crossings[s.i]; return c ? { x: c.x + c.r, y: c.y } : null }
  if (s.t === 'prop') { const q = C().props?.[s.i]; return q ? propEnd(q) : null }
  return null
}

// ---- everyday objects (scenery) ----
const PROP_NAME: Record<PropKind, string> = { cap: 'Bottle cap', button: 'Shirt button', match: 'Burnt match', coin: 'Coin', ring: 'Ring crater', groove: 'Straight groove', marble: 'Half-buried marble', can: 'Smooth tower' }
const PROP_NOTE: Record<PropKind, string> = {
  cap: 'A small relic: a bottle cap half sunk in the sand, like a bunker hatch. Best on desert.', button: 'A small relic: a shirt button in the reeds, like a drain cover. Best on swamp.',
  match: 'A small relic: a burnt match on a ridge, like a charred log. Best on alpine.', coin: 'A small relic: a coin set in a plaza, like a worn monument disc. Best on town.',
  ring: 'A wrong-sized shape: a perfectly round crater, like a bucket pressed into sand.', groove: 'A wrong-sized shape: a dead-straight, too-clean channel, like a hose groove.',
  marble: 'A wrong-sized shape: a smooth ball with a seam, half buried.', can: 'A wrong-sized shape: a smooth, doorless, windowless tower, like a drinks can seen from above.',
}
/** [smallest, largest, first] size of each kind, in map px. */
const PROP_SIZE: Record<PropKind, [number, number, number]> = { cap: [16, 60, 30], button: [14, 60, 26], match: [30, 160, 70], coin: [18, 80, 40], ring: [80, 320, 170], groove: [80, 400, 220], marble: [40, 200, 90], can: [40, 200, 80] }
/** The kind that waits in the tool for each ground: its relic. */
const PROP_DEFAULT: Record<Biome, PropKind> = { desert: 'cap', swamp: 'button', alpine: 'match', urban: 'coin' }
const isLong = (k: PropKind) => k === 'groove' || k === 'match'
/** The size handle: out from the middle along its turn (the end of a long thing). */
function propEnd(q: Prop): Pt { const a = q.a * Math.PI / 180; return { x: q.x + Math.cos(a) * q.r, y: q.y + Math.sin(a) * q.r } }
function onProp(q: Prop, p: Pt, tol: number): boolean {
  const d = Math.hypot(p.x - q.x, p.y - q.y)
  if (q.k === 'ring') return Math.abs(d - q.r) <= Math.max(tol, q.r * 0.14)
  if (isLong(q.k)) { const e = propEnd(q), o = { x: 2 * q.x - e.x, y: 2 * q.y - e.y }; return segPointDist(o.x, o.y, e.x, e.y, p.x, p.y) <= Math.max(tol, q.r * 0.14) }
  return d <= Math.max(tol, q.r)
}

function hitTest(p: Pt): { sel: Sel; resize?: boolean } | null {
  const tol = 9 / rend.view.sc, d = D()
  let hit: { sel: Sel } | null = null
  const near = (q: Pt, r = tol) => Math.hypot(q.x - p.x, q.y - p.y) <= r
  const h = sizeHandle(sel); if (h && near(h, tol * 1.2)) return { sel: sel!, resize: true }
  if (isCustom()) {
    const c = C()
    // the dots of the picked line or outline come first, so they can be dragged
    const on = sel && (sel.t === 'line' || sel.t === 'area') ? sel : null
    if (on) { const L = on.t === 'line' ? c.lines[on.i] : c.areas[on.i]; if (L) for (let k = 0; k < L.pts.length; k++) if (near(L.pts[k], tol * 1.2)) return { sel: { t: on.t, i: on.i, p: k } } }
    for (let i = 0; i < c.goal.targets.length; i++) if (near(c.goal.targets[i], tol * 2.2)) return { sel: { t: 'target', i } }
    for (let i = 0; i < c.entries.length; i++) if (near(c.entries[i], tol * 2)) return { sel: { t: 'entry', i } }
    for (let i = 0; i < c.crossings.length; i++) if (near(c.crossings[i], Math.max(tol, c.crossings[i].r * 0.6))) return { sel: { t: 'cross', i } }
  }
  for (let i = 0; i < d.points.length; i++) if (near(d.points[i], tol * 1.8)) return { sel: { t: 'pt', i } }
  if (!hasBase() && d.anchors.rally && near(d.anchors.rally, tol * 1.8)) return { sel: { t: 'rally' } }
  for (const g of garList()) { const G = gar(g)!; for (let m = 0; m < G.men.length; m++) if (near(G.men[m], Math.max(tol, 7))) return { sel: { t: 'man', g, m } } }
  for (const g of garList()) { const G = gar(g)!; if (G.men.length && near(tagAt(G), tol * 1.6)) return { sel: { t: 'gar', g } } }
  if (show.olive && !isBoot()) d.garrisons.forEach((G, g) => G.route?.forEach((q, i) => { if (!hit && near(q, tol * 1.3)) hit = { sel: { t: 'route', g, i } } }))
  if (hit) return hit
  for (let i = d.obstacles.length - 1; i >= 0; i--) if (inOb(d.obstacles[i], p, 2 / rend.view.sc)) return { sel: { t: 'ob', i } }
  if (isCustom()) {
    const c = C()
    for (let i = c.lines.length - 1; i >= 0; i--) { const L = c.lines[i]; for (let k = 1; k < L.pts.length; k++) if (segPointDist(L.pts[k - 1].x, L.pts[k - 1].y, L.pts[k].x, L.pts[k].y, p.x, p.y) <= Math.max(tol, L.w / 2)) return { sel: { t: 'line', i } } }
    for (let i = c.areas.length - 1; i >= 0; i--) if (c.areas[i].pts.length >= 3 && inPoly(p, c.areas[i].pts)) return { sel: { t: 'area', i } }
    const ps = c.props ?? []
    for (let i = ps.length - 1; i >= 0; i--) if (onProp(ps[i], p, tol)) return { sel: { t: 'prop', i } }
  }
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
    case 'ob': { const o = d.obstacles[s.i]; return o ? (o.k === 'bld' && o.enter ? 'Building (can be entered)' : ({ rock: 'Rock', scrub: 'Scrub', bld: 'Building', bags: 'Sandbags', post: 'Landmark', gorge: 'Gorge', gate: 'Gate (engineers open it)', mines: 'Minefield (engineers clear it)', pill: 'Pillbox', flak: 'Flak gun' } as any)[o.k]) + ((o.k === 'bld' || o.k === 'pill') && o.blow ? ', engineers can blow it up' : '') + (o.k === 'pill' && o.slit ? ', fires south only' : '') : '' }
    case 'line': { const L = C().lines[s.i]; return L ? `${lineName(L.k)}${s.p !== undefined ? `, dot ${s.p + 1}` : ''}` : '' }
    case 'area': { const A = C().areas[s.i]; return A ? `${AREA_NAME[A.k]}${s.p !== undefined ? `, dot ${s.p + 1}` : ''}` : '' }
    case 'cross': { const q = C().crossings[s.i]; return q?.k === 'ford' ? 'Ford' : q?.broken ? 'Broken bridge (engineers rebuild it)' : q?.blow ? 'Bridge (engineers can blow it up)' : q?.sappers ? 'Bridge (olive sappers come for it)' : 'Bridge' }
    case 'prop': { const q = C().props?.[s.i]; return q ? PROP_NAME[q.k] : '' }
    case 'target': return `Target: ${C().goal.targets[s.i]?.name ?? ''}`
    case 'entry': return `Olive wave entry ${s.i + 1}`
    case 'pt': return d.points[s.i]?.base ? `${d.points[s.i].name} (khaki base)` : `${d.points[s.i]?.name} (objective)`
    default: return ''
    case 'man': { const G = gar(s.g); return G ? `${KIND_NAME[G.men[s.m]?.k] ?? ''} in ${G.name}` : '' }
    case 'gar': return drillOf(s.g) ? `Drill ${s.g - DRILL + 1}: ${gar(s.g)!.name}` : gar(s.g)?.name ?? ''
    case 'route': return `${gar(s.g)?.name ?? 'Patrol'}: stop ${s.i + 1}`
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
    case 'route': orig = clone(d.garrisons[s.g].route![s.i]); break
    case 'rally': orig = { anchors: clone(d.anchors), tape: clone(d.tape) }; ground = true; break
    case 'xs': orig = d.sectors.xs[s.i]; break
    case 'ys': orig = d.sectors.ys[s.i]; break
    case 'line': orig = clone(C().lines[s.i].pts); ground = true; break
    case 'area': orig = clone(C().areas[s.i].pts); ground = true; break
    case 'cross': orig = clone(C().crossings[s.i]); ground = true; break
    case 'prop': orig = clone(C().props![s.i]); ground = true; break
    case 'target': orig = clone(C().goal.targets[s.i]); break
    case 'entry': orig = clone(C().entries[s.i]); break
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
    case 'route': d.garrisons[s.g].route![s.i] = { x: clampX(o.x + dx), y: clampY(o.y + dy) }; break
    case 'rally': moveStart(o, dx, dy); break
    case 'xs': { const xs = d.sectors.xs; xs[s.i] = Math.max((xs[s.i - 1] ?? 0) + 40, Math.min((xs[s.i + 1] ?? W()) - 40, round(o + dx))); break }
    case 'ys': { const ys = d.sectors.ys; ys[s.i] = Math.max((ys[s.i - 1] ?? 0) + 40, Math.min((ys[s.i + 1] ?? H()) - 40, round(o + dy))); break }
    case 'line': case 'area': {
      // a dot moves alone (lines may run off the map edge); the whole thing moves together
      const L = s.t === 'line' ? C().lines[s.i] : C().areas[s.i]
      if (s.p !== undefined) L.pts[s.p] = { x: round(o[s.p].x + dx), y: round(o[s.p].y + dy) }
      else L.pts = o.map((q: Pt) => ({ x: round(q.x + dx), y: round(q.y + dy) }))
      break
    }
    case 'cross': { const c = C().crossings[s.i]; if (drag.resize) c.r = Math.max(20, round(Math.hypot(p.x - c.x, p.y - c.y))); else { c.x = clampX(o.x + dx); c.y = clampY(o.y + dy) } break }
    case 'prop': { const q = C().props![s.i]; if (drag.resize) { const m = PROP_SIZE[q.k]; q.r = Math.max(m[0], Math.min(m[1], round(Math.hypot(p.x - q.x, p.y - q.y)))) } else { q.x = clampX(o.x + dx); q.y = clampY(o.y + dy) } break }
    case 'target': { const t = C().goal.targets[s.i]; t.x = clampX(o.x + dx); t.y = clampY(o.y + dy); break }
    case 'entry': C().entries[s.i] = { x: clampX(o.x + dx), y: clampY(o.y + dy) }; break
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
type Tool = 'select' | 'arrow' | 'ring' | 'box' | 'note' | 'rock' | 'scrub' | 'bld' | 'house' | 'bags' | 'squad' | 'ally' | 'road' | 'river' | 'ravine' | 'wadi' | 'cliff' | 'wire' | 'traps' | 'marsh' | 'water' | 'paved' | 'ford' | 'bridge' | 'objective' | 'target' | 'entry' | 'gate' | 'mines' | 'pill' | 'flak' | 'prop'
let tool: Tool = 'select'
/** A line or outline being drawn, dot by dot. */
let drawing: { kind: LineKind | 'marsh' | 'water' | 'paved'; pts: Pt[] } | null = null
type LineKind = CustomMap['lines'][number]['k']
const LINE_TOOLS = ['road', 'river', 'ravine', 'cliff', 'wire', 'traps', 'wadi'], AREA_TOOLS = ['marsh', 'water', 'paved']
const lineName = (k: LineKind) => k === 'road' ? 'Road' : k === 'river' ? 'River' : k === 'ravine' ? 'Ravine' : k === 'cliff' ? 'Cliff' : k === 'wire' ? 'Barbed wire' : k === 'traps' ? 'Tank traps' : 'Dry wash'
/** A new line's width, by kind. */
const LINE_W: Record<LineKind, () => number> = { road: () => (C().biome === 'urban' ? 22 : 18), river: () => 44, ravine: () => 52, cliff: () => 26, wire: () => 14, traps: () => 16, wadi: () => 70 }
const FINISH = ' Click to add dots. Double-click (or Enter) to finish, Esc to cancel.'
/** Tools only maps made here have: painting the ground, objectives, targets, wave entries. */
const CUSTOM_TOOLS: { id: Tool; label: string; help: string }[] = [
  { id: 'house', label: '+ Open building', help: 'Click the map to drop a building men can go into: they shoot out of it and are hard to hit. Flamers and tank shells clear it.' },
  { id: 'road', label: '+ Road', help: 'A road. Convoys drive along roads, and roads cross marsh without slowing anyone.' + FINISH },
  { id: 'river', label: '+ River', help: 'A deep river: nobody crosses except at a ford or a bridge.' + FINISH },
  { id: 'ravine', label: '+ Ravine', help: 'A rocky cut: nobody crosses except at a ford (a rough track down and up, no slower) or a bridge.' + FINISH },
  { id: 'cliff', label: '+ Cliff', help: 'A rock face: nobody climbs it, anywhere. Everyone goes round, but men still see and shoot across. The high side is on your left as you draw.' + FINISH },
  { id: 'wire', label: '+ Barbed wire', help: 'Barbed wire: men can\'t get through it anywhere. Tanks and trucks drive over it and flatten a gap men can follow through; engineers cut a gap where you send them. Men see and shoot across it.' + FINISH },
  { id: 'traps', label: '+ Tank traps', help: 'Tank traps (steel hedgehogs): tanks and trucks can\'t get through anywhere, and a convoy halts at them; men walk straight through. Engineers blow a gap where you send them. Men see and shoot across.' + FINISH },
  { id: 'wadi', label: '+ Dry wash', help: 'A wide dry river bed. Looks only.' + FINISH },
  { id: 'marsh', label: '+ Marsh', help: 'Outline a marsh: men wade slowly, tanks nearly stop.' + FINISH },
  { id: 'water', label: '+ Lake', help: 'Outline deep water: blocks everyone, like a river.' + FINISH },
  { id: 'paved', label: '+ Town ground', help: 'Outline paved town ground. Looks only.' + FINISH },
  { id: 'ford', label: '+ Ford', help: 'Click on a river or ravine to make a ford: wade across a river, slow like marsh; over a ravine, no slower.' },
  { id: 'bridge', label: '+ Bridge', help: 'Click on a river or ravine to put a bridge over it. Pick it to let engineers blow it up, to have it start broken for them to rebuild, or to send olive sappers for it.' },
  { id: 'prop', label: '+ Everyday object', help: 'Click the map to drop a bottle cap, button, match, coin, or one of the big wrong-sized shapes. Scenery only: nobody sees it marked, and it changes nothing in a fight. Pick it to change its kind, size and turn.' },
  { id: 'gate', label: '+ Gate', help: 'Click the map to drop a gate or roadblock: nobody gets past until engineers open it. Low: men see and shoot over it.' },
  { id: 'mines', label: '+ Minefield', help: 'Click the map to drop a minefield: hidden mines blow up anyone who walks in, either side, until engineers clear it. Men go round it if they can.' },
  { id: 'objective', label: '+ Objective', help: 'Click the map to add an objective olive holds (take & hold; the convoy drives to the one at the end of its road).' },
  { id: 'target', label: '+ Target', help: 'Click the map to add a target to blow up (the destroy goal).' },
  { id: 'entry', label: '+ Wave entry', help: 'Click near the map edge to add a spot where olive waves come in.' },
]
const TOOLS: { id: Tool; label: string; help: string }[] = [
  { id: 'select', label: 'Pick & drag', help: 'Drag things on the map to move them. Click one to see its settings.' },
  { id: 'rock', label: '+ Rock', help: 'Click the map to drop a rock: hard cover, blocks sight and movement.' },
  { id: 'scrub', label: '+ Scrub', help: 'Click the map to drop scrub: soft cover that hides men, walk-through.' },
  { id: 'bld', label: '+ Building', help: 'Click the map to drop a building: hard cover, blocks sight and movement.' },
  { id: 'bags', label: '+ Sandbags', help: 'Click the map to drop a sandbag wall: hard cover, low, see over it.' },
  { id: 'squad', label: '+ Olive squad', help: 'Click the map to drop a new olive squad (3 riflemen).' },
  { id: 'ally', label: '+ Ally squad', help: 'Click the map to drop a friendly squad (4 riflemen, blue-gray) that fights on its own: the player can\'t order it. Pick it to cut it off, give it a route or a time to turn up.' },
  { id: 'pill', label: '+ Pillbox', help: 'Click the map to drop a concrete pillbox with an olive crew that never leaves it. Pick it to choose MG or bazookas. Send a tank at an MG, pin bazookas with MGs and rush them; flamers burn out either.' },
  { id: 'flak', label: '+ Flak gun', help: 'Click the map to drop a flak gun. While its crew lives, planes, drops and gunships inside its red circle may be shot down. Artillery still works. Drag the dot on the circle to size it.' },
]
function place(p: Pt) {
  const d = D(), x = clampX(p.x), y = clampY(p.y)
  if (LINE_TOOLS.includes(tool) || AREA_TOOLS.includes(tool)) {
    const q = { x: round(p.x), y: round(p.y) }
    if (!drawing) drawing = { kind: tool as any, pts: [] }
    const last = drawing.pts[drawing.pts.length - 1]
    if (!last || Math.hypot(last.x - q.x, last.y - q.y) > 4 / rend.view.sc) drawing.pts.push(q)
    updateTag(); return
  }
  if (isCustom() || isBoot()) {
    const c = C()
    if (tool === 'ford' || tool === 'bridge') { c.crossings.push({ k: tool, x, y, r: 36 }); sel = { t: 'cross', i: c.crossings.length - 1 }; done(true); return }
    if (tool === 'prop') { const k = PROP_DEFAULT[c.biome]; (c.props ??= []).push({ k, x, y, r: PROP_SIZE[k][2], a: 0 }); sel = { t: 'prop', i: c.props.length - 1 }; done(true); return }
    if (tool === 'target') { c.goal.targets.push({ name: `Target ${c.goal.targets.length + 1}`, x, y }); sel = { t: 'target', i: c.goal.targets.length - 1 }; done(false); return }
    if (tool === 'entry') { c.entries.push({ x, y }); sel = { t: 'entry', i: c.entries.length - 1 }; done(false); return }
    if (tool === 'objective') {
      let n = c.points.length + 1; while (c.points.some(q => q.id === `obj${n}`)) n++
      c.points.push({ id: `obj${n}`, name: `Objective ${n}`, x, y, r: 55, owner: 'olive' }); sel = { t: 'pt', i: c.points.length - 1 }; done(false); return
    }
    if (tool === 'gate') { d.obstacles.push({ k: 'gate', x: x - 40, y: y - 6, w: 80, h: 12 }); sel = { t: 'ob', i: d.obstacles.length - 1 }; done(true); return }
    if (tool === 'mines') { d.obstacles.push({ k: 'mines', x, y, r: 60 }); sel = { t: 'ob', i: d.obstacles.length - 1 }; done(true); return }
    if (tool === 'house') { d.obstacles.push({ k: 'bld', x: x - 35, y: y - 25, w: 70, h: 50, enter: true }); sel = { t: 'ob', i: d.obstacles.length - 1 }; done(true); return }
  }
  if (tool === 'pill') { const P = STATS.pillbox; d.obstacles.push({ k: 'pill', x: round(x - P.w / 2), y: round(y - P.h / 2), w: P.w, h: P.h, crew: 'mg' }); sel = { t: 'ob', i: d.obstacles.length - 1 }; done(true); return }
  if (tool === 'flak') { d.obstacles.push({ k: 'flak', x, y, r: STATS.flak.reach }); sel = { t: 'ob', i: d.obstacles.length - 1 }; done(true); return }
  if (tool === 'squad' || tool === 'ally') {
    const n = d.garrisons.filter(g => !!g.ally === (tool === 'ally')).length + 1
    if (tool === 'ally') d.garrisons.push({ name: `Ally squad ${n}`, key: 'A', ally: true, men: [{ k: 'rifle', x: x - 26, y }, { k: 'rifle', x, y }, { k: 'rifle', x: x + 26, y }, { k: 'rifle', x, y: y + 22 }] })
    else d.garrisons.push({ name: `Olive squad ${n}`, key: 'X', men: [{ k: 'rifle', x: x - 26, y }, { k: 'rifle', x, y }, { k: 'rifle', x: x + 26, y }] })
    sel = { t: 'gar', g: d.garrisons.length - 1 }; tab = 'picked'
    setTool('select'); changed(false); buildTabs(); buildPane(); return
  }
  const ob: ObstacleSpec = tool === 'rock' ? { k: 'rock', x, y, r: 20 } : tool === 'scrub' ? { k: 'scrub', x, y, r: 24 } : tool === 'bld' ? { k: 'bld', x: x - 35, y: y - 25, w: 70, h: 50 } : { k: 'bags', x: x - 28, y: y - 5, w: 56, h: 10 }
  d.obstacles.push(ob); sel = { t: 'ob', i: d.obstacles.length - 1 }; tab = 'picked'
  setTool('select'); changed(true); buildTabs(); buildPane()
}
/** After placing something: pick it, show its settings, back to Pick & drag. */
function done(ground: boolean) { tab = 'picked'; setTool('select'); changed(ground); buildTabs(); buildPane() }
/** Finish the line or outline being drawn (it needs 2 dots, an outline 3). */
function finishDrawing() {
  const dr = drawing; drawing = null
  if (!dr || !isCustom()) return
  const c = C()
  if (LINE_TOOLS.includes(dr.kind) && dr.pts.length >= 2) { c.lines.push({ k: dr.kind as LineKind, w: LINE_W[dr.kind as LineKind](), pts: dr.pts }); sel = { t: 'line', i: c.lines.length - 1 } }
  else if (AREA_TOOLS.includes(dr.kind) && dr.pts.length >= 3) { c.areas.push({ k: dr.kind as 'marsh' | 'water' | 'paved', pts: dr.pts }); sel = { t: 'area', i: c.areas.length - 1 } }
  else { updateTag(); return }
  done(true)
}
function remove(s: Sel | null) {
  if (!s) return
  const d = D()
  if (isCustom()) {
    const c = C()
    if ((s.t === 'line' || s.t === 'area') && s.p !== undefined) {
      const L = s.t === 'line' ? c.lines[s.i] : c.areas[s.i]
      if (L.pts.length > (s.t === 'line' ? 2 : 3)) { L.pts.splice(s.p, 1); sel = { t: s.t, i: s.i }; changed(true) }
      return
    }
    if (s.t === 'line') {
      // the convoy's roads are counted among the roads: keep them pointing at the same ones
      const L = c.lines[s.i], ri = c.lines.filter(l => l.k === 'road').indexOf(L)
      c.lines.splice(s.i, 1)
      if (ri >= 0) { const g = c.goal; if (g.road > ri) g.road--; if (g.detour != null) { if (g.detour === ri) delete g.detour; else if (g.detour > ri) g.detour-- } }
      sel = null; changed(true); return
    }
    if (s.t === 'area') { c.areas.splice(s.i, 1); sel = null; changed(true); return }
    if (s.t === 'cross') { c.crossings.splice(s.i, 1); sel = null; changed(true); return }
    if (s.t === 'prop') { c.props!.splice(s.i, 1); if (!c.props!.length) delete c.props; sel = null; changed(true); return }
    if (s.t === 'target') { c.goal.targets.splice(s.i, 1); sel = null; changed(false); return }
    if (s.t === 'entry') {
      // waves that came in here move to the first entry; later entries shift down one
      const shift = (f: number) => (f === s.i ? 0 : f > s.i ? f - 1 : f)
      c.entries.splice(s.i, 1); for (const st of c.olive ?? []) if (st.who?.k === 'new') st.who.from = shift(st.who.from)
      for (const q of c.crossings) if (q.sappers) q.sappers.from = shift(q.sappers.from)
      if (c.goal.tankFrom != null) c.goal.tankFrom = shift(c.goal.tankFrom)
      sel = null; changed(false); return
    }
    if (s.t === 'pt' && !d.points[s.i].base) { d.points.splice(s.i, 1); sel = null; changed(false); return }
  }
  if (s.t === 'ob') { d.obstacles.splice(s.i, 1); sel = null; changed(true); return }
  if (s.t === 'man') {
    const G = gar(s.g)!
    if (G.men.length > 1) G.men.splice(s.m, 1)
    else if (!drillOf(s.g)) d.garrisons.splice(s.g, 1)
    else return
    sel = null; changed(false); return
  }
  if (s.t === 'gar' && !drillOf(s.g)) { d.garrisons.splice(s.g, 1); sel = null; changed(false); return }
  if (s.t === 'route') { const r = d.garrisons[s.g].route!; if (r.length > 2) r.splice(s.i, 1); else delete d.garrisons[s.g].route; sel = { t: 'gar', g: s.g }; changed(false); return }
  if (s.t === 'xs' || s.t === 'ys') { d.sectors[s.t].splice(s.i, 1); sel = null; changed(false) }
}
/** Boot camp: the ground tools, a gate for the engineer drill, no olive squads (each drill brings its own). */
const BOOT_TOOLS: Tool[] = ['house', 'gate', 'mines']
const toolsHere = () => tab === 'brief' ? MARK_TOOLS : isBoot() ? [...TOOLS.filter(t => t.id !== 'squad'), ...CUSTOM_TOOLS.filter(t => BOOT_TOOLS.includes(t.id))] : [...TOOLS, ...(isCustom() ? CUSTOM_TOOLS : [])]
/** Tool groups in the left list; each folds away and is remembered. Anything not listed lands in "More". */
const TOOL_GROUPS: { name: string; ids: Tool[] }[] = [
  { name: 'Natural land', ids: ['rock', 'scrub', 'cliff', 'ravine', 'wadi'] },
  { name: 'Natural water', ids: ['river', 'water', 'marsh', 'ford'] },
  { name: 'Town and roads', ids: ['bld', 'house', 'road', 'bridge', 'paved', 'prop'] },
  { name: 'Obstacles', ids: ['bags', 'wire', 'traps', 'gate', 'mines'] },
  { name: 'Combat', ids: ['squad', 'ally', 'pill', 'flak'] },
  { name: 'Mission points', ids: ['objective', 'target', 'entry'] },
]
const foldKey = (n: string) => 'kao-maplab-fold-' + n
const foldOpen = (n: string) => { try { return localStorage.getItem(foldKey(n)) !== '0' } catch (_) { return true } }
function toolButtons() {
  const list = toolsHere(), btn = (t: { id: Tool; label: string }) => `<button type="button" data-t="${t.id}">${t.label}</button>`
  if (tab === 'brief') return list.map(btn).join('')
  const used = new Set<Tool>(['select'])
  const groups = [...TOOL_GROUPS.map(g => ({ name: g.name, items: g.ids.map(id => list.find(t => t.id === id)).filter(Boolean) as typeof list }))]
  groups.push({ name: 'More', items: list.filter(t => !TOOL_GROUPS.some(g => g.ids.includes(t.id)) && t.id !== 'select') })
  groups.forEach(g => g.items.forEach(t => used.add(t.id)))
  const sel = list.find(t => t.id === 'select')
  return (sel ? `<div class="tools">${btn(sel)}</div>` : '') + groups.filter(g => g.items.length).map(g =>
    `<details class="tgroup" data-fold="${g.name}"${foldOpen(g.name) ? ' open' : ''}><summary>${g.name}</summary><div class="tools">${g.items.map(btn).join('')}</div></details>`).join('')
}
function buildTools() {
  $('tools').className = ''
  $('tools').innerHTML = toolButtons() +
    (tab === 'brief' ? `<div class="tools">${(['khaki', 'olive'] as const).map(s => `<button type="button" class="side-${s}" data-side="${s}" aria-pressed="${s === pencil}" title="Pencil colour for new marks">${s === 'khaki' ? 'Blue: khaki' : 'Red: olive'}</button>`).join('')}</div>` : '')
  if (tab === 'brief') $('tools').className = 'tools'
  $('tools').querySelectorAll<HTMLDetailsElement>('details[data-fold]').forEach(d => d.addEventListener('toggle', () => { try { localStorage.setItem(foldKey(d.dataset.fold!), d.open ? '1' : '0') } catch (_) { /* */ } }))
  $('tools').querySelectorAll<HTMLElement>('button[data-t]').forEach(b => b.addEventListener('click', () => setTool(b.dataset.t as Tool)))
  $('tools').querySelectorAll<HTMLElement>('button[data-side]').forEach(b => b.addEventListener('click', () => {
    pencil = b.dataset.side as MarkSide
    $('tools').querySelectorAll<HTMLElement>('button[data-side]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.side === pencil)))
  }))
  setTool(toolsHere().some(t => t.id === tool) ? tool : 'select')
}
/** The Mission and Tool boxes fold away like the unit lab's sections; open or shut is remembered. */
document.querySelectorAll<HTMLDetailsElement>('details.fold[data-fold]').forEach(d => {
  d.open = foldOpen(d.dataset.fold!)
  d.addEventListener('toggle', () => { try { localStorage.setItem(foldKey(d.dataset.fold!), d.open ? '1' : '0') } catch (_) { /* */ } })
})
function setTool(t: Tool) {
  if (drawing && drawing.kind !== t) finishDrawing()
  if (draft && t !== 'arrow') finishArrow()
  tool = t
  document.querySelectorAll<HTMLElement>('#tools button[data-t]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.t === t)))
  $('toolhelp').textContent = toolsHere().find(x => x.id === t)!.help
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
  if (!watching && e.button === 0 && tab === 'plans' && planPick) { pickForPlan(p); return }
  if (!watching && e.button === 0 && tab === 'olive' && olivePick) { pickForOlive(p); return }
  if (!watching && e.button === 0 && tab === 'brief') {
    if (tool !== 'select') { placeMark(p); return }
    const h = markAt(p)
    if (h) { mk = h.i; mkDrag = { ...h, start: p, orig: clone(marks()[h.i]), moved: false }; buildPane(); return }
    if (mk !== null) { mk = null; buildPane() }
  } else if (!watching && e.button === 0) {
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
  if (mkDrag) { dragMark(p); return }
  if (pan) { const v = rend.view; v.camX = pan.cx - (e.clientX - pan.sx) / v.sc; v.camY = pan.cy - (e.clientY - pan.sy) / v.sc; rend.updateView(); return }
  if (!watching && tab === 'brief') {
    const h = tool === 'select' ? markAt(p) : null
    mkHover = h?.i ?? null
    cv.style.cursor = tool !== 'select' ? 'crosshair' : h?.size ? 'nwse-resize' : h ? 'move' : 'grab'
    updateTag()
  } else if (!watching && tool === 'select') {
    const h = hitTest(p); hover = h?.sel ?? null
    cv.style.cursor = h?.resize ? 'nwse-resize' : h?.sel.t === 'xs' ? 'ew-resize' : h?.sel.t === 'ys' ? 'ns-resize' : h ? 'move' : 'grab'
    updateTag()
  }
})
const up = () => {
  if (drag) { endDrag(); buildPane() }
  if (mkDrag) { const moved = mkDrag.moved; mkDrag = null; if (moved) briefChanged(); buildPane() }
  pan = null
}
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up)
cv.addEventListener('pointerleave', () => { hover = null; mkHover = null; updateTag() })
cv.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(); rend.zoomAt(rend.view.zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX - r.left, e.clientY - r.top) }, { passive: false })
cv.addEventListener('contextmenu', e => e.preventDefault())
cv.addEventListener('dblclick', () => { if (drawing) finishDrawing(); if (draft) finishArrow() })
document.addEventListener('keydown', e => {
  const t = e.target as HTMLElement
  if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return
  if (tab === 'brief' && !watching) {
    if ((e.key === 'Delete' || e.key === 'Backspace') && mk !== null) { e.preventDefault(); delMark(mk) }
    if (e.key === 'Enter' && draft) { e.preventDefault(); finishArrow() }
    if (e.key === 'Escape') { draft = null; setTool('select'); mk = null; buildPane() }
    return
  }
  if ((e.key === 'Delete' || e.key === 'Backspace') && sel && !watching) { e.preventDefault(); remove(sel); buildPane() }
  if (e.key === 'Enter' && drawing) { e.preventDefault(); finishDrawing(); return }
  if (e.key === 'Escape') { drawing = null; planPick = null; setTool('select'); sel = null; buildPane() }
})
function updateTag() {
  if (watching) return
  if (tab === 'plans' && planPick) { $('tag').textContent = `Click the map: ${planPick.what === 'sector' ? 'the sector' : 'the spot'} for step ${planPick.step + 1}. Esc to cancel.`; return }
  if (tab === 'brief') {
    const i = mkDrag?.i ?? mkHover ?? mk
    $('tag').textContent = draft ? `Arrow: ${draft.length} dot${draft.length === 1 ? '' : 's'}. Click up to 4, double-click or Enter to finish, Esc to cancel.` : tool !== 'select' ? toolsHere().find(x => x.id === tool)!.help : i !== null && marks()[i] ? markName(marks()[i]) : `${mission().name}: briefing marks. Drag a mark to move it.`
    return
  }
  const what = drag ? describe(drag.sel) : hover ? describe(hover) : sel ? describe(sel) : ''
  $('tag').textContent = drawing ? `${drawing.pts.length} dot${drawing.pts.length === 1 ? '' : 's'}. Double-click or Enter to finish, Esc to cancel.` : tool !== 'select' ? toolsHere().find(x => x.id === tool)!.help : what || `${mission().name}: drag anything to move it`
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
    if (o.k === 'flak') {
      // its reach: where planes and drops get shot at (drag the handle on the edge to change it)
      ctx.fillStyle = on ? 'rgba(200,50,40,.12)' : 'rgba(200,50,40,.06)'; ctx.strokeStyle = on ? '#e27a3b' : 'rgba(200,50,40,.75)'; ctx.lineWidth = (on ? 2.2 : 1.4) * px
      ctx.setLineDash([8 * px, 6 * px]); ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, 7); ctx.fill(); ctx.stroke(); ctx.setLineDash([])
      label('FLAK', o.x, o.y - o.r + 12 * px, '#f4e8c4', 'rgba(150,40,30,.85)')
      ctx.beginPath(); ctx.arc(o.x, o.y, STATS.flak.size, 0, 7)
    } else if (o.k === 'pill' && o.slit) {
      // its field of fire out of the slit: a wedge south, out to its crew's range
      const A = STATS.pillbox.arc, cx = o.x + o.w / 2, cy = o.y + o.h, R = STATS.weapons[rowOf(o.crew).weapon].range
      ctx.fillStyle = on ? 'rgba(200,50,40,.12)' : 'rgba(200,50,40,.05)'; ctx.strokeStyle = on ? '#e27a3b' : 'rgba(200,50,40,.6)'
      ctx.setLineDash([6 * px, 6 * px]); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, Math.PI / 2 - A, Math.PI / 2 + A); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.setLineDash([])
      ctx.strokeStyle = on ? '#e27a3b' : 'rgba(27,29,22,.5)'; ctx.beginPath(); ctx.rect(o.x, o.y, o.w, o.h)
    } else if ('w' in o) ctx.rect(o.x, o.y, o.w, o.h); else ctx.arc(o.x, o.y, o.r, 0, 7)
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
  if (!isBoot() && !hasBase() && d.anchors.rally) { const r = d.anchors.rally; handle(r.x, r.y, isSel({ t: 'rally' }), '#cdb47b'); label('Rally point', r.x, r.y - 15 * px) }
  // olive squads
  for (const g of garList()) {
    const G = gar(g)!; if (!G.men.length) continue
    const on = isSel({ t: 'gar', g }) || (sel?.t === 'man' && sel.g === g)
    for (let m = 0; m < G.men.length; m++) {
      const man = G.men[m], mon = isSel({ t: 'man', g, m })
      ctx.strokeStyle = mon ? '#e27a3b' : on ? '#f4e8c4' : G.ally ? 'rgba(62,79,99,.85)' : 'rgba(67,79,38,.7)'; ctx.lineWidth = (mon || on ? 2 : 1) * px
      ctx.beginPath(); ctx.arc(man.x, man.y, 8 * px + (bodyOf(man.k) === 'tank' ? 10 : 0), 0, 7); ctx.stroke()
    }
    const t = tagAt(G)
    label(`${G.key} · ${G.name}${G.ally ? (G.cut ? ' · ally, cut off' : ' · ally') + (G.at ? ` · in at ${mmss(G.at)}` : '') + (G.every && !G.cut ? ` · every ${mmss(G.every)}` : '') : ''}`, t.x, t.y, on ? '#1b1d16' : '#dfe6c8', on ? '#e27a3b' : G.ally ? (G.cut ? 'rgba(200,69,47,.92)' : 'rgba(62,79,99,.92)') : 'rgba(67,79,38,.92)')
  }
  // the olive plan
  if (show.olive) {
    ctx.strokeStyle = 'rgba(67,79,38,.95)'
    // patrols: each walks its stops round and round
    if (!isBoot()) d.garrisons.forEach((G, g) => {
      const r = G.route; if (!r?.length) return
      // an olive patrol loops; an ally walks its stops once and holds the last
      ctx.strokeStyle = G.ally ? 'rgba(62,79,99,.95)' : 'rgba(67,79,38,.95)'; ctx.lineWidth = 2 * px; ctx.setLineDash([6 * px, 5 * px]); ctx.beginPath(); r.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); if (!G.ally) ctx.closePath(); ctx.stroke(); ctx.setLineDash([])
      r.forEach((q, i) => { handle(q.x, q.y, isSel({ t: 'route', g, i }), G.ally ? '#8299b2' : '#93a35a'); label(`${G.key} stop ${i + 1}${G.ally && i === r.length - 1 ? ' · holds' : ''}`, q.x + 30 * px, q.y - 12 * px, '#dfe6c8', G.ally ? 'rgba(62,79,99,.92)' : 'rgba(67,79,38,.92)') })
    })
  }
  // painted ground, targets and wave entries on maps made here
  if (isCustom()) {
    const c = C()
    const poly = (pts: Pt[], close: boolean) => { ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); if (close) ctx.closePath() }
    c.lines.forEach((L, i) => {
      const on = isSel({ t: 'line', i }) || (sel?.t === 'line' && sel.i === i)
      if (!on && !show.cover) return
      ctx.strokeStyle = on ? '#e27a3b' : L.k === 'river' ? 'rgba(60,110,140,.7)' : L.k === 'ravine' ? 'rgba(80,60,40,.75)' : L.k === 'cliff' ? 'rgba(60,50,40,.85)' : L.k === 'wire' ? 'rgba(70,64,56,.85)' : L.k === 'traps' ? 'rgba(60,62,66,.85)' : L.k === 'wadi' ? 'rgba(150,120,78,.6)' : 'rgba(27,29,22,.45)'; ctx.lineWidth = (on ? 2.2 : 1) * px; ctx.setLineDash(on ? [] : [4 * px, 4 * px])
      poly(L.pts, false); ctx.stroke(); ctx.setLineDash([])
      if (sel?.t === 'line' && sel.i === i) L.pts.forEach((q, k) => handle(q.x, q.y, sel?.t === 'line' && sel.p === k))
    })
    c.areas.forEach((A, i) => {
      const on = isSel({ t: 'area', i }) || (sel?.t === 'area' && sel.i === i)
      if (!on && !show.cover) return
      ctx.strokeStyle = on ? '#e27a3b' : 'rgba(27,29,22,.4)'; ctx.lineWidth = (on ? 2.2 : 1) * px; ctx.setLineDash(on ? [] : [4 * px, 4 * px])
      poly(A.pts, true); ctx.stroke(); ctx.setLineDash([])
      if (sel?.t === 'area' && sel.i === i) A.pts.forEach((q, k) => handle(q.x, q.y, sel?.t === 'area' && sel.p === k))
    })
    if (drawing) {
      ctx.strokeStyle = '#e27a3b'; ctx.lineWidth = 2 * px; ctx.setLineDash([6 * px, 4 * px]); poly(drawing.pts, AREA_TOOLS.includes(drawing.kind)); ctx.stroke(); ctx.setLineDash([])
      drawing.pts.forEach(q => handle(q.x, q.y, false, '#e27a3b'))
    }
    c.crossings.forEach((q, i) => { const on = isSel({ t: 'cross', i }); ctx.strokeStyle = on ? '#e27a3b' : 'rgba(235,228,207,.8)'; ctx.lineWidth = (on ? 2.2 : 1.2) * px; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 7); ctx.stroke(); if (on) label(q.k === 'ford' ? 'Ford' : 'Bridge', q.x, q.y - q.r - 10 * px); else if (q.sappers && show.olive) label(`Sappers: ${q.sappers.at.length}`, q.x, q.y - q.r - 10 * px, '#dfe6c8', 'rgba(67,79,38,.92)') })
    ;(c.props ?? []).forEach((q, i) => { if (!isSel({ t: 'prop', i })) return; ctx.strokeStyle = '#e27a3b'; ctx.lineWidth = 2.2 * px; ctx.setLineDash([5 * px, 4 * px]); ctx.beginPath(); ctx.arc(q.x, q.y, q.k === 'groove' || q.k === 'match' ? Math.max(14, q.r * 0.25) : q.r, 0, 7); ctx.stroke(); ctx.setLineDash([]); if (q.k === 'groove' || q.k === 'match') { const e = propEnd(q), o = { x: 2 * q.x - e.x, y: 2 * q.y - e.y }; ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(e.x, e.y); ctx.stroke() } label(PROP_NAME[q.k], q.x, q.y - (q.k === 'groove' || q.k === 'match' ? 18 : q.r) - 10 * px) })
    const g = c.goal.type
    c.goal.targets.forEach((t, i) => { const on = isSel({ t: 'target', i }); ctx.strokeStyle = on ? '#e27a3b' : g === 'destroy' ? '#e6d39e' : 'rgba(235,228,207,.4)'; ctx.lineWidth = 2 * px; ctx.strokeRect(t.x - 16, t.y - 14, 32, 28); if (g !== 'destroy') label(`${t.name} (only for the destroy goal)`, t.x, t.y - 26 * px); else if (on) label(t.name, t.x, t.y - 26 * px) })
    if (show.olive) c.entries.forEach((q, i) => {
      const n = forcesAt(c, i)
      const also = [g === 'escort' && c.goal.tankAt != null && (c.goal.tankFrom ?? 0) === i ? 'late tank' : '', c.crossings.some(x => x.sappers && x.sappers.from === i) ? 'sappers' : ''].filter(Boolean).join(', ')
      handle(q.x, q.y, isSel({ t: 'entry', i }), '#93a35a'); label(`${i + 1} · waves in: ${n}${also ? ` · ${also}` : ''}`, Math.max(70 * px, Math.min(W() - 70 * px, q.x)), Math.max(14 * px, Math.min(H() - 14 * px, q.y + 16 * px)), '#dfe6c8', 'rgba(67,79,38,.92)')
    })
    if (g === 'escort') {
      const roads = c.lines.filter(l => l.k === 'road'), R = roads[c.goal.road], Dt = c.goal.detour != null && c.goal.detour !== c.goal.road ? roads[c.goal.detour] : null
      if (R?.pts.length) { const e = R.pts[R.pts.length - 1], b = R.pts[0]; label('Convoy starts', b.x, b.y - 14 * px, '#1b1d16', '#cdb47b'); label('Convoy goal', e.x, e.y - 14 * px, '#1b1d16', '#cdb47b') }
      if (Dt?.pts.length) { const m = Dt.pts[Math.floor(Dt.pts.length / 2)]; label('Convoy detour', m.x, m.y - 14 * px, '#1b1d16', '#cdb47b') }
    }
  }
  if (tab === 'plans') planMarks(label)
  if (tab === 'olive' && isCustom()) oliveMarks(label)
  // resize handle for the picked thing
  const h = sizeHandle(sel)
  if (h) { ctx.fillStyle = '#e27a3b'; ctx.strokeStyle = '#1b1d16'; ctx.lineWidth = 1.5 * px; ctx.fillRect(h.x - 5 * px, h.y - 5 * px, 10 * px, 10 * px); ctx.strokeRect(h.x - 5 * px, h.y - 5 * px, 10 * px, 10 * px) }
  ctx.restore()
}

// ---------------- briefing marks (the Briefing tab) ----------------
// The grease pencil on the briefing folder's map: arrows, rings, boxes and notes in map pixels,
// red for olive and blue for khaki (src/data/briefings.ts). On the Briefing tab the map edits
// these instead of the mission, drawn the same way the game draws them.
const MARK_TOOLS: { id: Tool; label: string; help: string }[] = [
  { id: 'select', label: 'Pick & drag', help: 'Drag a mark to move it. Drag an arrow’s dots to bend it, the small square to size a ring or box.' },
  { id: 'arrow', label: '+ Arrow', help: 'Click 2 to 4 dots, tail first, head last. Double-click or Enter finishes (the 4th dot does too).' },
  { id: 'ring', label: '+ Ring', help: 'Click to ring something: where olive sits, or might.' },
  { id: 'box', label: '+ Box', help: 'Click to box something in, usually ours.' },
  { id: 'note', label: '+ Note', help: 'Click where the note goes, then type it on the right.' },
]
let pencil: MarkSide = 'olive'
let mk: number | null = null, mkHover: number | null = null
let mkDrag: (MarkHit & { start: Pt; orig: Mark; moved: boolean }) | null = null
/** An arrow being drawn, dot by dot. */
let draft: Pt[] | null = null
/** This mission's briefing as the game shows it (a map made here without one gets its full briefing). */
const folder = (): Briefing => BRIEF[mid] ?? briefingFor(mission())
/** This mission's briefing, ready to change. */
const folderW = (): Briefing => (BRIEF[mid] ??= clone(briefingFor(mission())))
const marks = () => folder().marks
const measureCv = document.createElement('canvas').getContext('2d')!
const noteWidth = (text: string, size: number) => { measureCv.font = `${size}px "Permanent Marker", cursive`; return measureCv.measureText(text).width }
const markAt = (p: Pt) => hitMark(marks(), p, 9 / rend.view.sc, mk, noteWidth)
function briefChanged() { save(); markChanges(); if (tab === 'brief') drawPreview() }
function addMark(m: Mark) { const L = folderW().marks; L.push(m); mk = L.length - 1; setTool('select'); briefChanged(); buildPane() }
function placeMark(p: Pt) {
  const x = round(p.x), y = round(p.y), side = pencil
  if (tool === 'arrow') {
    draft ??= []
    const last = draft[draft.length - 1]
    if (!last || Math.hypot(last.x - x, last.y - y) > 6 / rend.view.sc) draft.push({ x, y })
    if (draft.length >= 4) finishArrow(); else updateTag()
    return
  }
  if (tool === 'ring') addMark(side === 'olive' ? { k: 'ring', side, x, y, rx: 110, ry: 80, dash: 'dash' } : { k: 'ring', side, x, y, rx: 110, ry: 80 })
  else if (tool === 'box') addMark({ k: 'box', side, x: x - 100, y: y - 55, w: 200, h: 110 })
  else if (tool === 'note') {
    addMark({ k: 'note', side, x, y, text: side === 'olive' ? 'ARTY?' : 'TAKE', size: 50, rot: -4 })
    const t = document.getElementById('mtext') as HTMLInputElement | null; t?.focus(); t?.select()
  }
}
function finishArrow() {
  const d = draft; draft = null
  if (d && d.length >= 2) addMark({ k: 'arrow', side: pencil, pts: d })
  else updateTag()
}
function dragMark(p: Pt) {
  const g = mkDrag!, L = folderW().marks, dx = p.x - g.start.x, dy = p.y - g.start.y
  if (!g.moved && Math.hypot(dx, dy) * rend.view.sc < 2) return
  g.moved = true
  const o = g.orig
  if (g.size) L[g.i] = resizedMark(o, p)
  else if (g.dot !== undefined && o.k === 'arrow') L[g.i] = { ...o, pts: o.pts.map((q, k) => k === g.dot ? { x: round(q.x + dx), y: round(q.y + dy) } : q) }
  else L[g.i] = movedMark(o, dx, dy)
}
function delMark(i: number) { folderW().marks.splice(i, 1); mk = null; briefChanged(); buildPane() }

/** On the Briefing tab: just the sector grid and objective names under the pencil, like the folder's map. */
function briefOverlay() {
  const ctx = rend.ctx, v = rend.view, px = 1 / v.sc, d = D()
  ctx.save()
  ctx.setTransform(v.sc * v.dpr, 0, 0, v.sc * v.dpr, v.ox * v.dpr, v.oy * v.dpr)
  ctx.fillStyle = 'rgba(236,224,189,.22)'; ctx.fillRect(0, 0, W(), H())
  const g = gridFor(W(), H(), d.sectors)
  ctx.strokeStyle = 'rgba(35,31,18,.45)'; ctx.lineWidth = 1.5 * px; ctx.setLineDash([8 * px, 6 * px])
  for (const x of d.sectors.xs) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H()); ctx.stroke() }
  for (const y of d.sectors.ys) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W(), y); ctx.stroke() }
  ctx.setLineDash([]); ctx.textBaseline = 'middle'
  ctx.font = `400 ${15 * px}px "Saira Stencil One", Impact, sans-serif`; ctx.fillStyle = 'rgba(27,29,22,.5)'
  for (let i = 0; i < g.cols; i++) for (let j = 0; j < g.rows; j++) ctx.fillText(String.fromCharCode(65 + i) + (j + 1), g.xs[i] + 8 * px, g.ys[j] + 13 * px)
  ctx.font = `600 ${13 * px}px "Barlow Condensed", Arial Narrow, sans-serif`; ctx.textAlign = 'center'
  for (const p of d.points) { ctx.fillStyle = 'rgba(27,29,22,.82)'; const t = p.name.toUpperCase(), w = ctx.measureText(t).width + 8 * px; ctx.fillRect(p.x - w / 2, p.y - 26 * px, w, 16 * px); ctx.fillStyle = '#ebe4cf'; ctx.fillText(t, p.x, p.y - 18 * px) }
  ctx.restore()
}
/** The pencil marks over the lab's map: the game's own SVG, placed to follow the view, plus handles. */
let marksKey = ''
function syncMarks() {
  const host = $('marks'), on = tab === 'brief' && !watching
  host.hidden = !on
  if (!on) return
  const v = rend.view
  host.style.left = `${v.ox}px`; host.style.top = `${v.oy}px`; host.style.width = `${W() * v.sc}px`; host.style.height = `${H() * v.sc}px`
  const L = marks(), key = JSON.stringify([L, mk, draft, Math.round(v.sc * 100)])
  if (key === marksKey) return
  marksKey = key
  const px = 1 / v.sc, dot = (q: Pt, on = false) => `<circle cx="${q.x}" cy="${q.y}" r="${6 * px}" fill="${on ? '#e27a3b' : '#f4ecd6'}" stroke="#1b1d16" stroke-width="${1.6 * px}"/>`
  let extra = ''
  const m = mk !== null ? L[mk] : null
  if (m) {
    const outline = `fill="none" stroke="#e27a3b" stroke-width="${2 * px}" stroke-dasharray="${6 * px} ${4 * px}"`
    if (m.k === 'arrow') extra += `<polyline points="${m.pts.map(q => `${q.x},${q.y}`).join(' ')}" ${outline}/>` + m.pts.map(q => dot(q)).join('')
    else if (m.k === 'ring') extra += `<ellipse cx="${m.x}" cy="${m.y}" rx="${m.rx + 14}" ry="${m.ry + 14}" ${outline}/>`
    else if (m.k === 'box') extra += `<rect x="${m.x - 12}" y="${m.y - 12}" width="${m.w + 24}" height="${m.h + 24}" ${outline}/>`
    else { const b = noteBox(m, noteWidth); extra += `<rect x="${b.x - 8}" y="${b.y - 6}" width="${b.w + 16}" height="${b.h + 12}" ${outline}/>` }
    const h = sizeHandleOf(m)
    if (h) extra += `<rect x="${h.x - 6 * px}" y="${h.y - 6 * px}" width="${12 * px}" height="${12 * px}" fill="#e27a3b" stroke="#1b1d16" stroke-width="${1.6 * px}"/>`
  }
  const draftMarks: Mark[] = draft && draft.length >= 2 ? [{ k: 'arrow', side: pencil, pts: draft }] : []
  if (draft) extra += draft.map(q => dot(q, true)).join('')
  host.innerHTML = marksSvg([...L, ...draftMarks], W(), H()).replace('</svg>', extra + '</svg>')
}
function drawPreview() {
  const host = document.getElementById('bprev')
  if (!host || !sim) return
  drawBriefMap(host, mission(), sim, [rend.terrain, rend.scrubLayer], marks())
  const o = document.getElementById('bprevOrders'); if (o) o.textContent = folder().orders
}
function briefPane() {
  const pane = $('pane'), B = folder(), m = mk !== null ? B.marks[mk] : null
  const sideSel = (s: MarkSide) => `<div class="row"><label for="mside">Pencil</label><select id="mside"><option value="khaki" ${s === 'khaki' ? 'selected' : ''}>Blue: khaki</option><option value="olive" ${s === 'olive' ? 'selected' : ''}>Red: olive</option></select></div>`
  let h = `<h3>Commander's orders</h3><textarea id="borders" rows="4" aria-label="Commander's orders">${esc(B.orders)}</textarea>`
  h += `<p class="note">Draw only what khaki intel could guess: where olive probably sits or comes from, hunches like <b>ARTY?</b> or <b>THEY'LL HIT BACK</b>. No wave counts, timings or anything only the script knows.</p>`
  if (m) {
    h += `<h3>${esc(markName(m))}</h3>` + sideSel(m.side)
    if (m.k === 'arrow') h += `<p class="note">${m.pts.length} dots, head at the last. Drag the dots on the map.</p><div class="btns">${m.pts.length < 4 ? '<button id="mbend">Add a bend</button>' : ''}${m.pts.length > 2 ? '<button id="munbend">Remove a bend</button>' : ''}<button id="mflip">Flip direction</button></div>`
    if (m.k === 'ring') h += `<div class="row"><label for="mdash">Line</label><select id="mdash"><option value="" ${!m.dash ? 'selected' : ''}>Solid: known</option><option value="dash" ${m.dash === 'dash' ? 'selected' : ''}>Dashed: a guess</option><option value="dot" ${m.dash === 'dot' ? 'selected' : ''}>Dotted: a loose patrol</option></select></div>` + num('mrx', 'Width (half)', m.rx, { min: 16 }) + num('mry', 'Height (half)', m.ry, { min: 16 })
    if (m.k === 'box') h += num('mw', 'Width', m.w, { min: 20 }) + num('mh', 'Height', m.h, { min: 20 })
    if (m.k === 'note') h += `<div class="row txt"><label for="mtext">Text</label><input id="mtext" value="${esc(m.text)}" maxlength="40"></div>` + num('msize', 'Size', m.size ?? 54, { min: 24, max: 90 }) + num('mrot', 'Tilt (degrees)', m.rot ?? 0, { min: -30, max: 30 }) +
      `<div class="row txt"><label for="malign">Writes</label><select id="malign"><option value="" ${m.align !== 'end' ? 'selected' : ''}>Rightwards from the spot</option><option value="end" ${m.align === 'end' ? 'selected' : ''}>Leftwards to the spot</option></select></div>`
    h += `<div class="btns" style="margin-top:6px"><button id="mdel">Delete this mark</button></div>`
  } else h += `<p class="note">Click a mark on the map to change it, or add one with the tools on the left (pick the pencil colour there).</p>`
  h += `<h3>How the folder shows it</h3><div class="bprev"><p id="bprevOrders"></p><div class="bmap" id="bprev"></div></div>`
  h += `<h3>Marks (${B.marks.length})</h3><div class="btns marklist">` + B.marks.map((x, i) => `<button data-mk="${i}" class="pk-${x.side}" aria-pressed="${i === mk}">${esc(markName(x))}</button>`).join('') + `</div>`
  pane.innerHTML = h
  drawPreview()
  const set = (f: (m: any) => void) => { f(folderW().marks[mk!]); briefChanged(); buildPane() }
  ;($('borders') as HTMLTextAreaElement).addEventListener('change', e => { folderW().orders = (e.target as HTMLTextAreaElement).value.trim(); briefChanged() })
  document.getElementById('mside')?.addEventListener('change', e => set(x => { x.side = (e.target as HTMLSelectElement).value }))
  document.getElementById('mdash')?.addEventListener('change', e => set(x => { const v = (e.target as HTMLSelectElement).value; if (v) x.dash = v; else delete x.dash }))
  document.getElementById('malign')?.addEventListener('change', e => set(x => { const v = (e.target as HTMLSelectElement).value; if (v) x.align = v; else delete x.align }))
  document.getElementById('mtext')?.addEventListener('change', e => set(x => { x.text = (e.target as HTMLInputElement).value.trim() || x.text }))
  onNumB('mrx', (x, v) => { x.rx = Math.max(16, v) }); onNumB('mry', (x, v) => { x.ry = Math.max(16, v) })
  onNumB('mw', (x, v) => { x.w = Math.max(20, v) }); onNumB('mh', (x, v) => { x.h = Math.max(20, v) })
  onNumB('msize', (x, v) => { if (v === 54) delete x.size; else x.size = Math.max(24, Math.min(90, v)) })
  onNumB('mrot', (x, v) => { if (!v) delete x.rot; else x.rot = Math.max(-30, Math.min(30, v)) })
  document.getElementById('mbend')?.addEventListener('click', () => set(x => {
    // a new dot in the middle of the longest stretch
    let k = 1; for (let i = 2; i < x.pts.length; i++) if (Math.hypot(x.pts[i].x - x.pts[i - 1].x, x.pts[i].y - x.pts[i - 1].y) > Math.hypot(x.pts[k].x - x.pts[k - 1].x, x.pts[k].y - x.pts[k - 1].y)) k = i
    const a = x.pts[k - 1], b = x.pts[k]; x.pts.splice(k, 0, { x: round((a.x + b.x) / 2), y: round((a.y + b.y) / 2) })
  }))
  document.getElementById('munbend')?.addEventListener('click', () => set(x => { x.pts.splice(Math.floor(x.pts.length / 2), 1) }))
  document.getElementById('mflip')?.addEventListener('click', () => set(x => { x.pts.reverse() }))
  document.getElementById('mdel')?.addEventListener('click', () => delMark(mk!))
  pane.querySelectorAll<HTMLElement>('[data-mk]').forEach(b => b.addEventListener('click', () => {
    mk = +b.dataset.mk!; buildPane()
    const x = marks()[mk], c = x.k === 'arrow' ? arrowPath(x.pts)[12] ?? x.pts[0] : x.k === 'box' ? { x: x.x + x.w / 2, y: x.y + x.h / 2 } : x
    rend.centerOn(c.x, c.y)
  }))
}
function onNumB(id: string, f: (m: any, v: number) => void) {
  const el = document.getElementById(id) as HTMLInputElement | null
  el?.addEventListener('change', () => { const v = Number(el.value); if (!Number.isFinite(v) || mk === null) return; f(folderW().marks[mk], Math.round(v)); briefChanged(); buildPane() })
}

// ---------------- after any change ----------------
function changed(ground: boolean) {
  save()
  if (!watching) rebuild(ground)
  markChanges()
}
function markChanges() {
  const d = diff(), here = d[mid] ?? {}
  const names: Record<string, string> = { lines: 'roads and rivers', areas: 'marsh, lakes, town ground', crossings: 'fords and bridges', props: 'everyday objects', goal: 'goal', entries: 'wave entries', briefing: 'briefing', name: 'name', sub: 'name', biome: 'ground', music: 'music', intel: 'intel', size: 'size', id: 'new map', obstacles: 'cover', points: 'objectives', sectors: 'sector lines', anchors: 'rally spots', tape: 'start area', garrisons: 'olive squads', patrol: 'patrol', waves: 'waves', lanes: 'wave lanes', mastReveal: 'Mast reveal', medals: 'medals', tier: 'difficulty', powers: 'powers', standardPowers: 'standard powers', specials: 'call-ins', roster: 'squads', reserves: 'reserves', ski: 'ski waves', sappers: 'sappers', armorAt: 'olive tank', armorFrom: 'olive tank', mortarsFrom: 'mortars', drills: 'drills', hello: 'opening line', first: 'drill timing', gap: 'drill timing', bye: 'closing line', banner: 'closing banner', end: 'end screen' }
  const bd = briefDiff()
  const list = [...new Set(Object.keys(here).map(k => names[k] ?? k)), ...(bd[mid] ? ['briefing folder'] : [])]
  const other = allMids().filter(m => m !== mid && (d[m] || bd[m])).map(m => missionOf(m).name.replace('Operation ', ''))
  const gone = deleted()
  $('changed').textContent = (!DEFof() ? 'New map, not in the game yet' : list.length ? `Changed: ${list.join(', ')}` : 'No changes yet') + (other.length ? ` · also changed: ${other.join(', ')}` : '') + (gone.length ? ` · deleted: ${gone.join(', ')}` : '')
  const tabDirty: Record<string, string[]> = { olive: ['garrisons', 'patrol', 'waves', 'lanes', 'ski', 'sappers', 'armorAt', 'armorFrom', 'mortarsFrom', 'entries'], drills: ['drills', 'hello', 'first', 'gap', 'bye'], ground: ['name', 'biome', 'size', 'sectors'], story: ['briefing', 'sub', 'music', 'intel', 'banner', 'end'], goal: ['tier', 'medals', 'goal', 'mastReveal'], forces: ['powers', 'standardPowers', 'specials', 'roster', 'reserves'] }
  const dirty = (t: string) => !!tabDirty[t]?.some(k => k in here) || (t === 'brief' && !!bd[mid])
  document.querySelectorAll<HTMLElement>('#subtabs button').forEach(b => { b.querySelector('.dot')?.remove(); if (dirty(b.dataset.tab!)) b.insertAdjacentHTML('beforeend', '<span class="dot">•</span>') })
  document.querySelectorAll<HTMLElement>('#tabs button').forEach(b => { b.querySelector('.dot')?.remove(); if (groupsHere().find(g => g.id === b.dataset.group)?.tabs.some(dirty)) b.insertAdjacentHTML('beforeend', '<span class="dot">•</span>') })
  document.querySelectorAll<HTMLElement>('#missions button[data-m]').forEach(b => { const m = b.dataset.m as Mid; b.querySelector('small')!.textContent = !DEFof(m) ? 'new, only in the lab' : d[m] || bd[m] ? 'changed in the lab' : 'as in the game' })
}

// ---------------- the right-hand panel ----------------
// Four groups across the top; a group with several panels has a second row under it.
const LEAF_LABEL: Record<string, string> = { picked: 'Picked', ground: 'Ground and size', story: 'Text', brief: 'Marks', goal: 'Goal and medals', olive: 'Olive', forces: 'Squads and powers', drills: 'Drills', report: 'Report', plans: 'Plans', replays: 'Replays' }
const GROUPS = [{ id: 'map', label: 'Map', tabs: ['picked', 'ground'] }, { id: 'story', label: 'Story', tabs: ['story', 'brief'] }, { id: 'rules', label: 'Rules', tabs: ['goal', 'olive', 'forces'] }, { id: 'test', label: 'Test', tabs: ['report', 'plans', 'replays'] }]
/** Boot camp has drills instead of an olive plan, and no bot report (the bots don't do drills). */
const BOOT_GROUPS = [{ id: 'map', label: 'Map', tabs: ['picked', 'ground'] }, { id: 'story', label: 'Story', tabs: ['story', 'brief'] }, { id: 'rules', label: 'Rules', tabs: ['drills'] }]
const groupsHere = () => (isBoot() ? BOOT_GROUPS : GROUPS)
const groupOf = (t: string) => groupsHere().find(g => g.tabs.includes(t))
function buildTabs() {
  if (!groupOf(tab)) tab = isBoot() ? (tab === 'olive' || tab === 'goal' || tab === 'forces' ? 'drills' : 'picked') : tab === 'drills' ? 'olive' : 'picked'
  const gr = groupOf(tab)!
  const go = (t: string) => { const was = tab; tab = t; save(); if ((was === 'brief') !== (tab === 'brief')) { draft = null; mk = null; buildTools() } buildTabs(); buildPane(); markChanges() }
  $('tabs').innerHTML = groupsHere().map(g => `<button type="button" role="tab" data-group="${g.id}" aria-selected="${g.id === gr.id}">${g.label}</button>`).join('')
  $('tabs').querySelectorAll<HTMLElement>('button').forEach(b => b.addEventListener('click', () => { const g = groupsHere().find(x => x.id === b.dataset.group)!; if (g.id !== gr.id) go(g.tabs[0]) }))
  const sub = $('subtabs')
  sub.hidden = gr.tabs.length < 2
  sub.innerHTML = gr.tabs.length < 2 ? '' : gr.tabs.map(t => `<button type="button" role="tab" data-tab="${t}" aria-selected="${t === tab}">${LEAF_LABEL[t]}</button>`).join('')
  sub.querySelectorAll<HTMLElement>('button').forEach(b => b.addEventListener('click', () => go(b.dataset.tab!)))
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
  else if (tab === 'drills') drillsPane()
  else if (tab === 'ground' || tab === 'story' || tab === 'goal' || tab === 'forces') missionPane()
  else if (tab === 'brief') briefPane()
  else if (tab === 'replays') replaysPane()
  else if (tab === 'plans') plansPane()
  else reportPane()
  updateTag()
}

function pickedPane() {
  const d = D(), pane = $('pane'), s = sel
  if (!s && isCustom()) { pane.innerHTML = `<p class="note">Click something on the map to see its settings here: an objective, a road, river or ravine (then drag its dots), a marsh or lake, a ford or bridge, a target, a wave entry, an olive squad or a patrol stop, cover or a sector line.</p><p class="note">Paint the ground with the tools on the left. The goal is under Rules, the briefing under Story, the ground type under Map (Ground and size). Olive's steps are under Rules, Olive.</p>`; return }
  if (!s && isBoot()) { pane.innerHTML = `<p class="note">Click something on the map to see its settings here: a drill's olive squad or one of its men, cover, the gate, the khaki start or a sector line.</p><p class="note">The drill order and everything Command says are on the Drills tab. Each drill's olive show on the map where they'll stand when their drill starts.</p>`; return }
  if (!s) return
  let h = `<h3>${esc(describe(s))}</h3>`
  const del = (txt: string) => `<div class="btns" style="margin-top:8px"><button id="del">${txt}</button></div>`
  if (s.t === 'ob') {
    const o = d.obstacles[s.i], was = DEFof()?.obstacles[s.i]
    h += num('fx', 'Across (x)', o.x, { was: was?.x }) + num('fy', 'Down (y)', o.y, { was: was?.y })
    if ('w' in o) h += num('fw', 'Width', o.w, { min: 6 }) + num('fh', 'Height', o.h, { min: 6 })
    else h += num('fr', o.k === 'flak' ? 'Reach (red circle)' : 'Radius', o.r, { min: 4 })
    if (o.k === 'pill') h += `<div class="row"><label for="fcrew">Crew<small>${STATS.pillbox.crew} men who never leave it. MG: send a tank. Bazookas: pin them with MGs, then rush. Flamers burn out either.</small></label><select id="fcrew"><option value="mg" ${o.crew === 'mg' ? 'selected' : ''}>Machine gun</option><option value="bazooka" ${o.crew === 'bazooka' ? 'selected' : ''}>Bazookas</option></select></div>`
    if (o.k === 'pill') h += `<div class="row"><label for="fblow">Engineers can blow it up<small>Pick engineers and hold on it: it goes up with its crew.</small></label><input type="checkbox" id="fblow" ${o.blow ? 'checked' : ''}></div>`
    if (o.k === 'pill') h += `<div class="row"><label for="fslit">Fires out of its slit only<small>The crew only shoot south, out of the gun slit, ${Math.round(STATS.pillbox.arc * 180 / Math.PI)}° either side. Men coming from behind or the side are safe from it. Off: it fires all round.</small></label><input type="checkbox" id="fslit" ${o.slit ? 'checked' : ''}></div>`
    if (o.k === 'flak') h += `<p class="note">${STATS.flak.crew} olive riflemen work it. While one lives, each plane, supply drop or UAV called inside the circle is shot down ${Math.round(STATS.flak.shootDown * 100)}% of the time, and gunships take fire. Artillery still works. Shells, rockets or an engineer's charge wreck it; killing the crew silences it.</p>`
    if (o.k === 'bld') h += `<div class="row"><label for="fenter">Can be entered<small>Men go in, shoot out of the windows and are hard to hit. Tanks can't go in. Flamers and shells hurt them more.</small></label><input type="checkbox" id="fenter" ${o.enter ? 'checked' : ''}></div>`
    if (o.k === 'bld') h += `<div class="row"><label for="fblow">Engineers can blow it up<small>Pick engineers and hold on it: it goes up with everyone inside, and leaves rubble.</small></label><input type="checkbox" id="fblow" ${o.blow ? 'checked' : ''}></div>`
    if (o.k === 'gate') h += `<p class="note">Nobody gets past until engineers open it (pick them, hold on it). Put it across a road between buildings or rocks so there's no way round.</p>`
    if (o.k === 'mines') {
      h += `<p class="note">${o.n ? o.n : `About ${Math.max(STATS.mines.min, Math.round((Math.PI * o.r * o.r / 10000) * STATS.mines.per))}`} hidden mines. They blow up anyone who walks in, either side. Engineers clear them.</p>`
      h += num('fmines', 'Number of mines', o.n ?? 0, { min: 0, help: '0: from its size' })
      h += `<div class="row"><label for="fsecret">Olive doesn't know it's there<small>Our own minefield: khaki men go round it, olive men walk straight in.</small></label><input type="checkbox" id="fsecret" ${o.secret ? 'checked' : ''}></div>`
    }
    h += del('Delete it')
    pane.innerHTML = h
    const fe = document.getElementById('fenter') as HTMLInputElement | null
    fe?.addEventListener('change', () => { if (fe.checked) (o as any).enter = true; else delete (o as any).enter; changed(true); buildPane() })
    const fb = document.getElementById('fblow') as HTMLInputElement | null
    fb?.addEventListener('change', () => { if (fb.checked) (o as any).blow = true; else delete (o as any).blow; changed(true); buildPane() })
    const fsl = document.getElementById('fslit') as HTMLInputElement | null
    fsl?.addEventListener('change', () => { if (fsl.checked) (o as any).slit = true; else delete (o as any).slit; changed(true); buildPane() })
    const fs = document.getElementById('fsecret') as HTMLInputElement | null
    fs?.addEventListener('change', () => { if (fs.checked) (o as any).secret = true; else delete (o as any).secret; changed(true); buildPane() })
    onNum('fmines', v => { if (v > 0) (o as any).n = Math.round(v); else delete (o as any).n }, true)
    const fc = document.getElementById('fcrew') as HTMLSelectElement | null
    fc?.addEventListener('change', () => { (o as any).crew = fc.value; changed(true); buildPane() })
    onNum('fx', v => { o.x = v }, true); onNum('fy', v => { o.y = v }, true)
    onNum('fw', v => { (o as any).w = Math.max(6, v) }, true); onNum('fh', v => { (o as any).h = Math.max(6, v) }, true); onNum('fr', v => { (o as any).r = Math.max(4, v) }, true)
  } else if (s.t === 'pt') {
    const p = d.points[s.i], was = DEFof()?.points.find((q: any) => q.id === p.id)
    h += `<p class="note">${p.base ? 'If olive takes this, you lose. Moving it moves the khaki start area and rally spots too.' : 'Khaki has to take this. Its landmark moves with it.'}</p>`
    if (isCustom()) h += `<div class="row"><label for="fpname">Name</label><input id="fpname" value="${esc(p.name)}" style="width:150px"></div>`
    h += num('fx', 'Across (x)', p.x, { was: was?.x }) + num('fy', 'Down (y)', p.y, { was: was?.y }) + num('fr', 'Capture circle radius', p.r, { min: 20, was: was?.r })
    if (isCustom() && !p.base) {
      h += num('freveal', 'Taking it shows every olive for (s)', p.reveal ?? 0, { min: 0, was: was?.reveal ?? 0, help: 'It reads the olive radio net. 0: it doesn\'t' })
      h += num('flater', 'Phase two: shows up after (s)', p.later ?? 0, { min: 0, was: was?.later ?? 0, help: 'Not on the map at first. It shows up once every other objective has been khaki this long in a row (take & hold). 0: there from the start' })
      h += `<div class="row"><label for="fshell">Olive mortars on it once taken<small>Five shells come down on it a few seconds after khaki takes it.</small></label><input type="checkbox" id="fshell" ${p.shelled ? 'checked' : ''}></div>`
      h += del('Delete this objective')
    }
    pane.innerHTML = h
    const fpn = document.getElementById('fpname') as HTMLInputElement | null
    fpn?.addEventListener('change', () => { p.name = fpn.value.trim() || p.name; changed(false) })
    onNum('freveal', v => { if (v > 0) p.reveal = Math.round(v); else delete p.reveal })
    onNum('flater', v => { if (v > 0) p.later = Math.round(v); else delete p.later })
    const fsh = document.getElementById('fshell') as HTMLInputElement | null
    fsh?.addEventListener('change', () => { if (fsh.checked) p.shelled = true; else delete p.shelled; changed(false); buildPane() })
    onNum('fx', v => { beginDrag(s, false, { x: 0, y: 0 }); dragTo({ x: v - p.x, y: 0 }); drag = null }, true)
    onNum('fy', v => { beginDrag(s, false, { x: 0, y: 0 }); dragTo({ x: 0, y: v - p.y }); drag = null }, true)
    onNum('fr', v => { p.r = Math.max(20, v) })
  } else if (s.t === 'man' || s.t === 'gar') {
    const G = gar(s.g)!
    const dr = drillOf(s.g)
    if (dr) h += `<p class="note">Drill ${s.g - DRILL + 1}: ${esc(BOOT_KINDS[dr.k].name)}. They turn up when the drill starts. Their name and the rest of the drill are on the Drills tab.</p><div class="btns"><button id="toDrill">Open it on the Drills tab</button></div>`
    else h += `<div class="row"><label for="fname">Name</label><input id="fname" value="${esc(G.name)}" style="width:150px"></div><div class="row"><label for="fkey">Map letter</label><input id="fkey" value="${esc(G.key)}" maxlength="2" style="width:84px"></div>`
    h += `<h3>Men (${G.men.length})</h3>` + KINDS.map(k => `<div class="men"><span>${KIND_NAME[k]}</span><button data-add="${k}" aria-label="Add a ${KIND_NAME[k]}">+</button><button data-rem="${k}" aria-label="Remove a ${KIND_NAME[k]}">−</button><b>${G.men.filter(m => m.k === k).length}</b></div>`).join('')
    if (s.t === 'man') {
      const m = G.men[s.m]
      h += `<h3>This man</h3><div class="row"><label for="fkind">Type</label><select id="fkind">${KINDS.map(k => `<option value="${k}" ${k === m.k ? 'selected' : ''}>${KIND_NAME[k]}</option>`).join('')}</select></div>`
    }
    const route = !dr ? D().garrisons[s.g]?.route : undefined
    if (dr || !G.ally) h += `<p class="note" style="margin-top:6px">${dr ? 'Drag the squad’s tag to move them all, or one man to move just him.' : route ? `A patrol: it walks its ${route.length} stops round and round until it runs into khaki, then fights where it is. Drag the stops on the map (show Olive plan).` : 'Holds where it stands. Drag the squad’s tag to move them all, or one man to move just him.'}</p>`
    const AL = !dr && G.ally ? D().garrisons[s.g] : null
    if (AL) {
      h += `<p class="note" style="margin-top:6px">An ally: khaki in blue-gray plastic, no squad card, never takes orders. ${AL.cut ? 'Cut off: it holds where it stands until the player’s men reach it with no olive close; that frees it (+' + STATS.allies.reward + ' command points) and then ' : 'It '}${route ? `pushes through its ${route.length} stops once, fighting as it goes, and holds the last (show Olive plan to drag them).` : 'digs in where it stands and holds.'}</p>`
      h += `<div class="row"><label for="fcut">Cut off<small>Needs rescuing: a side bonus, never the goal.</small></label><input type="checkbox" id="fcut" ${AL.cut ? 'checked' : ''}></div>`
      h += `<div class="row"><label for="fat">Turns up at<small>Minutes:seconds in, where it's placed (say, the map's edge). Empty: there from the start.</small></label><input id="fat" value="${AL.at ? mmss(AL.at) : ''}" placeholder="from the start" style="width:84px"></div>`
      if (!AL.cut) h += `<div class="row"><label for="fevery">Keeps coming every<small>Minutes:seconds: a fresh squad like it turns up there again and again (never more than ${STATS.allies.waveMax} out at once). Empty: just the one.</small></label><input id="fevery" value="${AL.every ? mmss(AL.every) : ''}" placeholder="just once" style="width:84px"></div>`
      h += `<div class="btns"><button id="patrol">${route ? 'No route: hold here' : 'Give it a route'}</button></div>`
    } else if (!dr) h += `<div class="btns"><button id="patrol">${route ? 'Stop patrolling: hold here' : 'Make it a patrol'}</button></div>`
    if (dr) { if (s.t === 'man' && G.men.length > 1) h += del('Delete this man') }
    else h += del(s.t === 'man' ? 'Delete this man' : 'Delete the squad')
    pane.innerHTML = h
    document.getElementById('patrol')?.addEventListener('click', () => {
      const Gs = D().garrisons[s.g]
      if (Gs.route) delete Gs.route
      else { const c = centroid(Gs.men); Gs.route = [{ x: round(c.x), y: round(c.y) }, { x: clampX(c.x + 200), y: round(c.y) }, { x: clampX(c.x + 100), y: clampY(c.y + 140) }]; show.olive = true; ($('showOlive') as HTMLInputElement).checked = true }
      changed(false); buildPane()
    })
    const fcut = document.getElementById('fcut') as HTMLInputElement | null
    fcut?.addEventListener('change', () => { const A = D().garrisons[s.g]; if (fcut.checked) A.cut = true; else delete A.cut; changed(false); buildPane() })
    const fevery = document.getElementById('fevery') as HTMLInputElement | null
    fevery?.addEventListener('change', () => { const A = D().garrisons[s.g], t = parseT(fevery.value); if (fevery.value.trim() && Number.isFinite(t) && t > 0) A.every = Math.max(10, Math.round(t)); else delete A.every; changed(false); buildPane() })
    const fat = document.getElementById('fat') as HTMLInputElement | null
    fat?.addEventListener('change', () => { const A = D().garrisons[s.g], t = parseT(fat.value); if (fat.value.trim() && Number.isFinite(t) && t > 0) A.at = Math.round(t); else delete A.at; changed(false); buildPane() })
    document.getElementById('toDrill')?.addEventListener('click', () => { openDrills.add(s.g - DRILL); tab = 'drills'; buildTabs(); buildPane() })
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
    const r = d.garrisons[s.g].route!
    const ally = !!d.garrisons[s.g].ally
    h += `<p class="note">${esc(d.garrisons[s.g].name)} ${ally ? 'pushes from stop to stop once and holds the last.' : 'walks from stop to stop and round again.'}</p><div class="btns"><button id="addStop">Add a stop after this one</button></div>`
    h += del(r.length > 2 ? 'Delete this stop' : ally ? 'No route: hold here' : 'Stop patrolling: hold here')
    pane.innerHTML = h
    $('addStop').addEventListener('click', () => { const a = r[s.i], b = r[(s.i + 1) % r.length]; r.splice(s.i + 1, 0, { x: clampX((a.x + b.x) / 2 + 30), y: clampY((a.y + b.y) / 2 + 30) }); sel = { t: 'route', g: s.g, i: s.i + 1 }; changed(false); buildPane() })
  } else if (s.t === 'rally') {
    h += `<p class="note">This map has no khaki base, so here is where fresh squads gather until every objective is taken. It moves with the start area tape and the first rifle squads.</p>`
    pane.innerHTML = h
  } else if (s.t === 'xs' || s.t === 'ys') {
    const arr = d.sectors[s.t]
    h += num('fv', s.t === 'xs' ? 'Across (x)' : 'Down (y)', arr[s.i])
    h += del('Delete this line')
    pane.innerHTML = h
    onNum('fv', v => { arr[s.i] = v; arr.sort((a, b) => a - b) })
  }
  else customPicked(s, h, del)
  document.getElementById('del')?.addEventListener('click', () => { remove(sel); buildPane() })
}
/** Settings for painted ground, crossings, targets and wave entries (maps made here). */
function customPicked(s: Sel, h: string, del: (t: string) => string) {
  const c = C(), pane = $('pane')
  if (s.t === 'line') {
    const L = c.lines[s.i]
    h += `<div class="row"><label for="fkind">Kind</label><select id="fkind">${(['road', 'river', 'ravine', 'cliff', 'wire', 'traps', 'wadi'] as const).map(k => `<option value="${k}" ${L.k === k ? 'selected' : ''}>${lineName(k)}</option>`).join('')}</select></div>`
    h += num('fw', 'Width', L.w, { min: 6 })
    h += `<p class="note">${L.k === 'river' ? 'Nobody crosses a river except at a ford or a bridge (use those tools on it).' : L.k === 'ravine' ? 'Nobody crosses a ravine except at a ford or a bridge (use those tools on it).' : L.k === 'cliff' ? 'Nobody climbs a cliff, anywhere: everyone goes round its ends. Men still see and shoot across. Fords and bridges don\'t work on it.' : L.k === 'wire' ? `Men can't get through barbed wire anywhere. Tanks and trucks flatten a gap about ${STATS.wire.gap} px wide wherever they drive over it, and engineers cut one where you send them. Men see and shoot across it.` : L.k === 'traps' ? `Tanks and trucks can't get through tank traps anywhere, and a convoy halts at them until they're cleared. Men walk straight through, and see and shoot across. Engineers blow a gap about ${STATS.traps.gap} px wide where you send them.` : L.k === 'wadi' ? 'A dry river bed. Looks only.' : 'Roads cross marsh at full speed. A convoy drives a road from its first dot to its last.'} Drag a dot to move it, drag the line to move it all.</p>`
    h += `<div class="btns"><button id="addDot">Add a dot at the end</button>${s.p !== undefined ? '<button id="insDot">Add a dot after this one</button>' : ''}${L.k === 'cliff' ? '<button id="flip">Flip the high side</button>' : ''}</div>`
    h += del(s.p !== undefined && L.pts.length > 2 ? 'Delete this dot' : `Delete the ${lineName(L.k).toLowerCase()}`)
    if (s.p !== undefined && L.pts.length > 2) h += `<div class="btns"><button id="delAll">Delete the whole ${lineName(L.k).toLowerCase()}</button></div>`
    pane.innerHTML = h
    ;($('fkind') as HTMLSelectElement).addEventListener('change', e => { L.k = (e.target as HTMLSelectElement).value as any; changed(true); buildPane() })
    onNum('fw', v => { L.w = Math.max(6, v) }, true)
    document.getElementById('flip')?.addEventListener('click', () => { L.pts.reverse(); if (s.p !== undefined) s.p = L.pts.length - 1 - s.p; changed(true); buildPane() })
    wireDots(L.pts, s)
  } else if (s.t === 'area') {
    const A = c.areas[s.i]
    h += `<div class="row"><label for="fkind">Kind</label><select id="fkind">${(['marsh', 'water', 'paved'] as const).map(k => `<option value="${k}" ${A.k === k ? 'selected' : ''}>${AREA_NAME[k]}</option>`).join('')}</select></div>`
    h += `<p class="note">${A.k === 'marsh' ? 'Men wade slowly, tanks nearly stop. Roads across it are fine.' : A.k === 'water' ? 'Deep: blocks everyone. A ford or bridge on its edge opens a way.' : 'Paved town ground. Looks only.'} Drag a dot to reshape it.</p>`
    h += `<div class="btns"><button id="addDot">Add a dot at the end</button>${s.p !== undefined ? '<button id="insDot">Add a dot after this one</button>' : ''}</div>`
    h += del(s.p !== undefined && A.pts.length > 3 ? 'Delete this dot' : 'Delete it')
    if (s.p !== undefined && A.pts.length > 3) h += `<div class="btns"><button id="delAll">Delete the whole outline</button></div>`
    pane.innerHTML = h
    ;($('fkind') as HTMLSelectElement).addEventListener('change', e => { A.k = (e.target as HTMLSelectElement).value as any; changed(true); buildPane() })
    wireDots(A.pts, s)
  } else if (s.t === 'cross') {
    const q = c.crossings[s.i]
    h += `<div class="row"><label for="fkind">Kind</label><select id="fkind"><option value="ford" ${q.k === 'ford' ? 'selected' : ''}>Ford (wade, slow)</option><option value="bridge" ${q.k === 'bridge' ? 'selected' : ''}>Bridge</option></select></div>`
    if (q.k === 'bridge') h += `<div class="row"><label for="feng">Engineers<small>Pick engineers and hold on the bridge to do the job.</small></label><select id="feng"><option value="" ${!q.blow && !q.broken ? 'selected' : ''}>Nothing to do</option><option value="blow" ${q.blow ? 'selected' : ''}>Can blow it up</option><option value="broken" ${q.broken ? 'selected' : ''}>Starts broken: they rebuild it</option></select></div>`
    if (q.k === 'bridge' && !q.broken) {
      h += `<div class="row txt"><label for="fsap">Olive sappers come at<small>Minutes:seconds in, commas between teams. Empty: none. Olive on the bridge with no khaki near sets a charge (${STATS.bridge.charge} s); heavy shelling brings it down too.</small></label><input id="fsap" value="${esc((q.sappers?.at ?? []).map(mmss).join(', '))}" placeholder="none" style="width:150px"></div>`
      if (q.sappers) h += `<div class="row txt"><label for="fsapfrom">They walk in at entry</label><select id="fsapfrom">${c.entries.map((_, k) => `<option value="${k}" ${k === q.sappers!.from ? 'selected' : ''}>${k + 1}</option>`).join('')}</select></div>`
    }
    h += num('fr', 'Half width', q.r, { min: 20, help: 'How wide a gap it opens in the river or ravine' })
    h += `<p class="note">Put it on a river, a ravine or the edge of a lake. Drag the small square to make it wider.</p>` + del('Delete it')
    pane.innerHTML = h
    const fsap = document.getElementById('fsap') as HTMLInputElement | null
    fsap?.addEventListener('change', () => {
      const at = fsap.value.split(',').map(v => parseT(v)).filter(v => Number.isFinite(v) && v >= 0).map(v => Math.round(v)).sort((a, b) => a - b)
      if (at.length) q.sappers = { at, from: q.sappers?.from ?? Math.max(0, c.entries.length - 1) }; else delete q.sappers
      changed(true); buildPane()
    })
    document.getElementById('fsapfrom')?.addEventListener('change', e => { if (q.sappers) q.sappers.from = Number((e.target as HTMLSelectElement).value); changed(false); buildPane() })
    ;($('fkind') as HTMLSelectElement).addEventListener('change', e => { q.k = (e.target as HTMLSelectElement).value as any; if (q.k === 'ford') { delete q.blow; delete q.broken; delete q.sappers } changed(true); buildPane() })
    document.getElementById('feng')?.addEventListener('change', e => { const v = (e.target as HTMLSelectElement).value; delete q.blow; delete q.broken; if (v === 'blow') q.blow = true; if (v === 'broken') { q.broken = true; delete q.sappers } changed(true); buildPane() })
    onNum('fr', v => { q.r = Math.max(20, v) }, true)
  } else if (s.t === 'prop') {
    const q = c.props![s.i], m = PROP_SIZE[q.k]
    h += `<div class="row"><label for="fkind">Kind</label><select id="fkind">${PROP_KINDS.map(k => `<option value="${k}" ${q.k === k ? 'selected' : ''}>${PROP_NAME[k]}</option>`).join('')}</select></div>`
    h += num('fr', q.k === 'groove' || q.k === 'match' ? 'Half length' : 'Size (radius)', q.r, { min: m[0], max: m[1], step: 2 })
    h += num('fa', 'Turn (degrees)', q.a, { min: 0, max: 359, step: 5 })
    h += `<p class="note">${PROP_NOTE[q.k]} Scenery only: it never gets a marker, a radio line or a prize, and it changes nothing in a fight. Drag the small square to size it.</p>` + del('Delete it')
    pane.innerHTML = h
    ;($('fkind') as HTMLSelectElement).addEventListener('change', e => { q.k = (e.target as HTMLSelectElement).value as PropKind; q.r = Math.max(PROP_SIZE[q.k][0], Math.min(PROP_SIZE[q.k][1], q.r)); changed(true); buildPane() })
    onNum('fr', v => { q.r = Math.max(m[0], Math.min(m[1], v)) }, true)
    onNum('fa', v => { q.a = ((Math.round(v) % 360) + 360) % 360 }, true)
  } else if (s.t === 'target') {
    const t = c.goal.targets[s.i]
    h += `<div class="row"><label for="ftname">Name</label><input id="ftname" value="${esc(t.name)}" style="width:150px"></div>`
    h += `<p class="note">${c.goal.type === 'destroy' ? `Khaki blows it up with shells, rockets and bombs, or by standing men on it with no olive near for ${STATS.targets.charge} seconds.` : 'Targets only count when the goal (Rules tab) is Destroy the targets.'}</p>` + del('Delete it')
    pane.innerHTML = h
    const f = $('ftname') as HTMLInputElement
    f.addEventListener('change', () => { t.name = f.value.trim() || t.name; changed(false) })
  } else if (s.t === 'entry') {
    const n = forcesAt(c, s.i)
    h += `<p class="note">Fresh olive forces walk in here (on the north edge, ones marked Truck drive in). ${n} of the olive steps use it (pick each one's entry under Rules, Olive). Sappers and the convoy's late tank come in at an entry too.</p>` + (c.entries.length > 1 ? del('Delete it') : '')
    pane.innerHTML = h
  }
  const dAll = document.getElementById('delAll')
  dAll?.addEventListener('click', () => { if (s.t === 'line' || s.t === 'area') { remove({ t: s.t, i: s.i }); buildPane() } })
}
function wireDots(pts: Pt[], s: Sel) {
  document.getElementById('addDot')?.addEventListener('click', () => {
    const a = pts[pts.length - 1], b = pts[pts.length - 2] ?? { x: a.x - 60, y: a.y }
    pts.push({ x: round(a.x + (a.x - b.x) * 0.5 + 10), y: round(a.y + (a.y - b.y) * 0.5 + 10) }); changed(true); buildPane()
  })
  document.getElementById('insDot')?.addEventListener('click', () => {
    if (!('p' in s) || s.p === undefined) return
    const a = pts[s.p], b = pts[(s.p + 1) % pts.length]
    pts.splice(s.p + 1, 0, { x: round((a.x + b.x) / 2 + 12), y: round((a.y + b.y) / 2 + 12) }); sel = { ...s, p: s.p + 1 } as Sel; changed(true); buildPane()
  })
}

// ---------------- the Olive tab: olive's steps ----------------
// Olive is scripted as steps, like the Plans tab's made-up players: when (a time, a while after another
// step, khaki taking an objective or walking into a sector, targets blown, another step's men all dead),
// who (a fresh force from an entry, a placed squad, every placed squad, another step's men) and do (go for
// the goal, attack or defend a sector, mortars). Sectors are picked by clicking the map.
/** waiting for a map click to set a step's sector */
let olivePick: { step: number; part: 'when' | 'do' } | null = null
/** how many fresh forces come in at entry i */
const forcesAt = (c: CustomMap, i: number) => oliveSteps(c).filter(st => st.who?.k === 'new' && (c.entries[st.who.from] ? st.who.from : 0) === i).length
const O_WHEN: [OliveWhen['k'], string][] = [['time', 'At a time'], ['after', 'After another step'], ['captured', 'When khaki takes an objective'], ['entered', 'When khaki enters a sector'], ['targets', 'When targets are blown'], ['wiped', "When a step's olive is wiped out"]]
const O_WHO: [OliveWho['k'], string][] = [['new', 'Fresh force from an entry'], ['squad', 'A placed olive squad'], ['garrisons', 'Every placed olive squad'], ['step', "Another step's olive"]]
const O_DO: [OliveDo['k'], string][] = [['goal', 'Go for the goal'], ['attack', 'Attack a sector'], ['defend', 'Defend a sector'], ['mortar', 'Mortars']]
const oliveNames = () => [...new Set(C().garrisons.filter(g => !g.ally).map(g => g.name))]
function newOWhen(k: OliveWhen['k'], prev: OliveWhen, i: number): OliveWhen {
  if (k === 'time') return { k, t: prev.k === 'time' ? prev.t : 60 }
  if (k === 'after' || k === 'wiped') return k === 'after' ? { k, step: i > 0 ? i - 1 : 1, wait: 20 } : { k, step: i > 0 ? i - 1 : 1 }
  if (k === 'captured') return { k, id: C().points.find(q => !q.base)?.id ?? '' }
  if (k === 'entered') { const o = C().points.find(q => !q.base) ?? { x: W() / 2, y: H() / 2 }; return { k, ...sectorAtP(o) } }
  return { k: 'targets', n: 1 }
}
function newOWho(k: OliveWho['k'], i: number): OliveWho {
  if (k === 'new') return { k, from: 0, rifles: 6, mg: 1, bazooka: 0, tanks: 0 }
  if (k === 'squad') return { k, name: oliveNames()[0] ?? '' }
  if (k === 'step') return { k, step: i > 0 ? i - 1 : 1 }
  return { k: 'garrisons' }
}
function newODo(k: OliveDo['k'], w?: OliveWhen): OliveDo {
  // a counter-attack goes where khaki just was: the objective it took, the sector it walked into
  if (k === 'attack' || k === 'defend') {
    if (w?.k === 'entered') return { k, i: w.i, j: w.j }
    const o = (w?.k === 'captured' ? C().points.find(q => q.id === w.id) : null) ?? C().points.find(q => q.owner === 'khaki' && !q.base) ?? C().points.find(q => !q.base) ?? { x: W() / 2, y: H() / 2 }
    return { k, ...sectorAtP(o) }
  }
  if (k === 'mortar') return { k }
  return { k: 'goal' }
}
function oliveRow(st: OliveStep, i: number, n: number, was: OliveStep | undefined) {
  const c = C(), w = st.when, who = st.who, d = st.do
  const pick = (part: string, val: string) => `<button class="pk ${olivePick?.step === i && olivePick.part === part ? 'on' : ''}" data-ok="${i}:${part}" title="Click, then click the map">${val} ✎</button>`
  const stepSel = (f: string, v: number) => `<select data-f="${f}">${Array.from({ length: n }, (_, k) => k === i ? '' : opt(String(k), `step ${k + 1}`, v === k)).join('')}</select>`
  let wp = ''
  if (w.k === 'time') wp = `<input class="t" data-f="t" value="${mmss(w.t)}" aria-label="Time (m:ss)">`
  else if (w.k === 'after') wp = `${stepSel('step', w.step)} + <input class="n" type="number" min="0" data-f="wait" value="${w.wait}" aria-label="Seconds after"> s`
  else if (w.k === 'wiped') wp = stepSel('step', w.step)
  else if (w.k === 'captured') wp = `<select data-f="id">${c.points.filter(q => !q.base).map(q => opt(q.id, q.name, q.id === w.id)).join('')}</select>`
  else if (w.k === 'entered') wp = pick('when', secWord(w))
  else if (w.k === 'targets') wp = `<input class="n" type="number" min="1" data-f="n" value="${w.n}" aria-label="How many">`
  let hp = ''
  if (who?.k === 'new') {
    const north = (c.entries[who.from]?.y ?? 0) < 80
    hp = `${(['rifles', 'mg', 'bazooka', 'tanks'] as const).map(f => `<label class="inl" style="gap:3px">${{ rifles: 'Rifle', mg: 'MG', bazooka: 'Baz', tanks: 'Tank' }[f]}<input class="n" style="width:42px" type="number" min="0" max="30" data-f="${f}" value="${who[f]}"></label>`).join('')}
      <label class="inl">Entry <select data-f="from">${c.entries.map((_, k) => opt(String(k), String(k + 1), k === who.from)).join('')}</select></label>
      <label class="inl" ${!north && !who.truck ? 'title="Only from an entry on the north edge"' : ''}><input type="checkbox" data-f="truck" ${who.truck ? 'checked' : ''} ${!north && !who.truck ? 'disabled' : ''}> Truck</label>
      <label class="inl"><input type="checkbox" data-f="mortars" ${st.mortars ? 'checked' : ''}> Mortars</label>`
  } else if (who?.k === 'squad') hp = `<select data-f="name">${oliveNames().map(nm => opt(nm, nm, nm === who.name)).join('')}</select>`
  else if (who?.k === 'step') hp = stepSel('step', who.step)
  let dp = ''
  if (d.k === 'attack' || d.k === 'defend') dp = pick('do', secWord(d))
  else if (d.k === 'mortar') dp = d.i != null && d.j != null ? `${pick('do', `on ${secWord(d as { i: number; j: number })}`)} <button class="pk" data-ogoal="${i}" title="Shell the goal instead">goal</button>` : `on the goal ${pick('do', 'or a sector')}`
  return `<div class="step ${olivePick?.step === i ? 'picking' : ''} ${!same(st, was) ? 'changed' : ''}" data-i="${i}" ${!same(st, was) ? 'style="border-left:3px solid var(--alert)"' : ''}>
    <div class="sh"><b>${i + 1}</b><span class="sp"></span><button data-omv="${i}:-1" ${i === 0 ? 'disabled' : ''} aria-label="Move up">↑</button><button data-omv="${i}:1" ${i === n - 1 ? 'disabled' : ''} aria-label="Move down">↓</button><button data-odel="${i}" aria-label="Delete step">✕</button></div>
    <div class="sl"><span class="lb">When</span><select data-opart="when">${O_WHEN.filter(([k]) => k !== 'targets' || c.goal.type === 'destroy' || w.k === 'targets').map(([k, l]) => opt(k, l, w.k === k)).join('')}</select><span class="pp" data-opp="when">${wp}</span></div>
    ${d.k !== 'mortar' ? `<div class="sl"><span class="lb">Who</span><select data-opart="who">${O_WHO.map(([k, l]) => opt(k, l, who?.k === k)).join('')}</select><span class="pp" data-opp="who" style="flex-wrap:wrap;row-gap:4px">${hp}</span></div>` : ''}
    <div class="sl"><span class="lb">Do</span><select data-opart="do">${O_DO.map(([k, l]) => opt(k, l, d.k === k)).join('')}</select><span class="pp" data-opp="do">${dp}</span></div>
    <div class="sl"><span class="lb">Say</span><input data-ob="0" placeholder="${who?.k === 'new' ? 'Headline (empty: the game picks)' : 'Headline (empty: none)'}" value="${esc(st.banner?.[0] ?? '')}" style="width:150px"><input data-ob="1" placeholder="Line under it" value="${esc(st.banner?.[1] ?? '')}" style="flex:1;min-width:120px"></div>
  </div>`
}
function olivePane() {
  const pane = $('pane')
  if (!isCustom()) return
  const c = C(), was = DEFof() as CustomMap | undefined, S = (c.olive ??= oliveSteps(c)), W0 = was ? oliveSteps(was) : []
  let h = `<h3>Olive steps</h3><p class="note">What olive does, and when. Each step waits for its moment, then gives its order once. A fresh force walks in at its entry (drag entries on the map; Truck: rides in from the north edge, five to a truck; Mortars: shells land where it's going). Go for the goal: ${c.goal.type === 'escort' ? 'hunt the convoy' : c.goal.type === 'destroy' ? 'guard the targets' : 'the objectives khaki holds, or the khaki start'}. Times are minutes:seconds in.${c.goal.type === 'hold' ? ' Hold is won once every step due on the clock has gone and the olive it brought is dead; a step waiting on something khaki never did doesn\'t count.' : ''}</p>`
  const probs = oliveProblems(c)
  if (probs.length) h += `<p class="warn">${probs.map(esc).join(' · ')}</p>`
  h += `<div class="steps">${S.map((st, i) => oliveRow(st, i, S.length, W0[i])).join('')}</div>`
  h += `<div class="btns" style="margin-top:6px"><button id="addStep">Add a step</button></div>`
  h += num('osq', 'Men per squad when a force walks in', c.waveSquad ?? 6, { min: 1, max: 20, was: was ? was.waveSquad ?? 6 : undefined, help: 'A bigger force splits into squads this size. Trucks carry five each.' })
  h += `<h3>Mortar barrage</h3><div class="row ${was && was.barrage !== c.barrage ? 'changed' : ''}"><label for="obar">Olive mortars start at<small>Minutes:seconds in, then every 80 to 110 s, on ${c.goal.type === 'escort' ? 'the lead truck' : 'what khaki holds'}. Empty: none.</small></label><input id="obar" class="t" value="${c.barrage != null ? mmss(c.barrage) : ''}" placeholder="none" style="width:84px"></div>`
  const sap = c.crossings.filter(q => q.sappers)
  if (sap.length) h += `<p class="note">Sappers: ${sap.map(q => `${q.sappers!.at.map(mmss).join(', ')} for the bridge in ${sectorOfPt(q)}`).join('; ')}. Pick the bridge on the map to change them.</p>`
  h += `<h3>Olive on the map at the start</h3>` + garrisonList(false)
  if (c.garrisons.some(g => g.ally)) h += `<h3>Allies (they fight on their own)</h3>` + garrisonList(true)
  pane.innerHTML = h
  const redo = () => { changed(false); buildPane() }
  $('addStep').addEventListener('click', () => {
    const l = S[S.length - 1]
    S.push(l ? { ...clone(l), when: l.when.k === 'time' ? { k: 'time', t: l.when.t + 60 } : clone(l.when), banner: undefined } : { when: { k: 'time', t: 120 }, who: newOWho('new', 0), do: { k: 'goal' } })
    if (!S[S.length - 1].banner) delete S[S.length - 1].banner
    redo()
  })
  // step numbers other steps point at follow a move or a delete
  const renumber = (f: (k: number) => number | null) => {
    for (const st of S) {
      if ((st.when.k === 'after' || st.when.k === 'wiped')) { const k = f(st.when.step); if (k == null) st.when = { k: 'time', t: 60 }; else st.when.step = k }
      if (st.who?.k === 'step') { const k = f(st.who.step); if (k == null) st.who = { k: 'garrisons' }; else st.who.step = k }
    }
  }
  pane.querySelectorAll<HTMLElement>('[data-omv]').forEach(b => b.addEventListener('click', () => {
    const [i, dir] = b.dataset.omv!.split(':').map(Number), j = i + dir
    ;[S[i], S[j]] = [S[j], S[i]]; renumber(k => (k === i ? j : k === j ? i : k)); olivePick = null; redo()
  }))
  pane.querySelectorAll<HTMLElement>('[data-odel]').forEach(b => b.addEventListener('click', () => {
    const i = Number(b.dataset.odel); S.splice(i, 1); renumber(k => (k === i ? null : k > i ? k - 1 : k)); olivePick = null; redo()
  }))
  pane.querySelectorAll<HTMLElement>('[data-ok]').forEach(b => b.addEventListener('click', () => {
    const [i, part] = b.dataset.ok!.split(':')
    olivePick = olivePick?.step === +i && olivePick.part === part ? null : { step: +i, part: part as 'when' | 'do' }
    buildPane()
  }))
  pane.querySelectorAll<HTMLElement>('[data-ogoal]').forEach(b => b.addEventListener('click', () => { S[+b.dataset.ogoal!].do = { k: 'mortar' }; redo() }))
  pane.querySelectorAll<HTMLElement>('.steps .step').forEach(row => {
    const i = Number(row.dataset.i), st = S[i]
    row.querySelector<HTMLSelectElement>('[data-opart="when"]')!.addEventListener('change', e => { st.when = newOWhen((e.target as HTMLSelectElement).value as OliveWhen['k'], st.when, i); redo() })
    row.querySelector<HTMLSelectElement>('[data-opart="who"]')?.addEventListener('change', e => { st.who = newOWho((e.target as HTMLSelectElement).value as OliveWho['k'], i); if (st.who.k !== 'new') delete st.mortars; redo() })
    row.querySelector<HTMLSelectElement>('[data-opart="do"]')!.addEventListener('change', e => {
      st.do = newODo((e.target as HTMLSelectElement).value as OliveDo['k'], st.when)
      if (st.do.k === 'mortar') { delete st.who; delete st.mortars } else st.who ??= newOWho('new', i)
      redo()
    })
    for (const part of ['when', 'who', 'do'] as const) row.querySelectorAll<HTMLInputElement | HTMLSelectElement>(`[data-opp="${part}"] [data-f]`).forEach(el => el.addEventListener('change', () => {
      const o = st[part] as any, f = el.dataset.f!, v = el.value
      if (f === 't') { const t = parseT(v); if (Number.isFinite(t) && t >= 0) o.t = Math.round(t) }
      else if (f === 'truck') { if ((el as HTMLInputElement).checked) o.truck = true; else delete o.truck }
      else if (f === 'mortars') { if ((el as HTMLInputElement).checked) st.mortars = true; else delete st.mortars }
      else if (f === 'id' || f === 'name') o[f] = v
      else if (f === 'step' || f === 'from') o[f] = Number(v)
      else { const x = Number(v); if (Number.isFinite(x)) o[f] = Math.max(f === 'wait' ? 0 : f === 'n' ? 1 : 0, Math.min(f === 'wait' ? 3600 : 30, Math.round(x))) }
      redo()
    }))
    row.querySelectorAll<HTMLInputElement>('[data-ob]').forEach(el => el.addEventListener('change', () => {
      const b: [string, string] = [...(st.banner ?? ['', ''])] as [string, string]; b[+el.dataset.ob!] = el.value.trim().slice(0, 80)
      if (b[0] || b[1]) st.banner = b; else delete st.banner
      changed(false)
    }))
  })
  onNum('osq', v => { const n = Math.max(1, Math.min(20, Math.round(v))); if (n === 6) delete c.waveSquad; else c.waveSquad = n })
  const ob = $('obar') as HTMLInputElement
  ob.addEventListener('change', () => { const t = parseT(ob.value); if (ob.value.trim() && Number.isFinite(t)) c.barrage = Math.max(0, Math.round(t)); else delete c.barrage; changed(false); buildPane() })
  pane.querySelectorAll<HTMLElement>('[data-gar]').forEach(b => b.addEventListener('click', () => { sel = { t: 'gar', g: +b.dataset.gar! }; tab = 'picked'; buildTabs(); buildPane(); const G = gar(sel.g)!; const cc = centroid(G.men); rend.centerOn(cc.x, cc.y) }))
}
/** A map click while an olive step waits for its sector. */
function pickForOlive(p: Pt) {
  const pk = olivePick, S = C().olive; if (!pk || !S?.[pk.step]) return
  Object.assign(S[pk.step][pk.part] as object, sectorAtP(p))
  olivePick = null; changed(false); buildPane()
}
/** Olive's steps on the map: the sectors they wait on and go for, numbered. */
function oliveMarks(label: (text: string, x: number, y: number, col?: string, bg?: string) => void) {
  const c = C(), g = gridFor(W(), H(), D().sectors), px = 1 / rend.view.sc, at = new Map<string, number>()
  const tag = (text: string, x: number, y: number, col: string, bg: string) => { const k = `${Math.round(x / 40)},${Math.round(y / 40)}`, n = at.get(k) ?? 0; at.set(k, n + 1); label(text, x, y + n * 18 * px, col, bg) }
  oliveSteps(c).forEach((st, i) => {
    const w = st.when, d = st.do, on = olivePick?.step === i
    if (w.k === 'entered') { const q = sectorCenter(g, w); tag(`${i + 1} · when khaki comes in`, q.x, q.y - 30 * px, '#ebe4cf', on ? '#e27a3b' : 'rgba(27,29,22,.82)') }
    if (w.k === 'captured') { const q = c.points.find(p => p.id === w.id); if (q) tag(`${i + 1} · when khaki takes it`, q.x, q.y - 40 * px, '#ebe4cf', on ? '#e27a3b' : 'rgba(27,29,22,.82)') }
    if ((d.k === 'attack' || d.k === 'defend' || d.k === 'mortar') && d.i != null && d.j != null) { const q = sectorCenter(g, d as { i: number; j: number }); tag(`${i + 1} · olive ${d.k === 'mortar' ? 'mortars' : d.k}`, q.x, q.y, '#f4ecd6', on ? '#e27a3b' : d.k === 'defend' ? '#5b6b2e' : '#b0362a') }
  })
}
/** "C2": the sector a spot is in, on this map. */
const sectorOfPt = (p: Pt) => sectorName(sectorAt(gridFor(W(), H(), D().sectors), p))
function garrisonList(ally = false) {
  const count = (G: GarrisonSpec) => KINDS.map(k => [k, G.men.filter(m => m.k === k).length] as const).filter(([, n]) => n).map(([k, n]) => `${n} ${KIND_NAME[k]}`).join(', ') + (G.ally ? (G.cut ? ', cut off' : '') + (G.at ? `, in at ${mmss(G.at)}` : '') + (G.every && !G.cut ? `, every ${mmss(G.every)}` : '') + (G.route ? ', with a route' : '') : G.route ? ', patrolling' : '')
  return `<div class="btns" style="flex-direction:column;align-items:stretch">` + garList().filter(g => !!gar(g)!.ally === ally).map(g => { const G = gar(g)!; return `<button data-gar="${g}" style="text-transform:none;letter-spacing:0;text-align:left"><b>${esc(G.key)} · ${esc(G.name)}</b> <small style="color:var(--muted)">${count(G)}</small></button>` }).join('') + `</div><p class="note">Add one with the + Olive squad tool.</p>`
}

// ---------------- boot camp's drills (the Drills tab) ----------------
/** Which drills are opened up on the Drills tab. */
const openDrills = new Set<number>()
const KIND_ORDER = (k: BootKind) => BOOT_STEPS.indexOf(k)
const TOKENS = `<b>{sector}</b> where the drill's olive (or the gate) are · <b>{squad}</b> the squad it's about · <b>{secs}</b> seconds left · <b>{Tap}</b> / <b>{Hold}</b> / <b>{Drag}</b> / <b>{Pan}</b> / <b>{Zoom}</b> become “Tap” / “Hold on” / “Drag” / “Drag two fingers” / “Tap + or −” on a phone and “Click” / “Right-click” / “Right-drag” / “Click and drag” / “Roll the mouse wheel or click + / −” with a mouse (lower case <b>{tap}</b> / <b>{hold}</b> / <b>{drag}</b> / <b>{pan}</b> / <b>{zoom}</b> too)`
const area = (id: string, label: string, v: string, was: string | undefined, rows = 2, help = '') =>
  `<div class="row ${was !== undefined && was !== v ? 'changed' : ''}"><label for="${id}" class="wide">${label}${help ? `<small>${help}</small>` : ''}</label><textarea id="${id}" class="wide" rows="${rows}">${esc(v)}</textarea></div>`
/** A fresh drill of a kind: the game's own version of it if it has one. */
function blankDrill(k: BootKind): BootDrill {
  const was = (DEF.bootcamp as BootMap).drills.find(d => d.k === k)
  if (was) return clone(was)
  const c = { x: round(W() / 2), y: round(H() / 2) }
  return { k, name: BOOT_KINDS[k].olive ? 'Olive squad' : '', men: BOOT_KINDS[k].olive ? [{ k: k === 'tank' ? 'tank' : 'rifle', ...c }] : [], cp: 0, say: '', after: '', tips: Object.fromEntries(Object.keys(BOOT_KINDS[k].tips).map(t => [t, ''])) }
}
function drillsPane() {
  const B = BC(), was = DEF.bootcamp as BootMap, pane = $('pane')
  const wasOf = (d: BootDrill) => was.drills.find(x => x.k === d.k)
  let h = `<p class="note">The drills run top to bottom; each waits until the player has done it. Lines can use: ${TOKENS}.</p>`
  h += area('bhello', 'Opening line (Command, at the very start)', B.hello, was.hello)
  h += num('bfirst', 'Seconds before the first drill', B.first, { min: 0, step: 0.5, was: was.first }) + num('bgap', 'Seconds between drills', B.gap, { min: 0, step: 0.5, was: was.gap })
  h += `<h3>Drills (${B.drills.length})</h3>`
  B.drills.forEach((d, i) => {
    const K = BOOT_KINDS[d.k], w = wasOf(d), ch = !same(d, w) || was.drills.indexOf(w!) !== i
    h += `<details class="drill ${ch ? 'changed' : ''}" data-d="${i}" ${openDrills.has(i) ? 'open' : ''}><summary><b>${i + 1}</b> ${esc(K.name)}${d.men.length && K.olive ? ` <small>· ${esc(d.name)}</small>` : ''}</summary>`
    h += `<div class="btns"><button data-up="${i}" ${i ? '' : 'disabled'} aria-label="Move drill ${i + 1} up">↑</button><button data-down="${i}" ${i < B.drills.length - 1 ? '' : 'disabled'} aria-label="Move drill ${i + 1} down">↓</button><button data-playd="${i}">▶ Play from here</button><button data-deld="${i}">Take it out</button></div>`
    h += `<p class="note">${esc(K.done)}</p>`
    h += area(`dsay${i}`, d.k === 'flare' ? 'The flare call (said by the squad that fires it)' : 'Command’s order when it starts', d.say, w?.say, 3)
    h += area(`dafter${i}`, 'Command’s line once it’s done', d.after, w?.after, 2, 'Leave empty for none')
    if (K.olive) {
      h += `<div class="row txt"><label for="dname${i}">Olive squad</label><input id="dname${i}" value="${esc(d.name)}"></div>`
      const count = KINDS.map(k => [k, d.men.filter(m => m.k === k).length] as const).filter(([, n]) => n).map(([k, n]) => `${n} ${KIND_NAME[k]}`).join(', ')
      h += `<div class="btns"><button data-show="${i}">Show them on the map</button><span class="note">${count || 'nobody'}</span></div>`
    }
    h += num(`dcp${i}`, 'Top up command points to', d.cp, { min: 0, max: STATS.commandPoints.max, was: w?.cp, help: '0: leave them as they are' })
    h += `<h3>Hints on the radio strip</h3>`
    for (const [key, label] of Object.entries(K.tips)) h += `<div class="row ${w && w.tips[key] !== d.tips[key] ? 'changed' : ''}"><label for="dtip${i}-${key}" class="wide">${esc(label)}</label><input id="dtip${i}-${key}" class="wide" value="${esc(d.tips[key] ?? '')}"></div>`
    h += `</details>`
  })
  const missing = BOOT_STEPS.filter(k => !B.drills.some(d => d.k === k))
  if (missing.length) h += `<div class="newmap"><select id="addKind" aria-label="Drill to add">${missing.map(k => `<option value="${k}">${esc(BOOT_KINDS[k].name)}</option>`).join('')}</select><button id="addDrill">+ Add a drill</button></div>`
  h += area('bbye', 'Closing line (Command, after the last drill)', B.bye, was.bye)
  pane.innerHTML = h
  const text = (id: string, set: (v: string) => void) => { const el = document.getElementById(id) as HTMLInputElement | HTMLTextAreaElement | null; el?.addEventListener('change', () => { set(el.value.trim()); changed(false); el.closest('.row')?.classList.add('changed') }) }
  text('bhello', v => { B.hello = v }); text('bbye', v => { B.bye = v })
  onNum('bfirst', v => { B.first = Math.max(0, v) }); onNum('bgap', v => { B.gap = Math.max(0, v) })
  B.drills.forEach((d, i) => {
    text(`dsay${i}`, v => { d.say = v }); text(`dafter${i}`, v => { d.after = v })
    for (const key of Object.keys(BOOT_KINDS[d.k].tips)) text(`dtip${i}-${key}`, v => { d.tips[key] = v })
    const nm = document.getElementById(`dname${i}`) as HTMLInputElement | null
    nm?.addEventListener('change', () => { d.name = nm.value.trim() || d.name; changed(false); buildPane() })
    onNum(`dcp${i}`, v => { d.cp = Math.max(0, Math.min(STATS.commandPoints.max, Math.round(v))) })
  })
  pane.querySelectorAll<HTMLDetailsElement>('details.drill').forEach(el => el.addEventListener('toggle', () => { const i = +el.dataset.d!; if (el.open) openDrills.add(i); else openDrills.delete(i) }))
  const move = (i: number, j: number) => {
    const L = B.drills; [L[i], L[j]] = [L[j], L[i]]
    const oi = openDrills.has(i), oj = openDrills.has(j); openDrills.delete(i); openDrills.delete(j); if (oi) openDrills.add(j); if (oj) openDrills.add(i)
    sel = null; changed(false); buildPane()
  }
  pane.querySelectorAll<HTMLElement>('[data-up]').forEach(b => b.addEventListener('click', () => move(+b.dataset.up!, +b.dataset.up! - 1)))
  pane.querySelectorAll<HTMLElement>('[data-down]').forEach(b => b.addEventListener('click', () => move(+b.dataset.down!, +b.dataset.down! + 1)))
  pane.querySelectorAll<HTMLElement>('[data-deld]').forEach(b => b.addEventListener('click', () => {
    const i = +b.dataset.deld!
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Press again to take it out'; return }
    B.drills.splice(i, 1); openDrills.clear(); sel = null; changed(false); buildPane()
  }))
  pane.querySelectorAll<HTMLElement>('[data-playd]').forEach(b => b.addEventListener('click', () => { save(); window.open(`../play/?maplab=bootcamp&drill=${b.dataset.playd}`, '_blank') }))
  pane.querySelectorAll<HTMLElement>('[data-show]').forEach(b => b.addEventListener('click', () => {
    const g = DRILL + +b.dataset.show!; sel = { t: 'gar', g }; tab = 'picked'; buildTabs(); buildPane()
    const c = centroid(gar(g)!.men); rend.centerOn(c.x, c.y)
  }))
  document.getElementById('addDrill')?.addEventListener('click', () => {
    const k = ($('addKind') as HTMLSelectElement).value as BootKind, d = blankDrill(k)
    // in the game's usual place: after the last drill that normally comes before it
    let at = 0; B.drills.forEach((x, j) => { if (KIND_ORDER(x.k) < KIND_ORDER(k)) at = j + 1 })
    B.drills.splice(at, 0, d); openDrills.clear(); openDrills.add(at); changed(false); buildPane()
  })
}
/** The top of the Mission tab for boot camp: its subtitle, briefing and how it ends. */
function bootMission() {
  const B = BC(), was = DEF.bootcamp as BootMap, b = B.briefing, wb = was.briefing
  let h = `<h3>Mission list</h3><div class="row txt"><label for="bsub">Subtitle</label><input id="bsub" value="${esc(B.sub)}"></div>`
  h += `<h3>Briefing</h3><p class="note">Plain text. A blank line starts a new paragraph.</p>`
  h += area('bshort', 'Short briefing', b.short, wb.short, 3) + area('bintro', 'Full briefing', b.intro, wb.intro, 4) + area('btip', 'Tip', b.tip, wb.tip)
  h += area('brules', 'Rules, one per line', b.rules.join('\n'), wb.rules.join('\n'), 3)
  h += `<h3>The end</h3><div class="row txt"><label for="bban0">Banner</label><input id="bban0" value="${esc(B.banner[0])}"></div><div class="row txt"><label for="bban1">Banner, small line</label><input id="bban1" value="${esc(B.banner[1])}"></div>`
  h += `<div class="row txt"><label for="bend0">End screen title</label><input id="bend0" value="${esc(B.end[0])}"></div>` + area('bend1', 'End screen text', B.end[1], was.end[1])
  return h
}
function wireBootMission() {
  const B = BC(), b = B.briefing
  const text = (id: string, set: (v: string) => void) => { const el = document.getElementById(id) as HTMLInputElement | HTMLTextAreaElement | null; el?.addEventListener('change', () => { set(el.value.trim()); changed(false); el.closest('.row')?.classList.add('changed') }) }
  text('bsub', v => { B.sub = v }); text('bshort', v => { b.short = v }); text('bintro', v => { b.intro = v }); text('btip', v => { b.tip = v })
  text('brules', v => { b.rules = v.split('\n').map(x => x.trim()).filter(Boolean) })
  text('bban0', v => { B.banner = [v, B.banner[1]] }); text('bban1', v => { B.banner = [B.banner[0], v] })
  text('bend0', v => { B.end = [v, B.end[1]] }); text('bend1', v => { B.end = [B.end[0], v] })
}

function missionPane() {
  const d = D(), was = (DEFof() ?? D()) as MapBase, pane = $('pane'), M = d.medals
  if (isBoot()) {
    if (tab === 'story') { pane.innerHTML = bootMission(); wireBootMission(); return }
    let h = ''
    h += `<h3>Sector lines</h3><p class="note">${d.sectors.xs.length + 1} columns, ${d.sectors.ys.length + 1} rows. Drag the dashed lines on the map.</p>`
    h += `<div class="btns"><button id="addCol">Add a column line</button><button id="addRow">Add a row line</button></div>`
    h += `<p class="note">Boot camp has no medals or quartermaster: it issues the powers its drills need.</p>`
    pane.innerHTML = h
    wireSectorButtons(d)
    return
  }
  const cm = isCustom() ? customMission() : null
  const sectors = `<h3>Sector lines</h3><p class="note">${d.sectors.xs.length + 1} columns, ${d.sectors.ys.length + 1} rows. Drag the dashed lines on the map.</p><div class="btns"><button id="addCol">Add a column line</button><button id="addRow">Add a row line</button></div>`
  if (tab === 'ground') { pane.innerHTML = (cm?.ground ?? '') + sectors; if (cm) wireCustomMission(); wireSectorButtons(d); return }
  if (tab === 'story') { pane.innerHTML = cm?.story ?? ''; if (cm) wireCustomMission(); return }
  let h = tab === 'goal' ? (cm?.goal ?? '') : ''
  if (tab === 'goal') h += `<h3>Difficulty</h3><p class="note">Just for us, players never see it. Easy: riflemen alone can win, no powers. Medium: needs every unit type, no powers. Hard: needs units and powers. The Bot report checks it.</p>`
  if (tab === 'goal') h += `<div class="row txt"><label for="mtier">Meant to be</label><select id="mtier"><option value="">not set</option>${TIERS.map(t => `<option value="${t}" ${d.tier === t ? 'selected' : ''}>${TIER_LABEL[t]}</option>`).join('')}</select></div>`
  if (tab === 'goal') h += `<h3>Medals</h3>`
  if (tab === 'goal') h += num('ms0', 'Speed: gold if won within (s)', M.speed[0], { was: was.medals.speed[0], help: mmss(M.speed[0]) }) + num('ms1', 'Speed: silver within (s)', M.speed[1], { was: was.medals.speed[1], help: mmss(M.speed[1]) })
  if (tab === 'goal') h += ['gold', 'silver', 'bronze'].map((m, i) => num(`mc${i}`, `Carnage: ${m} at olive melted`, M.carnage[i], { was: was.medals.carnage[i] })).join('')
  if (tab === 'goal') h += ['gold', 'silver', 'bronze'].map((m, i) => num(`mt${i}`, `Thrift: ${m} with specials lost under`, M.thrift[i], { was: was.medals.thrift[i] })).join('')
  if (tab === 'forces') h += `<h3>Powers</h3><p class="note">Issued: the powers the player gets on this map. The requisition form just shows them. The bots use them too.</p><div class="pw" style="grid-template-columns:1fr auto"><span class="hd">Power</span><span class="hd">Issued</span>`
  if (tab === 'forces') h += POWER_IDS.map(k => `<span>${esc(POWERS[k].name)}</span><input type="checkbox" data-pw="${k}" ${d.powers.includes(k) ? 'checked' : ''} aria-label="${esc(POWERS[k].name)} issued">`).join('') + `</div>`
  const noJobs = !sim.jobs.length
  const ros = effectiveRoster(d)
  if (tab === 'forces') h += `<h3>Squads and reserves</h3><p class="note">Up to ${STATS.fieldCap} squads. A squad that starts is on the field at the beginning; the others arrive on their own. When a squad is lost, a new one of its kind comes from the reserves (each kind has a cost). Out of reserves with nobody left on the field: mission lost.${noJobs ? ' Engineers only come on a map with engineer jobs, and this one has none.' : ''}</p>`
  if (tab === 'forces') h += num('rsv', `Reserves (default ${STATS.reserves.start})`, d.reserves ?? STATS.reserves.start, { help: `${STATS.riflemen.short} ${STATS.riflemen.cost}` + ', ' + SPECIAL_IDS.map(k => `${STATS.specials[k].short} ${STATS.specials[k].cost}`).join(', ') })
  if (tab === 'forces') h += `<div class="pw" style="grid-template-columns:1fr auto"><span class="hd">Squad</span><span class="hd">Starts on field</span>`
  for (let i = 0; i < STATS.fieldCap && tab === 'forces'; i++) {
    const r = ros[i]
    h += `<select data-ri="${i}" aria-label="Squad ${i + 1}"><option value="">(none)</option>${opt('rifles', STATS.riflemen.label, r?.id === 'rifles')}${SPECIAL_IDS.filter(k => !(isEngineers(k) && noJobs)).map(k => opt(k, STATS.specials[k].label, r?.id === k)).join('')}</select><input type="checkbox" data-rs="${i}" ${r?.start ? 'checked' : ''} ${r ? '' : 'disabled'} aria-label="Squad ${i + 1} starts on the field">`
  }
  if (tab === 'forces') h += `</div>`
  pane.innerHTML = h
  if (isCustom()) wireCustomMission()
  document.getElementById('mtier')?.addEventListener('change', e => { const v = (e.target as HTMLSelectElement).value as Tier | ''; if (v) d.tier = v; else delete d.tier; changed(false) })
  onNum('ms0', v => { M.speed[0] = v }); onNum('ms1', v => { M.speed[1] = v })
  for (let i = 0; i < 3; i++) { onNum(`mc${i}`, v => { M.carnage[i] = v }); onNum(`mt${i}`, v => { M.thrift[i] = v }) }
  const order = (a: PowerId[]) => a.sort((x, y) => POWER_IDS.indexOf(x) - POWER_IDS.indexOf(y))
  pane.querySelectorAll<HTMLInputElement>('[data-pw]').forEach(c => c.addEventListener('change', () => {
    const k = c.dataset.pw as PowerId
    d.powers = c.checked ? order([...d.powers, k]) : d.powers.filter(x => x !== k)
    d.standardPowers = d.powers.slice()
    changed(false); buildPane()
  }))
  onNum('rsv', v => { if (v === STATS.reserves.start && !(DEFof() as MapBase | undefined)?.reserves) delete d.reserves; else d.reserves = v })
  const writeRoster = () => {
    const rows = [...pane.querySelectorAll<HTMLSelectElement>('[data-ri]')].map(se => ({ id: se.value, start: (pane.querySelector<HTMLInputElement>(`[data-rs="${se.dataset.ri}"]`)?.checked ?? false) })).filter(r => r.id)
    d.roster = rows.map(r => ({ id: r.id, ...(r.start ? { start: true } : {}) }))
    changed(false); buildPane()
  }
  pane.querySelectorAll<HTMLElement>('[data-ri],[data-rs]').forEach(c => c.addEventListener('change', writeRoster))
  pane.querySelectorAll<HTMLInputElement>('[data-std]').forEach(c => c.addEventListener('change', () => {
    const k = c.dataset.std as PowerId
    d.standardPowers = c.checked ? order([...d.standardPowers, k]) : d.standardPowers.filter(x => x !== k)
    changed(false); buildPane()
  }))
}

function wireSectorButtons(d: MapBase) {
  const widest = (arr: number[], size: number) => { const e = [0, ...arr, size]; let bi = 0; for (let i = 1; i < e.length - 1; i++) if (e[i + 1] - e[i] > e[bi + 1] - e[bi]) bi = i; return round((e[bi] + e[bi + 1]) / 2) }
  $('addCol').addEventListener('click', () => { d.sectors.xs.push(widest(d.sectors.xs, W())); d.sectors.xs.sort((a, b) => a - b); changed(false); buildPane() })
  $('addRow').addEventListener('click', () => { d.sectors.ys.push(widest(d.sectors.ys, H())); d.sectors.ys.sort((a, b) => a - b); changed(false); buildPane() })
}

/** The top of the Mission tab for a map made here: its name, ground, goal and briefing. */
function customMission(): { ground: string; story: string; goal: string } {
  const c = C(), g = c.goal, roads = c.lines.filter(l => l.k === 'road')
  const txt = (id: string, label: string, v: string, rows = 2) => `<div class="row"><label for="${id}" class="wide">${label}</label><textarea id="${id}" class="wide" rows="${rows}">${esc(v)}</textarea></div>`
  let h = `<h3>Map</h3><div class="row txt"><label for="cname">Name</label><input id="cname" value="${esc(c.name)}"></div>`
  let st = `<h3>Mission list</h3>`
  st += `<div class="row txt"><label for="csub">Subtitle</label><input id="csub" value="${esc(c.sub)}"></div>`
  st += `<div class="row txt"><label for="cmusic">Music</label><select id="cmusic"><option value="">The usual song (${esc(THEMES[themeId(undefined)]?.name ?? 'none')})</option>${Object.entries(THEMES).map(([id, t]) => `<option value="${id}" ${id === c.music ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></div>`
  st += `<div class="row txt"><label for="cintel">Intel</label><select id="cintel"><option value="">None</option>${Object.entries(INTELS).map(([id, t]) => `<option value="${id}" ${id === c.intel ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></div>`
  h += `<div class="row txt"><label for="cbiome">Ground</label><select id="cbiome">${(['swamp', 'urban', 'desert', 'alpine'] as Biome[]).map(b => `<option value="${b}" ${b === c.biome ? 'selected' : ''}>${BIOME_NAME[b]}</option>`).join('')}</select></div>`
  const S = MAP_SIZE, wasSize = (DEFof() as CustomMap | undefined)?.size
  h += num('cw', 'Width', c.size.w, { min: S.minW, max: S.maxW, step: S.step, was: wasSize?.w, help: `${S.minW} to ${S.maxW}, up to ${S.recW} recommended` }) + num('ch', 'Height', c.size.h, { min: S.minH, max: S.maxH, step: S.step, was: wasSize?.h, help: `${S.minH} to ${S.maxH}, up to ${S.recH} recommended` })
  h += `<p class="note">Sandbox is 1500 by 950. Everything on the map moves with the edges and keeps its own size.</p>`
  if (overRecommended(c.size)) h += `<p class="note" style="color:var(--alert)">Bigger than the recommended ${S.recW} by ${S.recH}. It works, but the ground is painted less sharply, and it may run slower, mostly on phones and laptops without a graphics chip.</p>`
  const gl0 = h.length
  h += `<h3>Goal</h3><div class="row txt"><label for="cgoal">How it's won</label><select id="cgoal">${(['hold', 'escort', 'destroy', 'survive'] as const).map(t => `<option value="${t}" ${t === g.type ? 'selected' : ''}>${goalName(t)}</option>`).join('')}</select></div>`
  if (g.type === 'hold') h += `<p class="note">Take every objective, then hold them all until the last wave is beaten. ${c.points.filter(p => !p.base).length} objectives now (add them with + Objective).</p>`
  if (g.type === 'survive') h += num('csurv', 'Hold out for (s)', g.survive, { min: 30, help: mmss(g.survive) })
  if (g.type === 'destroy') h += `<p class="note">Blow up every target: ${g.targets.length} now (add them with + Target).</p>`
  if (g.type === 'escort') {
    h += roads.length ? `<div class="row txt"><label for="croad">Convoy road</label><select id="croad">${roads.map((_, i) => `<option value="${i}" ${i === g.road ? 'selected' : ''}>Road ${i + 1}</option>`).join('')}</select></div>` : `<p class="note" style="color:var(--alert)">Draw a road first: the convoy drives it from its first dot to its last. Until then this plays as Take & hold.</p>`
    h += num('ctrucks', 'Trucks', g.trucks, { min: 1, max: 8 }) + num('cneed', 'Trucks that must arrive', g.need, { min: 1, max: g.trucks })
    h += num('cspeed', 'Truck speed (px a second)', g.speed ?? STATS.convoy.speed, { min: 1, max: 30, help: `Left at ${STATS.convoy.speed}: the usual` })
    h += `<p class="note">If an objective sits near the end of the road, the trucks wait short of it until khaki takes it.</p>`
    if (roads.length > 1) h += `<div class="row txt"><label for="cdetour">Detour road<small>If a bridge on the convoy road goes down, trucks short of it take this road instead. It must start on the same dots as the convoy road.</small></label><select id="cdetour"><option value="">none</option>${roads.map((_, i) => i === g.road ? '' : `<option value="${i}" ${i === g.detour ? 'selected' : ''}>Road ${i + 1}</option>`).join('')}</select></div>`
    h += `<div class="row txt"><label for="ctank">Late olive tank<small>It comes once the lead truck is this far along the road. Empty: none.</small></label><span><input id="ctank" type="number" min="0" max="100" step="1" value="${g.tankAt != null ? Math.round(g.tankAt * 100) : ''}" placeholder="none" style="width:64px"> %</span></div>`
    if (g.tankAt != null) h += `<div class="row txt"><label for="ctankfrom">The tank comes in at entry</label><select id="ctankfrom">${c.entries.map((_, k) => `<option value="${k}" ${k === (g.tankFrom ?? 0) ? 'selected' : ''}>${k + 1}</option>`).join('')}</select></div>`
  }
  h += `<p class="note">Lost if olive takes the khaki start.</p>`
  st += `<h3>Briefing</h3>` + txt('cintro', 'The full briefing (Manual tab; the briefing folder too, until the map has orders of its own)', c.briefing.intro, 4) + txt('ctip', 'Tip', c.briefing.tip)
  const goal = h.slice(gl0)
  h = h.slice(0, gl0)
  h += `<div class="btns" style="margin-top:6px"><button id="cdel">Delete this map</button></div>`
  return { ground: h, story: st, goal }
}
function wireCustomMission() {
  const c = C(), g = c.goal
  const text = (id: string, set: (v: string) => void, rebuildPane = false) => { const el = document.getElementById(id) as HTMLInputElement | HTMLTextAreaElement | null; el?.addEventListener('change', () => { set(el.value.trim()); changed(false); if (rebuildPane) { buildMissions(); buildPane() } }) }
  text('cname', v => { if (v) c.name = v }, true); text('csub', v => { c.sub = v }); text('cintro', v => { c.briefing.intro = v }); text('ctip', v => { c.briefing.tip = v })
  const resize = (w: number, h: number) => {
    const from = c.size, next = resizeMap(c, w, h)
    if (same(next.size, from)) { buildPane(); return }
    MAPS.custom[MAPS.custom.findIndex(x => x.id === c.id)] = next
    const f = BRIEF[mid]; if (f) f.marks = resizeMarks(f.marks, from, next.size)
    sel = null; hover = null; rend.view.init = false; changed(true); buildPane()
  }
  for (const id of ['cw', 'ch']) document.getElementById(id)?.addEventListener('change', () => resize(Number(($('cw') as HTMLInputElement).value), Number(($('ch') as HTMLInputElement).value)))
  document.getElementById('cmusic')?.addEventListener('change', e => { const v = (e.target as HTMLSelectElement).value; if (v) c.music = v; else delete c.music; changed(false); buildPane() })
  document.getElementById('cintel')?.addEventListener('change', e => { const v = (e.target as HTMLSelectElement).value; if (v) c.intel = v; else delete c.intel; changed(false); buildPane() })
  document.getElementById('cbiome')?.addEventListener('change', e => { c.biome = (e.target as HTMLSelectElement).value as Biome; changed(true); buildPane() })
  document.getElementById('cgoal')?.addEventListener('change', e => { g.type = (e.target as HTMLSelectElement).value as any; changed(false); buildPane() })
  document.getElementById('croad')?.addEventListener('change', e => { g.road = Number((e.target as HTMLSelectElement).value); if (g.detour === g.road) delete g.detour; changed(false); buildPane() })
  document.getElementById('cdetour')?.addEventListener('change', e => { const v = (e.target as HTMLSelectElement).value; if (v === '') delete g.detour; else g.detour = Number(v); changed(false); buildPane() })
  const tk = document.getElementById('ctank') as HTMLInputElement | null
  tk?.addEventListener('change', () => { const v = Number(tk.value); if (tk.value.trim() === '' || !Number.isFinite(v)) { delete g.tankAt; delete g.tankFrom } else { g.tankAt = Math.max(0, Math.min(100, Math.round(v))) / 100; g.tankFrom ??= Math.max(0, c.entries.length - 1) } changed(false); buildPane() })
  document.getElementById('ctankfrom')?.addEventListener('change', e => { g.tankFrom = Number((e.target as HTMLSelectElement).value); changed(false); buildPane() })
  onNum('csurv', v => { g.survive = Math.max(30, Math.round(v)) })
  onNum('cspeed', v => { const k = Math.max(1, Math.min(30, v)); if (k === STATS.convoy.speed) delete g.speed; else g.speed = k })
  onNum('ctrucks', v => { g.trucks = Math.max(1, Math.min(8, Math.round(v))); g.need = Math.min(g.need, g.trucks) })
  onNum('cneed', v => { g.need = Math.max(1, Math.min(g.trucks, Math.round(v))) })
  document.getElementById('cdel')?.addEventListener('click', () => {
    if (!confirmDel) { confirmDel = true; $('cdel').textContent = 'Press again to delete it'; return }
    confirmDel = false
    MAPS.custom.splice(MAPS.custom.findIndex(x => x.id === c.id), 1); save(); buildMissions(); pickMap(MAPS.custom[0]?.id ?? 'bootcamp')
  })
}
let confirmDel = false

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
function play(map: unknown, seeds: number[], style: BotStyle, onGame: (g: LabGame) => void, plan?: Plan) {
  const id = ++part
  while (workers.length < POOL) { const w = new ReportWorker(); w.addEventListener('error', e => console.error('Report worker:', e.message)); workers.push(w) }
  const parts: number[][] = workers.map(() => [])
  seeds.forEach((s, i) => parts[i % workers.length].push(s))
  workers.forEach((w, k) => {
    if (!parts[k].length) return
    w.addEventListener('message', function on(e: MessageEvent) {
      if (e.data.job !== id) return
      if (e.data.err) console.error('Report worker:', e.data.err)
      if (e.data.done) { w.removeEventListener('message', on); return }
      onGame(e.data.game)
    })
    w.postMessage({ job: id, mission: mid, map, seeds: parts[k], style, plan })
  })
}
function runReport() {
  for (const w of workers) w.terminate()
  workers.length = 0
  const id = ++job, n = repN, styles: BotStyle[] = repGrunts ? ['commander', 'army', 'grunts'] : ['commander']
  const seeds = Array.from({ length: n }, (_, i) => 1000 + i)
  rep = { mid, n, grunts: repGrunts, yours: {}, game: {}, running: true, t0: performance.now() }
  const R = rep
  // the jobs run in order on each worker: your version first, then the game's own if not cached
  for (const st of styles) {
    R.yours[st] = { games: [], want: n }
    play(clone(D()), seeds, st, g => { if (job === id) { R.yours[st].games.push(g); progress() } })
    const key = `${mid}:${st}:${n}`, cached = gameCache.get(key)
    // a map made here and not in the game yet has no game version to compare with
    const was = DEFof()
    R.game[st] = { games: cached ? cached.slice() : [], want: was ? n : 0 }
    if (!cached && was) play(clone(was), seeds, st, g => { if (job !== id) return; R.game[st].games.push(g); if (R.game[st].games.length === n) gameCache.set(key, R.game[st].games.slice()); progress() })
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
  h += `<div class="btns"><label class="inl">Games <select id="repN">${[6, 10, 20].map(v => `<option ${v === repN ? 'selected' : ''}>${v}</option>`).join('')}</select></label><label class="inl"><input type="checkbox" id="repG" ${repGrunts ? 'checked' : ''}> Measure difficulty (also the all-units and riflemen-only bots)</label></div>`
  h += `<div class="btns" style="margin-top:6px"><button class="primary" id="repRun">${rep?.running ? 'Running…' : 'Run the report'}</button></div>`
  if (rep && rep.mid === mid) {
    const all = [...Object.values(rep.yours), ...Object.values(rep.game)]
    const done = all.reduce((a, r) => a + r.games.length, 0), want = all.reduce((a, r) => a + r.want, 0)
    if (rep.running) h += `<div class="bar" style="margin-top:8px"><i style="width:${(100 * done) / Math.max(1, want)}%"></i></div><p class="note">${done} of ${want} games played</p>`
    if (rep.grunts) h += difficultyLine(rep.yours)
    for (const st of Object.keys(rep.yours) as BotStyle[]) {
      const Y = rep.yours[st].games, G = rep.game[st].games
      if (!Y.length) continue
      h += `<h3>${BOT_NAME[st]}</h3>` + compare(Y, G)
      if (st === 'commander') h += hotspots(Y)
    }
  } else if (rep && rep.mid !== mid) h += `<p class="note">The last report was for the other mission.</p>`
  pane.innerHTML = h
  ;($('repN') as HTMLSelectElement).addEventListener('change', e => { repN = Number((e.target as HTMLSelectElement).value) })
  ;($('repG') as HTMLInputElement).addEventListener('change', e => { repGrunts = (e.target as HTMLInputElement).checked })
  $('repRun').addEventListener('click', () => { runReport() })
}
const BOT_NAME: Record<BotStyle, string> = { commander: 'Commander bot (units and powers)', army: 'All-units bot (no powers)', grunts: 'Riflemen-only bot' }
/** Which tier your version plays like, once all three bots are done, next to the tier it's meant to be. */
function difficultyLine(Y: Record<string, Rep>) {
  const done = (Object.keys(TOOLKIT) as Tier[]).every(t => Y[TOOLKIT[t]] && Y[TOOLKIT[t]].games.length >= Y[TOOLKIT[t]].want)
  if (!done) return `<p class="note">Difficulty: waiting for all three bots…</p>`
  const win: Partial<Record<BotStyle, number>> = {}
  for (const st of Object.keys(Y) as BotStyle[]) { const g = Y[st].games; win[st] = g.filter(r => r.result === 'win').length / g.length }
  const got = measuredTier(win), meant = D().tier
  const wins = got === 'too hard' ? [] : Y[TOOLKIT[got]].games.filter(r => r.result === 'win'), t = wins.length ? wins.reduce((a, r) => a + r.time, 0) / wins.length : NaN
  const verdict = !meant ? 'Set the tier it’s meant to be on the Rules tab, Goal and medals.' : got === meant ? 'Matches what it’s meant to be.' : `Meant to be ${TIER_LABEL[meant]}.`
  const len = Number.isFinite(t) ? ` Wins with that toolkit take ${mmss(t)}${inTargetLength(t) ? '' : ' (target: 5 to 10 min)'}.` : ''
  return `<p class="tierline ${!meant ? '' : got === meant ? 'ok' : 'off'}"><b>Plays like: ${TIER_LABEL[got]}</b> · ${verdict}${len}</p>`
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
  return `<table class="rep"><tr><th></th><th>Yours (${y.n})</th><th>${DEFof() ? `Game (${g.n})` : 'Game: new map'}</th></tr>` +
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
  return `<h3>Where your men fell (a game on average)</h3>` + bars(by, k => k, 6) +
    `<h3>When they fell</h3>` + bars(wave, k => (k === '0' ? 'start' : `wave ${k}`), 8).replace(/grid-template-columns:44px/g, '')
}

// ---------------- watching the bot, and replays ----------------
let speed = 8, soundOn = false
const BOT_SHORT: Record<BotStyle, string> = { commander: 'Commander bot', army: 'All-units bot', grunts: 'Riflemen-only bot' }
/** Watch a bot play the map as it is now. Its orders are written down, so the game can be saved as a replay. */
function startWatch() {
  audioInit()
  const m = mission(), style = ($('botStyle') as HTMLSelectElement).value as BotStyle
  const seed = (Math.random() * 1e9) | 0, powers = style === 'commander' ? m.standardPowers : []
  const s = new Sim(m, { seed, powers, events: true }); s.log = []
  watching = { sim: s, bot: new Bot(s, style), play: null, acc: 0, paused: false, seekTo: null, who: BOT_SHORT[style], seed, powers, map: clone(C()), kept: null }
  beginWatch(`Watching the ${BOT_SHORT[style].toLowerCase()} play your ${m.name}. Drag to pan, wheel to zoom.`)
}
/** Watch a plan play the map as it is now (seed: a game from the plan's results, to see it again). */
function watchPlan(pl: Plan, seed = (Math.random() * 1e9) | 0) {
  audioInit()
  const m = mission(), s = new Sim(m, { seed, powers: pl.powers, events: true }); s.log = []
  watching = { sim: s, bot: new PlanBot(s, pl), play: null, acc: 0, paused: false, seekTo: null, who: pl.name, seed, powers: pl.powers, map: clone(C()), kept: null }
  beginWatch(`Watching your plan "${pl.name}" play ${m.name}. Drag to pan, wheel to zoom.`)
}
/** Play a saved game back on its own copy of the map. */
function watchReplay(r: Replay) {
  audioInit()
  if (r.map !== mid && MAPS.custom.some(c => c.id === r.map)) pickMap(r.map)
  const p = new Player(r)
  watching = { sim: p.sim, bot: null, play: p, acc: 0, paused: false, seekTo: null, who: r.who, seed: r.seed, powers: r.powers, map: r.mapData, kept: r.id }
  beginWatch(`Replay: ${r.who} on ${r.mapName}, ${r.result === 'unfinished' ? `left at ${mmss(r.time)}` : `${r.result === 'win' ? 'won' : 'lost'} at ${mmss(r.time)}`}. Drag to pan, wheel to zoom.`)
  const sc = $('scrub') as HTMLInputElement; sc.max = String(Math.ceil(r.time)); sc.value = '0'
  if (tab !== 'replays') { tab = 'replays'; buildTabs() }
  buildPane()
}
function beginWatch(tag: string) {
  sel = null; hover = null; drag = null
  rend.hud = true; rend.setSim(watching!.sim, true)
  const rp = !!watching!.play
  $('watch').hidden = true; $('botStyle').hidden = true; $('stopWatch').hidden = false; $('pause').hidden = false; $('pause').textContent = 'Pause'
  $('keep').hidden = rp; $('keep').textContent = 'Save replay'; $('scrubRow').hidden = !rp
  $('watchHead').textContent = rp ? 'Replay' : watching!.bot instanceof PlanBot ? 'Watching a plan' : 'Watch the bot'
  $('tag').textContent = tag
}
function stopWatch() {
  watching = null; rend.hud = false
  $('watch').hidden = false; $('botStyle').hidden = false; $('stopWatch').hidden = true; $('pause').hidden = true; $('keep').hidden = true; $('scrubRow').hidden = true
  $('watchHead').textContent = 'Watch the bot'; $('readout').textContent = ''
  rebuild(false); updateTag(); if (tab === 'replays') buildPane()
}
/** Keep the bot game being watched (so far, or to its end) as a replay. */
function keepWatched() {
  const w = watching; if (!w || w.play) return
  const r = makeReplay(w.sim, w.map, w.who, w.seed, w.powers)
  if (w.kept) r.id = w.kept
  const ok = saveReplay(r); w.kept = r.id
  $('keep').textContent = ok ? (w.sim.over ? 'Saved' : 'Saved (to here)') : 'No room left'
  if (tab === 'replays') buildPane()
}
/** Jump a replay to t seconds: forward runs on from here, back starts it over (it's quick: no drawing). */
function seek(t: number) {
  const w = watching; if (!w?.play) return
  const want = Math.round(t / DT)
  if (want < w.sim.steps) { w.play = new Player(w.play.replay); w.sim = w.play.sim; rend.setSim(w.sim, true) }
  w.seekTo = want
}
function watchReadout() {
  if (!watching) return
  const w = watching, s = w.sim, ms = s.ms
  const wave = `wave ${ms.wave ?? 0}/${oliveSteps(w.map).filter(st => st.who?.k === 'new').length}`
  const who = w.play || w.bot instanceof PlanBot ? w.who : 'Bot'
  const res = w.seekTo != null ? `Winding to ${mmss(w.seekTo * DT)}…` : s.over ? (s.over.result === 'win' ? `${who} won in ${mmss(s.over.t)}` : `${who} lost at ${mmss(s.over.t)}`) : w.play?.done ? `Saved here, ${mmss(s.t)}` : mmss(s.t)
  $('readout').textContent = `${res} · ${wave} · khaki lost ${s.stats.kLost} · olive melted ${s.stats.oLost}${w.paused ? ' · paused' : ''}`
  // a plan playing: tick off its steps as they go
  if (w.bot instanceof PlanBot && tab === 'plans') {
    const pb = w.bot
    document.querySelectorAll<HTMLElement>('[data-went]').forEach(el => { const t = curPlan()?.id === pb.plan.id ? pb.went[Number(el.dataset.went)] : undefined; el.textContent = t !== undefined ? `went at ${mmss(t)}` : s.over && curPlan()?.id === pb.plan.id && pb.missed().includes(Number(el.dataset.went)) ? 'never went' : ''; el.classList.toggle('never', t === undefined && !!s.over) })
  }
  if (w.play) {
    const sc = $('scrub') as HTMLInputElement
    if (document.activeElement !== sc || w.seekTo == null) sc.value = String(Math.floor(w.seekTo != null ? w.seekTo * DT : s.t))
    $('clock').textContent = `${mmss(s.t)} / ${mmss(w.play.replay.time)}`
    if (tab === 'replays') markOrders()
  }
}
function sound(kind: string, x?: number, _y?: number, r?: number) { if (soundOn && speed <= 2) sfx(kind, x == null ? 1 : 0.8, r) }

// ---------------- the loop ----------------
let last = performance.now(), roT = 0
function frame(now: number) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now
  if (watching && !document.hidden) {
    const w = watching, s = w.sim
    if (w.seekTo != null) {
      // winding: run as fast as possible, keeping only the marks left on the ground
      const t0 = performance.now()
      while (s.steps < w.seekTo && !s.over && w.play!.step()) {
        if (s.steps % 60 === 0) { for (const ev of s.drainEvents()) if (ev.e === 'decal' || ev.e === 'death') rend.apply(ev, () => {}); if (performance.now() - t0 > 30) break }
      }
      if (s.steps >= w.seekTo || s.over || w.play!.done) { w.seekTo = null; s.drainEvents(); w.acc = 0 }
    } else if (!s.over && !w.paused && !w.play?.done) {
      w.acc += dt * speed; let n = 0
      const t0 = performance.now()
      while (w.acc >= DT && n < 600 && performance.now() - t0 < 12) {
        if (w.play) { if (!w.play.step()) break }
        else { s.tick(DT); if (Math.floor(s.t * 2) !== Math.floor((s.t - DT) * 2)) w.bot!.think() }
        w.acc -= DT; n++
      }
      if (w.acc > 0.5) w.acc = 0
    }
    for (const ev of s.drainEvents()) if (ev.e !== 'radio' && ev.e !== 'banner' && ev.e !== 'end') rend.apply(ev, sound)
    rend.step(w.paused ? 0 : dt * Math.min(speed, 4))
    roT -= dt; if (roT <= 0) { roT = 0.25; watchReadout() }
  } else rend.step(dt)
  rend.render({ squads: [], all: false }, null)
  if (!watching) { if (tab === 'brief') briefOverlay(); else overlay() }
  syncMarks()
  requestAnimationFrame(frame)
}

// ---------------- the Plans tab ----------------
// A plan is a made-up player: steps of when / who / do. Sectors and spots are picked by clicking the map.
let plans = loadPlans()
let planId: string | null = null
/** waiting for a map click to set a step's sector or spot */
let planPick: { step: number; part: 'when' | 'do'; what: 'sector' | 'spot' } | null = null
let planRun: { id: string; games: LabGame[]; want: number } | null = null
const curPlan = () => plans.find(p => p.id === planId && p.map === mid) ?? null
const savePlans = () => storePlans(plans)
const WHEN_KINDS: [When['k'], string][] = [['time', 'At a time'], ['after', 'After another step'], ['clear', 'When a sector is clear'], ['seen', 'When olive is seen in a sector'], ['hold', 'When we hold an objective'], ['targets', 'When targets are down'], ['freed', 'When cut-off allies are free'], ['wave', 'When an olive wave comes'], ['lost', 'When squads are wiped out']]
const DO_KINDS: [Do['k'], string][] = [['attack', 'Attack a sector'], ['defend', 'Defend a sector'], ['escort', 'Escort a tank or truck'], ['call', 'Call in'], ['power', 'Use a power'], ['job', 'Engineer job'], ['bot', 'Hand over to a bot']]
const sectorAtP = (p: Pt) => sectorAt(gridFor(W(), H(), D().sectors), p)
const secWord = (o: { i: number; j: number }) => sectorName(o)
function newWhen(k: When['k'], prev?: When): When {
  if (k === 'time') return { k, t: prev?.k === 'time' ? prev.t : 0 }
  if (k === 'after') return { k, step: 0, wait: 10 }
  if (k === 'clear' || k === 'seen') return { k, i: 0, j: 0 }
  if (k === 'hold') return { k, id: C().points.find(q => !q.base)?.id ?? '' }
  if (k === 'targets') return { k, n: 1 }
  if (k === 'wave') return { k, n: 1 }
  if (k === 'lost') return { k, n: 1 }
  return { k: 'freed' }
}
function newDo(k: Do['k']): Do {
  if (k === 'attack' || k === 'defend') { const o = C().points.find(q => !q.base) ?? { x: W() / 2, y: H() / 2 }; return { k, ...sectorAtP(o) } }
  if (k === 'call') return { k, what: 'rifles', n: 1 }
  if (k === 'power') return { k, p: curPlan()?.powers[0] ?? 'arty', x: W() / 2, y: H() / 2 }
  if (k === 'job') return { k, x: W() / 2, y: H() / 2 }
  if (k === 'bot') return { k, style: 'commander' }
  return { k } as Do
}
/** Every "who" a step can name: groups first, then squads by name. */
function whoOptions(): [string, string][] {
  const out: [string, string][] = [['all', 'All squads'], ['rifles', `All ${STATS.riflemen.label}`], ['specials', 'All specials']]
  const roster = [...new Set(effectiveRoster(mission()).map(r => r.id).filter(k => k !== 'rifles' && STATS.specials[k]))]
  for (const k of roster) out.push([`kind:${k}`, `All ${STATS.specials[k].label}`])
  for (let n = 1; n <= 8; n++) out.push([`name:${STATS.riflemen.short} ${n}`, `${STATS.riflemen.short} ${n}`])
  for (const k of roster) for (let n = 1; n <= 4; n++) out.push([`name:${STATS.specials[k].short} ${n}`, `${STATS.specials[k].short} ${n}`])
  return out
}
const opt = (v: string, label: string, on: boolean) => `<option value="${esc(v)}" ${on ? 'selected' : ''}>${esc(label)}</option>`
function stepRow(pl: Plan, st: Step, i: number) {
  const w = st.when, d = st.do, n = pl.steps.length, pick = (part: string, what: string, val: string) => `<button class="pk ${planPick?.step === i && planPick.part === part ? 'on' : ''}" data-pk="${i}:${part}:${what}" title="Click, then click the map">${val} ✎</button>`
  let wp = ''
  if (w.k === 'time') wp = `<input class="t" data-f="t" value="${mmss(w.t)}" aria-label="Time (m:ss)">`
  else if (w.k === 'after') wp = `<select data-f="step">${pl.steps.map((_, k) => k === i ? '' : opt(String(k), `step ${k + 1}`, w.step === k)).join('')}</select> + <input class="n" type="number" min="0" data-f="wait" value="${w.wait}" aria-label="Seconds after"> s`
  else if (w.k === 'clear' || w.k === 'seen') wp = pick('when', 'sector', secWord(w))
  else if (w.k === 'hold') wp = `<select data-f="id">${C().points.filter(q => !q.base).map(q => opt(q.id, q.name, q.id === w.id)).join('')}</select>`
  else if (w.k === 'targets' || w.k === 'wave' || w.k === 'lost') wp = `<input class="n" type="number" min="1" data-f="n" value="${w.n}" aria-label="How many">`
  let dp = ''
  if (d.k === 'attack' || d.k === 'defend') dp = pick('do', 'sector', secWord(d))
  else if (d.k === 'call') dp = `<input class="n" type="number" min="1" max="9" data-f="n" value="${d.n}" aria-label="How many"> × <select data-f="what">${opt('rifles', STATS.riflemen.label, d.what === 'rifles')}${[...new Set(effectiveRoster(mission()).map(r => r.id).filter(k => k !== 'rifles' && STATS.specials[k]))].map(k => opt(k, STATS.specials[k].label, d.what === k)).join('')}</select>`
  else if (d.k === 'power') dp = `<select data-f="p">${pl.powers.map(k => opt(k, POWERS[k]?.name ?? k, d.p === k)).join('')}</select> ${pick('do', 'spot', `at ${secWord(sectorAtP(d))}`)}`
  else if (d.k === 'job') dp = pick('do', 'spot', `nearest ${secWord(sectorAtP(d))}`)
  else if (d.k === 'bot') dp = `<select data-f="style">${(['commander', 'army', 'grunts'] as BotStyle[]).map(k => opt(k, BOT_SHORT[k], d.style === k)).join('')}</select>`
  return `<div class="step ${planPick?.step === i ? 'picking' : ''}" data-i="${i}">
    <div class="sh"><b>${i + 1}</b><span class="went" data-went="${i}"></span><span class="sp"></span><button data-mv="${i}:-1" ${i === 0 ? 'disabled' : ''} aria-label="Move up">↑</button><button data-mv="${i}:1" ${i === n - 1 ? 'disabled' : ''} aria-label="Move down">↓</button><button data-del="${i}" aria-label="Delete step">✕</button></div>
    <div class="sl"><span class="lb">When</span><select data-part="when">${WHEN_KINDS.map(([k, l]) => opt(k, l, w.k === k)).join('')}</select><span class="pp" data-pp="when">${wp}</span></div>
    ${needsWho(d) ? `<div class="sl"><span class="lb">Who</span><select data-part="who">${whoOptions().map(([k, l]) => opt(k, l, st.who === k)).join('')}</select></div>` : ''}
    <div class="sl"><span class="lb">Do</span><select data-part="do">${DO_KINDS.map(([k, l]) => opt(k, l, d.k === k)).join('')}</select><span class="pp" data-pp="do">${dp}</span></div>
  </div>`
}
function plansPane() {
  const pane = $('pane'), pl = curPlan(), here = plans.filter(p => p.map === mid)
  if (!pl) {
    let h = `<p class="note">Write a made-up player as steps: <i>when</i> (a time, another step, a sector cleared, a wave...), <i>who</i> (a squad or a group) and <i>what</i> (attack or defend a sector, call in, a power...). Sectors and spots are picked on the map. Then watch it play, or run it a few times to see how often it wins.</p>`
    h += here.length ? `<div class="rlist">${here.map(p => `<div class="rcard"><b>${esc(p.name)}</b> <small>${p.steps.length} step${p.steps.length === 1 ? '' : 's'} · ${p.powers.map(k => POWERS[k]?.name ?? k).join(', ') || 'no powers'}</small><div class="btns"><button class="primary" data-po="${p.id}">Open</button><button data-pw="${p.id}">Watch it play</button><button data-pc="${p.id}">Copy</button><button data-px="${p.id}">Delete</button></div></div>`).join('')}</div>` : '<p class="note">No plans for this map yet.</p>'
    h += `<div class="btns" style="margin-top:8px"><button class="primary" id="planNew">New plan</button></div>`
    pane.innerHTML = h
    $('planNew').addEventListener('click', () => {
      const m = mission(), id = `p${Date.now().toString(36)}`
      plans.push({ v: 1, id, name: `Plan ${here.length + 1}`, map: mid, powers: m.standardPowers.slice(), autoRifles: true, steps: [{ when: { k: 'time', t: 0 }, who: 'rifles', do: newDo('attack') }] })
      planId = id; savePlans(); buildPane()
    })
    const byId = (id: string) => plans.find(p => p.id === id)!
    pane.querySelectorAll<HTMLElement>('[data-po]').forEach(b => b.addEventListener('click', () => { planId = b.dataset.po!; planRun = null; buildPane() }))
    pane.querySelectorAll<HTMLElement>('[data-pw]').forEach(b => b.addEventListener('click', () => watchPlan(byId(b.dataset.pw!))))
    pane.querySelectorAll<HTMLElement>('[data-pc]').forEach(b => b.addEventListener('click', () => { const c = clone(byId(b.dataset.pc!)); c.id = `p${Date.now().toString(36)}`; c.name += ' (copy)'; plans.push(c); savePlans(); buildPane() }))
    pane.querySelectorAll<HTMLElement>('[data-px]').forEach(b => b.addEventListener('click', () => { plans = plans.filter(p => p.id !== b.dataset.px); savePlans(); buildPane() }))
    return
  }
  const m = mission()
  let h = `<div class="btns"><button id="planBack">← All plans</button></div>`
  h += `<div class="row txt"><label for="planName">Name</label><input id="planName" value="${esc(pl.name)}"></div>`
  h += `<h3>Powers taken</h3><div class="chips">${m.powers.map(k => `<label><input type="checkbox" data-pow="${k}" ${pl.powers.includes(k) ? 'checked' : ''}> ${esc(POWERS[k]?.name ?? k)}</label>`).join('')}</div>`
  h += `<label class="inl" style="margin-top:4px"><input type="checkbox" id="planRifles" ${pl.autoRifles ? 'checked' : ''}> Call fresh riflemen whenever they're ready</label>`
  h += `<p class="note">Orders to a group stand: squads that arrive later get the group's latest order. A step whose order can't go yet (cooling down, not called yet) keeps trying.</p>`
  h += `<h3>Steps</h3><div class="steps">${pl.steps.map((st, i) => stepRow(pl, st, i)).join('')}</div>`
  h += `<div class="btns" style="margin-top:6px"><button id="planAdd">Add a step</button></div>`
  h += `<h3>Try it</h3><div class="btns"><button class="primary" id="planWatch">Watch it play</button><button id="planRun">${planRun?.id === pl.id && planRun.games.length < planRun.want ? 'Running…' : 'Run 6 games'}</button></div>`
  if (planRun?.id === pl.id) {
    const G = planRun.games.slice().sort((a, b) => a.seed - b.seed), wins = G.filter(g => g.result === 'win')
    if (!G.length) h += `<p class="note" style="margin-top:6px">Playing ${planRun.want} games in the background…</p>`
    else h += `<p class="summary" style="margin-top:6px"><b>${wins.length} of ${G.length}</b> won${wins.length ? `, in ${mmss(wins.reduce((a, g) => a + g.time, 0) / wins.length)} on average` : ''}${G.length < planRun.want ? ` · ${planRun.want - G.length} still playing` : ''}</p>`
    // steps that never went, and in how many games
    const miss = new Map<number, number>(); for (const g of G) for (const i of g.missed ?? []) miss.set(i, (miss.get(i) ?? 0) + 1)
    if (miss.size) h += `<p class="warn">${[...miss].sort((a, b) => a[0] - b[0]).map(([i, n]) => `Step ${i + 1} never went in ${n} of ${G.length}`).join(' · ')}. It waits for its moment and for its squad: a squad that's wiped out never comes back by that name.</p>`
    h += `<div class="rlist">${G.map(g => `<div class="rcard ${g.result === 'timeout' ? '' : g.result}"><b>${g.result === 'win' ? 'Won' : g.result === 'lose' ? 'Lost' : 'Ran out of time'} at ${mmss(g.time)}</b> <small>specials lost ${g.specialsLost} · olive melted ${g.oliveLost}</small>${g.missed?.length ? `<small class="warn">never went: step ${g.missed.map(i => i + 1).join(', ')}</small>` : ''}<div class="btns"><button data-ps="${g.seed}">Watch this game</button></div></div>`).join('')}</div>`
  }
  pane.innerHTML = h
  const changedPlan = (rebuild = true) => { savePlans(); if (rebuild) buildPane() }
  $('planBack').addEventListener('click', () => { planId = null; planPick = null; buildPane() })
  $('planName').addEventListener('change', () => { pl.name = ($('planName') as HTMLInputElement).value.trim().slice(0, 60) || pl.name; changedPlan(false) })
  pane.querySelectorAll<HTMLInputElement>('[data-pow]').forEach(b => b.addEventListener('change', () => { const k = b.dataset.pow as PowerId; pl.powers = m.powers.filter(x => x === k ? b.checked : pl.powers.includes(x)); changedPlan() }))
  $('planRifles').addEventListener('change', () => { pl.autoRifles = ($('planRifles') as HTMLInputElement).checked; changedPlan(false) })
  $('planAdd').addEventListener('click', () => { const last = pl.steps[pl.steps.length - 1]; pl.steps.push({ when: last ? { k: 'after', step: pl.steps.length - 1, wait: 10 } : { k: 'time', t: 0 }, who: last?.who ?? 'rifles', do: newDo('attack') }); changedPlan() })
  $('planWatch').addEventListener('click', () => watchPlan(pl))
  $('planRun').addEventListener('click', () => runPlan(pl))
  pane.querySelectorAll<HTMLElement>('[data-ps]').forEach(b => b.addEventListener('click', () => watchPlan(pl, Number(b.dataset.ps))))
  pane.querySelectorAll<HTMLElement>('[data-mv]').forEach(b => b.addEventListener('click', () => {
    const [i, dir] = b.dataset.mv!.split(':').map(Number), j = i + dir
    ;[pl.steps[i], pl.steps[j]] = [pl.steps[j], pl.steps[i]]
    // "after step N" keeps pointing at the same step
    for (const st of pl.steps) if (st.when.k === 'after') st.when.step = st.when.step === i ? j : st.when.step === j ? i : st.when.step
    changedPlan()
  }))
  pane.querySelectorAll<HTMLElement>('[data-del]').forEach(b => b.addEventListener('click', () => {
    const i = Number(b.dataset.del); pl.steps.splice(i, 1)
    for (const st of pl.steps) if (st.when.k === 'after') st.when = st.when.step === i ? { k: 'time', t: 0 } : { ...st.when, step: st.when.step > i ? st.when.step - 1 : st.when.step }
    planPick = null; changedPlan()
  }))
  pane.querySelectorAll<HTMLElement>('[data-pk]').forEach(b => b.addEventListener('click', () => {
    const [i, part, what] = b.dataset.pk!.split(':')
    planPick = planPick?.step === +i && planPick.part === part ? null : { step: +i, part: part as 'when' | 'do', what: what as 'sector' | 'spot' }
    buildPane()
  }))
  pane.querySelectorAll<HTMLElement>('.step').forEach(row => {
    const i = Number(row.dataset.i), st = pl.steps[i]
    row.querySelector<HTMLSelectElement>('[data-part="when"]')!.addEventListener('change', e => { st.when = newWhen((e.target as HTMLSelectElement).value as When['k'], st.when); changedPlan() })
    row.querySelector<HTMLSelectElement>('[data-part="who"]')?.addEventListener('change', e => { st.who = (e.target as HTMLSelectElement).value; changedPlan(false) })
    row.querySelector<HTMLSelectElement>('[data-part="do"]')!.addEventListener('change', e => { st.do = newDo((e.target as HTMLSelectElement).value as Do['k']); changedPlan() })
    for (const part of ['when', 'do'] as const) row.querySelectorAll<HTMLInputElement | HTMLSelectElement>(`[data-pp="${part}"] [data-f]`).forEach(el => el.addEventListener('change', () => {
      const o = st[part] as any, f = el.dataset.f!, v = el.value
      if (f === 't') { const t = parseT(v); if (Number.isFinite(t) && t >= 0) o.t = t }
      else if (f === 'id' || f === 'what' || f === 'p' || f === 'style') o[f] = v
      else { const x = Number(v); if (Number.isFinite(x)) o[f] = Math.max(f === 'wait' ? 0 : 1, Math.round(x)) }
      changedPlan()
    }))
  })
}
/** A map click while a step waits for its sector or spot. */
function pickForPlan(p: Pt) {
  const pl = curPlan(), pk = planPick; if (!pl || !pk) return
  const st = pl.steps[pk.step], o = st[pk.part] as any
  if (pk.what === 'sector') Object.assign(o, sectorAtP(p))
  else { o.x = Math.round(p.x); o.y = Math.round(p.y) }
  planPick = null; savePlans(); buildPane()
}
/** The plan's sectors and spots, numbered by step, on the map. */
function planMarks(label: (text: string, x: number, y: number, col?: string, bg?: string) => void) {
  const pl = curPlan(); if (!pl) return
  const g = gridFor(W(), H(), D().sectors), ctx = rend.ctx, px = 1 / rend.view.sc
  const at = new Map<string, number>()
  const tag = (text: string, x: number, y: number, col: string, bg: string) => { const k = `${Math.round(x / 40)},${Math.round(y / 40)}`, n = at.get(k) ?? 0; at.set(k, n + 1); label(text, x, y + n * 18 * px, col, bg) }
  pl.steps.forEach((st, i) => {
    const w = st.when, d = st.do, on = planPick?.step === i
    if (w.k === 'clear' || w.k === 'seen') { const c = sectorCenter(g, w); tag(`${i + 1} · when ${w.k === 'clear' ? 'clear' : 'olive seen'}`, c.x, c.y - 30 * px, '#ebe4cf', on ? '#e27a3b' : 'rgba(27,29,22,.82)') }
    if (d.k === 'attack' || d.k === 'defend') { const c = sectorCenter(g, d); tag(`${i + 1} · ${d.k}`, c.x, c.y, '#f4ecd6', on ? '#e27a3b' : d.k === 'attack' ? '#b0362a' : '#2f5d8a') }
    if (d.k === 'power' || d.k === 'job') {
      ctx.strokeStyle = on ? '#e27a3b' : '#e6d39e'; ctx.lineWidth = 2 * px; ctx.setLineDash([5 * px, 4 * px])
      ctx.beginPath(); ctx.arc(d.x, d.y, d.k === 'power' ? (STATS.powers[d.p] as any)?.radius ?? 50 : 24, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([])
      tag(`${i + 1} · ${d.k === 'power' ? POWERS[d.p]?.name ?? d.p : 'engineers'}`, d.x, d.y, '#1b1d16', on ? '#e27a3b' : '#e6d39e')
    }
  })
}
/** Run the plan a few times in the background, on the map as it is now. */
function runPlan(pl: Plan) {
  const n = 6, seeds = Array.from({ length: n }, (_, i) => 2000 + i)
  const R: { id: string; games: LabGame[]; want: number } = planRun = { id: pl.id, games: [], want: n }
  play(clone(D()), seeds, 'commander', g => { if (planRun !== R) return; R.games.push(g); if (tab === 'plans') buildPane() }, clone(pl))
  buildPane()
}

// ---------------- the Replays tab ----------------
const when = (ms: number) => new Date(ms).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
function replayCard(r: Replay, recent: boolean) {
  const res = r.result === 'unfinished' ? `left at ${mmss(r.time)}` : `${r.result === 'win' ? 'won' : 'lost'} at ${mmss(r.time)}`
  const map = MAPS.custom.find(c => c.id === r.map), drift = replayDrift(r)
  const notes = [map && !same(map, r.mapData) ? 'the map has changed since: this plays the map as it was' : '', drift.numbers ? 'game numbers have changed since: it may not play out the same' : '', drift.code ? 'the game\'s battle rules have changed since: it may not play out the same' : ''].filter(Boolean)
  const on = watching?.play?.replay.id === r.id
  return `<div class="rcard ${r.result} ${on ? 'on' : ''}"><b>${esc(r.who)}</b> <small>${res} · ${r.log.length} orders · ${when(r.saved)}${r.map !== mid ? ` · ${esc(r.mapName)}` : ''}</small>${notes.map(n => `<div class="warn">${n}</div>`).join('')}
    <div class="btns"><button class="primary" data-rw="${r.id}">${on ? 'From the start' : 'Watch'}</button>${recent ? `<button data-rk="${r.id}">Save</button>` : `<button data-rn="${r.id}">Rename</button>`}<button data-rd="${r.id}">Delete</button></div></div>`
}
function replaysPane() {
  const pane = $('pane'), saved = savedReplays(), recent = recentReplays()
  const mine = (l: Replay[]) => [...l.filter(r => r.map === mid), ...l.filter(r => r.map !== mid)]
  let h = `<p class="note">Every battle is just the map, a seed and the orders given, so it plays back exactly. Watch a bot and press Save replay, or play the map yourself: your last ${MAX_RECENT} games land here on their own (keep one with Save).</p>`
  h += `<h3>Saved</h3>` + (saved.length ? `<div class="rlist">${mine(saved).map(r => replayCard(r, false)).join('')}</div>` : `<p class="note">Nothing saved yet.</p>`)
  h += `<h3>Your recent games</h3>` + (recent.length ? `<div class="rlist">${mine(recent).map(r => replayCard(r, true)).join('')}</div>` : `<p class="note">None yet. Press Play this in the game (or play the map in the game) and come back.</p>`)
  const w = watching
  if (w?.play) {
    const L = w.play.replay.log
    // the same order again soon after (bots repeat themselves) folds into the earlier line: "×3"
    const rows: { i: number; k: number; text: string; n: number }[] = []
    L.forEach(([k, c], i) => {
      const text = describeOrder(w.sim, c), twin = rows.slice(-4).find(r => r.text === text && (k - r.k) * DT < 20)
      if (twin) twin.n++; else rows.push({ i, k, text, n: 1 })
    })
    h += `<h3>Orders given</h3><p class="note">Click one to jump to just before it.</p><div class="olog" id="olog">${rows.map(r => `<button data-oi="${r.i}" data-k="${r.k}"><span class="t">${mmss(r.k * DT)}</span>${esc(r.text)}${r.n > 1 ? ` <small>×${r.n}</small>` : ''}</button>`).join('') || '<p class="note">No orders: nobody did anything.</p>'}</div>`
  }
  pane.innerHTML = h
  const find = (id: string) => [...savedReplays(), ...recentReplays()].find(r => r.id === id)
  pane.querySelectorAll<HTMLElement>('[data-rw]').forEach(b => b.addEventListener('click', () => { const r = find(b.dataset.rw!); if (r) watchReplay(r) }))
  pane.querySelectorAll<HTMLElement>('[data-rk]').forEach(b => b.addEventListener('click', () => { const r = find(b.dataset.rk!); if (r) { saveReplay(r); deleteRecent(r.id) } buildPane() }))
  pane.querySelectorAll<HTMLElement>('[data-rn]').forEach(b => b.addEventListener('click', () => { const r = find(b.dataset.rn!); const nm = r && prompt('Name this replay', r.who); if (r && nm) { renameReplay(r.id, nm.slice(0, 60)); buildPane() } }))
  pane.querySelectorAll<HTMLElement>('[data-rd]').forEach(b => b.addEventListener('click', () => { if (watching?.play?.replay.id === b.dataset.rd) stopWatch(); deleteReplay(b.dataset.rd!); buildPane() }))
  pane.querySelectorAll<HTMLElement>('[data-oi]').forEach(b => b.addEventListener('click', () => seek(Math.max(0, Number(b.dataset.k) * DT - 3))))
  markOrders()
}
/** Light up the orders already given, and the latest one. */
function markOrders() {
  const w = watching, log = document.getElementById('olog'); if (!w?.play || !log) return
  const n = w.play.given, bs = [...log.querySelectorAll<HTMLElement>('button')]
  const cur = bs.filter(b => Number(b.dataset.oi) < n).pop()
  bs.forEach(b => { b.classList.toggle('done', Number(b.dataset.oi) < n); b.classList.toggle('now', b === cur) })
}
// ---------------- buttons ----------------
function buildMissions() {
  const list = [bootcamp, ...allMissions()].map(M => `<button class="pick" data-m="${M.id}" aria-pressed="${M.id === mid}"><b>${esc(M.name)}</b><small></small></button>`).join('')
  $('missions').innerHTML = list + `<div class="newmap"><select id="newBiome" aria-label="Ground for the new map">${(['swamp', 'urban', 'desert', 'alpine'] as Biome[]).map(b => `<option value="${b}">${BIOME_NAME[b]}</option>`).join('')}</select><button id="newMap">+ New map</button></div>`
  $('missions').querySelectorAll<HTMLElement>('button[data-m]').forEach(b => b.addEventListener('click', () => pickMap(b.dataset.m!)))
  $('newMap').addEventListener('click', () => { const c = newMap(($('newBiome') as HTMLSelectElement).value as Biome); MAPS.custom.push(c); tab = 'ground'; pickMap(c.id); buildTabs(); buildPane() })
  markChanges()
}
function pickMap(m: Mid) {
  if (watching) stopWatch()
  mid = m; sel = null; hover = null; drawing = null; mk = null; draft = null; save()
  $('missions').querySelectorAll<HTMLElement>('button[data-m]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.m === mid)))
  openDrills.clear(); $('watchBox').hidden = isBoot()
  rend.view.init = false; buildTabs(); buildTools(); rebuild(true); buildPane(); markChanges()
}
/** Each ground's name, as set in the terrain lab (src/data/biomes.ts). */
const BIOME_NAME = Object.fromEntries(Object.entries(BIOMES).map(([k, v]) => [k, v.name])) as Record<Biome, string>
/** A blank map: the khaki start in the south, one olive objective, one wave from the north. */
function newMap(biome: Biome): CustomMap {
  let n = 1; while (MAPS.custom.some(c => c.id === `c-map${n}`)) n++
  const W = 1500, H = 950
  return {
    id: `c-map${n}`, name: `New map ${n}`, sub: BIOME_NAME[biome], biome, size: { w: W, h: H },
    sectors: { xs: [375, 750, 1125], ys: [317, 633] },
    lines: [], areas: [], crossings: [], obstacles: [],
    points: [{ id: 'obj1', name: 'Objective 1', x: 750, y: 300, r: 55, owner: 'olive' }, { id: 'start', name: 'Start', x: 750, y: 860, r: 60, owner: 'khaki', base: true }],
    anchors: { rally: { x: 750, y: 880 }, rifles1: { x: 670, y: 870 }, rifles2: { x: 830, y: 870 } },
    tape: { x: 600, y: 800, w: 300, h: 140 },
    garrisons: [{ name: 'Olive squad 1', key: 'X', men: [{ k: 'rifle', x: 724, y: 300 }, { k: 'rifle', x: 750, y: 290 }, { k: 'rifle', x: 776, y: 300 }] }],
    olive: [{ when: { k: 'time', t: 120 }, who: { k: 'new', from: 0, rifles: 4, mg: 0, bazooka: 0, tanks: 0 }, do: { k: 'goal' } }],
    entries: [{ x: 750, y: 15 }],
    goal: { type: 'hold', survive: 600, road: 0, trucks: 3, need: 2, targets: [] },
    briefing: { intro: 'Take the objective and hold it.', tip: '' },
    medals: { speed: [600, 840], carnage: [1000, 700, 400], thrift: [1, 3, 5] },
    powers: ['uav', 'smoke', 'supply', 'arty', 'napalm', 'para', 'air', 'heli'], standardPowers: ['uav', 'arty', 'air'],
  }
}
;(['sectors', 'olive', 'cover'] as const).forEach(k => {
  const el = $(`show${k[0].toUpperCase()}${k.slice(1)}`) as HTMLInputElement
  el.addEventListener('change', () => { show[k] = el.checked })
})
$('fit').addEventListener('click', () => { rend.view.init = false; rend.resize() })
$('watch').addEventListener('click', startWatch)
$('stopWatch').addEventListener('click', stopWatch)
$('pause').addEventListener('click', () => { if (!watching) return; watching.paused = !watching.paused; $('pause').textContent = watching.paused ? 'Play' : 'Pause' })
$('keep').addEventListener('click', keepWatched)
$('scrub').addEventListener('input', () => seek(Number(($('scrub') as HTMLInputElement).value)))
$('speed').addEventListener('click', () => { speed = speed === 1 ? 2 : speed === 2 ? 4 : speed === 4 ? 8 : speed === 8 ? 16 : 1; $('speed').textContent = `${speed}x` })
$('sound').addEventListener('click', () => { soundOn = !soundOn; $('sound').textContent = soundOn ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', String(soundOn)); if (soundOn) audioInit() })
$('play').addEventListener('click', () => { save(); window.open(`../play/?maplab=${mid}`, '_blank') })
$('reset').addEventListener('click', () => {
  if (isBoot()) MAPS.bootcamp = clone(DEF.bootcamp)
  else { const was = DEFof(); if (!was) { $('copied').textContent = 'This map is new: there is no game version to go back to. Delete it on the Map tab, Ground and size.'; return } MAPS.custom[MAPS.custom.findIndex(c => c.id === mid)] = clone(was) }
  if (DEFB[mid]) BRIEF[mid] = clone(DEFB[mid]); else delete BRIEF[mid]
  sel = null; mk = null; changed(true); buildMissions(); buildPane()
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
// the whole lab against the game every time: both missions in code and the list of maps made here
wireSend('maps', 'Map lab', () => [
  ...MIDS.flatMap(m => smallEdits('src/data/maps.ts', ['MAPS', m], (MAPS as any)[m], DEF[m])), ...smallEdits('src/data/maps.ts', ['MAPS', 'custom'], MAPS.custom, DEF.custom),
  ...smallEdits('src/data/briefings.ts', ['BRIEFINGS'], briefsNow(), DEFB),
])
$('copy').addEventListener('click', async () => {
  const d: Record<string, unknown> = diff(), n = Object.keys(d).length + deleted().length
  if (deleted().length) d.deletedMaps = deleted()
  const bd = briefDiff(), nb = Object.keys(bd).length
  const text = (n ? 'Map lab (changed sections, for src/data/maps.ts):\n' + pretty(d) : '') + (nb ? (n ? '\n\n' : '') + 'Briefing folders (whole entries, for BRIEFINGS in src/data/briefings.ts):\n' + pretty(bd) : '') || 'Map lab: no changes.'
  const out = $('copied')
  try { await navigator.clipboard.writeText(text); out.textContent = 'Copied. Paste it to Claude to put it in the game.' }
  catch (_) { const ta = $('copytext') as HTMLTextAreaElement; ta.hidden = false; ta.value = text; ta.select(); out.textContent = 'Copy the text below and paste it to Claude.' }
})
new ResizeObserver(() => rend.resize()).observe(cv)

buildMissions(); buildTabs(); buildTools(); rebuild(true); buildPane(); markChanges(); $('watchBox').hidden = isBoot()
;(window as any).__maps = { get sim() { return sim }, MAPS, BRIEF, diff, rend, get watching() { return watching } }
requestAnimationFrame(frame)
guardSliders()
