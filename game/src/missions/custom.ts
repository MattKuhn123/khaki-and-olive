// Missions made in the map lab: a painted map (rivers, marsh, streets, buildings) plus one of four
// goals, all plain data in MAPS.custom (src/data/maps.ts). One set of rules plays every one of them:
//   hold     take every objective, then hold them all until the last olive wave is beaten
//   escort   get enough trucks down a painted road to its end
//   destroy  blow up every target: blasts chip at them, or khaki men at one with no olive near set a charge
//   survive  keep the khaki base until the clock runs out
// Every goal is lost if olive takes the khaki base.
import { STATS, type UnitKind } from '../data/stats'
import { MAPS, type CustomMap, type CustomWave } from '../data/maps'
import { inPoly } from '../sim/world'
import { segPointDist, type Pt } from '../sim/geom'
import { isCargo, type Sim } from '../sim/sim'
import { sectorName } from '../sim/sectors'
import type { Squad } from '../sim/types'
import { Convoy, polyLen, route } from './convoy'
import { garrisons } from './garrisons'
import type { Chip, MissionDef, ObstacleSpec } from './types'
import { pointShort } from './types'

const GOAL_NAMES = { hold: 'Take & hold', escort: 'Escort the convoy', destroy: 'Destroy the targets', survive: 'Survive' }
export const goalName = (t: CustomMap['goal']['type']) => GOAL_NAMES[t]
const BIOMES = { desert: 'Desert', alpine: 'Alpine', swamp: 'Swamp', urban: 'Town' }
const esc = (s: string) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const NUMS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
const words = (n: number, one: string, many = one + 's') => `${NUMS[n] ?? n} ${n === 1 ? one : many}`
const cap = (t: string) => t[0].toUpperCase() + t.slice(1)
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** The road the convoy drives, if the goal is escort and the road exists. */
export function escortRoad(m: CustomMap): Pt[] | null {
  if (m.goal.type !== 'escort') return null
  const roads = m.lines.filter(l => l.k === 'road')
  const r = roads[m.goal.road]
  return r && r.pts.length >= 2 ? r.pts : null
}
/** The goal actually played: escort with no road to drive falls back to take & hold. */
export const goalOf = (m: CustomMap) => (m.goal.type === 'escort' && !escortRoad(m) ? 'hold' : m.goal.type)

/** Deep water as a chain of water pieces: along every river, and filling every lake, with gaps at
 *  the fords and bridges. */
export function waterPieces(m: CustomMap, only?: number): ObstacleSpec[] {
  const out: ObstacleSpec[] = []
  // a broken bridge leaves the river closed until engineers rebuild it
  const gap = (c: CustomMap['crossings'][number], x: number, y: number, r: number) => Math.hypot(x - c.x, y - c.y) < c.r + r * 0.5
  const open = (x: number, y: number, r: number) => only !== undefined ? !gap(m.crossings[only], x, y, r) : m.crossings.some(c => !c.broken && gap(c, x, y, r))
  const add = (x: number, y: number, r: number) => { if (!open(x, y, r)) out.push({ k: 'water', x: Math.round(x), y: Math.round(y), r: Math.round(r) }) }
  for (const L of m.lines) {
    if (L.k !== 'river') continue
    const R = Math.max(6, L.w / 2), step = Math.max(6, R * 0.7)
    for (let i = 1; i < L.pts.length; i++) {
      const a = L.pts[i - 1], b = L.pts[i], d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(d / step))
      for (let k = i === 1 ? 0 : 1; k <= n; k++) add(a.x + ((b.x - a.x) * k) / n, a.y + ((b.y - a.y) * k) / n, R)
    }
  }
  for (const A of m.areas) {
    if (A.k !== 'water' || A.pts.length < 3) continue
    const xs = A.pts.map(p => p.x), ys = A.pts.map(p => p.y)
    for (let y = Math.min(...ys) + 8; y < Math.max(...ys); y += 20) for (let x = Math.min(...xs) + 8; x < Math.max(...xs); x += 20) if (inPoly({ x, y }, A.pts)) add(x, y, 14)
    for (let i = 0; i < A.pts.length; i++) {
      const a = A.pts[i], b = A.pts[(i + 1) % A.pts.length], d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(d / 12))
      for (let k = 0; k < n; k++) add(a.x + ((b.x - a.x) * k) / n, a.y + ((b.y - a.y) * k) / n, 8)
    }
  }
  return out
}

/** Which way a crossing runs: across the river it sits on (or flat on a lake). */
function crossingAngle(m: CustomMap, c: { x: number; y: number }) {
  let best = 1e9, a = 0
  for (const L of m.lines) if (L.k === 'river') for (let i = 1; i < L.pts.length; i++) {
    const p = L.pts[i - 1], q = L.pts[i], d = segPointDist(p.x, p.y, q.x, q.y, c.x, c.y)
    if (d < best) { best = d; a = Math.atan2(q.y - p.y, q.x - p.x) }
  }
  return a
}

function waveKinds(w: CustomWave): UnitKind[] {
  return [...Array(Math.min(1, w.rifles)).fill('rifle'), ...Array(w.mg).fill('mg'), ...Array(Math.max(0, w.rifles - 1)).fill('rifle'), ...Array(w.bazooka).fill('bazooka')]
}

/** The mission for one map of a list: the game's list is MAPS.custom; the tests pass a frozen one. */
export function customMission(id: string, list: () => CustomMap[] = () => MAPS.custom): MissionDef {
  const M = () => list().find(c => c.id === id)!
  const base = (sim: Sim) => sim.points.find(p => p.base) ?? null
  const objectives = (sim: Sim) => sim.points.filter(p => !p.base)
  const waveGap = (n: number) => { const W = M().waves; return n < W.length ? Math.max(1, W[n].at - W[n - 1].at) : 1e9 }
  const convoyOf = (sim: Sim): Convoy | null => sim.ms.convoy ?? null
  const targetsOf = (sim: Sim): { name: string; x: number; y: number; hp: number; charge: number; dead: boolean; warned: boolean }[] => sim.ms.targets ?? []

  /** Where an olive wave goes: the convoy, a target to guard, or what khaki holds. */
  function aim(sim: Sim, from: Pt): Pt {
    const cv = convoyOf(sim), l = cv?.lead()
    if (l && cv!.why !== 'arrived') return l
    const live = targetsOf(sim).filter(t => !t.dead)
    if (live.length) return live.reduce((a, b) => (Math.hypot(a.x - from.x, a.y - from.y) <= Math.hypot(b.x - from.x, b.y - from.y) ? a : b))
    return sim.waveTarget()
  }
  function launch(sim: Sim) {
    const ms = sim.ms, n = ++ms.wave, w = M().waves[n - 1], E = M().entries
    if (!w) return
    const at = E[w.from] ?? E[0] ?? { x: sim.W / 2, y: 15 }
    const kinds = waveKinds(w), groups: UnitKind[][] = []
    for (let i = 0; i < kinds.length; i += 6) groups.push(kinds.slice(i, i + 6))
    // which way into the map from the entry: away from the nearest edge
    const inX = at.x < 60 ? 1 : at.x > sim.W - 60 ? -1 : 0, inY = inX ? 0 : at.y > sim.H / 2 ? -1 : 1
    groups.forEach((g, gi) => {
      const pts = g.map((_, i) => sim.world.openPoint(at.x + inX * (gi * 40 + (i % 3) * 16) + (inX ? 0 : ((i % 3) - 1) * 18 + (gi % 2 ? 50 : 0)), at.y + inY * (gi * 40 + Math.floor(i / 3) * 16) + (inY ? 0 : ((i % 3) - 1) * 18)))
      const sq = sim.makeSquad('olive', 'olive', `Olive wave ${n}`, 'X', pts, g, { ai: 'assault' })
      ms.waveSquads.push(sq); const tp = aim(sim, at); sim.issue(sq, 'attack', tp.x, tp.y, true)
    })
    for (let k = 0; k < w.tanks; k++) {
      const sq = sim.makeSquad('olive', 'olive', `Olive armor ${n}`, 'X', [sim.world.openPoint(at.x + inX * (30 + k * 50), at.y + inY * (30 + k * 50) + (inY ? 0 : k * 40))], ['tank'], { ai: 'assault' })
      ms.waveSquads.push(sq); const tp = aim(sim, at); sim.issue(sq, 'attack', tp.x, tp.y, true)
    }
    sim.addCp(STATS.commandPoints.perWave)
    const extras = [w.tanks ? words(w.tanks, 'tank') : '', w.mg ? 'machine guns' : '', w.bazooka ? 'bazookas' : ''].filter(Boolean)
    sim.alert('CMD', `Contact at ${sectorName(sim.sectorOf(at))}! Here they come${extras.length ? ', with ' + extras.join(', ') : ''}!`, 'wave')
    if (n === 1) sim.banner('Olive is coming', `The first wave is coming in at ${sectorName(sim.sectorOf(at))}.`)
    else if (w.tanks && !M().waves.slice(0, n - 1).some(q => q.tanks)) sim.banner('Olive armor', 'Tanks are coming. Get bazookas up front.')
  }
  const wavesOver = (sim: Sim) => sim.ms.wave >= M().waves.length && (sim.ms.waveSquads as Squad[]).every(sq => sim.aliveOf(sq).length === 0)

  function blowTarget(sim: Sim, t: ReturnType<typeof targetsOf>[number]) {
    if (t.dead) return
    t.dead = true; t.hp = 0
    sim.emit({ e: 'explosion', x: t.x, y: t.y, r: 60 })
    sim.callout(t.x, t.y, `${t.name.toUpperCase()} DESTROYED`, '#e6d39e')
    const left = targetsOf(sim).filter(q => !q.dead).length
    sim.radio('CMD', left ? `${t.name} is burning! ${cap(words(left, 'target'))} left.` : `${t.name} is burning! That was the last one!`)
  }
  function targetsTick(sim: Sim, dt: number) {
    const C = STATS.targets
    for (const t of targetsOf(sim)) {
      if (t.dead) continue
      const men = sim.units.some(u => u.alive && u.side === 'khaki' && !u.armored && !isCargo(u) && Math.hypot(u.x - t.x, u.y - t.y) < C.reach)
      const guard = sim.units.some(u => u.alive && u.side === 'olive' && Math.hypot(u.x - t.x, u.y - t.y) < C.guard)
      if (men && !guard) {
        t.charge += dt
        if (!t.warned) { t.warned = true; sim.alert('CMD', `Charges on the ${t.name}! Keep olive off them for ${C.charge} seconds!`, 'charges') }
        if (t.charge >= C.charge) blowTarget(sim, t)
      } else t.charge = Math.max(0, t.charge - dt * 0.5)
      if (!men) t.warned = false
    }
  }

  return {
    id,
    /** Mission 3 on, in the order of the list in src/data/maps.ts. */
    get number() { return 3 + list().findIndex(c => c.id === id) },
    get name() { return M().name }, get sub() { return M().sub }, get biome() { return BIOMES[M().biome] },
    get pitch() { return esc(M().briefing.pitch) },
    get size() { return M().size }, get mapSeed() { return 3000 + this.number },
    get sectors() { return M().sectors },
    get obstacles() { return [...waterPieces(M()), ...M().obstacles] },
    /** the river under a bridge, once engineers blow it */
    crossingWater(i) { return waterPieces(M(), i) },
    get points() { return M().points },
    get anchors() { return M().anchors },
    get terrain() {
      const m = M()
      return {
        biome: m.biome, seed: 3000 + list().indexOf(m), wadis: [], tracks: [],
        tape: { ...m.tape, label: goalOf(m) === 'escort' ? 'KHAKI START · CONVOY' : 'KHAKI START · COMMAND POST' },
        paint: { lines: m.lines, areas: m.areas, crossings: m.crossings.map(c => ({ ...c, a: crossingAngle(m, c) })) },
      }
    },
    get music() { return M().biome === 'alpine' ? 'theme2' as const : 'theme1' as const },
    get snow() { return M().biome === 'alpine' },
    get marsh() { const m = M(); return { areas: m.areas.filter(a => a.k === 'marsh').map(a => a.pts), fords: m.crossings.filter(c => c.k === 'ford') } },
    get phoneCamera() { const m = M(); return m.anchors.rally ?? { x: m.size.w / 2, y: m.size.h / 2 } },
    get powers() { return M().powers },
    get standardPowers() { return M().standardPowers },
    get specials() { return M().specials },
    get medals() { return M().medals },
  get tier() { return M().tier },
    get ribbons() { return ['buster', 'rain', ...(M().points.some(p => !p.base) ? ['biggun'] : []), 'grunt'] },
    briefing: {
      get short() { const m = M(); return `<h2>${esc(m.name)}</h2><p>${esc(m.briefing.pitch)}</p>` },
      get tip() { return M().briefing.tip },
      get intro() { const m = M(); return `<h2>${esc(m.name)}</h2><p>${esc(m.briefing.intro || m.briefing.pitch)}</p>` },
      get rules() {
        const m = M(), g = goalOf(m), out: string[] = []
        if (g === 'hold') out.push(`Take ${words(m.points.filter(p => !p.base).length, 'objective')}, then hold them until ${words(m.waves.length, 'olive wave')} ${m.waves.length === 1 ? 'is' : 'are'} beaten.`)
        if (g === 'escort') out.push(`Get at least ${words(m.goal.need, 'truck')} of ${m.goal.trucks} to the end of the road. They only roll with a squad beside them and no olive in sight. Hold your finger on a truck to escort it.`)
        if (g === 'destroy') out.push(`Blow up ${words(m.goal.targets.length, 'target')}: shell them, or get men onto one with no olive close by and they set a charge (${STATS.targets.charge} seconds).`)
        if (g === 'survive') out.push(`Hold out for ${mmss(m.goal.survive)}.`)
        if (m.points.some(p => p.base)) out.push('If olive takes your start area, you lose.')
        out.push('Your riflemen never run out. Specials come from a small pool: fall back to save them for later.')
        if (m.lines.some(l => l.k === 'river') || m.areas.some(a => a.k === 'water')) out.push('Deep water stops everyone. Cross at the fords and bridges. Wading a ford is slow.')
        if (m.areas.some(a => a.k === 'marsh')) out.push('Marsh bogs men down and nearly stops tanks. Roads across it are fine.')
        const blows = m.crossings.some(c => c.k === 'bridge' && c.blow) || m.obstacles.some(o => o.k === 'bld' && o.blow)
        const fixes = m.crossings.some(c => c.k === 'bridge' && c.broken) || m.obstacles.some(o => o.k === 'gate')
        if (blows || fixes || m.obstacles.some(o => o.k === 'mines')) out.push(`Engineers can ${[blows ? 'blow up marked bridges and buildings' : '', m.obstacles.some(o => o.k === 'gate') ? 'open gates' : '', m.crossings.some(c => c.k === 'bridge' && c.broken) ? 'rebuild broken bridges' : '', m.obstacles.some(o => o.k === 'mines') ? 'clear minefields' : ''].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' and $1')}: pick them, then hold on it (right-click on a laptop). They only carry pistols.`)
        if (m.obstacles.some(o => o.k === 'mines')) out.push('Minefields blow up anyone who walks in, either side.')
        if (m.obstacles.some(o => o.k === 'pill')) out.push('Olive pillboxes: the gun in the slit tells you what to send. A tank for a machine gun; pin bazookas with MGs and rush them. Flamers burn out either.')
        if (m.obstacles.some(o => o.k === 'flak')) out.push('Olive flak: planes, drops and gunships inside its red circle may be shot down. Artillery still works. Shell it, or kill the crew.')
        if (m.obstacles.some(o => o.k === 'bld' && o.enter)) out.push('Some buildings can be entered: men inside are hard to hit and shoot out of the windows. Flamers and tank shells clear them out.')
        if (m.biome === 'alpine') out.push('Deep snow slows everyone off the roads.')
        return out
      },
    },
    setup(sim) {
      const m = M(), ms = sim.ms, S = sim.script, g = goalOf(m)
      ms.wave = 0; ms.waveSquads = []
      const roads = m.lines.filter(l => l.k === 'road')
      for (const r of roads) sim.world.paveRoads([r.pts], r.w / 2 + 4)
      if (m.biome === 'alpine') sim.world.offRoadCost = STATS.snow.pathCost
      garrisons(sim, m.garrisons)
      if (g === 'escort') {
        const R = escortRoad(m)!, end = R[R.length - 1]
        const dest = objectives(sim).sort((a, b) => Math.hypot(a.x - end.x, a.y - end.y) - Math.hypot(b.x - end.x, b.y - end.y))[0]
        const n = Math.max(1, m.goal.trucks), park = Array.from({ length: n }, (_, i) => ({ x: end.x - 20 + (i % 2) * 40, y: end.y - 16 + Math.floor(i / 2) * 32 }))
        ms.convoy = new Convoy(sim, route(R), n, dest?.id ?? '', park, Math.min(40, polyLen(R) / 4))
        S.every(12, () => {
          const l = convoyOf(sim)?.lead(); if (!l) return
          for (const sq of ms.waveSquads as Squad[]) { const al = sim.aliveOf(sq); if (al.length && Math.hypot(al[0].x - l.x, al[0].y - l.y) > 260) sim.issue(sq, 'attack', l.x, l.y, true) }
        })
      }
      if (g === 'destroy') ms.targets = m.goal.targets.map(t => ({ ...t, hp: STATS.targets.hp, charge: 0, dead: false, warned: false }))
      if (m.waves.length) S.every(waveGap, launch, { from: m.waves[0].at, until: () => ms.wave >= M().waves.length || (g === 'escort' && convoyOf(sim)?.why === 'arrived'), name: 'wave' })
      sim.radio('CMD', g === 'hold' ? 'Troops, this is Command. Take the objectives and dig in. Move!' : g === 'escort' ? 'Troops, this is Command. Convoy is ready. Get a squad on that road!' : g === 'destroy' ? 'Troops, this is Command. Find the targets and blow them. Move!' : `Mission start. Hold out for ${mmss(m.goal.survive)}.`)
    },
    tick(sim, dt) {
      const cv = convoyOf(sim); if (cv) { cv.tick(dt); cv.settle() }
      if (sim.ms.targets) targetsTick(sim, dt)
    },
    checkEnd(sim) {
      const m = M(), g = goalOf(m), b = base(sim)
      if (b && b.owner === 'olive') return 'lose'
      const quiet = (pts: Pt[]) => !sim.units.some(s => s.alive && s.side === 'olive' && pts.some(p => Math.hypot(s.x - p.x, s.y - p.y) < 230))
      if (g === 'hold') {
        const obj = objectives(sim)
        if (obj.every(p => p.owner === 'khaki') && wavesOver(sim) && quiet(obj)) return 'win'
      } else if (g === 'escort') {
        const cv = convoyOf(sim)!, alive = cv.alive().length, need = Math.min(m.goal.need, m.goal.trucks), arrived = cv.arrived()
        if (alive < need) return 'lose'
        const R = escortRoad(m)!
        if (arrived >= need && arrived === alive && quiet([R[R.length - 1]])) return 'win'
      } else if (g === 'destroy') {
        if (targetsOf(sim).every(t => t.dead)) return 'win'
      } else if (sim.t >= m.goal.survive) return 'win'
      return null
    },
    extraPosts(sim) {
      const l = convoyOf(sim)?.lead()
      return l && convoyOf(sim)!.why !== 'arrived' ? [{ id: 'convoy', name: 'convoy', x: l.x, y: l.y + 22 }] : []
    },
    onBlast(sim, x, y, r, dmg) {
      for (const t of targetsOf(sim)) {
        if (t.dead) continue
        const d = Math.hypot(x - t.x, y - t.y)
        if (d >= r + 20) continue
        t.hp -= dmg * (1 - d / (r + 30)) + 10
        if (t.hp <= 0) blowTarget(sim, t)
      }
    },
    onCargoLost(sim) {
      const m = M(), left = convoyOf(sim)!.alive().length
      sim.radio('CMD', left >= m.goal.need ? `Truck down! ${left} left. We need ${m.goal.need}!` : 'Another truck gone. The convoy is finished.')
    },
    sectorSpots(sim) { return targetsOf(sim).filter(t => !t.dead) },
    targets(sim) { return targetsOf(sim).map(t => ({ name: t.name, x: t.x, y: t.y, hp: t.hp, maxHp: STATS.targets.hp, charge: t.charge / STATS.targets.charge, dead: t.dead })) },
    hud(sim): Chip[] {
      const m = M(), g = goalOf(m), chips: Chip[] = []
      for (const p of sim.points) {
        const contested = p.k > 0 && p.o > 0
        if (p.base && !contested && p.owner === 'khaki') continue
        chips.push({ text: `${p.name}: ${contested ? 'contested' : p.owner}`, short: pointShort(p.name.length <= 10 ? p.name : p.name.split(' ').at(-1)!, p.owner, contested), own: contested || (p.base && p.owner !== 'khaki') ? 'alert' : p.owner === 'neutral' ? '' : p.owner })
      }
      if (g === 'escort') {
        const cv = convoyOf(sim)!, al = cv.alive().length, ar = cv.arrived()
        chips.push({ text: `Trucks: ${al}/${m.goal.trucks}${ar ? ` · ${ar} in` : ''}`, short: `Trucks ${al}${ar ? ` (${ar} in)` : ''}`, own: al <= m.goal.need ? 'alert' : 'khaki' })
      }
      if (g === 'destroy') { const T = targetsOf(sim), left = T.filter(t => !t.dead).length; chips.push({ text: `Targets left: ${left}/${T.length}`, short: `Targets ${left}`, own: left ? 'olive' : 'khaki' }) }
      if (g === 'survive') { const left = Math.max(0, m.goal.survive - sim.t); chips.push({ text: `Hold out: ${mmss(left)}`, short: `Hold ${mmss(left)}`, own: left < 30 ? 'khaki' : '' }) }
      if (m.waves.length && g !== 'survive') {
        if (sim.ms.wave >= m.waves.length) chips.push({ text: 'All waves in', short: 'Waves in', own: '' })
        else { const nx = Math.max(0, Math.ceil(sim.script.nextAt('wave') - sim.t)); chips.push({ text: `Wave ${sim.ms.wave + 1} of ${m.waves.length} in ${nx}s`, short: `Wave ${sim.ms.wave + 1} in ${nx}s`, own: nx <= 10 ? 'alert' : '' }) }
      }
      return chips
    },
    endText(sim, result) {
      const m = M(), g = goalOf(m)
      if (result === 'win') return {
        title: g === 'hold' ? 'Ground held' : g === 'escort' ? 'Convoy delivered' : g === 'destroy' ? 'Targets destroyed' : 'Held out',
        text: g === 'escort' ? `${convoyOf(sim)!.arrived()} of ${m.goal.trucks} trucks made it.` : g === 'destroy' ? 'Every target is scrap.' : g === 'survive' ? `You kept the start area for ${mmss(m.goal.survive)}.` : 'Every objective is khaki and the waves are melted.',
      }
      const b = base(sim)
      if (b && b.owner === 'olive') return { title: 'Overrun', text: 'Olive took your start area. Keep a squad home when the waves come.' }
      return { title: 'Convoy lost', text: 'Too many trucks burned. Keep a squad ahead of the convoy and clear the road before it rolls.' }
    },
  }
}
