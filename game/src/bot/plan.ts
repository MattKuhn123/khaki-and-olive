// Player plans: a hypothetical player written as a list of steps in the map lab ("at 0:30, all riflemen
// attack C3"; "when C3 is clear, artillery on D2"). Each step waits for its moment, then gives its order
// once, through the same orders a person gives (sim/replay.ts), so a plan's games can be saved and
// re-watched like any other. A step whose order can't go yet (a call-in still cooling down, a power not
// ready, Rifles 3 not called yet) keeps trying until it goes.
import { STATS, type PowerId, type SpecialId } from '../data/stats'
import { POWERS } from '../data/powers'
import { centroid, type Sim } from '../sim/sim'
import { hasEngineers } from '../sim/jobs'
import { inSector, sectorName } from '../sim/sectors'
import { orders } from '../sim/replay'
import type { Squad } from '../sim/types'
import { Bot, BOT_STYLES, type BotStyle } from './bot'

/** When a step goes. */
export type When =
  | { k: 'time'; t: number }
  /** a set time after another step (by index) has gone */
  | { k: 'after'; step: number; wait: number }
  /** khaki men stand in the sector and no olive is left alive in it (seen or not) */
  | { k: 'clear'; i: number; j: number }
  /** olive spotted in the sector */
  | { k: 'seen'; i: number; j: number }
  /** khaki holds this objective */
  | { k: 'hold'; id: string }
  /** this many of the map's targets are destroyed */
  | { k: 'targets'; n: number }
  /** every cut-off ally on the map is free */
  | { k: 'freed' }
  /** olive wave n has come in */
  | { k: 'wave'; n: number }
  /** this many of our squads have been wiped out */
  | { k: 'lost'; n: number }

/** Who a step's order is for: 'all', 'rifles', 'specials', 'kind:mg' (every MG team), or 'name:Rifles 2'. */
export type Who = string

/** What a step does. */
export type Do =
  | { k: 'attack' | 'defend'; i: number; j: number }
  /** stay with the nearest friendly tank or convoy truck */
  | { k: 'escort' }
  /** call in n squads (riflemen or a special), at the command post nearest khaki's base */
  | { k: 'call'; what: 'rifles' | SpecialId; n: number }
  | { k: 'power'; p: PowerId; x: number; y: number; tx?: number; ty?: number }
  /** engineers: the map job (gate, wire, mines...) nearest this spot */
  | { k: 'job'; x: number; y: number }
  /** a bot plays on from here (the plan's own steps stop) */
  | { k: 'bot'; style: BotStyle }

export interface Step { when: When; who: Who; do: Do }

export interface Plan {
  v: 1
  id: string
  name: string
  /** the map it's written for */
  map: string
  /** Old plans only: powers are now the map's Issued set (map lab Mission tab), so this is ignored. */
  powers?: PowerId[]
  /** Old plans only: fresh squads arrive on their own now (reserves). Only maps that switch that off still call riflemen for the plan, unless this is false. */
  autoRifles?: boolean
  steps: Step[]
}

/** Plans saved before 2026-12-24 can name bots that are gone (riflemen only, no powers): the commander plays on instead. */
export const botStyle = (k: string): BotStyle => BOT_STYLES.includes(k as BotStyle) ? k as BotStyle : 'commander'

/** The squads a step's order is for, among the live ones on the field. */
export function squadsFor(sim: Sim, who: Who): Squad[] {
  const live = sim.khakiSquads().filter(q => sim.aliveOf(q).length && (q.role === 'rifle' || q.role === 'special' || q.role === 'para'))
  if (who === 'all') return live
  if (who === 'rifles') return live.filter(q => q.role === 'rifle' || q.role === 'para')
  if (who === 'specials') return live.filter(q => q.role === 'special')
  if (who.startsWith('kind:')) return live.filter(q => q.special === who.slice(5))
  if (who.startsWith('name:')) return live.filter(q => q.name === who.slice(5))
  return []
}
/** Orders for a whole group stand: squads that join the group later get them too. */
const isGroup = (who: Who) => !who.startsWith('name:')
/** Orders that go to squads (call-ins, powers and hand-over don't). */
export const needsWho = (d: Do) => d.k === 'attack' || d.k === 'defend' || d.k === 'escort' || d.k === 'job'

export class PlanBot {
  /** when each step went (seconds into the battle), or undefined */
  readonly went: (number | undefined)[]
  /** the condition was met, but the order hasn't gone yet (waiting on a call-in, a power...) */
  private due: boolean[]
  private called: number[]
  /** the latest group order and which squads have had it */
  private standing = new Map<Who, { step: number; seq: number; had: Set<number> }>()
  private seq = 0
  private bot: Bot | null = null
  private wasCut = false
  constructor(private sim: Sim, readonly plan: Plan) {
    this.went = plan.steps.map(() => undefined); this.due = plan.steps.map(() => false); this.called = plan.steps.map(() => 0)
  }
  /** The steps that haven't gone (at the end of a battle: the ones that never went). Steps after a hand-over to a bot don't count. */
  missed(): number[] { return this.went.flatMap((t, i) => (t === undefined && !this.bot ? [i] : [])) }
  /** Called every half second, like the bots. */
  think() {
    const s = this.sim
    if (this.bot) { this.bot.think(); return }
    if (s.squads.some(q => q.role === 'ally' && q.cutOff)) this.wasCut = true
    if (s.noAuto && this.plan.autoRifles !== false && s.riflesReady()) orders.rifles(s, this.home())
    this.plan.steps.forEach((st, i) => {
      if (this.went[i] !== undefined) return
      if (!this.due[i] && this.met(st.when)) this.due[i] = true
      if (this.due[i] && this.go(i, st)) this.went[i] = s.t
    })
    // newcomers to a group get its standing order
    for (const [who, o] of this.standing) {
      const st = this.plan.steps[o.step]
      for (const q of squadsFor(s, who)) if (!o.had.has(q.id) && !this.newerFor(q, o.seq)) { this.give(q, st.do); o.had.add(q.id) }
    }
  }
  /** a later order already reached this squad (by name or through another group) */
  private newerFor(q: Squad, seq: number) {
    for (const [, o] of this.standing) if (o.seq > seq && o.had.has(q.id)) return true
    return false
  }
  private home() { const b = this.sim.points.find(p => p.base); return b ? { x: b.x, y: b.y } : this.sim.mission.anchors.rally }
  /** Has the step's moment come? */
  met(w: When): boolean {
    const s = this.sim
    switch (w.k) {
      case 'time': return s.t >= w.t
      case 'after': { const t = this.went[w.step]; return t !== undefined && s.t >= t + w.wait }
      case 'clear': {
        const sec = { i: w.i, j: w.j }
        const ours = s.units.some(u => u.alive && u.side === 'khaki' && u.squad.role !== 'convoy' && inSector(s.grid, sec, u))
        return ours && !s.units.some(u => u.alive && u.side === 'olive' && inSector(s.grid, sec, u))
      }
      case 'seen': return s.enemiesIn('khaki', { i: w.i, j: w.j }).length > 0
      case 'hold': return s.points.some(p => p.id === w.id && p.owner === 'khaki')
      case 'targets': { const T = s.mission.targets?.(s) ?? []; return T.length > 0 && T.filter(t => t.dead).length >= Math.min(w.n, T.length) }
      case 'freed': return this.wasCut && !s.squads.some(q => q.role === 'ally' && q.cutOff && s.aliveOf(q).length)
      case 'wave': return (s.ms.wave ?? 0) >= w.n
      case 'lost': return s.stats.squadsWiped >= w.n
    }
  }
  /** Give the step's order. True once it has gone. */
  private go(i: number, st: Step): boolean {
    const s = this.sim, d = st.do
    if (d.k === 'call') {
      while (this.called[i] < d.n) {
        const sq = d.what === 'rifles' ? (s.riflesReady() ? orders.rifles(s, this.home()) : null) : s.specialReady(d.what) ? orders.special(s, d.what, this.home()) : null
        if (!sq) break
        this.called[i]++
      }
      // reserves that can't pay for another: nothing more to wait for
      return this.called[i] >= d.n || s.reserves < s.costOf(d.what)
    }
    if (d.k === 'power') return s.powerReady(d.p) && orders.power(s, d.p, { x: d.x, y: d.y }, d.tx != null && d.ty != null ? { x: d.tx, y: d.ty } : undefined)
    if (d.k === 'bot') { this.bot = new Bot(s, botStyle(d.style)); this.bot.think(); return true }
    const qs = squadsFor(s, st.who)
    if (!qs.length) return false
    for (const q of qs) this.give(q, d)
    if (isGroup(st.who)) this.standing.set(st.who, { step: i, seq: ++this.seq, had: new Set(qs.map(q => q.id)) })
    else for (const [, o] of this.standing) for (const q of qs) o.had.add(q.id)
    return true
  }
  private give(q: Squad, d: Do) {
    const s = this.sim
    if (d.k === 'attack' || d.k === 'defend') orders.sector(s, q, d.k, { i: d.i, j: d.j })
    else if (d.k === 'escort') {
      const c = centroid(s.aliveOf(q))
      const friend = s.units.filter(u => u.alive && u.side === 'khaki' && u.squad !== q && (u.armored || u.squad.role === 'convoy'))
        .sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0]
      if (friend) orders.escort(s, q, friend.x, friend.y, friend)
    } else if (d.k === 'job') {
      if (!hasEngineers(q)) return
      const j = s.jobs.filter(o => !o.done).sort((a, b) => Math.hypot(a.x - d.x, a.y - d.y) - Math.hypot(b.x - d.x, b.y - d.y))[0]
      if (j) orders.job(s, q, j)
    }
  }
}

/** A step in a few words, for the lab: "At 0:30 · All riflemen · attack C3". */
export function stepWords(st: Step, at: { point: (id: string) => string; sector: (p: { x: number; y: number }) => string }): string {
  const mm = (t: number) => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, '0')}`
  const w = st.when, d = st.do
  const when = w.k === 'time' ? `At ${mm(w.t)}` : w.k === 'after' ? `${w.wait}s after step ${w.step + 1}` : w.k === 'clear' ? `When ${sectorName(w)} is clear`
    : w.k === 'seen' ? `When olive is seen in ${sectorName(w)}` : w.k === 'hold' ? `When we hold ${at.point(w.id)}` : w.k === 'targets' ? `When ${w.n} target${w.n === 1 ? '' : 's'} are down`
    : w.k === 'freed' ? 'When the cut-off allies are free' : w.k === 'wave' ? `When olive wave ${w.n} comes` : `When ${w.n} of our squads are wiped out`
  const what = d.k === 'attack' || d.k === 'defend' ? `${d.k} ${sectorName(d)}` : d.k === 'escort' ? 'escort the nearest tank or truck'
    : d.k === 'call' ? `call in ${d.n} × ${d.what === 'rifles' ? 'riflemen' : STATS.specials[d.what]?.label ?? d.what}` : d.k === 'power' ? `${POWERS[d.p]?.name ?? d.p} on ${at.sector(d)}` : d.k === 'job' ? 'engineer job' : d.k === 'bot' ? `hand over to the ${botStyle(d.style)} bot` : ''
  return `${when} · ${needsWho(d) ? whoWords(st.who) + ' · ' : ''}${what}`
}
export function whoWords(who: Who): string {
  if (who === 'all') return 'All squads'
  if (who === 'rifles') return 'All riflemen'
  if (who === 'specials') return 'All specials'
  if (who.startsWith('kind:')) return `All ${STATS.specials[who.slice(5)]?.label ?? who.slice(5)}`
  return who.slice(5)
}

// ---------------- keeping them (this browser only) ----------------
const KEY = 'kao2-plans'
export function loadPlans(): Plan[] { try { const l = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(l) ? l.filter(p => p && p.v === 1 && Array.isArray(p.steps)) : [] } catch (_) { return [] } }
export function storePlans(l: Plan[]) { try { localStorage.setItem(KEY, JSON.stringify(l)) } catch (_) { /* private mode */ } }
