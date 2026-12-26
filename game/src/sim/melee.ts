// Hand weapons and arrows, for packs that arm men with them (a weapon family 'blade' or 'arrow' in the pack's
// stats.ts). The army men game has neither, so none of this runs there.
//   blade  its man runs at an enemy he sees and strikes him at arm's length. Cover doesn't help against a blow.
//          A charge (Weapon.charge) hits harder after a run-up, except against a man with a braced weapon.
//   arrow  loosed on the spot, comes down a moment later: it harms its man, or stands in the ground beside him.
import { behaviourOf, STATS } from '../data/stats'
import type { Pt } from './geom'
import type { Sim } from './sim'
import { wallBetween } from './siege'
import type { Arrow, Unit } from './types'

/** How far an enemy man leaves his post for someone he sees, px. */
const FOE_LEASH = 200
/** Room between two fighting men besides their own size, px, and how fast they make it, px a second. */
const ELBOW = 7, ELBOW_SPEED = 60
/** A man who can't get through to his enemy stands and waits this long before he tries again, s. */
const WAIT = 0.9
const away = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y)

/** Does he fight with a hand weapon? */
export const handToHand = (u: Unit) => behaviourOf(u.weapon).travel === 'melee'
/** Damage multiplier of weapon `w` against unit `u` (its counters hurt more). */
export const vsOf = (w: string, u: Unit) => STATS.weapons[w].vs?.[u.kind] ?? 1

/** Can he run straight from a to b? */
function openWay(sim: Sim, a: Pt, b: Pt, heavy: boolean) {
  const d = away(a, b), n = Math.ceil(d / 8), W = sim.world
  for (let i = 1; i < n; i++) { const x = a.x + ((b.x - a.x) * i) / n, y = a.y + ((b.y - a.y) * i) / n; if (W.shut(W.cellOf(x, y), heavy) || W.pointBlocked(x, y, heavy)) return false }
  return true
}
/** Is he ordered away from this enemy, to a spot well behind him? Then he turns his back and goes: a mistake can be called off. */
const PULL_BACK = 130
function pullsBack(s: Unit, t: Unit) {
  const to = s.path![s.path!.length - 1], d = away(s, to)
  return d > PULL_BACK && ((to.x - s.x) * (t.x - s.x) + (to.y - s.y) * (t.y - s.y)) / (d * (away(s, t) || 1)) < -0.25
}
/** Would he leave what he's doing for this enemy? On the way somewhere, only for one close by; at his post, for any
 *  within the spot he was told to hold (or his weapon's leash, if that's further). Someone shooting at him doubles it. */
function goesFor(sim: Sim, s: Unit, t: Unit) {
  const W = STATS.weapons[s.weapon], o = s.squad.order, k = s.attacker === t && sim.t - s.lastShotAt < 3 ? 2 : 1
  if (o.target === t && o.type !== 'escort') return true
  if (s.path && s.side === 'khaki' && pullsBack(s, t)) return false
  if (s.path) return away(s, t) < (W.notice ?? W.range) * k
  // the enemy never stands and stares: with nobody giving it orders, two waiting squads would face each other for ever
  if (s.side === 'olive' && away(s, t) < FOE_LEASH) return true
  const post = s.post ?? s.squad.home
  return away(post, t) < Math.max(W.leash ?? 0, o.sector?.spot?.r ?? 0) * k || away(s, t) < (W.notice ?? W.range)
}
const sizeOf = (u: Unit) => STATS.units[u.kind as keyof typeof STATS.units]?.size ?? 5
/** On his way in a man keeps clear of whoever he passes, so a fight spreads out instead of piling up on one spot. */
function elbows(sim: Sim, s: Unit, dt: number) {
  let px = 0, py = 0
  for (const u of sim.units) {
    if (u === s || !u.alive) continue
    const dx = s.x - u.x, dy = s.y - u.y, room = ELBOW + sizeOf(s) + sizeOf(u)
    if (Math.abs(dx) > room || Math.abs(dy) > room) continue
    const d = Math.hypot(dx, dy) || 1; if (d < room) { px += (dx / d) * (1 - d / room); py += (dy / d) * (1 - d / room) }
  }
  const l = Math.hypot(px, py); if (l < 0.05) return
  const k = (Math.min(1, l) * ELBOW_SPEED * dt) / l; s.x += px * k; s.y += py * k; sim.world.pushOut(s, sizeOf(s), s.armored)
}
/** A man with a hand weapon this tick. True: he is running at an enemy or fighting him, so he doesn't walk his path.
 *  was: he stood toe to toe with him a moment ago. */
export function meleeMove(sim: Sim, s: Unit, dt: number, was = false): boolean {
  const t = s.target
  if (!t || s.stay || s.squad.order.job || !goesFor(sim, s, t)) {
    // done with him: pick up the way he was going from where the fight took him, or go back to his post
    if (s.rush) {
      s.rush = undefined
      if (s.path?.length) sim.sendMan(s, s.path[s.path.length - 1], false)
      else if (s.post && away(s, s.post) > 24) sim.sendMan(s, s.post, false)
    }
    return false
  }
  const d = away(s, t), reach = sim.rangeOf(s)
  s.rush ??= { path: null, pi: 0, at: -9, x: s.x, y: s.y, wait: -9 }
  const R = s.rush
  // toe to toe: his feet stay put until one of them falls or his man gets out of reach
  if (d <= reach * (was ? 1 : 0.92) && !(sim.walls.length && wallBetween(sim, s, t))) { s.prog = undefined; s.planted = true; return true }
  if (sim.t < R.wait) return true
  elbows(sim, s, dt)
  if (sim.t >= R.at) {
    if (R.at > 0 && away(s, R) < 4 && d < reach * 3) { R.wait = sim.t + WAIT; R.at = R.wait; return true } // no way through the press: he bides his time
    R.at = sim.t + 0.4; R.x = s.x; R.y = s.y
    R.path = openWay(sim, s, t, s.armored) ? null : sim.world.findPath(s.x, s.y, t.x, t.y, 'aggressive', s.armored, s.side); R.pi = 0
  }
  let to: Pt = t
  if (R.path?.length) {
    while (R.pi < R.path.length - 1 && away(s, R.path[R.pi]) < 8) R.pi++
    to = R.path[R.pi]
  }
  const dd = away(s, to) || 1, stop = to === t ? Math.max(0, dd - reach * 0.8) / dd : 1
  sim.moveToward(s, s.x + (to.x - s.x) * stop, s.y + (to.y - s.y) * stop, dt)
  if (d > reach) sim.turn(s, Math.atan2(to.y - s.y, to.x - s.x), dt)
  return true
}
/** He strikes at t, within reach. */
export function blow(sim: Sim, s: Unit, t: Unit) {
  const W = STATS.weapons[s.weapon], C = W.charge
  const charge = !!C && (s.run ?? 0) >= C.after && !STATS.weapons[t.weapon]?.braced
  const hit = charge || sim.rand() < (W.accuracy ?? 1) * (1 - STATS.suppressedAccuracy * s.supp)
  s.cool = W.cooldown * sim.R(0.85, 1.2); s.run = 0
  sim.emit({ e: 'blow', x: (s.x + t.x) / 2, y: (s.y + t.y) / 2, side: s.side, weapon: s.weapon, hit, ...(charge ? { charge } : {}) })
  if (!hit) return
  sim.damage(t, W.damage * vsOf(s.weapon, t) * (t.armored ? W.vsArmor : 1) * (charge ? C.mult : 1) * sim.R(0.8, 1.2), 'melt', s)
}
/** He looses an arrow at t; p: the chance it finds him. */
export function loose(sim: Sim, s: Unit, t: Unit, p: number) {
  const W = STATS.weapons[s.weapon], hit = sim.rand() < p
  let x = t.x, y = t.y
  if (!hit) { const a = sim.rand() * Math.PI * 2, off = sim.R(9, 26); x += Math.cos(a) * off; y += Math.sin(a) * off * 0.8 }
  sim.arrows.push({ x: s.x, y: s.y, tx: x, ty: y, t0: sim.t, land: sim.t + away(s, { x, y }) / (W.flight ?? 300), side: s.side, target: t, hit, owner: s, weapon: s.weapon })
  sim.emit({ e: 'loose', x: s.x, y: s.y, side: s.side, weapon: s.weapon })
  s.cool = W.cooldown * sim.R(0.85, 1.2)
}
/** An arrow of a storm comes down: it hits the enemy it lands on, if there is one. */
function stormArrow(sim: Sim, a: Arrow) {
  const P = STATS.powers.arty, run = a.storm!
  let t: Unit | null = null, bd = P.radius
  for (const u of sim.units) { if (!u.alive || u.side === a.side) continue; const d = away(u, { x: a.tx, y: a.ty }); if (d < 40) { u.supp = Math.min(1, u.supp + 0.08); u.squad.compromisedUntil = sim.t + 6 } if (d < bd) { bd = d; t = u } }
  sim.emit({ e: 'arrowDown', x: a.tx, y: a.ty, a: Math.atan2(a.ty - a.y, a.tx - a.x), hit: !!t, side: a.side })
  if (t) { sim.damage(t, P.damage * sim.R(0.8, 1.2), 'melt', null); if (!t.alive) { run.kills++; sim.stats.artyBest = Math.max(sim.stats.artyBest, run.kills) } }
}
export function arrowsTick(sim: Sim) {
  for (const a of sim.arrows) {
    const t = a.target
    if (a.storm) { if (sim.t >= a.land) stormArrow(sim, a); continue }
    if (a.hit && t?.alive) { a.tx = t.x; a.ty = t.y } // aimed with a lead
    if (sim.t < a.land) continue
    const W = STATS.weapons[a.weapon], landed = a.hit && !!t?.alive
    sim.emit({ e: 'arrowDown', x: a.tx, y: a.ty, a: Math.atan2(a.ty - a.y, a.tx - a.x), hit: landed, side: a.side })
    if (t?.alive) { t.supp = Math.min(1, t.supp + (W.suppress ?? 0) * (landed ? 1 : 0.5)); t.lastShotAt = sim.t }
    if (landed) sim.damage(t!, W.damage * vsOf(a.weapon, t!) * (t!.armored ? W.vsArmor : 1) * sim.R(0.8, 1.2), 'melt', a.owner)
  }
  sim.arrows = sim.arrows.filter(a => sim.t < a.land)
}
