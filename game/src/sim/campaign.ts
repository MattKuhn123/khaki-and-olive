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
      missions[s.mission] = playtest || (open && allWon) ? 'open' : 'locked'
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
