// Saved games. The battle is deterministic: the same map, the same seed and the same orders at the same
// moments play out exactly the same way. So a saved game is only that: the map as it was, the seed, the
// powers taken, and the list of orders with the tick each was given on. Watching it again is re-running it.
//
// Every order a player (you, a bot, or a written plan) gives goes through act(), which carries it out and,
// while the sim is recording, writes it down.
import type { CheatId } from '../data/cheats'
import { STATS, type OrderType, type PowerId, type SpecialId } from '../data/stats'
import type { CustomMap } from '../data/maps'
import { customMission } from '../missions/custom'
import type { MissionDef } from '../missions/types'
import { Sim } from './sim'
import { sectorName } from './sectors'
import { POWERS } from '../data/powers'
import type { Pt } from './geom'
import type { SectorGoal, Squad, Unit } from './types'

/** One order, written with ids and numbers only so it can be saved and given again. */
export type Cmd =
  | { c: 'spot'; q: number; x: number; y: number; r: number; face?: number; quiet?: 1; n?: string }
  | { c: 'sector'; q: number; goal: SectorGoal; i: number; j: number; part?: number; quiet?: 1; n?: string }
  | { c: 'order'; q: number; type: OrderType; x: number; y: number; tgt?: number; quiet?: 1; n?: string; nosec?: 1 }
  | { c: 'escort'; q: number; x: number; y: number; tgt: number; n?: string }
  | { c: 'rifles'; x?: number; y?: number; n?: string }
  | { c: 'special'; id: SpecialId; x?: number; y?: number; n?: string }
  | { c: 'power'; k: PowerId; x: number; y: number; tx?: number; ty?: number }
  | { c: 'job'; q: number; job: number; quiet?: 1; n?: string }
  | { c: 'post'; id: string; n?: string }
  | { c: 'everyone' }
  | { c: 'answer' } // only in older saved games: OKing a request with its power's button (requests are map markers now)
  | { c: 'cheat'; on: CheatId[] }
// n: the squad's name when the order was given (only for the list of orders; playing back ignores it)

/** [tick it was given on, the order] */
export type Logged = [number, Cmd]

export interface Replay {
  v: 1
  id: string
  /** the map's id and its name when the game was played */
  map: string
  mapName: string
  /** who played: 'You', 'Commander bot', or a plan's name */
  who: string
  seed: number
  powers: PowerId[]
  /** when it was saved (ms since 1970) */
  saved: number
  result: 'win' | 'lose' | 'unfinished'
  /** seconds into the battle when it ended (or when it was saved) */
  time: number
  log: Logged[]
  /** the map exactly as it was played, so later edits don't change the replay */
  mapData: CustomMap
  /** a fingerprint of the game's numbers: if they change, the replay may play out differently */
  stats: string
  /** a fingerprint of the battle code (sim, missions, game data) it was played with, see sim-print.ts */
  code?: string
}

const sq = (sim: Sim, id: number) => sim.squads.find(q => q.id === id) ?? null
const unit = (sim: Sim, id?: number) => (id == null ? null : sim.units.find(u => u.id === id) ?? null)
const at = (x?: number, y?: number): Pt | undefined => (x == null || y == null ? undefined : { x, y })

/** Carry out one order on the sim, and write it down if the sim is recording. Returns what the sim's own
 *  call returns (the new squad for call-ins, true/false for powers and jobs). */
export function act(sim: Sim, cmd: Cmd): any {
  // watching a battle back: it plays out exactly as it went, so nobody can give it a new order
  if (sim.watchOnly) return cmd.c === 'rifles' || cmd.c === 'special' ? null : false
  const r = apply(sim, cmd)
  // calls that did nothing (not ready yet) needn't be kept: they change nothing
  if (sim.log && r !== false && r !== null) {
    const name = 'q' in cmd ? sq(sim, cmd.q)?.name : r && typeof r === 'object' ? (r as Squad).name : undefined
    sim.log.push([sim.steps, name && cmd.c !== 'power' && cmd.c !== 'answer' && cmd.c !== 'everyone' && cmd.c !== 'cheat' ? { ...cmd, n: name } : cmd])
  }
  return r
}

/** An order in a few words, for the list beside a replay: "Rifles 1: attack C3". */
export function describe(sim: Sim, cmd: Cmd): string {
  const sec = (x: number, y: number) => sectorName(sim.sectorOf({ x, y }))
  const who = 'n' in cmd && cmd.n ? cmd.n : 'A squad'
  switch (cmd.c) {
    case 'spot': return `${who}: go to ${sec(cmd.x, cmd.y)}`
    case 'sector': return `${who}: ${cmd.goal} ${sectorName({ i: cmd.i, j: cmd.j })}`
    case 'order': return `${who}: ${cmd.type} at ${sec(cmd.x, cmd.y)}`
    case 'escort': return `${who}: escort`
    case 'rifles': return `Call in riflemen${cmd.n ? ` (${cmd.n})` : ''}`
    case 'special': return `Call in ${STATS.specials[cmd.id]?.label ?? cmd.id}${cmd.n ? ` (${cmd.n})` : ''}`
    case 'power': return `${POWERS[cmd.k]?.name ?? cmd.k} on ${sec(cmd.x, cmd.y)}`
    case 'job': return `${who}: engineer job`
    case 'post': return 'Reinforcements go to another post'
    case 'everyone': return 'Everyone in'
    case 'answer': return 'OK a squad\'s request'
    case 'cheat': return cmd.on.length ? `Codes: ${cmd.on.join(', ')}` : 'Codes off'
  }
}
function apply(sim: Sim, cmd: Cmd): any {
  switch (cmd.c) {
    case 'spot': { const q = sq(sim, cmd.q); if (!q) return false; sim.spotOrder(q, cmd.x, cmd.y, cmd.r, cmd.face, !!cmd.quiet); return true }
    case 'sector': { const q = sq(sim, cmd.q); if (!q) return false; sim.sectorOrder(q, cmd.goal, { i: cmd.i, j: cmd.j, ...(cmd.part != null ? { part: cmd.part } : {}) }, !!cmd.quiet); return true }
    case 'order': { const q = sq(sim, cmd.q); if (!q || (cmd.type as string) === 'fallback') return false /* Fall back was cut: an older saved game just skips it */; sim.issue(q, cmd.type, cmd.x, cmd.y, !!cmd.quiet, unit(sim, cmd.tgt), cmd.nosec ? { sector: null } : undefined); return true }
    case 'escort': { const q = sq(sim, cmd.q); if (!q) return false; sim.command(q, cmd.x, cmd.y, unit(sim, cmd.tgt)); return true }
    case 'rifles': return sim.callRifles(at(cmd.x, cmd.y))
    case 'special': return sim.callSpecial(cmd.id, at(cmd.x, cmd.y))
    case 'power': return sim.callPower(cmd.k, { x: cmd.x, y: cmd.y }, at(cmd.tx, cmd.ty))
    case 'job': { const q = sq(sim, cmd.q), j = sim.jobs.find(o => o.id === cmd.job); return q && j ? sim.orderJob(q, j, !!cmd.quiet) : false }
    case 'post': sim.setArrivePost(cmd.id); return true
    case 'everyone': return sim.everyoneIn()
    case 'answer': return sim.answerRequest()
    case 'cheat': sim.setCheats(cmd.on); return true
  }
}

// Shorthands for the game and the bots, so they read like orders.
export const orders = {
  /** The player's order: a spot, how far the squad may roam from it, and which way it faces (see Sim.spotOrder). */
  spot: (sim: Sim, q: Squad, x: number, y: number, r: number, face?: number, quiet = false) => act(sim, { c: 'spot', q: q.id, x, y, r, ...(face != null ? { face } : {}), ...(quiet ? { quiet: 1 as const } : {}) }),
  sector: (sim: Sim, q: Squad, goal: SectorGoal, s: { i: number; j: number; part?: number }, quiet = false) => act(sim, { c: 'sector', q: q.id, goal, i: s.i, j: s.j, ...(s.part != null ? { part: s.part } : {}), ...(quiet ? { quiet: 1 as const } : {}) }),
  /** noSector: the order is not part of a sector order (it clears the squad's sector) */
  issue: (sim: Sim, q: Squad, type: OrderType, x: number, y: number, quiet = false, target: Unit | null = null, noSector = false) => act(sim, { c: 'order', q: q.id, type, x, y, ...(target ? { tgt: target.id } : {}), ...(quiet ? { quiet: 1 as const } : {}), ...(noSector ? { nosec: 1 as const } : {}) }),
  escort: (sim: Sim, q: Squad, x: number, y: number, target: Unit) => act(sim, { c: 'escort', q: q.id, x, y, tgt: target.id }),
  rifles: (sim: Sim, p?: Pt): Squad | null => act(sim, { c: 'rifles', ...(p ? { x: p.x, y: p.y } : {}) }),
  special: (sim: Sim, id: SpecialId, p?: Pt): Squad | null => act(sim, { c: 'special', id, ...(p ? { x: p.x, y: p.y } : {}) }),
  power: (sim: Sim, k: PowerId, p: Pt, to?: Pt): boolean => act(sim, { c: 'power', k, x: p.x, y: p.y, ...(to ? { tx: to.x, ty: to.y } : {}) }),
  job: (sim: Sim, q: Squad, job: { id: number }, quiet = false): boolean => act(sim, { c: 'job', q: q.id, job: job.id, ...(quiet ? { quiet: 1 as const } : {}) }),
  post: (sim: Sim, id: string): boolean => act(sim, { c: 'post', id }),
  everyone: (sim: Sim): boolean => act(sim, { c: 'everyone' }),
  /** switch the cheat codes to exactly these (a saved game keeps when) */
  cheat: (sim: Sim, on: CheatId[]): boolean => act(sim, { c: 'cheat', on }),
}

declare const __SIM_PRINT__: string | undefined
/** The battle code's fingerprint, baked in at build time ('dev' when running from source, as in tests). */
export const CODE_PRINT: string = typeof __SIM_PRINT__ !== 'undefined' ? __SIM_PRINT__ : 'dev'
/** Has the game changed since this replay was played, so it may not play out the same? */
export function replayDrift(r: Replay): { numbers: boolean; code: boolean } {
  return { numbers: r.stats !== statsPrint(), code: !!r.code && r.code !== 'dev' && CODE_PRINT !== 'dev' && r.code !== CODE_PRINT }
}
/** A short fingerprint of every game number (STATS). */
export function statsPrint(): string {
  const s = JSON.stringify(STATS); let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return (h >>> 0).toString(36)
}

/** Wrap up a recorded game as a replay. */
export function makeReplay(sim: Sim, map: CustomMap, who: string, seed: number, powers: PowerId[], log: Logged[] = sim.log ?? []): Replay {
  return {
    v: 1, id: `r${Date.now().toString(36)}${Math.floor(sim.t)}`, map: map.id, mapName: map.name, who, seed, powers: powers.slice(), saved: Date.now(),
    result: sim.over ? sim.over.result : 'unfinished', time: sim.over ? sim.over.t : sim.t, log: log.slice(), mapData: JSON.parse(JSON.stringify(map)), stats: statsPrint(), code: CODE_PRINT,
  }
}

/** The mission a replay was played on, built from its own copy of the map. */
export function replayMission(r: Replay): MissionDef { const m = r.mapData; return customMission(m.id, () => [m]) }

/** Plays a replay back: step() runs one tick, giving each order on the tick it was first given. */
export class Player {
  readonly sim: Sim
  private next = 0
  constructor(readonly replay: Replay, events = true) {
    this.sim = new Sim(replayMission(replay), { seed: replay.seed, powers: replay.powers, events })
    this.sim.watchOnly = true
    this.orders()
  }
  private orders() {
    const L = this.replay.log
    while (this.next < L.length && L[this.next][0] <= this.sim.steps) apply(this.sim, L[this.next++][1])
  }
  /** One tick. False once the battle is over (or the recording ran out on an unfinished game). */
  step(): boolean {
    if (this.sim.over || this.done) return false
    this.sim.tick(); this.orders()
    return true
  }
  /** an unfinished game stops where it was saved */
  get done() { return !!this.sim.over || (this.replay.result === 'unfinished' && this.sim.t >= this.replay.time) }
  /** index of the next order to be given (the list shows the ones already given) */
  get given() { return this.next }
}

// ---------------- keeping them (this browser only) ----------------
const KEY = 'kao2-replays', RECENT = 'kao2-replays-recent'
/** saved replays, newest first */
export const MAX_SAVED = 40
/** your own lab games kept automatically, newest first */
export const MAX_RECENT = 5
function read(k: string): Replay[] { try { const l = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(l) ? l.filter(r => r && r.v === 1) : [] } catch (_) { return [] } }
function write(k: string, l: Replay[]) { try { localStorage.setItem(k, JSON.stringify(l)); return true } catch (_) { return false } }
export const savedReplays = () => read(KEY)
export const recentReplays = () => read(RECENT)
/** Keep a replay for good. False if the browser is out of room. */
export function saveReplay(r: Replay): boolean { const l = read(KEY).filter(o => o.id !== r.id); l.unshift(r); return write(KEY, l.slice(0, MAX_SAVED)) }
/** Keep one of your own games for a while (the last few only). */
export function keepRecent(r: Replay) { const l = read(RECENT).filter(o => o.id !== r.id); l.unshift(r); write(RECENT, l.slice(0, MAX_RECENT)) }
/** Take a game off the recent list (once it's saved for good). */
export function deleteRecent(id: string) { write(RECENT, read(RECENT).filter(o => o.id !== id)) }
export function deleteReplay(id: string) { write(KEY, read(KEY).filter(o => o.id !== id)); write(RECENT, read(RECENT).filter(o => o.id !== id)) }
export function renameReplay(id: string, who: string) { for (const k of [KEY, RECENT]) { const l = read(k); const r = l.find(o => o.id === id); if (r) { r.who = who; write(k, l) } } }
