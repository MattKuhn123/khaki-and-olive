// Radio chatter and on-map callouts that aren't tied to one mission.
// Mission-specific lines live in the mission file.
import type { OrderType } from './stats'

export const ORDER_ACK: Record<OrderType, string> = {
  move: 'Moving out.', attack: 'Going in.', defend: 'Digging in.', fallback: 'Falling back!',
  suppress: 'Pinning them down.', flank: "They're dug in. Going around.", escort: 'Sticking close.',
}
/** Tanks never dig in, so they say something else when told to hold. */
export const ORDER_ACK_ARMOR = { defend: 'Holding here.' }
/** Map tag and squad card text for what a squad is doing. */
export const ACT_LABEL: Record<import('../sim/types').Activity, string> = {
  regroup: 'Regrouping', pinned: 'Pinned!', fallback: 'Falling back', escort: 'Escorting', flank: 'Flanking', pin: 'Pinning',
  attack: 'Attacking', capture: 'Capturing', moving: 'Moving', fighting: 'Fighting', cover: 'In cover', waiting: 'Waiting', dugin: 'Dug in', working: 'Working',
}
/** What a squad says about its sector orders. {s} is the sector's name, like C3. */
export const SECTOR_LINES = {
  attack: 'Moving on {s}!',
  defend: "Heading for {s}. We'll hold it.",
  arriveAttack: 'In {s}. Clearing it!',
  arriveDefend: 'In {s}. Eyes open.',
  clear: '{s} clear. Digging in!',
  clearArmor: '{s} clear. Holding here.',
  dugIn: 'Dug in at {s}.',
  contact: 'Contact, {s}!',
  pinned: 'Pinned down in {s}!',
}
export const SPECIAL_ARRIVE: Record<string, string> = {
  mg: 'MG team up. Point us at their infantry.',
  bazooka: 'Bazookas ready. Show us some armor.',
  tank: 'Tank rolling. Bullets just bounce off us.',
  flame: 'Flamer here. Where do you want it hot?',
  engineer: 'Engineers up. Show us the job.',
}

export const SPECIAL_HINT: Record<string, string> = {
  mg: '<b>MG team:</b> shreds riflemen and bazookas. Useless against tanks.',
  bazooka: '<b>Bazookas:</b> kill tanks. Rockets overshoot men, so keep them away from MGs.',
  tank: '<b>Tank:</b> bullets bounce off it, so it rolls over MG nests. Fears bazookas.',
  flame: '<b>Flamer:</b> burns men out of cover up close. Short-lived, use it to break a stubborn spot.',
  engineer: '<b>Engineers:</b> hold on a bridge, gate, building or minefield to blow it, open it, fix it or clear it. Pistols only: keep riflemen round them.',
}


/** Command calls out a newly spotted olive threat and what beats it. {s}: its sector. */
export const THREAT_LINES: Record<string, { radio: string; callout: string }> = {
  armor: { radio: 'Armor in {s}! Bazookas up front!', callout: 'ENEMY ARMOR' },
  mg: { radio: 'Machine gun in {s}! Send a tank at it!', callout: 'ENEMY MG' },
  bazooka: { radio: 'Bazookas in {s}! Keep tanks back, MGs on them!', callout: 'ENEMY BAZOOKAS' },
  flame: { radio: 'Flamer in {s}! Shoot him before he closes!', callout: 'ENEMY FLAMER' },
}

/** A squad in trouble popping a flare for support. {s}: sector of the flare, {power}: what it wants. */
export const REQUEST_LINES = {
  armor: 'Tank on us in {s}! Flare is up, need {power}!',
  dug: "They're dug in at {s}! Flare's on them, send {power}!",
  losing: "We're getting torn up in {s}! Need {power}, now!",
  pinned: 'Pinned in {s}! Flare is up, requesting {power}!',
  blind: "Taking fire in {s} and we can't see them! Need {power}!",
  gone: "Flare's out. We'll make do.",
}

/** When several squads say the same thing at once the radio folds them into one line.
 *  {s} becomes every sector named, like "C3, D4". A kind not listed here never folds. */
export const CHAT_MERGED: Record<string, string> = {
  contact: 'Contact, {s}!',
  pinned: 'Pinned down in {s}!',
  dugin: 'Dug in at {s}.',
  clear: '{s} clear. Digging in!',
  clearArmor: '{s} clear. Holding here.',
  inAttack: 'In {s}. Clearing it!',
  inDefend: 'In {s}. Eyes open.',
  down: 'Taking casualties!',
  fresh: 'Fresh squads, reporting in.',
  arrive: 'Reinforcements on station.',
}
