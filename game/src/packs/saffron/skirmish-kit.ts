// SAFFRON & VIOLET's Skirmish battles (see src/data/skirmish-kit.ts for what each part means). The forces drawn here
// are multiplied into regiments when they take the field (STATS.regiment), so the numbers are small.
import type { ForceMen, ManSpec } from './maps'
import type { SkirmishKit } from '../../data/skirmish-kit'
export type { SkirmishKit } from '../../data/skirmish-kit'

const men = (k: ManSpec['k'], n: number): ManSpec['k'][] => Array(Math.max(0, n)).fill(k)
export const SKIRMISH_KIT: SkirmishKit = {
  // archers behind, swords in front, and pikes where knights would hurt them
  guard: (n, mg, baz) => [...men('rifle', n - (mg ? 1 : 0)), ...men('mg', mg ? 3 : 0), ...men('bazooka', baz ? 3 : 0)],
  // the hardest Hold battles send the most men by far: smaller forces there, or they take a quarter of an hour
  // every third force brings riders, every fifth a pair of fire-pots
  force: (k, o, battle) => ([
    { k: 'rifle', n: o.rifles }, { k: 'mg', n: o.mg * 3 }, { k: 'bazooka', n: o.bazooka * 4 }, { k: 'tank', n: o.tanks * 4 },
    { k: 'horse', n: k % 3 === 2 ? 3 : 0 }, { k: 'firepot', n: k % 5 === 4 ? 2 : 0 },
  ] as ForceMen[]).map(m => (battle.goal === 'hold' && battle.tier === 'hard' ? { ...m, n: Math.ceil(m.n * 0.6) } : m)).filter(m => m.n > 0),
  roster: (biome, town, survive) => [
    { id: 'rifles', start: true }, { id: 'rifles', start: true }, { id: 'mg', start: true }, { id: 'bazooka', ...(survive ? { start: true } : {}) },
    { id: 'tank' }, { id: biome === 'urban' || town ? 'firepot' : 'horse' },
  ],
  powers: { always: 'arty', town: 'napalm', others: ['smoke', 'supply', 'air'] },
  woods: { desert: 2, alpine: 4, swamp: 10, urban: 0 },
  reserves: { easy: 64, medium: 60, hard: 56 },
  yields: 8,
}
