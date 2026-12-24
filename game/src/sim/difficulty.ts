// Mission difficulty: a working label between Matt and Claude, never shown to players.
// It says how closely you have to watch the battle to win (Matt, 2026-12-24). Three bots play the mission as it
// is, with its own squads and powers, and only differ in how often they give orders (STATS.difficulty.orderEvery):
//   Easy   = the relaxed bot wins it (an order round every 40 s)
//   Medium = it takes the steady bot (every 15 s)
//   Hard   = it takes the commander, who never looks away
// A mission's tier is the slowest bot that wins at least STATS.difficulty.winBar of its games. The map lab sets
// the tier a mission is MEANT to be; the bot report and the campaign lab show whether it really is.
import { STATS } from '../data/stats'
import type { BotStyle } from '../bot/bot'

export type Tier = 'easy' | 'medium' | 'hard'
export const TIERS: Tier[] = ['easy', 'medium', 'hard']
/** The bot whose pace is enough to win each tier. */
export const TIER_BOT: Record<Tier, BotStyle> = { easy: 'relaxed', medium: 'steady', hard: 'commander' }
export const TIER_LABEL: Record<Tier | 'too hard', string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard', 'too hard': 'Too hard' }
const every = (b: BotStyle) => `orders every ${STATS.difficulty.orderEvery[b]} s`
export const BOT_LABEL: Record<BotStyle, string> = { commander: 'Commander bot (never looks away)', steady: `Steady bot (${every('steady')})`, relaxed: `Relaxed bot (${every('relaxed')})` }

/** The tier the bots earned: the slowest bot that wins often enough. Win rates are 0..1. */
export function measuredTier(win: Partial<Record<BotStyle, number>>): Tier | 'too hard' {
  for (const t of TIERS) if ((win[TIER_BOT[t]] ?? 0) >= STATS.difficulty.winBar) return t
  return 'too hard'
}

/** Is a win this long (seconds) inside the target length? */
export const inTargetLength = (secs: number) => secs >= STATS.difficulty.winTime[0] && secs <= STATS.difficulty.winTime[1]

/** A fair number of reserves, from what the bot used up in each game it won: enough for 9 wins in 10, plus a fifth
 *  to spare for a player's own mistakes, rounded up to the next 5. Null without a win to go by. */
export function fairReserves(used: number[]): number | null {
  if (!used.length) return null
  const u = used.slice().sort((a, b) => a - b)
  return Math.max(10, Math.ceil((u[Math.ceil(0.9 * u.length) - 1] * 1.2) / 5 - 1e-9) * 5)
}
