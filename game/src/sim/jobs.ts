// Engineer jobs: things on the map that the map maker marked for engineers. Pick engineers and hold on
// one: they walk over, kneel and work on it for STATS.engineers.work seconds, then it's done.
//   blowBridge  a bridge marked "engineers can blow it up": everything on it is wrecked, the river closes
//   blowBld     a building marked the same: it goes up with whoever is inside, leaving rubble
//   gate        a gate or roadblock: it opens, and the road behind it with it
//   rebuild     a bridge that starts broken: it goes back up, and the river can be crossed there
//   mines       a minefield: the mines are lifted, and the ground is safe again
//   cut         a stretch of barbed wire: cut, it leaves a gap men can get through (tanks and trucks
//               flatten a stretch just by driving over it, see wireTick)
//   traps       a stretch of tank traps: blown, it leaves a gap tanks and trucks can get through
// Minefields are deadly until then: anyone, either side, who walks onto a mine sets it off.
import { rowOf, STATS } from '../data/stats'
import { mulberry32, segPointDist, type Pt } from './geom'
import type { Sim } from './sim'
import type { Job, JobKind, Squad, Unit } from './types'
import type { Obstacle } from './world'
import { wreckFlak } from './emplacements'
import { trapStretches, wireStretches } from './wire'

/** A bridge's two ends: this far from its middle, across the river. */
export const BRIDGE_END = 47
const NAMES: Record<JobKind, string> = { blowBridge: 'bridge', blowBld: 'building', gate: 'gate', rebuild: 'broken bridge', mines: 'minefield', cut: 'wire', traps: 'tank traps' }
const obOf = new WeakMap<Job, Obstacle | Obstacle[]>()

export const isEngineer = (u: Unit) => !!rowOf(u.kind).engineer
export const hasEngineers = (sq: Squad) => sq.members.some(m => m.alive && isEngineer(m))
const mid = (l: Pt[]) => ({ x: l.reduce((a, p) => a + p.x, 0) / l.length, y: l.reduce((a, p) => a + p.y, 0) / l.length })

/** Every job on the map: from its obstacles (gates, minefields, buildings marked to blow) and its bridges. */
export function buildJobs(sim: Sim): Job[] {
  const jobs: Job[] = []
  const add = (j: Omit<Job, 'id' | 'name' | 'work' | 'done'>, o?: Obstacle | Obstacle[]) => { const job: Job = { ...j, id: jobs.length + 1, name: NAMES[j.k], work: 0, done: false }; if (o) obOf.set(job, o); jobs.push(job) }
  for (const o of sim.world.ob) {
    if (o.k === 'gate' || (o.k === 'bld' && o.blow)) add({ k: o.k === 'gate' ? 'gate' : 'blowBld', x: o.x + o.w / 2, y: o.y + o.h / 2, r: Math.max(o.w, o.h) / 2, a: 0, box: { x: o.x, y: o.y, w: o.w, h: o.h } }, o)
    else if (o.k === 'post' && o.post === 'aa') { add({ k: 'blowBld', x: o.x, y: o.y, r: o.r, a: 0, box: { x: o.x - o.r, y: o.y - o.r, w: o.r * 2, h: o.r * 2 }, flak: true }, o); jobs[jobs.length - 1].name = 'flak gun' }
    else if (o.k === 'mines') add({ k: 'mines', x: o.x, y: o.y, r: o.r, a: 0, mines: layMines(o) }, o)
  }
  // barbed wire: one job for every stretch
  const wire = sim.world.wireOb
  if (wire.length) wireStretches(sim.mission.terrain.paint?.lines ?? []).forEach((st, ch) => {
    const mx = (st.a.x + st.b.x) / 2, my = (st.a.y + st.b.y) / 2
    add({ k: 'cut', x: mx, y: my, r: Math.hypot(st.b.x - st.a.x, st.b.y - st.a.y) / 2, a: Math.atan2(st.b.y - st.a.y, st.b.x - st.a.x), seg: st }, wire.filter(o => o.ch === ch))
  })
  // tank traps: the same, one job for every stretch
  const traps = sim.world.trapOb
  if (traps.length) trapStretches(sim.mission.terrain.paint?.lines ?? []).forEach((st, ch) => {
    const mx = (st.a.x + st.b.x) / 2, my = (st.a.y + st.b.y) / 2
    add({ k: 'traps', x: mx, y: my, r: Math.hypot(st.b.x - st.a.x, st.b.y - st.a.y) / 2, a: Math.atan2(st.b.y - st.a.y, st.b.x - st.a.x), seg: st }, traps.filter(o => o.ch === ch))
  })
  ;(sim.mission.terrain.paint?.crossings ?? []).forEach((c, i) => {
    if (c.k === 'bridge' && (c.blow || c.broken)) add({ k: c.broken ? 'rebuild' : 'blowBridge', x: c.x, y: c.y, r: c.r, a: c.a, cross: i })
  })
  return jobs
}
/** A minefield's mines: STATS.mines.per for every 10,000 square px (or the map's own count), spread at random (the same every game). */
function layMines(o: Obstacle): Pt[] {
  const M = STATS.mines, rng = mulberry32(Math.round(o.x * 13 + o.y * 7 + o.r * 3)), n = o.n ?? Math.max(M.min, Math.round((Math.PI * o.r * o.r / 10000) * M.per))
  return Array.from({ length: n }, () => { const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * Math.max(4, o.r - 6); return { x: o.x + Math.cos(a) * d, y: o.y + Math.sin(a) * d } })
}

/** How far p is from where an engineer can work on the job (0 = right at it). */
export function jobDist(job: Job, p: Pt) {
  if (job.seg) { const g = job.seg; return Math.max(0, segPointDist(g.a.x, g.a.y, g.b.x, g.b.y, p.x, p.y) - g.w / 2) }
  if (job.box) { const b = job.box; return Math.hypot(Math.max(b.x - p.x, 0, p.x - b.x - b.w), Math.max(b.y - p.y, 0, p.y - b.y - b.h)) }
  const d = Math.hypot(p.x - job.x, p.y - job.y)
  return job.k === 'mines' ? Math.max(0, d - job.r) : Math.max(0, d - BRIDGE_END)
}
/** The job under a press at p (within `pad` px of it), if any is left to do. */
export function jobAt(sim: Sim, p: Pt, pad = 16): Job | null {
  let best: Job | null = null, bd = pad
  for (const j of sim.jobs) {
    if (j.done) continue
    const d = j.box || j.seg || j.k === 'mines' ? jobDist(j, p) : Math.max(0, Math.hypot(p.x - j.x, p.y - j.y) - Math.max(j.r, 30))
    if (d <= bd) { bd = d; best = j }
  }
  return best
}
/** Where the crew goes to work: the open spot by the job nearest to them (the near bank, the near side of a gate). */
export function jobSpot(sim: Sim, job: Job, from: Pt): Pt {
  const cands: Pt[] = []
  if (job.seg) {
    // either side of the wire (or tank traps), by the middle of the stretch
    const g = job.seg, nx = -Math.sin(job.a), ny = Math.cos(job.a), o = g.w / 2 + 12
    for (const s of [-1, 1]) for (const t of [0.5, 0.25, 0.75]) cands.push({ x: g.a.x + (g.b.x - g.a.x) * t + nx * o * s, y: g.a.y + (g.b.y - g.a.y) * t + ny * o * s })
  } else if (job.box) {
    const b = job.box, o = 13
    for (const t of [0.25, 0.5, 0.75]) cands.push({ x: b.x + b.w * t, y: b.y - o }, { x: b.x + b.w * t, y: b.y + b.h + o }, { x: b.x - o, y: b.y + b.h * t }, { x: b.x + b.w + o, y: b.y + b.h * t })
  } else if (job.k === 'mines') {
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; cands.push({ x: job.x + Math.cos(a) * (job.r + 14), y: job.y + Math.sin(a) * (job.r + 14) }) }
  } else {
    const ax = Math.cos(job.a + Math.PI / 2), ay = Math.sin(job.a + Math.PI / 2)
    for (const s of [-1, 1]) for (const d of [BRIDGE_END, BRIDGE_END + 12]) cands.push({ x: job.x + ax * d * s, y: job.y + ay * d * s })
  }
  const ok = cands.filter(p => p.x > 8 && p.y > 8 && p.x < sim.W - 8 && p.y < sim.H - 8 && !sim.world.pointBlocked(p.x, p.y))
  const list = ok.length ? ok : cands
  const best = list.reduce((a, b) => (Math.hypot(b.x - from.x, b.y - from.y) < Math.hypot(a.x - from.x, a.y - from.y) ? b : a))
  return sim.world.openPoint(best.x, best.y)
}

const ORDER_LINE: Record<JobKind, string> = {
  blowBridge: 'Moving to wire the bridge!', blowBld: 'Moving to rig that building!', gate: 'On our way to the gate!',
  rebuild: 'Moving to fix the bridge!', mines: 'Moving to sweep the minefield!', cut: 'Moving up to cut the wire!',
  traps: 'Moving up to blow the tank traps!',
}
const START_LINE: Record<JobKind, string> = {
  blowBridge: 'Charges going on the bridge. Keep them off us!', blowBld: 'Rigging the building. Cover us!', gate: 'Working the gate. Cover us!',
  rebuild: 'Hammering the bridge back together. Cover us!', mines: 'Sweeping for mines. Nobody walk in here!', cut: 'Cutting the wire. Cover us!',
  traps: 'Charges on the tank traps. Cover us!',
}
const DONE_LINE: Record<JobKind, [string, string]> = {
  blowBridge: ['BRIDGE BLOWN', 'Fire in the hole! The bridge is gone.'], blowBld: ['BUILDING DOWN', 'Fire in the hole! That building is rubble.'],
  gate: ['GATE OPEN', 'Gate is open. Road is clear!'], rebuild: ['BRIDGE UP', 'Bridge is up. You can cross!'], mines: ['MINES CLEARED', 'Minefield is clear. Safe to walk!'],
  cut: ['WIRE CUT', 'Wire is cut. Go, go, go!'],
  traps: ['TRAPS BLOWN', 'Fire in the hole! Tank traps are down. Armor can roll.'],
}

/** Send a squad's engineers to a job. Everyone in the squad goes; only the engineers work. */
export function orderJob(sim: Sim, sq: Squad, job: Job, quiet = false): boolean {
  const al = sim.aliveOf(sq)
  if (job.done || !al.length || !hasEngineers(sq)) return false
  const sp = jobSpot(sim, job, mid(al))
  sim.issue(sq, 'move', sp.x, sp.y, true, null, { sector: null })
  sq.order.job = job.id
  // the crew forms up tight on the spot (a plain move would spread them out into cover)
  al.forEach((m, i) => {
    const p = sim.world.openPoint(sp.x + ((i % 3) - 1) * 11, sp.y + Math.floor(i / 3) * 11)
    m.path = sim.world.findPath(m.x, m.y, p.x, p.y, 'aggressive', m.armored, m.side); m.pi = 0; m.spot = p; m.post = p
  })
  if (!quiet && sq.side === 'khaki') { sim.emit({ e: 'radio', from: sq.name, text: ORDER_LINE[job.k], cmd: true }); sim.emit({ e: 'orderFlash', x: job.x, y: job.y }) }
  return true
}

/** Every tick: mines go off under whoever steps on them; engineers at their job work on it. */
export function jobsTick(sim: Sim, dt: number) {
  const E = STATS.engineers
  if (sim.world.wireOb.length) wireTick(sim)
  for (const job of sim.jobs) {
    if (job.done) continue
    if (job.mines) { minesTick(sim, job); if (job.done) continue }
    const crew = sim.units.filter(u => u.alive && u.side === 'khaki' && u.squad.order.job === job.id && isEngineer(u) && !u.path && u.supp < STATS.pinnedAt && jobDist(job, u) < E.reach)
    if (!crew.length) continue
    if (job.work === 0) sim.radio(crew[0].squad.name, START_LINE[job.k], { kind: 'order' })
    job.work += dt * (1 + E.helper * (crew.length - 1))
    for (const m of crew) { m.workAt = sim.t; if (!m.target) m.face = Math.atan2(job.y - m.y, job.x - m.x) }
    if (job.work >= E.work) finishJob(sim, job)
  }
}

function minesTick(sim: Sim, job: Job) {
  const M = STATS.mines, mines = job.mines!, R = job.r + M.trigger
  for (const u of sim.units) {
    if (!u.alive || Math.abs(u.x - job.x) > R || Math.abs(u.y - job.y) > R) continue
    for (let i = 0; i < mines.length; i++) {
      const p = mines[i]
      if (Math.hypot(u.x - p.x, u.y - p.y) >= M.trigger + (u.armored ? 8 : 0)) continue
      mines.splice(i, 1)
      sim.explode(p.x, p.y, M.radius, M.damage, null, 0.6)
      sim.emit({ e: 'decal', k: 'scorch', x: p.x, y: p.y, r: 18 })
      if (u.side === 'khaki') sim.callout(p.x, p.y - 12, 'MINE!', '#e27a3b')
      break
    }
  }
  if (!mines.length) finishJob(sim, job, true)
}

/** The job is done: the map changes for good. */
export function finishJob(sim: Sim, job: Job, quiet = false) {
  if (job.done) return
  job.done = true; job.doneAt = sim.t
  const W = sim.world, E = STATS.engineers, got = obOf.get(job), obs = !got ? [] : Array.isArray(got) ? got : [got], ob = obs[0]
  if (job.k === 'gate' || job.k === 'mines' || job.k === 'cut' || job.k === 'traps') { W.removeObstacles(obs); if (job.mines) job.mines = [] }
  if (job.k === 'traps') { sim.emit({ e: 'decal', k: 'scorch', x: job.x, y: job.y, r: job.r * 0.8 }); sim.emit({ e: 'explosion', x: job.x, y: job.y, r: 22, small: true }) }
  if (job.k === 'blowBld') {
    const b = job.box!
    if (ob) W.removeObstacles([ob])
    if (job.flak) { const f = sim.flaks.find(q => q.x === job.x && q.y === job.y); if (f) wreckFlak(sim, f) }
    sim.explode(job.x, job.y, Math.max(b.w, b.h) / 2 + E.blast, E.blastDamage, null, 0.5, 'khaki')
    sim.emit({ e: 'decal', k: 'scorch', x: job.x, y: job.y, r: Math.max(b.w, b.h) * 0.7 })
  }
  if (job.k === 'blowBridge') {
    // everything on the deck goes down with it
    const ux = Math.cos(job.a), uy = Math.sin(job.a)
    for (const u of sim.units) {
      if (!u.alive) continue
      const dx = u.x - job.x, dy = u.y - job.y, along = dx * ux + dy * uy, across = -dx * uy + dy * ux
      if (Math.abs(along) < job.r + 4 && Math.abs(across) < BRIDGE_END - 6) sim.kill(u, 'burst')
    }
    sim.explode(job.x, job.y, 46, 140, null, 0.5, 'khaki')
    W.addObstacles(sim.mission.crossingWater?.(job.cross!) ?? [])
    sim.mission.onCrossingDown?.(sim, job.cross!)
  }
  if (job.k === 'rebuild') {
    const wet = W.ob.filter(o => (o.k === 'water' || o.k === 'gorge') && Math.hypot(o.x - job.x, o.y - job.y) < job.r + o.r * 0.5)
    W.removeObstacles(wet)
  }
  // anyone whose route ran through here picks a new one
  // (a gap in the wire: every man still on his way looks again, since men held up at the wire had no way through;
  //  a gap in the tank traps: every tank the same)
  for (const u of sim.units) if (u.alive && u.path && u.spot && ((job.k === 'cut' && !u.armored) || (job.k === 'traps' && u.armored) || u.path.some(p => Math.hypot(p.x - job.x, p.y - job.y) < job.r + 90))) { u.path = W.findPath(u.x, u.y, u.spot.x, u.spot.y, u.squad.order.stance, u.armored, u.side); u.pi = 0 }
  if (!quiet && !job.flak) { const [c, line] = DONE_LINE[job.k]; sim.callout(job.x, job.y - job.r - 10, c, '#e6d39e'); if (!job.k.startsWith('blow')) sim.emit({ e: 'sfx', kind: job.k === 'cut' ? 'spark' : 'grenade', x: job.x, y: job.y })
    const crew = sim.squads.find(q => q.order.job === job.id && sim.aliveOf(q).length)
    sim.radio(crew?.name ?? 'Engineers', line, { kind: 'good' }) }
  // the crew takes cover where it stands
  for (const sq of sim.squads) if (sq.order.job === job.id && sim.aliveOf(sq).length) { const c = mid(sim.aliveOf(sq)); sim.issue(sq, 'defend', c.x, c.y, true, null, { sector: null }) }
}
/** Tanks and trucks flatten the barbed wire they drive over: that stretch is gone, a gap men can follow through. */
function wireTick(sim: Sim) {
  const pad = STATS.wire.crush
  for (const u of sim.units) {
    if (!u.alive || !(u.armored || u.squad.role === 'convoy')) continue
    for (const job of sim.jobs) {
      if (job.done || job.k !== 'cut' || Math.abs(u.x - job.x) > job.r + 40 || Math.abs(u.y - job.y) > job.r + 40) continue
      if (jobDist(job, u) > 12 + pad) continue
      finishJob(sim, job, true)
      sim.emit({ e: 'sfx', kind: 'spark', x: job.x, y: job.y })
      if (u.side === 'khaki') sim.callout(job.x, job.y - 16, 'WIRE DOWN', '#e6d39e')
    }
  }
}
/** Mines still in the ground, for the renderer and tests. */
export const minesLeft = (job: Job) => job.mines?.length ?? 0
