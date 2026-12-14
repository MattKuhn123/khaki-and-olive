// Skirmish: a random battle on a map made on the spot, outside the campaign.
// A battle code like DUNE-4817 names one map: the word is the ground (DUNE desert, PEAK alpine,
// MIRE swamp, BRICK town), the number picks everything else. The same code always makes the same
// map, so a code can be played again or passed on. The map is an ordinary map-lab map (CustomMap),
// so it plays by every rule the campaign maps do; customMission runs it.
//
// The maker follows Matt's map rules (2026-12-14): big maps (2400 x 1600); khaki starts at an edge or a
// corner, sometimes mid-map on Hold and Survive; no river, cliff or wire runs right across the map;
// some ways lead into dead ends; Hold maps have a second phase (a main objective shows up once the
// outer ones are held); olive hits back when khaki takes ground instead of sitting still; tank traps
// make funnels; khaki's own secret mines olive walks into; optional cut-off friends to rescue;
// causeways over marsh; towns that want flamers.
//
// Whether a code is winnable is measured by the bots ahead of time (scripts/skirmish-check.ts):
// the Random button only deals codes in src/data/skirmish-codes.ts.
import type { Biome, CustomMap, GarrisonSpec, ManSpec, OliveStep, PaintArea, PaintLine, Crossing, TargetSpec } from '../data/maps'
import type { PowerId } from '../data/stats'
import type { ObstacleSpec, PointSpec } from './types'
import type { Tier } from '../sim/difficulty'
import { dist, mulberry32, segPointDist, type Pt } from '../sim/geom'
import { gridFor, sectorAt } from '../sim/sectors'
import { Sim } from '../sim/sim'
import { customMission } from './custom'

export type SkirmishGoal = 'hold' | 'destroy' | 'escort' | 'survive'
export const SK_BIOMES: Biome[] = ['desert', 'alpine', 'swamp', 'urban']
export const SK_GOALS: SkirmishGoal[] = ['hold', 'destroy', 'escort', 'survive']
export const SK_TIERS: Tier[] = ['easy', 'medium', 'hard']
/** The word at the front of a battle code, for each ground. */
export const CODE_WORD: Record<Biome, string> = { desert: 'DUNE', alpine: 'PEAK', swamp: 'MIRE', urban: 'BRICK' }
/** Codes run 0000 to 9999 on each ground. */
export const CODE_RANGE = 10000

const W = 2400, H = 1600
const SECTORS = { xs: [400, 800, 1200, 1600, 2000], ys: [400, 800, 1200] }
const GRID = gridFor(W, H, SECTORS)

/** One battle: its ground and number. */
export interface SkCode { biome: Biome; n: number }
export const codeText = (c: SkCode) => `${CODE_WORD[c.biome]}-${String(c.n).padStart(4, '0')}`
/** Read a typed code ("dune 4817", "DUNE-4817", "Dune4817"); null if it isn't one. */
export function parseCode(s: string): SkCode | null {
  const m = /^\s*([a-z]+)[\s\-_#]*(\d{1,4})\s*$/i.exec(s)
  if (!m) return null
  const biome = SK_BIOMES.find(b => CODE_WORD[b] === m[1].toUpperCase())
  return biome ? { biome, n: +m[2] } : null
}
/** A battle's id in the game (progress is never kept under it). */
export const skirmishId = (c: SkCode) => `sk-${codeText(c).toLowerCase()}`
export const isSkirmishId = (id: string) => id.startsWith('sk-')
export const codeOfId = (id: string) => parseCode(id.replace(/^sk-/, ''))

const hash = (...ns: number[]) => ns.reduce((h, n) => Math.imul(h ^ (n | 0), 0x9e3779b1) ^ (h >>> 15), 0x1234567) >>> 0
const biomeNo = (b: Biome) => SK_BIOMES.indexOf(b)

/** What kind of battle a code is: its goal and how hard it's meant to be (both from the number). */
export function codeTraits(c: SkCode): { goal: SkirmishGoal; tier: Tier } {
  const r = mulberry32(hash(biomeNo(c.biome), c.n, 7))
  const g = r(), t = r()
  return { goal: g < 0.32 ? 'hold' : g < 0.6 ? 'destroy' : g < 0.78 ? 'escort' : 'survive', tier: t < 0.3 ? 'easy' : t < 0.72 ? 'medium' : 'hard' }
}

// ---------------- small helpers ----------------
type Rng = () => number
const rr = (r: Rng, a: number, b: number) => a + (b - a) * r()
const ri = (r: Rng, a: number, b: number) => Math.floor(rr(r, a, b + 1))
const pick = <T>(r: Rng, a: readonly T[]): T => a[Math.floor(r() * a.length)]
const shuffle = <T>(r: Rng, a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
const rd = (p: Pt): Pt => ({ x: Math.round(p.x), y: Math.round(p.y) })
const inMap = (p: Pt, m = 0) => p.x >= m && p.x <= W - m && p.y >= m && p.y <= H - m
const clampIn = (p: Pt, m: number): Pt => ({ x: Math.max(m, Math.min(W - m, p.x)), y: Math.max(m, Math.min(H - m, p.y)) })
const lerp = (a: Pt, b: Pt, t: number): Pt => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
const unit = (a: Pt, b: Pt) => { const d = dist(a, b) || 1; return { x: (b.x - a.x) / d, y: (b.y - a.y) / d } }
/** distance from p to a polyline */
function lineDist(pts: Pt[], p: Pt) {
  let d = Infinity
  for (let i = 1; i < pts.length; i++) d = Math.min(d, segPointDist(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y, p.x, p.y))
  return d
}
/** points every `step` px along a polyline */
function sample(pts: Pt[], step = 30): Pt[] {
  const out: Pt[] = [pts[0]]
  for (let i = 1; i < pts.length; i++) { const n = Math.max(1, Math.ceil(dist(pts[i - 1], pts[i]) / step)); for (let k = 1; k <= n; k++) out.push(lerp(pts[i - 1], pts[i], k / n)) }
  return out
}
const polyLen = (pts: Pt[]) => pts.slice(1).reduce((s, p, i) => s + dist(pts[i], p), 0)
/** where two segments cross (null if they don't) */
function segX(a: Pt, b: Pt, c: Pt, d: Pt): Pt | null {
  const r = { x: b.x - a.x, y: b.y - a.y }, s = { x: d.x - c.x, y: d.y - c.y }, den = r.x * s.y - r.y * s.x
  if (Math.abs(den) < 1e-9) return null
  const t = ((c.x - a.x) * s.y - (c.y - a.y) * s.x) / den, u = ((c.x - a.x) * r.y - (c.y - a.y) * r.x) / den
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? { x: a.x + t * r.x, y: a.y + t * r.y } : null
}
function crossings(p: Pt[], q: Pt[]): Pt[] {
  const out: Pt[] = []
  for (let i = 1; i < p.length; i++) for (let j = 1; j < q.length; j++) { const x = segX(p[i - 1], p[i], q[j - 1], q[j]); if (x) out.push(x) }
  return out
}
/** a lumpy round outline */
function blob(r: Rng, c: Pt, rx: number, ry: number, n = 9): Pt[] {
  const a0 = r() * Math.PI * 2
  return Array.from({ length: n }, (_, k) => { const a = a0 + (k / n) * Math.PI * 2, f = rr(r, 0.78, 1.12); return rd({ x: c.x + Math.cos(a) * rx * f, y: c.y + Math.sin(a) * ry * f }) })
}
function inPoly(pts: Pt[], p: Pt) {
  let inside = false
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j]
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside
  }
  return inside
}
/** a wandering line from a toward b, through `n` bends, swinging up to `wig` px to the sides */
function wander(r: Rng, a: Pt, b: Pt, n: number, wig: number): Pt[] {
  const u = unit(a, b), side = { x: -u.y, y: u.x }, out = [a]
  for (let k = 1; k < n; k++) { const p = lerp(a, b, k / n), o = rr(r, -wig, wig); out.push(clampIn({ x: p.x + side.x * o, y: p.y + side.y * o }, 40)) }
  out.push(b)
  return out.map(rd)
}
const secOf = (p: Pt) => sectorAt(GRID, p)

// ---------------- names and words ----------------
const OP_NAMES = ['Anvil', 'Bramble', 'Cinder', 'Dagger', 'Ember', 'Falcon', 'Gauntlet', 'Hammer', 'Ironside', 'Jackal', 'Keystone', 'Longbow', 'Mallet', 'Nightjar', 'Outrider', 'Pickaxe', 'Quarry', 'Rampart', 'Sabre', 'Tinderbox', 'Undercut', 'Vanguard', 'Wildfire', 'Yardarm', 'Zephyr', 'Badger', 'Corkscrew', 'Driftwood', 'Flintlock', 'Grapple', 'Hatchway', 'Kettle', 'Lockjaw', 'Marlin', 'Piston', 'Rattler', 'Sandpiper', 'Thresher', 'Wrecker', 'Buckshot']
const PLACE: Record<Biome, string[]> = {
  desert: ['Dune pass', 'Salt flats', 'Oasis road', 'Dry wells', 'Red mesa'],
  alpine: ['High pass', 'Pine ridge', 'Snow col', 'Glacier road', 'Timber line'],
  swamp: ['Bayou', 'Reed flats', 'Delta', 'Cypress bend', 'Mud banks'],
  urban: ['Old town', 'Rail yard', 'Market quarter', 'Mill district', 'Canal side'],
}
const POINT_NAMES: Record<Biome, string[]> = {
  desert: ['Well', 'Radio Mast', 'Pump House', 'Old Fort', 'Water Tower', 'Signal Hill', 'Caravanserai'],
  alpine: ['Lodge', 'Relay Station', 'Sawmill', 'Chapel', 'Lookout', 'Cable Hut', 'Pass Fort'],
  swamp: ['Boathouse', 'Pump Station', 'Fish Market', 'Stilt Village', 'Radio Shack', 'Ferry Post', 'Lock House'],
  urban: ['Town Hall', 'Station', 'Market', 'Church', 'Post Office', 'Brewery', 'Telephone Exchange'],
}
const TARGET_NAMES = ['Fuel dump', 'Ammo dump', 'Radar van', 'Field guns', 'Supply depot', 'Radio truck', 'Bridge charges', 'Rocket rack']
const BASE_NAMES = ['Jump-off', 'Start line', 'Forward camp', 'Command post', 'Assembly area']

// ---------------- the map maker ----------------
/** The whole map for a code. Always the same map for the same code. */
export function skirmishMap(c: SkCode): CustomMap {
  const { goal, tier } = codeTraits(c)
  for (let attempt = 0; attempt < 60; attempt++) {
    const m = makeMap(c, goal, tier, mulberry32(hash(biomeNo(c.biome), c.n, attempt, 99)))
    if (m && !layoutProblems(m).length && !reachProblems(m).length) return m
  }
  // 60 tries without a sound layout: a plain open map that always works
  return makeMap(c, goal, tier, mulberry32(hash(biomeNo(c.biome), c.n, 12345)), true)!
}

interface Keep { p: Pt; r: number }

function makeMap(c: SkCode, goal: SkirmishGoal, tier: Tier, r: Rng, plain = false): CustomMap | null {
  const biome = c.biome, hard = tier === 'hard', easy = tier === 'easy'
  const S = easy ? 0.75 : hard ? 1.25 : 1 // how much olive brings
  const keep: Keep[] = [] // spots the ground must leave clear (start, objectives, targets)
  const lines: PaintLine[] = [], areas: PaintArea[] = [], xings: Crossing[] = [], obstacles: ObstacleSpec[] = []
  const garrisons: GarrisonSpec[] = [], points: PointSpec[] = []
  const roads: Pt[][] = []
  const names = shuffle(r, POINT_NAMES[biome].slice())
  let keyN = 0
  const nextKey = () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[keyN++ % 24]

  // ---- where khaki starts
  const midOk = goal === 'survive' ? 0.5 : goal === 'hold' ? 0.25 : 0
  const startKind = r() < midOk ? 'mid' : r() < 0.3 ? 'corner' : 'edge'
  let base: Pt
  if (startKind === 'mid') base = { x: rr(r, 950, 1450), y: rr(r, 650, 950) }
  else if (startKind === 'corner') base = { x: r() < 0.5 ? 230 : W - 230, y: r() < 0.5 ? 210 : H - 210 }
  else {
    const side = ri(r, 0, 3)
    base = side === 0 ? { x: 180, y: rr(r, 420, 1180) } : side === 1 ? { x: W - 180, y: rr(r, 420, 1180) } : side === 2 ? { x: rr(r, 500, 1900), y: 170 } : { x: rr(r, 500, 1900), y: H - 170 }
  }
  base = rd(base)
  keep.push({ p: base, r: 260 })
  /** the far side of the map from the start (its middle for a mid start) */
  const far: Pt = startKind === 'mid' ? { x: W / 2, y: H / 2 } : { x: W - base.x, y: H - base.y }

  // ---- olive's entries: map edges far from the start, spread apart
  const edgeSpot = (): Pt => { const e = ri(r, 0, 3); return e === 0 ? { x: 15, y: rr(r, 150, H - 150) } : e === 1 ? { x: W - 15, y: rr(r, 150, H - 150) } : e === 2 ? { x: rr(r, 150, W - 150), y: 15 } : { x: rr(r, 150, W - 150), y: H - 15 } }
  const entries: Pt[] = []
  const minEntry = startKind === 'mid' ? 900 : 1350
  for (let k = 0; k < 400 && entries.length < 3; k++) { const e = rd(edgeSpot()); if (dist(e, base) >= minEntry && entries.every(q => dist(q, e) >= 600)) entries.push(e) }
  if (entries.length < 2) return null
  // a flank entry, nearer the start: olive can come round the side
  let flank = -1
  if (!easy) for (let k = 0; k < 200; k++) { const e = rd(edgeSpot()); const d = dist(e, base); if (d >= 850 && d < minEntry && entries.every(q => dist(q, e) >= 450)) { entries.push(e); flank = entries.length - 1; break } }

  // ---- what to take, hold or blow up
  const spot = (minD: number, maxD: number, apart: Pt[], gap: number, margin = 260): Pt | null => {
    for (let k = 0; k < 300; k++) {
      const p = rd({ x: rr(r, margin, W - margin), y: rr(r, margin - 40, H - margin + 40) })
      const d = dist(p, base)
      if (d >= minD && d <= maxD && apart.every(q => dist(q, p) >= gap) && entries.every(e => dist(e, p) >= 380)) return p
    }
    return null
  }
  const objs: Pt[] = [] // olive-held objectives (hold), the convoy's end (escort)
  let main: Pt | null = null // the phase-two objective (hold) or the main target cluster (destroy)
  const targets: TargetSpec[] = []
  let escort: Pt[] | null = null
  if (goal === 'hold') {
    const mid = startKind === 'mid'
    main = spot(mid ? 750 : 1350, 2600, [], 0)
    if (!main) return null
    const nOuter = hard && r() < 0.5 ? 3 : 2
    for (let k = 0; k < nOuter; k++) { const p = spot(mid ? 380 : 650, mid ? 800 : dist(base, main) - 250, [main, ...objs], 480); if (!p) return null; objs.push(p) }
  } else if (goal === 'destroy') {
    // three targets, each in its own place on olive's side, far apart
    main = spot(startKind === 'mid' ? 850 : 1450, 2600, [], 0)
    if (!main) return null
    const tnames = shuffle(r, TARGET_NAMES.slice())
    targets.push({ name: tnames[0], ...main })
    for (let k = 1; k < 3; k++) { const p = spot(startKind === 'mid' ? 700 : 1050, 2600, targets, 550); if (!p) return null; targets.push({ name: tnames[k], ...p }) }
  } else if (goal === 'escort') {
    // the road: from the start to the far side, 1700 to 2100 long
    for (let k = 0; k < 200 && !escort; k++) {
      const end = rd(clampIn(far.x === W / 2 && far.y === H / 2 ? edgeSpot() : { x: far.x + rr(r, -350, 350), y: far.y + rr(r, -250, 250) }, 200))
      if (dist(end, base) < 1500) continue
      const road = wander(r, { x: base.x, y: base.y }, end, 6, 220)
      const len = polyLen(road)
      if (len >= 1650 && len <= 2200) escort = road
    }
    if (!escort) return null
    objs.push(escort[escort.length - 1])
  }
  for (const p of objs) keep.push({ p, r: 200 })
  if (main) keep.push({ p: main, r: 240 })
  for (const t of targets) keep.push({ p: t, r: 170 })

  // ---- roads: the convoy's road, or a road from the start to the main objective and spurs to the rest
  if (escort) { roads.push(escort) }
  else {
    const goalSpots = goal === 'survive' ? [entries[0]] : [main ?? objs[0], ...objs.filter(o => o !== main), ...targets.slice(1)]
    const first = goalSpots[0]
    const mainRoad = wander(r, base, first, 5, 180)
    roads.push(mainRoad)
    for (const g of goalSpots.slice(1)) {
      const s = sample(mainRoad, 120)
      const from = s.reduce((a, b) => (dist(b, g) < dist(a, g) ? b : a))
      if (dist(from, g) > 150) roads.push(wander(r, rd(from), g, 3, 80))
    }
    // a road in from one olive entry
    if (r() < 0.6) { const e = entries[0], s = sample(mainRoad, 120), to = s.reduce((a, b) => (dist(b, e) < dist(a, e) ? b : a)); if (dist(e, to) > 300) roads.push(wander(r, e, rd(to), 4, 120)) }
  }
  const nearRoad = (p: Pt, d: number) => roads.some(rd => lineDist(rd, p) < d)
  const kept = (p: Pt, pad = 0) => keep.every(k => dist(k.p, p) >= k.r + pad)

  // ---- barriers: rivers, ravines, cliffs. None runs all the way across, and none touches what must stay clear.
  const barriers: Pt[][] = []
  const clearOf = (pts: Pt[], pad: number, crossRoads: boolean) => {
    const s = sample(pts, 25)
    if (!s.every(p => kept(p, pad))) return false
    if (barriers.some(b => s.some(p => lineDist(b, p) < 140))) return false
    // ends stay well clear of other barriers too, so two never join up into one long wall
    const ends = (l: Pt[]) => [l[0], l[l.length - 1]].filter(p => inMap(p, 20))
    if (barriers.some(b => ends(pts).some(p => lineDist(b, p) < 300) || ends(b).some(p => lineDist(pts, p) < 300))) return false
    if (!crossRoads && roads.some(rd => s.some(p => lineDist(rd, p) < 50))) return false
    return true
  }
  /** a line from a map edge part-way in (40 to 65% across) */
  const fromEdge = (): Pt[] => {
    const e = ri(r, 0, 3)
    const a: Pt = e === 0 ? { x: -10, y: rr(r, 250, H - 250) } : e === 1 ? { x: W + 10, y: rr(r, 250, H - 250) } : e === 2 ? { x: rr(r, 300, W - 300), y: -10 } : { x: rr(r, 300, W - 300), y: H + 10 }
    const span = e < 2 ? W : H, len = span * rr(r, 0.38, 0.62)
    const dir = e === 0 ? 0 : e === 1 ? Math.PI : e === 2 ? Math.PI / 2 : -Math.PI / 2
    const ang = dir + rr(r, -0.5, 0.5)
    const b = { x: a.x + Math.cos(ang) * len, y: a.y + Math.sin(ang) * len }
    return wander(r, rd(a), rd(clampIn(b, 120)), 4, 110)
  }
  /** a free-standing line somewhere in the middle */
  const freeLine = (minL: number, maxL: number): Pt[] => {
    const a = { x: rr(r, 250, W - 250), y: rr(r, 220, H - 220) }, ang = r() * Math.PI * 2, len = rr(r, minL, maxL)
    const b = clampIn({ x: a.x + Math.cos(ang) * len, y: a.y + Math.sin(ang) * len }, 150)
    return wander(r, rd(a), rd(b), 3, 70)
  }
  const tryLine = (make: () => Pt[], pad: number, crossRoads: boolean, tries = 40) => { for (let k = 0; k < tries; k++) { const l = make(); if (clearOf(l, pad, crossRoads)) return l } return null }

  if (!plain) {
    const water = biome === 'swamp' ? 2 : biome === 'urban' ? (r() < 0.6 ? 1 : 0) : biome === 'alpine' ? (r() < 0.6 ? 1 : 0) : (r() < 0.25 ? 1 : 0)
    for (let k = 0; k < water; k++) {
      const ravine = (biome === 'desert' || biome === 'alpine') && r() < 0.5
      const l = tryLine(fromEdge, 60, true)
      if (!l) continue
      const w = ravine ? 40 : ri(r, 40, 52)
      lines.push({ k: ravine ? 'ravine' : 'river', w, pts: l }); barriers.push(l)
      // it ends in a pond (rivers) so the end looks right
      if (!ravine) { const end = l[l.length - 1]; areas.push({ k: 'water', pts: blob(r, end, rr(r, 70, 110), rr(r, 60, 90)) }) }
      // a bridge where each road crosses it, and a ford somewhere along it
      for (const rdl of roads) for (const x of crossings(rdl, l)) xings.push({ k: 'bridge', ...rd(x), r: 34 })
      if (r() < 0.75) {
        const s = sample(l, 40).slice(4, -4).filter(p => inMap(p, 80) && !xings.some(q => dist(q, p) < 250))
        if (s.length) xings.push({ k: 'ford', ...rd(pick(r, s)), r: ravine ? 34 : 40 })
      }
    }
    // cliffs: one or two from an edge or standing free (they never cross a road)
    const nCliffs = biome === 'alpine' ? ri(r, 2, 3) : biome === 'desert' ? ri(r, 1, 2) : biome === 'urban' ? ri(r, 0, 1) : ri(r, 0, 1)
    for (let k = 0; k < nCliffs; k++) { const l = tryLine(() => (r() < 0.5 ? fromEdge() : freeLine(350, 750)), 50, false); if (l) { lines.push({ k: 'cliff', w: 26, pts: l }); barriers.push(l) } }
    // a dead end: a horseshoe of cliff open on one side (sometimes a road runs in and stops)
    if (biome !== 'urban' && r() < 0.45) {
      for (let k = 0; k < 40; k++) {
        const c0 = { x: rr(r, 400, W - 400), y: rr(r, 350, H - 350) }, a = r() * Math.PI * 2, wx = rr(r, 150, 200), hy = rr(r, 130, 170)
        // the U: back wall behind, two side walls, open toward a
        const ax = Math.cos(a), ay = Math.sin(a), sx = -ay, sy = ax
        const P = (f: number, s: number) => rd({ x: c0.x + ax * f + sx * s, y: c0.y + ay * f + sy * s })
        const u = [P(hy, -wx), P(-hy, -wx), P(-hy, wx), P(hy, wx)]
        if (!u.every(p => inMap(p, 120)) || !clearOf(u, 80, false)) continue
        lines.push({ k: 'cliff', w: 26, pts: u }); barriers.push(u)
        if (r() < 0.6) { const mouth = P(hy + 220, 0); if (inMap(mouth, 100) && !nearRoad(mouth, 60)) roads.push([mouth, P(-hy + 60, 0)]) }
        break
      }
    }
    // marsh: swamp maps get several patches, one right over a road (a causeway); the others none or one
    const nMarsh = biome === 'swamp' ? ri(r, 3, 5) : biome === 'urban' ? 0 : r() < 0.2 ? 1 : 0
    for (let k = 0; k < nMarsh; k++) {
      for (let t = 0; t < 30; t++) {
        const onRoad = k === 0 && biome === 'swamp' && roads.length
        const cpt = onRoad ? pick(r, sample(roads[0], 80).slice(3, -3)) : { x: rr(r, 200, W - 200), y: rr(r, 200, H - 200) }
        if (!cpt) break
        const rx = rr(r, 170, 280), ry = rr(r, 130, 220), pts = blob(r, cpt, rx, ry)
        if (!pts.every(p => kept(p, 20)) || keep.some(kk => inPoly(pts, kk.p))) continue
        areas.push({ k: 'marsh', pts }); break
      }
    }
    // a pond or two
    const nPond = biome === 'swamp' ? ri(r, 1, 2) : r() < 0.3 ? 1 : 0
    for (let k = 0; k < nPond; k++) for (let t = 0; t < 30; t++) {
      const cpt = { x: rr(r, 250, W - 250), y: rr(r, 250, H - 250) }, pts = blob(r, cpt, rr(r, 70, 120), rr(r, 60, 100))
      if (!pts.every(p => kept(p, 40) && !nearRoad(p, 40)) || barriers.some(b => lineDist(b, cpt) < 200)) continue
      areas.push({ k: 'water', pts }); break
    }
  }

  // ---- buildings: towns round the objectives in town maps, a hamlet or two elsewhere
  const blds: { x: number; y: number; w: number; h: number }[] = []
  const freeFor = (x: number, y: number, w: number, h: number) => {
    const c = { x: x + w / 2, y: y + h / 2 }
    if (!inMap({ x, y }, 40) || !inMap({ x: x + w, y: y + h }, 40)) return false
    if (roads.some(rd => lineDist(rd, c) < Math.max(w, h) / 2 + 26)) return false
    if (barriers.some(b => lineDist(b, c) < Math.max(w, h) / 2 + 50)) return false
    if (areas.some(a => (a.k === 'water' || a.k === 'marsh') && inPoly(a.pts, c))) return false
    if (dist(c, base) < 200) return false
    if (blds.some(b => x < b.x + b.w + 30 && x + w + 30 > b.x && y < b.y + b.h + 30 && y + h + 30 > b.y)) return false
    if ([...objs, ...(main ? [main] : []), ...targets].some(p => dist(p, c) < 55)) return false
    return true
  }
  const town = (cpt: Pt, cols: number, rows: number, enterOdds: number, paved: boolean) => {
    const gx = 150, gy = 130, x0 = cpt.x - ((cols - 1) * gx) / 2, y0 = cpt.y - ((rows - 1) * gy) / 2
    let n = 0
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      if (r() < 0.2) continue
      const w = ri(r, 56, 82), h = ri(r, 44, 56), x = Math.round(x0 + i * gx - w / 2 + rr(r, -15, 15)), y = Math.round(y0 + j * gy - h / 2 + rr(r, -12, 12))
      if (!freeFor(x, y, w, h)) continue
      const b = { x, y, w, h }; blds.push(b); n++
      obstacles.push({ k: 'bld', ...b, ...(r() < enterOdds ? { enter: true } : {}) })
    }
    if (paved && n) areas.push({ k: 'paved', pts: [{ x: x0 - 90, y: y0 - 80 }, { x: x0 + (cols - 1) * gx + 90, y: y0 - 80 }, { x: x0 + (cols - 1) * gx + 90, y: y0 + (rows - 1) * gy + 80 }, { x: x0 - 90, y: y0 + (rows - 1) * gy + 80 }].map(p => rd(clampIn(p, 0))) })
    return n
  }
  const townAt: Pt[] = []
  if (!plain) {
    if (biome === 'urban') {
      const at = goal === 'survive' ? [base, ...shuffle(r, entries.slice(0, 1).map(e => lerp(e, base, 0.5)))] : goal === 'escort' ? [escort![Math.floor(escort!.length / 2)], objs[0]] : [main ?? objs[0], ...objs.filter(o => o !== main).slice(0, 1), ...targets.slice(1, 2)]
      // a street through the main town first, so the houses line it instead of sitting on it
      if (goal !== 'escort' && at[0]) { const t = at[0], st = [rd(clampIn({ x: t.x - 380, y: t.y + 5 }, 20)), rd(clampIn({ x: t.x + 380, y: t.y - 5 }, 20))]; if (!barriers.some(b => sample(st, 25).some(p => lineDist(b, p) < 60))) roads.push(st) }
      for (const p of at) if (town(p, ri(r, 3, 5), ri(r, 3, 4), 0.75, true)) townAt.push(p)
    } else {
      const at = [main ?? objs[0] ?? null, ...(r() < 0.5 && objs[1] ? [objs[1]] : [])].filter(Boolean) as Pt[]
      for (const p of at) if (r() < 0.6 && town(p, ri(r, 2, 3), 2, 0.6, false)) townAt.push(p)
    }
    // a couple of lone buildings near the start (cover at home) and out in the open
    for (let k = 0; k < 3; k++) for (let t = 0; t < 20; t++) {
      const p = k === 0 ? { x: base.x + rr(r, -260, 260), y: base.y + rr(r, -200, 200) } : { x: rr(r, 200, W - 200), y: rr(r, 200, H - 200) }
      const w = ri(r, 50, 66), h = ri(r, 40, 48), x = Math.round(p.x - w / 2), y = Math.round(p.y - h / 2)
      if (k === 0 && dist(p, base) < 210) continue
      if (!freeFor(x, y, w, h)) continue
      blds.push({ x, y, w, h }); obstacles.push({ k: 'bld', x, y, w, h, ...(r() < 0.5 ? { enter: true } : {}) }); break
    }
  }

  // ---- survive: sandbags round the start with gaps, and a house or two out front worth fighting over
  if (goal === 'survive' && !plain) {
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4, c0 = rd({ x: base.x + Math.cos(a) * 140, y: base.y + Math.sin(a) * 120 })
      if (!inMap(c0, 30) || nearRoad(c0, 25)) continue
      obstacles.push(Math.abs(Math.cos(a)) > 0.6 ? { k: 'bags', x: c0.x - 5, y: c0.y - 45, w: 10, h: 90 } : { k: 'bags', x: c0.x - 45, y: c0.y - 5, w: 90, h: 10 })
    }
    for (const e of entries.slice(0, 2)) for (let t = 0; t < 20; t++) {
      const p = lerp(base, e, rr(r, 0.22, 0.32)), w = ri(r, 60, 76), h = ri(r, 46, 54), x = Math.round(p.x - w / 2 + rr(r, -80, 80)), y = Math.round(p.y - h / 2 + rr(r, -80, 80))
      if (!freeFor(x, y, w, h)) continue
      blds.push({ x, y, w, h }); obstacles.push({ k: 'bld', x, y, w, h, enter: true }); break
    }
  }

  // ---- objectives and the start as points
  points.push({ id: 'start', name: pick(r, BASE_NAMES), x: base.x, y: base.y, r: 60, owner: 'khaki', base: true })
  const pointNames = names.slice()
  if (goal === 'hold') {
    objs.forEach((p, i) => points.push({ id: `p${i + 1}`, name: pointNames.shift()!, x: p.x, y: p.y, r: 80, owner: 'olive' }))
    points.push({ id: 'main', name: pointNames.shift()!, x: main!.x, y: main!.y, r: 85, owner: 'olive', later: easy ? 45 : 60 })
  }
  if (goal === 'escort') points.push({ id: 'end', name: pointNames.shift()!, x: objs[0].x, y: objs[0].y, r: 80, owner: 'olive' })

  // ---- olive on the map
  const toward = (p: Pt, q: Pt, d: number) => rd(lerp(p, q, d / (dist(p, q) || 1)))
  const squadAt = (name: string, cpt: Pt, kinds: ManSpec['k'][], facing: Pt, extra: Partial<GarrisonSpec> = {}) => {
    const u = unit(cpt, facing), s = { x: -u.y, y: u.x }
    const men = kinds.map((k, i) => { const row = Math.floor(i / 3), col = (i % 3) - 1; return { k, ...rd({ x: cpt.x + s.x * col * 26 - u.x * row * 24, y: cpt.y + s.y * col * 26 - u.y * row * 24 }) } })
    garrisons.push({ name, key: nextKey(), men, ...extra })
  }
  const guardKinds = (n: number, mg = true, baz = false): ManSpec['k'][] => [...(mg ? ['mg' as const] : []), ...Array(Math.max(0, n - (mg ? 1 : 0) - (baz ? 1 : 0))).fill('rifle'), ...(baz ? ['bazooka' as const] : [])]
  const guardN = easy ? 3 : hard ? 5 : 4
  const bagsFacing = (cpt: Pt, facing: Pt, off = 60, len = 110) => {
    const u = unit(cpt, facing), f = toward(cpt, facing, off)
    if (Math.abs(u.x) > Math.abs(u.y)) obstacles.push({ k: 'bags', x: Math.round(f.x - 5), y: Math.round(f.y - len / 2), w: 10, h: len })
    else obstacles.push({ k: 'bags', x: Math.round(f.x - len / 2), y: Math.round(f.y - 5), w: len, h: 10 })
  }
  // objective guards dug in behind sandbags, facing the start
  points.filter(p => !p.base).forEach(p => {
    const later = !!p.later
    squadAt(`${p.name} guard`, toward(p, base, 30), guardKinds(later ? guardN + 1 : guardN, true, hard || later), base)
    if (!plain && r() < 0.8) bagsFacing(p, base)
  })
  targets.forEach(t => { squadAt(`${t.name} guard`, toward(t, base, 70), guardKinds(guardN + 1, true, !easy), base); if (!plain) bagsFacing(t, base, 110) })
  const heart = main ?? objs[0] ?? (goal === 'survive' ? lerp(base, entries[0], 0.6) : far)
  // a pillbox at the heart of olive's ground (not on easy)
  if (!easy && !plain && r() < (hard ? 0.85 : 0.5)) {
    for (let t = 0; t < 20; t++) {
      const p = toward(heart, base, rr(r, 140, 230)), side = unit(heart, base), q = rd({ x: p.x - side.y * rr(r, -120, 120), y: p.y + side.x * rr(r, -120, 120) })
      if (!freeFor(q.x - 21, q.y - 16, 42, 32) || nearRoad(q, 40)) continue
      obstacles.push({ k: 'pill', x: q.x - 21, y: q.y - 16, w: 42, h: 32, crew: r() < 0.7 ? 'mg' : 'bazooka' }); blds.push({ x: q.x - 21, y: q.y - 16, w: 42, h: 32 }); break
    }
  }
  // tanks: parked behind a sandbag horseshoe, open at the back (away from khaki)
  const parkedTanks = easy ? 0 : hard ? 2 : r() < 0.6 ? 1 : 0
  for (let k = 0; k < parkedTanks; k++) for (let t = 0; t < 30; t++) {
    const u = unit(heart, base), s = { x: -u.y, y: u.x }, off = rr(r, -260, 260), back = rr(r, 60, 220)
    const p = rd(clampIn({ x: heart.x + s.x * off - u.x * back, y: heart.y + s.y * off - u.y * back }, 120))
    if (!kept(p, -120) || nearRoad(p, 30) || barriers.some(b => lineDist(b, p) < 90) || garrisons.some(g => g.men.some(m => dist(m, p) < 60))) continue
    if (areas.some(a => a.k !== 'paved' && inPoly(a.pts, p))) continue
    garrisons.push({ name: 'Olive armor', key: nextKey(), men: [{ k: 'tank', ...p }] })
    // berm walls on the khaki side and both flanks (low enough to throw grenades over)
    const f = { x: p.x + u.x * 42, y: p.y + u.y * 42 }
    if (Math.abs(u.x) > Math.abs(u.y)) { obstacles.push({ k: 'bags', x: Math.round(f.x - 5), y: p.y - 45, w: 10, h: 90 }); obstacles.push({ k: 'bags', x: Math.round(Math.min(f.x, p.x)), y: p.y - 45, w: 40, h: 10 }); obstacles.push({ k: 'bags', x: Math.round(Math.min(f.x, p.x)), y: p.y + 35, w: 40, h: 10 }) }
    else { obstacles.push({ k: 'bags', x: p.x - 45, y: Math.round(f.y - 5), w: 90, h: 10 }); obstacles.push({ k: 'bags', x: p.x - 45, y: Math.round(Math.min(f.y, p.y)), w: 10, h: 40 }); obstacles.push({ k: 'bags', x: p.x + 35, y: Math.round(Math.min(f.y, p.y)), w: 10, h: 40 }) }
    break
  }
  // a patrol walking between olive's places
  const patrolStops = [...points.filter(p => !p.base && !p.later), ...(main ? [main] : []), ...targets].map(rd)
  if (!easy && patrolStops.length >= 2) squadAt('Olive patrol', patrolStops[0], ['rifle', 'rifle', 'rifle', ...(hard ? ['mg' as const] : [])], base, { route: patrolStops.slice(0, 3) })
  // flak near the heart sometimes (planes beware)
  if (hard && !plain && r() < 0.35) { const p = toward(heart, far, 120); if (inMap(p, 100) && !nearRoad(p, 30)) obstacles.push({ k: 'flak', ...p, r: 260 }) }

  // ---- the tricks: wire, minefields, tank traps, a rescue
  let needEng = false
  if (!plain && !easy && goal !== 'survive' && r() < 0.4) {
    // wire across the khaki side of the heart, with the road left open (tanks flatten it, engineers cut it)
    const u = unit(heart, base), s = { x: -u.y, y: u.x }, c0 = toward(heart, base, 200)
    const half = rr(r, 160, 240), wl = [rd({ x: c0.x - s.x * half, y: c0.y - s.y * half }), rd(c0), rd({ x: c0.x + s.x * half, y: c0.y + s.y * half })]
    if (wl.every(p => inMap(p, 40)) && clearOf(wl, -150, false)) { lines.push({ k: 'wire', w: 16, pts: wl }); needEng = true }
  }
  if (!plain && !easy && goal !== 'escort' && r() < 0.3) {
    // an olive minefield on one way in
    const p = toward(heart, base, rr(r, 260, 420)), u = unit(heart, base), o = rr(r, -200, 200), q = rd({ x: p.x - u.y * o, y: p.y + u.x * o })
    if (inMap(q, 120) && kept(q, 40) && !nearRoad(q, 60)) { obstacles.push({ k: 'mines', ...q, r: 70, n: 6 }); needEng = true }
  }
  if (!plain && r() < 0.35) {
    // khaki's own secret minefield on olive's way in: they walk straight into it
    const e = entries[0], tgt = goal === 'escort' ? lerp(escort![0], escort![escort!.length - 1], 0.5) : goal === 'survive' ? base : objs[0] ?? base
    const q = rd(lerp(e, tgt, rr(r, 0.45, 0.6)))
    if (inMap(q, 120) && kept(q, 60) && !(escort && lineDist(escort, q) < 140)) obstacles.push({ k: 'mines', ...q, r: 80, n: 8, secret: true })
  }
  if (!plain && !easy && r() < 0.3 && biome !== 'swamp') {
    // a tank trap line with a gap: a funnel for armor (men walk through)
    const e = entries[entries.length > 1 ? 1 : 0], tgt = goal === 'survive' ? base : heart
    const c0 = lerp(e, tgt, 0.4), u = unit(e, tgt), s = { x: -u.y, y: u.x }, gap = 70, len = rr(r, 260, 380)
    const left = [rd({ x: c0.x + s.x * gap, y: c0.y + s.y * gap }), rd({ x: c0.x + s.x * (gap + len), y: c0.y + s.y * (gap + len) })]
    const right = [rd({ x: c0.x - s.x * gap, y: c0.y - s.y * gap }), rd({ x: c0.x - s.x * (gap + len), y: c0.y - s.y * (gap + len) })]
    for (const l of [left, right]) if (l.every(p => inMap(p, 60)) && clearOf(l, 0, false) && !(escort && sample(l, 25).some(p => lineDist(escort!, p) < 60))) lines.push({ k: 'traps', w: 16, pts: l })
  }
  let rescue = false
  if (!plain && goal !== 'survive' && r() < 0.35) {
    // friends cut off off to one side: optional, with a few olive round them
    for (let t = 0; t < 40; t++) {
      const p = spot(600, 1500, [...objs, ...(main ? [main] : []), ...targets], 380, 220)
      if (!p || nearRoad(p, 50) || barriers.some(b => lineDist(b, p) < 100) || areas.some(a => a.k !== 'paved' && inPoly(a.pts, p))) continue
      const tanks = parkedTanks > 0 || !easy
      squadAt('Cut-off squad', p, tanks ? ['rifle', 'rifle', 'bazooka', 'bazooka'] : ['rifle', 'rifle', 'mg', 'rifle'], heart, { ally: true, cut: true })
      squadAt('Ambush party', toward(p, heart, 130), ['rifle', 'rifle', 'rifle', ...(hard ? ['mg' as const] : [])], p)
      keep.push({ p, r: 120 }); rescue = true; break
    }
  }

  // ---- what olive does, and when
  const olive: OliveStep[] = []
  const force = (from: number, n: number, mg = 1, baz = 0, tanks = 0) => ({ k: 'new' as const, from, rifles: Math.max(2, Math.round(n * S)), mg, bazooka: baz, tanks })
  const E = entries.length - (flank >= 0 ? 1 : 0) // the far entries
  const farE = (k: number) => k % E
  const sec = (p: Pt) => { const s = secOf(p); return { i: s.i, j: s.j } }
  if (goal === 'hold') {
    const gap = easy ? 60 : hard ? 45 : 52, n = easy ? 4 : hard ? 6 : 5
    for (let k = 0; k < n; k++) {
      const tgt = objs[k % objs.length]
      olive.push({ when: { k: 'time', t: 40 + k * gap }, who: force(farE(k), 5 + k, 1, k >= 2 && !easy ? 1 : 0, (k === 2 && !easy) || (k === 4 && hard) ? 1 : 0), do: k < 2 ? { k: 'attack', ...sec(tgt) } : { k: 'goal' }, ...(k === 3 ? { mortars: true } : {}) })
    }
    // they hit back where you take ground
    objs.forEach((p, i) => olive.push({ when: { k: 'captured', id: `p${i + 1}` }, who: force(flank >= 0 && i === 0 ? flank : farE(i + 1), 5, 1, hard ? 1 : 0), do: { k: 'attack', ...sec(p) }, ...(i === 0 ? { banner: ['They hit back', 'Olive wants it back. Dig in.'] as [string, string] } : {}) }))
    // phase two: the main objective, and everything they have left when it falls
    const ci = olive.length
    olive.push({ when: { k: 'captured', id: 'main' }, who: force(farE(0), 8, 1, 1, easy ? 0 : 1), do: { k: 'goal' }, banner: ['Counter-attack', `They want the ${points.find(p => p.id === 'main')!.name} back`] })
    olive.push({ when: { k: 'captured', id: 'main' }, who: { k: 'garrisons' }, do: { k: 'goal' } })
    if (!easy) olive.push({ when: { k: 'after', step: ci, wait: 35 }, who: force(farE(1), 7, 1, 1, 0), do: { k: 'goal' }, banner: ['Last push', 'Everything they have left'] })
  } else if (goal === 'destroy') {
    const gap = easy ? 60 : hard ? 45 : 52, n = easy ? 4 : hard ? 6 : 5
    for (let k = 0; k < n; k++) olive.push({ when: { k: 'time', t: 40 + k * gap }, who: force(farE(k), 5 + k, 1, k >= 1 && !easy ? 1 : 0, k === 2 && !easy ? 1 : 0), do: { k: 'goal' }, ...(k === 1 ? { mortars: true } : {}) })
    // the first blast wakes the whole camp up
    olive.push({ when: { k: 'targets', n: 1 }, who: { k: 'garrisons' }, do: { k: 'goal' }, banner: ['The camp is awake', 'Everyone out there is coming for you'] })
    olive.push({ when: { k: 'targets', n: 1 }, who: force(flank >= 0 ? flank : farE(1), 6, 1, hard ? 1 : 0), do: { k: 'attack', ...sec(base) } })
  } else if (goal === 'escort') {
    const gap = easy ? 65 : hard ? 45 : 55, n = easy ? 4 : hard ? 6 : 5
    for (let k = 0; k < n; k++) olive.push({ when: { k: 'time', t: 45 + k * gap }, who: force(k === 1 && flank >= 0 ? flank : farE(k), 4 + k, 1, 0, 0), do: { k: 'goal' }, ...(k === 3 ? { mortars: true } : {}) })
  } else {
    const len = easy ? 300 : hard ? 420 : 360, gap = easy ? 50 : hard ? 38 : 44
    const n = Math.floor((len - 60) / gap)
    for (let k = 0; k < n; k++) {
      const from = flank >= 0 && k % 3 === 2 ? flank : farE(k)
      olive.push({ when: { k: 'time', t: 30 + k * gap }, who: force(from, 4 + Math.floor(k * 0.8), 1, k >= 2 ? 1 : 0, !easy && k >= 3 && k % 3 === 0 ? 1 : 0), do: { k: 'goal' }, ...(k > 0 && k % 4 === 0 ? { mortars: true } : {}) })
    }
    if (garrisons.some(g => !g.ally)) olive.push({ when: { k: 'time', t: 150 }, who: { k: 'garrisons' }, do: { k: 'goal' }, banner: ['Everyone is coming', 'The outposts are moving on you'] })
  }

  // ---- khaki: squads, reserves, support
  const townish = biome === 'urban' || townAt.length > 0 || obstacles.some(o => o.k === 'pill')
  const roster: { id: string; start?: boolean }[] = [{ id: 'rifles', start: true }, { id: 'rifles', start: true }, { id: 'mg', ...(goal === 'survive' ? { start: true } : {}) }, { id: 'bazooka' }]
  roster.push({ id: biome === 'urban' ? 'flame' : 'tank' })
  roster.push({ id: needEng ? 'engineer' : biome === 'urban' ? 'tank' : townish ? 'flame' : 'rifles' })
  const extra = shuffle(r, ['uav', 'smoke', 'supply', 'air', 'heli', 'para'] as PowerId[])
  const standard: PowerId[] = ['arty', townish ? 'napalm' : extra.pop()!, extra.pop()!]

  // ---- the start area, scatter, briefing
  const tape = { x: Math.round(Math.max(10, Math.min(W - 350, base.x - 170))), y: Math.round(Math.max(10, Math.min(H - 200, base.y - 95))), w: 340, h: 190 }
  const inward = unit(base, { x: W / 2, y: H / 2 })
  const anchors = { rally: rd({ x: base.x + inward.x * 20, y: base.y + inward.y * 20 }), rifles1: rd(clampIn({ x: base.x - inward.y * 110, y: base.y + inward.x * 110 }, 30)), rifles2: rd(clampIn({ x: base.x + inward.y * 110, y: base.y - inward.x * 110 }, 30)) }
  // rocks and scrub, kept off roads, water and buildings
  const nScatter = biome === 'urban' ? 30 : 55
  for (let k = 0, t = 0; k < nScatter && t < 600; t++) {
    const p = rd({ x: rr(r, 40, W - 40), y: rr(r, 40, H - 40) })
    if (nearRoad(p, 40) || barriers.some(b => lineDist(b, p) < 60) || areas.some(a => a.k === 'water' && inPoly(a.pts, p)) || dist(p, base) < 140) continue
    if (blds.some(b => p.x > b.x - 40 && p.x < b.x + b.w + 40 && p.y > b.y - 40 && p.y < b.y + b.h + 40)) continue
    if (garrisons.some(g => g.men.some(m => dist(m, p) < 50)) || points.some(q => dist(q, p) < 60) || targets.some(q => dist(q, p) < 60)) continue
    obstacles.push({ k: r() < 0.5 ? 'rock' : 'scrub', ...p, r: ri(r, 16, 27) }); k++
  }
  const opName = pick(r, OP_NAMES)
  const mainName = points.find(p => p.id === 'main')?.name
  const pitch = goal === 'hold' ? `Take the ${points.filter(p => !p.base && !p.later).map(p => p.name).join(' and the ')}. Hold them, then take the ${mainName}.`
    : goal === 'destroy' ? `Blow up the ${targets.map(t => t.name.toLowerCase()).join(', the ').replace(/, the ([^,]*)$/, ' and the $1')}.`
    : goal === 'escort' ? `Get two of three trucks down the road to the ${points.find(p => p.id === 'end')!.name}.`
    : `Hold the ${points[0].name} for ${Math.floor((easy ? 300 : hard ? 420 : 360) / 60)} minutes.`
  const tips: string[] = []
  if (rescue) tips.push('Friends are cut off out there. Reach them and they fight for you.')
  if (obstacles.some(o => o.k === 'mines' && o.secret)) tips.push('Our own mines sit on their way in. Olive doesn\'t know.')
  if (biome === 'urban') tips.push('Flamers clear houses fast.')
  if (areas.some(a => a.k === 'marsh') && roads.some(rd => areas.some(a => a.k === 'marsh' && rd.some(p => inPoly(a.pts, p))))) tips.push('Roads cross the marsh. Tanks keep to them.')
  if (lines.some(l => l.k === 'traps')) tips.push('Their armor has to come through the gap in the steel.')
  const seedN = hash(biomeNo(biome), c.n)
  return {
    id: skirmishId(c),
    name: `Operation ${opName}`,
    sub: pick(r, PLACE[biome]),
    biome,
    size: { w: W, h: H },
    sectors: { xs: SECTORS.xs.slice(), ys: SECTORS.ys.slice() },
    lines: [...roads.map(p => ({ k: 'road' as const, w: p === escort ? 18 : p === roads[0] ? 18 : 14, pts: p })), ...lines],
    areas, crossings: xings, obstacles, points, anchors, tape, garrisons, olive, entries,
    goal: { type: goal, survive: easy ? 300 : hard ? 420 : 360, road: 0, trucks: 3, need: 2, targets },
    briefing: { pitch, intro: `${pitch} Battle code ${codeText(c)}.`, tip: tips[0] ?? '' },
    roster,
    reserves: easy ? 120 : hard ? 90 : 100,
    powers: ['uav', 'smoke', 'supply', 'arty', 'napalm', 'air', 'heli', 'para'],
    standardPowers: standard,
    tier,
    seeds: { map: seedN % 100000, ground: (seedN >>> 7) % 100000 },
    ...withCarnage(garrisons, olive, S),
  }
}

/** Carnage medal marks from how many olive the map holds and sends (10 points a man, 30 a tank). */
function withCarnage(g: GarrisonSpec[], steps: OliveStep[], _s: number): { medals: CustomMap['medals'] } {
  let pts = 0
  for (const q of g) if (!q.ally) for (const m of q.men) pts += m.k === 'tank' ? 40 : 10
  for (const st of steps) if (st.who?.k === 'new') pts += (st.who.rifles + st.who.mg + st.who.bazooka) * 10 + st.who.tanks * 40
  const r10 = (v: number) => Math.round(v / 10) * 10
  return { medals: { speed: [480, 660], carnage: [r10(pts * 0.9), r10(pts * 0.65), r10(pts * 0.4)], thrift: [1, 3, 5] } }
}

/** Quick checks on a made map, before any battle: everything on the map and clear of water and cliffs.
 *  (Whether every place can be reached is checked with the game's own pathfinding: reachProblems.) */
export function layoutProblems(m: CustomMap): string[] {
  const out: string[] = []
  const blockers = m.lines.filter(l => l.k === 'river' || l.k === 'ravine' || l.k === 'cliff')
  const spots: [string, Pt][] = [...m.points.map(p => [p.name, p] as [string, Pt]), ...m.goal.targets.map(t => [t.name, t] as [string, Pt])]
  for (const [n, p] of spots) {
    if (!inMap(p, 60)) out.push(`${n} is off the map`)
    if (blockers.some(l => lineDist(l.pts, p) < l.w / 2 + 50)) out.push(`${n} sits on a river or cliff`)
    if (m.areas.some(a => a.k === 'water' && inPoly(a.pts, p))) out.push(`${n} is under water`)
  }
  for (const e of m.entries) if (!inMap(e, 0)) out.push('an entry is off the map')
  // nothing spans the map: every blocking line leaves at least one far edge untouched
  for (const l of blockers) {
    const ends = [l.pts[0], l.pts[l.pts.length - 1]].filter(p => !inMap(p, 30))
    if (ends.length >= 2) out.push('a river or cliff runs right across')
  }
  return out
}

/** Can everyone get where the battle needs them? Men and tanks from the start to every objective and
 *  target (and along the convoy road), and olive men from every entry to the start. Uses the game's own pathfinding. */
export function reachProblems(m: CustomMap): string[] {
  const out: string[] = []
  const sim = new Sim(customMission(m.id, () => [m]), { seed: 1, noRifles: true, noAuto: true, events: false })
  const w = sim.world, base = m.points.find(p => p.base)!
  const reach = (a: Pt, b: Pt, heavy: boolean, side: 'khaki' | 'olive') => { w.findPath(a.x, a.y, b.x, b.y, 'aggressive', heavy, side); return w.pathFound }
  const goals: [string, Pt][] = [...m.points.filter(p => !p.base).map(p => [p.name, p] as [string, Pt]), ...m.goal.targets.map(t => [t.name, t] as [string, Pt])]
  for (const [n, p] of goals) {
    if (!reach(base, p, false, 'khaki')) out.push(`men can't reach the ${n}`)
    if (!reach(base, p, true, 'khaki')) out.push(`tanks can't reach the ${n}`)
  }
  m.entries.forEach((e, i) => { if (!reach(e, base, false, 'olive')) out.push(`olive can't get in from entry ${i + 1}`) })
  if (m.goal.type === 'escort') {
    const road = m.lines.filter(l => l.k === 'road')[m.goal.road]?.pts
    if (!road) out.push('no convoy road')
    else for (let i = 1; i < road.length; i++) if (!reach(road[i - 1], road[i], true, 'khaki')) { out.push('the convoy road is blocked'); break }
  }
  return out
}

// ---------------- dealing a battle, and its briefing ----------------
/** What the player narrowed the Random button to (null: any). */
export interface SkFilter { biome: Biome | null; goal: SkirmishGoal | null; tier: Tier | null }
/** The checked codes that fit the filter. */
export function codesFor(list: Record<Biome, [number, number][]>, f: SkFilter): SkCode[] {
  const out: SkCode[] = []
  for (const b of SK_BIOMES) {
    if (f.biome && f.biome !== b) continue
    for (const [n] of list[b] ?? []) { const t = codeTraits({ biome: b, n }); if ((!f.goal || t.goal === f.goal) && (!f.tier || t.tier === f.tier)) out.push({ biome: b, n }) }
  }
  return out
}
/** One code at random from those that fit, not one of the recent ones if there's any choice. */
export function dealCode(list: Record<Biome, [number, number][]>, f: SkFilter, rand: () => number, recent: string[] = []): SkCode | null {
  const all = codesFor(list, f)
  if (!all.length) return null
  const fresh = all.filter(c => !recent.includes(codeText(c)))
  const pool = fresh.length ? fresh : all
  return pool[Math.floor(rand() * pool.length)]
}
/** The bot's win time for a checked code (null: not on the list). */
export const checkedTime = (list: Record<Biome, [number, number][]>, c: SkCode) => list[c.biome]?.find(e => e[0] === c.n)?.[1] ?? null

/** The commander's orders and grease-pencil marks for a made map: rings on what to take, arrows
 *  where olive is likely to come from, a box round the start. Only what khaki intel could guess. */
export function skirmishBriefing(m: CustomMap): { orders: string; marks: import('../data/briefings').Mark[] } {
  const marks: import('../data/briefings').Mark[] = []
  const base = m.points.find(p => p.base)!
  marks.push({ k: 'box', side: 'khaki', x: m.tape.x, y: m.tape.y, w: m.tape.w, h: m.tape.h })
  for (const p of m.points) if (!p.base) marks.push({ k: 'ring', side: 'olive', x: p.x, y: p.y, rx: p.r + 40, ry: p.r + 30, ...(p.later ? { dash: 'dash' as const } : {}) })
  for (const t of m.goal.targets) marks.push({ k: 'ring', side: 'olive', x: t.x, y: t.y, rx: 90, ry: 75 })
  const aimAt = m.goal.type === 'escort' ? lerp(m.lines[0].pts[0], m.lines[0].pts[m.lines[0].pts.length - 1], 0.5) : m.goal.type === 'survive' ? base : (m.points.find(p => !p.base && !p.later) ?? m.goal.targets[0] ?? base)
  m.entries.slice(0, 3).forEach(e => { const a = lerp(e, aimAt, 0.08), b = lerp(e, aimAt, 0.42); marks.push({ k: 'arrow', side: 'olive', pts: [rd(a), rd(lerp(a, b, 0.5)), rd(b)] }) })
  if (m.goal.type === 'escort') { const road = m.lines[0].pts; marks.push({ k: 'arrow', side: 'khaki', pts: [road[0], road[Math.floor(road.length / 2)], road[road.length - 1]] }) }
  const late = m.points.find(p => p.later)
  if (late) marks.push({ k: 'note', side: 'olive', x: late.x, y: late.y - late.r - 50, text: 'THEN THIS', size: 60 })
  for (const o of m.obstacles) if (o.k === 'mines' && o.secret) marks.push({ k: 'note', side: 'khaki', x: o.x, y: o.y, text: 'OUR MINES', size: 48 })
  for (const g of m.garrisons) if (g.ally && g.cut) marks.push({ k: 'note', side: 'khaki', x: g.men[0].x, y: g.men[0].y - 50, text: 'FRIENDS?', size: 52 })
  const tank = m.garrisons.find(g => !g.ally && g.men.some(u => u.k === 'tank'))?.men[0]
  if (tank) marks.push({ k: 'note', side: 'olive', x: tank.x, y: tank.y - 60, text: 'ARMOR?', size: 54 })
  const LINES: Record<SkirmishGoal, string> = {
    hold: 'Take the ground, hold it, and be ready for more.',
    destroy: 'Get in, blow it all up, get the job done.',
    escort: 'The trucks go through. Make sure of it.',
    survive: 'Dig in. Nobody falls back.',
  }
  return { orders: `${m.briefing.pitch} ${LINES[m.goal.type as SkirmishGoal]}`, marks }
}
