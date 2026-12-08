// Operation Frostbite: escort four supply trucks up a snowy pass to the hilltop outpost.
// At least two must arrive. Olive ambushes the road from the ridges, sends ski troops
// over the hills, tries to blow the bridge, and late on sends a tank down the outpost road.
import { STATS, type UnitKind } from '../data/stats'
import { segPointDist, type Pt } from '../sim/geom'
import { isCargo, type Sim } from '../sim/sim'
import type { Squad } from '../sim/types'
import { Convoy, polyLen, route } from './convoy'
import { sectorName } from '../sim/sectors'
import { MAPS, type FrostMap } from '../data/maps'
import { garrisons } from './garrisons'
import type { Chip, MissionDef, ObstacleSpec } from './types'
import { pointShort } from './types'

const W = 1500, H = 950
// The ravine runs NNE across the map. One bridge on the main road, a frozen ford far to the north.
const rx = (y: number) => 548 + ((960 - y) / 970) * 490 + 22 * Math.sin(y / 110)
export const BRIDGE = { x: rx(530), y: 530, w: { x: 698, y: 507 }, e: { x: 788, y: 553 } }
export const FORD = { x: rx(150), y: 150 }
const P = (a: number[][]): Pt[] => a.map(([x, y]) => ({ x, y }))
export const ROAD = P([[70, 940], [200, 890], [330, 840], [450, 770], [540, 690], [610, 600], [660, 535], [698, 507], [788, 553], [870, 540], [960, 480], [1050, 410], [1140, 330], [1230, 250], [1290, 190], [1322, 160]])
/** The long way round by the ford, if the bridge goes. It shares the road's first 8 points. */
export const TRACK = ROAD.slice(0, 8).concat(P([[660, 430], [700, 330], [790, 250], [880, 190], [940, 160], [1015, 150], [1100, 170], [1200, 175], [1270, 165], [1322, 160]]))
const SHARED = polyLen(ROAD.slice(0, 8))            // road distance to the west end of the bridge
const DECK = Math.hypot(BRIDGE.e.x - BRIDGE.w.x, BRIDGE.e.y - BRIDGE.w.y)
export const OUTPOST = { x: 1330, y: 140 }
export const CONVOY_N = 4, CONVOY_NEED = 2
const PARK = P([[1300, 120], [1340, 120], [1300, 152], [1340, 152]])

/** Where Frostbite reads its ground plan from: MAPS.frost in the game, a frozen copy in the tests. */
type Plan = () => FrostMap

/** The ravine as a chain of gorge pieces, open at the bridge and the ford, then everything from
 *  src/data/maps.ts (outpost, ambush ridges, pines and boulders). */
function buildMap(M: Plan): ObstacleSpec[] {
  const ob: ObstacleSpec[] = []
  for (let y = -10; y < 975; y += 22) {
    const x = rx(y)
    if (Math.hypot(x - BRIDGE.x, y - BRIDGE.y) < 40 || Math.hypot(x - FORD.x, y - FORD.y) < 52) continue
    ob.push({ k: 'gorge', x, y, r: 26 })
  }
  return ob.concat(M().obstacles)
}

// Ski troops: one squad at each time in the ski table (src/data/maps.ts), from the east ridge,
// the north ridge or the west slope. Some bring bazookas that go for the trucks.
const skiGap = (M: Plan) => (n: number) => { const T = M().ski; return n < T.length ? Math.max(1, T[n].at - T[n - 1].at) : 1e9 }

function convoyOf(sim: Sim): Convoy { return sim.ms.convoy }

function hunt(sim: Sim, sq: Squad) { const l = convoyOf(sim).lead(); if (l) sim.issue(sq, 'attack', l.x, l.y, true) }

const skiWave = (M: Plan) => (sim: Sim) => {
  const ms = sim.ms, cv = convoyOf(sim), lead = cv.lead()
  if (!lead || cv.why === 'arrived') return
  const n = ++ms.wave, w = M().ski[n - 1], side = w.from === 'east' ? 0 : w.from === 'north' ? 1 : 2
  const base = side === 0 ? { x: W - 15, y: sim.R(250, 750) } : side === 1 ? { x: sim.R(350, 1150), y: 15 } : { x: 15, y: sim.R(250, 650) }
  const kinds: UnitKind[] = [...Array(Math.min(1, w.rifles)).fill('rifle'), ...Array(w.mg).fill('mg'), ...Array(Math.max(0, w.rifles - 1)).fill('rifle'), ...Array(w.bazooka).fill('bazooka')]
  if (!kinds.length) return
  const pts = kinds.map((_, i) => sim.world.openPoint(base.x + (side === 0 ? -(i % 3) * 16 : (i % 5) * 16), base.y + (side === 1 ? (i % 3) * 14 : (i % 5) * 16)))
  const sq = sim.makeSquad('olive', 'olive', `Ski troops ${n}`, 'X', pts, kinds, { ai: 'assault' })
  ms.waveSquads.push(sq); hunt(sim, sq)
  sim.addCp(STATS.commandPoints.perWave)
  const where = side === 0 ? 'east ridge' : side === 1 ? 'north ridge' : 'west slope'
  sim.alert('CMD', `Ski troops over the ${where} in ${sectorName(sim.sectorOf(base))}!${kinds.includes('bazooka') ? ' Bazookas! They want the trucks!' : ''}`, 'wave')
  if (n === 1) sim.banner('Ambush country', 'Olive ski troops are hunting the convoy.')
  else if (w.bazooka && !M().ski.slice(0, n - 1).some(q => q.bazooka)) sim.banner('Bazookas', 'Olive bazookas are going for the trucks. MGs beat bazookas.')
}

function bridgeTick(sim: Sim, dt: number) {
  const B = sim.ms.bridge, C = STATS.bridge
  if (B.blown) return
  const sap = sim.units.some(u => u.alive && u.side === 'olive' && Math.hypot(u.x - BRIDGE.x, u.y - BRIDGE.y) < C.reach)
  const guard = sim.units.some(u => u.alive && u.side === 'khaki' && !isCargo(u) && Math.hypot(u.x - BRIDGE.x, u.y - BRIDGE.y) < C.guard)
  if (sap && !guard) {
    B.charge += dt
    if (!B.warned) { B.warned = true; sim.alert('CMD', `Sappers on the bridge in ${sectorName(sim.sectorOf(BRIDGE))}! Get down there!`, 'bridge'); sim.callout(BRIDGE.x, BRIDGE.y, 'SAPPERS', '#e27a3b') }
    if (B.charge >= C.charge) blowBridge(sim, 'olive')
  } else B.charge = Math.max(0, B.charge - dt * 0.5)
  if (!sap) B.warned = false
}

export function blowBridge(sim: Sim, by: 'khaki' | 'olive') {
  const B = sim.ms.bridge; if (B.blown) return
  B.blown = true
  for (const u of sim.units) if (u.alive && !isCargo(u) && segPointDist(BRIDGE.w.x, BRIDGE.w.y, BRIDGE.e.x, BRIDGE.e.y, u.x, u.y) < 24) sim.kill(u, 'burst')
  sim.emit({ e: 'explosion', x: BRIDGE.x, y: BRIDGE.y, r: 70 }); sim.callout(BRIDGE.x, BRIDGE.y, 'BRIDGE BLOWN', '#e27a3b')
  const dx = (BRIDGE.e.x - BRIDGE.w.x) * 0.2, dy = (BRIDGE.e.y - BRIDGE.w.y) * 0.2
  sim.world.addObstacles([-1, 0, 1].map(i => ({ k: 'gorge' as const, x: BRIDGE.x + dx * i, y: BRIDGE.y + dy * i, r: 22 })))
  // trucks still west of the gap (or caught on the deck) take the long way round by the frozen ford
  const cv = convoyOf(sim); cv.reroute(sim.ms.road, sim.ms.track, SHARED + DECK * 0.7, SHARED)
  sim.radio('CMD', by === 'khaki' ? "Bridge is down! Olive can't cross from the east. Convoy, take the ford!" : 'They blew the bridge! Convoy, take the track north to the frozen ford!')
  // everyone already on the move finds a new way round
  for (const sq of sim.squads) if (sq.role !== 'convoy' && sim.aliveOf(sq).length && !sq.order.initial) { const o = sq.order; sim.issue(sq, o.type, o.x, o.y, true, o.target ?? null) }
}

/** Operation Frostbite's rules, played on a ground plan. The game plays them on MAPS.frost, which the
 *  map lab edits; the rulebook tests play them on a frozen copy (test/test-range.ts), so moving things
 *  around in the lab never breaks a rule. `over` sets plain fields such as the unit lab's specials. */
export function frostbiteOn(M: Plan, over: Partial<MissionDef> = {}): MissionDef {
  const def: MissionDef = {
    id: 'frost', number: 2, name: 'Operation Frostbite', sub: 'Alpine pass', biome: 'Alpine',
    pitch: 'Escort four supply trucks up a snowy pass to the hilltop outpost. At least two must make it.',
    size: { w: W, h: H }, mapSeed: 2024,
    // The ground plan lives in src/data/maps.ts; the ravine, road and bridge are drawn from code here.
    // Lines fit the ground: the bridge and the track ambush share C2, each ridge ambush has its own
    // sector, the ford is D1, the outpost E1, and the rally point runs along row 4.
    get sectors() { return M().sectors },
    get obstacles() { return buildMap(M) },
    get points() { return M().points },
    get anchors() { return M().anchors },
    terrain: {
      biome: 'alpine', seed: 2024, wadis: [], tracks: [],
      get tape() { return { ...M().tape, label: 'KHAKI RALLY POINT · CONVOY START' } },
      ravine: Array.from({ length: 101 }, (_, i) => ({ x: rx(-20 + i * 10), y: -20 + i * 10 })),
      ford: FORD,
      roads: [{ pts: TRACK, w: 13, track: true }, { pts: ROAD, w: 17 }],
    },
    music: 'theme2', snow: true, phoneCamera: { x: 380, y: 760 },
    get powers() { return M().powers },
    get standardPowers() { return M().standardPowers },
    get medals() { return M().medals },
    get tier() { return M().tier },
    ribbons: ['convoy', 'bridge', 'rain', 'biggun', 'buster', 'grunt'],
    briefing: {
      short: '<h2>Operation Frostbite</h2><p>Get at least <b>two of the four trucks</b> up the snowy pass to the outpost in <b>E1</b>. They only roll with a squad beside them and no olive in sight. Hold your finger on a truck to escort it.</p>',
      tip: 'Attack the ridge sectors ahead of the trucks, and Defend the bridge in C2.',
      intro: '<h2>Operation Frostbite</h2><p>Four supply trucks have to get up an alpine pass to the hilltop <b>outpost</b>, which olive holds. Olive has dug in along the ridges above the road. At least two trucks must arrive, and the outpost must be khaki when they do.</p>',
      rules: [
        'The trucks drive themselves. They stop when olive is in sight of them, when no khaki squad is near the lead truck, or at the end of the road while the outpost is still olive.',
        'Hold your finger on a truck (right-click on a computer) to escort it. The lead truck is also a command post: fresh squads can join the convoy on the road.',
        'Olive waits on the ridges above the road: B3, D2, D3 and E2. Attack each sector before the trucks reach it, then take the outpost in E1.',
        'Riflemen never run out. Specials come from a small pool: fall back to save them for later.',
        'Olive sappers will try to blow the bridge in C2. Defend C2, or the convoy takes the long, slow track by the frozen ford in D1. Your own artillery can bring the bridge down too.',
        'Ski troops hunt the convoy from three sides. Some bring bazookas, and later a tank comes down the outpost road.',
        'Deep snow slows everyone off the road.',
      ],
    },
    setup(sim) {
      const ms = sim.ms, S = sim.script
      ms.wave = 0; ms.waveSquads = []
      ms.road = route(ROAD); ms.track = route(TRACK, STATS.convoy.trackSpeed)
      ms.bridge = { hp: STATS.bridge.hp, blown: false, charge: 0, warned: false, hurtSaid: false }
      sim.world.paveRoads([ROAD, TRACK], 24); sim.world.offRoadCost = STATS.snow.pathCost
      ms.convoy = new Convoy(sim, ms.road, CONVOY_N, 'outpost', PARK)
      // olive: the outpost garrison and ambush teams dug into the ridges
      garrisons(sim, M().garrisons)

      S.every(skiGap(M), skiWave(M), { from: M().ski[0]?.at ?? Infinity, until: () => ms.wave >= M().ski.length || convoyOf(sim).why === 'arrived', name: 'ski' })
      // sappers come for the bridge from the east, twice
      for (const at of M().sappers) S.after(at, () => {
        if (ms.bridge.blown) return
        const y0 = sim.R(420, 700), sq = sim.makeSquad('olive', 'olive', 'Sappers', 'X', [0, 1, 2].map(i => sim.world.openPoint(W - 20 - i * 14, y0 + i * 12)), ['rifle', 'rifle', 'rifle'], { ai: 'assault' })
        ms.sappers = [...(ms.sappers ?? []), sq]
        sim.issue(sq, 'attack', BRIDGE.x + 20, BRIDGE.y + 10, true)
        sim.alert('CMD', `Sappers moving on the bridge in ${sectorName(sim.sectorOf(BRIDGE))}! From the east!`, 'bridge')
      }, 'sappers')
      // olive mortars walk onto the convoy every minute and a half or so
      S.every(() => sim.R(80, 110), () => {
        const l = convoyOf(sim).lead(); if (!l || convoyOf(sim).why === 'arrived') return 'stop'
        for (let i = 0; i < 4; i++) sim.shells.push({ x: l.x + sim.R(-90, 90), y: l.y + sim.R(-80, 80), land: sim.t + 4 + i * 1.6 })
        sim.alert('CMD', 'Mortars on the convoy! Keep rolling!', 'mortars')
      }, { from: M().mortarsFrom, name: 'mortars' })
      // late on, an olive tank comes down the outpost road
      S.when(() => convoyOf(sim).progress() >= M().armorAt, () => {
        const a = M().armorFrom, sq = sim.makeSquad('olive', 'olive', 'Olive armor', 'X', [sim.world.openPoint(a.x, a.y)], ['tank'], { ai: 'assault' })
        ms.waveSquads.push(sq); hunt(sim, sq)
        sim.banner('Olive armor', 'A tank is coming down the outpost road. Get bazookas up front.')
      }, 'olive armor')
      // wave squads keep chasing the convoy as it moves
      S.every(12, () => {
        const l = convoyOf(sim).lead(); if (!l) return
        for (const sq of ms.waveSquads as Squad[]) { const al = sim.aliveOf(sq); if (!al.length) continue; const c = al[0]; if (Math.hypot(c.x - l.x, c.y - l.y) > 260) hunt(sim, sq) }
      })
      sim.radio('CMD', 'Troops, this is Command. Convoy is ready. Get a squad on that road and keep olive off it!')
    },
    tick(sim, dt) {
      const cv = convoyOf(sim)
      cv.tick(dt); cv.settle()
      bridgeTick(sim, dt)
    },
    checkEnd(sim) {
      const cv = convoyOf(sim), alive = cv.alive().length, arrived = cv.arrived()
      if (alive < CONVOY_NEED) return 'lose'
      if (arrived >= CONVOY_NEED && arrived === alive && sim.point('outpost').owner === 'khaki') {
        const op = sim.point('outpost'), near = sim.units.some(s => s.alive && s.side === 'olive' && Math.hypot(s.x - op.x, s.y - op.y) < 230)
        if (!near) return 'win'
      }
      return null
    },
    extraPosts(sim) {
      const out: { id: string; name: string; x: number; y: number }[] = []
      const l = convoyOf(sim)?.lead()
      if (l && convoyOf(sim).why !== 'arrived') out.push({ id: 'convoy', name: 'convoy', x: l.x, y: l.y + 22 })
      if (sim.point('outpost').owner !== 'khaki') { const r = sim.mission.anchors.rally; out.push({ id: 'rally', name: 'rally point', x: r.x, y: r.y }) }
      return out
    },
    onBlast(sim, x, y, r, dmg, side) {
      const B = sim.ms.bridge; if (!B || B.blown) return
      const d = Math.hypot(x - BRIDGE.x, y - BRIDGE.y)
      if (d >= r + 30) return
      B.hp -= dmg * (1 - Math.min(d, r + 30) / (r + 44)) + 10
      if (B.hp <= 0) blowBridge(sim, side === 'khaki' ? 'khaki' : 'olive')
      else if (!B.hurtSaid) { B.hurtSaid = true; sim.alert('CMD', 'The bridge is taking hits! Lose it and the convoy goes the long way!', 'bridge') }
    },
    onCargoLost(sim) {
      const left = convoyOf(sim).alive().length
      sim.radio('CMD', left >= CONVOY_NEED ? `Truck down! ${left} left. We need ${CONVOY_NEED}!` : 'Another truck gone. The convoy is finished.')
    },
    bridge(sim) {
      const B = sim.ms.bridge; if (!B) return null
      return { x1: BRIDGE.w.x, y1: BRIDGE.w.y, x2: BRIDGE.e.x, y2: BRIDGE.e.y, hp: B.hp, maxHp: STATS.bridge.hp, blown: B.blown, charge: B.charge / STATS.bridge.charge }
    },
    missionRibbons(sim, win) {
      const cv = convoyOf(sim)
      return [
        { id: 'convoy', name: 'Full convoy', on: win && cv.arrived() === CONVOY_N, how: 'All four trucks arrived' },
        { id: 'bridge', name: 'Bridge holds', on: win && !sim.ms.bridge.blown, how: 'Win, bridge still up' },
      ]
    },
    hud(sim): Chip[] {
      const cv = convoyOf(sim), al = cv.alive().length, ar = cv.arrived(), pc = Math.round(100 * cv.progress())
      const chips: Chip[] = []
      chips.push({ text: `Trucks: ${al}/${CONVOY_N}${ar ? ` · ${ar} in` : ''}`, short: `Trucks ${al}${ar ? ` (${ar} in)` : ''}`, own: al - CONVOY_NEED <= 0 ? 'alert' : 'khaki' })
      chips.push({ text: `Convoy: ${cv.why === 'arrived' ? 'delivered' : cv.why ? 'halted' : 'moving'} · ${pc}%`, short: cv.why === 'arrived' ? 'Convoy in' : cv.why ? 'Convoy stopped' : `Convoy ${pc}%`, own: cv.why === 'contact' ? 'alert' : '' })
      const op = sim.point('outpost'), contested = op.k > 0 && op.o > 0
      chips.push({ text: `Outpost: ${contested ? 'contested' : op.owner}`, short: pointShort('Outpost', op.owner, contested), own: contested ? 'alert' : op.owner === 'neutral' ? '' : op.owner })
      if (sim.ms.bridge.blown) chips.push({ text: 'Bridge: blown', short: 'Bridge blown', own: 'alert' })
      return chips
    },
    endText(sim, result) {
      const cv = convoyOf(sim), left = cv.alive().length
      if (result === 'win') return { title: 'Supplies delivered', text: `${cv.arrived()} of ${CONVOY_N} trucks made it to the outpost.` }
      if (left < CONVOY_NEED) return { title: 'Convoy lost', text: 'Too many trucks burned on the pass. Keep a squad ahead of the convoy and clear the ridges before it rolls.' }
      return { title: 'Mission failed', text: 'The convoy never made it to the outpost.' }
    },
  }
  return Object.defineProperties(def, Object.getOwnPropertyDescriptors(over))
}

/** Operation Frostbite as the game plays it. The unit lab writes `specials` into the braces. */
export const frostbite: MissionDef = frostbiteOn(() => MAPS.frost, {})
