// The deterministic simulation. No DOM, no audio, no Math.random: give it a
// mission and a seed and it plays out the same way every time. The game, the
// tests and the balance bots all drive this same class.
import { CHEAT, DICE_POOL, type CheatId } from '../data/cheats'
import { behaviourOf, rowOf, STATS, type Behaviour, type OrderType, type PowerId, type SpecialId, type UnitKind } from '../data/stats'
import { line as fillLine, LINES, ORDER_ACK, REQUEST_LINES, SECTOR_LINES } from '../data/lines'
import { fill, POWERS } from '../data/powers'
import type { MissionDef } from '../missions/types'
import { angleDiff, clamp, dist, mulberry32, segRect, type Pt } from './geom'
import { World } from './world'
import { clampToSector, gridFor, inSector, sectorAt, sectorCenter, sectorName, sectorRect, type Grid, type Sector } from './sectors'
import { nearestIn, partAt, partRects, sectorParts, type Parts } from './sector-parts'
import { Script } from '../missions/triggers'
import type { Logged } from './replay'
import { besiege, buildWalls, breached, canBreak, orderWall, siegeTick, stoneOnWalls, wallAt, wallBetween, wallDist } from './siege'
import { buildJobs, jobsTick, orderJob } from './jobs'
import { pickupsTick, squadDown, vehicleDown } from './pickups'
import { dropShotDown, flakBlast, flakPlane, flakTick, manEmplacements, type Flak } from './emplacements'
import type { Wall,
  RadioTags,
  BlastRun, ControlPoint, Crate, DeathKind, Fire, GameStats, Order, ParaDrop, Pickup, PickupKind, Plane, PowerState, Rocket, SeenRecord,
  Activity, Arrow, Heli, Job, RifleState, SectorGoal, Shell, Side, SimEvent, Slot, Smoke, SpecialState, Squad, Stance, SupportRequest, Transport, Trouble, Uav, Unit,
} from './types'
import { POWER_STYLES } from '../data/power-styles'
import { pullsBack } from './pull-back'
import { arrowsTick, blow, handToHand, loose, meleeMove, vsOf } from './melee'
import { callStyled, domeCovers, domeRoof, domeStop, frozen, podLand, stylesTick, type Dome, type Emp, type Sweep, type Turret } from './power-styles'

export const DT = 1 / 60
const ORDER_STANCE: Record<OrderType, Stance> = { move: 'cautious', attack: 'aggressive', defend: 'cautious', suppress: 'cautious', flank: 'cautious', escort: 'cautious' }

// how each unit's weapon fires (a unit's behavior follows its weapon family, not its name)
/** n offsets `gap` apart, centred on 0: where bombs or fire land along a plane's line. */
const line = (n: number, gap: number) => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * gap)
/** Shortest drag (px) that counts as aiming a plane's run; anything shorter is a plain tap. */
export const AIM_MIN = 12
const SOUTH: Pt = { x: 0, y: -1 } // heading of a plane that comes from the south (flies up the map)
/** Which way a plane flies when the player pressed at `p` and dragged to `to`: toward `to`, or up the map. */
export function heading(p: Pt, to?: Pt): Pt {
  const d = to ? Math.hypot(to.x - p.x, to.y - p.y) : 0
  return to && d >= AIM_MIN ? { x: (to.x - p.x) / d, y: (to.y - p.y) / d } : SOUTH
}
/** Where a bombing run's bombs (air) or fires (napalm) will land, in drop order, if called at `p` aimed toward `to`.
 *  Other powers drop no line, so: just `p`. Used for the aiming preview. */
export function runSpots(k: PowerId, p: Pt, to?: Pt): Pt[] {
  const h = heading(p, to)
  const offs = k === 'air' ? line(STATS.powers.air.bombs, STATS.powers.air.bombGap) : k === 'napalm' ? line(STATS.powers.napalm.fires, STATS.powers.napalm.fireGap) : [0]
  return [...offs].sort((a, b) => b - a).map(o => ({ x: p.x - h.x * o, y: p.y - h.y * o }))
}
/** The compass word (north, south-east...) for a direction on the map (north = up). */
export function compass(x: number, y: number): string {
  const i = Math.round(Math.atan2(x, -y) / (Math.PI / 4)) & 7
  const W = LINES.words
  return [W.north, W.northEast, W.east, W.southEast, W.south, W.southWest, W.west, W.northWest][i]
}
const bh = (u: Unit): Behaviour => behaviourOf(u.weapon)
/** Convoy trucks: driven by the mission script, unarmed, never selected. */
export const isCargo = (u: Unit) => u.squad.role === 'convoy'

export interface SimOptions { seed?: number; powers?: PowerId[]; events?: boolean; noRifles?: boolean; /** no squads arrive on their own */ noAuto?: boolean }

/** Is e in front of a pillbox gunner at s: within STATS.pillbox.arc of straight out of its front (south) slit? */
export function inSlit(s: Pt, e: Pt) {
  const a = Math.atan2(e.y - s.y, e.x - s.x) - Math.PI / 2
  return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) <= STATS.pillbox.arc
}

/** Men this close (px) see each other even inside smoke. */
const SMOKE_NEAR = 45

export class Sim {
  readonly mission: MissionDef
  readonly world: World
  readonly W: number; readonly H: number
  t = 0
  /** ticks run so far (saved games give each order on the tick it was given, see sim/replay.ts) */
  steps = 0
  /** cheat codes switched on right now (data/cheats.ts); `fx` is the same as a lookup, `cheated` stays true once any was on */
  cheats: CheatId[] = []
  private fx: Partial<Record<CheatId, boolean>> = {}
  private rolled: CheatId | null = null
  private nextRoll: number = CHEAT.diceEvery
  private m80: Pt[] = []
  cheated = false
  /** while recording: every order a player gave, with its tick (sim/replay.ts act()) */
  log: Logged[] | null = null
  /** a battle being watched back (Player): it only plays its own saved orders, and refuses any new one */
  watchOnly = false
  private rng: () => number
  private nextId = 1
  readonly keepEvents: boolean
  events: SimEvent[] = []

  units: Unit[] = []
  squads: Squad[] = []
  points: ControlPoint[] = []
  rockets: Rocket[] = []
  shells: Shell[] = []
  arrows: Arrow[] = []
  planes: Plane[] = []
  fires: Fire[] = []
  smokes: Smoke[] = []
  uavs: Uav[] = []
  crates: Crate[] = []
  /** supply crates the enemy left behind (src/sim/pickups.ts), and how many enemy squads and vehicles are down */
  pickups: Pickup[] = []
  squadsDown = 0; vehiclesDown = 0; cratesDropped = 0; pickupTold: Partial<Record<PickupKind, boolean>> = {}
  paraFall: ParaDrop[] = []
  transports: Transport[] = []
  helis: Heli[] = []
  /** a pack's own powers (src/sim/power-styles.ts): shield domes, beam sweeps, EMP pulses and turrets */
  domes: Dome[] = []
  sweeps: Sweep[] = []
  emps: Emp[] = []
  turrets: Turret[] = []
  /** engineer jobs on the map (src/sim/jobs.ts) */
  jobs: Job[] = []
  /** a fort's walls and gates (src/sim/siege.ts) */
  walls: Wall[] = []
  /** olive flak guns (src/sim/emplacements.ts) */
  flaks: Flak[] = []

  visK = new Set<Unit>(); visO = new Set<Unit>()
  seenK = new Map<number, SeenRecord>(); seenO = new Map<number, SeenRecord>()
  revealUntil = 0
  private visTimer = 0; private sqTimer = 0

  powers: PowerId[]
  powerReadyAt: PowerState
  /** what a squad is asking for, shown as a marker on the map (one at a time) */
  request: SupportRequest | null = null
  private reqTimer = 0; private lastReqAt = -999
  cp: number
  specials: Record<SpecialId, SpecialState>
  /** the specials this mission lets you call in (all of them unless the mission lists its own) */
  roster: SpecialId[]
  rifles: RifleState = { readyAt: STATS.riflemen.firstReady, called: 0 }
  /** the roster (up to 6 squads) and what is left to pay for arrivals with */
  slots: Slot[] = []
  reserves = 0
  /** what the mission started with */
  private reservesAtStart = 0
  /** All in: pressed yet, how many of its squads are still to come, and when the next one does */
  allIn = { used: false, left: 0, next: 0 }
  noAuto = false
  /** where arrivals come in: the id of a command post you hold (null: the one nearest the fighting) */
  arrivePost: string | null = null
  private lastArrive = -99
  stats: GameStats = {
    kLost: 0, alliesLost: 0, holdouts: 0, rescued: 0, riflesLost: 0, oLost: 0, specialsCalled: 0, respawns: 0, multi: 0, multiBonus: 0, bestBlast: 0,
    trucks: 0, tanksKilled: 0, bazookaTankKills: 0, ff: 0, squadsWiped: 0, airBest: 0, artyBest: 0, tankCap: false, oliveTanksSeen: 0,
  }
  over: { result: 'win' | 'lose'; t: number } | null = null
  /** Free-form state for the mission script. */
  ms: Record<string, any> = {}
  /** The mission's triggers: after N seconds, on capture, when something becomes true. */
  script = new Script()
  private blast: { x: number; y: number; run: BlastRun | null; kills: number; side?: Side } | null = null
  private burning = false
  /** a gunship's minigun is hitting right now (from above: foxholes don't help) */
  private strafing = false

  constructor(mission: MissionDef, opts: SimOptions = {}) {
    this.mission = mission
    this.W = mission.size.w; this.H = mission.size.h
    this.world = new World(this.W, this.H, mission.obstacles, mission.mapSeed)
    if (mission.marsh) this.world.paintMarsh(mission.marsh.areas, mission.marsh.fords)
    if (mission.highGround) this.world.paintHigh(mission.highGround.hills, mission.highGround.cliffs, mission.highGround.cuts)
    if (mission.woods?.length) this.world.plantWoods(mission.woods)
    this.rng = mulberry32(opts.seed ?? 1)
    this.keepEvents = opts.events !== false
    this.powers = (opts.powers ?? mission.standardPowers).filter(p => mission.powers.includes(p))
    this.powerReadyAt = Object.fromEntries(Object.keys(STATS.powers).map(k => [k, (STATS.powers as any)[k].firstReady ?? 0])) as PowerState
    this.cp = STATS.commandPoints.start
    this.jobs = buildJobs(this)
    this.walls = buildWalls(this)
    // engineers only come on maps with engineer jobs, siege engines on maps with walls, sappers (who do both) on either
    const okSpecial = (k: string) => !!STATS.specials[k] && (this.walls.length > 0 || !STATS.specials[k].men.some(m => STATS.units[m]?.engine || (STATS.units[m]?.sapper && !this.jobs.length))) && (this.walls.length > 0 || this.jobs.length > 0 || !STATS.specials[k].men.every(m => STATS.units[m]?.engineer))
    const rifleSlots: Slot[] = Array.from({ length: opts.noRifles ? 0 : STATS.riflemen.squads }, () => ({ id: 'rifles', start: true }))
    let slots: Slot[] = mission.roster ? mission.roster.filter(r => r.id === 'rifles' || okSpecial(r.id)).map(r => ({ id: r.id, start: !!r.start })) : [...rifleSlots, ...(mission.specials ?? Object.keys(STATS.specials)).filter(okSpecial).map(id => ({ id, start: false }))]
    if (opts.noRifles) slots = slots.filter(s => s.id !== 'rifles')
    this.slots = slots.slice(0, STATS.fieldCap)
    this.noAuto = !!opts.noAuto || !!mission.noAuto
    this.reserves = this.reservesAtStart = mission.reserves ?? STATS.reserves.start
    this.roster = [...new Set(this.slots.filter(s => s.id !== 'rifles').map(s => s.id))]
    this.specials = Object.fromEntries(this.roster.map(k => { const s = STATS.specials[k]; return [k, { readyAt: s.firstReady, called: 0 }] })) as Record<SpecialId, SpecialState>
    this.flaks = manEmplacements(this)
    this.points = mission.points.map(p => ({ ...p, base: !!p.base, prog: p.owner === 'khaki' ? 100 : -100, k: 0, o: 0 }))
    // The squads that start on the field.
    let nr = 0
    for (const sl of this.slots) {
      if (!sl.start) continue
      if (sl.id === 'rifles') { const home = mission.anchors[`rifles${++nr}`] ?? mission.anchors.rally; this.makeRifleSquad(home, home) }
      else this.makeSpecial(sl.id, this.mission.anchors.rally)
    }
    this.renumber()
    mission.setup(this)
  }

  // ---------------- randomness ----------------
  rand() { return this.rng() }
  R(a: number, b: number) { return a + this.rng() * (b - a) }
  pick<T>(a: T[]): T { return a[Math.floor(this.rng() * a.length)] }

  // ---------------- events ----------------
  emit(ev: SimEvent) { if (this.keepEvents) this.events.push(ev) }
  drainEvents() { const e = this.events; this.events = []; return e }
  /** A line on the radio. Command speaks news, squads chat, unless tags say otherwise. */
  radio(from: string, text: string, tags: RadioTags = {}) { this.emit({ e: 'radio', from, text, tier: tags.tier ?? (from === 'HQ' ? 'news' : 'chat'), ...tags }) }
  /** A line that needs the player now: a threat, an objective slipping, a squad asking for help. */
  alert(from: string, text: string, key: string, sticky = false) { this.radio(from, text, { tier: 'act', key, sticky }) }
  callout(x: number, y: number, text: string, col: string) { this.emit({ e: 'callout', x, y, text, col }) }
  banner(t: string, p: string) { this.emit({ e: 'banner', t, p }) }
  say(sq: Squad, key: string, text: string, gap: number, s?: string) {
    if (sq.role === 'ally') return false // allies keep off the net but for their own scripted lines (src/sim/allies.ts)
    if (this.t - (sq.lastMsg[key] ?? -999) < gap) return false
    sq.lastMsg[key] = this.t; this.radio(sq.name, text, { key, s }); return true
  }

  // ---------------- units and squads ----------------
  makeUnit(side: Side, kind: UnitKind, x: number, y: number, sq: Squad): Unit {
    const U = rowOf(kind)
    const u: Unit = {
      id: this.nextId++, side, kind, weapon: U.weapon as any, armored: U.armor === 'armor', x, y, face: side === 'khaki' ? -Math.PI / 2 : Math.PI / 2,
      hp: U.hp, maxHp: U.hp, alive: true, cool: this.rand(), burstLeft: 0, grenadeCool: this.rand() * 3,
      path: null, pi: 0, spot: null, supp: 0, target: null, nextScan: 0, lastFired: -99, lastShotAt: -99, lastTargetAt: -99,
      moving: false, holding: false, flaming: -99, squad: sq, attacker: null, respawnAt: null, 
    }
    this.units.push(u); return u
  }
  makeSquad(side: Side, role: Squad['role'], name: string, key: string, spots: Pt[], kinds: UnitKind[], opts: { ai?: Squad['ai']; home?: Pt; special?: SpecialId } = {}): Squad {
    const sq: Squad = {
      id: this.nextId++, side, role, special: opts.special, name, key, num: 0, members: [], kinds: spots.map((_, i) => kinds[i] ?? 'rifle'),
      order: { type: 'defend', x: 0, y: 0, stance: 'cautious', at: 0, quiet: true, initial: true }, arrived: true, ai: opts.ai ?? null,
      home: opts.home ?? spots[0], lastMsg: {}, size: spots.length, dead: false, lastReeval: 0, compromisedUntil: 0, noRespawn: true, wp: 0, engaged: false, calledAt: this.t,
    }
    spots.forEach((p, i) => sq.members.push(this.makeUnit(side, kinds[i] ?? 'rifle', p.x, p.y, sq)))
    const c = centroid(sq.members); sq.order.x = c.x; sq.order.y = c.y
    if (side === 'khaki' && (role === 'rifle' || role === 'special')) this.everFielded = true
    this.squads.push(sq); return sq
  }
  renumber() { this.khakiSquads().forEach((q, i) => (q.num = i + 1)) }
  khakiSquads() { return this.squads.filter(q => q.side === 'khaki' && q.role !== 'convoy' && q.role !== 'ally' && !(q.role !== 'rifle' && q.dead)) }
  aliveOf(sq: Squad) { return sq.members.filter(m => m.alive) }
  point(id: string) { return this.points.find(p => p.id === id)! }
  knownEnemies(side: Side) {
    const map = side === 'khaki' ? this.seenK : this.seenO, out: SeenRecord[] = []
    for (const v of map.values()) if (v.e.alive && this.t - v.t < 25) out.push(v)
    return out
  }
  addCp(n: number) { this.cp = Math.min(STATS.commandPoints.max, this.cp + n) }

  // ---------------- orders ----------------
  /** The player's order: "Attack C3" or "Defend A2".
   *  Attack: go in and hunt down every enemy inside the sector (storm and take an objective in it),
   *  then hold it. Defend: go there carefully, take the best cover inside it, fight anything that
   *  comes in, and never leave it. */
  sectorOrder(sq: Squad, goal: SectorGoal, s: Sector, quiet = false) {
    const alive = this.aliveOf(sq); if (!alive.length) return
    const g = this.grid, rect = sectorRect(g, s), c = this.secCenter(s)
    const pts = this.points.filter(q => !q.base && this.inSec(s, q))
    // things the mission wants men to stand on (targets to blow up), for khaki
    const spots = sq.side === 'khaki' ? (this.mission.sectorSpots?.(this) ?? []).filter(q => this.inSec(s, q)) : []
    let p: Pt = c
    if (goal === 'attack') {
      const known = this.enemiesIn(sq.side, s), pt = pts.find(q => q.owner !== sq.side) ?? spots[0]
      // enemies already known in there: go straight for the nearest, the squad's own way (see attackPlan)
      if (known.length) {
        const sc = centroid(alive), e = known.reduce((a, b) => (Math.hypot(b.x - sc.x, b.y - sc.y) < Math.hypot(a.x - sc.x, a.y - sc.y) ? b : a)).e
        this.issue(sq, this.attackPlan(sq, e), e.x, e.y, true, e, { sector: s, goal })
        if (!quiet) sq.order.loud = true
        if (sq.side === 'khaki' && !quiet) { this.emit({ e: 'radio', from: sq.name, text: SECTOR_LINES.attack.replace('{s}', sectorName(s)), cmd: true }); this.emit({ e: 'orderFlash', x: c.x, y: c.y }) }
        return
      }
      p = pt ?? c
    } else if (pts.length || spots.length) p = pts[0] ?? spots[0]
    else { const sp = this.world.coverSpots(c.x, c.y, s.spot ? s.spot.r * 0.8 : Math.min(rect.w, rect.h) * 0.45, { x: 0, y: -1 }, false).filter(q => this.inSec(s, q, 12)); if (sp.length) p = sp.reduce((a, b) => (b.q > a.q || (b.q === a.q && Math.hypot(b.x - c.x, b.y - c.y) < Math.hypot(a.x - c.x, a.y - c.y)) ? b : a)) }
    this.issue(sq, goal === 'attack' ? 'attack' : 'defend', p.x, p.y, true, null, { sector: s, goal })
    if (!quiet) sq.order.loud = true
    if (sq.side === 'khaki' && !quiet) { this.emit({ e: 'radio', from: sq.name, text: SECTOR_LINES[goal].replace('{s}', sectorName(s)), cmd: true }); this.emit({ e: 'orderFlash', x: c.x, y: c.y }) }
  }
  /** The player's order: press a spot and drag. The squad goes to the spot, hunts any known enemy inside the
   *  circle of radius r round it, then holds there facing `face`. The sector that holds the spot is just its name
   *  on the radio. With no `face`, they look toward the nearest known enemy, else the way they were walking. */
  spotOrder(sq: Squad, x: number, y: number, r: number, face?: number, quiet = false) {
    const alive = this.aliveOf(sq); if (!alive.length) return
    if (this.walls.length) { const w = wallAt(this, { x, y }, STATS.walls.press, 'khaki'); if (w && canBreak(this, sq, w) && orderWall(this, sq, w, quiet)) return }
    const S = STATS.spot, p = this.world.openPoint(clamp(x, 12, this.W - 12), clamp(y, 12, this.H - 12))
    const rad = clamp(r, S.minRadius, S.maxRadius), c = centroid(alive)
    let f = face
    if (f == null) {
      const near = this.knownEnemies(sq.side).reduce<SeenRecord | null>((a, b) => (!a || Math.hypot(b.x - p.x, b.y - p.y) < Math.hypot(a.x - p.x, a.y - p.y) ? b : a), null)
      f = near ? Math.atan2(near.y - p.y, near.x - p.x) : Math.hypot(p.x - c.x, p.y - c.y) > 4 ? Math.atan2(p.y - c.y, p.x - c.x) : sq.side === 'khaki' ? -Math.PI / 2 : Math.PI / 2
    }
    this.sectorOrder(sq, 'attack', { ...this.sectorOf(p), spot: { x: p.x, y: p.y, r: rad, face: f } }, quiet)
  }
  /** The map's sector grid. */
  get grid() { return this._grid ??= gridFor(this.W, this.H, this.mission.sectors) }
  private _grid: Grid | null = null
  private _parts = new Map<number, { rev: number; P: Parts }>()
  /** How cliffs and water split sector s (worked out once, again only if the ground changes). */
  parts(s: Sector): Parts {
    const key = s.j * 64 + s.i, had = this._parts.get(key)
    if (had && had.rev === this.world.blockRev) return had.P
    const P = sectorParts(this.world, this.grid, s); this._parts.set(key, { rev: this.world.blockRev, P }); return P
  }
  /** The sector the player means by pressing p: in a split sector, the side of the cliff they pressed. */
  sectorPick(p: Pt): Sector {
    const s = this.sectorOf(p), P = this.parts(s)
    return P.n > 1 ? { ...s, part: partAt(P, p) } : s
  }
  /** A sector order's part, or null when it covers the whole sector (unsplit, or the ground has changed since). */
  private partOf(s: Sector): { P: Parts; i: number } | null {
    if (s.part == null) return null
    const P = this.parts(s); return s.part < P.n && P.n > 1 ? { P, i: s.part } : null
  }
  /** Is p in sector s (and on its side of any cliff, when the order named one)? */
  inSec(s: Sector, p: Pt, inset = 0) {
    if (s.spot) return Math.hypot(p.x - s.spot.x, p.y - s.spot.y) <= s.spot.r - inset
    if (!inSector(this.grid, s, p, inset)) return false
    const k = this.partOf(s); return !k || partAt(k.P, p) === k.i
  }
  /** The middle of sector s, or of its side of the cliff. */
  secCenter(s: Sector): Pt { if (s.spot) return s.spot; const k = this.partOf(s); return k ? k.P.center[k.i] : sectorCenter(this.grid, s) }
  /** Rectangles covering sector s, or only its side of the cliff: for shading it on the map. */
  secRects(s: Sector) { if (s.spot) return []; const k = this.partOf(s); return k ? partRects(k.P, k.i, this.grid, s) : [sectorRect(this.grid, s)] }
  /** The nearest open spot to p inside sector s (on its side of any cliff). */
  private intoSec(s: Sector, p: Pt): Pt {
    if (s.spot) { const d = Math.hypot(p.x - s.spot.x, p.y - s.spot.y), k = d > s.spot.r - 6 ? Math.max(0, s.spot.r - 6) / d : 1; return this.world.openPoint(s.spot.x + (p.x - s.spot.x) * k, s.spot.y + (p.y - s.spot.y) * k) }
    const k = this.partOf(s), q = clampToSector(this.grid, s, p, 12)
    return k && partAt(k.P, q) !== k.i ? nearestIn(k.P, k.i, q) : this.world.openPoint(q.x, q.y)
  }
  sectorOf(p: Pt) { return sectorAt(this.grid, p) }
  /** Enemies of `side` it knows are inside sector s. */
  enemiesIn(side: Side, s: Sector) { return this.knownEnemies(side).filter(e => this.inSec(s, e)) }
  /** Send a squad's engineers to an engineer job (see sim/jobs.ts). */
  orderJob(sq: Squad, job: Job, quiet = false) { return orderJob(this, sq, job, quiet) }
  /** Escort a friendly tank or truck: follow it and stay close. */
  command(sq: Squad, x: number, y: number, target: Unit | null = null) {
    if (target && target.side === sq.side && (target.armored || isCargo(target)) && target.squad !== sq) this.issue(sq, 'escort', x, y, false, target)
  }
  /** How an attacking squad goes after one enemy: machine gunners pin it, riflemen sneak round an enemy
   *  dug in behind cover, the rest charge. */
  attackPlan(sq: Squad, e: Unit): OrderType {
    const alive = this.aliveOf(sq)
    if (!alive.length || e.armored) return 'attack'
    if (alive.some(m => bh(m).pins)) return 'suppress'
    if (alive.some(m => bh(m).charges) || alive.length < 3) return 'attack'
    return this.world.coverMult(centroid(alive), e, STATS.coverHard, STATS.coverScrub) < 1 ? 'flank' : 'attack'
  }
  /** What a squad is doing right now, for its map tag, its card and the radio. */
  activity(sq: Squad): Activity {
    const al = this.aliveOf(sq), o = sq.order
    if (!al.length) return 'regroup'
    const moving = al.some(m => m.path)
    if (al.filter(m => m.supp > STATS.pinnedAt && !m.armored).length >= Math.ceil(al.length / 2)) return 'pinned'
    if (o.initial) return 'waiting'
    if (o.job && al.some(m => m.workAt !== undefined && this.t - m.workAt < 0.5)) return 'working'
    if (o.type === 'escort') return 'escort'
    if (o.type === 'flank') return 'flank'
    if (o.type === 'suppress') return 'pin'
    if (o.type === 'attack') {
      const pt = o.target ? null : this.objectiveAt(o.x, o.y)
      return pt && pt.owner !== sq.side && al.some(m => Math.hypot(m.x - pt.x, m.y - pt.y) < pt.r) ? 'capture' : 'attack'
    }
    if (moving) return 'moving'
    return al.some(m => this.t - m.lastFired < 1.2) ? 'fighting' : 'cover'
  }
  private objectiveAt(x: number, y: number) { return this.points.find(q => !q.base && Math.hypot(q.x - x, q.y - y) < q.r) ?? null }
  /** Squads settled quietly in cover lie low on their own: they are harder to spot. */
  watching(sq: Squad) { return sq.side === 'khaki' && sq.arrived && !sq.order.initial && (sq.order.type === 'move' || sq.order.type === 'defend') && this.t >= sq.compromisedUntil }
  /** Give a squad an order. target is the enemy for attack/suppress/flank, or the friend for escort.
   *  A new order stays part of the squad's sector order (Attack C3...) unless it's an escort,
   *  or `so` names another one (sector null clears it). */
  issue(sq: Squad, type: OrderType, x: number, y: number, quiet = false, target: Unit | null = null, so?: { sector: Sector | null; goal?: SectorGoal }) {
    const alive = this.aliveOf(sq); if (!alive.length) return
    const keep = type !== 'escort'
    const sector = so ? so.sector : keep ? sq.order.sector ?? null : null, goal = so ? so.goal : keep ? sq.order.goal : undefined
    const stance = ORDER_STANCE[type], W = this.world
    if (target && !target.alive) target = null
    if ((type === 'suppress' || type === 'flank' || type === 'escort') && !target) type = type === 'escort' ? 'move' : 'attack'
    if (target) { x = target.x; y = target.y }
    const p = W.openPoint(x, y); x = p.x; y = p.y
    sq.order = { type, x, y, stance, at: this.t, quiet, target, sector, goal: sector ? goal : undefined }; sq.arrived = false; sq.lastReeval = this.t
    if (target && type !== 'escort') for (const m of alive) if (this.visible(m.side, target) && !this.smokeBlocks(m, target)) m.target = target // no snap shots through smoke
    if (type === 'suppress' || (type === 'attack' && target)) { this.engageOrder(sq, alive, target!, type, quiet); return }
    if (type === 'flank' && this.flankOrder(sq, alive, target!, quiet)) return
    if (type === 'flank') { this.issue(sq, 'attack', x, y, quiet, target); return }
    const c = centroid(alive)
    let dir = { x: x - c.x, y: y - c.y }; const dl = Math.hypot(dir.x, dir.y)
    dir = dl > 1 ? { x: dir.x / dl, y: dir.y / dl } : sq.side === 'khaki' ? { x: 0, y: -1 } : { x: 0, y: 1 }
    let spots: Pt[]
    if (type === 'escort') spots = this.ring(x, y, alive.length, STATS.orders.escort.ring)
    // men with hand weapons gain nothing behind a wall: they stand in ranks on the spot itself
    else if (handToHand(alive[0])) spots = this.formation(x, y, alive.length, dir.x, dir.y, 12 + 2 * rowOf(alive[0].kind).size)
    else if (type === 'attack') {
      const pt = this.points.find(q => Math.hypot(q.x - x, q.y - y) < q.r)
      let cands = W.coverSpots(x, y, 85, dir, false)
      if (pt) cands = cands.filter(c2 => Math.hypot(c2.x - pt.x, c2.y - pt.y) < pt.r - 12)
      if (sector) cands = cands.filter(c2 => this.inSec(sector, c2, 8))
      spots = this.pickSpots(cands, x, y, alive.length, dir)
    } else if (type === 'defend') { const th = this.threatDir(sq.side, x, y, dir); spots = this.pickSpots(W.coverSpots(x, y, 105, th, false).filter(c2 => !sector || this.inSec(sector, c2, 8)), x, y, alive.length, th) }
    else if (type === 'move' && sq.side === 'khaki') { const th = this.threatDir(sq.side, x, y, dir); spots = this.pickSpots(W.coverSpots(x, y, 105, th, false), x, y, alive.length, th) }
    else spots = this.formation(x, y, alive.length, dir.x, dir.y, 20)
    if (sector) spots = spots.map(p2 => this.inSec(sector, p2, 6) ? p2 : this.intoSec(sector, p2))
    W.buildDanger(this.knownEnemies(sq.side), stance)
    const a = assign(alive, spots)
    for (const m of alive) { const sp = a.get(m)!; m.path = W.findPath(m.x, m.y, sp.x, sp.y, stance, m.armored, m.side); m.pi = 0; m.spot = sp; m.post = sp }
    if (sq.side === 'khaki' && !quiet) { this.emit({ e: 'radio', from: sq.name, text: type === 'defend' && alive.every(m => m.armored) ? LINES.orders.defendArmor : ORDER_ACK[type], cmd: true }); this.emit({ e: 'orderFlash', x, y }) }
  }
  private visible(side: Side, u: Unit) { return (side === 'khaki' ? this.visK : this.visO).has(u) }
  private ring(x: number, y: number, n: number, r: number) { const out: Pt[] = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + 0.4; out.push(this.world.openPoint(x + Math.cos(a) * r, y + Math.sin(a) * r)) } return out }
  /** Firing distance band for a unit against a target. */
  private band(m: Unit, e: Unit): [number, number] {
    const R = STATS.weapons[m.weapon].range
    const b = this.fightBand(m, e); if (b) return b
    if (m.armored) return [80, 170]
    return [Math.min(45, R * 0.3), Math.min(R * 0.85, 150)]
  }
  /** The fighting distance a weapon's behaviour asks for against this enemy, or null for the standard one. */
  private fightBand(m: Unit, e: Unit): [number, number] | null {
    const b = bh(m), lo = e.armored ? b.bandArmorMin : b.bandMin, hi = e.armored ? b.bandArmorMax : b.bandMax
    return hi > 0 ? [lo, hi] : null
  }
  /** Attack or suppress one enemy: whoever already has a shot stays put, the rest find a firing spot.
   *  Smoke counts: with no clear spot at the right distance they walk right up to him. */
  private engageOrder(sq: Squad, alive: Unit[], e: Unit, type: OrderType, quiet: boolean) {
    const taken: Pt[] = [], st = ORDER_STANCE[type]
    this.world.buildDanger(this.knownEnemies(sq.side), st)
    for (const m of alive) {
      const R = STATS.weapons[m.weapon].range, d = dist(m, e)
      if (d <= this.rangeOf(m) * 0.9 && this.los(m, e) && (type === 'suppress' || d >= this.minDist(e, this.band(m, e)[0]))) { m.path = null; m.spot = { x: m.x, y: m.y }; taken.push(m.spot); continue }
      const [lo, hi] = type === 'suppress' ? [R * 0.5, R * 0.85] : this.band(m, e)
      const p = this.firePosition(m, e, lo, hi, taken) ?? this.world.openPoint(e.x, e.y)
      m.path = this.world.findPath(m.x, m.y, p.x, p.y, st, m.armored, m.side); m.pi = 0; m.spot = p; taken.push(p)
    }
    if (sq.side === 'khaki' && !quiet) { this.emit({ e: 'radio', from: sq.name, text: ORDER_ACK[type], cmd: true }); this.emit({ e: 'orderFlash', x: e.x, y: e.y }) }
  }
  /** Flank: pick a firing spot about 90 degrees round the target on its open side, and sneak there out of its sight. */
  private flankOrder(sq: Squad, alive: Unit[], e: Unit, quiet: boolean) {
    const W = this.world, F = STATS.orders.flank, c = centroid(alive)
    const R = Math.max(...alive.map(m => STATS.weapons[m.weapon].range)), d = clamp(R * F.distance, 90, 170)
    const a0 = Math.atan2(c.y - e.y, c.x - e.x)
    let best: Pt | null = null, bs = -1e9
    for (const off of [Math.PI / 2, -Math.PI / 2, Math.PI / 3, -Math.PI / 3, (2 * Math.PI) / 3, (-2 * Math.PI) / 3]) {
      const a = a0 + off, p = W.openPoint(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d)
      if (Math.hypot(p.x - e.x, p.y - e.y) < d * 0.6 || !W.los(p, e)) continue
      const open = W.coverMult(p, e, STATS.coverHard, STATS.coverScrub) // 1 = the target has no cover from here
      const sc = open * 200 - Math.abs(off) * 20 - Math.hypot(p.x - c.x, p.y - c.y) * 0.1
      if (sc > bs) { bs = sc; best = p }
    }
    if (!best) return false
    sq.order.x = best.x; sq.order.y = best.y
    const known = this.knownEnemies(sq.side)
    W.buildDanger(known, 'cautious'); W.addSightDanger(known, F.sightWeight)
    const dir = { x: (e.x - best.x) / d, y: (e.y - best.y) / d }
    const spots = this.formation(best.x, best.y, alive.length, -dir.y, dir.x, 16), a = assign(alive, spots)
    for (const m of alive) { const sp = a.get(m)!; m.path = W.findPath(m.x, m.y, sp.x, sp.y, 'cautious', m.armored, m.side); m.pi = 0; m.spot = sp; m.target = null }
    if (sq.side === 'khaki' && !quiet) { this.emit({ e: 'radio', from: sq.name, text: ORDER_ACK.flank, cmd: true }); this.emit({ e: 'orderFlash', x: best.x, y: best.y }) }
    return true
  }
  /** The men a squad drawn on the map really fields: STATS.regiment for each one listed, the extra ones standing round them. */
  muster(spots: Pt[], kinds: UnitKind[]): { spots: Pt[]; kinds: UnitKind[] } {
    const k = STATS.regiment, foot = kinds.filter(x => x !== 'truck' && !rowOf(x).engine)
    if (k <= 1 || !foot.length) return { spots, kinds }
    const out = { spots: [...spots], kinds: [...kinds] }, c = centroid(spots), extra = Math.round(foot.length * k) - foot.length
    for (let i = 0, ring = 1; i < extra; ring++) {
      const n = Math.min(extra - i, 8 * ring), r = 26 + 20 * ring
      for (let j = 0; j < n; j++, i++) { const a = (j / n) * Math.PI * 2, p = this.world.openPoint(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r), shut = this.walls.some(w => segRect(c.x, c.y, p.x, p.y, w.ob.x, w.ob.y, w.ob.x + w.ob.w, w.ob.y + w.ob.h)); out.spots.push(shut ? spots[i % spots.length] : p); out.kinds.push(foot[i % foot.length]) }
    }
    return out
  }
  /** Send one man to a spot of his own. post: it is his place now; without it he goes back to his place when it's quiet. */
  sendMan(m: Unit, p: Pt, post = true) { if (post) m.post = p; this.setPath(m, p, m.squad.order.stance) }
  private setPath(m: Unit, p: Pt, st: Stance) { this.world.buildDanger(this.knownEnemies(m.side), st); m.path = this.world.findPath(m.x, m.y, p.x, p.y, st, m.armored, m.side); m.pi = 0; m.spot = p }
  formation(x: number, y: number, n: number, dx: number, dy: number, sp = 20) {
    const px = -dy, py = dx, per = STATS.regiment > 1 && n > 8 ? Math.ceil(Math.sqrt(n * 2)) : Math.min(n, 4), out: Pt[] = []
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / per), col = i % per, rowN = Math.min(per, n - row * per), off = (col - (rowN - 1) / 2) * sp
      out.push(this.world.openPoint(x + px * off - dx * row * sp, y + py * off - dy * row * sp))
    }
    return out
  }
  private pickSpots(cands: { x: number; y: number; q: number }[], x: number, y: number, n: number, dir: Pt) {
    const scored = cands.map(c => ({ ...c, s: Math.hypot(c.x - x, c.y - y) - (c.q === 2 ? 25 : 0) })).sort((a, b) => a.s - b.s)
    const out: Pt[] = []
    for (const c of scored) { if (out.length >= n) break; if (out.every(o => Math.hypot(o.x - c.x, o.y - c.y) >= 17)) out.push({ x: c.x, y: c.y }) }
    if (out.length < n) for (const p of this.formation(x, y, n, dir.x, dir.y, 20)) { if (out.length >= n) break; if (out.every(o => Math.hypot(o.x - p.x, o.y - p.y) >= 14)) out.push(p) }
    while (out.length < n) out.push(this.world.openPoint(x + this.R(-28, 28), y + this.R(-28, 28)))
    return out
  }
  private threatDir(side: Side, x: number, y: number, fallback: Pt) {
    let best: Pt | null = null, bd = 420
    for (const e of this.knownEnemies(side)) { const d = Math.hypot(e.x - x, e.y - y); if (d > 30 && d < bd) { bd = d; best = e } }
    return best ? { x: (best.x - x) / bd, y: (best.y - y) / bd } : fallback
  }

  // ---------------- command posts and specials ----------------
  commandPosts() {
    const cps: { name: string; x: number; y: number; id: string }[] = []
    // the start area's trucks park at the map's arrival spot, if it has one (out in the open, say), else at the start area
    const arrive = this.mission.anchors.arrive
    for (const pt of this.points) if (pt.owner === 'khaki') cps.push({ id: pt.id, name: pt.base ? 'trucks' : pt.name, x: pt.base && arrive ? arrive.x : pt.x, y: pt.base && arrive ? arrive.y : pt.y + 20 })
    if (this.mission.extraPosts) cps.push(...this.mission.extraPosts(this))
    if (!cps.length) { const r = this.mission.anchors.rally; cps.push({ id: 'rally', name: 'trucks', x: r.x, y: r.y }) }
    return cps
  }
  nearestCp(p: Pt) { let best = this.commandPosts()[0], bd = 1e9; for (const c of this.commandPosts()) { const d = Math.hypot(c.x - p.x, c.y - p.y); if (d < bd) { bd = d; best = c } } return best }
  /** A fresh rifle squad of STATS.riflemen.squadSize, formed up at `at`. Named like every squad: STATS.riflemen.short and a number (Rifles 1, Rifles 2...), map tag R1, R2... */
  private makeRifleSquad(at: Pt, home: Pt) {
    const n = ++this.rifles.called, nm = `${STATS.riflemen.short} ${n}`
    const spots: Pt[] = []
    for (let j = 0; j < STATS.riflemen.squadSize; j++) spots.push(this.world.openPoint(at.x - 30 + (j % 4) * 20, at.y - 10 + Math.floor(j / 4) * 20))
    const sq = this.makeSquad('khaki', 'rifle', nm, STATS.riflemen.short[0].toUpperCase() + n, spots, spots.map(() => 'rifle'), { home })
    return sq
  }
  riflesOnField() { return this.squads.filter(q => q.side === 'khaki' && q.role === 'rifle' && q.members.some(m => m.alive)).length }
  specialsOnField(id: SpecialId) { return this.squads.filter(q => q.side === 'khaki' && q.special === id && q.members.some(m => m.alive)).length }
  /** Squads that count toward the field cap: every living rifle and special squad. */
  squadsOnField() { return this.squads.filter(q => q.side === 'khaki' && (q.role === 'rifle' || q.role === 'special') && q.members.some(m => m.alive)).length }
  fieldFull() { return this.squadsOnField() >= STATS.fieldCap }
  /** What a squad of this kind takes from the reserves when it arrives. */
  costOf(id: 'rifles' | SpecialId) { return id === 'rifles' ? STATS.riflemen.cost : STATS.specials[id].cost }
  /** Places on the roster of this kind that have nobody on the field. */
  vacancies(id: 'rifles' | SpecialId) { return this.slots.filter(s => s.id === id).length - (id === 'rifles' ? this.riflesOnField() : this.specialsOnField(id)) }
  riflesReady() { return !this.over && this.t >= this.rifles.readyAt && this.vacancies('rifles') > 0 && this.reserves >= STATS.riflemen.cost && !this.fieldFull() }
  /** Where arrivals come in: the post you chose if you still hold it, else the one nearest the olive you know of. */
  arrivalPost() {
    const cps = this.commandPosts()
    const pick = cps.find(c => c.id === this.arrivePost)
    if (pick) return pick
    const foes = this.knownEnemies('khaki')
    if (!foes.length) return cps[cps.length - 1]
    const f = centroid(foes)
    return cps.slice().sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0]
  }
  /** You choose where arrivals come in (only matters on maps with more than one post). */
  setArrivePost(id: string) { if (this.commandPosts().some(c => c.id === id)) this.arrivePost = id }
  /** Bring in a replacement for the first empty place on the roster that the reserves can pay for. One per tick at most. */
  private autoArrive() {
    if (this.noAuto || this.over || this.t - this.lastArrive < STATS.reserves.gap) return
    for (const sl of this.slots) {
      const got = sl.id === 'rifles' ? this.riflesReady() && this.callRifles() : this.specialReady(sl.id) && this.callSpecial(sl.id)
      if (got) { this.lastArrive = this.t; return }
    }
  }
  /** Can you send everyone in now? Once per battle, with the reserves nearly gone (STATS.everyoneIn). */
  canEveryoneIn() { return !this.noAuto && !this.over && !this.allIn.used && this.reserves >= STATS.riflemen.cost && this.reserves <= STATS.everyoneIn.share * this.reservesAtStart }
  /** How many rifle squads that would bring. */
  everyoneInSquads() { return Math.min(STATS.everyoneIn.squads, Math.floor(this.reserves / STATS.riflemen.cost)) }
  /** All in: every reserve you have left comes now, as riflemen, and nobody comes after them. */
  everyoneIn(): boolean {
    if (!this.canEveryoneIn()) return false
    const cp = this.arrivalPost(); this.callout(cp.x, cp.y, LINES.callouts.riflemenArrived, '#e6d39e')
    this.allIn = { used: true, left: this.everyoneInSquads(), next: this.t }
    this.reserves = 0
    this.radio('HQ', LINES.command.everyoneIn, { kind: 'arrive' })
    this.banner(LINES.banners.everyoneIn.title, LINES.banners.everyoneIn.text)
    return true
  }
  private allInTick() {
    if (!this.allIn.left || this.over || this.t < this.allIn.next) return
    const cp = this.arrivalPost(), sq = this.makeRifleSquad({ x: cp.x, y: cp.y + 10 }, this.mission.anchors.rally)
    sq.calledAt = this.t; this.lastArrive = this.t
    this.allIn.left--; this.allIn.next = this.t + STATS.everyoneIn.gap
    this.renumber()
  }
  /** What is on its way: one entry per empty place on the roster, in roster order. `secs` is the wait until it can come
   *  (0 when it is ready now); `blocked` says why it can't come at all right now. */
  incoming(): { id: 'rifles' | SpecialId; label: string; secs: number; blocked: 'reserves' | 'full' | null }[] {
    if (this.over || this.noAuto) return []
    const out: { id: 'rifles' | SpecialId; label: string; secs: number; blocked: 'reserves' | 'full' | null }[] = []
    const seen = new Set<string>()
    for (const sl of this.slots) {
      if (seen.has(sl.id)) continue
      seen.add(sl.id)
      const n = this.vacancies(sl.id as 'rifles' | SpecialId)
      const ready = sl.id === 'rifles' ? this.rifles.readyAt : this.specials[sl.id as SpecialId]?.readyAt ?? 0
      const label = sl.id === 'rifles' ? STATS.riflemen.short : STATS.specials[sl.id as SpecialId]?.short ?? sl.id
      for (let i = 0; i < n; i++) {
        const at = Math.max(ready, this.lastArrive + STATS.reserves.gap)
        const blocked = this.fieldFull() ? 'full' : this.reserves < this.costOf(sl.id as 'rifles' | SpecialId) ? 'reserves' : null
        out.push({ id: sl.id as 'rifles' | SpecialId, label, secs: Math.max(0, Math.ceil(at - this.t)), blocked })
      }
    }
    return out
  }
  /** Lost for good: nobody of yours left on the field and the reserves can't pay for another squad. */
  private outOfReserves() {
    // (a siege engine on its own takes nothing: with no men left beside it, the battle is lost)
    const men = this.squads.some(q => q.side === 'khaki' && (q.role === 'rifle' || q.role === 'special') && q.members.some(m => m.alive && !rowOf(m.kind).engine))
    if (!this.everFielded || men || this.allIn.left) return false
    if (this.t - this.lastArrive < 0.5) return false
    return !this.slots.some(sl => this.reserves >= this.costOf(sl.id))
  }
  private everFielded = false
  /** Call a fresh rifle squad to the arrival post. Paid for out of the reserves. */
  callRifles(near?: Pt): Squad | null {
    if (!this.riflesReady()) return null
    this.reserves -= STATS.riflemen.cost
    this.rifles.readyAt = this.t + STATS.riflemen.cooldown
    const cp = near ? this.nearestCp(near) : this.arrivalPost()
    const sq = this.makeRifleSquad({ x: cp.x, y: cp.y + 10 }, this.mission.anchors.rally)
    sq.calledAt = this.t
    this.renumber()
    this.radio(sq.name, LINES.squad.fresh, { key: 'fresh' })
    this.callout(cp.x, cp.y, LINES.callouts.riflemenArrived, '#e6d39e')
    return sq
  }
  specialReady(id: SpecialId) { const s = this.specials[id]; return !!s && !this.over && this.vacancies(id) > 0 && this.reserves >= STATS.specials[id].cost && this.t >= s.readyAt && !this.fieldFull() }
  /** Call a special unit to the arrival post. Paid for out of the reserves. Returns the new squad. */
  callSpecial(id: SpecialId, near?: Pt): Squad | null {
    if (!this.specialReady(id)) return null
    const S = STATS.specials[id]
    this.reserves -= S.cost
    const cp = near ? this.nearestCp(near) : this.arrivalPost()
    const sq = this.makeSpecial(id, cp)
    this.radio(sq.name, S.arrive ?? fillLine(LINES.squad.arrived, { unit: S.label }), { key: 'arrive' })
    this.callout(cp.x, cp.y, fillLine(LINES.callouts.specialArrived, { unit: S.label.toUpperCase() }), '#e6d39e')
    const men = S.men as UnitKind[]
    if (men.some(k => STATS.units[k].armor === 'armor')) this.emit({ e: 'sfx', kind: 'engine', x: cp.x, y: cp.y })
    return sq
  }
  /** Put a special squad on the map at a post (no cost: callSpecial and the mission's start pay or don't). */
  private makeSpecial(id: SpecialId, cp: Pt): Squad {
    const S = STATS.specials[id], st = this.specials[id]
    st.readyAt = this.t + S.cooldown; st.called++; this.stats.specialsCalled++
    const men = S.men as UnitKind[]
    const spots = men.map((_, i) => this.world.openPoint(cp.x - 10 + (i % 6) * 20 + this.R(-4, 4), cp.y + Math.floor(i / 6) * 20 + this.R(-6, 6)))
    const sq = this.makeSquad('khaki', 'special', `${S.short} ${st.called}`, S.short[0].toUpperCase() + st.called, spots, men, { special: id, home: this.mission.anchors.rally })
    sq.calledAt = this.t
    this.renumber()
    return sq
  }

  // ---------------- powers ----------------
  powerReady(k: PowerId) {
    const P = STATS.powers[k] as any
    if (this.over || !this.powers.includes(k) || this.t < this.powerReadyAt[k]) return false
    return P.kind === 'timer' || this.cp >= P.cost
  }
  /** Fire power `k` at `p`. `to` is where the player dragged to while aiming: bombers and napalm
   *  fly from `p` toward it. Without a drag (or a drag shorter than AIM_MIN px) they come from the south.
   *  For artillery the drag's length is how far the shells scatter, kept between minSpread and maxSpread. */
  callPower(k: PowerId, p: Pt, to?: Pt) {
    if (!this.powerReady(k)) return false
    const P = STATS.powers[k] as any
    if (P.kind === 'timer') this.powerReadyAt[k] = this.t + P.cooldown
    else { this.cp -= P.cost; this.powerReadyAt[k] = this.t + STATS.commandPoints.lockout }
    p = { x: clamp(p.x, 20, this.W - 20), y: clamp(p.y, 20, this.H - 20) }
    const L = POWERS[k]
    const head = heading(p, to)
    this.radio('HQ', fill(k, L.radio, { from: compass(-head.x, -head.y) }), { kind: 'order' }); this.callout(p.x, p.y, L.callout, L.color)
    if (L.sound) this.emit({ e: 'sfx', kind: L.sound }) // HQ sounds play at full volume wherever you look
    if (callStyled(this, k, p, to)) return true
    if (k === 'uav') {
      const down = dropShotDown(this, p)
      this.uavs.push({ x: p.x, y: p.y, r: P.radius, t0: this.t, until: this.t + (down ? STATS.flak.uavLife : P.duration), ...(POWER_STYLES.uav ? { open: POWER_STYLES.uav.open } : {}) }); this.visTimer = 0
      if (down) { this.callout(p.x, p.y - 20, LINES.callouts.uavDown, '#e27a3b'); this.radio('HQ', LINES.command.uavDown, { kind: 'loss' }) }
    } else if (k === 'smoke') {
      this.smokes.push({ x: p.x, y: p.y, R: P.radius, t0: this.t + P.fadeIn, until: this.t + P.fadeIn + P.duration, seed: this.rand() * 100 })
    } else if (k === 'supply') {
      if (dropShotDown(this, p)) { this.callout(p.x, p.y - 20, LINES.callouts.dropDown, '#e27a3b'); this.radio('HQ', LINES.command.dropDown, { kind: 'loss' }); this.emit({ e: 'explosion', x: p.x, y: p.y, r: 30, small: true, air: true }) }
      else this.crates.push({ x: p.x, y: p.y, t0: this.t, land: this.t + P.fall })
    } else if (k === 'napalm') {
      this.planes.push(this.plane('napalm', p, head, P.planeSpeed, line(P.fires, P.fireGap)))
    } else if (k === 'para') {
      this.planes.push({ ...this.plane('para', p, SOUTH, P.planeSpeed, [0]), target: p })
    } else if (k === 'arty') {
      const run: BlastRun = { k: 'arty', kills: 0, left: P.shells }
      const sp = artySpread(p, to)
      for (let i = 0; i < P.shells; i++) this.shells.push({ x: p.x + this.R(-sp, sp), y: p.y + this.R(-sp * 0.85, sp * 0.85), land: this.t + P.delay + i * P.gap, r: P.radius, dmg: P.damage, run, ...(POWER_STYLES.arty?.as === 'beams' ? { beam: true } : {}) })
    } else if (k === 'air') {
      this.planes.push({ ...this.plane('air', p, head, P.planeSpeed, line(P.bombs, P.bombGap)), run: { k: 'air', kills: 0, left: P.bombs } })
    } else if (k === 'heli') {
      const hq = this.hq()
      for (let i = 0; i < P.helis; i++) {
        const spot = heliSpot(p, i, P.helis), sx = hq.x + (i - (P.helis - 1) / 2) * 30, sy = hq.y
        this.helis.push({ id: this.nextId++, x: sx, y: sy, hx: spot.x, hy: spot.y, c: p, home: { x: sx, y: sy }, face: Math.atan2(spot.y - sy, spot.x - sx), state: 'in', hp: P.hp, until: 0, cool: this.R(0, P.rate), downAt: 0, hurt: false, lead: i === 0 })
      }
      this.emit({ e: 'sfx', kind: 'rotor' })
    }
    return true
  }
  // ---------------- squads calling for support ----------------
  /** What's wrong with a khaki squad, and where it would mark the map (null: nothing it needs help with). */
  trouble(sq: Squad): { why: Trouble; at: Pt; home: Pt } | null {
    const R = STATS.requests, al = this.aliveOf(sq); if (!al.length) return null
    const c = centroid(al), near = this.knownEnemies('khaki').filter(v => Math.hypot(v.x - c.x, v.y - c.y) < R.range)
    const tank = near.find(v => v.e.armored)
    if (tank) return { why: 'armor', at: { x: tank.x, y: tank.y }, home: c }
    if (near.length && al.length <= sq.size * R.losing) return { why: 'losing', at: centroid(near), home: c }
    if (near.length && al.filter(m => m.supp > STATS.pinnedAt && !m.armored).length >= Math.ceil(al.length / 2)) return { why: 'pinned', at: centroid(near), home: c }
    if (!near.length && al.some(m => this.t - m.lastShotAt < R.blind)) return { why: 'blind', at: c, home: c }
    return null
  }
  private requestsTick(dt: number) {
    const R = STATS.requests, q = this.request
    if (q) {
      const gone = this.t >= q.until
      if (gone || !this.aliveOf(q.sq).length || !this.powerReady(q.k as PowerId)) {
        this.request = null; this.emit({ e: 'radioDone', key: 'request' })
        if (gone && this.aliveOf(q.sq).length) this.radio(q.sq.name, REQUEST_LINES.gone)
      }
      return
    }
    this.reqTimer -= dt; if (this.reqTimer > 0) return
    this.reqTimer = R.check
    if (this.t - this.lastReqAt < R.gap) return
    for (const sq of this.squads) {
      if (sq.side !== 'khaki' || sq.role === 'ally' || sq.role === 'convoy' || this.t - (sq.lastMsg.request ?? -999) < R.squadGap) continue
      const tr = this.trouble(sq); if (!tr) continue
      const k = (R.wants[tr.why] ?? []).find(w => w in STATS.powers && this.powerReady(w as PowerId)) as PowerId | undefined
      if (!k) continue
      // a supply crate or a shield dome goes where the squad is; everything else goes on the trouble
      const at = k === 'supply' || (k === 'smoke' && POWER_STYLES.smoke) ? tr.home : tr.at
      const x = clamp(at.x, 20, this.W - 20), y = clamp(at.y, 20, this.H - 20)
      this.request = { k, x, y, from: tr.home, sq, why: tr.why, t0: this.t, until: this.t + R.expire }
      this.lastReqAt = this.t; sq.lastMsg.request = this.t
      const name = POWERS[k].name, power = name === name.toUpperCase() ? fillLine(LINES.words.aPower, { power: name }) : name.toLowerCase()
      this.alert(sq.name, fillLine(REQUEST_LINES[tr.why], { s: sectorName(this.sectorOf({ x, y })), power }), 'request', true)
      this.emit({ e: 'sfx', kind: 'flare', x, y })
      return
    }
  }
  /** Send the squad's request straight onto its marker, paid for as usual; bombers and napalm fly in over the
   *  squad's heads. The game no longer offers this (you aim every power yourself): older saved games still play it back. */
  answerRequest() {
    const q = this.request; if (!q) return false
    const dx = q.x - q.from.x, dy = q.y - q.from.y
    const to = Math.hypot(dx, dy) >= AIM_MIN ? { x: q.x + dx, y: q.y + dy } : undefined
    if (!this.callPower(q.k as PowerId, { x: q.x, y: q.y }, to)) return false
    this.request = null; this.emit({ e: 'radioDone', key: 'request' })
    return true
  }

  /** Headquarters, where the gunships fly from and back to: khaki's base, else the rally point. */
  hq(): Pt { const b = this.points.find(q => q.base); return b ? { x: b.x, y: b.y } : this.mission.anchors.rally }
  /** A plane that starts 140 px off the map and flies through `p` along `head`, dropping at each offset along its path. */
  private plane(kind: Plane['kind'], p: Pt, head: Pt, speed: number, offs: number[]): Plane {
    const back = (v: number, at: number, max: number) => v > 0 ? (at + 140) / v : v < 0 ? (max + 140 - at) / -v : Infinity
    const d = Math.min(back(head.x, p.x, this.W), back(head.y, p.y, this.H))
    // drop in flight order: the first bomb is the one nearest where the plane comes from
    return { kind, x: p.x - head.x * d, y: p.y - head.y * d, vx: head.x, vy: head.y, speed, bombs: [...offs].sort((a, b) => b - a).map(o => ({ x: p.x - head.x * o, y: p.y - head.y * o, dropped: false })) }
  }

  // ---------------- the tick ----------------
  tick(dt = DT) {
    if (this.over) return
    this.t += dt; this.steps++
    this.visTimer -= dt; if (this.visTimer <= 0) { this.visTimer = 0.2; this.computeVis() }
    this.sqTimer -= dt; if (this.sqTimer <= 0) { this.sqTimer = 0.5; for (const sq of this.squads) this.squadThink(sq) }
    for (const u of this.units) if (u.alive && !isCargo(u)) this.unitTick(u, dt)
    jobsTick(this, dt)
    this.rocketsTick()
    this.physics(); this.captureTick(dt)
    this.script.tick(this)
    if (this.fx.DEEPPOCKETS) this.reserves = Math.max(this.reserves, 999)
    this.autoArrive(); this.allInTick()
    if (!this.over && this.outOfReserves()) { this.radio('HQ', LINES.command.outOfReserves, { kind: 'loss' }); this.end('lose') }
    this.mission.tick(this, dt)
    // cheat codes: dice, deep pockets, and M80s going off a few at a time so a chain reaction plays out
    this.diceTick()
    for (const p of this.m80.splice(0, 6)) { this.emit({ e: 'explosion', x: p.x, y: p.y, r: CHEAT.m80Radius, small: true }); this.explode(p.x, p.y, CHEAT.m80Radius, CHEAT.m80Damage, null, 0.5, undefined, true) }
    this.planesTick(dt); this.helisTick(dt); flakTick(this, dt); this.shellsTick(); this.powersTick(dt); this.transportsTick(dt); this.requestsTick(dt); pickupsTick(this); stylesTick(this, dt); if (this.arrows.length) arrowsTick(this)
    // forget dead special squads' units to keep loops short
    if (Math.floor(this.t) !== Math.floor(this.t - dt)) { this.cleanup(); if (this.walls.length) besiege(this) }
    if (!this.over) { const r = this.mission.checkEnd(this); if (r) this.end(r) }
  }
  end(result: 'win' | 'lose') { if (this.over) return; this.over = { result, t: this.t }; this.emit({ e: 'end', result }) }
  private cleanup() {
    const gone = new Set<Unit>()
    for (const sq of this.squads) if (sq.noRespawn && sq.members.every(m => !m.alive)) { sq.dead = true; for (const m of sq.members) gone.add(m) }
    for (const u of this.units) if (!u.alive && u.squad.noRespawn) gone.add(u)
    if (gone.size) this.units = this.units.filter(u => !gone.has(u))
    this.squads = this.squads.filter(sq => !(sq.dead && sq.noRespawn && (sq.side === 'olive' || this.t - sq.calledAt > 2)))
    for (const sq of this.squads) if (sq.noRespawn) sq.members = sq.members.filter(m => m.alive)
  }

  // ---------------- sight ----------------
  /** Switch the cheat codes to exactly these (a saved game logs this as an order). */
  setCheats(list: CheatId[]) {
    this.cheats = [...new Set(list)]; if (this.cheats.length) this.cheated = true
    if (!this.cheats.includes('DICEROLL')) this.rolled = null
    this.refreshFx()
  }
  private refreshFx() { this.fx = {}; for (const c of this.cheats) this.fx[c] = true; if (this.rolled) this.fx[this.rolled] = true }
  /** a cheat that rolls the dice: one random code, switched every few seconds */
  private diceTick() {
    if (!this.fx.DICEROLL || this.t < this.nextRoll) return
    this.nextRoll = this.t + CHEAT.diceEvery
    const pool = DICE_POOL.filter(c => !this.cheats.includes(c) && c !== this.rolled)
    this.rolled = pool.length ? this.pick(pool) : null; this.refreshFx()
    this.radio('HQ', this.rolled ? fillLine(LINES.command.diceOn, { code: this.rolled }) : LINES.command.diceOff)
  }
  /** a soldier's size multiplier: GIANTS and TINYTOTS */
  scaleOf(u: Unit) { return this.fx.GIANTS ? CHEAT.giants : this.fx.TINYTOTS ? CHEAT.tinyTots : 1 }
  private friendlyFire() { return STATS.friendlyFire || !!this.fx.CROSSFIRE }
  /** High ground: how much further u sees and shoots from where it stands (1: no further). */
  private highOf(u: Unit): number { return this.world.onHigh(u) ? STATS.highGround.reach : 1 }
  /** How far u's weapon reaches from where it stands. */
  rangeOf(u: Unit): number { return STATS.weapons[u.weapon].range * this.highOf(u) }
  sightOf(u: Unit): number { return rowOf(u.kind).sight * this.highOf(u) * (this.fx.BLINDFOLD && u.side === 'khaki' ? CHEAT.blindfold : 1) }
  /** How far a UAV sees right now: a scan's ring opens out to its full size. */
  scanned(u: Uav) { return u.open ? u.r * clamp((this.t - u.t0) / u.open, 0, 1) : u.r }
  private concealOf(e: Unit) {
    const S = STATS.spotting
    if (this.t - e.lastFired < 1.5) return 1
    if (e.armored) return S.tank
    let c = 1
    if (this.world.inScrub(e)) c *= S.scrub
    if (this.smokes.length && this.inSmoke(e)) c *= S.smoke
    if (this.watching(e.squad)) c *= S.lyingLow
    if (!e.moving) c *= S.still
    return c
  }
  private computeVis() {
    const ks = this.units.filter(s => s.alive && s.side === 'khaki'), os = this.units.filter(s => s.alive && s.side === 'olive')
    const prev = new Set(this.visK); this.visK.clear(); this.visO.clear()
    const pass = (viewers: Unit[], targets: Unit[], set: Set<Unit>, map: Map<number, SeenRecord>, reveal: boolean, khakiView: boolean) => {
      for (const e of targets) {
        let seen = reveal || (khakiView && this.walls.length > 0 && this.walls.some(w => w.own && !w.down && wallDist(w, e) < STATS.walls.watch && !this.inSmoke(e))) || (khakiView && (this.uavs.some(u => (e.x - u.x) ** 2 + (e.y - u.y) ** 2 < this.scanned(u) ** 2) || this.turrets.some(g => g.down && (e.x - g.x) ** 2 + (e.y - g.y) ** 2 < POWER_STYLES.heli!.range ** 2) || this.helis.some(h => h.state === 'hover' && (e.x - h.c.x) ** 2 + (e.y - h.c.y) ** 2 < STATS.powers.heli.radius ** 2)))
        if (!seen) {
          const cf = this.concealOf(e)
          for (const u of viewers) {
            const r = this.sightOf(u) * cf, dx = u.x - e.x, dy = u.y - e.y
            if (dx * dx + dy * dy < r * r && this.los(u, e)) { seen = true; break }
          }
        }
        if (seen) {
          if (khakiView && !prev.has(e)) {
            const old = map.get(e.id)
            if (!old || this.t - old.t > 4) { this.emit({ e: 'ping', x: e.x, y: e.y }); if (!old) this.spotThreat(e) }
          }
          set.add(e); map.set(e.id, { x: e.x, y: e.y, t: this.t, e })
        }
      }
    }
    pass(ks, os, this.visK, this.seenK, this.t < this.revealUntil, true)
    pass(os, ks, this.visO, this.seenO, false, false)
  }
  /** First sight of an olive tank, machine gun, bazooka or flamer: command names it, says where, and what beats it. */
  private spotThreat(e: Unit) {
    const row = rowOf(e.kind)
    if (!row.spotted) return
    if (e.armored) this.stats.oliveTanksSeen++
    // kinds that share a callout (a tank and a light tank: ENEMY ARMOR) share the wait
    const kind = row.callout || row.spotted
    const T = STATS.threatCall, said = this.ms.threatSaid ?? (this.ms.threatSaid = {})
    if (this.t - (said[kind] ?? -99) < T.sameKind || this.t - (this.ms.threatAny ?? -99) < T.anyKind) return
    said[kind] = this.t; this.ms.threatAny = this.t
    this.alert('HQ', fillLine(row.spotted, { s: sectorName(this.sectorOf(e)) }), e.armored ? 'armor' : e.kind)
    if (row.callout) this.callout(e.x, e.y, row.callout, '#e27a3b')
  }
  los(a: Pt, b: Pt) { if (this.smokes.length && this.smokeBlocks(a, b)) return false; return this.world.los(a, b) }
  inSmoke(p: Pt) { return this.smokes.some(m => this.t > m.t0 && (p.x - m.x) ** 2 + (p.y - m.y) ** 2 < (m.R * 0.85) ** 2) }
  /** The closest a man picks a firing spot to e: his weapon's own distance, but near enough to make e out when e is in smoke. */
  private minDist(e: Pt, minD: number) { return this.smokes.length && this.inSmoke(e) ? Math.min(minD, SMOKE_NEAR * 0.75) : minD }
  private smokeBlocks(a: Pt, b: Pt) {
    for (const m of this.smokes) {
      if (this.t < m.t0) continue
      const rr = m.R * 0.8, dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy || 1, t = clamp(((m.x - a.x) * dx + (m.y - a.y) * dy) / L, 0, 1)
      const px = a.x + dx * t - m.x, py = a.y + dy * t - m.y
      if (px * px + py * py < rr * rr && L > SMOKE_NEAR * SMOKE_NEAR) return true
    }
    return false
  }

  // ---------------- soldiers ----------------
  /** Lower is better. Each weapon prefers the targets it is built to kill. */
  private targetScore(s: Unit, e: Unit, d: number) {
    let sc = d
    const b = bh(s)
    if (s.side === 'olive' && isCargo(e) && b.huntsCargo) sc -= STATS.convoy.bazookaPull // olive bazookas hunt the trucks
    const ec = bh(e).callsAs
    if (e.armored) sc += rowOf(s.kind).grenades && d < STATS.grenade.range + 10 ? -50 : b.likeArmor // a grenadier next to a tank goes for it
    else if (ec === 'mg' && b.likeVsMG) sc += b.likeVsMG
    else if (ec === 'bazooka' && b.likeVsBazooka) sc += b.likeVsBazooka
    else sc += b.likeSoft
    if (STATS.weapons[s.weapon].vs) sc -= (vsOf(s.weapon, e) - 1) * 60
    return sc
  }
  private pickTarget(s: Unit) {
    const vis = s.side === 'khaki' ? this.visK : this.visO
    if (rowOf(s.kind).engine) return null // siege engines pick their own aim (siege.ts)
    const shutOut = this.walls.length > 0 && handToHand(s) && (!breached(this) || (s.side === 'khaki' && this.walls[0].own)) // your own men don't run out after them unless you say so
    const blade = this.walls.length > 0 && handToHand(s)
    let best: Unit | null = null, bs = 1e9
    const r = this.rangeOf(s) * bh(s).sightReach // flamers chase what they see
    // a pillbox crew that fires only out of its front slit sees nothing to shoot behind or beside it
    const slit = s.stay && this.world.buildingAt(s)?.slit
    for (const e of vis) {
      if (!e.alive) continue
      const d = dist(s, e); if (d > r) continue
      if (slit && !inSlit(s, e)) continue
      if (shutOut && wallBetween(this, s, e)) continue // no blade reaches through a wall
      if (blade && this.world.cutOff(s, e, s.side)) continue // nor goes for a man there is no way to
      let sc = this.targetScore(s, e, d)
      if (e === s.target) sc -= 40
      const o = s.squad.order
      if (o.target === e && o.type !== 'escort') sc -= 300
      if (o.type === 'escort' && o.target) sc += dist(e, o.target) * 0.4
      if (s.attacker === e && this.t - s.lastShotAt < 3) sc -= 60
      if (d < (STATS.weapons[e.weapon]?.scatters ?? 0) && bh(s).travel === 'arrow') sc -= 400 // a rider in among the archers
      if (sc < bs && this.los(s, e)) { bs = sc; best = e }
    }
    return best
  }
  private speedOf(u: Unit) {
    const o = u.squad.order
    let v: number = rowOf(u.kind).speed * this.scaleOf(u)
    if (u.side === 'khaki') { if (this.fx.DOUBLETIME) v *= CHEAT.doubleTime; if (this.fx.MOLASSES) v *= CHEAT.molasses } else if (this.fx.HORNETS) v *= CHEAT.hornets
    if (this.wading(u)) v *= u.armored ? STATS.marsh.tank : STATS.marsh.men
    if (this.world.onRoad(u)) v *= STATS.roads.speed
    if (u.armored) return v * (this.world.inScrub(u) ? 0.8 : 1)
    v *= STATS.orders[o.type].speed
    if (u.squad.ai === 'patrol' && o.type === 'move') v *= 0.75
    if (this.world.inScrub(u)) v *= 0.85
    if (u.supp > 0.5 && !rowOf(u.kind).engine) v *= 0.65
    return v
  }
  private unitTick(s: Unit, dt: number) {
    if (frozen(this, s)) { s.moving = false; s.holding = false; s.prog = undefined; return } // an EMP caught it: it stands where it is
    s.supp = Math.max(0, s.supp - dt * STATS.suppressionRecovery)
    const hz = this.fx.HORNETS && s.side === 'olive' ? CHEAT.hornets : 1
    s.cool -= dt * hz; s.grenadeCool -= dt * hz
    const sq = s.squad, o = sq.order
    if (this.t >= s.nextScan) {
      s.nextScan = this.t + 0.25 + this.rand() * 0.1
      const prev = s.target; s.target = this.pickTarget(s)
      if (s.target && !prev && s.side === 'khaki' && this.say(sq, 'contact', fillLine(SECTOR_LINES.contact, { s: sectorName(this.sectorOf(s.target)) }), 20, sectorName(this.sectorOf(s.target)))) this.callout(s.x, s.y, LINES.callouts.contact, '#f3e3a6')
    }
    if (s.target && !s.target.alive) s.target = null
    const planted = s.planted; if (planted) s.planted = false // melee.ts plants him again below while he's in reach
    if (s.target) s.lastTargetAt = this.t
    const comp = this.t < sq.compromisedUntil, d = s.target ? dist(s, s.target) : 0
    const W = STATS.weapons[s.weapon], range = this.rangeOf(s)
    let fire = !!s.target && d <= range
    if (fire && this.walls.length && bh(s).travel === 'melee' && wallBetween(this, s, s.target!)) fire = false
    // pinned heavy weapons (machine guns, bazookas) keep their heads down instead of firing
    if (fire && W.setup && STATS.pinnedHeavyHoldFire && !s.armored && s.supp > STATS.pinnedAt) fire = false
    // olive machine guns and bazookas turn on any gunship in reach
    const heli = s.side === 'olive' ? this.heliInReach(s) : null
    // a flamer with a target out of reach walks at it
    const melee = bh(s).travel === 'melee', chase = !melee && !!s.target && bh(s).sightReach > 1 && d > range * 0.85
    s.holding = false
    // flankers keep quiet and keep moving until they reach their spot
    if (fire && o.type === 'flank' && s.path && !comp && d > 60) { fire = false; s.holding = true }
    if (s.stay) s.path = null
    // sent away from the fight: a man who'd have to stop to shoot doesn't, and goes
    if (fire && W.setup && pullsBack(s, s.target!)) fire = false
    let halt = false
    if (s.path) {
      if (fire && o.stance === 'cautious' && o.type !== 'flank' && !o.job) halt = true // flankers and engineers on their way to a job shoot on the move
      if ((fire || heli) && W.setup) halt = true
      if (s.supp > STATS.pinnedAt && o.stance !== 'aggressive' && !s.armored && !rowOf(s.kind).engine) halt = true
    }
    s.moving = false
    if (!s.path || halt) s.prog = undefined // jam clock only runs while he's trying to walk
    if (melee && meleeMove(this, s, dt, planted)) { /* running at an enemy, or toe to toe with him */ }
    else if (chase && !s.path && !s.stay) { const tg = s.target!; const k = (d - range * 0.6) / d; this.moveToward(s, s.x + (tg.x - s.x) * k, s.y + (tg.y - s.y) * k, dt) }
    else if (s.path && !halt) {
      const tg = s.path[s.pi], dx = tg.x - s.x, dy = tg.y - s.y, dd = Math.hypot(dx, dy), last = s.pi >= s.path.length - 1
      if (dd < (last ? 3 : 8)) { s.pi++; if (s.pi >= s.path.length) s.path = null; s.prog = { x: s.x, y: s.y, t: this.t } }
      else {
        const mv = Math.min(dd, this.speedOf(s) * dt); s.x += (dx / dd) * mv; s.y += (dy / dd) * mv; s.moving = true; if (!fire) this.turn(s, Math.atan2(dy, dx), dt)
        // jammed in a crowd (or against a tank): skip a waypoint that's close, and settle where he is if it lasts
        const pg = s.prog ?? (s.prog = { x: s.x, y: s.y, t: this.t })
        if (Math.hypot(s.x - pg.x, s.y - pg.y) > 6) s.prog = { x: s.x, y: s.y, t: this.t }
        else if (this.t - pg.t > STATS.jam.skip && dd < STATS.jam.near && !last) { s.pi++; s.prog = { x: s.x, y: s.y, t: this.t } }
        else if (this.t - pg.t > (last && dd < STATS.jam.near ? STATS.jam.skip : STATS.jam.giveUp)) { s.path = null; s.spot = { x: s.x, y: s.y }; s.prog = undefined }
      }
    }
    if (this.walls.length) { if (s.moving) s.lastWalk = this.t; if (siegeTick(this, s, dt)) return }
    if (W.charge) s.run = s.moving ? (s.run ?? 0) + dt : 0
    if (heli) {
      this.turn(s, Math.atan2(heli.y - s.y, heli.x - s.x), dt * 2)
      if (s.cool <= 0) this.shootHeli(s, heli)
    } else if (fire) {
      const t = s.target!
      this.turn(s, Math.atan2(t.y - s.y, t.x - s.x), dt * (s.armored ? 0.8 : 2))
      // tanks fire along their facing; everyone else snaps round
      const aligned = !s.armored || Math.abs(angleDiff(Math.atan2(t.y - s.y, t.x - s.x), s.face)) < 0.35
      if (s.cool <= 0 && aligned) this.shoot(s, t)
    }
    else if (!s.moving && !s.path && s.squad.arrived && s.squad.order.sector?.spot) this.turn(s, s.squad.order.sector.spot.face, dt) // a spot order: look the way you were told
    // riflemen (and any unit with grenades) lob them at armor that gets close
    if (rowOf(s.kind).grenades && s.grenadeCool <= 0) {
      const G = STATS.grenade, vis = s.side === 'khaki' ? this.visK : this.visO
      for (const e of vis) if (e.alive && e.armored && dist(s, e) < G.range) {
        s.grenadeCool = G.cooldown * this.R(0.8, 1.2)
        const hit = this.rand() < G.chance, gx = hit ? e.x : e.x + this.R(-24, 24), gy = hit ? e.y : e.y + this.R(-24, 24)
        this.emit({ e: 'sfx', kind: 'grenade', x: gx, y: gy })
        if (hit) this.damage(e, G.damage, 'burst', s)
        this.explode(gx, gy, 16, 40, { k: 'grenade', kills: 0, left: 1 }, 0, s.side, true)
        break
      }
    }
  }
  moveToward(s: Unit, x: number, y: number, dt: number) {
    const dx = x - s.x, dy = y - s.y, dd = Math.hypot(dx, dy); if (dd < 2) return
    const mv = Math.min(dd, this.speedOf(s) * dt); s.x += (dx / dd) * mv; s.y += (dy / dd) * mv; s.moving = true
  }
  turn(s: Unit, a: number, dt: number) { const d = angleDiff(a, s.face); s.face += clamp(d, -8 * dt, 8 * dt) }

  /** Is u up to its knees in marsh or a ford? (A road through it is dry.) */
  private wading(u: Unit) { return this.world.inMarsh(u) && !this.world.onRoad(u) }
  /** Whoever is caught in the water, man or tank, is easier to hit. */
  private wadingMult(u: Unit) { return this.wading(u) ? STATS.marsh.hitChance : 1 }
  private hitChance(s: Unit, t: Unit, d: number, coverOK = true) {
    const W = STATS.weapons[s.weapon]
    // shots past the weapon's own range (from high ground) are as good as its longest ones, before the better aim up there
    let p = (W.accuracy ?? 1) * (1 - (W.falloff ?? 0) * Math.pow(Math.min(1, d / W.range), 1.2))
    if (!t.armored) p *= W.vsSoftAccuracy ?? 1
    if (s.moving) p *= STATS.movingShooter
    p *= 1 - STATS.suppressedAccuracy * s.supp
    if (coverOK) p *= this.world.coverMult(s, t, STATS.coverHard, STATS.coverScrub)
    if (t.moving) p *= STATS.movingTarget
    p *= rowOf(t.kind).profile * this.scaleOf(t) * this.wadingMult(t)
    if (this.world.onHigh(s)) p *= STATS.highGround.aim
    return p
  }
  private shoot(s: Unit, t: Unit) {
    const W = STATS.weapons[s.weapon], B = bh(s), d = dist(s, t), ang = Math.atan2(t.y - s.y, t.x - s.x)
    s.lastFired = this.t
    const tq = t.squad
    t.lastShotAt = this.t; t.attacker = s; tq.compromisedUntil = this.t + 8
    if (this.domes.length) { const st = domeStop(this, s.side, s, t); if (st) { this.shotStopped(s, st, ang); return } }

    if (B.travel === 'melee') { blow(this, s, t); return }
    if (B.travel === 'arrow') { loose(this, s, t, this.hitChance(s, t, d)); return }
    if (B.travel === 'cone') {
      s.flaming = this.t; s.cool = W.cooldown
      this.emit({ e: 'flame', x: s.x, y: s.y, a: ang, side: s.side })
      for (const u of this.units) {
        if (!u.alive || u.side === s.side) continue
        const dd = dist(s, u); if (dd > this.rangeOf(s) || dd < 1) continue
        if (Math.abs(angleDiff(Math.atan2(u.y - s.y, u.x - s.x), ang)) > STATS.flameCone) continue
        if (!this.world.los(s, u)) continue
        u.supp = Math.min(1, u.supp + (W.suppress ?? 0)); u.squad.compromisedUntil = this.t + 6
        this.damage(u, W.damage * (u.armored ? W.vsArmor : 1) * this.R(0.8, 1.2), 'burn', s)
      }
      return
    }
    if (B.travel === 'rocket') {
      const hit = this.rand() < this.hitChance(s, t, d)
      // a miss against a man sails past him: rockets overshoot small targets
      let tx = t.x, ty = t.y
      if (!hit) { const over = t.armored ? this.R(-25, 25) : this.R(30, 70), side = this.R(-18, 18); tx += Math.cos(ang) * over - Math.sin(ang) * side; ty += Math.sin(ang) * over + Math.cos(ang) * side }
      const fl = Math.hypot(tx - s.x, ty - s.y) / STATS.rocketSpeed
      this.rockets.push({ x: s.x, y: s.y, sx: s.x, sy: s.y, tx, ty, t0: this.t, land: this.t + fl, side: s.side, targetId: t.id, direct: hit, owner: s.id, weapon: s.weapon })
      this.emit({ e: 'rocket', x: s.x, y: s.y })
      s.cool = W.cooldown * this.R(0.9, 1.15)
      return
    }
    const hit = this.rand() < this.hitChance(s, t, d)
    let ex = t.x, ey = t.y
    if (!hit) { const off = this.R(7, 22) * (this.rand() < 0.5 ? -1 : 1), lng = this.R(-8, 26); ex += -Math.sin(ang) * off + Math.cos(ang) * lng; ey += Math.cos(ang) * off + Math.sin(ang) * lng }
    if (B.blast) {
      this.emit({ e: 'shot', x1: s.x + Math.cos(ang) * 18, y1: s.y + Math.sin(ang) * 18, x2: ex, y2: ey, side: s.side, weapon: s.weapon, hit, heavy: B.sound === 'cannon' })
      if (hit && t.armored) this.damage(t, W.damage * W.vsArmor, 'burst', s)
      this.explode(ex, ey, W.splash ?? 0, W.splashDamage ?? 0, { k: 'tank', kills: 0, left: 1 }, 0.35, s.side)
      s.cool = W.cooldown * this.R(0.85, 1.15)
      return
    }
    // rifles and machine guns. A miss is a real round: it flies on along the miss
    // line and can hit the first other soldier it passes close to, friend or foe.
    let victim: Unit = t, landed = hit
    if (!hit) {
      const stray = B.strays ? this.strayRound(s, t, ex, ey) : null
      if (stray) { victim = stray.u; landed = true; ex = stray.x; ey = stray.y }
      else { const ml = Math.hypot(ex - s.x, ey - s.y) || 1, far = Math.min(this.rangeOf(s) * STATS.stray.reach, ml + 60); ex = s.x + ((ex - s.x) / ml) * Math.max(ml, far * 0.75); ey = s.y + ((ey - s.y) / ml) * Math.max(ml, far * 0.75) }
    }
    this.emit({ e: 'shot', x1: s.x + Math.cos(ang) * 9, y1: s.y + Math.sin(ang) * 9, x2: ex, y2: ey, side: s.side, weapon: s.weapon, hit: landed, ...(B.sound === 'cannon' ? { heavy: true } : {}) })
    if (victim !== t) {
      if (victim.armored) this.emit({ e: 'spark', x: victim.x, y: victim.y })
      victim.lastShotAt = this.t
      if (victim.side === s.side && s.side === 'khaki') this.callout(victim.x, victim.y, LINES.callouts.friendlyFire, '#e27a3b')
      this.damage(victim, W.damage * (victim.armored ? W.vsArmor : 1) * this.R(0.8, 1.2), 'melt', s)
    }
    for (const u of this.units) {
      if (!u.alive || u.side !== t.side || u.armored) continue
      const dd = Math.hypot(u.x - ex, u.y - ey)
      const sup = s.squad.order.type === 'suppress'
      // suppressing fire is aimed to keep heads down, so even misses pin the target
      if (dd < 26 || (sup && u === t)) u.supp = Math.min(1, u.supp + (W.suppress ?? 0) * (u === t ? 1 : 0.5) * (sup ? STATS.orders.suppress.suppression : 1))
    }
    if (hit) {
      if (t.armored) this.emit({ e: 'spark', x: t.x + this.R(-6, 6), y: t.y + this.R(-6, 6) })
      this.damage(t, W.damage * (t.armored ? W.vsArmor : 1) * this.R(0.8, 1.2), 'melt', s)
    }
    if ((W.burst ?? 1) > 1) { if (s.burstLeft <= 0) s.burstLeft = W.burst!; s.burstLeft--; s.cool = s.burstLeft > 0 ? W.burstGap ?? 0 : W.cooldown * this.R(0.85, 1.2) }
    else s.cool = W.cooldown * this.R(0.8, 1.25)
    if (s.squad.order.type === 'suppress') s.cool /= STATS.orders.suppress.rate
  }
  /** A shot that ends on a shield: seen and heard, but it hurts nobody. */
  private shotStopped(s: Unit, at: Pt, ang: number) {
    const W = STATS.weapons[s.weapon], B = bh(s)
    if (B.travel === 'cone') { s.flaming = this.t; this.emit({ e: 'flame', x: s.x, y: s.y, a: ang, side: s.side }) }
    else this.emit({ e: 'shot', x1: s.x + Math.cos(ang) * 9, y1: s.y + Math.sin(ang) * 9, x2: at.x, y2: at.y, side: s.side, weapon: s.weapon, hit: true, ...(B.sound === 'cannon' ? { heavy: true } : {}) })
    this.emit({ e: 'block', x: at.x, y: at.y })
    if ((W.burst ?? 1) > 1) { if (s.burstLeft <= 0) s.burstLeft = W.burst!; s.burstLeft--; s.cool = s.burstLeft > 0 ? W.burstGap ?? 0 : W.cooldown * this.R(0.85, 1.2) }
    else s.cool = W.cooldown * this.R(0.85, 1.15)
  }
  /** Follow a missed bullet past its target; return the first soldier it hits, if any. */
  strayRound(s: Unit, t: Unit, mx: number, my: number): { u: Unit; x: number; y: number } | null {
    const W = STATS.weapons[s.weapon], ST = STATS.stray
    const dx = mx - s.x, dy = my - s.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L
    const reach = this.rangeOf(s) * ST.reach
    const cands: { u: Unit; along: number }[] = []
    for (const u of this.units) {
      if (!u.alive || u === s || u === t) continue
      if (!this.friendlyFire() && u.side === s.side) continue // passes harmlessly through your own men
      const rx = u.x - s.x, ry = u.y - s.y, along = rx * ux + ry * uy
      if (along < 12 || along > reach) continue
      const off = Math.abs(rx * uy - ry * ux)
      if (off > (u.armored ? 14 : ST.width)) continue
      cands.push({ u, along })
    }
    cands.sort((a, b) => a.along - b.along || a.u.id - b.u.id)
    for (const c of cands) {
      const p = { x: s.x + ux * c.along, y: s.y + uy * c.along }
      if (!this.world.los(s, p)) return null // the round hit a wall first
      if (this.domes.length && domeStop(this, s.side, s, p)) return null // or a shield
      let chance: number = ST.chance * this.world.coverMult(s, c.u, STATS.coverHard, STATS.coverScrub) * this.wadingMult(c.u)
      if (c.u.armored) chance = 0.9
      if (this.rand() < chance) return { u: c.u, x: c.u.x, y: c.u.y }
    }
    return null
  }
  private rocketsTick() {
    for (const r of this.rockets) {
      // a rocket on target follows it (it was aimed with a lead); a miss flies straight on
      if (r.direct && !r.heli) { const tg = this.units.find(u => u.id === r.targetId); if (tg && tg.alive) { r.tx = tg.x; r.ty = tg.y } }
      const hl = r.heli ? this.helis.find(h => h.id === r.targetId && h.state !== 'down') : undefined
      if (r.direct && hl) { r.tx = hl.x; r.ty = hl.y }
      const f = clamp((this.t - r.t0) / (r.land - r.t0), 0, 1)
      r.x = r.sx + (r.tx - r.sx) * f; r.y = r.sy + (r.ty - r.sy) * f
      if (f < 1) continue
      if (r.heli && r.direct && hl) { this.emit({ e: 'explosion', x: hl.x, y: hl.y, r: 22, small: true, air: true }); this.hurtHeli(hl, STATS.weapons[r.weapon].damage); continue }
      const W = STATS.weapons[r.weapon], tgt = this.units.find(u => u.id === r.targetId)
      let cx = r.tx, cy = r.ty
      if (r.direct && tgt && tgt.alive && Math.hypot(tgt.x - r.tx, tgt.y - r.ty) < (tgt.armored ? 26 : 12)) {
        cx = tgt.x; cy = tgt.y
        const shooter = this.units.find(u => u.id === r.owner)
        const before = tgt.alive
        this.blast = { x: r.sx, y: r.sy, run: null, kills: 0, side: r.side }
        this.damage(tgt, W.damage * (tgt.armored ? W.vsArmor : 1), 'burst', shooter ?? null)
        this.blast = null
        // Tank buster: only rockets fired by khaki (allies too) count, never the enemy's rockets killing khaki tanks
        if (before && !tgt.alive && tgt.armored && r.side === 'khaki') this.stats.bazookaTankKills++
      }
      this.explode(cx, cy, W.splash ?? 0, W.splashDamage ?? 0, { k: 'rocket', kills: 0, left: 1 }, 0.5, r.side, true)
    }
    this.rockets = this.rockets.filter(r => this.t < r.land)
  }

  damage(t: Unit, amt: number, how: DeathKind, src: Unit | null) {
    if (!t.alive) return
    if (how === 'melt' && isCargo(t)) amt *= STATS.convoy.bulletDamage // truck bodies soak up bullets
    // a house is a fire trap: shells, rockets and flames hurt the men inside more
    if ((how === 'burst' || how === 'burn') && !t.armored && this.world.enterOb.length && this.world.buildingAt(t)) amt *= how === 'burn' ? STATS.buildings.burn : STATS.buildings.blast
    if (t.side === 'khaki') { if (this.fx.IRONMEN) amt = 0; else if (this.fx.GLASSJAW) amt = Math.max(amt, t.hp) }
    t.hp -= amt
    this.emit({ e: 'hurt', x: t.x, y: t.y, side: t.side })
    if (t.hp <= 0) this.kill(t, how, src)
  }
  /** Is the blast going off right now artillery or an airstrike? Digging in doesn't help against those. */
  private fromAbove() { const k = this.blast?.run?.k; return this.strafing || k === 'arty' || k === 'air' }
  kill(t: Unit, how: DeathKind, src: Unit | null = null) {
    if (!t.alive) return
    const khaki = t.side === 'khaki', sq = t.squad
    t.alive = false; t.path = null
    if (this.fx.M80S && !isCargo(t)) this.m80.push({ x: t.x, y: t.y })
    if (isCargo(t)) {
      this.emit({ e: 'death', x: t.x, y: t.y, face: t.face, side: t.side, kind: t.kind, how: 'burst', bx: t.x, by: t.y })
      this.emit({ e: 'decal', k: 'truckwreck', x: t.x, y: t.y, face: t.face, side: t.side }); this.emit({ e: 'explosion', x: t.x, y: t.y, r: 46 })
      this.callout(t.x, t.y, LINES.callouts.truckLost, '#e27a3b')
      this.mission.onCargoLost?.(this, t)
      return
    }
    if (khaki && sq.role === 'ally') this.stats.alliesLost++
    else if (khaki) { this.stats.kLost++; if (sq.role !== 'special') this.stats.riflesLost++ }
    else { this.stats.oLost++; this.addCp(STATS.commandPoints.perKill); if (t.armored) { this.stats.tanksKilled++; this.addCp(1) } }
    if (khaki && (this.burning || (src && src.side === 'khaki'))) this.stats.ff++
    if (this.blast && how === 'burst') { if (!khaki) this.blast.kills++; else if (this.blast.side === 'khaki') this.stats.ff++ }
    const b = this.blast ?? { x: t.x + this.R(-1, 1), y: t.y + this.R(-1, 1) }
    this.emit({ e: 'death', x: t.x, y: t.y, face: t.face, side: t.side, kind: t.kind, how: t.armored ? 'melt' : how, bx: b.x, by: b.y })
    if (t.armored) {
      this.emit({ e: 'decal', k: 'wreck', x: t.x, y: t.y, face: t.face, side: t.side }); this.emit({ e: 'explosion', x: t.x, y: t.y, r: 50 })
      this.callout(t.x, t.y, khaki ? LINES.callouts.tankLost : LINES.callouts.oliveTank, khaki ? '#e27a3b' : '#e6d39e')
      if (khaki) this.radio('HQ', rowOf(t.kind).lost ?? LINES.command.tankLost, { kind: 'loss' })
      else { this.radio('HQ', src && bh(src).travel === 'rocket' ? LINES.command.oliveTankRocket : LINES.command.oliveTank, { kind: 'good' }); vehicleDown(this, t.x, t.y) }
      return
    }
    if (!khaki) squadDown(this, t)
    if (khaki) this.callout(t.x, t.y, sq.role === 'special' ? fillLine(LINES.callouts.specialLost, { unit: rowOf(t.kind).name.toUpperCase() }) : LINES.callouts.manDown, '#e27a3b')
    else if (this.visK.has(t)) this.callout(t.x, t.y, LINES.callouts.oliveDown, '#e6d39e')
    if (khaki) {
      const left = this.aliveOf(sq).length
      if (sq.role === 'ally') { if (left === 0) this.radio('HQ', fillLine(LINES.command.lostAlly, { squad: sq.name }), { kind: 'loss' }) }
      else if (sq.role === 'special') { if (left === 0) this.radio('HQ', fillLine(LINES.command.lostSpecial, { squad: sq.name }), { kind: 'loss' }); else this.say(sq, 'down', fillLine(LINES.squad.lostOne, { n: left }), 3 * STATS.regiment) }
      else if (left === 0) { this.stats.squadsWiped++; this.radio('HQ', fillLine(LINES.command.lostRifles, { squad: sq.name }), { kind: 'loss' }) }
      else this.say(sq, 'down', fillLine(how === 'burst' ? LINES.squad.shellHit : how === 'burn' ? LINES.squad.burning : LINES.squad.manDown, { n: left }), 3 * STATS.regiment)
    }
  }
  explode(x: number, y: number, r: number, dmg: number, run: BlastRun | null, armorMult = 0.5, side?: Side, small = false) {
    if (this.fx.KABOOM) { r *= CHEAT.kaboomRadius; dmg *= CHEAT.kaboomDamage }
    const prevBlast = this.blast
    this.blast = { x, y, run, kills: 0, side }
    for (const tr of this.transports) {
      if (tr.dead) continue
      const d = Math.hypot(tr.x - x, tr.y - y)
      if (d < r + 14) { tr.hp -= dmg * (1 - Math.min(d, r) / (r + 14)) + 20; if (tr.hp <= 0) this.transportDestroyed(tr) }
    }
    for (const u of this.units) {
      if (!u.alive) continue
      if (!this.friendlyFire() && side && u.side === side) continue
      const d = Math.hypot(u.x - x, u.y - y)
      if (this.domes.length && u.side === 'khaki' && side !== 'khaki' && domeCovers(this, x, y, u)) continue
      if (d < r) this.damage(u, (dmg * (1 - d / r) + 20) * (u.armored ? armorMult : 1), 'burst', null)
      if (u.alive && !u.armored && !isCargo(u) && !u.stay && d < r * 1.7 && d > 0.1) { const push = STATS.blastPush * (1 - d / (r * 1.7)); u.x += ((u.x - x) / d) * push; u.y += ((u.y - y) / d) * push }
      if (u.alive && d < 110 && !u.armored) { u.supp = Math.min(1, u.supp + 0.6 * (1 - d / 110)); u.squad.compromisedUntil = this.t + 6 }
    }
    const bk = this.blast.kills; this.blast = prevBlast
    flakBlast(this, x, y, r, dmg, side)
    this.mission.onBlast?.(this, x, y, r, dmg, side)
    if (run) {
      run.kills += bk; run.left--
      if (run.left <= 0) { if (run.k === 'air') this.stats.airBest = Math.max(this.stats.airBest, run.kills); if (run.k === 'arty') this.stats.artyBest = Math.max(this.stats.artyBest, run.kills) }
    }
    if (bk >= 3) { this.stats.multi++; this.stats.multiBonus += (bk - 2) * 5; this.callout(x, y - 14, fillLine(bk >= 5 ? LINES.callouts.megaKill : LINES.callouts.multiKill, { n: bk }), '#e6d39e') }
    this.stats.bestBlast = Math.max(this.stats.bestBlast, bk)
    this.emit({ e: 'explosion', x, y, r, small })
  }
  private transportDestroyed(tr: Transport) {
    const wx = tr.x, wy = Math.max(tr.y, 20), n = tr.state === 'out' ? 0 : tr.men.length
    tr.dead = true
    this.stats.oLost += n; this.stats.trucks++; if (this.blast) this.blast.kills += n
    this.addCp(1 + n * STATS.commandPoints.perKill)
    this.emit({ e: 'decal', k: 'wreck', x: wx, y: wy, face: Math.PI / 2, side: 'olive' }); this.emit({ e: 'explosion', x: wx, y: wy, r: 46 })
    this.callout(wx, wy, n ? fillLine(LINES.callouts.truckAboard, { n }) : LINES.callouts.truckDestroyed, '#e6d39e')
    this.radio('HQ', n ? fillLine(LINES.command.truckDownAboard, { n }) : LINES.command.truckDown, { kind: 'good' })
    vehicleDown(this, wx, wy)
  }

  // ---------------- squads ----------------
  private squadThink(sq: Squad) {
    const alive = this.aliveOf(sq)
    if (!alive.length) { sq.dead = true; return }
    sq.dead = false
    if (sq.role === 'convoy') return // the mission drives the trucks
    const o = sq.order, arrived = alive.every(m => !m.path)
    if (arrived && !sq.arrived) {
      sq.arrived = true
      if (sq.side === 'khaki' && !o.quiet) this.radio(sq.name, o.type === 'move' || o.type === 'defend' ? LINES.squad.inCover : LINES.squad.inPosition, { kind: 'order' })
      else if (sq.side === 'khaki' && o.sector && o.loud) this.radio(sq.name, fillLine(SECTOR_LINES[o.goal === 'attack' ? 'arriveAttack' : 'arriveDefend'], { s: sectorName(o.sector) }), { key: o.goal === 'attack' ? 'inAttack' : 'inDefend', s: sectorName(o.sector) })
    }
    if (sq.side === 'khaki') {
      const pinned = alive.filter(m => m.supp > STATS.pinnedAt && !m.armored).length
      const act = this.activity(sq)
      if (act !== sq.act) { sq.act = act; if (act === 'capture') { const pt = this.objectiveAt(o.x, o.y); if (pt) this.say(sq, 'capture', fillLine(LINES.squad.capture, { place: pt.name }), 20) } }
      if (pinned >= Math.ceil(alive.length / 2) && this.say(sq, 'pinned', fillLine(SECTOR_LINES.pinned, { s: sectorName(this.sectorOf(centroid(alive))) }), 25, sectorName(this.sectorOf(centroid(alive))))) { const c = centroid(alive); this.callout(c.x, c.y, LINES.callouts.pinned, '#e27a3b') }
    }
    if (sq.ai === 'patrol') {
      const wps: Pt[] = sq.route ?? []
      if (!sq.engaged && wps.length) {
        if (alive.some(m => m.target || this.t - m.lastShotAt < 2)) { sq.engaged = true; const c = centroid(alive); this.issue(sq, 'defend', c.x, c.y, true) }
        else if (sq.arrived) { sq.wp = (sq.wp + 1) % wps.length; const w = wps[sq.wp]; this.issue(sq, 'move', w.x, w.y, true) }
      }
      return
    }
    // Orders aimed at one unit follow it, and end when it dies.
    const tg = o.target
    if (tg && !tg.alive) {
      o.target = null
      if (o.type === 'escort') { if (sq.side === 'khaki') this.radio(sq.name, LINES.squad.lostGuard, { kind: 'loss' }); this.issue(sq, 'defend', o.x, o.y, true) }
      else if (o.sector && o.goal) { sq.lastReeval = -99; this.sectorThink(sq, alive, arrived) }
      else { if (sq.side === 'khaki') this.radio(sq.name, LINES.squad.targetDown, { kind: 'good' }); const c = centroid(alive); this.issue(sq, 'defend', c.x, c.y, true) }
      return
    }
    if (tg) {
      if (o.type === 'flank' && arrived) { if (sq.side === 'khaki') this.radio(sq.name, LINES.squad.onFlank, { kind: 'contact' }); this.issue(sq, 'attack', tg.x, tg.y, true, tg); return }
      if (this.t - sq.lastReeval > (o.type === 'escort' ? 1.2 : 2.5) && o.type !== 'flank') {
        sq.lastReeval = this.t
        // smoke drifted between a standing man and the enemy: don't wait for it to clear, go where he can see
        if (o.type !== 'escort' && this.smokes.length && alive.some(m => !m.path && !m.target && this.smokeBlocks(m, tg))) { this.issue(sq, o.type, tg.x, tg.y, true, tg); return }
        const moved = Math.hypot(tg.x - o.x, tg.y - o.y)
        if (moved > (o.type === 'escort' ? 30 : 60)) { this.issue(sq, o.type, tg.x, tg.y, true, tg); return }
        if (o.type !== 'escort') for (const m of alive) if (this.visible(sq.side, tg) && dist(m, tg) <= this.rangeOf(m) && this.los(m, tg)) m.target = tg
      }
      return
    }
    // A sector order: Attack hunts the sector down, Defend holds it.
    if (o.sector && o.goal && o.type !== 'escort') { this.sectorThink(sq, alive, arrived); return }
    // Attack: units with nothing in sight find a firing spot on enemies near the objective.
    if (o.type === 'attack' && this.t - sq.lastReeval > 2.5) {
      sq.lastReeval = this.t
      if (!this.chase(sq, alive, o.x, o.y, 280) && arrived && sq.side === 'olive') this.issue(sq, 'defend', o.x, o.y, true)
    }
  }
  /** Attack: go after the enemies known to be inside the sector one by one (the squad picks how: see
   *  attackPlan), take any objective in it, and once it's clear, hold it (the order turns into Defend).
   *  Defend: fight anything inside the sector from firing spots inside it, then go back to cover. */
  private sectorThink(sq: Squad, alive: Unit[], arrived: boolean) {
    const o = sq.order, s = o.sector!, g = this.grid
    if (this.t - sq.lastReeval < 2.5) return
    sq.lastReeval = this.t
    if (o.goal === 'attack') {
      const c = centroid(alive), known = this.enemiesIn(sq.side, s)
      if (known.length) {
        const e = known.reduce((a, b) => (Math.hypot(b.x - c.x, b.y - c.y) < Math.hypot(a.x - c.x, a.y - c.y) ? b : a)).e
        if (o.target !== e) this.issue(sq, this.attackPlan(sq, e), e.x, e.y, true, e)
        return
      }
      const pt = this.points.find(q => !q.base && q.owner !== sq.side && this.inSec(s, q))
      if (pt) {
        // storm the objective: get inside its circle and stay there until it's ours
        if (o.target || Math.hypot(o.x - pt.x, o.y - pt.y) > pt.r || (arrived && !alive.some(m => dist(m, pt) < pt.r))) this.issue(sq, 'attack', pt.x, pt.y, true)
        return
      }
      // nobody left to fight: get into the sector, then it's ours
      if (!this.inSec(s, c)) { if (arrived) this.sectorOrder(sq, 'attack', s, true); return }
      if (arrived) {
        if (sq.side === 'khaki') { const armor = alive.every(m => m.armored); this.radio(sq.name, fillLine(SECTOR_LINES[armor ? 'clearArmor' : 'clear'], { s: sectorName(s) }), { key: armor ? 'clearArmor' : 'clear', s: sectorName(s) }) }
        this.sectorOrder(sq, 'defend', s, true)
      }
      return
    }
    // Defend
    if (!this.chaseIn(sq, alive, s))
      for (const m of alive) if (!m.path && !m.target && m.post && dist(m, m.post) > 24 && this.t - m.lastFired > 3) this.setPath(m, m.post, o.stance)
  }
  /** Idle men with nothing to shoot find a firing spot, inside the sector, on known enemies inside it. */
  private chaseIn(sq: Squad, alive: Unit[], s: Sector) {
    const known = this.enemiesIn(sq.side, s)
    if (!known.length) return false
    const taken = alive.filter(m => m.spot).map(m => m.spot!)
    for (const m of alive) {
      if (m.path || m.target || this.t - m.lastTargetAt < 3) continue
      let e: SeenRecord | null = null, bd = 1e9
      for (const k of known) { const d = Math.hypot(k.x - m.x, k.y - m.y) + this.targetScore(m, k.e, 0); if (d < bd) { bd = d; e = k } }
      if (!e) continue
      const [minD, maxD] = this.fightBand(m, e.e) ?? (m.armored ? [80, 170] : [45, 110])
      const p = this.firePosition(m, e, minD, maxD, taken, q => this.inSec(s, q, 6))
      if (p) { this.setPath(m, p, sq.order.stance); taken.push(p) }
    }
    return true
  }
  /** Idle men with nothing to shoot find a firing spot on known enemies within r of (cx, cy).
   *  Returns whether there was anyone to go after. */
  private chase(sq: Squad, alive: Unit[], cx: number, cy: number, r: number) {
    const known = this.knownEnemies(sq.side).filter(e => Math.hypot(e.x - cx, e.y - cy) < r)
    if (!known.length) return false
    const taken = alive.filter(m => m.spot).map(m => m.spot!)
    for (const m of alive) {
      if (m.path || m.target || this.t - m.lastTargetAt < 3) continue
      let e: SeenRecord | null = null, bd = 1e9
      for (const k of known) { const d = Math.hypot(k.x - m.x, k.y - m.y) + this.targetScore(m, k.e, 0); if (d < bd) { bd = d; e = k } }
      if (!e) continue
      const [minD, maxD] = this.fightBand(m, e.e) ?? (m.armored ? [80, 170] : [45, 110])
      const p = this.firePosition(m, e, minD, maxD, taken)
      if (p) { this.setPath(m, p, sq.order.stance); taken.push(p) }
    }
    return true
  }
  private firePosition(m: Unit, e: Pt, minD: number, maxD: number, taken: Pt[], ok?: (p: Pt) => boolean) {
    let best: Pt | null = null, bs = 1e9; const Wd = this.world
    minD = this.minDist(e, minD)
    for (let a = 0; a < 16; a++) for (const rr of [minD, (minD + maxD) / 2, maxD]) {
      const ang = (a / 16) * Math.PI * 2, x = e.x + Math.cos(ang) * rr, y = e.y + Math.sin(ang) * rr
      if (x < 12 || y < 12 || x > this.W - 12 || y > this.H - 12) continue
      if (Wd.shut(Wd.cellOf(x, y), m.armored) || Wd.pointBlocked(x, y, m.armored)) continue
      const p = { x, y }; if ((ok && !ok(p)) || !this.los(p, e)) continue
      let sc = Math.hypot(x - m.x, y - m.y) - (Wd.hasCover(p) ? 30 : 0) - (Wd.inScrub(p) ? 12 : 0)
      if (taken.some(t => Math.hypot(t.x - x, t.y - y) < 16)) sc += 60
      if (sc < bs) { bs = sc; best = p }
    }
    return best
  }

  // ---------------- objectives ----------------
  private captureTick(dt: number) {
    const C = STATS.capture
    for (const pt of this.points) {
      let k = 0, o = 0
      for (const s of this.units) { if (!s.alive || isCargo(s)) continue; if ((s.x - pt.x) ** 2 + (s.y - pt.y) ** 2 < pt.r * pt.r) { if (s.side === 'khaki') k++; else o++ } }
      pt.k = k; pt.o = o
      const before = pt.owner
      const rate = C.ratePerMan * (pt.base ? C.baseMult : 1)
      if (k && !o) pt.prog = Math.min(100, pt.prog + dt * Math.min(k, C.maxMen) * rate)
      else if (o && !k) pt.prog = Math.max(-100, pt.prog - dt * Math.min(o, C.maxMen) * rate)
      if (pt.prog >= 100) pt.owner = 'khaki'
      else if (pt.prog <= -100) pt.owner = 'olive'
      else if ((pt.owner === 'khaki' && pt.prog < 0) || (pt.owner === 'olive' && pt.prog > 0)) pt.owner = 'neutral'
      if (before === pt.owner) continue
      if (pt.owner === 'khaki') {
        if (this.units.every(u => !u.alive || u.side !== 'khaki' || u.armored || Math.hypot(u.x - pt.x, u.y - pt.y) >= pt.r)) this.stats.tankCap = true
        if (!pt.base) { this.addCp(STATS.commandPoints.perCapture); this.callout(pt.x, pt.y + 18, fillLine(LINES.callouts.cp, { n: STATS.commandPoints.perCapture }), '#e6d39e') }
        this.radio('HQ', fillLine(LINES.command.captured, { place: pt.name }), { kind: 'good' }); this.callout(pt.x, pt.y, LINES.callouts.captured, '#e6d39e')
      } else if (pt.owner === 'olive') this.alert('HQ', pt.base ? LINES.command.baseOverrun : fillLine(LINES.command.retaken, { place: pt.name }), 'obj')
      else if (before === 'khaki') this.alert('HQ', pt.base ? LINES.command.baseThreat : fillLine(LINES.command.losing, { place: pt.name }), 'obj')
      this.ms.onCapture?.(pt, before)
      this.script.captured(this, pt)
    }
  }

  // ---------------- powers in flight ----------------
  private planesTick(dt: number) {
    for (const pl of this.planes) {
      const sp = pl.speed * (pl.downAt != null ? STATS.flak.glide : 1)
      pl.x += pl.vx * sp * dt; pl.y += pl.vy * sp * dt
      flakPlane(this, pl)
      if (pl.downAt != null) {
        // shot down: it drops nothing, falls, and crashes where it comes down (hurting olive only)
        if (this.t >= pl.downAt + STATS.flak.fall && !pl.gone) {
          pl.gone = true
          if (pl.x > 0 && pl.y > 0 && pl.x < this.W && pl.y < this.H) { this.explode(pl.x, pl.y, STATS.flak.crashRadius, STATS.flak.crashDamage, null, 0.5, 'khaki'); this.emit({ e: 'decal', k: 'scorch', x: pl.x, y: pl.y, r: STATS.flak.crashRadius }) }
        }
        continue
      }
      for (const b of pl.bombs) if (!b.dropped && (pl.x - b.x) * pl.vx + (pl.y - b.y) * pl.vy >= -30) {
        b.dropped = true
        const side = (s: number) => { const o = this.R(-s, s); return { x: b.x - pl.vy * o, y: b.y + pl.vx * o } } // drift off the line
        if (pl.kind === 'napalm') this.shells.push({ ...side(10), land: this.t + 0.35, napalm: true, bomb: true })
        else if (pl.kind === 'para') {
          this.paraFall.push({ pts: this.dropRing(pl.target!), t0: this.t, land: this.t + STATS.powers.para.fall })
        } else { const P = STATS.powers.air; this.shells.push({ ...side(P.scatter), land: this.t + 0.35, r: P.radius, dmg: P.damage, bomb: true, run: pl.run }) }
      }
    }
    this.planes = this.planes.filter(pl => !pl.gone && (pl.downAt != null || pl.bombs.some(b => !b.dropped)) || !pl.gone && (pl.x > -160 && pl.y > -160 && pl.x < this.W + 160 && pl.y < this.H + 160))
  }
  /** Gunships fly out, hover over the mark raking olive men, and fly home; shot-down ones spin in and crash. */
  private helisTick(dt: number) {
    const P = STATS.powers.heli
    for (const h of this.helis) {
      if (h.state === 'down') {
        h.face += dt * 10; h.x += Math.cos(h.face) * 18 * dt; h.y += Math.sin(h.face) * 18 * dt
        if (this.t >= h.downAt + P.fall) { h.gone = true; this.explode(h.x, h.y, P.crashRadius, P.crashDamage, null, 0.5, 'khaki'); this.emit({ e: 'decal', k: 'scorch', x: h.x, y: h.y, r: P.crashRadius }) }
        continue
      }
      if (h.state === 'in' || h.state === 'out') {
        const to = h.state === 'in' ? { x: h.hx, y: h.hy } : h.home, dx = to.x - h.x, dy = to.y - h.y, d = Math.hypot(dx, dy), mv = P.speed * dt
        if (d > 0.01) h.face = Math.atan2(dy, dx)
        if (d <= mv) {
          h.x = to.x; h.y = to.y
          if (h.state === 'out') h.gone = true
          else { h.state = 'hover'; h.until = this.t + P.duration; if (h.lead) this.radio(LINES.speakers.gunship, POWERS.heli.landedRadio!, { kind: 'arrive' }) }
        } else { h.x += (dx / d) * mv; h.y += (dy / d) * mv }
        continue
      }
      if (this.t >= h.until) { h.state = 'out'; if (h.lead) this.radio(LINES.speakers.gunship, LINES.air.gunshipDone); continue }
      h.cool -= dt
      while (h.cool <= 0 && h.state === 'hover') { h.cool += P.rate; this.heliFire(h) }
    }
    this.helis = this.helis.filter(h => !h.gone)
  }
  /** One minigun round from a hovering gunship at an olive man in its circle (it sprays the ground when there's nobody). */
  private heliFire(h: Heli) {
    const P = STATS.powers.heli, r2 = P.radius * P.radius
    const in_ = this.units.filter(u => u.alive && u.side === 'olive' && !isCargo(u) && (u.x - h.c.x) ** 2 + (u.y - h.c.y) ** 2 < r2)
    if (!in_.length) {
      if (this.rand() < 0.5) { const a = this.R(0, 6.283), d = this.R(0, P.radius); this.emit({ e: 'shot', x1: h.x, y1: h.y, x2: h.c.x + Math.cos(a) * d, y2: h.c.y + Math.sin(a) * d, side: 'khaki', weapon: 'minigun', hit: false, from: 'heli' }) }
      return
    }
    const t = this.pick(in_), hit = this.rand() < P.accuracy
    h.face = Math.atan2(t.y - h.y, t.x - h.x)
    const ex = hit ? t.x : t.x + this.R(-14, 14), ey = hit ? t.y : t.y + this.R(-14, 14)
    this.emit({ e: 'shot', x1: h.x, y1: h.y, x2: ex, y2: ey, side: 'khaki', weapon: 'minigun', hit, from: 'heli' })
    t.lastShotAt = this.t; t.squad.compromisedUntil = this.t + 6
    if (!t.armored) t.supp = Math.min(1, t.supp + P.pin)
    if (!hit) return
    if (t.armored) this.emit({ e: 'spark', x: t.x, y: t.y })
    this.strafing = true
    this.damage(t, P.damage * (t.armored ? P.vsArmor : 1) * this.R(0.8, 1.2), 'melt', null)
    this.strafing = false
  }
  /** The gunship an olive machine gunner or bazooka would shoot at: the nearest one in his weapon's reach. */
  heliInReach(s: Unit): Heli | null {
    if (!this.helis.length) return null
    if (!bh(s).hitsHeli) return null
    let best: Heli | null = null, bd = this.rangeOf(s)
    for (const h of this.helis) { if (h.state === 'down') continue; const d = Math.hypot(h.x - s.x, h.y - s.y); if (d <= bd) { bd = d; best = h } }
    return best
  }
  private shootHeli(s: Unit, h: Heli) {
    const W = STATS.weapons[s.weapon], P = STATS.powers.heli
    s.lastFired = this.t
    const hit = this.rand() < P.aaHit * (1 - STATS.suppressedAccuracy * s.supp)
    if (bh(s).travel === 'rocket') {
      const tx = hit ? h.x : h.x + this.R(-45, 45), ty = hit ? h.y : h.y + this.R(-45, 45)
      const fl = Math.hypot(tx - s.x, ty - s.y) / STATS.rocketSpeed
      this.rockets.push({ x: s.x, y: s.y, sx: s.x, sy: s.y, tx, ty, t0: this.t, land: this.t + fl, side: s.side, targetId: h.id, direct: hit, owner: s.id, weapon: s.weapon, heli: true })
      this.emit({ e: 'rocket', x: s.x, y: s.y })
      s.cool = W.cooldown * this.R(0.9, 1.15)
      return
    }
    const ex = hit ? h.x : h.x + this.R(-18, 18), ey = hit ? h.y : h.y + this.R(-18, 18), ang = Math.atan2(ey - s.y, ex - s.x)
    this.emit({ e: 'shot', x1: s.x + Math.cos(ang) * 9, y1: s.y + Math.sin(ang) * 9, x2: ex, y2: ey, side: s.side, weapon: s.weapon, hit, at: 'heli' })
    if (hit) this.hurtHeli(h, W.damage * P.bulletDamage * this.R(0.8, 1.2))
    if ((W.burst ?? 1) > 1) { if (s.burstLeft <= 0) s.burstLeft = W.burst!; s.burstLeft--; s.cool = s.burstLeft > 0 ? W.burstGap ?? 0 : W.cooldown * this.R(0.85, 1.2) }
    else s.cool = W.cooldown * this.R(0.8, 1.25)
  }
  /** Damage a gunship: badly hurt, it breaks off and heads home; wrecked, it spins down. */
  hurtHeli(h: Heli, amt: number) {
    if (h.state === 'down') return
    const P = STATS.powers.heli
    h.hp -= amt
    if (h.hp <= 0) {
      h.state = 'down'; h.downAt = this.t
      this.radio(LINES.speakers.gunship, LINES.air.gunshipDown, { kind: 'loss' }); this.callout(h.x, h.y, LINES.callouts.gunshipDown, '#e27a3b')
    } else if (!h.hurt && h.hp <= P.hp * P.smokeAt) {
      h.hurt = true
      if (h.state !== 'out') { h.state = 'out'; this.radio(LINES.speakers.gunship, LINES.air.gunshipBreak, { kind: 'contact' }) }
    }
  }
  private shellsTick() {
    for (const sh of this.shells) if (!sh.whistled && !sh.bomb && !sh.beam && this.t >= sh.land - 1.1) { sh.whistled = true; this.emit({ e: 'sfx', kind: 'whistle', x: sh.x, y: sh.y }) }
    for (const sh of this.shells) if (!sh.done && this.t >= sh.land) {
      sh.done = true
      if (sh.beam) this.emit({ e: 'strike', x: sh.x, y: sh.y })
      if (sh.napalm) this.napalmLand(sh.x, sh.y)
      else if (!sh.run && this.domes.length && domeRoof(this, sh)) { this.emit({ e: 'block', x: sh.x, y: sh.y }); this.emit({ e: 'explosion', x: sh.x, y: sh.y, r: 20, small: true, air: true }) }
      else this.explode(sh.x, sh.y, sh.r ?? STATS.explosion.radius, sh.dmg ?? STATS.explosion.damage, sh.run ?? null, 0.5, sh.side ?? (sh.run ? 'khaki' : 'olive'))
      if (sh.wall && this.walls.length) stoneOnWalls(this, sh, sh.r ?? STATS.explosion.radius, sh.wall, sh.side ?? 'khaki')
    }
    this.shells = this.shells.filter(s => !s.done)
  }
  private napalmLand(x: number, y: number) {
    const P = STATS.powers.napalm
    this.fires.push({ x, y, r: P.radius, until: this.t + P.burn, seed: this.rand() * 10, acc: 0 })
    this.emit({ e: 'explosion', x, y, r: 40, small: true })
    for (const u of this.units) if (u.alive && Math.hypot(u.x - x, u.y - y) < 110) u.squad.compromisedUntil = this.t + 6
    this.emit({ e: 'sfx', kind: 'whoosh', x, y })
  }
  private powersTick(_dt: number) {
    this.uavs = this.uavs.filter(u => this.t < u.until)
    this.smokes = this.smokes.filter(m => this.t < m.until)
    const P = STATS.powers.napalm
    this.burning = true
    for (const f of this.fires) {
      f.acc += _dt
      if (f.acc < 0.25) continue
      f.acc -= 0.25
      for (const u of this.units) { if (!u.alive || (!this.friendlyFire() && u.side === (f.pot?.by.side ?? 'khaki'))) continue; const d = Math.hypot(u.x - f.x, u.y - f.y); if (d < f.r) { this.damage(u, (f.pot?.damage ?? P.damage) * (u.armored ? P.vsArmor : 1), 'burn', f.pot?.by ?? null); u.supp = Math.min(1, u.supp + P.pin * (f.pot ? 0.2 : 1)) } }
    }
    this.burning = false
    for (const f of this.fires) if (this.t >= f.until) this.emit({ e: 'decal', k: 'scorch', x: f.x, y: f.y, r: f.r * 1.3 })
    this.fires = this.fires.filter(f => this.t < f.until)
    for (const c of this.crates) if (!c.done && this.t >= c.land) { c.done = true; this.supplyLand(c) }
    this.crates = this.crates.filter(c => !c.done)
    for (const g of this.paraFall) if (!g.done && this.t >= g.land) { g.done = true; this.paraLand(g) }
    this.paraFall = this.paraFall.filter(g => !g.done)
  }
  private supplyLand(c: Crate) {
    const P = STATS.powers.supply
    if (POWER_STYLES.supply?.as === 'pod') this.emit({ e: 'explosion', x: c.x, y: c.y, r: 24, small: true })
    this.emit({ e: 'decal', k: POWER_STYLES.supply?.as === 'pod' ? 'supplyPod' : 'crate', x: c.x, y: c.y })
    let healed = 0
    for (const u of this.units) if (u.alive && u.side === 'khaki' && Math.hypot(u.x - c.x, u.y - c.y) < P.radius) { u.hp = u.maxHp; u.supp = 0; healed++ }
    this.rifles.readyAt = Math.max(this.t, this.rifles.readyAt - P.specialCooldownCut)
    for (const s of Object.values(this.specials)) s.readyAt = Math.max(this.t, s.readyAt - P.specialCooldownCut)
    const L = POWERS.supply
    this.callout(c.x, c.y, L.landed!, L.color)
    this.radio('HQ', healed ? L.landedRadio! : LINES.command.dropMissed, { kind: 'arrive' })
  }
  /** Burn every enemy within `r` of a beam's foot. The kills count toward `run`. */
  beamBurn(x: number, y: number, r: number, dmg: number, vsArmor: number, run: BlastRun) {
    const prev = this.blast; this.blast = { x, y, run, kills: 0, side: 'khaki' }
    for (const u of this.units) if (u.alive && u.side === 'olive' && Math.hypot(u.x - x, u.y - y) < r + (u.armored ? 14 : 0)) { u.supp = 1; u.squad.compromisedUntil = this.t + 6; this.damage(u, dmg * (u.armored ? vsArmor : 1), 'burst', null) }
    run.kills += this.blast.kills; this.blast = prev
    this.mission.onBlast?.(this, x, y, r, dmg, 'khaki')
  }
  /** Where the men of a drop land: one on the mark, the rest in a ring round it. */
  dropRing(c: Pt): Pt[] {
    const P = STATS.powers.para, n = P.men.length, step = (Math.PI * 2) / Math.max(1, n - 1)
    return Array.from({ length: n }, (_, i) => this.world.openPoint(c.x + Math.cos(i * step) * (i ? P.spread : 0), c.y + Math.sin(i * step) * (i ? P.spread * 0.85 : 0)))
  }
  turretLanded() { this.radio(LINES.speakers.gunship, POWERS.heli.landedRadio!, { kind: 'arrive' }) }
  private paraLand(g: ParaDrop) {
    if (POWER_STYLES.para) for (const p of g.pts) { podLand(this, p); this.emit({ e: 'decal', k: 'pod', x: p.x, y: p.y }); this.emit({ e: 'explosion', x: p.x, y: p.y, r: 22, small: true }) }
    const men = STATS.powers.para.men as UnitKind[]
    let sq = this.squads.find(q => q.side === 'khaki' && q.role === 'para')
    if (!sq || sq.dead) {
      sq = this.makeSquad('khaki', 'para', LINES.speakers.para, LINES.speakers.para[0].toUpperCase(), g.pts, men, { home: this.mission.anchors.rally })
      this.renumber()
    } else {
      sq.members = sq.members.filter(m => m.alive)
      g.pts.forEach((p, i) => sq!.members.push(this.makeUnit('khaki', men[i], p.x, p.y, sq!)))
      sq.kinds = sq.members.map(m => m.kind)
      sq.dead = false
    }
    const c = centroid(g.pts); this.issue(sq, 'defend', c.x, c.y, true)
    this.radio(LINES.speakers.para, POWERS.para.landedRadio!, { kind: 'arrive' }); this.callout(c.x, c.y, POWERS.para.landed!, POWERS.para.color)
  }

  // ---------------- olive transports ----------------
  sendTransport(x: number, men: UnitKind[], name: string, delay = 0) {
    this.transports.push({ id: this.nextId++, x, y: -60 - delay * 50, ty: 50 + this.R(-8, 8), state: 'in', wait: 0, men, name, hp: 160, dead: false })
  }
  /** Where olive waves aim: the points khaki holds, else the khaki trucks. */
  waveTarget(): Pt {
    const held = this.points.filter(p => p.owner === 'khaki' && !p.base)
    if (held.length) { const p = this.pick(held); return { x: p.x, y: p.y } }
    const base = this.points.find(p => p.base)
    if (base) return { x: base.x, y: base.y }
    return this.mission.anchors.rally
  }
  private transportsTick(dt: number) {
    for (const tr of this.transports) {
      if (tr.dead) continue
      if (tr.state === 'in') { tr.y += 70 * dt; if (tr.y >= tr.ty) { tr.y = tr.ty; tr.state = 'drop'; tr.wait = 1.2 } }
      else if (tr.state === 'drop') {
        tr.wait -= dt
        if (tr.wait <= 0) {
          const sp = tr.men.map((_, i) => this.world.openPoint(tr.x - 32 + i * 16, tr.y + 34 + (i % 2) * 10))
          const sq = this.makeSquad('olive', 'olive', tr.name, 'X', sp, tr.men, { ai: 'assault' })
          ;(this.ms.waveSquads ??= []).push(sq)
          if (tr.go) tr.go(sq)
          else { const tp = this.waveTarget(); this.issue(sq, 'attack', tp.x, tp.y, true) }
          tr.state = 'out'
        }
      } else tr.y -= 80 * dt
    }
    this.transports = this.transports.filter(t => !t.dead && t.y > -140)
  }

  // ---------------- physics ----------------
  private physics() {
    const al = this.units.filter(s => s.alive), size = al.map(s => rowOf(s.kind).size * this.scaleOf(s)), far = 2 * Math.max(0, ...size)
    for (let i = 0; i < al.length; i++) for (let j = i + 1; j < al.length; j++) {
      const a = al[i], b = al[j], dx = b.x - a.x; if (dx > far || dx < -far) continue
      const dy = b.y - a.y, d2 = dx * dx + dy * dy
      const md = size[i] + size[j]
      if (d2 < md * md) {
        // men trading blows stand their ground: whoever runs into them goes round (two of them only part if one stands on the other)
        if (a.planted || b.planted) {
          if (a.planted && b.planted && d2 > md * md * 0.36) continue
          const d = Math.max(Math.sqrt(d2), 0.01), push = (md - d) * 0.5, ux = d2 > 0.0001 ? dx / d : Math.cos(a.id), uy = d2 > 0.0001 ? dy / d : Math.sin(a.id), k = a.planted && b.planted ? 0.5 : 1
          if (!a.planted || k < 1) { a.x -= ux * push * k; a.y -= uy * push * k }
          if (!b.planted || k < 1) { b.x += ux * push * k; b.y += uy * push * k }
          continue
        }
        // trucks on the road don't get shoved: men step round them, like round a tank
        const ha = a.armored || isCargo(a), hb = b.armored || isCargo(b)
        // exactly on top of each other: split along a fixed direction so they can't stay stacked
        const d = Math.max(Math.sqrt(d2), 0.01), push = ((md - d) / 2) * 0.5, ux = d2 > 0.0001 ? dx / d : Math.cos(a.id), uy = d2 > 0.0001 ? dy / d : Math.sin(a.id)
        const fa = ha && !hb ? 0.2 : hb && !ha ? 1.8 : 1, fb = 2 - fa
        a.x -= ux * push * fa; a.y -= uy * push * fa; b.x += ux * push * fb; b.y += uy * push * fb
      }
    }
    for (const s of al) if (!isCargo(s)) this.world.pushOut(s, s.armored ? 12 : 5, s.armored)
  }
}

/** How far artillery shells scatter around mark `p`: the length of a drag to `to`, kept between
 *  minSpread and maxSpread, or the plain-tap spread when there's no drag (shorter than AIM_MIN). */
export function artySpread(p: Pt, to?: Pt) {
  const P = STATS.powers.arty, d = to ? dist(p, to) : 0
  return d < AIM_MIN ? P.spread : clamp(d, P.minSpread, P.maxSpread)
}
/** Where gunship i of n hovers: in a ring `spread` px round the mark (one alone hovers right on it). */
export function heliSpot(p: Pt, i: number, n: number): Pt {
  const P = STATS.powers.heli, a = (i / n) * Math.PI * 2 - Math.PI / 2, r = n > 1 ? P.spread : 0
  return { x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r }
}
/** The open ground nearest where a turret is called. */
export const heliSpotFree = (sim: Sim, p: Pt): Pt => sim.world.openPoint(p.x, p.y)
export function centroid(list: Pt[]) {
  let x = 0, y = 0
  for (const m of list) { x += m.x; y += m.y }
  return { x: x / Math.max(1, list.length), y: y / Math.max(1, list.length) }
}
function assign(members: Unit[], spots: Pt[]) {
  const pairs: [number, Unit, number][] = [], res = new Map<Unit, Pt>(), used = new Set<number>()
  members.forEach(m => spots.forEach((p, j) => pairs.push([Math.hypot(m.x - p.x, m.y - p.y), m, j])))
  pairs.sort((a, b) => a[0] - b[0] || a[1].id - b[1].id || a[2] - b[2])
  for (const [, m, j] of pairs) { if (res.has(m) || used.has(j)) continue; res.set(m, spots[j]); used.add(j) }
  return res
}
