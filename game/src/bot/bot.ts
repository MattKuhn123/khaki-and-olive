// Scripted players for headless test games. They play roughly like a person
// would: take the Mast, then the Well, then hold both and answer what olive sends.
import { familyOf, type PowerId, type SpecialId } from '../data/stats'
import { flakOver } from '../sim/emplacements'
import { centroid, Sim } from '../sim/sim'
import type { Squad } from '../sim/types'
import { hasEngineers } from '../sim/jobs'
import { sectorName } from '../sim/sectors'
import type { MissionDef } from '../missions/types'
import { polyAt, polyLen, type Convoy } from '../missions/convoy'
import { BRIDGE, ROAD } from '../missions/frostbite'

/** grunts: riflemen only, no powers. army: every unit, no powers. commander: every unit and the standard powers. */
export type BotStyle = 'commander' | 'army' | 'grunts'

export interface GameResult { seed: number; style: BotStyle; result: 'win' | 'lose' | 'timeout'; time: number; riflesLost: number; specialsLost: number; specialsCalled: number; oliveLost: number; wave: number }

/** watch: called with the new sim before play starts (the map lab counts where men fall). */
export function runBotGame(mission: MissionDef, seed: number, style: BotStyle, maxTime = 30 * 60, watch?: (sim: Sim) => void): GameResult {
  const powers: PowerId[] = style === 'commander' ? mission.standardPowers : []
  const sim = new Sim(mission, { seed, powers, events: false })
  watch?.(sim)
  const bot = new Bot(sim, style)
  while (!sim.over && sim.t < maxTime) {
    sim.tick()
    if (Math.floor(sim.t * 2) !== Math.floor((sim.t - 1 / 60) * 2)) bot.think()
  }
  return {
    seed, style, result: sim.over ? sim.over.result : 'timeout', time: sim.t,
    riflesLost: sim.stats.riflesLost, specialsLost: sim.stats.specialsLost, specialsCalled: sim.stats.specialsCalled, oliveLost: sim.stats.oLost, wave: sim.ms.wave ?? 0,
  }
}

export class Bot {
  private lastOrder = new Map<Squad, string>()
  constructor(private sim: Sim, private style: BotStyle) {}

  /** Like a player: "Attack C3" or "Defend A2" on the sector holding (x, y). Repeating the same order does nothing. */
  private order(sq: Squad, goal: 'attack' | 'defend', x: number, y: number) {
    const sec = this.sim.sectorOf({ x, y }), key = `${goal}:${sectorName(sec)}`
    if (this.lastOrder.get(sq) === key) return
    this.lastOrder.set(sq, key)
    this.sim.sectorOrder(sq, goal, sec, true)
  }

  think() { const id = this.sim.mission.id; if (id === 'frost') this.thinkFrost(); else if (id.startsWith('c-')) this.thinkCustom(); else this.thinkSandbox() }

  /** Maps made in the map lab, any goal: escort rides with the trucks and clears the road ahead;
   *  destroy goes for the nearest target; hold takes the objectives one by one, then splits to hold
   *  them; survive digs in round the base. Everyone comes home when the base is threatened. */
  private thinkCustom() {
    const s = this.sim, base = s.points.find(p => p.base) ?? { ...s.mission.anchors.rally, base: true, owner: 'khaki', k: 0, o: 0 }
    const squads = s.khakiSquads().filter(q => s.aliveOf(q).length)
    const rifles = squads.filter(q => q.role === 'rifle' || q.role === 'para'), specials = squads.filter(q => q.role === 'special' && !hasEngineers(q))
    const known = s.knownEnemies('khaki')
    const threatAt = (p: { x: number; y: number }, r = 260) => known.filter(e => Math.hypot(e.x - p.x, e.y - p.y) < r).length
    this.engineers(squads.filter(q => q.role === 'special' && hasEngineers(q)), base)
    const cv: Convoy | null = s.ms.convoy ?? null, lead = cv?.lead() ?? null
    const objs = s.points.filter(p => !p.base)
    const targets = (s.mission.targets?.(s) ?? []).filter(t => !t.dead)
    const near = (from: { x: number; y: number }, list: { x: number; y: number }[]) => list.slice().sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y))[0]
    if (s.riflesReady()) s.callRifles(lead ?? base)
    let goal: { x: number; y: number } | null = null
    if (lead && cv!.why !== 'arrived') {
      const R: { x: number; y: number }[] = cv!.main.pts
      const ahead = polyAt(R, Math.min(polyLen(R), cv!.progress() * polyLen(R) + 260))
      const close = known.filter(e => Math.hypot(e.x - lead.x, e.y - lead.y) < 380)
      const dest = cv!.why === 'outpost' ? objs.find(p => p.owner !== 'khaki') : undefined
      goal = near(lead, close) ?? dest ?? ahead
      rifles.forEach((q, i) => {
        if (i === 0) { if (q.order.type !== 'escort' || q.order.target !== lead) s.issue(q, 'escort', lead.x, lead.y, true, lead); this.lastOrder.delete(q); return }
        this.order(q, 'attack', goal!.x, goal!.y)
      })
      specials.forEach(q => this.order(q, 'attack', goal!.x, goal!.y))
    } else {
      const front = squads.length ? centroid(squads.flatMap(q => s.aliveOf(q))) : base
      const open = objs.filter(p => p.owner !== 'khaki')
      goal = targets.length ? near(front, targets) : open.length ? near(front, open) : null
      if (threatAt(base, 300) >= 3) goal = base
      if (goal) {
        const guard = goal !== base && rifles.length >= 3 && (s.ms.wave ?? 0) >= 1 ? rifles[rifles.length - 1] : null
        ;[...rifles, ...specials].forEach(q => q === guard ? this.order(q, 'defend', base.x, base.y - 40) : this.order(q, 'attack', goal!.x, goal!.y))
      } else {
        // hold what we have: share the squads out over the objectives (or the base), specials to the hottest
        const hold = objs.length ? objs : [base]
        rifles.forEach((q, i) => { const p = hold[i % hold.length]; this.order(q, 'defend', p.x, p.y) })
        const hot = hold.slice().sort((a, b) => threatAt(b) - threatAt(a))[0]
        specials.forEach(q => this.order(q, threatAt(hot, 200) ? 'attack' : 'defend', hot.x, hot.y))
        goal = hot
      }
    }
    if (this.style === 'grunts') return
    const at = goal ?? base
    this.answer(known, specials, at, s.t > 120 && !!goal && threatAt(goal, 120) > 2)
    this.usePowers(known, at)
  }

  /** Frostbite: one rifle squad rides with the lead truck, one guards the bridge until the
   *  convoy is past it, the rest clear the road ahead and finally take the outpost. */
  private thinkFrost() {
    const s = this.sim, cv: Convoy = s.ms.convoy, lead = cv.lead(), op = s.point('outpost')
    if (!lead) return
    if (s.riflesReady()) s.callRifles(lead)
    const squads = s.khakiSquads().filter(q => s.aliveOf(q).length)
    const rifles = squads.filter(q => q.role === 'rifle' || q.role === 'para'), specials = squads.filter(q => q.role === 'special')
    const known = s.knownEnemies('khaki')
    const ahead = polyAt(ROAD, Math.min(polyLen(ROAD), cv.progress() * polyLen(ROAD) + 260))
    const near = known.filter(e => Math.hypot(e.x - lead.x, e.y - lead.y) < 380).sort((a, b) => Math.hypot(a.x - lead.x, a.y - lead.y) - Math.hypot(b.x - lead.x, b.y - lead.y))[0]
    // threats to the trucks first; then the road ahead; near the end, the outpost (then back to the trucks)
    const late = cv.progress() > 0.7 || cv.why === 'outpost'
    const goal: { x: number; y: number } = near ?? (late ? (op.owner !== 'khaki' ? op : lead) : ahead)
    const bridgeDone = s.ms.bridge.blown || cv.progress() > 0.5
    rifles.forEach((q, i) => {
      if (i === 0) { if (q.order.type !== 'escort' || q.order.target !== lead) s.issue(q, 'escort', lead.x, lead.y, true, lead); this.lastOrder.delete(q); return }
      if (i === 1 && !bridgeDone && rifles.length >= 3) { this.order(q, 'defend', BRIDGE.x - 30, BRIDGE.y + 10); return }
      this.order(q, 'attack', goal.x, goal.y)
    })
    specials.forEach(q => this.order(q, 'attack', goal.x, goal.y))
    if (this.style === 'grunts') return
    this.answer(known, specials, lead, goal === (op as object) && op.o > 2)
    this.usePowers(known, lead)
  }

  private thinkSandbox() {
    const s = this.sim, mast = s.point('mast'), well = s.point('well'), base = s.points.find(p => p.base)!
    // riflemen never run out: keep the field topped up with fresh squads
    if (s.riflesReady()) s.callRifles(mast.owner === 'khaki' ? mast : base)
    const squads = s.khakiSquads().filter(q => s.aliveOf(q).length)
    const rifles = squads.filter(q => q.role === 'rifle' || q.role === 'para'), specials = squads.filter(q => q.role === 'special')
    const known = s.knownEnemies('khaki')
    const threatAt = (p: { x: number; y: number }, r = 260) => known.filter(e => Math.hypot(e.x - p.x, e.y - p.y) < r).length
    const baseThreat = threatAt(base, 300)

    // Where should everyone be?
    let goal = mast.owner !== 'khaki' ? mast : well.owner !== 'khaki' ? well : null
    if (baseThreat >= 3) goal = base
    const heldAny = mast.owner === 'khaki' || well.owner === 'khaki'
    if (goal) {
      const all = [...rifles, ...specials]
      // waves come for the trucks: with three rifle squads up, the newest guards home;
      // with nothing held and waves started, the second one does
      const guard = rifles.length >= 3 ? rifles[rifles.length - 1] : !heldAny && (s.ms.wave ?? 0) >= 1 ? rifles[1] : null
      all.forEach(q => {
        if (goal !== base && q === guard) this.order(q, 'defend', base.x, base.y - 40)
        else this.order(q, 'attack', goal!.x, goal!.y)
      })
    } else {
      // hold: split the squads between the two points, by threat
      const tm = threatAt(mast), tw = threatAt(well)
      rifles.forEach((q, i) => { const p = i % 2 === 0 ? mast : well; this.order(q, 'defend', p.x, p.y) })
      specials.forEach(q => { const p = tm > tw ? mast : well; const enemy = known.some(e => Math.hypot(e.x - p.x, e.y - p.y) < 200); this.order(q, enemy ? 'attack' : 'defend', p.x, p.y) })
    }
    if (this.style === 'grunts') return

    const near = goal ?? (threatAt(mast) > threatAt(well) ? mast : well)
    this.answer(known, specials, near, !!goal && !goal.base && goal.k > 0 && goal.o > 2 && s.t > 120)
    this.usePowers(known, near)
  }
  /** Engineers open the way: gates, broken bridges and minefields, nearest first (blowing things up is left to
   *  players). With nothing left to open they wait at the base. */
  private engineers(crews: Squad[], base: { x: number; y: number }) {
    const s = this.sim, open = s.jobs.filter(j => !j.done && !j.k.startsWith('blow'))
    if (open.length && !crews.length && s.specialReady('engineer')) s.callSpecial('engineer', base)
    for (const q of crews) {
      const cur = s.jobs.find(j => j.id === q.order.job && !j.done)
      if (cur) continue
      const c = centroid(s.aliveOf(q)), next = open.slice().sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0]
      if (next) { s.orderJob(q, next, true); this.lastOrder.delete(q) } else this.order(q, 'defend', base.x, base.y - 40)
    }
  }
  /** Answer what olive brings: the triangle. stuck: burn a dug-in point out. */
  private answer(known: ReturnType<Sim['knownEnemies']>, specials: Squad[], near: { x: number; y: number }, stuck: boolean) {
    const s = this.sim
    const tanks = known.filter(e => e.e.armored).length
    const mgs = known.filter(e => familyOf(e.e.kind) === 'burst').length
    const baz = known.filter(e => familyOf(e.e.kind) === 'rocket').length
    const have = (id: SpecialId) => specials.filter(q => q.special === id).length
    const call = (id: SpecialId) => { if (s.specialReady(id)) s.callSpecial(id, near) }
    if (tanks > have('bazooka')) call('bazooka')
    if (baz > 0 && !have('mg')) call('mg')
    if (mgs > 0 && !have('tank')) call('tank')
    if (s.t > 60 && !specials.length && known.length > 5) call('mg')
    // stuck on a point for a long time: burn it out
    if (stuck) call('flame')
  }
  /** Powers on clusters well away from our own men. */
  private usePowers(known: ReturnType<Sim['knownEnemies']>, near: { x: number; y: number }) {
    const s = this.sim
    const ours = s.units.filter(u => u.alive && u.side === 'khaki')
    for (const p of s.powers) {
      if (!s.powerReady(p)) continue
      // a sensible commander keeps planes out of flak circles (artillery and smoke don't care)
      const air = p !== 'arty' && p !== 'smoke', clear = (q: { x: number; y: number }) => !air || !flakOver(s, q).length
      if ((p === 'uav' || p === 'supply') && !clear(near)) continue
      if (p === 'uav') { if (s.t > 30) s.callPower(p, near); continue }
      if (p === 'supply') { if (s.t > 60) s.callPower(p, near); continue }
      if (p === 'smoke') { if (known.some(e => Math.hypot(e.x - near.x, e.y - near.y) < 200)) s.callPower(p, near); continue }
      let best: { x: number; y: number } | null = null, bn = 3
      for (const e of known) {
        const n = known.filter(o => Math.hypot(o.x - e.x, o.y - e.y) < 70).length
        const safe = ours.every(u => Math.hypot(u.x - e.x, u.y - e.y) > 110)
        if (n > bn && safe && clear(e)) { bn = n; best = e }
      }
      if (best) { s.callPower(p, centroid([best])); break }
    }
  }
}
