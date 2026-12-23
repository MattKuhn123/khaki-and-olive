// The unit lab's fights: a small patch of ground with an army at each end. A Test fight also sets the scene for
// each army on its own (attack or hold, what cover it's in, what ground it stands on, what lies in front of it),
// built out of the same pieces the map lab places, so every rule works as it does in a mission.
import { rowOf, STATS, type PowerId, type UnitKind } from '../data/stats'
import type { Biome } from '../data/maps'
import type { Pt } from '../sim/geom'
import { Sim } from '../sim/sim'
import type { Side } from '../sim/types'
import { trapPieces, wirePieces } from '../sim/wire'
import type { MissionDef, ObstacleSpec, TerrainSpec } from './types'

export const ORDERS = { attack: 'Attack', hold: 'Hold' }
export const COVERS = { none: 'In the open', bags: 'Sandbags', rocks: 'Rocks', scrub: 'Scrub', house: 'Buildings', pill: 'Pillboxes' }
export const GROUNDS = { flat: 'Flat', hill: 'High ground', marsh: 'Marsh' }
export const FRONTS = { none: 'Nothing', wire: 'Barbed wire', traps: 'Tank traps', mines: 'Minefield' }
/** How far apart the two front lines start, in map px. */
export const GAPS = { close: 210, normal: 460, far: 620 }
export const BIOME_NAMES: Record<Biome, string> = { desert: 'Desert', alpine: 'Alpine', swamp: 'Swamp', urban: 'Town' }

export type Army = Record<string, number>
/** One army's half of the scene. */
export interface Stand { order: keyof typeof ORDERS; cover: keyof typeof COVERS; ground: keyof typeof GROUNDS; front: keyof typeof FRONTS }
export interface Scene { khaki: Stand; olive: Stand; gap: keyof typeof GAPS; biome: Biome }

const plain = (): Stand => ({ order: 'attack', cover: 'none', ground: 'flat', front: 'none' })
export const plainScene = (): Scene => ({ khaki: plain(), olive: plain(), gap: 'normal', biome: 'desert' })
/** A scene out of storage: anything missing or unknown goes back to plain. */
export function readScene(o: any): Scene {
  const out = plainScene(), ok = (list: object, v: unknown) => typeof v === 'string' && Object.hasOwn(list, v)
  for (const side of ['khaki', 'olive'] as const) for (const [k, list] of [['order', ORDERS], ['cover', COVERS], ['ground', GROUNDS], ['front', FRONTS]] as const) {
    const v = o?.[side]?.[k]; if (ok(list, v)) (out[side] as any)[k] = v
  }
  if (ok(GAPS, o?.gap)) out.gap = o.gap
  if (ok(BIOME_NAMES, o?.biome)) out.biome = o.biome
  return out
}

/** Test fights get more room than the one-on-one matchups. */
export const TEST_W = 800, TEST_H = 470
const POWERS = Object.keys(STATS.powers) as PowerId[]
type Paint = NonNullable<TerrainSpec['paint']>

/** The bare ground a lab fight is on. live: it never ends on its own, so you can keep dropping powers. */
export function arena(o: { w: number; h: number; live?: boolean; biome?: Biome; obstacles?: ObstacleSpec[]; paint?: Paint }): MissionDef {
  const biome = o.biome ?? 'desert', areas = (k: string) => (o.paint?.areas ?? []).filter(a => a.k === k).map(a => a.pts)
  return {
    id: 'unit-lab', number: 0, name: 'Unit lab', sub: '', biome: BIOME_NAMES[biome], size: { w: o.w, h: o.h }, mapSeed: 3, obstacles: o.obstacles ?? [], points: [],
    anchors: { rally: { x: o.w / 2, y: o.h - 20 } }, terrain: { biome, seed: 3, wadis: [], tracks: [], tape: { x: 0, y: 0, w: 0, h: 0, label: '' }, ...(o.paint ? { paint: o.paint } : {}) },
    ...(o.paint ? { marsh: { areas: areas('marsh'), fords: [] }, highGround: { hills: areas('hill'), cliffs: [], cuts: [] } } : {}),
    music: 'theme1', phoneCamera: { x: o.w / 2, y: o.h / 2 }, powers: POWERS, standardPowers: POWERS, medals: { speed: [0, 0], carnage: [0, 0, 0], thrift: [0, 0, 0] }, ribbons: [],
    briefing: { short: '', tip: '', intro: '', rules: [] },
    setup() {}, tick() {},
    checkEnd(sim) {
      if (o.live) return null
      const k = sim.units.some(u => u.alive && u.side === 'khaki'), o2 = sim.units.some(u => u.alive && u.side === 'olive')
      return !o2 ? 'win' : !k ? 'lose' : null
    },
    hud: () => [], endText: () => ({ title: '', text: '' }),
  }
}

/** The men of an army, in roster order (units deleted since are left out). */
export const menOf = (a: Army): UnitKind[] => Object.keys(STATS.units).flatMap(k => Array(a[k] ?? 0).fill(k) as UnitKind[])

/** Men in a pillbox and in a building, and buildings one above the other before a second row starts. */
const PER_PILL = 4, PER_HOUSE = 6, STACK = 5
/** Where one army stands and what's round it. x: its front line; dir: which way the enemy is (1 east, -1 west). */
function stand(men: UnitKind[], s: Stand, x: number, dir: 1 | -1) {
  const mid = TEST_H / 2, spots: Pt[] = [], obstacles: ObstacleSpec[] = []
  const paint: Paint = { lines: [], areas: [], crossings: [] }
  const armored = (k: UnitKind) => rowOf(k).armor === 'armor'
  if (s.cover === 'house' || s.cover === 'pill') {
    // blocks one above the other: a building with men in it, or a tank (they can't go in) between buildings
    const soft = men.map((_, i) => i).filter(i => !armored(men[i])), per = s.cover === 'pill' ? PER_PILL : PER_HOUSE
    const blocks: number[][] = []
    for (let i = 0; i < soft.length; i += per) blocks.push(soft.slice(i, i + per))
    men.forEach((k, i) => { if (armored(k)) blocks.push([i]) })
    const w = s.cover === 'pill' ? STATS.pillbox.w : 54, h = s.cover === 'pill' ? STATS.pillbox.h : 70, step = 88
    blocks.forEach((b, n) => {
      const col = Math.floor(n / STACK), rows = Math.min(STACK, blocks.length - col * STACK)
      const cx = x - dir * (col * (w + 22)), cy = mid + ((n % STACK) - (rows - 1) / 2) * step
      if (armored(men[b[0]])) { spots[b[0]] = { x: cx, y: cy }; return }
      obstacles.push({ k: 'bld', x: cx - w / 2, y: cy - h / 2, w, h, enter: true })
      b.forEach((i, j) => {
        const lanes = Math.ceil(b.length / 2), front = j % 2 === 0
        spots[i] = { x: cx + dir * (front ? 1 : -1) * w * 0.27, y: cy + (Math.floor(j / 2) - (lanes - 1) / 2) * (h * 0.62 / Math.max(1, lanes - 1)) }
      })
    })
  } else {
    const per = 8, back = s.cover === 'none' ? 34 : 46
    men.forEach((_, i) => {
      const c = Math.floor(i / per), n = Math.min(per, men.length - c * per)
      spots.push({ x: x - dir * c * back, y: mid + ((i % per) - (n - 1) / 2) * 40 })
    })
    for (let c = 0; c * per < men.length; c++) {
      const row = spots.slice(c * per, c * per + per), fx = x - dir * c * back, y0 = row[0].y, y1 = row[row.length - 1].y
      if (s.cover === 'bags') obstacles.push({ k: 'bags', x: fx + dir * 19 - 5, y: y0 - 26, w: 10, h: y1 - y0 + 52 })
      if (s.cover === 'rocks') for (const p of row) obstacles.push({ k: 'rock', x: p.x + dir * 22, y: p.y, r: 12 })
      if (s.cover === 'scrub') for (const p of row) obstacles.push({ k: 'scrub', x: p.x, y: p.y, r: 26 })
    }
  }
  if (s.ground !== 'flat' && men.length) {
    const xs = spots.map(p => p.x), ys = spots.map(p => p.y), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2
    const rx = (Math.max(...xs) - Math.min(...xs)) / 2 + 62, ry = Math.max(100, (Math.max(...ys) - Math.min(...ys)) / 2 + 60)
    // squarer than an oval, so the men at the corners are on it too
    const pow = (v: number) => Math.sign(v) * Math.abs(v) ** 0.6
    paint.areas.push({ k: s.ground, pts: Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return { x: cx + pow(Math.cos(a)) * rx, y: cy + pow(Math.sin(a)) * ry } }) })
  }
  // in front: across the middle, with a way round at each end
  const fx = x + dir * 90, y0 = 90, y1 = TEST_H - 90
  if (s.front === 'wire' || s.front === 'traps') paint.lines.push({ k: s.front, w: 16, pts: [{ x: fx, y: y0 }, { x: fx, y: y1 }] })
  if (s.front === 'mines') for (let y = y0 + 30; y <= y1 - 25; y += 57) obstacles.push({ k: 'mines', x: fx, y, r: 30 })
  return { men, spots, obstacles, paint }
}

/** Set up a test fight. The khaki side is always on the left; swap gives it the olive army and olive's half of the
 *  scene (and olive khaki's), so neither army keeps the better end of the map or the better colour. */
export function testFight(armies: { khaki: Army; olive: Army }, scene: Scene, o: { seed: number; swap?: boolean; live?: boolean }): Sim {
  const L = o.swap ? 'olive' : 'khaki', R = o.swap ? 'khaki' : 'olive', half = GAPS[scene.gap] / 2, lx = TEST_W / 2 - half, rx = TEST_W / 2 + half
  const left = stand(menOf(armies[L]), scene[L], lx, 1), right = stand(menOf(armies[R]), scene[R], rx, -1)
  const paint: Paint = { lines: [...left.paint.lines, ...right.paint.lines], areas: [...left.paint.areas, ...right.paint.areas], crossings: [] }
  const obstacles = [...left.obstacles, ...right.obstacles, ...wirePieces(paint.lines), ...trapPieces(paint.lines)]
  const sim = new Sim(arena({ w: TEST_W, h: TEST_H, live: o.live, biome: scene.biome, obstacles, paint }), { seed: o.seed, events: !!o.live, noRifles: true, noAuto: true })
  const field = (side: Side, a: typeof left, s: Stand, tx: number) => {
    if (!a.men.length) return
    const hold = s.order === 'hold'
    const sq = sim.makeSquad(side, side === 'khaki' ? 'special' : 'olive', side === 'khaki' ? 'Khaki' : 'Olive', side === 'khaki' ? 'A' : 'B', a.spots, a.men, side === 'olive' ? { ai: hold ? 'garrison' : 'assault' } : {})
    // a pillbox here is an open building turned to concrete, so either army can man one with any men (a mission's brings its own olive crew)
    if (s.cover === 'pill') for (const u of sq.members) { const b = sim.world.buildingAt(u); if (b) { b.pill = u.kind; if (hold) u.stay = true } }
    if (!hold) sim.issue(sq, 'attack', tx, TEST_H / 2, true)
  }
  field('khaki', left, scene[L], rx); field('olive', right, scene[R], lx)
  return sim
}
