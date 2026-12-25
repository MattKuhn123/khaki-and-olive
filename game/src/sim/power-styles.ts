// Powers a pack swaps for its own kind (data/power-styles.ts). Every power left out of POWER_STYLES
// plays the usual way in sim.ts, so with an empty list none of this runs.
//   uav: scan     a ring that opens out from the mark and shows every enemy inside it
//   smoke: dome   a shield: enemy shots and shells from outside stop at it, your men shoot out. An enemy who
//                 walks in can shoot inside.
//   supply: pod   the same crate, slammed down from orbit
//   arty: beams   the same salvo, as beams from orbit
//   air: sweep    one beam that travels along the line, burning what it crosses
//   napalm: emp   a pulse that freezes every enemy in the ring
//   para: pods    each man lands in a pod that crushes the enemy under it
//   heli: turret  a gun that lands on the mark and guards it for a while
//   supply: wagon the same crate, brought by a wagon (only looks different)
//   arty: volley  a storm of arrows in place of shells: each one that comes down on an enemy hits him alone
//   air: stones   big stones thrown from off the map, along the line, one after another
//   napalm: pitch pots of burning pitch thrown the same way
import { POWER_STYLES } from '../data/power-styles'
import { STATS, type PowerId } from '../data/stats'
import { artySpread, heliSpotFree, runSpots, type Sim } from './sim'
import type { Pt } from './geom'
import type { BlastRun, Side, Unit } from './types'

export interface PowerStyles {
  /** open: seconds the ring takes to reach its full size */
  uav?: { as: 'scan'; open: number }
  smoke?: { as: 'dome' }
  supply?: { as: 'pod' } | { as: 'wagon' }
  /** width: how wide each beam is drawn, px */
  arty?: { as: 'beams'; width: number } | { as: 'volley' }
  /** delay: seconds before it starts. speed: px/s along the line. width: px it reaches each side. damage: to anything it
   *  crosses, a second. vsArmor: share of that a tank takes. */
  air?: { as: 'sweep'; delay: number; speed: number; width: number; damage: number; vsArmor: number } | Thrown<'stones'>
  /** delay: seconds before the pulse. freeze / freezeArmor: seconds men and tanks stand frozen. */
  napalm?: { as: 'emp'; delay: number; radius: number; freeze: number; freezeArmor: number } | Thrown<'pitch'>
  /** crush: px round each pod it hits. damage: what it does there. */
  para?: { as: 'pods'; crush: number; damage: number }
  /** fall: seconds until it lands. rate: seconds between shots. vsArmor: share of the damage a tank takes. */
  heli?: { as: 'turret'; fall: number; duration: number; range: number; rate: number; accuracy: number; damage: number; vsArmor: number; pin: number }
}

/** delay: seconds before the first comes down. gap: seconds between them. flight: seconds one is in the air. */
interface Thrown<K> { as: K; delay: number; gap: number; flight: number }

export interface Dome { x: number; y: number; r: number; t0: number; until: number }
export interface Sweep { x0: number; y0: number; x1: number; y1: number; x: number; y: number; t0: number; start: number; end: number; run: BlastRun; burnt: number }
export interface Emp { x: number; y: number; r: number; t0: number; at: number; done: boolean }
export interface Turret { x: number; y: number; t0: number; land: number; until: number; face: number; cool: number; down: boolean; lastShot: number }

export const domeUp = (sim: Sim, d: Dome) => sim.t >= d.t0 && sim.t < d.until
const inside = (d: Dome, p: Pt) => (p.x - d.x) ** 2 + (p.y - d.y) ** 2 < d.r * d.r

/** Where an enemy shot from a to b stops on a shield, or null when nothing is in its way. Yours pass through. */
export function domeStop(sim: Sim, side: Side, a: Pt, b: Pt): Pt | null {
  if (side !== 'olive') return null
  let best: Pt | null = null, bt = 2
  for (const d of sim.domes) {
    if (!domeUp(sim, d) || inside(d, a)) continue
    const dx = b.x - a.x, dy = b.y - a.y, fx = a.x - d.x, fy = a.y - d.y
    const A = dx * dx + dy * dy, B = 2 * (fx * dx + fy * dy), C = fx * fx + fy * fy - d.r * d.r, D = B * B - 4 * A * C
    if (A < 0.01 || D < 0) continue
    const t = (-B - Math.sqrt(D)) / (2 * A)
    if (t >= 0 && t <= 1 && t < bt) { bt = t; best = { x: a.x + dx * t, y: a.y + dy * t } }
  }
  return best
}
/** Is `u` under a shield that a blast at (x, y) is outside of? */
export const domeCovers = (sim: Sim, x: number, y: number, u: Pt) => sim.domes.some(d => domeUp(sim, d) && inside(d, u) && !inside(d, { x, y }))
/** An enemy shell coming down on a shield bursts on it. */
export const domeRoof = (sim: Sim, p: Pt) => sim.domes.some(d => domeUp(sim, d) && inside(d, p))
export const frozen = (sim: Sim, u: Unit) => (u.frozenUntil ?? 0) > sim.t

/** A point `d` px from p towards your own base: where things thrown at p come from. */
function fromHome(sim: Sim, p: Pt, d: number): Pt { const h = sim.hq(), dx = h.x - p.x, dy = h.y - p.y, L = Math.hypot(dx, dy) || 1; return { x: p.x + (dx / L) * d, y: p.y + (dy / L) * d } }

/** Calls power `k` its pack's way. False: it has no style of its own (or only looks different), so sim.ts plays it. */
export function callStyled(sim: Sim, k: PowerId, p: Pt, to?: Pt): boolean {
  const S = POWER_STYLES
  if (k === 'smoke' && S.smoke) {
    const P = STATS.powers.smoke
    sim.domes.push({ x: p.x, y: p.y, r: P.radius, t0: sim.t + P.fadeIn, until: sim.t + P.fadeIn + P.duration })
  } else if (k === 'arty' && S.arty?.as === 'volley') {
    const P = STATS.powers.arty, sp = artySpread(p, to), run: BlastRun = { k: 'arty', kills: 0, left: P.shells }, back = fromHome(sim, p, 420)
    for (let i = 0; i < P.shells; i++) {
      const a = sim.rand() * Math.PI * 2, r = Math.sqrt(sim.rand()) * sp, tx = p.x + Math.cos(a) * r, ty = p.y + Math.sin(a) * r * 0.85, land = sim.t + P.delay + i * P.gap
      sim.arrows.push({ x: back.x + (tx - p.x), y: back.y + (ty - p.y), tx, ty, t0: land - 1.1, land, side: 'khaki', target: null, hit: false, owner: null, weapon: '', storm: run })
    }
  } else if (k === 'air' && S.air?.as === 'stones') {
    const P = STATS.powers.air, T = S.air, run: BlastRun = { k: 'air', kills: 0, left: P.bombs }
    runSpots('air', p, to).forEach((q, i) => { const x = q.x + sim.R(-P.scatter, P.scatter), y = q.y + sim.R(-P.scatter, P.scatter); sim.shells.push({ x, y, land: sim.t + T.delay + i * T.gap, r: P.radius, dmg: P.damage, run, wall: STATS.walls.stones, thrown: { from: fromHome(sim, { x, y }, 700), flight: T.flight } }) })
  } else if (k === 'napalm' && S.napalm?.as === 'pitch') {
    const T = S.napalm
    runSpots('napalm', p, to).forEach((q, i) => sim.shells.push({ x: q.x + sim.R(-8, 8), y: q.y + sim.R(-8, 8), land: sim.t + T.delay + i * T.gap, napalm: true, thrown: { from: fromHome(sim, q, 700), flight: T.flight, fire: true } }))
  } else if (k === 'air' && S.air?.as === 'sweep') {
    const spots = runSpots('air', p, to), a = spots[0], b = spots[spots.length - 1], start = sim.t + S.air.delay
    sim.sweeps.push({ x0: a.x, y0: a.y, x1: b.x, y1: b.y, x: a.x, y: a.y, t0: sim.t, start, end: start + Math.max(0.1, Math.hypot(b.x - a.x, b.y - a.y) / S.air.speed), run: { k: 'air', kills: 0, left: 1 }, burnt: 0 })
  } else if (k === 'napalm' && S.napalm?.as === 'emp') {
    sim.emps.push({ x: p.x, y: p.y, r: S.napalm.radius, t0: sim.t, at: sim.t + S.napalm.delay, done: false })
  } else if (k === 'para' && S.para) {
    const P = STATS.powers.para
    sim.paraFall.push({ pts: sim.dropRing(p), t0: sim.t, land: sim.t + P.fall })
  } else if (k === 'heli' && S.heli) {
    const at = heliSpotFree(sim, p)
    sim.turrets.push({ x: at.x, y: at.y, t0: sim.t, land: sim.t + S.heli.fall, until: sim.t + S.heli.fall + S.heli.duration, face: 0, cool: 0, down: false, lastShot: -9 })
  } else return false
  return true
}

/** A pod hits the ground: whatever enemy is under it is crushed. */
export function podLand(sim: Sim, p: Pt) {
  const P = POWER_STYLES.para
  if (P) sim.explode(p.x, p.y, P.crush, P.damage, null, 0.5, 'khaki', true)
}

export function stylesTick(sim: Sim, dt: number) {
  if (sim.domes.length) sim.domes = sim.domes.filter(d => sim.t < d.until)
  if (sim.sweeps.length) sweepsTick(sim, dt)
  if (sim.emps.length) empsTick(sim)
  if (sim.turrets.length) turretsTick(sim, dt)
}
function sweepsTick(sim: Sim, dt: number) {
  const P = POWER_STYLES.air; if (P?.as !== 'sweep') return
  for (const s of sim.sweeps) {
    if (sim.t < s.start) continue
    if (!s.burnt) sim.emit({ e: 'sfx', kind: 'beam', x: s.x0, y: s.y0 })
    const f = Math.min(1, (sim.t - s.start) / (s.end - s.start)), far = Math.hypot(s.x1 - s.x0, s.y1 - s.y0) * f
    s.x = s.x0 + (s.x1 - s.x0) * f; s.y = s.y0 + (s.y1 - s.y0) * f
    if (far >= s.burnt) { s.burnt = far + 16; sim.emit({ e: 'decal', k: 'scorch', x: s.x, y: s.y, r: P.width * 1.1 }) }
    sim.beamBurn(s.x, s.y, P.width, P.damage * dt, P.vsArmor, s.run)
  }
  for (const s of sim.sweeps) if (sim.t >= s.end) sim.stats.airBest = Math.max(sim.stats.airBest, s.run.kills)
  sim.sweeps = sim.sweeps.filter(s => sim.t < s.end)
}
function empsTick(sim: Sim) {
  const P = POWER_STYLES.napalm; if (P?.as !== 'emp') return
  for (const e of sim.emps) if (!e.done && sim.t >= e.at) {
    e.done = true
    sim.emit({ e: 'sfx', kind: 'emp', x: e.x, y: e.y })
    for (const u of sim.units) if (u.alive && u.side === 'olive' && Math.hypot(u.x - e.x, u.y - e.y) < e.r) u.frozenUntil = sim.t + (u.armored ? P.freezeArmor : P.freeze)
  }
  sim.emps = sim.emps.filter(e => sim.t < e.at + 1)
}
function turretsTick(sim: Sim, dt: number) {
  const P = POWER_STYLES.heli!
  for (const g of sim.turrets) {
    if (sim.t < g.land) continue
    if (!g.down) { g.down = true; sim.explode(g.x, g.y, 24, 120, null, 0.5, 'khaki', true); sim.emit({ e: 'explosion', x: g.x, y: g.y, r: 24, small: true }); sim.turretLanded() }
    g.cool -= dt
    if (g.cool > 0) continue
    let t: Unit | null = null, bd = P.range
    for (const u of sim.units) { if (!u.alive || u.side !== 'olive') continue; const d = Math.hypot(u.x - g.x, u.y - g.y); if (d < bd && sim.los(g, u)) { bd = d; t = u } }
    if (!t) { g.cool = 0.15; continue }
    g.cool = P.rate; g.face = Math.atan2(t.y - g.y, t.x - g.x); g.lastShot = sim.t
    const hit = sim.rand() < P.accuracy, off = () => (hit ? 0 : sim.R(-14, 14))
    sim.emit({ e: 'shot', x1: g.x, y1: g.y, x2: t.x + off(), y2: t.y + off(), side: 'khaki', weapon: 'minigun', hit, from: 'turret' })
    t.lastShotAt = sim.t; t.squad.compromisedUntil = sim.t + 6
    if (!t.armored) t.supp = Math.min(1, t.supp + P.pin)
    if (!hit) continue
    if (t.armored) sim.emit({ e: 'spark', x: t.x, y: t.y })
    sim.damage(t, P.damage * (t.armored ? P.vsArmor : 1) * sim.R(0.8, 1.2), 'melt', null)
  }
  sim.turrets = sim.turrets.filter(g => sim.t < g.until)
}
