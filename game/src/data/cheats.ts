// Cheat codes: words typed into the Codes box in Settings. Each is a switch with a few numbers.
// Most change the battle (src/sim/sim.ts reads them); BRASS only opens every menu. Any code at all
// switches medals and Intel off for that win. The words players see are in ui-text (group `cheats`).
export const CHEAT_IDS = [
  'BRASS', 'IRONMEN', 'DOUBLETIME', 'DEEPPOCKETS',
  'GLASSJAW', 'MOLASSES', 'HORNETS', 'BLINDFOLD',
  'GIANTS', 'TINYTOTS', 'CROSSFIRE', 'M80S', 'DICEROLL', 'KABOOM',
] as const
export type CheatId = typeof CHEAT_IDS[number]
/** helpful, harmful or chaotic: only the order and the colour of the chips use this */
export const CHEAT_KIND: Record<CheatId, 'helpful' | 'harmful' | 'chaotic'> = {
  BRASS: 'helpful', IRONMEN: 'helpful', DOUBLETIME: 'helpful', DEEPPOCKETS: 'helpful',
  GLASSJAW: 'harmful', MOLASSES: 'harmful', HORNETS: 'harmful', BLINDFOLD: 'harmful',
  GIANTS: 'chaotic', TINYTOTS: 'chaotic', CROSSFIRE: 'chaotic', M80S: 'chaotic', DICEROLL: 'chaotic', KABOOM: 'chaotic',
}
export const CHEAT = {
  /** DOUBLETIME: your men's speed times this */ doubleTime: 2,
  /** MOLASSES: your men's speed times this */ molasses: 0.5,
  /** HORNETS: olive speed and rate of fire times this */ hornets: 2,
  /** BLINDFOLD: your men's sight times this */ blindfold: 0.4,
  /** GIANTS: everyone's body size, target size and speed times this */ giants: 1.7,
  /** TINYTOTS: the same, smaller */ tinyTots: 0.55,
  /** M80S: a death blasts this far, hurting this much (whoever is near) */ m80Radius: 38, m80Damage: 45,
  /** DICEROLL: seconds between random switches */ diceEvery: 30,
  /** KABOOM: every blast's radius and damage times these */ kaboomRadius: 1.7, kaboomDamage: 3,
} as const
/** The code a typed word means ("Iron men!" -> IRONMEN), or null. */
export function parseCheat(word: string): CheatId | null {
  const w = word.toUpperCase().replace(/[^A-Z0-9]/g, '')
  return (CHEAT_IDS as readonly string[]).includes(w) ? w as CheatId : null
}
/** DICEROLL never rolls itself or BRASS (a menu code has nothing to roll). */
export const DICE_POOL: CheatId[] = CHEAT_IDS.filter(c => c !== 'DICEROLL' && c !== 'BRASS')
/** Words a skirmish win can give away: every code but BRASS (that one stays a secret). */
export const FINDABLE: CheatId[] = CHEAT_IDS.filter(c => c !== 'BRASS')
/** The code word a skirmish win gives: a random one not found yet, or any once all are found. */
export function discoverCheat(found: readonly string[], rand: () => number = Math.random): CheatId {
  const fresh = FINDABLE.filter(c => !found.includes(c)), pool = fresh.length ? fresh : FINDABLE
  return pool[Math.floor(rand() * pool.length) % pool.length]
}
