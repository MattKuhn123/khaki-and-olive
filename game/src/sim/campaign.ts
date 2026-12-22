// Campaign progress: which operations are open to play.
// Pure rules (no browser); main.ts feeds them the player's saved results.
import type { Campaign } from '../data/briefings'

/** A mission counts as won once the player has a win on file for it. Older saves have no `won`
 *  flag, but the Speed medal is only ever given for a win, so any Speed rank means a win too. */
export const isWon = (best: any): boolean => !!best && (best.won === true || best.speed > 0)

export type Lock = 'open' | 'locked'
export interface CampaignState {
  /** each chapter (a tab on the operations screen): open, or locked until the one before is cleared */
  chapters: Lock[]
  /** every built campaign mission: open (playable) or locked */
  missions: Record<string, Lock>
  /** every built mission in that chapter is won */
  cleared: boolean[]
}

/**
 * The unlock rules (the campaign is a list of chapters, set in the campaign lab; any number of
 * chapters, any number of operations in each, biomes mixed freely):
 * - The first chapter is open from the start.
 * - Inside an open chapter, built operations open one at a time, in list order: each one opens
 *   when every built operation above it is won. Won ones stay open to replay.
 * - A chapter opens when every built operation in the chapter before it is won.
 * - Slots still "in planning" (no mission built) never block anything; nor does an empty chapter.
 * - Playtest mode opens everything.
 */
export function campaignState(campaigns: Campaign[], built: Set<string>, won: (id: string) => boolean, playtest = false): CampaignState {
  const chapters: Lock[] = [], missions: Record<string, Lock> = {}, cleared: boolean[] = []
  let prevCleared: boolean = true
  for (const c of campaigns) {
    const open: boolean = playtest || prevCleared
    chapters.push(open ? 'open' : 'locked')
    let allWon = true
    for (const s of c.slots) {
      if (!('mission' in s) || !built.has(s.mission)) continue
      missions[s.mission] = playtest || (open && (allWon || won(s.mission))) ? 'open' : 'locked'
      if (!won(s.mission)) allWon = false
    }
    cleared.push(allWon)
    prevCleared = open && allWon
  }
  return { chapters, missions, cleared }
}

/** Missions that a win just opened: open now, locked before. */
export function newlyOpened(before: CampaignState, after: CampaignState): string[] {
  return Object.keys(after.missions).filter(id => after.missions[id] === 'open' && before.missions[id] === 'locked')
}

/** The mission whose win plays the ending: the slot the campaign lab flagged `finale` (the first one, if several). */
export function finaleId(campaigns: Campaign[]): string | null {
  for (const c of campaigns) for (const s of c.slots) if ('mission' in s && s.finale) return s.mission
  return null
}

/** What Skirmish offers, in the order clearing chapters opens it: each chapter cleared opens the next
 *  stretch of this list, spread evenly over however many chapters there are (so every chapter unlocks
 *  something, and Heavy is the last chapter's reward). Grounds are always open. */
export const SKIRMISH_LADDER: Array<{ k: 'tier' | 'goal'; v: string }> = [
  { k: 'tier', v: 'easy' }, { k: 'goal', v: 'hold' }, { k: 'tier', v: 'medium' }, { k: 'goal', v: 'destroy' },
  { k: 'goal', v: 'escort' }, { k: 'goal', v: 'survive' }, { k: 'tier', v: 'hard' },
]
/** The chapter number (1-based) whose clearing opens ladder step i. */
export const skirmishStepChapter = (i: number, chapterCount: number): number => chapterCount === 0 ? 0 : Math.floor(i * chapterCount / SKIRMISH_LADDER.length) + 1
export const SKIRMISH_WORDS = SKIRMISH_LADDER.map(s => s.v)

/** The even spread: what each chapter unlocks when the campaign lab hasn't set it. */
export function defaultUnlocks(chapterCount: number): string[][] {
  const out: string[][] = Array.from({ length: chapterCount }, () => [])
  SKIRMISH_LADDER.forEach((s, i) => { const c = skirmishStepChapter(i, chapterCount); if (c > 0) out[c - 1].push(s.v) })
  return out
}
/** What each chapter unlocks in Skirmish: the lists the campaign lab set (`unlocks` on a chapter), or the
 *  even spread when no chapter has one. */
export const chapterUnlocks = (campaigns: Array<{ unlocks?: string[] }>): string[][] =>
  campaigns.some(c => c.unlocks) ? campaigns.map(c => (c.unlocks ?? []).filter(w => SKIRMISH_WORDS.includes(w))) : defaultUnlocks(campaigns.length)

export interface SkirmishUnlocks { tiers: string[]; goals: string[]; /** locked tier/goal word -> chapter to clear */ clear: Record<string, number> }
/** A word opens when a chapter that lists it is cleared. A word no chapter lists is open from the start. */
export function skirmishUnlocks(cleared: boolean[], unlocks: string[][], playtest = false): SkirmishUnlocks {
  const out: SkirmishUnlocks = { tiers: [], goals: [], clear: {} }
  for (const s of SKIRMISH_LADDER) {
    const at = unlocks.map((u, c) => u.includes(s.v) ? c : -1).filter(c => c >= 0)
    const open = playtest || !at.length || at.some(c => cleared[c])
    if (open) (s.k === 'tier' ? out.tiers : out.goals).push(s.v); else out.clear[s.v] = at[0] + 1
  }
  return out
}
