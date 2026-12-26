// What a Skirmish battle is made of in this game: who guards, who comes, what the player brings, which support.
// The map maker (src/missions/skirmish.ts) lays out the ground; a pack with other soldiers has its own copy of this
// file (src/packs/<name>/skirmish-kit.ts). Changing it changes the battles behind the codes: check them again
// (npm run skirmish, scripts/skirmish-check.ts).
import { legacyMen, type Biome, type ForceMen, type ManSpec } from './maps'
import type { PowerId } from './stats'

export interface SkirmishKit {
  /** a guard squad of about n men: with a machine gunner, with a bazooka man */
  guard(n: number, mg: boolean, baz: boolean): ManSpec['k'][]
  /** a fresh enemy force (the k-th of the battle): riflemen, machine gunners, bazooka men, tanks; and what kind of battle it is */
  force(k: number, o: { rifles: number; mg: number; bazooka: number; tanks: number }, battle: { goal: string; tier: string }): ForceMen[]
  /** the player's six squads. town: there are houses to fight over */
  roster(biome: Biome, town: boolean, survive: boolean): { id: string; start?: boolean }[]
  /** support: always this one, this one where there are houses, and the rest drawn from these (three in all) */
  powers: { always: PowerId; town: PowerId; others: PowerId[] }
  /** how many patches of thick woods each ground gets, if there's room */
  woods: Record<Biome, number>
  /** the player's reserves: light, normal, heavy enemy */
  reserves: { easy: number; medium: number; hard: number }
  /** on Hold maps, the last of the enemy give up when no more than this many are left (left out: they never do) */
  yields?: number
}

export const SKIRMISH_KIT: SkirmishKit = {
  guard: (n, mg, baz) => [...(mg ? ['mg' as const] : []), ...Array(Math.max(0, n - (mg ? 1 : 0) - (baz ? 1 : 0))).fill('rifle'), ...(baz ? ['bazooka' as const] : [])],
  force: (_k, o) => legacyMen(o),
  roster: (biome, town, survive) => [
    { id: 'rifles', start: true }, { id: 'rifles', start: true }, { id: 'mg', ...(survive ? { start: true } : {}) }, { id: 'bazooka' },
    { id: biome === 'urban' ? 'flame' : 'tank' }, { id: biome === 'urban' ? 'tank' : town ? 'flame' : 'rifles' },
  ],
  powers: { always: 'arty', town: 'napalm', others: ['uav', 'smoke', 'supply', 'air', 'heli', 'para'] },
  woods: { desert: 0, alpine: 0, swamp: 0, urban: 0 },
  reserves: { easy: 120, medium: 100, hard: 90 },
}
