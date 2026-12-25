// Allies: khaki squads on the map that you don't command (role 'ally'). They are placed in the map lab
// like olive squads (a GarrisonSpec with ally: true) and run on a script, like olive does:
//   - no route: they dig in where they stand and hold;
//   - a route: they push through its stops once, in order, fighting as they go, and hold the last;
//   - cut off: they hold where they stand until one of your men reaches them with no olive close,
//     which frees them (command points, the radio cheers) and starts their route, if they have one;
//   - at: they turn up that many seconds in, where they were placed (say, at the map's edge);
//   - a route ending at an objective that isn't ours (its last stop in or by the circle): they storm it,
//     getting into the circle and staying there until it's taken;
//   - every: they keep coming: a fresh squad like it turns up at its spot every that many seconds,
//     for as long as the battle lasts, but never more than STATS.allies.waveMax of them out at once;
//   - bazookas: a squad carrying them (once free) hunts olive tanks, the nearest first, wherever they
//     are; with no olive tank left (and none still to come) its job is done: it walks back to your
//     start area (the trucks there) and leaves the field.
// They wear blue-gray plastic, get no squad card and keep off the radio but for these lines.
// Losing them never loses the mission and never counts against you.
import { behaviourOfKind, STATS } from '../data/stats'
import { line, LINES } from '../data/lines'
import type { GarrisonSpec } from '../data/maps'
import { centroid, type Sim } from '../sim/sim'
import { sectorName } from '../sim/sectors'
import type { Squad } from '../sim/types'

/** Put the map's allies on it (now, or at their time). */
export function allies(sim: Sim, list: GarrisonSpec[]) {
  for (const g of list.filter(q => q.ally)) {
    if (g.at && g.at > 0) sim.script.after(g.at, () => { const sq = placeAlly(sim, g); sim.radio('HQ', line(LINES.allies.coming, { squad: sq.name, s: sectorName(sim.sectorOf(centroid(sq.members))) }), { kind: 'arrive' }) }, `${g.name} arrives`)
    else placeAlly(sim, g)
    if (g.every && g.every > 0 && !g.cut) keepComing(sim, g)
  }
}

/** An ally that keeps coming: a fresh squad like it every `every` seconds after the first, numbered
 *  (Lancer 2, Lancer 3...), while fewer than STATS.allies.waveMax of them are still standing. Only the
 *  first one's arrival is on the radio. */
function keepComing(sim: Sim, g: GarrisonSpec) {
  let n = 1
  const out: Squad[] = []
  sim.script.every(g.every!, () => {
    for (let i = out.length - 1; i >= 0; i--) if (!sim.aliveOf(out[i]).length) out.splice(i, 1)
    const first = sim.squads.find(q => q.role === 'ally' && q.name === g.name && sim.aliveOf(q).length)
    if (out.length + (first ? 1 : 0) >= STATS.allies.waveMax) return
    n++
    out.push(placeAlly(sim, { ...g, name: `${g.name} ${n}` }))
  }, { from: (g.at ?? 0) + g.every!, name: `${g.name} keep coming` })
}

/** One ally squad, on its spots, starting its script. */
export function placeAlly(sim: Sim, g: GarrisonSpec): Squad {
  const full = sim.muster(g.men.map(m => sim.world.openPoint(m.x, m.y)), g.men.map(m => m.k))
  const sq = sim.makeSquad('khaki', 'ally', g.name, g.key, full.spots, full.kinds)
  if ((g.route?.length ?? 0) >= 2) sq.route = g.route!.map(p => ({ x: p.x, y: p.y }))
  sq.wp = 0
  if (g.cut) {
    sq.cutOff = true; sim.stats.holdouts++
    const c = centroid(sq.members); sim.issue(sq, 'defend', c.x, c.y, true)
    sim.alert('HQ', line(LINES.allies.cutOff, { squad: sq.name, s: sectorName(sim.sectorOf(c)) }), 'holdouts')
  } else go(sim, sq)
  return sq
}

/** Off it goes: the next stop of its route, or (none left) hold where it is. */
function go(sim: Sim, sq: Squad) {
  const al = sim.aliveOf(sq); if (!al.length) return
  const r = sq.route
  if (r && sq.wp < r.length - 1) { sq.wp++; const w = r[sq.wp]; sim.issue(sq, 'attack', w.x, w.y, true); return }
  sq.wp = r ? r.length : 0
  const c = centroid(al), pt = stormed(sim, c)
  if (pt) { sim.issue(sq, 'attack', pt.x, pt.y, true); return }
  sim.issue(sq, 'defend', c.x, c.y, true)
}

/** An objective that isn't ours yet at the end of an ally's route (its last stop is in or by its circle): the
 *  squad goes into the circle and stays there until it's taken. */
function stormed(sim: Sim, at: { x: number; y: number }) {
  return sim.points.find(p => !p.base && p.owner !== 'khaki' && Math.hypot(p.x - at.x, p.y - at.y) <= p.r + STATS.allies.storm) ?? null
}

/** Every half second or so: free cut-off squads your men have reached, and walk the others on. */
/** moreArmor: olive tanks are still to come (waves not in yet), so allied bazookas stay on. */
export function alliesTick(sim: Sim, moreArmor: () => boolean = () => false) {
  const A = STATS.allies
  for (const sq of sim.squads) {
    if (sq.role !== 'ally') continue
    const al = sim.aliveOf(sq); if (!al.length) continue
    const c = centroid(al)
    if (sq.cutOff) {
      const mine = sim.units.some(u => u.alive && u.side === 'khaki' && u.squad.role !== 'ally' && u.squad.role !== 'convoy' && Math.hypot(u.x - c.x, u.y - c.y) <= A.reach)
      const olive = sim.units.some(u => u.alive && u.side === 'olive' && Math.hypot(u.x - c.x, u.y - c.y) <= A.clear)
      if (!mine || olive) continue
      sq.cutOff = false; sim.stats.rescued++; sim.addCp(A.reward)
      sim.callout(c.x, c.y - 20, line(LINES.callouts.allyFreed, { squad: sq.name.toUpperCase(), n: A.reward }), '#e6d39e')
      sim.radio(sq.name, sq.route ? LINES.allies.freedMoving : LINES.allies.freed, { kind: 'arrive' })
      go(sim, sq); continue
    }
    if (sq.leaving) { leave(sim, sq, al); continue }
    if (hunt(sim, sq, al, c, moreArmor)) continue
    // a route: on to the next stop once there with nobody left to shoot at
    const r = sq.route
    if (r && sq.wp < r.length && sq.arrived && !al.some(m => m.target?.alive)) { go(sim, sq); continue }
    // at the end of the route by an objective still to take: back into its circle if they've drifted out
    const pt = r && sq.wp >= r.length ? stormed(sim, r[r.length - 1]) : null
    if (pt && sq.arrived && !al.some(m => Math.hypot(m.x - pt.x, m.y - pt.y) < pt.r)) sim.issue(sq, 'attack', pt.x, pt.y, true)
  }
}

/** Allied bazookas go after olive armor: the nearest olive tank, wherever it is, aimed afresh every
 *  STATS.allies.retask seconds. With none left they carry on with their route (or hold). */
function hunt(sim: Sim, sq: Squad, al: Squad['members'], c: { x: number; y: number }, moreArmor: () => boolean): boolean {
  if (!al.some(m => behaviourOfKind(m.kind).callsAs === 'bazooka')) return false
  const tanks = sim.units.filter(u => u.alive && u.side === 'olive' && u.armored)
  if (!tanks.length) {
    if (!sq.hunting) return false
    sq.hunting = false
    // the job's done: back to the trucks at the start area, and off the field
    if (!moreArmor()) {
      const r = sim.mission.anchors.rally ?? { x: c.x, y: sim.H - 4 }
      sq.leaving = { x: r.x, y: r.y }
      sim.radio(sq.name, line(LINES.allies.huntDone, { squad: sq.name }), { kind: 'good' })
      sim.issue(sq, 'move', sq.leaving.x, sq.leaving.y, true)
      return true
    }
    // back to the stop it was heading for (or, with no route, hold here)
    if (sq.route && sq.wp > 0 && sq.wp < sq.route.length) { const w = sq.route[sq.wp]; sim.issue(sq, 'attack', w.x, w.y, true) } else go(sim, sq)
    return true
  }
  const t = tanks.reduce((a, b) => (Math.hypot(a.x - c.x, a.y - c.y) <= Math.hypot(b.x - c.x, b.y - c.y) ? a : b))
  if (!sq.hunting) sim.radio(sq.name, LINES.allies.hunting)
  if (!sq.hunting || sq.order.target !== t || sim.t - sq.order.at >= STATS.allies.retask) sim.issue(sq, 'attack', t.x, t.y, true, t)
  sq.hunting = true
  return true
}

/** Pulling out: once at the start area's trucks, the squad is gone (not lost: it left). */
function leave(sim: Sim, sq: Squad, al: Squad['members']) {
  const e = sq.leaving!
  if (al.some(m => Math.hypot(m.x - e.x, m.y - e.y) > STATS.allies.exit)) {
    if (sq.arrived) sim.issue(sq, 'move', e.x, e.y, true)
    return
  }
  const c = centroid(al)
  for (const m of al) m.alive = false
  const out = new Set(sq.members)
  sim.units = sim.units.filter(u => !out.has(u))
  sim.squads = sim.squads.filter(q => q !== sq)
  sim.callout(c.x, c.y, line(LINES.callouts.allyOut, { squad: sq.name.toUpperCase() }), '#e6d39e')
}
