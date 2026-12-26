// A great siege engine that never moves: it stands at one spot, picks out the thickest crowd of the player's men, marks the
// ground, and lets fly. What it throws comes down where the mark was, then rolls on, through anybody, until a wall, a house
// or its own weight stops it. It does not care whose men it hits or whose wall: a clever player leads one into the enemy's.
// A map has one with CustomMap.great; a pack draws it (GREAT in its sculpts.ts).
import { LINES } from '../data/lines'
import type { GreatSpec } from '../data/maps'
import { hitWall, stoneOnWalls, wallDist } from '../sim/siege'
import type { Sim } from '../sim/sim'

/** What the renderer needs. arm: 0 wound back, 1 thrown over. mark: where the next one lands, k 0..1 how soon. ball: the one on its way, h px off the ground. rest: spent ones lying about. */
export interface GreatView {
  x: number; y: number; arm: number; loaded: boolean; hue: number; quiet: boolean
  mark: { x: number; y: number; r: number; k: number } | null
  ball: Ball | null
  rest: Ball[]
}
interface Ball { x: number; y: number; h: number; r: number; a: number; turn: number; hue: number }
interface State { next: number; phase: 'idle' | 'aim' | 'fly' | 'roll'; t0: number; tx: number; ty: number; ball: Ball | null; n: number; left: number; hit: Set<number>; rest: Ball[]; quiet: boolean }

/** How big what it throws is, how high it goes, how long it hangs, and how long the arm takes to go over. */
const R = 26, HIGH = 330, FLIGHT = 1.7, SNAP = 0.16
/** Where a throw leaves the arm. */
const FROM = { x: -40, y: -120 }
const stateOf = (sim: Sim, G: GreatSpec): State => (sim.ms.great ??= { next: G.firstAt, phase: 'idle', t0: 0, tx: 0, ty: 0, ball: null, n: 0, left: 0, hit: new Set(), rest: [], quiet: false })

/** The thickest crowd it can see to, away from the player's own camp. */
function crowd(sim: Sim, G: GreatSpec) {
  const base = sim.points.filter(p => p.base), men = sim.units.filter(u => u.alive && u.side === 'khaki' && !base.some(p => Math.hypot(p.x - u.x, p.y - u.y) < 230) && Math.hypot(u.x - G.x, u.y - G.y) > (G.near ?? 260))
  let best: { x: number; y: number } | null = null, most = 0
  for (const u of men) { const n = men.filter(v => Math.hypot(v.x - u.x, v.y - u.y) < G.r).length * sim.R(0.75, 1.25); if (n > most) { most = n; best = u } }
  return best
}
function roll(sim: Sim, G: GreatSpec, st: State, dt: number) {
  const b = st.ball!, v = 40 + 190 * Math.sqrt(Math.max(0, st.left / G.roll)), nx = b.x + Math.cos(b.a) * v * dt, ny = b.y + Math.sin(b.a) * v * dt
  const wall = sim.walls.find(w => !w.down && wallDist(w, { x: nx, y: ny }) < R * 0.7)
  if (wall) { hitWall(sim, wall, G.wall, wall.own ? 'olive' : 'khaki', true); st.left = 0 }
  else if (nx < 20 || ny < 20 || nx > sim.W - 20 || ny > sim.H - 20 || sim.world.pointBlocked(nx, ny)) { sim.emit({ e: 'wallHit', x: nx, y: ny, big: true }); st.left = 0 }
  else { b.x = nx; b.y = ny; b.turn += (v * dt) / R; st.left -= v * dt }
  for (const u of sim.units) if (u.alive && !st.hit.has(u.id) && Math.hypot(u.x - b.x, u.y - b.y) < R + 8) { st.hit.add(u.id); sim.damage(u, G.dmg * 0.7, 'burst', null) }
  if (st.left <= 0) { st.rest.push(b); if (st.rest.length > 5) st.rest.shift(); st.ball = null; st.phase = 'idle'; st.next = sim.t + G.gap }
}
export function greatTick(sim: Sim, G: GreatSpec, dt: number) {
  const st = stateOf(sim, G)
  if (!st.quiet && G.until && sim.points.some(p => p.id === G.until && p.owner === 'khaki')) { st.quiet = true; if (st.phase === 'aim') st.phase = 'idle'; sim.radio('HQ', LINES.mission.greatDown, { kind: 'good' }) }
  if (st.phase === 'idle') {
    if (st.quiet || sim.t < st.next) return
    const c = crowd(sim, G); if (!c) { st.next = sim.t + 4; return }
    st.phase = 'aim'; st.t0 = sim.t; st.tx = c.x; st.ty = c.y; st.n++
    if (st.n === 1) sim.banner(LINES.banners.great.title, LINES.banners.great.text)
    sim.alert('HQ', st.n === 1 ? LINES.mission.greatFirst : LINES.mission.greatAim, 'beam')
  } else if (st.phase === 'aim' && sim.t - st.t0 >= G.warn - FLIGHT) {
    const a = Math.atan2(st.ty - G.y, st.tx - G.x)
    st.phase = 'fly'; st.t0 = sim.t; st.ball = { x: G.x + FROM.x, y: G.y, h: -FROM.y, r: R, a, turn: 0, hue: st.n }; sim.emit({ e: 'throw', x: G.x, y: G.y, side: 'olive' })
  } else if (st.phase === 'fly') {
    const k = Math.min(1, (sim.t - st.t0) / FLIGHT), b = st.ball!, x0 = G.x + FROM.x
    b.x = x0 + (st.tx - x0) * k; b.y = G.y + (st.ty - G.y) * k; b.h = -FROM.y * (1 - k) + 4 * HIGH * k * (1 - k); b.turn += dt * 5
    if (k < 1) return
    b.h = 0; st.phase = 'roll'; st.left = G.roll; st.hit = new Set()
    for (const u of sim.units) if (u.alive && Math.hypot(u.x - b.x, u.y - b.y) < G.r) st.hit.add(u.id) // the landing has had its go at them
    sim.explode(b.x, b.y, G.r, G.dmg, null, 0.8); stoneOnWalls(sim, b, G.r, G.wall, 'khaki'); stoneOnWalls(sim, b, G.r, G.wall, 'olive')
  } else if (st.phase === 'roll') roll(sim, G, st, dt)
}
export function greatView(sim: Sim, G: GreatSpec): GreatView {
  const st = stateOf(sim, G), since = sim.t - st.t0
  // thrown over in a blink, held there a moment, then hauled back slowly
  const back = G.gap * 0.6, arm = st.n === 0 || st.phase === 'aim' ? 0 : st.phase === 'fly' ? Math.min(1, since / SNAP) : st.phase === 'roll' || st.quiet ? 1 : Math.max(0, Math.min(1, (st.next - sim.t - G.gap * 0.15) / back))
  return { x: G.x, y: G.y, arm, loaded: !st.quiet && (st.phase === 'aim' || (st.phase === 'idle' && arm <= 0)), hue: st.phase === 'aim' ? st.n : st.n + 1, quiet: st.quiet,
    mark: st.phase === 'aim' || st.phase === 'fly' ? { x: st.tx, y: st.ty, r: G.r, k: Math.min(1, (st.phase === 'aim' ? since : G.warn - FLIGHT + since) / G.warn) } : null, ball: st.ball, rest: st.rest }
}
