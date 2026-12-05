// Operation Frostbite: escort four supply trucks up a snowy pass to the hilltop outpost.
// At least two must arrive. Olive ambushes the road from the ridges, sends ski troops
// over the hills, tries to blow the bridge, and late on sends a tank down the outpost road.
import { STATS, type UnitKind } from '../data/stats'
import { mulberry32, segPointDist, type Pt } from '../sim/geom'
import { isCargo, type Sim } from '../sim/sim'
import type { Squad } from '../sim/types'
import { Convoy, polyLen, route } from './convoy'
import { sectorName } from '../sim/sectors'
import type { Chip, MissionDef, ObstacleSpec } from './types'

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

const nearRoute = (x: number, y: number, pad: number) => [ROAD, TRACK].some(L => L.some((q, i) => i > 0 && segPointDist(L[i - 1].x, L[i - 1].y, q.x, q.y, x, y) < pad))

function buildMap(): ObstacleSpec[] {
  const ob: ObstacleSpec[] = []
  for (let y = -10; y < 975; y += 22) {
    const x = rx(y)
    if (Math.hypot(x - BRIDGE.x, y - BRIDGE.y) < 40 || Math.hypot(x - FORD.x, y - FORD.y) < 52) continue
    ob.push({ k: 'gorge', x, y, r: 26 })
  }
  // the hilltop outpost
  ob.push({ k: 'bld', x: 1262, y: 72, w: 52, h: 38 }, { k: 'bld', x: 1368, y: 88, w: 46, h: 42 }, { k: 'post', post: 'flag', x: 1330, y: 128, r: 7 })
  ob.push({ k: 'bags', x: 1290, y: 200, w: 58, h: 10 }, { k: 'bags', x: 1372, y: 160, w: 10, h: 46 }, { k: 'bags', x: 1250, y: 130, w: 10, h: 46 })
  // ambush ridges along the road
  for (const [x, y, r] of [[360, 712, 20], [412, 706, 17], [842, 622, 22], [892, 616, 18], [1060, 502, 20], [1106, 506, 16], [1170, 432, 20], [690, 440, 17], [560, 560, 18], [1000, 300, 22], [1220, 330, 18]]) ob.push({ k: 'rock', x, y, r })
  for (const [x, y, r] of [[396, 670, 24], [876, 645, 24], [1090, 462, 22], [1202, 396, 22], [722, 410, 22], [520, 600, 22], [600, 760, 22]]) ob.push({ k: 'scrub', x, y, r })
  // pines and boulders, kept off the roads, the ravine, the rally area and the outpost
  const rng = mulberry32(2024)
  const scatter = (n: number, k: 'scrub' | 'rock', rmin: number, rmax: number) => {
    let tries = 0
    while (n > 0 && tries++ < 2000) {
      const x = 30 + rng() * (W - 60), y = 30 + rng() * (H - 60), r = rmin + rng() * (rmax - rmin)
      if (nearRoute(x, y, r + 36) || Math.abs(x - rx(y)) < r + 50 || (y > 810 && x < 760) || Math.hypot(x - OUTPOST.x, y - OUTPOST.y) < 130 || Math.hypot(x - FORD.x, y - FORD.y) < 90) continue
      if (ob.some(o => o.k !== 'gorge' && 'r' in o && Math.hypot(o.x - x, o.y - y) < o.r + r + 14)) continue
      ob.push({ k, x, y, r }); n--
    }
  }
  scatter(46, 'scrub', 18, 28); scatter(30, 'rock', 14, 26)
  return ob
}

// Ski troops: a squad every minute or so, from the east ridge, the north ridge or the west slope.
// Every third wave brings a bazooka team that goes for the trucks.
export const SKI = { start: 55, gap: 62, speedUp: 2, maxSpeedUp: 20, waves: 12, bazookaEvery: 3 }
const skiGap = (n: number) => SKI.gap - Math.min(SKI.maxSpeedUp, n * SKI.speedUp)
export const SAPPERS = [120, 340]
export const ARMOR_AT = 0.62 // the olive tank comes down the outpost road once the lead truck is this far along

function convoyOf(sim: Sim): Convoy { return sim.ms.convoy }

function hunt(sim: Sim, sq: Squad) { const l = convoyOf(sim).lead(); if (l) sim.issue(sq, 'attack', l.x, l.y, true) }

function skiWave(sim: Sim) {
  const ms = sim.ms, cv = convoyOf(sim), lead = cv.lead()
  if (!lead || cv.why === 'arrived') return
  const n = ++ms.wave, size = Math.min(3 + n, 9), side = n % 3
  const base = side === 0 ? { x: W - 15, y: sim.R(250, 750) } : side === 1 ? { x: sim.R(350, 1150), y: 15 } : { x: 15, y: sim.R(250, 650) }
  const kinds: UnitKind[] = Array.from({ length: size }, (_, i) => (i === 1 && size >= 5 ? 'mg' : 'rifle'))
  if (n % SKI.bazookaEvery === 0) kinds.push('bazooka', 'bazooka')
  const pts = kinds.map((_, i) => sim.world.openPoint(base.x + (side === 0 ? -(i % 3) * 16 : (i % 5) * 16), base.y + (side === 1 ? (i % 3) * 14 : (i % 5) * 16)))
  const sq = sim.makeSquad('olive', 'olive', `Ski troops ${n}`, 'X', pts, kinds, { ai: 'assault' })
  ms.waveSquads.push(sq); hunt(sim, sq)
  sim.addCp(STATS.commandPoints.perWave)
  const where = side === 0 ? 'east ridge' : side === 1 ? 'north ridge' : 'west slope'
  sim.radio('HQ', `Ski troops coming over the ${where} in ${sectorName(sim.sectorOf(base))}: ${kinds.length} olive${kinds.includes('bazooka') ? ', with bazookas. They want the trucks' : ''}.`)
  if (n === 1) sim.banner('Ambush country', 'Olive ski troops are hunting the convoy.')
  else if (n === SKI.bazookaEvery) sim.banner('Bazookas', 'Olive bazookas are going for the trucks. MGs beat bazookas.')
}

function bridgeTick(sim: Sim, dt: number) {
  const B = sim.ms.bridge, C = STATS.bridge
  if (B.blown) return
  const sap = sim.units.some(u => u.alive && u.side === 'olive' && Math.hypot(u.x - BRIDGE.x, u.y - BRIDGE.y) < C.reach)
  const guard = sim.units.some(u => u.alive && u.side === 'khaki' && !isCargo(u) && Math.hypot(u.x - BRIDGE.x, u.y - BRIDGE.y) < C.guard)
  if (sap && !guard) {
    B.charge += dt
    if (!B.warned) { B.warned = true; sim.radio('HQ', `Olive sappers on the bridge in ${sectorName(sim.sectorOf(BRIDGE))}! Get someone down there!`); sim.callout(BRIDGE.x, BRIDGE.y, 'SAPPERS', '#e27a3b') }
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
  sim.radio('HQ', by === 'khaki' ? "Bridge is down! Olive can't cross from the east, but the convoy has to take the ford." : 'Olive blew the bridge! Convoy, take the track north to the frozen ford.')
  // everyone already on the move finds a new way round
  for (const sq of sim.squads) if (sq.role !== 'convoy' && sim.aliveOf(sq).length && !sq.order.initial) { const o = sq.order; sim.issue(sq, o.type, o.x, o.y, true, o.target ?? null) }
}

export const frostbite: MissionDef = {
  id: 'frost', number: 2, name: 'Operation Frostbite', sub: 'Alpine pass', biome: 'Alpine',
  pitch: 'Escort four supply trucks up a snowy pass to the hilltop outpost. At least two must make it.',
  size: { w: W, h: H }, mapSeed: 2024,
  // Lines fit the ground: the bridge and the track ambush share C2, each ridge ambush has its own
  // sector, the ford is D1, the outpost E1, and the rally point runs along row 4.
  sectors: { xs: [270, 540, 815, 1140], ys: [260, 570, 780] },
  obstacles: buildMap(),
  points: [{ id: 'outpost', name: 'Outpost', x: OUTPOST.x, y: OUTPOST.y, r: 82, owner: 'olive' }],
  anchors: { rally: { x: 330, y: 880 }, rifles1: { x: 230, y: 900 }, rifles2: { x: 450, y: 880 } },
  terrain: {
    biome: 'alpine', seed: 2024, wadis: [], tracks: [],
    tape: { x: 30, y: 830, w: 700, h: 105, label: 'KHAKI RALLY POINT · CONVOY START' },
    ravine: Array.from({ length: 101 }, (_, i) => ({ x: rx(-20 + i * 10), y: -20 + i * 10 })),
    ford: FORD,
    roads: [{ pts: TRACK, w: 13, track: true }, { pts: ROAD, w: 17 }],
  },
  music: 'theme2', snow: true, phoneCamera: { x: 380, y: 760 },
  powers: ['uav', 'smoke', 'supply', 'arty', 'para'],
  standardPowers: ['smoke', 'arty', 'supply'],
  medals: { speed: [540, 720], carnage: [1200, 900, 600], thrift: [1, 3, 5] },
  ribbons: ['convoy', 'bridge', 'rain', 'biggun', 'buster', 'iron'],
  briefing: {
    short: '<h2>Operation Frostbite</h2><p>Get at least <b>two of the four trucks</b> up the snowy pass to the outpost in <b>E1</b>. They only roll with a squad beside them and no olive in sight. Hold your finger on a truck to escort it.</p>',
    tip: 'Attack the ridge sectors ahead of the trucks, and Defend the bridge in C2.',
    intro: '<h2>Operation Frostbite</h2><p>Four supply trucks have to get up an alpine pass to the hilltop <b>outpost</b>, which olive holds. Olive has dug in along the ridges above the road. At least two trucks must arrive, and the outpost must be khaki when they do.</p>',
    rules: [
      'The trucks drive themselves. They stop when olive is in sight of them, when no khaki squad is near the lead truck, or at the end of the road while the outpost is still olive.',
      'Hold your finger on a truck (right-click on a computer) to escort it. The lead truck is also a command post: fresh squads can join the convoy on the road.',
      'Olive waits on the ridges above the road: B3, D2, D3 and E2. Attack each sector before the trucks reach it, then take the outpost in E1.',
      'Riflemen never run out. Specials come from a small pool and never come back.',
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
    const k = (a: number[][]) => a.map(([x, y]) => sim.world.openPoint(x, y))
    sim.makeSquad('olive', 'olive', 'Outpost garrison', 'O', k([[1300, 120], [1350, 112], [1312, 176], [1360, 170], [1330, 150], [1285, 150]]), ['rifle', 'rifle', 'mg', 'rifle', 'rifle', 'mg'], { ai: 'garrison' })
    const amb = (name: string, pts: number[][], w: UnitKind[]) => sim.makeSquad('olive', 'olive', name, 'X', k(pts), w, { ai: 'garrison' })
    amb('Ridge ambush 1', [[372, 690], [398, 692], [420, 684], [388, 660]], ['rifle', 'rifle', 'rifle', 'rifle'])
    amb('Bridge ambush', [[850, 600], [880, 598], [905, 600], [870, 628], [895, 630]], ['rifle', 'mg', 'rifle', 'rifle', 'rifle'])
    amb('Ridge ambush 2', [[1062, 482], [1090, 486], [1110, 484], [1085, 450]], ['rifle', 'rifle', 'mg', 'rifle'])
    amb('Ridge ambush 3', [[1170, 412], [1196, 418], [1210, 380], [1180, 384]], ['rifle', 'rifle', 'rifle', 'rifle'])
    amb('Track ambush', [[690, 420], [714, 424], [728, 394]], ['rifle', 'mg', 'rifle'])

    S.every(skiGap, skiWave, { from: SKI.start, until: () => ms.wave >= SKI.waves || convoyOf(sim).why === 'arrived', name: 'ski' })
    // sappers come for the bridge from the east, twice
    for (const at of SAPPERS) S.after(at, () => {
      if (ms.bridge.blown) return
      const y0 = sim.R(420, 700), sq = sim.makeSquad('olive', 'olive', 'Sappers', 'X', [0, 1, 2].map(i => sim.world.openPoint(W - 20 - i * 14, y0 + i * 12)), ['rifle', 'rifle', 'rifle'], { ai: 'assault' })
      ms.sappers = [...(ms.sappers ?? []), sq]
      sim.issue(sq, 'attack', BRIDGE.x + 20, BRIDGE.y + 10, true)
      sim.radio('HQ', `Olive sappers moving on the bridge in ${sectorName(sim.sectorOf(BRIDGE))} from the east.`)
    }, 'sappers')
    // olive mortars walk onto the convoy every minute and a half or so
    S.every(() => sim.R(80, 110), () => {
      const l = convoyOf(sim).lead(); if (!l || convoyOf(sim).why === 'arrived') return 'stop'
      for (let i = 0; i < 4; i++) sim.shells.push({ x: l.x + sim.R(-90, 90), y: l.y + sim.R(-80, 80), land: sim.t + 4 + i * 1.6 })
      sim.radio('HQ', 'Olive mortars ranging on the convoy!')
    }, { from: 150, name: 'mortars' })
    // late on, an olive tank comes down the outpost road
    S.when(() => convoyOf(sim).progress() >= ARMOR_AT, () => {
      const sq = sim.makeSquad('olive', 'olive', 'Olive armor', 'X', [sim.world.openPoint(1460, 30)], ['tank'], { ai: 'assault' })
      ms.waveSquads.push(sq); hunt(sim, sq)
      sim.banner('Olive armor', 'A tank is coming down the outpost road. Get bazookas up front.')
    }, 'olive armor')
    // wave squads keep chasing the convoy as it moves
    S.every(12, () => {
      const l = convoyOf(sim).lead(); if (!l) return
      for (const sq of ms.waveSquads as Squad[]) { const al = sim.aliveOf(sq); if (!al.length) continue; const c = al[0]; if (Math.hypot(c.x - l.x, c.y - l.y) > 260) hunt(sim, sq) }
    })
    sim.radio('HQ', 'Convoy is ready. Get a squad up the road with it, and keep olive off it.')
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
      const near = sim.units.some(s => s.alive && s.side === 'olive' && Math.hypot(s.x - OUTPOST.x, s.y - OUTPOST.y) < 230)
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
    else if (!B.hurtSaid) { B.hurtSaid = true; sim.radio('HQ', 'The bridge is taking hits. Careful, or the convoy will have to go the long way.') }
  },
  onCargoLost(sim) {
    const left = convoyOf(sim).alive().length
    sim.radio('HQ', left >= CONVOY_NEED ? `We lost a truck! ${left} left, and we need ${CONVOY_NEED}.` : 'Another truck gone. The convoy is finished.')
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
    chips.push({ text: `Trucks: ${al}/${CONVOY_N}${ar ? ` · ${ar} in` : ''}`, short: `Trucks ${al}${ar ? `·${ar}in` : ''}`, own: al - CONVOY_NEED <= 0 ? 'alert' : 'khaki' })
    chips.push({ text: `Convoy: ${cv.why === 'arrived' ? 'delivered' : cv.why ? 'halted' : 'moving'} · ${pc}%`, short: `${pc}%${cv.why && cv.why !== 'arrived' ? ' ■' : ''}`, own: cv.why === 'contact' ? 'alert' : '' })
    const op = sim.point('outpost'), contested = op.k > 0 && op.o > 0
    chips.push({ text: `Outpost: ${contested ? 'contested' : op.owner}`, short: `Outpost${contested ? '!' : ''}`, own: contested ? 'alert' : op.owner === 'neutral' ? '' : op.owner })
    if (sim.ms.bridge.blown) chips.push({ text: 'Bridge: blown', short: 'Bridge ✕', own: 'alert' })
    return chips
  },
  endText(sim, result) {
    const cv = convoyOf(sim), left = cv.alive().length
    if (result === 'win') return { title: 'Supplies delivered', text: `${cv.arrived()} of ${CONVOY_N} trucks made it to the outpost.` }
    if (left < CONVOY_NEED) return { title: 'Convoy lost', text: 'Too many trucks burned on the pass. Keep a squad ahead of the convoy and clear the ridges before it rolls.' }
    return { title: 'Mission failed', text: 'The convoy never made it to the outpost.' }
  },
}
