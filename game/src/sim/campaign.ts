// Campaign progress: which operations are open to play.
// Pure rules (no browser); main.ts feeds them the player's saved results.
import type { Campaign } from '../data/briefings'

/** A mission counts as won once the player has a win on file for it. Older saves have no `won`
 *  flag, but the Speed medal is only ever given for a win, so any Speed rank means a win too. */
export const isWon = (best: any): boolean => !!best && (best.won === true || best.speed > 0)

export type Lock = 'open' | 'locked'
export interface CampaignState {
  /** each campaign (biome) tab: open, or locked until the one before is cleared */
  biomes: Lock[]
  /** every built campaign mission: open (playable) or locked */
  missions: Record<string, Lock>
  /** every built mission in that campaign is won */
  cleared: boolean[]
}

/**
 * The unlock rules:
 * - The first campaign is open from the start.
 * - Inside an open campaign, built operations open one at a time, in list order: each one opens
 *   when every built operation above it is won. Won ones stay open to replay.
 * - A campaign opens when every built operation in the campaign before it is won.
 * - Slots still "in planning" (no mission built) never block anything.
 * - Playtest mode opens everything.
 */
export function campaignState(campaigns: Campaign[], built: Set<string>, won: (id: string) => boolean, playtest = false): CampaignState {
  const biomes: Lock[] = [], missions: Record<string, Lock> = {}, cleared: boolean[] = []
  let prevCleared: boolean = true
  for (const c of campaigns) {
    const open: boolean = playtest || prevCleared
    biomes.push(open ? 'open' : 'locked')
    let allWon = true
    for (const s of c.slots) {
      if (!('mission' in s) || !built.has(s.mission)) continue
      missions[s.mission] = playtest || (open && allWon) ? 'open' : 'locked'
      if (!won(s.mission)) allWon = false
    }
    cleared.push(allWon)
    prevCleared = open && allWon
  }
  return { biomes, missions, cleared }
}

/** Missions that a win just opened: open now, locked before. */
export function newlyOpened(before: CampaignState, after: CampaignState): string[] {
  return Object.keys(after.missions).filter(id => after.missions[id] === 'open' && before.missions[id] === 'locked')
}
