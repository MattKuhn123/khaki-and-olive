// Small test arenas: an empty patch of desert where we place exactly the soldiers we want.
import type { UnitKind } from '../src/data/stats'
import type { MissionDef, ObstacleSpec, PointSpec } from '../src/missions/types'
import { Sim } from '../src/sim/sim'
import type { Side } from '../src/sim/types'

export function arena(opts: { obstacles?: ObstacleSpec[]; points?: PointSpec[]; rifles?: boolean; seed?: number; specials?: string[]; auto?: boolean; reserves?: number; roster?: { id: string; start?: boolean }[] } = {}) {
  const m: MissionDef = {
    id: 'test', number: 0, name: 'Test', sub: '', biome: 'Desert', pitch: '', size: { w: 900, h: 600 }, mapSeed: 1,
    obstacles: opts.obstacles ?? [], points: opts.points ?? [], anchors: { rally: { x: 450, y: 560 }, rifles1: { x: 300, y: 540 }, rifles2: { x: 600, y: 540 } },
    terrain: { biome: 'desert', seed: 1, wadis: [], tracks: [], tape: { x: 0, y: 0, w: 0, h: 0, label: '' } }, music: 'theme1', phoneCamera: { x: 0, y: 0 },
    powers: ['uav', 'smoke', 'supply', 'arty', 'napalm', 'para', 'air', 'heli'], standardPowers: ['uav', 'arty', 'air'],
    medals: { speed: [600, 800], carnage: [1000, 500, 100], thrift: [1, 3, 5] }, ribbons: [], briefing: { short: '', tip: '', intro: '', rules: [] },
    specials: opts.specials, roster: opts.roster, reserves: opts.reserves, setup() {}, tick() {}, checkEnd: () => null, hud: () => [], endText: () => ({ title: '', text: '' }),
  }
  return new Sim(m, { seed: opts.seed ?? 7, noRifles: !opts.rifles && !opts.roster, noAuto: !opts.auto, powers: m.powers })
}

export function place(sim: Sim, side: Side, kinds: UnitKind[], x: number, y: number, gap = 20) {
  const pts = kinds.map((_, i) => ({ x: x + i * gap, y }))
  return sim.makeSquad(side, side === 'khaki' ? 'special' : 'olive', side, side[0].toUpperCase(), pts, kinds, side === 'olive' ? { ai: 'garrison' } : {})
}

export function run(sim: Sim, seconds: number) { const n = Math.round(seconds * 60); for (let i = 0; i < n && !sim.over; i++) sim.tick() }
