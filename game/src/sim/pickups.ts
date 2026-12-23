// Crates the enemy leaves behind. One in every STATS.pickups.everyVehicle tanks and trucks destroyed drops one,
// and one in every STATS.pickups.every squads wiped out (0: never). Walk a squad over one to take it.
//   health: the squad wins back a share of its full strength, wounds first, then missing men. A squad with nothing
//           to gain leaves it lying for one that has.
//   cp:     command points, for any squad to take, unless you hold all you can.
import { rowOf, STATS, type UnitKind } from '../data/stats'
import { line as fillLine, LINES } from '../data/lines'
import type { Pt } from './geom'
import type { Sim } from './sim'
import type { Pickup, PickupKind, Squad, Unit } from './types'

const TAKERS = new Set(['rifle', 'special', 'para'])

/** What the next crate holds: every STATS.pickups.cpEvery-th is command points, where the mission has anything to spend them on. */
function nextKind(sim: Sim): PickupKind {
  const n = STATS.pickups.cpEvery
  return ++sim.cratesDropped && n > 0 && sim.cratesDropped % n === 0 && sim.powers.some(k => STATS.powers[k].kind === 'cp') ? 'cp' : 'health'
}
export function dropPickup(sim: Sim, x: number, y: number, k: PickupKind = nextKind(sim)) {
  // clear of the map's edge (trucks burn right on it) and somewhere a man can stand
  const p = sim.world.openPoint(Math.min(sim.W - 40, Math.max(40, x)), Math.min(sim.H - 40, Math.max(40, y)))
  sim.pickups.push({ k, x: p.x, y: p.y, t0: sim.t, until: sim.t + STATS.pickups.life })
  if (!sim.pickupTold[k]) { sim.pickupTold[k] = true; sim.radio('HQ', k === 'cp' ? LINES.command.cpDropped : LINES.command.crateDropped, { kind: 'good' }) }
}

/** An enemy tank or truck is destroyed. */
export function vehicleDown(sim: Sim, x: number, y: number) {
  const n = STATS.pickups.everyVehicle
  if (++sim.vehiclesDown && n > 0 && sim.vehiclesDown % n === 0) dropPickup(sim, x, y)
}
/** An enemy fell: was he the last of a squad that leaves a crate? */
export function squadDown(sim: Sim, u: Unit) {
  if (u.squad.members.some(m => m.alive)) return
  const n = STATS.pickups.every
  if (++sim.squadsDown && n > 0 && sim.squadsDown % n === 0) dropPickup(sim, u.x, u.y)
}

/** The men it has lost: who it was made of, less who is left. */
export function missing(sq: Squad): UnitKind[] {
  const out = sq.kinds.slice()
  for (const m of sq.members) if (m.alive) { const i = out.indexOf(m.kind); if (i >= 0) out.splice(i, 1) }
  return out
}
/** Would this crate do the squad any good? */
const wants = (sim: Sim, c: Pickup, sq: Squad) => c.k === 'cp' ? sim.cp < STATS.commandPoints.max : sq.members.some(m => m.alive && m.hp < m.maxHp) || missing(sq).length > 0

/** Give a squad `share` of its full strength back. Returns how many men came back. */
export function patchUp(sim: Sim, sq: Squad, share: number, at: Pt): number {
  let left = share * sq.kinds.reduce((n, k) => n + rowOf(k).hp, 0), back = 0
  const lost = missing(sq)
  sq.members = sq.members.filter(m => m.alive)
  for (const m of sq.members.slice().sort((a, b) => a.hp - b.hp)) { const n = Math.min(left, m.maxHp - m.hp); m.hp += n; left -= n }
  for (const [i, kind] of lost.entries()) {
    if (left < 1) break
    const heavy = rowOf(kind).armor === 'armor', round = (c: Pt, r: number) => sim.world.openPoint(c.x + Math.cos(i * 2.4) * r, c.y + Math.sin(i * 2.4) * r, heavy)
    const p = round(at, 12), m = sim.makeUnit(sq.side, kind, p.x, p.y, sq)
    m.hp = Math.min(m.maxHp, left); left -= m.hp; back++
    sq.members.push(m)
    sim.sendMan(m, round(sq.order, 24)) // he falls in beside his squad, wherever it is headed
  }
  return back
}

export function pickupsTick(sim: Sim) {
  if (!sim.pickups.length) return
  const P = STATS.pickups, fetching = Math.floor(sim.t * 2) !== Math.floor((sim.t - 1 / 60) * 2) // twice a second
  sim.pickups = sim.pickups.filter(c => {
    if (sim.t >= c.until) return false
    const taker = nearest(sim, c, P.reach)
    if (!taker) { if (fetching) fetch(sim, c); return true }
    sim.emit({ e: 'sfx', kind: 'pickup', x: c.x, y: c.y })
    if (c.k === 'cp') {
      sim.addCp(P.cp)
      sim.callout(c.x, c.y, fillLine(LINES.callouts.cp, { n: P.cp }), '#8fc7ea')
      sim.say(taker.squad, 'cpCrate', LINES.squad.cpCrate, 6)
      return false
    }
    const back = patchUp(sim, taker.squad, P.share, c)
    sim.callout(c.x, c.y, back ? fillLine(LINES.callouts.manBack, { n: back }) : LINES.callouts.patchedUp, '#b9d98a')
    sim.say(taker.squad, 'crate', LINES.squad.crate, 6)
    return false
  })
}
/** Nobody is on it: the nearest man of a quiet squad that wants it runs over, then goes back to his place. */
function fetch(sim: Sim, c: Pickup) {
  const m = nearest(sim, c, STATS.pickups.fetch, u => !c.shut?.includes(u.squad.id) && u.squad.members.every(q => !q.alive || (!q.path && !q.target)))
  if (!m) return
  sim.sendMan(m, c, false)
  const end = m.path?.[m.path.length - 1]
  if (!end || Math.hypot(end.x - c.x, end.y - c.y) > STATS.pickups.reach) { m.path = null; (c.shut ??= []).push(m.squad.id) }
}
function nearest(sim: Sim, c: Pickup, reach: number, ok?: (u: Unit) => boolean): Unit | null {
  let best: Unit | null = null, bd = reach
  for (const u of sim.units) {
    if (!u.alive || u.side !== 'khaki' || !TAKERS.has(u.squad.role)) continue
    const d = Math.hypot(u.x - c.x, u.y - c.y)
    if (d < bd && wants(sim, c, u.squad) && (!ok || ok(u))) { bd = d; best = u }
  }
  return best
}
