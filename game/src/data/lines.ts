// Every radio line and on-map callout that isn't tied to one mission, in one place.
// The radio lab (/radio/) shows each one with when it plays and lets you rewrite it; Send to game
// writes the new wording back into this file. Words in {braces} are blanks the game fills in:
// {s} a sector like C3, {n} a number, {squad} a squad's name, {place} an objective's name, and so on.
// src/data/line-info.ts says, for every line, when it plays and which blanks it may use.
// Lines that belong to one thing live with it: support powers in powers.ts (powers lab), boot camp
// drills in the boot camp mission (map lab), briefings in maps.ts (map lab).
import type { Activity } from '../sim/types'
import type { OrderType } from './stats'

export const LINES = {
  /** A squad answers your order straight away. These always show, however busy the radio is. */
  orders: {
    move: 'Moving out.',
    attack: 'Going in.',
    defend: 'Holding here.',
    defendArmor: 'Holding here.',
    fallback: 'Falling back!',
    suppress: 'Pinning them down.',
    flank: "They're behind cover. Going around.",
    escort: 'Sticking close.',
  },
  /** A squad (yours) talking about itself: chatter, folded and thinned when the radio is busy. */
  squad: {
    inPosition: 'In position.',
    inCover: 'In cover, eyes open.',
    backAtPost: 'Back at the command post.',
    fresh: 'Fresh squad, reporting in.',
    arrived: '{unit} on station.',
    saved: 'Made it back. Ready to go again.',
    manDown: 'Man down. {n} left.',
    shellHit: 'Shell hit! {n} left.',
    burning: "They're burning us!",
    lostOne: 'Lost one! {n} left.',
    lostGuard: 'We lost who we were guarding. Holding here.',
    targetDown: 'Target down.',
    onFlank: 'On their flank. Hitting them now!',
    capture: 'In the {place}. Taking it!',
  },
  /** Sector talk: squads naming where they are. */
  sector: {
    attack: 'Moving on {s}!',
    defend: "Heading for {s}. We'll hold it.",
    arriveAttack: 'In {s}. Clearing it!',
    arriveDefend: 'In {s}. Eyes open.',
    clear: '{s} clear. Holding!',
    clearArmor: '{s} clear. Holding here.',
    contact: 'Contact, {s}!',
    pinned: 'Pinned down in {s}!',
  },
  /** A special squad's first words when it reaches the field. */
  specialArrive: {
    mg: 'MG team up. Point us at their infantry.',
    bazooka: 'Bazookas ready. Show us some armor.',
    tank: 'Tank rolling. Bullets just bounce off us.',
    flame: 'Flamer here. Where do you want it hot?',
    engineer: 'Engineers up. Show us the job.',
  },
  /** When several squads say the same thing at once the radio folds them into one line.
   *  {s} becomes every sector named, like "C3, D4". A kind not listed here never folds. */
  merged: {
    contact: 'Contact, {s}!',
    pinned: 'Pinned down in {s}!',
    clear: '{s} clear. Holding!',
    clearArmor: '{s} clear. Holding here.',
    inAttack: 'In {s}. Clearing it!',
    inDefend: 'In {s}. Eyes open.',
    down: 'Taking casualties!',
    fresh: 'Fresh squads, reporting in.',
    arrive: 'Reinforcements on station.',
  },
  /** Command calls out a newly spotted olive threat and what beats it (a red line), with a word on the map. */
  threats: {
    armor: { radio: 'Armor in {s}! Bazookas up front!', callout: 'ENEMY ARMOR' },
    mg: { radio: 'Machine gun in {s}! Send a tank at it!', callout: 'ENEMY MG' },
    bazooka: { radio: 'Bazookas in {s}! Keep tanks back, MGs on them!', callout: 'ENEMY BAZOOKAS' },
    flame: { radio: 'Flamer in {s}! Shoot him before he closes!', callout: 'ENEMY FLAMER' },
  },
  /** A squad in trouble pops a flare and asks for support (a red line that stays until answered). */
  requests: {
    armor: 'Tank on us in {s}! Flare is up, need {power}!',
    losing: "We're getting torn up in {s}! Need {power}, now!",
    pinned: 'Pinned in {s}! Flare is up, requesting {power}!',
    blind: "Taking fire in {s} and we can't see them! Need {power}!",
    gone: "Flare's out. We'll make do.",
  },
  /** Command's news: losses, kills, objectives. */
  command: {
    tankLost: 'Tank down! Get another one rolling!',
    oliveTankRocket: 'Olive tank brewed up! Nice shooting, bazookas!',
    oliveTank: 'Olive tank is scrap! Keep pushing!',
    lostAlly: 'We lost {squad}.',
    lostSpecial: 'We lost {squad}. Make it count.',
    lostRifles: 'We lost {squad}. Send the next squad in!',
    truckDown: 'Truck down!',
    truckDownAboard: 'Truck down! {n} olive never made it off.',
    captured: '{place} is ours! Hold it!',
    retaken: 'They took back the {place}! Take it again!',
    losing: "We're losing the {place}! Hold on!",
    baseOverrun: 'They overran the trucks!',
    baseThreat: 'Olive at the trucks! Get back there!',
    outOfReserves: 'No men left and nothing in reserve. That is the war.',
    uavDown: 'Flak got the UAV! Lost the picture.',
    dropDown: 'Flak got the supply plane! No drop.',
    dropMissed: 'Supplies down. Nobody was there to grab them.',
    flakCrewDown: 'Flak crew is down. The sky over there is ours.',
    flakScrap: 'Flak gun is scrap! Air support is clear over there.',
  },
  /** Pilots: planes hit by flak and the gunship. */
  air: {
    transportHit: "Flak! We're hit! Jump, jump!",
    planeHit: "Flak! We're hit! Going down!",
    gunshipDone: 'Winchester. Heading home.',
    gunshipDown: "We're hit! Going down!",
    gunshipBreak: 'Taking fire! Breaking off!',
  },
  /** Command during a map's goals and olive steps (any map made in the map lab). */
  mission: {
    nextObjective: 'Good work holding. Next objective: the {place}, {s}. Move!',
    wave: 'Contact at {s}! Here they come!',
    waveWith: 'Contact at {s}! Here they come, with {with}!',
    cutOff: "Olive at {s} can't get across. They're cut off!",
    cutOffArmor: "Their armor at {s} can't get across. It's cut off!",
    cutOffMen: "Olive infantry at {s} can't get across.",
    mortarsAt: 'Incoming mortars on {s}! Spread out!',
    beamCharging: 'The lens is lighting up! Get out of the wedge!',
    beamFirst: 'It is turning toward us! Stay out of the light!',
    beamDown: 'The lens is dark! The light is out!',
    mortarsOn: 'Mortars on the {place}! Spread out!',
    mortarsConvoy: 'Mortars on the convoy! Keep rolling!',
    mortars: 'Incoming mortars! Spread out!',
    targetBurning: '{target} is burning! {left} left.',
    lastTarget: '{target} is burning! That was the last one!',
    charges: 'Charges on the {target}! Keep olive off them for {secs} seconds!',
    convoyBridgeGone: 'Convoy, the bridge is gone! Take the long way round!',
    bridgeDownOurs: "Bridge is down! Olive can't cross there now.",
    bridgeDownTheirs: 'They blew the bridge! Find another way over!',
    sappers: 'Sappers on the bridge in {s}! Get down there!',
    sappersMoving: 'Sappers moving on the bridge in {s}!',
    bridgeHits: 'The bridge is taking hits! Lose it and we need another way over!',
    reveal: "We're in their net! Olive marked for {secs} seconds. Make it count!",
    convoyTruckDown: 'Truck down! {n} left. We need {need}!',
    convoyFinished: 'Another truck gone. The convoy is finished.',
  },
  /** Big banners across the map at turning points (a title and a line under it). */
  banners: {
    firstWave: { title: 'Olive is coming', text: 'The first wave is coming in at {s}.' },
    armor: { title: 'Olive armor', text: 'Tanks are coming. Get bazookas up front.' },
    convoyArmor: { title: 'Olive armor', text: 'A tank is coming for the convoy. Get bazookas up front.' },
    nextObjective: { title: 'Take the {place}', text: 'Ground held. Now take the {place} in {s}.' },
    beam: { title: 'The lens wakes', text: 'A beam sweeps the field. Stay out of the wedge.' },
    mortarsOn: { title: 'Mortars on the {place}', text: 'Olive artillery is zeroing in. Spread out.' },
  },
  /** The convoy on escort maps: what it says, and the word on its squad card. */
  convoy: {
    contact: "Contact near the trucks! Holding until it's clear.",
    escort: 'We need an escort up here before we move.',
    outpost: 'The outpost is still olive. Take it and we roll in.',
    traps: 'Tank traps across the road! Get engineers up here to blow them.',
    arrived: 'Convoy is in. Supplies delivered!',
    go: 'Road is clear. Moving.',
  },
  convoyStatus: {
    contact: 'HALTED: CONTACT',
    escort: 'WAITING FOR ESCORT',
    traps: 'HALTED: TANK TRAPS',
    outpost: 'WAITING: TAKE THE OUTPOST',
    arrived: 'DELIVERED',
    go: 'ROLLING',
  },
  /** Engineers on a job: the answer to your order, starting work, and done (radio + map word). */
  jobs: {
    blowBridge: { order: 'Moving to wire the bridge!', start: 'Charges going on the bridge. Keep them off us!', done: 'Fire in the hole! The bridge is gone.', callout: 'BRIDGE BLOWN' },
    blowBld: { order: 'Moving to rig that building!', start: 'Rigging the building. Cover us!', done: 'Fire in the hole! That building is rubble.', callout: 'BUILDING DOWN' },
    gate: { order: 'On our way to the gate!', start: 'Working the gate. Cover us!', done: 'Gate is open. Road is clear!', callout: 'GATE OPEN' },
    rebuild: { order: 'Moving to fix the bridge!', start: 'Hammering the bridge back together. Cover us!', done: 'Bridge is up. You can cross!', callout: 'BRIDGE UP' },
    mines: { order: 'Moving to sweep the minefield!', start: 'Sweeping for mines. Nobody walk in here!', done: 'Minefield is clear. Safe to walk!', callout: 'MINES CLEARED' },
    cut: { order: 'Moving up to cut the wire!', start: 'Cutting the wire. Cover us!', done: 'Wire is cut. Go, go, go!', callout: 'WIRE CUT' },
    traps: { order: 'Moving up to blow the tank traps!', start: 'Charges on the tank traps. Cover us!', done: 'Fire in the hole! Tank traps are down. Armor can roll.', callout: 'TRAPS BLOWN' },
  },
  /** Khaki allies in the field (the blue-gray squads you don't control). */
  allies: {
    coming: "{squad} coming in at {s}. They're with us.",
    cutOff: '{squad} are cut off in {s}! Get to them!',
    freed: "Good to see you! We're back in the fight!",
    freedMoving: "Good to see you! We're back in the fight. Moving out!",
    hunting: "Tank hunting. We'll take care of their armor!",
    huntDone: 'Their armor is scrap. {squad} pulling out. Good hunting!',
  },
  /** Words that pop up on the map for a moment. */
  callouts: {
    contact: 'CONTACT',
    pinned: 'PINNED',
    flare: 'FLARE',
    mine: 'MINE!',
    wireDown: 'WIRE DOWN',
    riflemenArrived: 'RIFLEMEN ARRIVED',
    specialArrived: '{unit} ARRIVED',
    backInReserve: 'BACK IN RESERVE',
    manDown: 'MAN DOWN',
    specialLost: '{unit} LOST',
    oliveDown: 'OLIVE DOWN',
    friendlyFire: 'FRIENDLY FIRE',
    multiKill: 'MULTI KILL ×{n}',
    megaKill: 'MEGA KILL ×{n}',
    tankLost: 'TANK DESTROYED',
    oliveTank: 'OLIVE TANK DESTROYED',
    truckLost: 'TRUCK LOST',
    truckDestroyed: 'TRUCK DESTROYED',
    truckAboard: 'TRUCK DESTROYED · {n} ABOARD',
    captured: 'CAPTURED',
    cp: '+{n} CP',
    targetDestroyed: '{target} DESTROYED',
    bridgeBlown: 'BRIDGE BLOWN',
    sappers: 'SAPPERS',
    convoyHalted: 'CONVOY HALTED',
    shotDown: 'SHOT DOWN',
    uavDown: 'UAV SHOT DOWN',
    dropDown: 'SUPPLY PLANE DOWN',
    gunshipDown: 'GUNSHIP DOWN',
    flakSilenced: 'FLAK SILENCED',
    flakDestroyed: 'FLAK GUN DESTROYED',
    allyFreed: '{squad} FREED · +{n} CP',
    allyOut: '{squad} OUT',
    reinforcements: 'Reinforcements here',
  },
  /** What a squad is doing, on its card and its map tag. */
  status: {
    regroup: 'Regrouping', pinned: 'Pinned!', fallback: 'Falling back', escort: 'Escorting', flank: 'Flanking', pin: 'Pinning',
    attack: 'Attacking', capture: 'Capturing', moving: 'Moving', fighting: 'Fighting', cover: 'In cover', waiting: 'Waiting', working: 'Working',
  },
}

/** Fill a line's blanks: line('Contact, {s}!', { s: 'C3' }) gives 'Contact, C3!'. A blank with no value stays as it is. */
export function line(text: string, blanks: Record<string, string | number> = {}): string {
  return text.replace(/\{(\w+)\}/g, (m, k) => (k in blanks ? String(blanks[k]) : m))
}

// The names the rest of the game has always used.
export const ORDER_ACK: Record<OrderType, string> = LINES.orders
export const ORDER_ACK_ARMOR = { get defend() { return LINES.orders.defendArmor } }
export const ACT_LABEL: Record<Activity, string> = LINES.status
export const SECTOR_LINES = LINES.sector
export const SPECIAL_ARRIVE: Record<string, string> = LINES.specialArrive
export const THREAT_LINES: Record<string, { radio: string; callout: string }> = LINES.threats
export const REQUEST_LINES = LINES.requests
export const CHAT_MERGED: Record<string, string> = LINES.merged
