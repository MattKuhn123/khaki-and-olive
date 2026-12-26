import type { OrderType, PowerId, SpecialId, UnitKind, WeaponId } from '../data/stats'
import type { Pt } from './geom'
import type { Sector } from './sectors'
import type { Obstacle } from './world'

export type Side = 'khaki' | 'olive'
export type Stance = 'aggressive' | 'cautious'
export type DeathKind = 'melt' | 'burst' | 'burn'

/** sector + goal: the player's order ("Attack C3", "Defend A2") that this order is part of. */
export interface Order { type: OrderType; x: number; y: number; stance: Stance; at: number; quiet: boolean; initial?: boolean; target?: Unit | null; sector?: Sector | null; goal?: SectorGoal; loud?: boolean; job?: number; /** the wall they were sent to break (src/sim/siege.ts) */ wall?: number }
export type SectorGoal = 'attack' | 'defend'

export interface Unit {
  id: number
  side: Side
  kind: UnitKind
  weapon: WeaponId
  armored: boolean
  x: number; y: number; face: number
  hp: number; maxHp: number; alive: boolean
  cool: number; burstLeft: number; grenadeCool: number
  path: Pt[] | null; pi: number; spot: Pt | null
  prog?: { x: number; y: number; t: number } // last place he made real headway (jam detection)
  post?: Pt | null   // where his squad's last order put him (a Defend squad goes back here)
  supp: number
  target: Unit | null; nextScan: number
  lastFired: number; lastShotAt: number; lastTargetAt: number
  moving: boolean; holding: boolean; flaming: number
  squad: Squad
  attacker: Unit | null
  respawnAt: number | null
  /** when he last worked on an engineer job (he kneels and digs while it's recent) */
  workAt?: number
  /** in a pillbox or a flak gun's ring: he never leaves it (src/sim/emplacements.ts) */
  stay?: boolean
  /** an EMP pulse (packs only) holds him still until then */
  frozenUntil?: number
  /** hand weapons (packs only, src/sim/melee.ts): seconds on the move, and the way round to the enemy he is running at */
  run?: number
  rush?: { path: Pt[] | null; pi: number; at: number; x: number; y: number; wait: number }
  /** toe to toe with his enemy: his feet stay where they are, and nobody shoves him off the spot */
  planted?: boolean
  /** a siege engine (packs only, src/sim/siege.ts): when it last rolled */
  lastWalk?: number
}

/** What a squad is doing right now, shown on its map tag and card. */
export type Activity = 'regroup' | 'pinned' | 'escort' | 'flank' | 'pin' | 'attack' | 'capture' | 'moving' | 'fighting' | 'cover' | 'waiting' | 'working'
/** ally: khaki, but scripted like olive and never yours to order: no card, blue-gray plastic (src/sim/allies.ts) */
export type SquadRole = 'rifle' | 'special' | 'para' | 'olive' | 'convoy' | 'ally'
export type OliveAI = 'garrison' | 'patrol' | 'assault' | null

export interface Squad {
  id: number
  side: Side
  role: SquadRole
  special?: SpecialId
  name: string
  key: string
  num: number
  members: Unit[]
  order: Order
  arrived: boolean
  ai: OliveAI
  home: Pt
  lastMsg: Record<string, number>
  size: number       // men it started with
  /** who they were: a man lost is dropped from `members`, never from here, so a crate can bring him back */
  kinds: UnitKind[]
  dead: boolean
  lastReeval: number
  compromisedUntil: number
  noRespawn: boolean
  wp: number
  /** a patrol's stops (olive squads with ai 'patrol'): it walks them in turn, round and round */
  route?: Pt[]
  engaged: boolean
  calledAt: number
  act?: Activity
  /** a cut-off ally: holds where it is until your men reach it */
  cutOff?: boolean
  /** the enemy before your walls: sent in through the first gap (src/sim/siege.ts) */
  stormed?: boolean
  /** an ally carrying bazookas that has gone after olive armor (src/missions/allies.ts) */
  hunting?: boolean
  /** an ally whose tank hunt is over, walking off the map to leave (src/missions/allies.ts) */
  leaving?: Pt
  status?: string    // a scripted squad's own map tag (the convoy says why it's halted)
}

export interface ControlPoint {
  id: string; name: string; x: number; y: number; r: number
  base: boolean           // khaki's own base: lose it and you lose
  owner: Side | 'neutral'; prog: number; k: number; o: number
}

export interface Rocket { x: number; y: number; sx: number; sy: number; tx: number; ty: number; t0: number; land: number; side: Side; targetId: number; direct: boolean; owner: number; weapon: string; heli?: boolean }
export interface Shell { x: number; y: number; land: number; r?: number; dmg?: number; bomb?: boolean; napalm?: boolean; /** a pack's beam from orbit, not a shell */ beam?: boolean; /** a pack's stone or fire pot, thrown from there */ thrown?: { from: Pt; flight: number; fire?: boolean; /** how high it flies (left out: from far away, so very) */ arc?: number }; /** what it does to a wall it lands on */ wall?: number; /** whose it is, when it isn't clear from `run` */ side?: Side; run?: BlastRun; whistled?: boolean; done?: boolean }
/** An arrow in the air (packs only, src/sim/melee.ts): it comes down on its man, or beside him. */
export interface Arrow { x: number; y: number; tx: number; ty: number; t0: number; land: number; side: Side; target: Unit | null; hit: boolean; owner: Unit | null; weapon: string; /** one of an arrow storm (a support power): it hits whoever it comes down on */ storm?: BlastRun }
export interface BlastRun { k: 'arty' | 'air' | 'tank' | 'rocket' | 'grenade' | 'mortar'; kills: number; left: number }
/** A plane on a bombing (or drop) run. (vx, vy) is its heading, length 1: it flies along it at `speed` px/s. */
export interface Plane { kind: 'air' | 'napalm' | 'para'; x: number; y: number; vx: number; vy: number; speed: number; bombs: { x: number; y: number; dropped: boolean }[]; target?: Pt; run?: BlastRun; /** flak guns that have had their shot at it */ flak?: number[]; /** shot down: when */ downAt?: number; gone?: boolean }
/** A helicopter gunship. (x, y) is the ground spot under it; (hx, hy) where it hovers; `home` the command post it flew from.
 *  in: flying out, hover: raking the circle round `c`, out: flying home, down: shot down, spinning to the ground. */
export interface Heli { id: number; x: number; y: number; hx: number; hy: number; c: Pt; home: Pt; face: number; state: 'in' | 'hover' | 'out' | 'down'; hp: number; until: number; cool: number; downAt: number; hurt: boolean; lead: boolean; gone?: boolean }
export interface Fire { x: number; y: number; r: number; until: number; seed: number; acc: number; /** a thrown pot's fire: who threw it, and what it does each quarter second (left out: burning pitch, the player's) */ pot?: { by: Unit; damage: number } }
export interface Smoke { x: number; y: number; R: number; t0: number; until: number; seed: number }
export interface Uav { x: number; y: number; r: number; t0: number; until: number; /** seconds a scan's ring takes to open */ open?: number }
export interface Crate { x: number; y: number; t0: number; land: number; done?: boolean }
/** A supply crate the enemy left behind: there from t0 until `until`, or until a squad that wants it walks over it. */
export type PickupKind = 'health' | 'cp'
export interface Pickup { k: PickupKind; x: number; y: number; t0: number; until: number; /** squads (ids) that can't get to it */ shut?: number[] }
export interface ParaDrop { pts: Pt[]; t0: number; land: number; done?: boolean }
export interface Transport {
  id: number; x: number; y: number; ty: number; state: 'in' | 'drop' | 'out'; wait: number; men: UnitKind[]; name: string; hp: number; dead: boolean
  /** the olive step that sent it (src/missions/custom.ts), and what its men do once they're out (left out: go for waveTarget) */
  step?: number; go?: (sq: Squad) => void
}

export interface SeenRecord { x: number; y: number; t: number; e: Unit }

export interface GameStats {
  kLost: number; riflesLost: number;
  /** allies (src/sim/allies.ts): men lost (never counted in kLost), cut-off squads on the map, and how many were freed */
  alliesLost: number; holdouts: number; rescued: number
  oLost: number
  specialsCalled: number; respawns: number
  multi: number; multiBonus: number; bestBlast: number
  trucks: number; tanksKilled: number; bazookaTankKills: number
  ff: number; squadsWiped: number; airBest: number; artyBest: number; tankCap: boolean
  oliveTanksSeen: number
}

export type SimEvent =
  | { e: 'shot'; x1: number; y1: number; x2: number; y2: number; side: Side; weapon: WeaponId; hit: boolean; heavy?: boolean; from?: 'heli' | 'turret'; at?: 'heli' }
  | { e: 'spark'; x: number; y: number }
  | { e: 'rocket'; x: number; y: number }
  /** an enemy shot stopped by a shield dome; a beam from orbit striking (packs only, see power-styles.ts) */
  | { e: 'block'; x: number; y: number }
  | { e: 'strike'; x: number; y: number }
  | { e: 'flame'; x: number; y: number; a: number; side: Side }
  /** a blow with a hand weapon; an arrow loosed; an arrow come down (packs only, see melee.ts) */
  | { e: 'wallHit'; x: number; y: number; big: boolean }
  | { e: 'wallDown'; x: number; y: number; w: number; h: number }
  | { e: 'throw'; x: number; y: number; side: Side }
  | { e: 'blow'; x: number; y: number; side: Side; weapon: WeaponId; hit: boolean; charge?: boolean }
  | { e: 'loose'; x: number; y: number; side: Side; weapon: WeaponId }
  /** a pot of fire breaks */
  | { e: 'potDown'; x: number; y: number; side: Side }
  | { e: 'arrowDown'; x: number; y: number; a: number; hit: boolean; side: Side }
  | { e: 'explosion'; x: number; y: number; r: number; small?: boolean; air?: boolean }
  | { e: 'death'; x: number; y: number; face: number; side: Side; kind: UnitKind; how: DeathKind; bx: number; by: number }
  | { e: 'hurt'; x: number; y: number; side: Side }
  | { e: 'radio'; from: string; text: string; cmd?: boolean } & RadioTags
  /** A sticky radio line is over (the squad's request was answered or ran out) */
  | { e: 'radioDone'; key: string }
  | { e: 'callout'; x: number; y: number; text: string; col: string }
  | { e: 'sfx'; kind: string; x?: number; y?: number } // a sound id from data/sounds.ts
  | { e: 'banner'; t: string; p: string }
  | { e: 'ping'; x: number; y: number }
  | { e: 'decal'; k: 'crate' | 'supplyPod' | 'pod' | 'wreck' | 'truckwreck' | 'scorch'; x: number; y: number; r?: number; face?: number; side?: Side }
  | { e: 'orderFlash'; x: number; y: number }
  | { e: 'respawn'; squad: string }
  | { e: 'end'; result: 'win' | 'lose' }

export type PowerState = Record<PowerId, number>
/** A squad's request, a marker on the map: it wants power `k` dropped at x,y. `from` is where the squad stood. */
export type Trouble = 'armor' | 'losing' | 'pinned' | 'blind'
export interface SupportRequest { k: string; x: number; y: number; from: Pt; sq: Squad; why: Trouble; t0: number; until: number }
export interface SpecialState { readyAt: number; called: number }
/** A place on the roster: one squad of this kind. start: it is on the field when the mission begins; otherwise it arrives later. */
export interface Slot { id: 'rifles' | string; start: boolean }
export interface RifleState { readyAt: number; called: number }

/** Engineer jobs, marked on the map in the map maker. blowBridge / blowBld: blow it up. gate: open it.
 *  rebuild: put a broken bridge back. mines: clear a minefield. cut / traps: open a gap in barbed wire / tank traps. (x, y) is the middle; r is about how
 *  big it is (for pressing on it); a crossing runs along a river at angle a. */
export type JobKind = 'blowBridge' | 'blowBld' | 'gate' | 'rebuild' | 'mines' | 'cut' | 'traps'
/** A stretch of a fort's wall, or its gate (src/sim/siege.ts). */
export interface Wall { id: number; ob: Obstacle; gate: boolean; own: boolean; hp: number; max: number; down: boolean; downAt?: number; hitAt: number }
export interface Job {
  id: number; k: JobKind; name: string
  x: number; y: number; r: number; a: number
  /** the building, gate or minefield it is (rectangle x, y, w, h or circle r) */
  box?: { x: number; y: number; w: number; h: number }
  /** which of the map's crossings (a bridge) */
  cross?: number
  /** a minefield's mines, until they go off or are cleared */
  mines?: Pt[]
  /** a stretch of barbed wire (cut) or tank traps (traps): its two ends and how thick it is */
  seg?: { a: Pt; b: Pt; w: number }
  /** a flak gun, not a building (blowBld) */
  flak?: boolean
  /** seconds of work done so far (STATS.engineers.work finishes it) */
  work: number
  done: boolean
  /** when it was done */
  doneAt?: number
}

/** How much a radio line matters. act: needs you now (sticks on top in red). news: Command's word.
 *  chat: squads talking, merged and thinned so it can't bury the rest. */
export type RadioTier = 'act' | 'news' | 'chat'
/** key: what kind of line, so repeats merge and sticky lines can be cleared. s: the sector it names.
 *  sticky: an act line that stays until a radioDone with its key (not just for a while).
 *  kind: what it is about, for its sound and icon (most squad lines get theirs from their key). */
/** What a line is about, so it opens with its own little sound and icon: your order taken, contact,
 *  a loss, help arriving, good news. A red 'act' line is its own kind: the alarm. */
export type RadioKind = 'order' | 'contact' | 'loss' | 'arrive' | 'good'
export interface RadioTags { tier?: RadioTier; key?: string; s?: string; sticky?: boolean; kind?: RadioKind }
