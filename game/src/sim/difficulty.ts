// Mission difficulty: a working label between Matt and Claude, never shown to players.
// Each tier names the toolkit a player needs to win:
//   Easy   = riflemen only, no powers
//   Medium = every unit type, no powers
//   Hard   = every unit type and the powers
// A mission's tier is measured by the bots: it is the smallest toolkit whose bot wins at least
// STATS.difficulty.winBar of its games. So a Medium mission is one the riflemen-only bot
// mostly loses and the all-units bot mostly wins. The map lab sets the tier a mission is MEANT to be;
// the bot report and the campaign lab show whether it really is.
import { STATS } from '../data/stats'
import type { BotStyle } from '../bot/bot'

export type Tier = 'easy' | 'medium' | 'hard'
export const TIERS: Tier[] = ['easy', 'medium', 'hard']
/** What each tier lets the player use, as the bot that plays that way. */
export const TOOLKIT: Record<Tier, BotStyle> = { easy: 'grunts', medium: 'army', hard: 'commander' }
export const TIER_LABEL: Record<Tier | 'too hard', string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard', 'too hard': 'Too hard' }
export const TOOLKIT_LABEL: Record<BotStyle, string> = { grunts: 'Riflemen only, no powers', army: 'All units, no powers', commander: 'All units and powers' }

/** The tier the bots earned: the first toolkit (easy first) that wins often enough. Win rates are 0..1. */
export function measuredTier(win: Partial<Record<BotStyle, number>>): Tier | 'too hard' {
  for (const t of TIERS) if ((win[TOOLKIT[t]] ?? 0) >= STATS.difficulty.winBar) return t
  return 'too hard'
}

/** Is a win this long (seconds) inside the target length? */
export const inTargetLength = (secs: number) => secs >= STATS.difficulty.winTime[0] && secs <= STATS.difficulty.winTime[1]
