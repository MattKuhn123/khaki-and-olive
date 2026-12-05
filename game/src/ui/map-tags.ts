// What floats over your squads on the map, and where the radio sits. Pure rules, so tests can read them.
import type { Activity } from '../sim/types'

/** full: letter + words on every squad. picked: letter on all, words only on the picked squad.
 *  letter: letter only. off: no tags. */
export type TagStyle = 'full' | 'picked' | 'letter' | 'off'

/** Does this squad's tag spell out what it is doing (DUG IN, PINNED!)? */
export const tagShowsWords = (style: TagStyle, picked: boolean) => style === 'full' || (style === 'picked' && picked)

/** How hot a squad is: hot = in the thick of it (pinned, attacking, convoy halted), busy = trading shots, calm = the rest. */
export type Heat = 'hot' | 'busy' | 'calm'
const HOT: Activity[] = ['pinned', 'attack', 'flank', 'pin', 'capture']
export const heatOf = (a: Activity): Heat => (HOT.includes(a) ? 'hot' : a === 'fighting' ? 'busy' : 'calm')

/** A letter-only badge turns orange whenever its squad is in a fight, so you still spot trouble at a glance. */
export const badgeAlarm = (h: Heat) => h !== 'calm'

/** Phones keep the radio as a strip under the map; laptops put it in the side panel, under Call in. */
export const radioHome = (phone: boolean): 'map' | 'panel' => (phone ? 'map' : 'panel')
