// Scripted players for headless test games. They play roughly like a person would, on any map:
// take the objectives one by one, or ride with the convoy and clear the road ahead, or go for the
// targets, then hold and answer what olive sends. A cut-off ally on the map comes first: a couple of
// rifle squads clear the olive round it and walk in, and engineers cut it out of any wire.
import { rowOf, STATS, type PowerId, type SpecialId } from '../data/stats'
import { flakOver } from '../sim/emplacements'
import { centroid, Sim } from '../sim/sim'
import type { Job, Squad } from '../sim/types'
import { segPointDist } from '../sim/geom'
import { hasEngineers, jobDist } from '../sim/jobs'
import { breaker, wallMid } from '../sim/siege'
import { sectorName } from '../sim/sectors'
import type { MissionDef } from '../missions/types'
import { polyAt, polyLen, type Convoy } from '../missions/convoy'
import { orders } from '../sim/replay'
import { PlanBot, type Plan } from './plan'

/** Every bot plays the mission as it is, with its own squads and powers. They differ only in how often they look
 *  up and give orders (STATS.difficulty.orderEvery). commander: all the time. steady: now and then. relaxed: rarely. */
export type BotStyle = 'commander' | 'steady' | 'relaxed'
export const BOT_STYLES: BotStyle[] = ['commander', 'steady', 'relaxed']

export interface GameResult { seed: number; style: BotStyle; result: 'win' | 'lose' | 'timeout'; time: number; riflesLost: number; reservesLeft: number; specialsCalled: number; oliveLost: number; wave: number
  /** with a plan: the steps (by index) that never went */
  missed?: number[] }

/** watch: called with the new sim before play starts (the map lab counts where men fall). */
/** plan: a player plan written in the map lab plays instead of the bot (style is then only a label). */
/** With this many enemies alive at once a bot game is called off as not won. Where the enemy keeps coming without
 *  end (Last Light), a bot that can't win would otherwise play on for many minutes against a thousand men. */
export const OVERRUN = 400
export function runBotGame(mission: MissionDef, seed: number, style: BotStyle, maxTime = 30 * 60, watch?: (sim: Sim) => void, plan?: Plan): GameResult {
  const powers: PowerId[] = mission.standardPowers
  const sim = new Sim(mission, { seed, powers, events: false })
  watch?.(sim)
  const bot = plan ? new PlanBot(sim, plan) : new Bot(sim, style)
  while (!sim.over && sim.t < maxTime) {
    sim.tick()
    if (Math.floor(sim.t * 2) !== Math.floor((sim.t - 1 / 60) * 2)) {
      bot.think()
      if (sim.units.length > OVERRUN && sim.units.filter(u => u.alive && u.side === 'olive').length >= OVERRUN) break
    }
  }
  return {
    seed, style, result: sim.over ? sim.over.result : 'timeout', time: sim.t,
    riflesLost: sim.stats.riflesLost, reservesLeft: sim.reserves, specialsCalled: sim.stats.specialsCalled, oliveLost: sim.stats.oLost, wave: sim.ms.wave ?? 0,
    ...(bot instanceof PlanBot ? { missed: bot.missed() } : {}),
  }
}

/** How close an olive tank gets to a bridge before bot engineers start blowing it, and how far back they wait. */
const TRAP_AT = 360, TRAP_WAIT = 140
/** How long the bot waits after its last smoke has cleared before it asks for more (s). Smoke is ready again before
 *  the last cloud is gone, and a bot that kept its own fight smoked in stood there until the clock ran out. */
const SMOKE_REST = 25

const isEngine = (q: Squad) => q.members.some(m => m.alive && breaker(m))
export class Bot {
  private lastOrder = new Map<Squad, string>()
  private bridgesDown = 0
  private smokedAt = -Infinity
  private nextLook = -Infinity
  constructor(private sim: Sim, private style: BotStyle) {}

  /** Like a player: "Attack C3" or "Defend A2" on the sector holding (x, y). Repeating the same order does nothing. */
  private order(sq: Squad, goal: 'attack' | 'defend', x: number, y: number) {
    const sec = this.sim.sectorOf({ x, y }), key = `${goal}:${sectorName(sec)}`
    if (this.lastOrder.get(sq) === key) return
    this.lastOrder.set(sq, key)
    orders.sector(this.sim, sq, goal, sec, true)
  }

  /** Call it twice a second or so: a slower player lets most of those go by. */
  think() {
    if (this.sim.t < this.nextLook) return
    this.nextLook = this.sim.t + STATS.difficulty.orderEvery[this.style] - 0.01
    this.thinkCustom()
  }

  /** Any map, any goal: escort rides with the trucks, guards a bridge olive sappers want until the
   *  convoy is over it, and clears the road ahead (near the end, the objective there); destroy goes for
   *  the nearest target; hold takes the objectives one by one, then splits to hold them; survive digs in
   *  round the base. Everyone comes home when the base is threatened. */
  private thinkCustom() {
    const s = this.sim
    // a bridge just went down: every squad picks its way again (a player would re-send them too)
    const down = (s.mission.bridges?.(s) ?? []).filter(b => b.blown).length
    if (down !== this.bridgesDown) { this.bridgesDown = down; this.lastOrder.clear() }
    const base = s.points.find(p => p.base) ?? { ...s.mission.anchors.rally, base: true, owner: 'khaki', k: 0, o: 0 }
    const squads = s.khakiSquads().filter(q => s.aliveOf(q).length)
    let rifles = squads.filter(q => q.role === 'rifle' || q.role === 'para'); const allSpecials = squads.filter(q => q.role === 'special' && !hasEngineers(q) && !isEngine(q)); let specials = allSpecials
    const known = s.knownEnemies('khaki')
    const threatAt = (p: { x: number; y: number }, r = 260) => known.filter(e => Math.hypot(e.x - p.x, e.y - p.y) < r).length
    const near = <T extends { x: number; y: number }>(from: { x: number; y: number }, list: T[]): T | undefined => list.slice().sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y))[0]
    const cv: Convoy | null = s.ms.convoy ?? null, lead = cv?.lead() ?? null
    // a cut-off ally: everyone but one rifle squad goes and gets it out (at least the two squads nearest it)
    const cutOff = s.squads.filter(q => q.role === 'ally' && q.cutOff && s.aliveOf(q).length).map(q => centroid(s.aliveOf(q)))
    const pen = cutOff.sort((a, b) => Math.hypot(a.x - base.x, a.y - base.y) - Math.hypot(b.x - base.x, b.y - base.y))[0] ?? null
    let there = false
    if (pen) {
      const go = rifles.slice().sort((a, b) => { const p = centroid(s.aliveOf(a)), q = centroid(s.aliveOf(b)); return Math.hypot(p.x - pen.x, p.y - pen.y) - Math.hypot(q.x - pen.x, q.y - pen.y) }).slice(0, Math.max(2, rifles.length - 1))
      this.rescue([...go, ...specials], pen, known)
      rifles = rifles.filter(q => !go.includes(q)); specials = []
      there = go.some(q => { const c = centroid(s.aliveOf(q)); return Math.hypot(c.x - pen.x, c.y - pen.y) < 220 })
    }
    // engineers wait until the rescue squads are there and the olive round it is cleared out
    const guarded = !!pen && (!there || known.some(e => Math.hypot(e.x - pen.x, e.y - pen.y) < 320))
    // escorting: a bridge the trucks don't need only lets the enemy across, so a team clears it and engineers blow it
    const crews = squads.filter(q => q.role === 'special' && hasEngineers(q))
    const spare = cv && crews.length ? near(base, s.jobs.filter(j => j.k === 'blowBridge' && !j.done && cv.main.pts.every((p: { x: number; y: number }, i: number, l: { x: number; y: number }[]) => !i || segPointDist(l[i - 1].x, l[i - 1].y, p.x, p.y, j.x, j.y) > 60))) as Job | undefined : undefined
    if (spare && rifles.length > 1) {
      const team = [rifles[rifles.length - 1], ...specials.filter(q => !s.aliveOf(q).some(u => u.armored)).slice(0, 1)]
      for (const q of team) this.order(q, 'attack', spare.x, spare.y)
      rifles = rifles.filter(q => !team.includes(q)); specials = specials.filter(q => !team.includes(q))
    }
    this.engineers(crews, base, cv?.why === 'traps' ? lead : null, pen, guarded, spare && !known.some(e => Math.hypot(e.x - spare.x, e.y - spare.y) < 200) ? spare : undefined)
    const objs = s.points.filter(p => !p.base)
    const targets = (s.mission.targets?.(s) ?? []).filter(t => !t.dead)
    if (s.riflesReady()) orders.rifles(s, lead ?? base)
    let goal: { x: number; y: number } | null = null
    if (lead && cv!.why !== 'arrived') {
      const R: { x: number; y: number }[] = cv!.main.pts
      const ahead = polyAt(R, Math.min(polyLen(R), cv!.progress() * polyLen(R) + 260))
      const close = known.filter(e => Math.hypot(e.x - lead.x, e.y - lead.y) < 380)
      const end = R[R.length - 1], late = cv!.why === 'outpost' || cv!.progress() > 0.7
      const dest = late ? near(end, objs.filter(p => p.owner !== 'khaki')) : undefined
      goal = near(lead, close) ?? dest ?? ahead
      // a bridge olive sappers want, still up and still ahead of the trucks
      const span = (s.mission.bridges?.(s) ?? []).map(b => ({ x: (b.x1 + b.x2) / 2, y: (b.y1 + b.y2) / 2, blown: b.blown })).find(b => !b.blown && !cv!.reached(b, 1) && cv!.progress() < 0.5)
      rifles.forEach((q, i) => {
        if (i === 0) { if (q.order.type !== 'escort' || q.order.target !== lead) orders.issue(s, q, 'escort', lead.x, lead.y, true, lead); this.lastOrder.delete(q); return }
        if (i === 1 && span && rifles.length >= 3) { this.order(q, 'defend', span.x - 30, span.y + 10); return }
        this.order(q, 'attack', goal!.x, goal!.y)
      })
      specials.forEach(q => this.order(q, 'attack', goal!.x, goal!.y))
    } else {
      const front = squads.length ? centroid(squads.flatMap(q => s.aliveOf(q))) : base
      const open = objs.filter(p => p.owner !== 'khaki')
      goal = near<{ x: number; y: number }>(front, targets.length ? targets : open) ?? null
      if (threatAt(base, 300) >= 3) goal = near(base, known.map(e => ({ x: e.x, y: e.y }))) ?? base // go and meet them: some just sit there, and waiting for those takes forever
      // a straggler or two slipping in to take the base: the nearest two squads go home for them
      else if ('prog' in base && base.prog < 100 && rifles.length + specials.length > 1) {
        const home = [...rifles, ...specials].sort((a, b) => { const p = centroid(s.aliveOf(a)), q = centroid(s.aliveOf(b)); return Math.hypot(p.x - base.x, p.y - base.y) - Math.hypot(q.x - base.x, q.y - base.y) }).slice(0, 2)
        for (const q of home) this.order(q, 'attack', base.x, base.y)
        rifles = rifles.filter(q => !home.includes(q)); specials = specials.filter(q => !home.includes(q))
      }
      // a bridge olive sappers want, still up: one rifle squad holds it (the briefing's advice)
      const span = (s.mission.bridges?.(s) ?? []).map(b => ({ x: (b.x1 + b.x2) / 2, y: (b.y1 + b.y2) / 2, blown: b.blown })).find(b => !b.blown)
      const keeper = span && rifles.length >= 2 ? rifles[0] : null
      if (keeper) { this.order(keeper, 'defend', span!.x, span!.y); rifles = rifles.filter(q => q !== keeper) }
      if (s.walls.length && this.siege(squads.filter(isEngine), [...rifles, ...specials], base, goal)) { /* before the walls of a fort */ }
      else if (goal) {
        const guard = threatAt(base, 300) < 3 && rifles.length >= 3 && (s.ms.wave ?? 0) >= 1 ? rifles[rifles.length - 1] : null
        ;[...rifles, ...specials].forEach(q => q === guard ? this.order(q, 'defend', base.x, base.y - 40) : this.order(q, 'attack', goal!.x, goal!.y))
      } else {
        // hold what we have: share the squads out over the objectives (or the base), specials to the hottest
        const hold = objs.length ? objs : [base]
        const hot = hold.slice().sort((a, b) => threatAt(b) - threatAt(a))[0]
        // before our own walls: whoever is fast rides out at their engines, with a rifle squad behind
        const engine = s.walls.some(w => w.own) ? near(base, known.filter(e => rowOf(e.e.kind).engine)) : undefined
        const out: Squad[] = engine ? [...specials.filter(q => s.aliveOf(q).some(u => rowOf(u.kind).speed > 50)), ...rifles.slice(0, 1)] : []
        for (const q of out) this.order(q, 'attack', engine!.x, engine!.y)
        rifles.forEach((q, i) => { if (out.includes(q)) return; const p = hold[i % hold.length]; this.order(q, 'defend', p.x, p.y) })
        specials.filter(q => !out.includes(q)).forEach(q => this.order(q, threatAt(hot, 200) ? 'attack' : 'defend', hot.x, hot.y))
        goal = hot
      }
    }
    // with a convoy rolling, specials and powers go where the trucks are
    const at = lead && cv!.why !== 'arrived' ? lead : goal ?? base
    this.answer(known, allSpecials, at, s.t > 120 && !!goal && threatAt(goal, 120) > 2)
    this.usePowers(known, at)
  }

  /** A fort: the engines wait at home until nothing outside the walls is left to take, then the ram and the catapult go for the
   *  gate and everyone else stands before it, ready to go in. True: the squads have their orders. */
  private siege(engines: Squad[], men: Squad[], base: { x: number; y: number }, goal: { x: number; y: number } | null): boolean {
    const s = this.sim
    if (goal) s.world.findPath(base.x, base.y, goal.x, goal.y, 'aggressive')
    const shut = !!goal && !s.world.pathFound, gate = s.walls.find(w => w.gate && !w.own && !w.down)
    if (!shut || !gate) return false
    const g = wallMid(gate), d = Math.hypot(base.x - g.x, base.y - g.y) || 1, at = { x: g.x + ((base.x - g.x) / d) * 120, y: g.y + ((base.y - g.y) / d) * 120 }
    for (const q of engines) if (q.order.wall !== gate.id) orders.spot(s, q, g.x, g.y, 60, undefined, true)
    for (const q of men) { if (this.lastOrder.get(q) === 'gate') continue; this.lastOrder.set(q, 'gate'); orders.spot(s, q, at.x, at.y, 90, undefined, true) }
    return true
  }
  /** Engineers open the way: gates, broken bridges and minefields, nearest first, then gaps in barbed wire and tank traps (of the things to
   *  blow up, only a `spare` bridge: one that just lets the enemy across). With nothing left to open they wait at the base. */
  private engineers(crews: Squad[], base: { x: number; y: number }, stuck: { x: number; y: number } | null = null, pen: { x: number; y: number } | null = null, guarded = false, spare?: Job) {
    const s = this.sim, line = (k: string) => k === 'cut' || k === 'traps', gaps = (k: string) => s.jobs.filter(j => j.k === k && j.done).length
    // wire and tank traps: a couple of gaps in each is plenty
    const open = s.jobs.filter(j => !j.done && !j.k.startsWith('blow') && (!line(j.k) || gaps(j.k) < 2))
    // the convoy is held up at tank traps: the stretch across its road comes first, however many gaps there are
    const road = stuck ? s.jobs.filter(j => !j.done && j.k === 'traps').sort((a, b) => Math.hypot(a.x - stuck.x, a.y - stuck.y) - Math.hypot(b.x - stuck.x, b.y - stuck.y))[0] : undefined
    if (road && !open.includes(road)) open.push(road)
    // a cut-off ally fenced in with wire (and no gap yet): the stretch beside it nearest home comes first
    const fenced = pen && !s.jobs.some(j => j.k === 'cut' && j.done && Math.hypot(j.x - pen.x, j.y - pen.y) < 220)
    const pin = fenced ? s.jobs.filter(j => j.k === 'cut' && !j.done && Math.hypot(j.x - pen!.x, j.y - pen!.y) < 220).sort((a, b) => Math.hypot(a.x - base.x, a.y - base.y) - Math.hypot(b.x - base.x, b.y - base.y))[0] : undefined
    if (pin && !open.includes(pin)) open.push(pin)
    // still guarded: the engineers keep back (the pen's wire is the job that matters here)
    if (pin && guarded) { for (const q of crews) if (!s.jobs.some(j => j.id === q.order.job && !j.done)) this.order(q, 'defend', base.x, base.y - 40); return }
    if (open.length && !crews.length && s.specialReady('engineer')) orders.special(s, 'engineer', base)
    for (const q of crews) {
      const cur = s.jobs.find(j => j.id === q.order.job && !j.done)
      // knocked off the job (shelled, shoved): walk back to it
      if (cur && s.aliveOf(q).every(m => !m.path && jobDist(cur, m) >= STATS.engineers.reach)) { orders.job(s, q, cur, true); continue }
      if (cur) continue
      const c = centroid(s.aliveOf(q)), next = pin && !crews.some(o => o.order.job === pin.id) ? pin : road && !crews.some(o => o.order.job === road.id) ? road : open.slice().sort((a, b) => (line(a.k) ? 1 : 0) - (line(b.k) ? 1 : 0) || Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0]
      if (next) { orders.job(s, q, next, true); this.lastOrder.delete(q) } else if (spare) { orders.job(s, q, spare, true); this.lastOrder.delete(q) } else if (!this.bridgeTrap(q, base)) this.order(q, 'defend', base.x, base.y - 40)
    }
  }
  /** Nothing left to open: engineers wait by a bridge they can blow, on our side of it, and blow it once
   *  an olive tank is close to it (the river takes whoever is on it). */
  private bridgeTrap(q: Squad, base: { x: number; y: number }): boolean {
    // the bridge olive armor is nearing; else wait by the first one still standing
    const s = this.sim, jobs = s.jobs.filter(j => j.k === 'blowBridge' && !j.done), armor = s.knownEnemies('khaki').filter(e => e.e.armored)
    // (sappers don't wait: cutting the timbers takes time, so they start at once)
    const hot = jobs.find(j => armor.some(e => Math.hypot(e.x - j.x, e.y - j.y) < TRAP_AT) || s.aliveOf(q).some(m => rowOf(m.kind).sapper)), job = hot ?? jobs[0]
    if (!job) return false
    if (hot) { orders.job(s, q, hot, true); this.lastOrder.delete(q); return true }
    const d = Math.hypot(base.x - job.x, base.y - job.y) || 1, k = Math.min(1, TRAP_WAIT / d)
    const key = `trap:${job.id}`
    if (this.lastOrder.get(q) !== key) { this.lastOrder.set(q, key); s.spotOrder(q, job.x + (base.x - job.x) * k, job.y + (base.y - job.y) * k, 60, undefined, true) }
    return true
  }
  /** Get a cut-off ally out: clear the olive round it, then walk in to it (through a gap, if it's fenced in). */
  private rescue(squads: Squad[], pen: { x: number; y: number }, known: ReturnType<Sim['knownEnemies']>) {
    const s = this.sim
    const guard = known.filter(e => Math.hypot(e.x - pen.x, e.y - pen.y) < 320).sort((a, b) => Math.hypot(a.x - pen.x, a.y - pen.y) - Math.hypot(b.x - pen.x, b.y - pen.y))[0]
    for (const q of squads) {
      if (guard) { this.order(q, 'attack', guard.x, guard.y); continue }
      const key = `rescue:${Math.round(pen.x)},${Math.round(pen.y)}:${s.jobs.filter(j => j.done).length}`
      if (this.lastOrder.get(q) === key) continue
      this.lastOrder.set(q, key); orders.issue(s, q, 'attack', pen.x, pen.y, true, null, true)
    }
  }
  /** Answer what olive brings: the triangle. stuck: burn a dug-in point out. */
  private answer(known: ReturnType<Sim['knownEnemies']>, specials: Squad[], near: { x: number; y: number }, stuck: boolean) {
    const s = this.sim
    const have = (id: SpecialId) => specials.filter(q => q.special === id).length
    const call = (id: SpecialId) => { if (s.specialReady(id)) orders.special(s, id, near) }
    const armorKind = (k: string) => rowOf(k).armor === 'armor'
    // each special that is strong against something: the ones that beat armor first (one squad per vehicle seen),
    // then the rest (one squad is enough against men)
    const ids = Object.keys(STATS.specials).filter(id => STATS.specials[id].counters?.length)
    const vsArmor = (id: string) => STATS.specials[id].counters!.some(armorKind)
    for (const id of [...ids.filter(vsArmor), ...ids.filter(id => !vsArmor(id))]) {
      const seen = known.filter(e => STATS.specials[id].counters!.includes(e.e.kind)).length
      if (vsArmor(id) ? seen > have(id) : seen > 0 && !have(id)) call(id)
    }
    if (s.t > 60 && !specials.length && known.length > 5) call(Object.keys(STATS.specials)[0])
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
      if (p === 'uav') { if (s.t > 30) orders.power(s, p, near); continue }
      if (p === 'supply') { if (s.t > 60) orders.power(s, p, near); continue }
      if (p === 'smoke') {
        if (s.smokes.length || s.domes.length) this.smokedAt = s.t
        if (s.t - this.smokedAt < SMOKE_REST) continue
        // an allied squad walking into fire gets the smoke first (it's how you help men you can't command)
        const shot = s.squads.filter(q => q.role === 'ally' && !q.cutOff && q.order.type === 'attack').map(q => s.aliveOf(q)).filter(al => al.length >= 3 && al.filter(m => s.t - m.lastShotAt < 2).length >= 2)
        if (shot.length) { orders.power(s, p, centroid(shot[0])); continue }
        if (known.some(e => Math.hypot(e.x - near.x, e.y - near.y) < 200)) orders.power(s, p, near); continue
      }
      let best: { x: number; y: number } | null = null, bn = 3
      for (const e of known) {
        const n = known.filter(o => Math.hypot(o.x - e.x, o.y - e.y) < 70).length
        const safe = ours.every(u => Math.hypot(u.x - e.x, u.y - e.y) > 110)
        if (n > bn && safe && clear(e)) { bn = n; best = e }
      }
      if (best) { orders.power(s, p, centroid([best])); break }
    }
  }
}
