// Forts: walls and gates that can be broken, and the siege engines that break them. Only maps with a palisade on them
// (drawn in the map lab) have any, and only packs with a weapon that hurts walls (Weapon.wall in the pack's stats.ts)
// can break one, so none of this runs in the army men game.
//   wall    logs on end: nobody gets through, men see and shoot over it. Every stretch falls on its own and leaves a gap.
//   gate    the same, but weaker, and ordinary men can hack at it (slowly).
//   sappers (UnitRow.sapper) cut through any stretch by hand, slowly; swords only manage a gate.
//   ram     (UnitRow.engine 'ram') walks up to the wall it is sent to and pounds it.
//   thrower (UnitRow.engine 'thrower') stands off and throws stones: at the wall it is sent to, else at the nearest
//           manned tower, or stretch of wall while there is no way in, else at men. A stone takes its time: men on the move walk out from under it.
import { rowOf, STATS } from '../data/stats'
import { LINES } from '../data/lines'
import { segRect, type Pt } from './geom'
import type { Sim } from './sim'
import type { Squad, Unit, Wall } from './types'
import type { ObstacleSpec } from '../missions/types'

type Palisade = Extract<ObstacleSpec, { k: 'palisade' }>
/** A run of wall as the map draws it, cut into the stretches that fall one by one. A gate stays whole. */
export function stretches(o: Palisade): Palisade[] {
  if (o.gate) return [o]
  const flat = o.w >= o.h, n = Math.max(1, Math.round((flat ? o.w : o.h) / STATS.walls.stretch))
  return Array.from({ length: n }, (_, i) => (flat ? { ...o, x: o.x + (o.w * i) / n, w: o.w / n } : { ...o, y: o.y + (o.h * i) / n, h: o.h / n }))
}
/** Every stretch of wall and every gate on the map. */
export function buildWalls(sim: Sim): Wall[] {
  return sim.world.ob.filter(o => o.k === 'palisade').map((ob, i) => { const hp = ob.gate ? STATS.walls.gate : STATS.walls.hp; return { id: i + 1, ob, gate: !!ob.gate, own: !!ob.own, hp, max: hp, down: false, hitAt: -99 } })
}
const mid = (l: Pt[]) => ({ x: l.reduce((a, p) => a + p.x, 0) / l.length, y: l.reduce((a, p) => a + p.y, 0) / l.length })
export const wallMid = (w: Wall): Pt => ({ x: w.ob.x + w.ob.w / 2, y: w.ob.y + w.ob.h / 2 })
/** How far p is from the face of a wall. */
export const wallDist = (w: Wall, p: Pt) => Math.hypot(Math.max(w.ob.x - p.x, 0, p.x - w.ob.x - w.ob.w), Math.max(w.ob.y - p.y, 0, p.y - w.ob.y - w.ob.h))
/** The standing wall nearest to p, within `pad` px of it. */
export function wallAt(sim: Sim, p: Pt, pad: number, by?: Unit['side']): Wall | null {
  let best: Wall | null = null, bd = pad
  for (const w of sim.walls) { if (w.down || (by && !foeWall(w, by))) continue; const d = wallDist(w, p); if (d <= bd) { bd = d; best = w } }
  return best
}
/** Is it a wall this side wants down? Nobody breaks his own. */
export const foeWall = (w: Wall, side: Unit['side']) => w.own === (side === 'olive')
/** Is there a way in: has any of the wall round it come down? */
export const breached = (sim: Sim) => sim.walls.some(w => w.down)
/** Does a standing wall run between a and b? */
export const wallBetween = (sim: Sim, a: Pt, b: Pt) => sim.walls.some(w => !w.down && segRect(a.x, a.y, b.x, b.y, w.ob.x, w.ob.y, w.ob.x + w.ob.w, w.ob.y + w.ob.h))

/** Can he bring down any stretch of wall, not just a gate? */
export const breaker = (u: Unit) => !!(rowOf(u.kind).engine || rowOf(u.kind).sapper)
/** What he does to a wall: the damage of one blow or stone, 0 if he can do nothing to this one. */
const harm = (u: Unit, w: Wall) => (foeWall(w, u.side) && (w.gate || breaker(u)) ? STATS.weapons[u.weapon]?.wall ?? 0 : 0)
const engineOf = (u: Unit) => rowOf(u.kind).engine
/** Can anyone in the squad break this wall? */
export const canBreak = (sim: Sim, sq: Squad, w: Wall) => sim.aliveOf(sq).some(m => harm(m, w) > 0)

/** Where to stand to pound a wall: against its face, on the side they can walk to. */
function atWall(sim: Sim, w: Wall, m: Unit): { p: Pt; path: Pt[] } | null {
  const o = w.ob, off = rowOf(m.kind).size + 7, flat = o.w >= o.h, c = wallMid(w), W = sim.world
  let best: { p: Pt; path: Pt[] } | null = null, bl = Infinity
  for (const s of [-1, 1]) {
    const p = flat ? { x: c.x, y: s < 0 ? o.y - off : o.y + o.h + off } : { x: s < 0 ? o.x - off : o.x + o.w + off, y: c.y }
    if (p.x < 8 || p.y < 8 || p.x > sim.W - 8 || p.y > sim.H - 8) continue
    const path = W.findPath(m.x, m.y, p.x, p.y, 'aggressive', m.armored, m.side); if (!W.pathFound) continue
    let l = 0, at: Pt = m; for (const q of path) { l += Math.hypot(q.x - at.x, q.y - at.y); at = q }
    if (l < bl) { bl = l; best = { p, path } }
  }
  return best
}
/** Send a squad at a wall. A ram and men with blades go right up to it; a thrower stops as soon as it is in reach. */
export function orderWall(sim: Sim, sq: Squad, w: Wall, quiet = false): boolean {
  const al = sim.aliveOf(sq), lead = al.find(m => harm(m, w) > 0); if (w.down || !lead) return false
  const c = wallMid(w), to = atWall(sim, w, lead), far = engineOf(lead) === 'thrower', reach = STATS.weapons[lead.weapon].range * 0.92
  if (!to && !(far && wallDist(w, lead) < reach)) return false
  sim.issue(sq, 'move', to?.p.x ?? lead.x, to?.p.y ?? lead.y, true, null, { sector: null })
  sq.order.wall = w.id; sq.order.x = c.x; sq.order.y = c.y
  const flat = w.ob.w >= w.ob.h, n = al.length
  al.forEach((m, i) => {
    if (far) {
      // along the way there, up to the first spot in reach
      const path: Pt[] = []; let at: Pt = m
      if (wallDist(w, m) >= reach) for (const q of to!.path) {
        const d = Math.hypot(q.x - at.x, q.y - at.y), k = Math.max(1, Math.ceil(d / 12)); let done = false
        for (let j = 1; j <= k && !done; j++) { const p = { x: at.x + ((q.x - at.x) * j) / k, y: at.y + ((q.y - at.y) * j) / k }; if (wallDist(w, p) < reach) { path.push(p); done = true } }
        if (done) break
        path.push(q); at = q
      }
      m.path = path.length ? path : null; m.spot = m.post = path[path.length - 1] ?? { x: m.x, y: m.y }
    } else {
      // shoulder to shoulder along the gate, a second rank behind
      const row = Math.min(n, 5), s = ((i % row) - (row - 1) / 2) * 12, b = Math.floor(i / row) * 12, away = flat ? Math.sign(to!.p.y - c.y) : Math.sign(to!.p.x - c.x)
      const p = sim.world.openPoint(flat ? to!.p.x + s : to!.p.x + away * b, flat ? to!.p.y + away * b : to!.p.y + s)
      m.path = sim.world.findPath(m.x, m.y, p.x, p.y, 'aggressive', m.armored, m.side); m.spot = m.post = p
    }
    m.pi = 0
  })
  if (!quiet && sq.side === 'khaki') { sim.emit({ e: 'radio', from: sq.name, text: far ? LINES.siege.aim : w.gate ? LINES.siege.gate : LINES.siege.wall, cmd: true }); sim.emit({ e: 'orderFlash', x: c.x, y: c.y }) }
  return true
}

/** What an engine left to itself goes for. */
function ownAim(sim: Sim, s: Unit): Wall | Unit | null {
  const W = STATS.weapons[s.weapon]
  if (engineOf(s) === 'ram') return wallAt(sim, s, 40, s.side)
  if (!breached(sim)) { const w = wallAt(sim, s, W.range, s.side); if (w) return w }
  const near = W.near ?? 0; let best: Unit | null = null, bs = Infinity
  for (const e of s.side === 'khaki' ? sim.visK : sim.visO) {
    if (!e.alive) continue
    const d = Math.hypot(e.x - s.x, e.y - s.y); if (d > W.range || d < near) continue
    const k = d + (e.moving ? 160 : 0) - (sim.world.buildingAt(e)?.pill ? 250 : 0); if (k < bs) { bs = k; best = e }
  }
  return best
}
/** One man or engine this tick, after he has walked: at the wall he was sent to he strikes it. True: he is busy with it. */
export function siegeTick(sim: Sim, s: Unit, dt: number): boolean {
  const sq = s.squad, eng = engineOf(s), W = STATS.weapons[s.weapon]
  let w = sq.order.wall ? sim.walls.find(o => o.id === sq.order.wall && !o.down) ?? null : null
  if (sq.order.wall && !w) sq.order.wall = undefined
  if (s.path || (!eng && (!w || s.target || !harm(s, w)))) return false
  if (w && eng === 'thrower' && wallDist(w, s) > W.range) w = null
  const at: Wall | Unit | null = w ?? (eng ? ownAim(sim, s) : null); if (!at) return false
  const wall = 'ob' in at ? at : null, c = wall ? wallMid(wall) : (at as Unit)
  if (wall && eng !== 'thrower' && wallDist(wall, s) > W.range) return false
  s.planted = true; sim.turn(s, Math.atan2(c.y - s.y, c.x - s.x), dt * (eng ? 0.4 : 1))
  if (s.cool > 0 || (eng === 'thrower' && sim.t < (s.lastWalk ?? -9) + STATS.walls.setUp)) return true
  s.cool = W.cooldown * sim.R(0.92, 1.08); s.lastFired = sim.t; sq.compromisedUntil = sim.t + 6
  if (eng !== 'thrower') { hitWall(sim, wall!, harm(s, wall!) * sim.R(0.85, 1.15), s.side, !!eng, s); return true }
  const off = (W.scatter ?? 12) * Math.sqrt(sim.rand()), a = sim.rand() * Math.PI * 2, x = c.x + Math.cos(a) * off, y = c.y + Math.sin(a) * off, flight = 0.7 + Math.hypot(x - s.x, y - s.y) / (W.flight ?? 260)
  sim.shells.push({ x, y, land: sim.t + 0.35 + flight, r: W.splash ?? 26, dmg: W.splashDamage ?? 60, wall: W.wall ?? 0, side: s.side, ...(s.side === 'khaki' ? { run: { k: 'mortar', kills: 0, left: 1 } } : {}), thrown: { from: { x: s.x, y: s.y }, flight, arc: 150 } })
  sim.emit({ e: 'throw', x: s.x, y: s.y, side: s.side })
  return true
}
/** A stone comes down at p: the wall it lands on takes all of it, one close by half. */
export function stoneOnWalls(sim: Sim, p: Pt, r: number, dmg: number, side: Unit['side']) {
  for (const w of sim.walls) { if (w.down || !foeWall(w, side)) continue; const d = wallDist(w, p); if (d < 12) hitWall(sim, w, dmg, side, true); else if (d < r) hitWall(sim, w, dmg * 0.4, side, false) }
}
export function hitWall(sim: Sim, w: Wall, dmg: number, side: Unit['side'], big: boolean, by?: Unit) {
  if (w.down) return
  const c = by ? { x: Math.max(w.ob.x, Math.min(by.x, w.ob.x + w.ob.w)), y: Math.max(w.ob.y, Math.min(by.y, w.ob.y + w.ob.h)) } : wallMid(w)
  w.hp -= dmg; w.hitAt = sim.t; sim.emit({ e: 'wallHit', x: c.x, y: c.y, big })
  if (w.hp > 0) return
  const first = !breached(sim), m = wallMid(w)
  w.hp = 0; w.down = true; w.downAt = sim.t
  sim.world.removeObstacles([w.ob]); sim.emit({ e: 'wallDown', x: m.x, y: m.y, w: w.ob.w, h: w.ob.h })
  if (side === 'khaki') {
    sim.callout(m.x, m.y - 20, w.gate ? LINES.siege.gateDown : LINES.siege.breach, '#f3e3a6')
    if (first || w.gate) sim.radio('HQ', w.gate ? LINES.siege.gateOpen : LINES.siege.wayIn, { kind: 'good' })
  } else {
    sim.callout(m.x, m.y - 20, w.gate ? LINES.siege.gateDown : LINES.siege.breach, '#e27a3b')
    if (first || w.gate) sim.radio('HQ', w.gate ? LINES.siege.gateLost : LINES.siege.wallLost, { kind: 'loss' })
  }
  // whoever was sent to break it stands by for the next order where he is
  for (const q of sim.squads) if (q.order.wall === w.id) { q.order.wall = undefined; const al = sim.aliveOf(q); if (al.length) { const k = mid(al); q.order.x = k.x; q.order.y = k.y } }
}

/** The enemy before the player's own walls, about once a second. Rams go for the gates and throwers for the wall, one after
 *  another; until something gives, swordsmen hack at the nearest gate. The moment there is a way in, everybody goes for it. */
export function besiege(sim: Sim) {
  if (!sim.walls.some(w => w.own)) return
  const up = sim.walls.filter(w => w.own && !w.down), open = up.length < sim.walls.length
  for (const sq of sim.squads) {
    if (sq.side !== 'olive' || sq.ai !== 'assault') continue
    const al = sim.aliveOf(sq); if (!al.length || sq.order.wall) continue
    const c = mid(al), eng = engineOf(al[0]), near = (l: Wall[]) => l.reduce<Wall | null>((a, w) => (!a || wallDist(w, c) < wallDist(a, c) ? w : a), null)
    if (eng) { const w = eng === 'ram' ? near(up.filter(o => o.gate)) ?? near(up) : near(up); if (w && (!open || wallDist(w, c) < 420)) orderWall(sim, sq, w, true); continue }
    if (open) { if (!sq.stormed) { sq.stormed = true; const p = sim.waveTarget(); sim.issue(sq, 'attack', p.x, p.y, true, null, { sector: null }) } continue }
    if (al.some(m => m.target)) continue
    const g = near(up.filter(o => o.gate)); if (g && wallDist(g, c) < 260 && canBreak(sim, sq, g)) orderWall(sim, sq, g, true)
  }
}
