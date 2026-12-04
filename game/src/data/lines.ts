// Radio chatter and on-map callouts that aren't tied to one mission.
// Mission-specific lines live in the mission file.
import type { OrderType } from './stats'

export const ORDER_NOUN: Record<OrderType, string> = { move: 'Move', attack: 'Attack', defend: 'Defend', recon: 'Recon', fallback: 'Fall back', suppress: 'Suppress', flank: 'Flank', escort: 'Escort' }
export const ORDER_ACK: Record<OrderType, string> = {
  move: 'Moving out.', attack: 'Going in.', defend: 'Digging in.', recon: 'Eyes out, going quiet.', fallback: 'Falling back to the trucks.',
  suppress: 'Pinning them down.', flank: "They're dug in. Going around.", escort: 'Sticking close.',
}
/** Map tag and squad card text for what a squad is doing. */
export const ACT_LABEL: Record<import('../sim/types').Activity, string> = {
  regroup: 'Regrouping', nosgt: 'No sergeant', pinned: 'Pinned!', fallback: 'Falling back', escort: 'Escorting', flank: 'Flanking', pin: 'Pinning',
  attack: 'Attacking', capture: 'Capturing', moving: 'Moving', fighting: 'Fighting', cover: 'In cover', waiting: 'Waiting',
}
export const ORDER_PHONE: Record<OrderType, string> = {
  move: '<b>Move:</b> steady, uses cover, stops to fight.',
  attack: '<b>Attack:</b> go after it. On a target, shoot it first. On an enemy objective, fight in and spread out to capture it.',
  defend: '<b>Defend:</b> dig in around a point and hold.',
  recon: '<b>Recon:</b> slow, sneaky, holds fire, sees far.',
  fallback: '<b>Fall back:</b> sprint to the trucks.',
  suppress: '<b>Suppress:</b> stay put and pour fire on it so it can barely shoot back.',
  flank: '<b>Flank:</b> sneak round to its open side, out of its sight, then hit it.',
  escort: '<b>Escort:</b> stick close to it and shoot anything that comes near.',
}

export const SPECIAL_ARRIVE: Record<string, string> = {
  mg: 'MG team up. Point us at their infantry.',
  bazooka: 'Bazookas ready. Show us some armor.',
  tank: 'Tank rolling. Bullets just bounce off us.',
  flame: 'Flamer here. Where do you want it hot?',
}

export const SPECIAL_HINT: Record<string, string> = {
  mg: '<b>MG team:</b> shreds riflemen and bazookas. Useless against tanks.',
  bazooka: '<b>Bazookas:</b> kill tanks. Rockets overshoot men, so keep them away from MGs.',
  tank: '<b>Tank:</b> bullets bounce off it, so it rolls over MG nests. Fears bazookas.',
  flame: '<b>Flamer:</b> burns men out of cover up close. Short-lived, use it to break a stubborn spot.',
}

export const POWER_INFO: Record<string, { name: string; short: string; what: string; hint: string; key: string }> = {
  uav: { name: 'UAV', short: 'UAV', key: 'u', what: 'Reveals olive in a wide circle for 15 s', hint: '<b>UAV:</b> tap the map. A drone shows every olive soldier in a wide ring for 15 seconds.' },
  smoke: { name: 'Smoke', short: 'Smoke', key: 's', what: 'A smoke cloud that blocks sight for 22 s', hint: '<b>Smoke:</b> tap the map. A cloud there blocks sight for about 20 seconds.' },
  supply: { name: 'Supply drop', short: 'Supply', key: 'c', what: 'Heals men nearby, instant respawns, specials ready sooner', hint: '<b>Supply drop:</b> tap where your men are. Heals them, their dead come back right away, and specials are ready 15 s sooner.' },
  arty: { name: 'Artillery', short: 'Arty', key: 'z', what: 'Seven shells around a spot', hint: '<b>Artillery:</b> tap the map. Seven shells land around that spot.' },
  napalm: { name: 'Napalm', short: 'Napalm', key: 'n', what: 'A line of fire that melts anyone in it', hint: '<b>Napalm:</b> tap the map. A line of fire through that spot melts the olive in it.' },
  para: { name: 'Paratroopers', short: 'Paras', key: 'p', what: 'Five men drop in where you tap', hint: '<b>Paratroopers:</b> tap the map. Five men drop there and hold it. They never respawn.' },
  air: { name: 'Airstrike', short: 'Air', key: 'x', what: 'A line of five big bombs', hint: '<b>Airstrike:</b> tap the map. A bomber drops a line of five bombs through that spot.' },
}
