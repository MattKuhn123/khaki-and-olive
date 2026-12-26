// Every mission: a painted map (rivers, ravines, marsh, streets, buildings) plus one of four
// goals, all plain data in MAPS.custom (src/data/maps.ts) that the map lab edits. One set of rules plays
// every one of them:
//   hold     take every objective, then hold them all until olive's last push is beaten
//   escort   get enough trucks down a painted road to its end
//   destroy  blow up every target: blasts chip at them, or khaki men at one with no olive near set a charge
//   survive  keep the khaki base until the clock runs out
// Every goal is lost if olive takes the khaki base. On top of the goal, a map can have:
//   patrols (an olive squad with a route), olive steps (below), objectives that
//   read the olive radio net or are zeroed for olive mortars when taken, a mortar barrage, bridges olive
//   sappers come to blow, a detour road for the convoy if its bridge goes, and a late olive tank.
// Olive steps: a list per map of when / who / do. When: a time, a while after another step, khaki taking an
// objective, khaki walking into a sector, targets blown, another step's men all dead. Who: a fresh force
// walking (or riding) in at an entry, placed squads by name, every placed squad, or another step's men.
// Do: go for the goal (the convoy, the nearest target, what khaki holds: what waves always did), attack or
// defend a sector, or mortars. Each step goes once. A fresh force is a "wave": it counts on the wave chip.
import { behaviourOfKind, STATS, type UnitKind } from '../data/stats'
import { briefHtml } from '../ui/brief-html'
import { line, LINES, numberWord } from '../data/lines'
import { CLIFF_DROP, forceMen, MAPS, oliveSteps, type CustomMap, type ForceMen, type OliveForce, type OliveStep, type OliveWhen } from '../data/maps'
import { themeId } from '../audio/theme'
import { biomeLook } from '../data/biomes'
import { inPoly, hillCuts } from '../sim/world'
import { segPointDist, type Pt } from '../sim/geom'
import { centroid, isCargo, type Sim } from '../sim/sim'
import { gridFor, inSector, sectorAt, sectorCenter, sectorName } from '../sim/sectors'
import { BRIDGE_END } from '../sim/jobs'
import { trapPieces, wirePieces } from '../sim/wire'
import type { Side, Squad } from '../sim/types'
import { domeUp } from '../sim/power-styles'
import { greatTick, greatView } from './great'
import type { BeamView } from './types'
import { Convoy, polyLen, route, type Route } from './convoy'
import { garrisons } from './garrisons'
import { allies, alliesTick } from './allies'
import type { Chip, MissionDef, ObstacleSpec } from './types'
import { ut } from '../data/ui-text'

const GOAL_NAMES = { hold: 'Take & hold', escort: 'Escort the convoy', destroy: 'Destroy the targets', survive: 'Survive' }
export const goalName = (t: CustomMap['goal']['type']) => GOAL_NAMES[t]
const esc = (s: string) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const words = (n: number, one: string, many = one + 's') => `${numberWord(n)} ${n === 1 ? one : many}`
const cap = (t: string) => t[0].toUpperCase() + t.slice(1)
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** The road the convoy drives, if the goal is escort and the road exists. */
export function escortRoad(m: CustomMap): Pt[] | null {
  if (m.goal.type !== 'escort') return null
  const roads = m.lines.filter(l => l.k === 'road')
  const r = roads[m.goal.road]
  return r && r.pts.length >= 2 ? r.pts : null
}
/** The goal actually played: escort with no road to drive falls back to take & hold. */
export const goalOf = (m: CustomMap) => (m.goal.type === 'escort' && !escortRoad(m) ? 'hold' : m.goal.type)

/** Lines nobody crosses except at a ford or a bridge: deep rivers and ravines. */
const isCut = (k: string) => k === 'river' || k === 'ravine'
/** Deep water and ravines as chains of pieces: along every river and ravine, and filling every lake,
 *  with gaps at the fords and bridges. only: just the pieces in crossing number `only`'s gap (a
 *  bridge that went down). */
export function waterPieces(m: CustomMap, only?: number): ObstacleSpec[] {
  const out: ObstacleSpec[] = []
  // a broken bridge leaves the river closed until engineers rebuild it
  const gap = (c: CustomMap['crossings'][number], x: number, y: number, r: number) => Math.hypot(x - c.x, y - c.y) < c.r + r * 0.5
  const open = (x: number, y: number, r: number) => only !== undefined ? !gap(m.crossings[only], x, y, r) : m.crossings.some(c => !c.broken && gap(c, x, y, r))
  const add = (x: number, y: number, r: number, k: 'water' | 'gorge' = 'water') => { if (!open(x, y, r)) out.push({ k, x: Math.round(x), y: Math.round(y), r: Math.round(r) }) }
  for (const L of m.lines) {
    if (!isCut(L.k)) continue
    const R = Math.max(6, L.w / 2), step = Math.max(6, R * 0.7), k = L.k === 'ravine' ? 'gorge' : 'water'
    for (let i = 1; i < L.pts.length; i++) {
      const a = L.pts[i - 1], b = L.pts[i], d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(d / step))
      for (let j = i === 1 ? 0 : 1; j <= n; j++) add(a.x + ((b.x - a.x) * j) / n, a.y + ((b.y - a.y) * j) / n, R, k)
    }
  }
  for (const A of m.areas) if (A.k === 'water' && A.pts.length > 2) fillArea(A.pts, add)
  return out
}

/** Fill an outline with pieces: a grid inside, small ones close together along the edge. */
function fillArea(pts: Pt[], add: (x: number, y: number, r: number) => void) {
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y)
  for (let y = Math.min(...ys) + 8; y < Math.max(...ys); y += 20) for (let x = Math.min(...xs) + 8; x < Math.max(...xs); x += 20) if (inPoly({ x, y }, pts)) add(x, y, 14)
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(d / 12))
    for (let k = 0; k < n; k++) add(a.x + ((b.x - a.x) * k) / n, a.y + ((b.y - a.y) * k) / n, 8)
  }
}
/** Thick woods: nobody gets in, at a ford or anywhere else. */
const woodsOf = (m: CustomMap) => m.areas.filter(a => a.k === 'wood' && a.pts.length > 2).map(a => a.pts)
export function woodPieces(m: CustomMap): ObstacleSpec[] {
  const out: ObstacleSpec[] = []
  for (const w of woodsOf(m)) fillArea(w, (x, y, r) => out.push({ k: 'wood', x: Math.round(x), y: Math.round(y), r }))
  return out
}

/** Cliff faces as chains of pieces along every cliff line, covering the rock face that hangs down the
 *  screen below it (CLIFF_DROP): no gaps, and fords and bridges don't open them. */
export function cliffPieces(m: CustomMap): ObstacleSpec[] {
  const out: ObstacleSpec[] = []
  for (const L of m.lines) {
    if (L.k !== 'cliff') continue
    const R = Math.max(6, L.w / 2), step = Math.max(4, R * 0.7), drop = L.w * CLIFF_DROP, rows = Math.max(1, Math.ceil(drop / R) - 1)
    for (let i = 1; i < L.pts.length; i++) {
      const a = L.pts[i - 1], b = L.pts[i], d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(d / step))
      for (let j = i === 1 ? 0 : 1; j <= n; j++) for (let k = 0; k <= rows; k++) out.push({ k: 'cliff', x: Math.round(a.x + ((b.x - a.x) * j) / n), y: Math.round(a.y + ((b.y - a.y) * j) / n + (drop * k) / rows), r: Math.round(R) })
    }
  }
  return out
}

/** The river or ravine a crossing sits on, and which way it runs there (flat on a lake: none, 0). */
function crossingOn(m: CustomMap, c: { x: number; y: number }) {
  let best = 1e9, a = 0, line: CustomMap['lines'][number] | null = null
  for (const L of m.lines) if (isCut(L.k)) for (let i = 1; i < L.pts.length; i++) {
    const p = L.pts[i - 1], q = L.pts[i], d = segPointDist(p.x, p.y, q.x, q.y, c.x, c.y)
    if (d < best) { best = d; a = Math.atan2(q.y - p.y, q.x - p.x); line = L }
  }
  return { a, line: line && best < line.w / 2 + 60 ? line : null }
}
const crossingAngle = (m: CustomMap, c: { x: number; y: number }) => crossingOn(m, c).a
/** A bridge olive sappers come for: drawn live, and it can go down. */
const sapped = (c: CustomMap['crossings'][number]) => c.k === 'bridge' && !c.broken && !!c.sappers
/** A bridge's two ends, across whatever it spans. */
function bridgeEnds(m: CustomMap, c: { x: number; y: number }) {
  const a = crossingAngle(m, c) + Math.PI / 2, dx = Math.cos(a) * BRIDGE_END, dy = Math.sin(a) * BRIDGE_END
  return { x1: c.x - dx, y1: c.y - dy, x2: c.x + dx, y2: c.y + dy }
}
/** How far along a road its nearest point to p is. */
function along(pts: Pt[], p: Pt) {
  let best = 1e9, at = 0, run = 0
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], l = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / (l * l)))
    const d = Math.hypot(a.x + (b.x - a.x) * t - p.x, a.y + (b.y - a.y) * t - p.y)
    if (d < best) { best = d; at = run + l * t }
    run += l
  }
  return { at, d: best }
}
/** How long the start two roads share: the dots they have in common, from the first. */
function sharedStart(a: Pt[], b: Pt[]) {
  let n = 0; while (n < a.length && n < b.length && Math.hypot(a[n].x - b[n].x, a[n].y - b[n].y) < 1) n++
  return n >= 2 ? polyLen(a.slice(0, n)) : 0
}
/** The convoy's detour road, if the goal has one. */
export function detourRoad(m: CustomMap): Pt[] | null {
  if (m.goal.type !== 'escort' || m.goal.detour == null || m.goal.detour === m.goal.road) return null
  const r = m.lines.filter(l => l.k === 'road')[m.goal.detour]
  return r && r.pts.length >= 2 ? r.pts : null
}

/** A live bridge: one sappers come for. */
interface Span { i: number; x: number; y: number; hp: number; charge: number; blown: boolean; warned: boolean; hurtSaid: boolean }

const isArmor = (k: UnitKind) => STATS.units[k]?.armor === 'armor'
const rep = (k: UnitKind, n: number): UnitKind[] => Array(Math.max(0, n)).fill(k)
/** A fresh force's men on foot, in the order they walk in: one of the first kind in front, then all of the
 *  second kind, then the rest of the first, then the others (the old rifle, MGs, riflemen, bazookas order). */
function waveKinds(men: ForceMen[]): UnitKind[] {
  const [a, b, ...rest] = men.filter(e => !isArmor(e.k))
  if (!a) return []
  return [...rep(a.k, Math.min(1, a.n)), ...(b ? rep(b.k, b.n) : []), ...rep(a.k, a.n - 1), ...rest.flatMap(e => rep(e.k, e.n))]
}
/** A fresh force's armor (tanks), one vehicle a squad, behind the men. */
const waveArmor = (men: ForceMen[]): UnitKind[] => men.filter(e => isArmor(e.k)).flatMap(e => rep(e.k, e.n))
/** How the radio names a kind of unit coming in a wave (riflemen go unsaid). */
function waveWord(k: UnitKind, n: number): string {
  const U = STATS.units[k], name = (U?.name ?? k).toLowerCase(), many = U?.plural ?? (name.endsWith('s') ? name : name + 's')
  return isArmor(k) ? words(n, name, many) : many
}
const firesRockets = (k: UnitKind) => STATS.weapons[STATS.units[k]?.weapon]?.fires === 'rocket'
/** Every kind of man or vehicle the khaki squads of a map can field (as the sim builds them; para drops are riflemen and MGs). */
function khakiKinds(m: CustomMap): UnitKind[] {
  const ids = (m.roster ? m.roster.map(r => r.id) : ['rifles', ...(m.specials ?? Object.keys(STATS.specials))]).slice(0, STATS.fieldCap)
  return [...new Set(ids.flatMap(id => (id === 'rifles' ? ['rifle'] : STATS.specials[id]?.men ?? []) as UnitKind[]))]
}
/** How many enemy tanks and light tanks a map holds and sends (a convoy's late tank too). */
function oliveArmor(m: CustomMap): number {
  let n = m.garrisons.filter(q => !q.ally).reduce((s, q) => s + q.men.filter(u => isArmor(u.k)).length, 0)
  for (const st of oliveSteps(m)) if (st.who?.k === 'new') n += waveArmor(forceMen(st.who)).length
  return n + (m.goal.type === 'escort' && m.goal.tankAt != null ? 1 : 0)
}

/** What's wrong with a map's olive steps (the lab shows these; the game's maps must have none):
 *  each must point at an entry, objective, squad, sector and other step the map really has. */
export function oliveProblems(m: CustomMap): string[] {
  const S = oliveSteps(m), out: string[] = [], cols = m.sectors.xs.length + 1, rows = m.sectors.ys.length + 1
  const sec = (o: { i?: number; j?: number }) => o.i == null || o.j == null || (o.i >= 0 && o.i < cols && o.j >= 0 && o.j < rows)
  const other = (n: number, i: number) => Number.isInteger(n) && n >= 0 && n < S.length && n !== i
  const names = new Set(m.garrisons.filter(g => !g.ally).map(g => g.name))
  S.forEach((st, i) => {
    const w = st.when, who = st.who, d = st.do, say = (t: string) => out.push(`Step ${i + 1}: ${t}`)
    if (w.k === 'time' && !(w.t >= 0)) say('its time is not a time')
    if ((w.k === 'after' || w.k === 'wiped') && !other(w.step, i)) say('waits on a step that is not there')
    if (w.k === 'captured' && !m.points.some(p => p.id === w.id && !p.base)) say('waits on an objective the map does not have')
    if (w.k === 'entered' && !sec(w)) say('waits on a sector off the map')
    if (d.k !== 'mortar') {
      if (!who) say('says nobody to do it')
      else if (who.k === 'new' && !m.entries[who.from]) say('brings olive in at an entry the map does not have')
      else if (who.k === 'new' && !forceMen(who).some(e => e.n > 0)) say('brings nobody in')
      else if (who.k === 'new' && forceMen(who).some(e => !STATS.units[e.k])) say(`brings in a unit the game does not have (${forceMen(who).find(e => !STATS.units[e.k])!.k})`)
      else if (who.k === 'squad' && !names.has(who.name)) say(`names an olive squad the map does not have (${who.name})`)
      else if (who.k === 'step' && !other(who.step, i)) say("gives orders to a step's men, but that step is not there")
    }
    if (d.k !== 'goal' && !sec(d)) say('points at a sector off the map')
  })
  return out
}

/** The mission for one map of a list: the game's list is MAPS.custom; the tests pass a frozen one. */
export function customMission(id: string, list: () => CustomMap[] = () => MAPS.custom): MissionDef {
  const M = () => list().find(c => c.id === id)!
  const base = (sim: Sim) => sim.points.find(p => p.base) ?? null
  const objectives = (sim: Sim) => sim.points.filter(p => !p.base)
  const steps = () => oliveSteps(M())
  /** the steps that go at a set time, soonest first (they go one after another, on one clock) */
  const timed = () => steps().map((st, i) => ({ st, i })).filter(q => q.st.when.k === 'time').sort((a, b) => (a.st.when as { t: number }).t - (b.st.when as { t: number }).t || a.i - b.i)
  const timeOf = (q: { st: OliveStep }) => (q.st.when as { t: number }).t
  const timeGap = (n: number) => { const T = timed(); return n < T.length ? Math.max(1, timeOf(T[n]) - timeOf(T[n - 1])) : 1e9 }
  /** a fresh force: a wave */
  const isForce = (st: OliveStep) => st.who?.k === 'new'
  /** every step is a fresh force at a set time: the map plays (and reads) like the old wave list */
  const plainWaves = (m: CustomMap) => oliveSteps(m).every(st => st.when.k === 'time' && isForce(st))
  const forceCount = (m: CustomMap) => oliveSteps(m).filter(isForce).length
  const convoyOf = (sim: Sim): Convoy | null => sim.ms.convoy ?? null
  const targetsOf = (sim: Sim): { name: string; x: number; y: number; hp: number; charge: number; dead: boolean; warned: boolean; state?: 'idle' | 'charging' | 'blocked' }[] => sim.ms.targets ?? []
  const spansOf = (sim: Sim): Span[] => sim.ms.spans ?? []
  /** phase-two objectives still to show up, soonest first */
  const laterOf = (sim: Sim): { p: CustomMap['points'][number]; held: number }[] => sim.ms.later ?? []
  /** Phase two: while every objective on the map is khaki, the clock runs; lose one and it starts again.
   *  When it runs out the next phase-two objective shows up (olive holds it) and must be taken too. */
  function laterTick(sim: Sim, dt: number) {
    const L = laterOf(sim), q = L[0]
    if (!q) return
    if (!objectives(sim).every(p => p.owner === 'khaki')) { q.held = 0; return }
    q.held += dt
    if (q.held < q.p.later!) return
    L.shift()
    sim.points.push({ ...q.p, base: false, prog: -100, k: 0, o: 0 })
    { const b = { place: q.p.name, s: sectorName(sim.sectorOf(q.p)) }; sim.banner(line(LINES.banners.nextObjective.title, b), line(LINES.banners.nextObjective.text, b)) }
    sim.radio('HQ', line(LINES.mission.nextObjective, { place: q.p.name, s: sectorName(sim.sectorOf(q.p)) }), { kind: 'good' })
  }
  /** The sector a spot is in, by the map's own grid (for briefing lines, before there is a sim). */
  const sectorWord = (p: Pt) => { const m = M(); return sectorName(sectorAt(gridFor(m.size.w, m.size.h, m.sectors), p)) }
  /** Enemy mortars: n shells round p, the first landing `wait` seconds from now. */
  const shell = (sim: Sim, p: Pt, n: number, wait: number, gap: number, rx = 80, ry = 70) => { for (let i = 0; i < n; i++) sim.shells.push({ x: p.x + sim.R(-rx, rx), y: p.y + sim.R(-ry, ry), land: sim.t + wait + i * gap }) }

  /** Where an olive wave goes: the convoy, a target to guard, or what khaki holds. */
  function aim(sim: Sim, from: Pt): Pt {
    const cv = convoyOf(sim), l = cv?.lead()
    if (l && cv!.why !== 'arrived') return l
    const live = targetsOf(sim).filter(t => !t.dead)
    if (live.length) return live.reduce((a, b) => (Math.hypot(a.x - from.x, a.y - from.y) <= Math.hypot(b.x - from.x, b.y - from.y) ? a : b))
    return sim.waveTarget()
  }
  /** Olive squads going for the goal (fresh forces sent at it, and placed squads sent after it): the convoy's hunters. */
  const hunters = (sim: Sim): Squad[] => [...sim.ms.waveSquads.filter((q: Squad) => !sim.ms.ordered.has(q.id)), ...sim.ms.goalSquads]
  /** Every man a step's order went to (and trucks still bringing some). */
  const stepMen = (sim: Sim, i: number) => (sim.ms.stepSquads[i] ?? []).reduce((n: number, q: Squad) => n + sim.aliveOf(q).length, 0) + sim.transports.filter(t => !t.dead && t.step === i && t.state !== 'out').length
  /** Give squads a step's order. */
  function order(sim: Sim, sq: Squad, st: OliveStep, from: Pt, i: number) {
    const ms = sim.ms, d = st.do
    ;(ms.stepSquads[i] ??= []).includes(sq) || ms.stepSquads[i].push(sq)
    sq.ai = 'assault'
    if (d.k === 'attack' || d.k === 'defend') { ms.ordered.add(sq.id); sim.sectorOrder(sq, d.k, { i: d.i, j: d.j }, true); return }
    ms.ordered.delete(sq.id)
    if (!ms.waveSquads.includes(sq) && !ms.goalSquads.includes(sq)) ms.goalSquads.push(sq)
    const tp = aim(sim, from); sim.issue(sq, 'attack', tp.x, tp.y, true, null, { sector: null })
  }
  /** A fresh force walks (or rides) in at its entry: the old olive wave. */
  function launch(sim: Sim, st: OliveStep, w: OliveForce, i: number) {
    const ms = sim.ms, n = ++ms.wave, E = M().entries
    const at = E[w.from] ?? E[0] ?? { x: sim.W / 2, y: 15 }
    const goal = st.do.k === 'goal'
    // only what can get from the entry to the fight comes: blow the bridges and the far bank's armor stays there
    const d = st.do, tp0 = d.k === 'attack' || d.k === 'defend' ? sectorCenter(sim.grid, { i: d.i, j: d.j }) : aim(sim, at), shut = sim.walls.some(w => w.own && !w.down), cut = (heavy: boolean) => { if (shut) return false; sim.world.findPath(at.x, at.y, tp0.x, tp0.y, 'aggressive', heavy, 'olive'); return !sim.world.pathFound }
    let men = forceMen(w)
    const noTanks = waveArmor(men).length > 0 && cut(true), noMen = waveKinds(men).length > 0 && cut(false)
    if (noTanks || noMen) {
      men = men.filter(e => (isArmor(e.k) ? !noTanks : !noMen))
      sim.radio('HQ', line(noTanks && noMen ? LINES.mission.cutOff : noTanks ? LINES.mission.cutOffArmor : LINES.mission.cutOffMen, { s: sectorName(sim.sectorOf(at)) }), { kind: 'good' })
      if (!waveKinds(men).length && !waveArmor(men).length) return
    }
    const kinds = waveKinds(men), armor = waveArmor(men)
    // which way into the map from the entry: away from the nearest edge
    const inX = at.x < 60 ? 1 : at.x > sim.W - 60 ? -1 : 0, inY = inX ? 0 : at.y > sim.H / 2 ? -1 : 1
    const add = (sq: Squad) => { ms.waveSquads.push(sq); if (goal) { (ms.stepSquads[i] ??= []).push(sq); const tp = aim(sim, at); sim.issue(sq, 'attack', tp.x, tp.y, true) } else order(sim, sq, st, at, i) }
    if (w.truck && at.y < 80) {
      // trucks drive down from the north edge, five men a truck, one behind the other
      for (let k = 0; k * 5 < kinds.length; k++) {
        sim.sendTransport(at.x + sim.R(-30, 30), kinds.slice(k * 5, k * 5 + 5), `Olive wave ${n}`, k)
        const tr = sim.transports[sim.transports.length - 1]; tr.step = i
        tr.go = sq => { (ms.stepSquads[i] ??= []).push(sq); if (goal) { const tp = aim(sim, at); sim.issue(sq, 'attack', tp.x, tp.y, true) } else order(sim, sq, st, at, i) }
      }
    } else {
      const groups: UnitKind[][] = []
      const per = Math.max(1, M().waveSquad ?? 6)
      for (let k = 0; k < kinds.length; k += per) groups.push(kinds.slice(k, k + per))
      groups.forEach((g, gi) => {
        const pts = g.map((_, k) => sim.world.openPoint(at.x + inX * (gi * 40 + (k % 3) * 16) + (inX ? 0 : ((k % 3) - 1) * 18 + (gi % 2 ? 50 : 0)), at.y + inY * (gi * 40 + Math.floor(k / 3) * 16) + (inY ? 0 : ((k % 3) - 1) * 18)))
        const full = sim.muster(pts, g)
        add(sim.makeSquad('olive', 'olive', `Olive wave ${n}`, 'X', full.spots, full.kinds, { ai: 'assault' }))
      })
    }
    armor.forEach((kind, k) => add(sim.makeSquad('olive', 'olive', `Olive armor ${n}`, 'X', [sim.world.openPoint(at.x + inX * (30 + k * 50), at.y + inY * (30 + k * 50) + (inY ? 0 : k * 40))], [kind], { ai: 'assault' })))
    sim.addCp(STATS.commandPoints.perWave)
    // what the radio says comes with it: armor first, then every kind on foot but riflemen, then mortars
    const said = [...men.filter(e => e.n > 0 && isArmor(e.k)), ...men.filter(e => e.n > 0 && !isArmor(e.k) && e.k !== 'rifle')]
    const extras = [...said.map(e => waveWord(e.k, e.n)), st.mortars ? LINES.words.mortars : ''].filter(Boolean)
    sim.alert('HQ', line(extras.length ? LINES.mission.waveWith : LINES.mission.wave, { s: sectorName(sim.sectorOf(at)), with: extras.join(', ') }), 'wave')
    if (st.banner) sim.banner(st.banner[0], st.banner[1])
    else if (n === 1) sim.banner(LINES.banners.firstWave.title, line(LINES.banners.firstWave.text, { s: sectorName(sim.sectorOf(at)) }))
    else if (armor.length && !ms.tanksCame) sim.banner(LINES.banners.armor.title, LINES.banners.armor.text)
    if (armor.length) ms.tanksCame = true
    if (st.mortars) shell(sim, aim(sim, at), 5, 5, 1.6)
  }
  /** Step i goes: its order goes to its olive, once. */
  function go(sim: Sim, i: number) {
    const ms = sim.ms, st = steps()[i], w = st.who, d = st.do
    ms.went[i] = sim.t
    if (st.while != null && targetsOf(sim)[st.while]?.dead) return // nobody left there to call them
    if (d.k === 'mortar') {
      const p = d.i != null && d.j != null ? sectorCenter(sim.grid, { i: d.i, j: d.j }) : aim(sim, sim.waveTarget())
      shell(sim, p, 5, 5, 1.6); sim.alert('HQ', line(LINES.mission.mortarsAt, { s: sectorName(sim.sectorOf(p)) }), 'mortars')
      if (st.banner) sim.banner(st.banner[0], st.banner[1])
      return
    }
    if (!w) return
    if (w.k === 'new') { launch(sim, st, w, i); return }
    const qs: Squad[] = w.k === 'squad' ? sim.squads.filter(q => q.side === 'olive' && q.role === 'olive' && q.name === w.name)
      : w.k === 'garrisons' ? ms.placed : ms.stepSquads[w.step] ?? []
    for (const q of qs.filter(q => sim.aliveOf(q).length)) order(sim, q, st, centroid(sim.aliveOf(q)), i)
    if (st.banner) sim.banner(st.banner[0], st.banner[1])
  }
  /** Has an event step's moment come? (time steps run on the clock: see setup) */
  function met(sim: Sim, wn: OliveWhen): boolean {
    const ms = sim.ms
    switch (wn.k) {
      case 'time': return false
      case 'after': { const t = ms.went[wn.step]; return t != null && sim.t >= t + wn.wait }
      case 'captured': return sim.points.some(p => p.id === wn.id && p.owner === 'khaki')
      case 'entered': return sim.units.some(u => u.alive && u.side === 'khaki' && u.squad.role !== 'convoy' && u.squad.role !== 'ally' && inSector(sim.grid, { i: wn.i, j: wn.j }, u))
      case 'targets': { const T = targetsOf(sim); return T.length > 0 && T.filter(t => t.dead).length >= Math.min(wn.n, T.length) }
      case 'wiped': return ms.went[wn.step] != null && stepMen(sim, wn.step) === 0
    }
  }
  /** Orders for another step's men wait until that step has brought them (or they would go to nobody, and never be given again). */
  const early = (sim: Sim, { who }: OliveStep) => who?.k === 'step' && sim.ms.went[who.step] == null
  /** Men of the fresh forces left to beat, those on the way included. The last few give up (CustomMap.yields). */
  const stillComing = (sim: Sim) => Math.max(0, sim.ms.waveSquads.reduce((n: number, q: Squad) => n + sim.aliveOf(q).length, 0) + sim.transports.reduce((n, t) => n + t.men.length, 0) - (M().yields ?? 0))
  /** Olive is done coming: no step still due on the clock, none whose moment has come, nothing on the way, every fresh force beaten.
   *  A step waiting on something khaki never did doesn't count. */
  function oliveDone(sim: Sim) {
    const ms = sim.ms, S = steps()
    if (ms.timedN < timed().length) return false
    for (let i = 0; i < S.length; i++) {
      if (ms.went[i] != null || early(sim, S[i])) continue
      const wn = S[i].when
      if (wn.k === 'after' && ms.went[wn.step] != null) return false
      if (met(sim, wn)) return false
    }
    return stillComing(sim) === 0
  }
  /** a convoy that's in: olive stops coming */
  const stopped = (sim: Sim) => goalOf(M()) === 'escort' && convoyOf(sim)?.why === 'arrived'
  /** When the next clock step goes (Infinity: none due on the clock). */
  function nextClock(sim: Sim) {
    const ms = sim.ms
    let t = sim.script.nextAt('wave')
    steps().forEach((st, i) => { const wn = st.when; if (ms.went[i] == null && wn.k === 'after' && ms.went[wn.step] != null) t = Math.min(t, ms.went[wn.step] + wn.wait) })
    return t
  }

  function blowTarget(sim: Sim, t: ReturnType<typeof targetsOf>[number]) {
    if (t.dead) return
    t.dead = true; t.hp = 0
    sim.emit({ e: 'explosion', x: t.x, y: t.y, r: 60 })
    sim.callout(t.x, t.y, line(M().goal.words?.gone ?? LINES.callouts.targetDestroyed, { target: t.name.toUpperCase() }), '#e6d39e')
    const left = targetsOf(sim).filter(q => !q.dead).length
    const tw = M().goal.words
    sim.radio('HQ', line(left ? tw?.burning ?? LINES.mission.targetBurning : tw?.last ?? LINES.mission.lastTarget, { target: t.name, left: cap(line(left === 1 ? tw?.one ?? LINES.words.targetOne : tw?.many ?? LINES.words.targetMany, { n: numberWord(left) })) }), { kind: 'good' })
  }
  function targetsTick(sim: Sim, dt: number) {
    const C = STATS.targets
    for (const t of targetsOf(sim)) {
      if (t.dead) continue
      const men = sim.units.some(u => u.alive && u.side === 'khaki' && !u.armored && !isCargo(u) && Math.hypot(u.x - t.x, u.y - t.y) < C.reach)
      const guard = sim.units.some(u => u.alive && u.side === 'olive' && Math.hypot(u.x - t.x, u.y - t.y) < C.guard)
      t.state = men && !guard ? 'charging' : men ? 'blocked' : 'idle'
      if (men && !guard) {
        t.charge += dt
        if (!t.warned) { t.warned = true; sim.alert('HQ', line(M().goal.words?.charges ?? LINES.mission.charges, { target: t.name, secs: C.charge }), 'charges') }
        if (t.charge >= C.charge) blowTarget(sim, t)
      } else t.charge = Math.max(0, t.charge - dt * 0.5)
      if (!men) t.warned = false
    }
  }

  // ---- bridges olive sappers come for (STATS.bridge) ----
  /** The convoy's trucks that haven't crossed crossing i yet take the detour road instead. */
  function detour(sim: Sim, i: number) {
    const m = M(), cv = convoyOf(sim), D = sim.ms.detour as Route | undefined, c = m.crossings[i]
    if (!cv || !D || !c) return
    const main = cv.main, on = along(main.pts, c)
    if (on.d > c.r + 40) return
    const shared = sharedStart(main.pts, D.pts)
    // trucks short of the gap (or caught on the deck) go back to where the roads part, and round
    cv.reroute(main, D, on.at + BRIDGE_END * 0.4, shared)
    sim.radio('HQ', LINES.mission.convoyBridgeGone, { kind: 'loss' })
  }
  function blowSpan(sim: Sim, s: Span, by: Side | undefined) {
    if (s.blown) return
    s.blown = true
    const m = M(), E = bridgeEnds(m, s)
    for (const u of sim.units) if (u.alive && !isCargo(u) && segPointDist(E.x1, E.y1, E.x2, E.y2, u.x, u.y) < 24) sim.kill(u, 'burst')
    sim.emit({ e: 'explosion', x: s.x, y: s.y, r: 70 }); sim.callout(s.x, s.y, LINES.callouts.bridgeBlown, '#e27a3b')
    sim.world.addObstacles(waterPieces(m, s.i))
    sim.radio('HQ', by === 'khaki' ? LINES.mission.bridgeDownOurs : LINES.mission.bridgeDownTheirs, { kind: by === 'khaki' ? 'good' : 'loss' })
    detour(sim, s.i)
    // everyone already on the move finds a new way round
    for (const sq of sim.squads) if (sq.role !== 'convoy' && sim.aliveOf(sq).length && !sq.order.initial) { const o = sq.order; sim.issue(sq, o.type, o.x, o.y, true, o.target ?? null) }
  }
  function spansTick(sim: Sim, dt: number) {
    const C = STATS.bridge
    for (const s of spansOf(sim)) {
      if (s.blown) continue
      const sap = sim.units.some(u => u.alive && u.side === 'olive' && Math.hypot(u.x - s.x, u.y - s.y) < C.reach)
      const guard = sim.units.some(u => u.alive && u.side === 'khaki' && !isCargo(u) && Math.hypot(u.x - s.x, u.y - s.y) < C.guard)
      if (sap && !guard) {
        s.charge += dt
        if (!s.warned) { s.warned = true; sim.alert('HQ', line(LINES.mission.sappers, { s: sectorName(sim.sectorOf(s)) }), 'bridge'); sim.callout(s.x, s.y, LINES.callouts.sappers, '#e27a3b') }
        if (s.charge >= C.charge) blowSpan(sim, s, 'olive')
      } else s.charge = Math.max(0, s.charge - dt * 0.5)
      if (!sap) s.warned = false
    }
  }

  // ---- the light rig's beam (CustomMap.beam) ----
  // prof: how far the light reaches along the wedge (BEAM_SAMPLES angles from a0 to a1): a cliff stops it
  type BeamState = { phase: 'idle' | 'wind' | 'fire'; next: number; t0: number; a0: number; a1: number; fired: boolean; prof?: number[] }
  const BEAM_SAMPLES = 33
  const beamOf = (sim: Sim): BeamState => (sim.ms.beam ??= { phase: 'idle', next: M().beam!.firstAt, t0: 0, a0: 0, a1: 0, fired: false })
  /** The rig: the target the beam comes from, while it still stands. */
  const rigOf = (sim: Sim) => { const B = M().beam; const t = B ? targetsOf(sim)[B.target] : undefined; return t && !t.dead ? t : null }
  /** How far the light reaches from the rig at angle a: its full length, or to the first cliff face in the way. */
  function beamReach(sim: Sim, rig: Pt, a: number, len: number) {
    const dx = Math.cos(a), dy = Math.sin(a)
    let reach = len
    for (const o of sim.world.ob) {
      if (o.k !== 'cliff' || !o.r) continue
      const cx = o.x - rig.x, cy = o.y - rig.y, t = cx * dx + cy * dy
      if (t <= 0 || t - o.r > reach) continue
      const perp2 = cx * cx + cy * cy - t * t
      if (perp2 >= o.r * o.r) continue
      if (cx * cx + cy * cy < o.r * o.r) continue // the rig sits on this piece of cliff: it shines out of it
      reach = Math.min(reach, Math.max(0, t - Math.sqrt(o.r * o.r - perp2)))
    }
    // a shield dome (a pack's own power) stops it too
    for (const d of sim.domes) {
      if (!domeUp(sim, d)) continue
      const cx = d.x - rig.x, cy = d.y - rig.y, t = cx * dx + cy * dy, perp2 = cx * cx + cy * cy - t * t
      if (t > 0 && perp2 < d.r * d.r && cx * cx + cy * cy > d.r * d.r) reach = Math.min(reach, Math.max(0, t - Math.sqrt(d.r * d.r - perp2)))
    }
    return reach
  }
  /** How far the light reaches along the wedge it is about to sweep. */
  const beamProf = (sim: Sim, rig: Pt, st: { a0: number; a1: number }, len: number) => Array.from({ length: BEAM_SAMPLES }, (_, i) => beamReach(sim, rig, st.a0 + ((st.a1 - st.a0) * i) / (BEAM_SAMPLES - 1), len))
  /** Does the beam's line (from the rig at angle a, reaching `reach` px) touch this spot? */
  const beamHits = (rig: Pt, a: number, reach: number, B: NonNullable<CustomMap['beam']>, x: number, y: number) =>
    segPointDist(rig.x, rig.y, rig.x + Math.cos(a) * reach, rig.y + Math.sin(a) * reach, x, y) < B.width / 2
  function beamTick(sim: Sim, dt: number) {
    const B = M().beam!, st = beamOf(sim), rig = rigOf(sim)
    if (!rig) { if (st.fired && st.phase !== 'idle') st.phase = 'idle'; if (!sim.ms.beamDown && targetsOf(sim)[B.target]?.dead) { sim.ms.beamDown = true; sim.alert('HQ', LINES.mission.beamDown, 'beam') } return }
    if (st.phase === 'idle') {
      if (sim.t < st.next) return
      const k = sim.units.filter(u => u.alive && u.side === 'khaki' && !isCargo(u) && u.squad.role !== 'ally')
      if (!k.length) { st.next = sim.t + 5; return }
      // it turns toward the nearest khaki man, and sweeps across him
      const near = k.reduce((a, b) => (Math.hypot(a.x - rig.x, a.y - rig.y) <= Math.hypot(b.x - rig.x, b.y - rig.y) ? a : b))
      const aim = Math.atan2(near.y - rig.y, near.x - rig.x), half = (B.arc * Math.PI) / 360, dir = sim.R(0, 1) < 0.5 ? -1 : 1
      st.a0 = aim - dir * half; st.a1 = aim + dir * half; st.phase = 'wind'; st.t0 = sim.t
      st.prof = beamProf(sim, rig, st, B.len)
      sim.alert('HQ', st.fired ? LINES.mission.beamCharging : LINES.mission.beamFirst, 'beam')
      if (!st.fired) sim.banner(LINES.banners.beam.title, LINES.banners.beam.text)
      st.fired = true
    } else if (st.phase === 'wind') {
      if (sim.domes.length) st.prof = beamProf(sim, rig, st, B.len) // a dome going up casts its safe shadow at once
      if (sim.t - st.t0 >= B.windup) { st.phase = 'fire'; st.t0 = sim.t }
    } else {
      const k = Math.min(1, (sim.t - st.t0) / B.sweep), a = st.a0 + (st.a1 - st.a0) * k, reach = beamReach(sim, rig, a, B.len)
      for (const u of sim.units) if (u.alive && u.side === 'khaki' && beamHits(rig, a, reach, B, u.x, u.y)) sim.damage(u, B.dps * dt, 'burn', null)
      if (k >= 1) { st.phase = 'idle'; st.next = sim.t + B.gap }
    }
  }
  function beamView(sim: Sim): BeamView | null {
    const B = M().beam; if (!B) return null
    const t = targetsOf(sim)[B.target]; if (!t) return null
    const st = beamOf(sim)
    if (t.dead) return { x: t.x, y: t.y, phase: 'dead', a: 0, a0: 0, a1: 0, k: 0, len: B.len, width: B.width, reach: 0, prof: [] }
    const k = st.phase === 'wind' ? Math.min(1, (sim.t - st.t0) / B.windup) : st.phase === 'fire' ? Math.min(1, (sim.t - st.t0) / B.sweep) : 0
    const a = st.phase === 'fire' ? st.a0 + (st.a1 - st.a0) * k : st.a0
    const reach = st.phase === 'idle' ? B.len : beamReach(sim, t, a, B.len)
    return { x: t.x, y: t.y, phase: st.phase, a, a0: st.a0, a1: st.a1, k, len: B.len, width: B.width, reach, prof: st.prof ?? [] }
  }

  // Only commendations the map makes possible: Tank buster needs bazookas (yours or an ally's) and 2+ enemy tanks,
  // Steel rain needs artillery, Big gun needs a tank of yours and a point to take.
  const goalRibbons = (m: CustomMap) => {
    const g = goalOf(m), mine = khakiKinds(m)
    const buster = (mine.some(firesRockets) || m.garrisons.some(q => q.ally && q.men.some(u => firesRockets(u.k)))) && oliveArmor(m) >= 2
    return [...(g === 'escort' ? ['convoy'] : []), ...(m.crossings.some(sapped) ? ['bridge'] : []), ...(buster ? ['buster'] : []), ...(m.powers.includes('air') ? ['bombs'] : []), ...(m.powers.includes('arty') ? ['rain'] : []),
      ...(m.points.some(p => !p.base) && mine.some(isArmor) ? ['biggun'] : []), ...(oliveSteps(m).some(st => st.who?.k === 'new' && st.who.truck) ? ['road'] : []), ...(m.garrisons.some(q => q.ally && q.cut) ? ['rescue'] : [])]
  }

  return {
    id,
    /** Mission 1 on, in the order of the list in src/data/maps.ts. */
    get number() { return 1 + list().findIndex(c => c.id === id) },
    get name() { return M().name }, get sub() { return M().sub }, get biome() { return biomeLook(M().biome).name },
    get size() { return M().size }, get mapSeed() { return M().seeds?.map ?? 3000 + this.number },
    get sectors() { return M().sectors },
    get obstacles() { return [...waterPieces(M()), ...cliffPieces(M()), ...woodPieces(M()), ...wirePieces(M().lines), ...trapPieces(M().lines), ...M().obstacles] },
    /** the river (or ravine) under a bridge, once it goes */
    crossingWater(i) { return waterPieces(M(), i) },
    onCrossingDown(sim, i) { detour(sim, i) },
    // phase-two objectives (later) aren't on the map until their moment (see tick)
    get points() { return M().points.filter(p => !p.later || p.base) },
    get anchors() { return M().anchors },
    get terrain() {
      const m = M()
      return {
        biome: m.biome, time: m.time, seed: m.seeds?.ground ?? 3000 + list().indexOf(m), wadis: [], tracks: [],
        tape: { ...m.tape, label: (goalOf(m) === 'escort' ? ut('map.startConvoy') : ut('map.startPost')).toUpperCase() },
        // the convoy's detour road is a rough track: drawn paler and thinner
        paint: { lines: m.lines.map(l => (l.pts === detourRoad(m) ? { ...l, track: true } : l)), areas: m.areas, crossings: m.crossings.map(c => ({ k: c.k, x: c.x, y: c.y, r: c.r, a: crossingAngle(m, c), ...(c.blow ? { blow: true } : {}), ...(c.stone ? { stone: true } : {}), ...(c.broken ? { broken: true } : {}), ...(sapped(c) ? { live: true } : {}) })), ...(m.props?.length ? { props: m.props } : {}) },
      }
    },
    get music() { return themeId(M().music) },
    get intel() { return M().intel },
    // fords over a ravine are a rough track down and up: no wading
    get marsh() { const m = M(); return { areas: m.areas.filter(a => a.k === 'marsh').map(a => a.pts), fords: m.crossings.filter(c => c.k === 'ford' && crossingOn(m, c).line?.k !== 'ravine') } },
    get woods() { return woodsOf(M()) },
    get highGround() { const m = M(); return { hills: m.areas.filter(a => a.k === 'hill' && a.pts.length > 2).map(a => a.pts), cliffs: m.lines.filter(l => l.k === 'cliff').map(l => l.pts), cuts: hillCuts(m) } },
    get phoneCamera() { const m = M(); return m.anchors.rally ?? { x: m.size.w / 2, y: m.size.h / 2 } },
    get powers() { return M().powers },
    get standardPowers() { return M().standardPowers },
    get specials() { return M().specials },
    get roster() { return M().roster },
    get reserves() { return M().reserves },
    get medals() { return M().medals },
    get tier() { return M().tier },
    get ribbons() { return goalRibbons(M()) },
    briefing: {
      get short() { const m = M(); return `<h2>${esc(m.name)}</h2>${briefHtml(m.briefing.intro)}` },
      get tip() { return M().briefing.tip },
      get intro() { const m = M(); return `<h2>${esc(m.name)}</h2>${briefHtml(m.briefing.intro)}` },
      get rules() {
        const m = M(), g = goalOf(m), out: string[] = []
        if (g === 'hold') out.push(plainWaves(m) ? `Take ${words(m.points.filter(p => !p.base).length, 'objective')}, then hold them until ${words(forceCount(m), 'enemy wave')} ${forceCount(m) === 1 ? 'is' : 'are'} beaten.` : `Take ${words(m.points.filter(p => !p.base).length, 'objective')}, then hold them until enemy counter-attacks are beaten.`)
        if (g === 'escort') {
          out.push(`Get at least ${words(m.goal.need, 'truck')} of ${m.goal.trucks} to the end of the road. They only roll with a squad beside them and no enemy in sight. Hold your finger on a truck to escort it.`)
          out.push('The lead truck is a command post: fresh squads can join the convoy on the road.')
        }
        if (g === 'destroy' && m.beam) out.push(`The lens on the ${esc(m.goal.targets[m.beam.target]?.name ?? 'rig')} burns a line across the field every ${m.beam.gap + m.beam.windup + m.beam.sweep} seconds or so. It glows and shows its wedge first: get out of it. Wreck the rig and the light goes out.`)
        if (g === 'destroy') out.push(`Blow up ${words(m.goal.targets.length, 'target')}: shell them, or get men onto one with no enemy close by and they set a charge (${STATS.targets.charge} seconds).`)
        if (g === 'survive') out.push(`Hold out for ${mmss(m.goal.survive)}.`)
        if (m.points.some(p => p.base)) out.push('If the enemy takes your start area, you lose.')
        out.push('Reserves: every squad that arrives uses some. Run out with nobody left and the mission is lost.')
        for (const p of m.points) {
          if (p.reveal) out.push(`Taking the ${esc(p.name)} reads the enemy radio net: every enemy soldier shows for ${p.reveal} seconds.`)
          if (p.shelled) out.push(`Enemy mortars are zeroed on the ${esc(p.name)}: spread out once you take it.`)
          if (p.later && !p.base && g === 'hold') out.push(`Hold every objective for ${mmss(p.later)} and a new one shows up: the ${esc(p.name)}. Take that too.`)
        }
        if (m.obstacles.some(o => o.k === 'mines' && o.secret)) out.push('The enemy doesn\'t know where our own mines are. They walk straight in.')
        if (m.crossings.some(c => c.k === 'bridge' && c.blow) && oliveSteps(m).some(st => st.who?.k === 'new' && waveArmor(forceMen(st.who)).length > 0)) out.push('The enemy can only come the ways that are open. Blow the bridges and their armor stays on the far side.')
        if (oliveSteps(m).some(st => st.who?.k === 'new' && st.who.truck)) out.push('Some waves ride in on trucks from the north. Wreck the trucks before they unload.')
        for (const c of m.crossings.filter(sapped)) out.push(`Enemy sappers will try to blow the bridge in ${sectorWord(c)}. Defend it${g === 'escort' && detourRoad(m) ? ', or the convoy takes the long way round' : ''}. Heavy shelling can bring it down too.`)
        if (m.barrage != null) out.push(`Enemy mortars range on ${g === 'escort' ? 'the convoy' : 'what you hold'} every minute and a half or so.`)
        if (g === 'escort' && m.goal.tankAt != null) out.push('Late on, an enemy tank comes for the convoy. Get bazookas up front.')
        const rivers = m.lines.some(l => l.k === 'river') || m.areas.some(a => a.k === 'water'), ravines = m.lines.some(l => l.k === 'ravine')
        if (rivers || ravines) out.push(`${rivers && ravines ? 'Deep water and ravines stop' : rivers ? 'Deep water stops' : 'Ravines stop'} everyone. Cross at the fords and bridges.${rivers ? ' Wading a ford is slow, and you are easier to hit.' : ''}`)
        if (woodsOf(m).length) out.push('Nobody gets through thick woods, or sees what is behind them. Go round.')
        if (m.lines.some(l => l.k === 'cliff')) out.push('Nobody climbs the cliffs. Go round them; you can still shoot over.')
        if (m.lines.some(l => l.k === 'cliff') || m.areas.some(a => a.k === 'hill')) out.push('Men and tanks on a hill or a clifftop see and shoot further, and aim better. So does the enemy.')
        if (m.lines.some(l => l.k === 'wire')) out.push('Men can\'t get through barbed wire. Drive a tank or truck over it to flatten a gap, or send engineers to cut one.')
        if (m.lines.some(l => l.k === 'traps')) out.push(`Tanks and trucks can't get through tank traps${g === 'escort' ? ', and the convoy stops at them' : ''}. Men walk through. Send engineers to blow a gap.`)
        if (m.areas.some(a => a.k === 'marsh')) out.push('Marsh bogs men down and nearly stops tanks, and makes both easier to hit. Roads across it are fine.')
        const blows = m.crossings.some(c => c.k === 'bridge' && c.blow) || m.obstacles.some(o => o.k === 'bld' && o.blow)
        const fixes = m.crossings.some(c => c.k === 'bridge' && c.broken) || m.obstacles.some(o => o.k === 'gate')
        if (blows || fixes || m.obstacles.some(o => o.k === 'mines')) out.push(`Engineers can ${[blows ? 'blow up marked bridges and buildings' : '', m.obstacles.some(o => o.k === 'gate') ? 'open gates' : '', m.crossings.some(c => c.k === 'bridge' && c.broken) ? 'rebuild broken bridges' : '', m.obstacles.some(o => o.k === 'mines') ? 'clear minefields' : ''].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' and $1')}: pick them, then hold on it (right-click on a laptop). They only carry pistols.`)
        if (m.obstacles.some(o => o.k === 'mines')) out.push('Minefields blow up anyone who walks in, either side.')
        if (m.obstacles.some(o => o.k === 'pill')) out.push('Enemy pillboxes: the gun in the slit tells you what to send. A tank for a machine gun; pin bazookas with MGs and rush them. Flamers burn out either.')
        if (m.obstacles.some(o => o.k === 'pill' && o.slit)) out.push('Some pillboxes only fire out of the gun slit in their front wall. Come at them from behind or the side.')
        if (m.obstacles.some(o => o.k === 'flak')) out.push('Enemy flak: planes, drops and gunships inside its red circle may be shot down. Artillery still works. Shell it, or kill the crew.')
        if (m.obstacles.some(o => o.k === 'bld' && o.enter)) out.push('Some buildings can be entered: men inside are hard to hit and shoot out of the windows. Flamers and tank shells clear them out.')
        if (m.garrisons.some(q => q.ally)) out.push(`Blue-gray squads are friendly units. They fight on their own; you can't give them orders.${m.garrisons.some(q => q.ally && q.cut) ? ' Get your men to a cut-off squad (red tag) to free it.' : ''}${m.garrisons.some(q => q.ally && !q.cut && q.every) ? ' Some keep coming, a fresh squad after each one.' : ''}`)
        if (m.garrisons.some(q => q.ally && q.men.some(x => behaviourOfKind(x.k).callsAs === 'bazooka'))) out.push('Friendly bazookas go after enemy tanks, wherever they are, once they\'re free. With the tanks gone, they pull out.')
        return out
      },
    },
    setup(sim) {
      const m = M(), ms = sim.ms, S = sim.script, g = goalOf(m)
      ms.wave = 0; ms.waveSquads = []; ms.goalSquads = []; ms.stepSquads = []; ms.went = []; ms.timedN = 0; ms.ordered = new Set<number>()
      const roads = m.lines.filter(l => l.k === 'road')
      for (const r of roads) sim.world.paveRoads([r.pts], r.w / 2 + 4)
      ms.placed = garrisons(sim, m.garrisons); allies(sim, m.garrisons)
      ms.later = m.points.filter(p => p.later && !p.base).map(p => ({ p, held: 0 }))
      if (g === 'escort') {
        const R = escortRoad(m)!, end = R[R.length - 1]
        const dest = objectives(sim).sort((a, b) => Math.hypot(a.x - end.x, a.y - end.y) - Math.hypot(b.x - end.x, b.y - end.y))[0]
        const n = Math.max(1, m.goal.trucks), park = Array.from({ length: n }, (_, i) => ({ x: end.x - 20 + (i % 2) * 40, y: end.y - 16 + Math.floor(i / 2) * 32 }))
        ms.convoy = new Convoy(sim, route(R), n, dest?.id ?? '', park, Math.min(40, polyLen(R) / 4), m.goal.speed ?? STATS.convoy.speed)
        const D = detourRoad(m); if (D) ms.detour = route(D, STATS.convoy.trackSpeed)
        S.every(12, () => {
          const l = convoyOf(sim)?.lead(); if (!l) return
          for (const sq of hunters(sim)) { const al = sim.aliveOf(sq); if (al.length && Math.hypot(al[0].x - l.x, al[0].y - l.y) > 260) sim.issue(sq, 'attack', l.x, l.y, true) }
        })
        // late on, an enemy tank comes for the convoy
        const T = m.goal.tankAt
        if (T != null) S.when(() => (convoyOf(sim)?.progress() ?? 0) >= T, () => {
          const a = m.entries[m.goal.tankFrom ?? 0] ?? m.entries[0] ?? { x: sim.W / 2, y: 15 }, cv = convoyOf(sim)!, l = cv.lead()
          const sq = sim.makeSquad('olive', 'olive', 'Olive armor', 'X', [sim.world.openPoint(a.x, a.y)], ['tank'], { ai: 'assault' })
          ms.goalSquads.push(sq); if (l) sim.issue(sq, 'attack', l.x, l.y, true)
          sim.banner(LINES.banners.convoyArmor.title, LINES.banners.convoyArmor.text)
        }, 'olive armor')
      }
      if (g === 'destroy') ms.targets = m.goal.targets.map(t => ({ ...t, hp: STATS.targets.hp, charge: 0, dead: false, warned: false }))
      // olive steps that go at a set time run on one clock, in time order; the rest wait for their moment (tick)
      const T = timed()
      if (T.length) S.every(timeGap, () => { const q = timed()[ms.timedN++]; if (q) go(sim, q.i) }, { from: timeOf(T[0]), until: () => ms.timedN >= timed().length || stopped(sim), name: 'wave' })
      // objectives that matter when khaki takes them
      for (const p of m.points) {
        if (p.reveal) S.onCapture(p.id, 'khaki', () => { sim.revealUntil = sim.t + p.reveal!; sim.radio('HQ', line(LINES.mission.reveal, { secs: p.reveal! }), { kind: 'good' }) }, `${p.id} reveal`)
        if (p.shelled) S.onCapture(p.id, 'khaki', () => {
          sim.banner(line(LINES.banners.mortarsOn.title, { place: p.name }), line(LINES.banners.mortarsOn.text, { place: p.name })); sim.alert('HQ', line(LINES.mission.mortarsOn, { place: p.name }), 'mortars')
          S.after(sim.t + 4, () => { const q = sim.point(p.id); shell(sim, q, 5, 1.6, 1.8, 90, 80) }, `${p.id} mortars`)
        }, `${p.id} captured`)
      }
      // olive mortars walk onto the convoy (or what khaki holds) every minute and a half or so
      if (m.barrage != null) S.every(() => sim.R(80, 110), () => {
        const cv = convoyOf(sim)
        if (cv) { const l = cv.lead(); if (!l || cv.why === 'arrived') return 'stop'; shell(sim, l, 4, 4, 1.6, 90, 80); sim.alert('HQ', LINES.mission.mortarsConvoy, 'mortars'); return }
        if (!sim.points.some(p => !p.base && p.owner === 'khaki')) return
        shell(sim, sim.waveTarget(), 4, 4, 1.6, 90, 80); sim.alert('HQ', LINES.mission.mortars, 'mortars')
      }, { from: m.barrage, name: 'mortars' })
      // bridges olive sappers come for
      ms.spans = m.crossings.map((c, i) => ({ c, i })).filter(q => sapped(q.c)).map(({ c, i }) => ({ i, x: c.x, y: c.y, hp: STATS.bridge.hp, charge: 0, blown: false, warned: false, hurtSaid: false }))
      for (const s of spansOf(sim)) {
        const c = m.crossings[s.i]
        for (const at of c.sappers!.at) S.after(at, () => {
          if (s.blown) return
          const e = m.entries[c.sappers!.from] ?? m.entries[0] ?? { x: sim.W - 20, y: s.y }
          const sq = sim.makeSquad('olive', 'olive', 'Sappers', 'X', [0, 1, 2].map(i => sim.world.openPoint(e.x + (e.x > sim.W / 2 ? -1 : 1) * i * 14, e.y + i * 12)), ['rifle', 'rifle', 'rifle'], { ai: 'assault' })
          ms.sappers = [...(ms.sappers ?? []), sq]
          sim.issue(sq, 'attack', s.x + 20, s.y + 10, true)
          sim.alert('HQ', line(LINES.mission.sappersMoving, { s: sectorName(sim.sectorOf(s)) }), 'bridge')
        }, 'sappers')
      }
    },
    tick(sim, dt) {
      if (!stopped(sim)) steps().forEach((st, i) => { if (sim.ms.went[i] == null && st.when.k !== 'time' && !early(sim, st) && met(sim, st.when)) go(sim, i) })
      // olive tanks still to come: a fresh force with tanks that hasn't gone yet
      if ((sim.ms.allyT = (sim.ms.allyT ?? 0) - dt) <= 0) { sim.ms.allyT = 0.5; alliesTick(sim, () => steps().some((st, i) => sim.ms.went[i] == null && st.who?.k === 'new' && waveArmor(forceMen(st.who)).length > 0)) }
      const cv = convoyOf(sim); if (cv) { cv.tick(dt); cv.settle() }
      if (sim.ms.targets) targetsTick(sim, dt)
      if (M().beam && sim.ms.targets) beamTick(sim, dt)
      if (M().great) greatTick(sim, M().great!, dt)
      if (sim.ms.spans?.length) spansTick(sim, dt)
      if (sim.ms.later?.length) laterTick(sim, dt)
    },
    checkEnd(sim) {
      const m = M(), g = goalOf(m), b = base(sim)
      if (b && b.owner === 'olive') return 'lose'
      const quiet = (pts: Pt[]) => !sim.units.some(s => s.alive && s.side === 'olive' && pts.some(p => Math.hypot(s.x - p.x, s.y - p.y) < 230))
      if (g === 'hold') {
        const obj = objectives(sim)
        if (!laterOf(sim).length && obj.every(p => p.owner === 'khaki') && oliveDone(sim) && quiet(obj)) return 'win'
      } else if (g === 'escort') {
        const cv = convoyOf(sim)!, alive = cv.alive().length, need = Math.min(m.goal.need, m.goal.trucks), arrived = cv.arrived()
        if (alive < need) return 'lose'
        const R = escortRoad(m)!
        if (arrived >= need && arrived === alive && quiet([R[R.length - 1]])) return 'win'
      } else if (g === 'destroy') {
        if (targetsOf(sim).every(t => t.dead)) return 'win'
      } else if (sim.t >= m.goal.survive) return 'win'
      return null
    },
    extraPosts(sim) {
      const out: { id: string; name: string; x: number; y: number }[] = []
      const cv = convoyOf(sim), l = cv?.lead()
      if (l && cv!.why !== 'arrived') out.push({ id: 'convoy', name: ut('map.convoyPost'), x: l.x, y: l.y + 22 })
      // with no khaki base, the rally point stays a command post until every objective is khaki
      if (cv && !base(sim) && objectives(sim).some(p => p.owner !== 'khaki')) { const r = sim.mission.anchors.rally; if (r) out.push({ id: 'rally', name: ut('map.rallyPost'), x: r.x, y: r.y }) }
      return out
    },
    onBlast(sim, x, y, r, dmg, side) {
      for (const t of targetsOf(sim)) {
        if (t.dead) continue
        const d = Math.hypot(x - t.x, y - t.y)
        if (d >= r + 20) continue
        t.hp -= dmg * (1 - d / (r + 30)) + 10
        if (t.hp <= 0) blowTarget(sim, t)
      }
      for (const s of spansOf(sim)) {
        if (s.blown) continue
        const d = Math.hypot(x - s.x, y - s.y)
        if (d >= r + 30) continue
        s.hp -= dmg * (1 - Math.min(d, r + 30) / (r + 44)) + 10
        if (s.hp <= 0) blowSpan(sim, s, side)
        else if (!s.hurtSaid) { s.hurtSaid = true; sim.alert('HQ', LINES.mission.bridgeHits, 'bridge') }
      }
    },
    onCargoLost(sim) {
      const m = M(), left = convoyOf(sim)!.alive().length
      sim.radio('HQ', left >= m.goal.need ? line(LINES.mission.convoyTruckDown, { n: left, need: m.goal.need }) : LINES.mission.convoyFinished, { kind: 'loss' })
    },
    bridges(sim) {
      const m = M()
      return spansOf(sim).map(s => ({ ...bridgeEnds(m, s), hp: s.hp, maxHp: STATS.bridge.hp, blown: s.blown, charge: s.charge / STATS.bridge.charge }))
    },
    missionRibbons(sim, win) {
      const m = M(), cv = convoyOf(sim), out: { id: string; name: string; on: boolean; how: string }[] = []
      if (cv) out.push({ id: 'convoy', name: ut('report.convoyName'), on: win && cv.arrived() === m.goal.trucks, how: ut('report.convoyHow') })
      if (spansOf(sim).length) out.push({ id: 'bridge', name: ut('report.bridgeName'), on: win && spansOf(sim).every(s => !s.blown), how: ut('report.bridgeHow') })
      return out
    },
    sectorSpots(sim) { return targetsOf(sim).filter(t => !t.dead) },
    targets(sim) { const rig = M().beam?.target; return targetsOf(sim).map((t, i) => ({ name: t.name, x: t.x, y: t.y, hp: t.hp, maxHp: STATS.targets.hp, charge: t.charge / STATS.targets.charge, dead: t.dead, state: t.state ?? 'idle', ...(M().goal.look ? { look: M().goal.look } : {}), ...(i === rig ? { rig: true } : {}) })) },
    beam(sim) { return sim.ms.targets ? beamView(sim) : null },
    great(sim) { const G = M().great; return G ? greatView(sim, G) : null },
    hud(sim): Chip[] {
      const m = M(), g = goalOf(m), chips: Chip[] = []
      for (const p of sim.points) {
        const contested = p.k > 0 && p.o > 0
        if (p.base && !contested && p.owner === 'khaki') continue
        const state = contested ? 'contested' : p.owner === 'khaki' ? 'ours' : p.owner === 'olive' ? 'enemy' : 'neutral'
        const word = { ours: ut('chips.ours'), enemy: ut('chips.enemy'), neutral: ut('chips.neutral'), contested: ut('chips.contested') }[state]
        chips.push({ text: ut('chips.point', { name: p.name, state: word }), point: { name: p.name, ours: state === 'ours' }, own: contested || (p.base && p.owner !== 'khaki') ? 'alert' : p.owner === 'neutral' ? '' : p.owner })
      }
      const nx2 = laterOf(sim)[0]
      if (nx2) {
        const held = objectives(sim).every(p => p.owner === 'khaki'), left = Math.max(0, nx2.p.later! - nx2.held)
        chips.push(held ? { text: ut('chips.holdAll', { t: mmss(left) }), own: 'khaki' } : { text: ut('chips.takeAll'), own: '' })
      }
      if (g === 'escort') {
        const cv = convoyOf(sim)!, al = cv.alive().length, ar = cv.arrived(), pc = Math.round(100 * cv.progress()), total = m.goal.trucks
        chips.push({ text: ar ? ut('chips.trucksIn', { n: al, total, done: ar }) : ut('chips.trucks', { n: al, total }), own: al <= m.goal.need ? 'alert' : 'khaki' })
        const state = cv.why === 'arrived' ? ut('chips.delivered') : cv.why ? ut('chips.halted') : ut('chips.moving')
        chips.push({ text: ut('chips.convoy', { state, n: pc }), own: cv.why === 'contact' ? 'alert' : '' })
      }
      if (spansOf(sim).some(s => s.blown)) chips.push({ text: ut('chips.bridgeBlown'), own: 'alert' })
      if (g === 'destroy') { const T = targetsOf(sim), left = T.filter(t => !t.dead).length; chips.push({ text: m.goal.words ? line(m.goal.words.chip, { n: left, total: T.length }) : ut('chips.targets', { n: left, total: T.length }), own: left ? 'olive' : 'khaki' }) }
      if (g === 'survive') { const left = Math.max(0, m.goal.survive - sim.t); chips.push({ text: ut('chips.holdOut', { t: mmss(left) }), own: left < 30 ? 'khaki' : '' }) }
      if (forceCount(m) && g !== 'survive') {
        const next = nextClock(sim)
        if (!Number.isFinite(next)) {
          const left = stillComing(sim)
          chips.push(g === 'hold' && left ? { text: plainWaves(m) ? ut('chips.finalWave', { n: left }) : ut('chips.enemyLeft', { n: left }), own: 'alert' } : { text: plainWaves(m) ? ut('chips.wavesIn') : ut('chips.quiet'), own: '' })
        } else {
          const nx = Math.max(0, Math.ceil(next - sim.t))
          chips.push({ text: plainWaves(m) ? ut('chips.nextWave', { n: sim.ms.wave + 1, total: forceCount(m), secs: nx }) : ut('chips.nextMove', { secs: nx }), own: nx <= 10 ? 'alert' : '' })
        }
      }
      return chips
    },
    endText(sim, result) {
      const m = M(), g = goalOf(m)
      if (result === 'win') return g === 'escort' ? { title: ut('report.escortWon'), text: ut('report.escortWonText', { n: convoyOf(sim)!.arrived(), total: m.goal.trucks }) }
        : g === 'destroy' ? { title: m.goal.words?.won ?? ut('report.destroyWon'), text: m.goal.words?.wonText ?? ut('report.destroyWonText') }
        : g === 'survive' ? { title: ut('report.surviveWon'), text: ut('report.surviveWonText', { t: mmss(m.goal.survive) }) }
        : { title: ut('report.holdWon'), text: forceCount(m) ? ut('report.holdWonText') : ut('report.holdWonQuiet') }
      if (base(sim)?.owner === 'olive') return { title: ut('report.baseLost'), text: ut('report.baseLostText') }
      if (g === 'escort' && convoyOf(sim)!.alive().length < Math.min(m.goal.need, m.goal.trucks)) return { title: ut('report.convoyLost'), text: ut('report.convoyLostText') }
      // the only other way to lose: no squads left and no reserves to send more (Sim.outOfReserves)
      return { title: ut('report.reservesLost'), text: ut('report.reservesLostText') }
    },
  }
}
