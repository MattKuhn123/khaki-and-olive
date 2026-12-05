// Operation Sandbox: take the Radio Mast and the Well, then hold both through
// eight olive waves. Lose if olive overruns the khaki trucks.
import { STATS, type UnitKind } from '../data/stats'
import type { Sim } from '../sim/sim'
import type { Pt } from '../sim/geom'
import type { Chip, MissionDef, ObstacleSpec, WaveSpec } from './types'

const rocks = (a: number[][]): ObstacleSpec[] => a.map(([x, y, r]) => ({ k: 'rock', x, y, r }))
const scrubs = (a: number[][]): ObstacleSpec[] => a.map(([x, y, r]) => ({ k: 'scrub', x, y, r }))

const obstacles: ObstacleSpec[] = [
  // Radio Mast ridge (west)
  ...rocks([[250, 300, 30], [300, 200, 22], [475, 300, 26], [455, 198, 20], [205, 235, 18], [525, 250, 16]]),
  { k: 'post', post: 'mast', x: 362, y: 240, r: 9 },
  { k: 'bags', x: 306, y: 300, w: 52, h: 10 }, { k: 'bags', x: 376, y: 300, w: 52, h: 10 }, { k: 'bags', x: 296, y: 252, w: 10, h: 58 }, { k: 'bags', x: 428, y: 252, w: 10, h: 58 },
  // Well village (east)
  { k: 'bld', x: 1015, y: 385, w: 70, h: 55 }, { k: 'bld', x: 1165, y: 375, w: 80, h: 50 }, { k: 'bld', x: 1005, y: 520, w: 62, h: 70 }, { k: 'bld', x: 1180, y: 525, w: 75, h: 62 },
  { k: 'post', post: 'well', x: 1122, y: 470, r: 11 },
  { k: 'bags', x: 1088, y: 568, w: 64, h: 10 }, { k: 'bags', x: 1242, y: 445, w: 10, h: 50 },
  // scrub along the dry wadi, plus brush
  ...scrubs([[170, 660, 26], [250, 628, 24], [330, 600, 28], [410, 578, 24], [482, 552, 27], [552, 518, 25], [612, 478, 28], [672, 440, 24], [732, 400, 27], [792, 362, 24], [852, 322, 26], [906, 282, 24], [962, 242, 26], [1015, 205, 22],
    [975, 470, 22], [1272, 520, 20], [1215, 645, 24], [1040, 642, 22], [180, 400, 24], [215, 458, 22], [150, 350, 20], [1335, 560, 24], [1385, 420, 22], [1302, 380, 20], [560, 820, 20], [880, 790, 22]]),
  ...rocks([[600, 710, 22], [720, 640, 18], [905, 660, 26], [1010, 770, 20], [455, 505, 20], [830, 520, 16], [1310, 290, 26], [1360, 700, 24], [150, 560, 18], [610, 300, 24], [680, 190, 20], [1150, 250, 18], [1270, 810, 22], [380, 720, 18], [760, 770, 16], [1000, 345, 14], [1225, 700, 16], [540, 400, 16], [260, 780, 20], [1440, 560, 18], [100, 150, 20]]),
]

// Eight waves. Each is bigger and brings more of the triangle along.
export const WAVES: WaveSpec[] = [
  { rifles: 5, banner: ['Olive counterattack', 'Trucks on the north road, and more behind them.'] },
  { rifles: 6, mg: 1 },
  { rifles: 5, tanks: 1, mortars: true, banner: ['Olive armor', 'A tank is coming. Call in bazookas.'] },
  { rifles: 7, bazooka: 2 },
  { rifles: 7, mg: 2, mortars: true },
  { rifles: 8, tanks: 1, bazooka: 2 },
  { rifles: 9, tanks: 2, mortars: true },
  { rifles: 10, tanks: 1, mg: 2, bazooka: 2, mortars: true, banner: ['Final wave', 'Everything olive has left is coming. Hold both points.'] },
]
export const WAVE_START = 75
const waveGap = (n: number) => Math.max(45, 70 - 3 * n)
const LANES = [740, 1050, 1290]
const PATROL: Pt[] = [{ x: 640, y: 470 }, { x: 900, y: 430 }, { x: 860, y: 580 }]

function waveSize(w: WaveSpec) { return w.rifles + (w.mg ?? 0) + (w.bazooka ?? 0) + (w.tanks ?? 0) }

function launchWave(sim: Sim) {
  const ms = sim.ms, n = ++ms.wave, w = WAVES[n - 1]
  const men: UnitKind[] = [...Array(w.mg ?? 0).fill('mg'), ...Array(w.bazooka ?? 0).fill('bazooka'), ...Array(w.rifles).fill('rifle')]
  let i = 0
  while (men.length) { const load = men.splice(0, 5); sim.sendTransport(LANES[(n + i) % 3] + sim.R(-30, 30), load, `Olive wave ${n}`, i); i++ }
  for (let k = 0; k < (w.tanks ?? 0); k++) {
    const x = LANES[(n + k + 1) % 3] + sim.R(-20, 20)
    const sq = sim.makeSquad('olive', 'olive', `Olive armor ${n}`, 'X', [{ x, y: -30 - k * 60 }], ['tank'], { ai: 'assault' })
    ;(ms.waveSquads ??= []).push(sq)
    const tp = sim.waveTarget(); sim.issue(sq, 'attack', tp.x, tp.y, true)
  }
  sim.addCp(STATS.commandPoints.perWave)
  if (w.banner) sim.banner(w.banner[0], w.banner[1])
  const extras = [w.tanks ? `${w.tanks} tank${w.tanks > 1 ? 's' : ''}` : '', w.mg ? 'machine guns' : '', w.bazooka ? 'bazookas' : '', w.mortars ? 'mortars' : ''].filter(Boolean)
  sim.radio('HQ', `Wave ${n} of ${WAVES.length}: ${waveSize(w)} olive from the north${extras.length ? ', with ' + extras.join(', ') : ''}.`)
  if (w.mortars) { const tp = sim.waveTarget(); for (let j = 0; j < 5; j++) sim.shells.push({ x: tp.x + sim.R(-80, 80), y: tp.y + sim.R(-70, 70), land: sim.t + 5 + j * 1.6 }) }
}

export const sandbox: MissionDef = {
  id: 'sandbox', number: 1, name: 'Operation Sandbox', sub: 'Dry wadi crossing', biome: 'Desert',
  pitch: 'Take the Radio Mast and the Well, then hold both through eight olive waves.',
  size: { w: 1500, h: 950 }, mapSeed: 1977,
  // Lines fit the ground: the Mast ridge is A1, the Well village C2, the trucks B4, the patrol B2.
  sectors: { xs: [495, 985, 1280], ys: [360, 610, 800] },
  obstacles,
  points: [
    { id: 'mast', name: 'Radio Mast', x: 366, y: 272, r: 75, owner: 'olive' },
    { id: 'well', name: 'Well', x: 1122, y: 478, r: 80, owner: 'olive' },
    { id: 'rally', name: 'Trucks', x: 580, y: 885, r: 70, owner: 'khaki', base: true },
  ],
  anchors: { rally: { x: 580, y: 880 }, rifles1: { x: 470, y: 890 }, rifles2: { x: 690, y: 890 } },
  terrain: {
    biome: 'desert', seed: 42,
    wadis: [[{ x: 120, y: 690 }, { x: 420, y: 590 }, { x: 700, y: 450 }, { x: 1060, y: 170 }]],
    tracks: [
      { pts: [{ x: 580, y: 960 }, { x: 640, y: 760 }, { x: 980, y: 700 }, { x: 1120, y: 600 }], w: 16, ruts: true },
      { pts: [{ x: 1122, y: 380 }, { x: 1120, y: 250 }, { x: 1150, y: 120 }, { x: 1150, y: -10 }], w: 16 },
      { pts: [{ x: 1290, y: -10 }, { x: 1290, y: 120 }, { x: 1250, y: 300 }, { x: 1190, y: 440 }], w: 16 },
      { pts: [{ x: 366, y: 312 }, { x: 380, y: 450 }, { x: 480, y: 620 }, { x: 650, y: 780 }], w: 9 },
    ],
    tape: { x: 240, y: 840, w: 680, h: 100, label: 'KHAKI TRUCKS · COMMAND POST' },
  },
  music: 'theme1', phoneCamera: { x: 520, y: 620 },
  powers: ['uav', 'smoke', 'supply', 'arty', 'napalm', 'para', 'air'],
  standardPowers: ['uav', 'arty', 'air'],
  medals: { speed: [660, 840], carnage: [1300, 1000, 700], thrift: [1, 3, 5] },
  ribbons: ['buster', 'bombs', 'rain', 'biggun', 'road', 'iron'],
  briefing: {
    short: '<h2>Operation Sandbox</h2><p>Grab the <b>Radio Mast</b> and the <b>Well</b>, then hold them through eight olive waves. Riflemen are endless. Call in <b>specials</b> to break tough spots.</p>',
    tip: 'MGs beat bazookas, bazookas beat tanks, tanks beat MGs.',
    intro: '<h2>Operation Sandbox</h2><p>Olive holds a dry wadi crossing. Take the <b>Radio Mast</b> on the western ridge and the <b>Well</b> in the village, then hold both through eight olive waves. If olive takes your trucks, you lose.</p>',
    rules: [
      'Your riflemen never run out: call a fresh squad whenever one is wiped out. Losing them costs nothing.',
      'Specials come from a small pool and never come back. Losing them is what costs you medals.',
      'Machine gunners shred bazookas. Bazookas kill tanks. Tanks roll over machine guns. Riflemen can swarm a tank with grenades, slowly and bloodily.',
      'The flamethrower burns men out of cover up close. Use it when a spot will not crack.',
      'Waves go for the points you hold, or your trucks if you hold none. Some bring tanks, MGs and bazookas.',
      'Taking the Mast reads the olive radio net: every olive soldier shows for 12 seconds.',
    ],
  },
  setup(sim) {
    const ms = sim.ms
    ms.wave = 0; ms.waveSquads = []; ms.patrol = PATROL
    const W = sim.world, P = (x: number, y: number) => W.openPoint(x, y)
    sim.makeSquad('olive', 'olive', 'Mast garrison', 'M', [P(322, 289), P(345, 289), P(392, 289), P(415, 289), P(316, 268), P(366, 262)], ['rifle', 'rifle', 'mg', 'rifle', 'rifle', 'mg'], { ai: 'garrison' })
    sim.makeSquad('olive', 'olive', 'Well garrison', 'W', [P(1092, 447), P(1158, 440), P(1075, 515), P(1172, 512), P(1105, 557), P(1135, 557), P(1150, 490)], ['rifle', 'rifle', 'rifle', 'rifle', 'mg', 'rifle', 'bazooka'], { ai: 'garrison' })
    const patrol = sim.makeSquad('olive', 'olive', 'Patrol', 'P', [P(640, 470), P(625, 480), P(655, 482)], ['rifle', 'rifle', 'rifle'], { ai: 'patrol' })
    patrol.wp = 1; sim.issue(patrol, 'move', PATROL[1].x, PATROL[1].y, true)
    const S = sim.script
    // eight waves, closer together as they go
    S.every(waveGap, launchWave, { from: WAVE_START, until: () => ms.wave >= WAVES.length, name: 'wave' })
    // taking the Mast reads the olive radio net for 12 seconds
    S.onCapture('mast', 'khaki', () => { sim.revealUntil = sim.t + 12; sim.radio('HQ', 'Reading their radio net. Olive positions marked for 12 seconds.') }, 'mast bonus')
    // taking the Well brings olive mortars down on it four seconds later
    S.onCapture('well', 'khaki', () => {
      sim.banner('Mortars on the Well', 'Olive artillery is zeroing in. Spread out.'); sim.radio('HQ', 'Olive mortars ranging on the Well. Spread out.')
      S.after(sim.t + 4, () => { const w = sim.point('well'); for (let i = 0; i < 5; i++) sim.shells.push({ x: w.x + sim.R(-90, 90), y: w.y + sim.R(-80, 80), land: sim.t + 1.6 + i * 1.8 }) }, 'well mortars')
    }, 'well captured')
    sim.radio('HQ', 'Mission start. Olive holds the Mast and the Well. Take both.')
  },
  tick() {},
  checkEnd(sim) {
    if (sim.point('rally').owner === 'olive') return 'lose'
    const both = sim.point('mast').owner === 'khaki' && sim.point('well').owner === 'khaki'
    if (both && sim.ms.wave >= WAVES.length && !sim.transports.length && (sim.ms.waveSquads as any[]).every(sq => sim.aliveOf(sq).length === 0)) {
      const near = sim.units.some(s => s.alive && s.side === 'olive' && sim.points.some(p => !p.base && Math.hypot(s.x - p.x, s.y - p.y) < 230))
      if (!near) return 'win'
    }
    return null
  },
  hud(sim): Chip[] {
    const chips: Chip[] = []
    for (const p of sim.points) {
      const contested = p.k > 0 && p.o > 0
      const word = contested ? 'contested' : p.owner
      if (p.base && !contested && p.owner === 'khaki') continue
      chips.push({ text: `${p.name}: ${word}`, short: `${p.name.replace('Radio ', '')}${contested ? '!' : ''}`, own: contested || (p.base && p.owner !== 'khaki') ? 'alert' : p.owner === 'neutral' ? '' : p.owner })
    }
    const ms = sim.ms
    if (ms.wave >= WAVES.length) {
      const left = (ms.waveSquads as any[]).reduce((n, q) => n + sim.aliveOf(q).length, 0) + sim.transports.reduce((n, t) => n + t.men.length, 0)
      chips.push(left ? { text: `Final wave: ${left} left`, short: `Last: ${left}`, own: 'alert' } : { text: 'Waves beaten', short: 'Waves done', own: 'khaki' })
    } else {
      const nx = Math.max(0, Math.ceil(sim.script.nextAt('wave') - sim.t))
      chips.push({ text: `Wave ${ms.wave}/${WAVES.length} · next in ${nx}s`, short: `W${ms.wave}/${WAVES.length} · ${nx}s`, own: nx <= 10 ? 'alert' : '' })
    }
    return chips
  },
  endText(sim, result) {
    if (result === 'win') return { title: 'Crossing secured', text: 'The Mast and the Well are khaki, and all eight olive waves are melted into the sand.' }
    return { title: 'Trucks overrun', text: 'Olive reached the khaki trucks. Keep a squad home when the waves come, and save bazookas for their tanks.' }
  },
}
