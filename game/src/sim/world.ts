// The static battlefield: obstacles, the pathfinding grid, line of sight and cover.
// Built once per mission from mission data. Nothing in here changes during play
// except through `rebuildRegion` (cheap partial grid updates for future missions).
import { clamp, mulberry32, roundOff, segPointDist, segRect, type Pt } from './geom'
import type { ObstacleSpec } from '../missions/types'
import type { Side } from './types'
import { STATS } from '../data/stats'
import { stretches } from './siege'

export type ObstacleKind = 'rock' | 'bld' | 'bags' | 'scrub' | 'post' | 'gorge' | 'water' | 'cliff' | 'wood' | 'gate' | 'palisade' | 'mines' | 'wire' | 'traps'
export interface Obstacle {
  k: ObstacleKind
  post?: string        // for k === 'post': which landmark (mast, well)
  c: boolean           // circle (x, y, r) or rectangle (x, y, w, h)
  x: number; y: number; r: number; w: number; h: number
  block: boolean       // blocks movement
  los: boolean         // can block line of sight
  cover: 'hard' | 'soft' | null
  /** a building men can go inside (tanks can't): walk-through, hides and protects whoever is in it */
  enter?: boolean
  /** engineers can blow it up (a building) */
  blow?: boolean
  /** a pillbox (an enterable building): what its crew carries */
  pill?: string // a pillbox: the unit kind of its crew
  /** a pillbox whose crew only fire out of the slit in its front (south) wall */
  slit?: boolean
  /** a fort's gate, not its wall (palisade) */
  gate?: boolean
  /** a wall or gate of the player's own fort: his men walk through its gates, the enemy has to break in */
  own?: boolean
  /** a flak gun (k 'post', post 'aa'): how far it reaches */
  reach?: number
  /** barbed wire or tank traps: which stretch (src/sim/wire.ts) */
  ch?: number
  /** a minefield olive doesn't know about: olive men walk straight in */
  secret?: boolean
  /** a minefield's number of mines (left out: from its size, STATS.mines.per) */
  n?: number
  poly?: [number, number][]           // rock outline (visual)
  blobs?: [number, number, number][]  // scrub bushes (visual)
}

export const CELL = 15
/** How far from the middle of a cell its short list of obstacles reaches (see World.nearOb). */
const NEAR = 45
/** The farthest an obstacle marks the grid (hard cover, in World.rebuildRegion): keep it at least as big as every distance there. */
const MARK = 20
type StanceCost = 'aggressive' | 'cautious'

export class World {
  readonly W: number; readonly H: number; readonly GW: number; readonly GH: number; readonly N: number
  readonly ob: Obstacle[] = []
  losOb: Obstacle[] = []; coverOb: Obstacle[] = []; blockOb: Obstacle[] = []; scrubOb: Obstacle[] = []
  /** Goes up whenever the blocked grid may have changed (sector parts are worked out again). */
  blockRev = 0
  blocked: Uint8Array; scrubG: Uint8Array; coverG: Uint8Array; danger: Float32Array
  /** Cells on a road (only maps with roads fill it). */
  roadG: Uint8Array
  /** Marsh cells (and fords): everyone is slower there, tanks nearly stop (STATS.marsh). */
  marshG: Uint8Array
  /** High ground: hills and the top edge of cliffs (STATS.highGround). */
  highG: Uint8Array
  /** Cells only men can use: inside and round buildings that can be entered. Tanks path round them. */
  heavyG: Uint8Array
  /** Minefield cells: men pick routes round them where they can (STATS.mines.pathCost). 1: everyone
   *  knows the field; 2: a secret field, only khaki knows it (olive paths walk straight in). */
  mineG: Uint8Array
  /** Gates of the player's own fort: shut to the enemy only. */
  ownG: Uint8Array
  /** Barbed wire cells: men can't go there, tanks and trucks can. */
  wireG: Uint8Array
  wireOb: Obstacle[] = []
  /** Tank trap cells: tanks and trucks can't go there, men can. */
  trapG: Uint8Array
  trapOb: Obstacle[] = []
  enterOb: Obstacle[] = []
  /** Are there walls on the map (src/sim/siege.ts)? With no way in, men sent inside walk up to the wall. */
  fort = false
  /** Thick woods, by outline: they stop every look and shot across them. */
  woods: { pts: Pt[]; x0: number; y0: number; x1: number; y1: number }[] = []
  /** Each cell's short list of nearby obstacles, made when first needed: for men, and for tanks (heavy). */
  private nearMen: (Obstacle[] | undefined)[] = []
  private nearHeavy: (Obstacle[] | undefined)[] = []
  // pathfinding scratch
  private hIdx: Int32Array; private hF: Float32Array; private hN = 0
  private gS: Float32Array; private came: Int32Array; private seen: Int32Array; private done: Int32Array; private gen = 0

  constructor(w: number, h: number, specs: ObstacleSpec[], seed: number) {
    this.W = w; this.H = h; this.GW = Math.ceil(w / CELL); this.GH = Math.ceil(h / CELL); this.N = this.GW * this.GH
    const N = this.N
    this.roadG = new Uint8Array(N); this.marshG = new Uint8Array(N); this.highG = new Uint8Array(N); this.heavyG = new Uint8Array(N); this.mineG = new Uint8Array(N); this.wireG = new Uint8Array(N); this.trapG = new Uint8Array(N); this.ownG = new Uint8Array(N)
    this.blocked = new Uint8Array(N); this.scrubG = new Uint8Array(N); this.coverG = new Uint8Array(N); this.danger = new Float32Array(N)
    this.hIdx = new Int32Array(N * 8); this.hF = new Float32Array(N * 8)
    this.gS = new Float32Array(N); this.came = new Int32Array(N); this.seen = new Int32Array(N); this.done = new Int32Array(N)
    const rng = mulberry32(seed)
    for (const s of specs) if (s.k === 'palisade') { this.fort = true; for (const p of stretches(s)) this.ob.push(makeObstacle(p, rng)) } else this.ob.push(makeObstacle(s, rng))
    this.index()
    this.rebuildRegion(0, 0, w, h)
  }

  private index() {
    this.nearMen = []; this.nearHeavy = []
    this.losOb = this.ob.filter(o => o.los); this.coverOb = this.ob.filter(o => o.cover)
    this.blockOb = this.ob.filter(o => o.block); this.scrubOb = this.ob.filter(o => o.k === 'scrub')
    this.enterOb = this.ob.filter(o => o.enter); this.wireOb = this.ob.filter(o => o.k === 'wire'); this.trapOb = this.ob.filter(o => o.k === 'traps')
  }

  /** What stops a man (or, heavy, a tank): everything on the map, in a fixed order. */
  private stops(heavy: boolean) { return heavy ? [...this.blockOb, ...this.enterOb, ...this.trapOb] : [...this.blockOb, ...this.wireOb] }
  /** The obstacles from stops() within NEAR of the middle of cell i. A big map has thousands of them and every
   *  man asks 60 times a second, so only these few are looked at. Same order as stops(), so results are the same. */
  private nearOb(i: number, heavy: boolean) {
    const lists = heavy ? this.nearHeavy : this.nearMen, mid = { x: this.ccx(i), y: this.ccy(i) }
    return (lists[i] ??= this.stops(heavy).filter(o => edgeDist(mid, o) < NEAR))
  }
  /** Is everything within `reach` of (x, y) sure to be on cell i's short list? */
  private nearCovers(i: number, x: number, y: number, reach: number) { return Math.hypot(x - this.ccx(i), y - this.ccy(i)) + reach < NEAR }

  /** Recompute grid cells inside a rectangle (e.g. after a bridge is blown). */
  rebuildRegion(x0: number, y0: number, x1: number, y1: number) {
    const { GW, GH, W, H } = this
    this.blockRev++
    const gx0 = clamp(Math.floor(x0 / CELL) - 2, 0, GW - 1), gx1 = clamp(Math.ceil(x1 / CELL) + 2, 0, GW - 1)
    const gy0 = clamp(Math.floor(y0 / CELL) - 2, 0, GH - 1), gy1 = clamp(Math.ceil(y1 / CELL) + 2, 0, GH - 1)
    for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
      const i = gy * GW + gx
      this.blocked[i] = gx * CELL + CELL / 2 > W - 4 || gy * CELL + CELL / 2 > H - 4 ? 1 : 0
      this.scrubG[i] = this.coverG[i] = this.heavyG[i] = this.mineG[i] = this.wireG[i] = this.trapG[i] = this.ownG[i] = 0
    }
    // Each obstacle only marks the cells near it: asking every cell about every obstacle took seconds
    // on a phone for a big map (the wait before the briefing).
    for (const o of this.ob) {
      const r = o.c ? o.r : 0, w = o.c ? 0 : o.w, h = o.c ? 0 : o.h
      const ax = Math.max(gx0, Math.floor((o.x - r - MARK) / CELL)), bx = Math.min(gx1, Math.floor((o.x + w + r + MARK) / CELL))
      const ay = Math.max(gy0, Math.floor((o.y - r - MARK) / CELL)), by = Math.min(gy1, Math.floor((o.y + h + r + MARK) / CELL))
      for (let gy = ay; gy <= by; gy++) for (let gx = ax; gx <= bx; gx++) {
        const i = gy * GW + gx, d = edgeDist({ x: gx * CELL + CELL / 2, y: gy * CELL + CELL / 2 }, o)
        if (o.k === 'mines') { if (d < 6) this.mineG[i] = o.secret && this.mineG[i] !== 1 ? 2 : 1; continue }
        if (o.k === 'wire') { if (d < 7) this.wireG[i] = 1; continue }
        if (o.k === 'traps') { if (d < 9) this.trapG[i] = 1; continue }
        if (o.block && d < 7) { if (o.own && o.gate) this.ownG[i] = 1; else this.blocked[i] = 1 }
        if (o.enter && d < 9) this.heavyG[i] = 1
        if (o.k === 'scrub' && d < -2) this.scrubG[i] = 1
        if (o.cover === 'hard' && d < 20) this.coverG[i] = 1
      }
    }
  }

  /** Mark the cells within `width` of these polylines as road. */
  paveRoads(lines: Pt[][], width: number) {
    for (let i = 0; i < this.N; i++) {
      const x = this.ccx(i), y = this.ccy(i)
      for (const L of lines) for (let k = 1; k < L.length; k++) if (segPointDist(L[k - 1].x, L[k - 1].y, L[k].x, L[k].y, x, y) < width) { this.roadG[i] = 1; break }
    }
  }
  onRoad(p: Pt) { return this.roadG[this.cellOf(p.x, p.y)] === 1 }
  /** Mark marsh: cells inside these outlines, and round each ford. */
  paintMarsh(areas: Pt[][], fords: { x: number; y: number; r: number }[]) {
    for (let i = 0; i < this.N; i++) {
      const p = { x: this.ccx(i), y: this.ccy(i) }
      if (areas.some(a => inPoly(p, a)) || fords.some(f => Math.hypot(p.x - f.x, p.y - f.y) < f.r + 6)) this.marshG[i] = 1
    }
  }
  /** Mark high ground: cells inside these hills, and the strip along the top of each cliff. */
  paintHigh(outlines: Pt[][], cliffs: Pt[][], cuts: Cut[]) {
    // each hill and cliff looks only at the cells round it: maps have many, and this runs whenever one loads
    const top = STATS.highGround.clifftop
    const round = (pts: Pt[], pad: number, high: (p: Pt) => boolean) => {
      const xs = pts.map(p => p.x), ys = pts.map(p => p.y), x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad
      for (let i = 0; i < this.N; i++) {
        if (this.highG[i]) continue
        const p = { x: this.ccx(i), y: this.ccy(i) }
        if (p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1 && high(p)) this.highG[i] = 1
      }
    }
    for (const h of outlines.map(roundOff)) { const near = cutsNear(h, cuts); round(h, 0, p => inPoly(p, h) && hillHeight(p, h, near) > 0) }
    for (const c of cliffs) round(c, top, p => onClifftop(p, c, top) && cuts.every(w => cutDist(p, w) > w.half))
  }
  /** Thick woods: what stands in the way of sight. (Their trees are obstacles, so nobody walks in.) */
  plantWoods(outlines: Pt[][]) {
    this.woods = outlines.map(pts => { const xs = pts.map(p => p.x), ys = pts.map(p => p.y); return { pts, x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) } })
  }
  private woodBetween(a: Pt, b: Pt) {
    for (const w of this.woods) {
      if (Math.max(a.x, b.x) < w.x0 || Math.min(a.x, b.x) > w.x1 || Math.max(a.y, b.y) < w.y0 || Math.min(a.y, b.y) > w.y1) continue
      for (let i = 0, j = w.pts.length - 1; i < w.pts.length; j = i++) if (segsCross(a, b, w.pts[j], w.pts[i])) return true
    }
    return false
  }
  onHigh(p: Pt) { return this.highG[this.cellOf(p.x, p.y)] === 1 }
  inMarsh(p: Pt) { return this.marshG[this.cellOf(p.x, p.y)] === 1 }
  /** The enterable building this point is inside, if any. */
  buildingAt(p: Pt) { for (const o of this.enterOb) if (p.x >= o.x && p.x <= o.x + o.w && p.y >= o.y && p.y <= o.y + o.h) return o; return null }
  /** Add obstacles during play (a blown bridge) and update only the grid around them. */
  addObstacles(specs: ObstacleSpec[]) {
    const rng = mulberry32(this.ob.length * 31 + 7)
    for (const s of specs) {
      const o = makeObstacle(s, rng); this.ob.push(o); this.index()
      const r = o.c ? o.r : Math.max(o.w, o.h)
      this.rebuildRegion(o.x - r, o.y - r, o.x + r + (o.c ? 0 : o.w), o.y + r + (o.c ? 0 : o.h))
    }
  }

  /** Take obstacles away during play (an opened gate, a blown building, a cleared minefield, a rebuilt bridge's water). */
  removeObstacles(list: Obstacle[]) {
    if (!list.length) return
    const gone = new Set(list)
    for (let i = this.ob.length - 1; i >= 0; i--) if (gone.has(this.ob[i])) this.ob.splice(i, 1)
    this.index()
    for (const o of list) { const r = o.c ? o.r : 0; this.rebuildRegion(o.x - r, o.y - r, o.x + r + o.w, o.y + r + o.h) }
  }

  cellOf(x: number, y: number) { return clamp(Math.floor(y / CELL), 0, this.GH - 1) * this.GW + clamp(Math.floor(x / CELL), 0, this.GW - 1) }
  ccx(i: number) { return (i % this.GW) * CELL + CELL / 2 }
  ccy(i: number) { return Math.floor(i / this.GW) * CELL + CELL / 2 }
  inScrub(p: Pt) { return this.scrubG[this.cellOf(p.x, p.y)] === 1 }
  hasCover(p: Pt) { return this.coverG[this.cellOf(p.x, p.y)] === 1 }

  /** Can't be stood in: blocked for everyone, wire for men, tank traps for tanks and trucks (heavy). */
  shut(i: number, heavy = false) { return this.blocked[i] === 1 || (heavy ? this.trapG[i] === 1 : this.wireG[i] === 1) }
  nearestOpen(i: number, heavy = true) {
    if (!this.shut(i, heavy)) return i
    const { GW, GH } = this, x0 = i % GW, y0 = (i / GW) | 0
    for (let r = 1; r < 14; r++) {
      let best = -1, bd = 1e9
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue
        const x = x0 + dx, y = y0 + dy
        if (x < 0 || y < 0 || x >= GW || y >= GH) continue
        const j = y * GW + x
        if (!this.shut(j, heavy)) { const d = dx * dx + dy * dy; if (d < bd) { bd = d; best = j } }
      }
      if (best >= 0) return best
    }
    return i
  }
  /** Is this spot in something? Barbed wire counts for men, tank traps for tanks and trucks (heavy). */
  pointBlocked(x: number, y: number, heavy = false) {
    const p = { x, y }, i = this.cellOf(x, y)
    for (const o of this.nearCovers(i, x, y, 8) ? this.nearOb(i, heavy) : this.stops(heavy)) {
      if (o.enter || (o.own && o.gate)) continue // a building tanks can't enter isn't "something in the way" of a spot, nor is your own gate
      if (edgeDist(p, o) < (o.k === 'traps' ? 8 : 6)) return true
    }
    return false
  }
  /** The nearest spot a man (or, heavy, a tank) can stand. */
  openPoint(x: number, y: number, heavy = false): Pt {
    x = clamp(x, 10, this.W - 10); y = clamp(y, 10, this.H - 10)
    const i = this.cellOf(x, y)
    if (!this.shut(i, heavy) && !this.pointBlocked(x, y, heavy)) return { x, y }
    const j = this.nearestOpen(i, heavy); return { x: this.ccx(j), y: this.ccy(j) }
  }

  /** Line of sight. Rocks are low (a man hugging one sees over it); buildings always block. */
  los(a: Pt, b: Pt, among = this.losOb) {
    if (this.woods.length && this.woodBetween(a, b)) return false
    for (const o of among) {
      if (o.k === 'bld') {
        if (!segHits(a, b, o, -3)) continue
        // men inside an enterable building see out (and can be seen) through its windows
        if (o.enter && (edgeDist(a, o) < 4 || edgeDist(b, o) < 4)) continue
        return false
      }
      if (!segHits(a, b, o, -2)) continue
      if (edgeDist(a, o) < 14 || edgeDist(b, o) < 14) continue
      return false
    }
    return true
  }
  /** Hit chance multiplier from cover between shooter s and target t. */
  coverMult(s: Pt, t: Pt, hard: number, soft: number) {
    let m = 1
    for (const o of this.coverOb) {
      if (o.k === 'scrub') { if (edgeDist(t, o) < 0) m = Math.min(m, soft); continue }
      if (o.enter) { if (edgeDist(t, o) < 2 && edgeDist(s, o) > 2) m = Math.min(m, o.pill ? STATS.pillbox.hitChance : STATS.buildings.hitChance); continue }
      if (edgeDist(t, o) < 18 && edgeDist(s, o) > 18 && segHits(s, t, o, 3)) m = Math.min(m, hard)
    }
    return m
  }

  // ---------------- Pathfinding ----------------
  cellCost(i: number, st: StanceCost, heavy = false) {
    const mn = this.mineG[i], bog = (this.marshG[i] && !this.roadG[i] ? (heavy ? STATS.marsh.tankPathCost : STATS.marsh.pathCost) : 1) * (mn === 1 || (mn === 2 && this.pathSide !== 'olive') ? STATS.mines.pathCost : 1)
    let c = this.roadG[i] ? bog / STATS.roads.speed : bog; const sc = this.scrubG[i], cv = this.coverG[i]
    if (st === 'cautious') { if (cv) c *= 0.8; else if (sc) c *= 0.9 }
    else if (sc) c *= 1.1
    return c + this.danger[i]
  }
  /** Danger map: cautious units route around enemies they know about. */
  buildDanger(known: Pt[], st: StanceCost) {
    this.danger.fill(0)
    if (st === 'aggressive') return
    const { GW, GH } = this, w = 1.4, r = 210, rc = Math.ceil(r / CELL)
    for (const e of known) {
      const ex = Math.floor(e.x / CELL), ey = Math.floor(e.y / CELL)
      for (let y = Math.max(0, ey - rc); y <= Math.min(GH - 1, ey + rc); y++) for (let x = Math.max(0, ex - rc); x <= Math.min(GW - 1, ex + rc); x++) {
        const d = Math.hypot(x * CELL + CELL / 2 - e.x, y * CELL + CELL / 2 - e.y)
        if (d < r) this.danger[y * GW + x] += w * (1 - d / r)
      }
    }
  }
  /** Flanking: make every cell an enemy can see costly, so the path sneaks round behind cover. */
  addSightDanger(known: Pt[], w: number, r = 260) {
    const { GW, GH } = this, rc = Math.ceil(r / CELL)
    for (const e of known) {
      const ex = Math.floor(e.x / CELL), ey = Math.floor(e.y / CELL)
      const near = this.losOb.filter(o => edgeDist(e, o) < r) // nothing further off can be in the way
      for (let y = Math.max(0, ey - rc); y <= Math.min(GH - 1, ey + rc); y++) for (let x = Math.max(0, ex - rc); x <= Math.min(GW - 1, ex + rc); x++) {
        const p = { x: x * CELL + CELL / 2, y: y * CELL + CELL / 2 }, d = Math.hypot(p.x - e.x, p.y - e.y)
        if (d < r && this.los(e, p, near)) this.danger[y * GW + x] += w * (1 - d / r)
      }
    }
  }
  private hPush(i: number, f: number) {
    const { hIdx, hF } = this; let k = this.hN++
    while (k > 0) { const p = (k - 1) >> 1; if (hF[p] <= f) break; hIdx[k] = hIdx[p]; hF[k] = hF[p]; k = p }
    hIdx[k] = i; hF[k] = f
  }
  private hPop() {
    const { hIdx, hF } = this; const top = hIdx[0]; this.hN--
    if (this.hN === 0) return top
    const li = hIdx[this.hN], lf = hF[this.hN]; let k = 0
    for (;;) { let c = 2 * k + 1; if (c >= this.hN) break; if (c + 1 < this.hN && hF[c + 1] < hF[c]) c++; if (hF[c] >= lf) break; hIdx[k] = hIdx[c]; hF[k] = hF[c]; k = c }
    hIdx[k] = li; hF[k] = lf; return top
  }
  /** heavy: a tank, which can't go into buildings and hates marsh. */
  /** whose path is being found: olive doesn't know secret minefields */
  private pathSide: Side | null = null
  private parts: Record<Side, { at: number; id: Int32Array } | null> = { khaki: null, olive: null }
  /** Is there no way at all on foot from a to b for this side? Cheap: the ground is cut into connected parts once, and
   *  again only when a wall falls or a bridge goes. Without it, men with blades outside a fort looked for a way in over and over. */
  cutOff(a: Pt, b: Pt, side: Side): boolean {
    let P = this.parts[side]
    if (!P || P.at !== this.blockRev) {
      const { GW, GH, N, blocked } = this, gate = this.fort && side === 'olive' ? this.ownG : null, id = new Int32Array(N), todo: number[] = []
      const shut = (i: number) => blocked[i] || (gate && gate[i]) || this.wireG[i]
      for (let i = 0, n = 0; i < N; i++) {
        if (id[i] || shut(i)) continue
        id[i] = ++n; todo.push(i)
        while (todo.length) { const c = todo.pop()!, x = c % GW; for (const j of [x > 0 ? c - 1 : -1, x < GW - 1 ? c + 1 : -1, c - GW, c + GW]) if (j >= 0 && j < GW * GH && !id[j] && !shut(j)) { id[j] = n; todo.push(j) } }
      }
      P = this.parts[side] = { at: this.blockRev, id }
    }
    const i = P.id[this.nearestOpen(this.cellOf(a.x, a.y))], j = P.id[this.nearestOpen(this.cellOf(b.x, b.y))]
    return !!i && !!j && i !== j
  }
  /** did the last findPath get there? (it returns [the end] both when the way is straight and when there is none) */
  pathFound = true
  findPath(sx: number, sy: number, tx: number, ty: number, st: StanceCost, heavy = false, side: Side | null = null): Pt[] {
    this.pathSide = side
    const { GW, GH, blocked, gS, came, seen, done } = this, gate = this.fort && side === 'olive' ? this.ownG : null
    const gen = ++this.gen; this.hN = 0
    const end = this.openPoint(tx, ty, heavy)
    const s = this.nearestOpen(this.cellOf(sx, sy), heavy), g = this.nearestOpen(this.cellOf(end.x, end.y), heavy)
    const wire = heavy ? this.trapG : this.wireG
    this.pathFound = true
    if (s === g) return [end]
    const gx = g % GW, gy = (g / GW) | 0
    const least = Math.min(0.42, 0.8 / STATS.roads.speed) // never more than the cheapest step there is: cover, on a road
    const hh = (i: number) => { const dx = Math.abs((i % GW) - gx), dy = Math.abs(((i / GW) | 0) - gy); return (Math.max(dx, dy) + 0.4142 * Math.min(dx, dy)) * least }
    seen[s] = gen; gS[s] = 0; came[s] = -1; this.hPush(s, hh(s))
    let found = false, iter = 0
    while (this.hN > 0) {
      const cur = this.hPop()
      if (done[cur] === gen) continue
      done[cur] = gen
      if (cur === g) { found = true; break }
      if (++iter > GW * GH) break
      const x = cur % GW, y = (cur / GW) | 0
      for (const [dx, dy, m] of DIRS) {
        const nx = x + dx, ny = y + dy
        if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue
        const ni = ny * GW + nx
        if (blocked[ni] || (gate && gate[ni]) || done[ni] === gen || (heavy && this.heavyG[ni] && ni !== g) || (wire && wire[ni])) continue
        if (dx && dy && (blocked[y * GW + nx] || blocked[ny * GW + x] || (wire && (wire[y * GW + nx] || wire[ny * GW + x])))) continue
        const ng = gS[cur] + m * this.cellCost(ni, st, heavy)
        if (seen[ni] !== gen || ng < gS[ni]) { seen[ni] = gen; gS[ni] = ng; came[ni] = cur; this.hPush(ni, ng + hh(ni)) }
      }
    }
    this.pathFound = found
    let stop = g
    if (!found) {
      if (!this.fort) return [end]
      stop = s // as near as he can get
      for (let i = 0, b = Infinity; i < this.N; i++) if (done[i] === gen) { const h = Math.hypot((i % GW) - gx, ((i / GW) | 0) - gy); if (h < b) { b = h; stop = i } }
      if (stop === s) return [{ x: this.ccx(s), y: this.ccy(s) }]
      end.x = this.ccx(stop); end.y = this.ccy(stop)
    }
    const cells: number[] = []
    for (let c = stop; c !== -1; c = came[c]) cells.push(c)
    cells.reverse()
    const pts = this.smooth(cells, st, heavy)
    pts[pts.length - 1] = end
    return pts
  }
  private lineOK(a: number, b: number, lim: number, st: StanceCost, heavy: boolean) {
    const ax = this.ccx(a), ay = this.ccy(a), bx = this.ccx(b), by = this.ccy(b), d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d / 5)
    for (let k = 1; k < n; k++) {
      const t = k / n, c = this.cellOf(ax + (bx - ax) * t, ay + (by - ay) * t)
      if (this.blocked[c] || (this.ownG[c] && this.pathSide === 'olive') || (heavy ? this.heavyG[c] || this.trapG[c] : this.wireG[c])) return false
      if (this.cellCost(c, st, heavy) > lim + 0.001) return false
    }
    return true
  }
  /** What walking straight from cell a to cell b costs, in the same units as a path's steps. */
  private lineCost(a: number, b: number, st: StanceCost, heavy: boolean) {
    const ax = this.ccx(a), ay = this.ccy(a), dx = this.ccx(b) - ax, dy = this.ccy(b) - ay, d = Math.hypot(dx, dy), n = Math.max(1, Math.ceil(d / 5))
    let sum = 0
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; sum += this.cellCost(this.cellOf(ax + dx * t, ay + dy * t), st, heavy) }
    return (sum / n) * (d / CELL)
  }
  private smooth(cells: number[], st: StanceCost, heavy: boolean): Pt[] {
    const out: Pt[] = []; let i = 0
    while (i < cells.length - 1) {
      let lim = this.cellCost(cells[i], st, heavy), best = i + 1, steps = 0, road = this.roadG[cells[i]] === 1
      for (let j = i + 1; j < cells.length && j < i + 40; j++) {
        const step = this.cellCost(cells[j], st, heavy), diag = cells[j] % this.GW !== cells[j - 1] % this.GW && Math.abs(cells[j] - cells[j - 1]) !== 1
        lim = Math.max(lim, step); steps += step * (diag ? 1.4142 : 1); road ||= this.roadG[cells[j]] === 1
        if (j === i + 1) { best = j; continue }
        if (!this.lineOK(cells[i], cells[j], lim, st, heavy)) break
        // don't straighten a route off the road it was following
        if (road && this.lineCost(cells[i], cells[j], st, heavy) > steps * 1.03) break
        best = j
      }
      out.push({ x: this.ccx(cells[best]), y: this.ccy(cells[best]) }); i = best
    }
    if (!out.length) out.push({ x: this.ccx(cells[0]), y: this.ccy(cells[0]) })
    return out
  }

  /** Candidate spots behind cover facing direction th (unit vector), near (x, y). */
  coverSpots(x: number, y: number, radius: number, th: Pt, preferScrub: boolean) {
    const c: { x: number; y: number; q: number }[] = []
    for (const o of this.ob) {
      if (o.k === 'scrub') {
        if (preferScrub && Math.hypot(o.x - x, o.y - y) < radius + o.r) for (let k = 0; k < 3; k++) { const a = k * 2.1; c.push({ x: o.x + Math.cos(a) * o.r * 0.45, y: o.y + Math.sin(a) * o.r * 0.45, q: 2 }) }
        continue
      }
      if (o.enter) {
        // a house: spread out along the inside of its walls, at the windows
        if (Math.hypot(o.x + o.w / 2 - x, o.y + o.h / 2 - y) > radius + 40) continue
        const nx = Math.max(1, Math.round((o.w - 16) / 18)), ny = Math.max(1, Math.round((o.h - 16) / 18))
        for (let i = 0; i < nx; i++) for (const yy of [o.y + 9, o.y + o.h - 9]) c.push({ x: o.x + 8 + ((i + 0.5) * (o.w - 16)) / nx, y: yy, q: 0 })
        for (let j = 0; j < ny; j++) for (const xx of [o.x + 9, o.x + o.w - 9]) c.push({ x: xx, y: o.y + 8 + ((j + 0.5) * (o.h - 16)) / ny, q: 0 })
        continue
      }
      if (o.cover !== 'hard') continue
      const ox = o.c ? o.x : o.x + o.w / 2, oy = o.c ? o.y : o.y + o.h / 2
      if (Math.hypot(ox - x, oy - y) > radius + 40) continue
      const size = o.c ? o.r : (Math.abs(th.x) * o.w) / 2 + (Math.abs(th.y) * o.h) / 2
      const bx = ox - th.x * (size + 9), by = oy - th.y * (size + 9), px = -th.y, py = th.x
      const span = o.c ? o.r * 0.7 : (Math.abs(px) * o.w) / 2 + (Math.abs(py) * o.h) / 2
      const k = Math.max(1, Math.min(4, Math.round((span * 2) / 18)))
      for (let i = 0; i < k; i++) { const off = k === 1 ? 0 : (-span + 2 * span * (i / (k - 1))) * 0.8; c.push({ x: bx + px * off, y: by + py * off, q: 1 }) }
    }
    return c.filter(p => p.x > 10 && p.y > 10 && p.x < this.W - 10 && p.y < this.H - 10 && !this.pointBlocked(p.x, p.y) && Math.hypot(p.x - x, p.y - y) < radius + 35)
  }

  /** Keep a point out of obstacles (used by the soft physics step). */
  pushOut(s: Pt & { side?: Side }, rad: number, heavy = false) {
    const i = this.cellOf(s.x, s.y), x0 = s.x, y0 = s.y
    // shoved past what the short list covers (or off the map): start over with every obstacle
    if (!this.nearCovers(i, x0, y0, rad) || !this.pushFrom(s, rad, this.nearOb(i, heavy), i)) { s.x = x0; s.y = y0; this.pushFrom(s, rad, this.stops(heavy)) }
    s.x = clamp(s.x, 6, this.W - 6); s.y = clamp(s.y, 6, this.H - 6)
  }
  /** Push s out of each obstacle in turn. With `cell`, gives up (false) once s is too far from it for the short list. */
  private pushFrom(s: Pt & { side?: Side }, rad: number, list: Obstacle[], cell?: number) {
    for (const o of list) {
      if (o.own && o.gate && s.side === 'khaki') continue
      const x = s.x, y = s.y
      if (o.c) {
        const dx = s.x - o.x, dy = s.y - o.y, d = Math.hypot(dx, dy), m = o.r + rad
        if (d < m && d > 0.01) { s.x = o.x + (dx / d) * m; s.y = o.y + (dy / d) * m }
      } else {
        const nx = clamp(s.x, o.x, o.x + o.w), ny = clamp(s.y, o.y, o.y + o.h), dx = s.x - nx, dy = s.y - ny, d = Math.hypot(dx, dy)
        if (d < rad) {
          if (d > 0.01) { s.x = nx + (dx / d) * rad; s.y = ny + (dy / d) * rad }
          else {
            const l = s.x - o.x, r = o.x + o.w - s.x, t = s.y - o.y, b = o.y + o.h - s.y, m = Math.min(l, r, t, b)
            if (m === l) s.x = o.x - rad; else if (m === r) s.x = o.x + o.w + rad; else if (m === t) s.y = o.y - rad; else s.y = o.y + o.h + rad
          }
        }
      }
      if (cell !== undefined && (s.x !== x || s.y !== y) && !this.nearCovers(cell, s.x, s.y, rad)) return false
    }
    return true
  }
}

const DIRS: [number, number, number][] = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]]

export function edgeDist(p: Pt, o: Obstacle) {
  if (o.c) return Math.hypot(p.x - o.x, p.y - o.y) - o.r
  const dx = Math.max(o.x - p.x, 0, p.x - o.x - o.w), dy = Math.max(o.y - p.y, 0, p.y - o.y - o.h)
  return Math.hypot(dx, dy)
}
/** Is p inside the outline (any simple polygon)? */
export function inPoly(p: Pt, poly: Pt[]) {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j]
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside
  }
  return inside
}
/** Do the lines a-b and c-d cross? */
function segsCross(a: Pt, b: Pt, c: Pt, d: Pt) {
  const side = (p: Pt, q: Pt, r: Pt) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)
  return side(a, b, c) > 0 !== side(a, b, d) > 0 && side(c, d, a) > 0 !== side(c, d, b) > 0
}
/** What carves a valley through a hill: a river or ravine (a line, `half` px to its painted edge) or a lake (an outline). */
export interface Cut { pts: Pt[]; half: number; lake?: boolean }
/** Flat ground left between the water and the foot of the hill. */
const VALLEY = 12
/** How round the corners are where a valley meets the hill's own edge. */
const CORNER = 70
export function hillCuts(m: { lines: { k: string; w: number; pts: Pt[] }[]; areas: { k: string; pts: Pt[] }[] }): Cut[] {
  return [...m.lines.filter(l => (l.k === 'river' || l.k === 'ravine') && l.pts.length > 1).map(l => ({ pts: l.pts, half: l.k === 'river' ? l.w / 2 + 8 : l.w * 0.8 })),
    ...m.areas.filter(a => a.k === 'water' && a.pts.length > 2).map(a => ({ pts: a.pts, half: 7, lake: true }))]
}
/** How far p is from a line of dots (loop: from an outline). */
function lineDist(p: Pt, q: Pt[], loop: boolean) { let d = 1e9; for (let i = loop ? 0 : 1; i < q.length; i++) { const a = q[(i || q.length) - 1], b = q[i]; d = Math.min(d, segPointDist(a.x, a.y, b.x, b.y, p.x, p.y)) } return d }
/** How far p is from the middle of a river or ravine, or from a lake's outline (0: in the lake). */
const cutDist = (p: Pt, c: Cut) => (c.lake && inPoly(p, c.pts) ? 0 : lineDist(p, c.pts, !!c.lake))
/** The cuts near enough to shape this hill: hillHeight() comes out the same without the others. */
export function cutsNear(hill: Pt[], cuts: Cut[]): Cut[] {
  const c = { x: hill.reduce((s, p) => s + p.x, 0) / hill.length, y: hill.reduce((s, p) => s + p.y, 0) / hill.length }
  const R = Math.max(...hill.map(p => Math.hypot(p.x - c.x, p.y - c.y)))
  return cuts.filter(w => cutDist(c, w) - w.half - VALLEY < 2 * R + 2 * CORNER)
}
/** How far p is inside a hill, in px from its foot (below 0: off it). A river through the hill has a foot on each bank. */
export function hillHeight(p: Pt, hill: Pt[], cuts: Cut[]) {
  let d = lineDist(p, hill, true); if (!inPoly(p, hill)) d = -d
  for (const c of cuts) {
    // the smaller of the two, eased where they meet so the bank's corners come out round
    const w = cutDist(p, c) - c.half - VALLEY, near = Math.max(0, CORNER - Math.abs(d - w)) / CORNER
    d = Math.min(d, w) - (near * near * CORNER) / 4
  }
  return d
}
/** Is p on top of this cliff, within `depth` of its edge? The high side is on the left going from the first
 *  dot to the last; past either end of the line is not on top. */
export function onClifftop(p: Pt, line: Pt[], depth: number) {
  let best = depth, side = 0
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy)
    if (!l) continue
    const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (l * l)
    if ((t < 0 && i === 1) || (t > 1 && i === line.length - 1)) continue
    const k = clamp(t, 0, 1), d = Math.hypot(p.x - a.x - dx * k, p.y - a.y - dy * k), out = ((p.x - a.x) * dy - (p.y - a.y) * dx) / l
    // at a bend two pieces are equally near: the one p is more squarely beside knows which side it is on
    if (d < best - 1e-6 || (d < best + 1e-6 && Math.abs(out) > Math.abs(side))) { best = Math.min(best, d); side = out }
  }
  return side > 0
}
export function segHits(a: Pt, b: Pt, o: Obstacle, pad: number) {
  return o.c ? segPointDist(a.x, a.y, b.x, b.y, o.x, o.y) < o.r + pad : segRect(a.x, a.y, b.x, b.y, o.x - pad, o.y - pad, o.x + o.w + pad, o.y + o.h + pad)
}

function makeObstacle(s: ObstacleSpec, rng: () => number): Obstacle {
  const base = { x: s.x, y: s.y, r: 0, w: 0, h: 0 }
  switch (s.k) {
    case 'rock': {
      const n = 7 + Math.floor(rng() * 4), poly: [number, number][] = []
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + rng() * 0.3, rr = s.r * (0.85 + rng() * 0.25); poly.push([Math.cos(a) * rr, Math.sin(a) * rr]) }
      return { ...base, k: 'rock', c: true, r: s.r, block: true, los: true, cover: 'hard', poly }
    }
    case 'bld': { const b: Obstacle = s.enter ? { ...base, k: 'bld', c: false, w: s.w, h: s.h, block: false, los: true, cover: 'hard', enter: true } : { ...base, k: 'bld', c: false, w: s.w, h: s.h, block: true, los: true, cover: 'hard' }; if (s.blow) b.blow = true; return b }
    case 'pill': { const b: Obstacle = { ...base, k: 'bld', c: false, w: s.w, h: s.h, block: false, los: true, cover: 'hard', enter: true, pill: s.crew }; if (s.blow) b.blow = true; if (s.slit) b.slit = true; if (s.own) b.own = true; return b }
    case 'flak': return { ...base, k: 'post', post: 'aa', c: true, r: STATS.flak.size, block: true, los: false, cover: 'hard', reach: s.r }
    // a fort's wall or gate: low like the gate below, and siege engines break it (src/sim/siege.ts cuts a long one into stretches)
    case 'palisade': return { ...base, k: 'palisade', c: false, w: s.w, h: s.h, block: true, los: false, cover: 'hard', ...(s.gate ? { gate: true } : {}), ...(s.own ? { own: true } : {}) }
    case 'gate': return { ...base, k: 'gate', c: false, w: s.w, h: s.h, block: true, los: false, cover: 'hard' }
    // barbed wire: men can't get through, tanks and trucks drive over it; you see and shoot across it
    case 'wire': return { ...base, k: 'wire', c: true, r: s.r, block: false, los: false, cover: null, ch: s.ch }
    // tank traps (steel hedgehogs): tanks and trucks can't get through, men walk through; you see and shoot across them
    case 'traps': return { ...base, k: 'traps', c: true, r: s.r, block: false, los: false, cover: null, ch: s.ch }
    case 'mines': { const b: Obstacle = { ...base, k: 'mines', c: true, r: s.r, block: false, los: false, cover: null }; if (s.secret) b.secret = true; if (s.n) b.n = s.n; return b }
    case 'bags': return { ...base, k: 'bags', c: false, w: s.w, h: s.h, block: true, los: false, cover: 'hard' }
    case 'scrub': {
      const blobs: [number, number, number][] = [], n = 5 + Math.floor(s.r / 4)
      for (let i = 0; i < n; i++) { const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * s.r * 0.72; blobs.push([Math.cos(a) * d, Math.sin(a) * d, 3 + rng() * s.r * 0.3]) }
      return { ...base, k: 'scrub', c: true, r: s.r, block: false, los: false, cover: 'soft', blobs }
    }
    // a ravine: nobody crosses it, but you can see and shoot across
    case 'gorge': return { ...base, k: 'gorge', c: true, r: s.r, block: true, los: false, cover: null }
    // a cliff face: nobody climbs it, anywhere, but you can see and shoot across
    case 'cliff': return { ...base, k: 'cliff', c: true, r: s.r, block: true, los: false, cover: null }
    // a piece of a wood: nobody gets in (sight across it: World.plantWoods)
    case 'wood': return { ...base, k: 'wood', c: true, r: s.r, block: true, los: false, cover: null }
    // deep water (a river, a lake): nobody crosses it except at a ford or a bridge; it doesn't block sight
    case 'water': return { ...base, k: 'water', c: true, r: s.r, block: true, los: false, cover: null }
    case 'post': return { ...base, k: 'post', post: s.post, c: true, r: s.r, block: true, los: false, cover: 'hard' }
  }
}
