// A convoy: unarmed trucks that drive themselves along a road, for any mission that needs one.
// The trucks are real units (olive can see and shoot them, you escort one by pressing it),
// but the sim never moves them: the convoy does, on rails along its route.
// They roll only when it's safe (STATS.convoy): a khaki squad near the lead truck, no olive
// in sight of any truck, and, at the end of the road, the point they're heading for is khaki.
// Tank traps across the road stop them too, until engineers blow a gap.
import { STATS } from '../data/stats'
import { edgeDist } from '../sim/world'
import type { Pt } from '../sim/geom'
import { isCargo, type Sim } from '../sim/sim'
import type { RadioKind, Squad, Unit } from '../sim/types'

export type Halt = 'escort' | 'contact' | 'traps' | 'outpost' | 'arrived' | null
export interface Route { pts: Pt[]; len: number; slow: number }
interface Truck { u: Unit; route: Route; s: number; arrived: boolean }

export function route(pts: Pt[], slow = 1): Route { return { pts, len: polyLen(pts), slow } }
export function polyLen(P: Pt[]) { let l = 0; for (let i = 1; i < P.length; i++) l += Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y); return l }
export function polyAt(P: Pt[], d: number) {
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], l = Math.hypot(b.x - a.x, b.y - a.y)
    if (d <= l || i === P.length - 1) { const t = Math.max(0, Math.min(1, d / (l || 1))); return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, a: Math.atan2(b.y - a.y, b.x - a.x) } }
    d -= l
  }
  return { x: P[0].x, y: P[0].y, a: 0 }
}

const SAY: Record<string, string> = {
  contact: "Contact near the trucks! Holding until it's clear.",
  escort: 'We need an escort up here before we move.',
  outpost: 'The outpost is still olive. Take it and we roll in.',
  traps: 'Tank traps across the road! Get engineers up here to blow them.',
  arrived: 'Convoy is in. Supplies delivered!',
  go: 'Road is clear. Moving.',
}
/** The convoy's lines that open with a sound and icon: contact, delivered, rolling again. */
const KIND: Record<string, RadioKind | undefined> = { contact: 'contact', arrived: 'good', go: 'order' }
const TAG: Record<string, string> = { contact: 'HALTED: CONTACT', escort: 'WAITING FOR ESCORT', traps: 'HALTED: TANK TRAPS', outpost: 'WAITING: TAKE THE OUTPOST', arrived: 'DELIVERED', go: 'ROLLING' }

export class Convoy {
  readonly squad: Squad
  readonly trucks: Truck[] = []
  why: Halt = 'escort'
  private lastSay = -99

  /** n trucks lined up at the start of `main`, heading for point `dest` (they wait short of it until it's khaki).
   *  park: where trucks stand once they've arrived. */
  constructor(private sim: Sim, readonly main: Route, n: number, private dest: string, private park: Pt[], start = 40, readonly speed = STATS.convoy.speed) {
    const C = STATS.convoy, spots: Pt[] = []
    for (let i = 0; i < n; i++) spots.push(polyAt(main.pts, start + (n - 1 - i) * C.gap))
    this.squad = sim.makeSquad('khaki', 'convoy', 'Convoy', 'V', spots, spots.map(() => 'truck'))
    this.squad.members.forEach((u, i) => { this.trucks.push({ u, route: main, s: start + (n - 1 - i) * C.gap, arrived: false }); this.place(this.trucks[i]) })
    this.squad.status = TAG.escort
  }
  alive() { return this.trucks.filter(t => t.u.alive) }
  arrived() { return this.alive().filter(t => t.arrived).length }
  /** The truck furthest along that is still driving (or any survivor once they're all in). */
  lead(): Unit | null {
    let best: Truck | null = null
    for (const t of this.alive()) if (!t.arrived && (!best || t.s / t.route.len > best.s / best.route.len)) best = t
    return best?.u ?? this.alive()[0]?.u ?? null
  }
  /** How far the lead truck has got, 0 at the start to 1 at the end of its road. */
  progress() { const l = this.lead(); const t = this.trucks.find(q => q.u === l); return t ? (t.arrived ? 1 : t.s / t.route.len) : 0 }
  /** Has any truck come within r of p? (A trigger: "when the convoy reaches the bridge".) */
  reached(p: Pt, r = 60) { return this.alive().some(t => Math.hypot(t.u.x - p.x, t.u.y - p.y) < r) }

  /** Send every truck still on `from` and no further along than `upTo` onto `to` (the roads share their start). */
  reroute(from: Route, to: Route, upTo: number, shared: number) {
    for (const t of this.alive()) if (t.route === from && !t.arrived && t.s <= upTo) { t.route = to; t.s = Math.min(t.s, shared); this.place(t) }
  }

  /** Why would the convoy stop right now? */
  halt(): Halt {
    const sim = this.sim, C = STATS.convoy, tr = this.alive(), lead = this.lead()
    if (!tr.length) return null
    if (tr.every(t => t.arrived)) return 'arrived'
    const contact = sim.units.some(e => e.alive && e.side === 'olive' && sim.visK.has(e) && tr.some(t => (t.u.x - e.x) ** 2 + (t.u.y - e.y) ** 2 < C.contactRange ** 2))
    if (contact) return 'contact'
    const escort = !!lead && sim.units.some(m => m.alive && m.side === 'khaki' && !isCargo(m) && (m.x - lead.x) ** 2 + (m.y - lead.y) ** 2 < C.escortRange ** 2)
    if (!escort) return 'escort'
    const lt = this.trucks.find(t => t.u === lead)
    if (lt && this.trapAhead(lt)) return 'traps'
    if (lt && !this.open() && lt.s >= lt.route.len - C.outpostStop - 0.01) return 'outpost'
    return null
  }

  tick(dt: number) {
    const sim = this.sim, C = STATS.convoy, tr = this.alive()
    if (!tr.length) return
    const why = this.halt()
    if (why !== this.why) {
      if (sim.t - this.lastSay > 6 || why === 'arrived') {
        this.lastSay = sim.t
        sim.radio('Convoy', SAY[why ?? 'go'], { kind: KIND[why ?? 'go'] })
        const l = this.lead(); if (why === 'contact' && l) sim.callout(l.x, l.y, 'CONVOY HALTED', '#e27a3b')
      }
      this.why = why
    }
    this.squad.status = TAG[why ?? 'go']
    for (const t of tr) t.u.moving = false
    if (why) return
    const open = this.open()
    for (const t of tr) {
      if (t.arrived) continue
      // keep the gap to the truck in front on the same road
      if (tr.some(o => o !== t && o.route === t.route && !o.arrived && o.s > t.s && o.s - t.s < C.gap)) continue
      if (this.trapAhead(t)) continue
      const stop = open ? t.route.len : t.route.len - C.outpostStop
      t.s = Math.min(stop, t.s + this.speed * t.route.slow * dt); t.u.moving = true
      if (t.s >= t.route.len - 0.5) t.arrived = true
      this.place(t)
    }
  }
  private place(t: Truck) {
    if (t.arrived) { const i = this.trucks.indexOf(t), p = this.park[i % this.park.length]; t.u.x = p.x; t.u.y = p.y; t.u.face = -Math.PI / 2; return }
    const q = polyAt(t.route.pts, t.s); t.u.x = q.x; t.u.y = q.y; t.u.face = q.a
  }
  /** Are tank traps still standing across this truck's road, just ahead of it? */
  private trapAhead(t: Truck) {
    const ob = this.sim.world.trapOb
    if (!ob.length) return false
    const p = polyAt(t.route.pts, t.s + STATS.traps.stop)
    return ob.some(o => edgeDist(p, o) < 4)
  }
  /** Is the point at the end of the road khaki (or is there none)? Until it is, the trucks wait short of it. */
  private open() { const p = this.sim.points.find(q => q.id === this.dest); return !p || p.owner === 'khaki' }
  /** Put the trucks back on their road (after physics or a blast nudged them). */
  settle() { for (const t of this.alive()) this.place(t) }
}
