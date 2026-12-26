// Every radio line and on-map callout that isn't tied to one mission, in one place.
// The radio lab (/radio/) shows each one with when it plays and lets you rewrite it; Send to game
// writes the new wording back into this file. Words in {braces} are blanks the game fills in:
// {s} a sector like C3, {n} a number, {squad} a squad's name, {place} an objective's name, and so on.
// src/data/line-info.ts says, for every line, when it plays and which blanks it may use.
// Lines that belong to one thing live with it: support powers in powers.ts (powers lab),
// briefings in maps.ts (map lab).
import type { Activity } from '../sim/types'
import type { OrderType } from './stats'
import { overlay } from './overlay'
import { LINES_CHANGES } from './pack-words'

export const LINES = {
  /** A squad answers your order straight away. These always show, however busy the radio is. */
  orders: {
    move: 'Moving out.',
    attack: 'Going in.',
    defend: 'Holding here.',
    defendArmor: 'Holding here.',
    suppress: 'Suppressing fire!',
    flank: "Flanking enemy position!",
    escort: 'Escorting.',
  },
  /** A squad (yours) talking about itself: chatter, folded and thinned when the radio is busy. */
  squad: {
    inPosition: 'In position.',
    inCover: 'In cover, eyes open.',
    fresh: 'Fresh squad, reporting in.',
    arrived: '{unit} on station.',
    manDown: 'Man down. {n} left.',
    shellHit: 'Shell hit! {n} left.',
    burning: "They're burning us!",
    lostOne: 'Lost one! {n} left.',
    lostGuard: 'We lost who we were guarding. Holding here.',
    targetDown: 'Target down.',
    onFlank: 'On their flank. Hitting them now!',
    capture: 'In the {place}. Taking it!',
    crate: 'Got their supplies. Patching up!',
    cpCrate: 'Support crate is ours!',
  },
  /** Sector talk: squads naming where they are. */
  sector: {
    attack: 'Moving to attack {s}!',
    defend: "Moving to defend {s}.",
    arriveAttack: 'In {s}. Clearing it!',
    arriveDefend: 'In {s}. Eyes open.',
    clear: '{s} clear. Holding!',
    clearArmor: '{s} clear. Holding here.',
    contact: 'Contact, {s}!',
    pinned: 'Pinned down in {s}!',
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
  /** A squad in trouble marks the map and asks for support (a red line that stays as long as the marker). */
  requests: {
    armor: 'Tank on us in {s}! Need {power}!',
    losing: "We're getting torn up in {s}! Need {power}, now!",
    pinned: 'Pinned in {s}! Requesting {power}!',
    blind: "Taking fire in {s} and we can't see them! Need {power}!",
    gone: "No support coming. We're on our own!",
  },
  /** HQ's news: losses, kills, objectives. */
  command: {
    tankLost: 'Tank down!',
    oliveTankRocket: 'Enemy tank brewed up!',
    oliveTank: 'Enemy tank is scrap!',
    lostAlly: 'We lost {squad}.',
    lostSpecial: 'We lost {squad}.',
    lostRifles: 'We lost {squad}.',
    truckDown: 'Truck down!',
    truckDownAboard: 'Truck down! {n} of the enemy never made it off.',
    captured: '{place} is ours! Hold it!',
    retaken: 'They took back the {place}! Take it back!',
    losing: "We're losing the {place}!",
    baseOverrun: 'They\'re overrunning our position!',
    baseThreat: 'Enemy at our base! Get back there!',
    crateDropped: 'They left supplies behind! Grab them to patch up a squad.',
    cpDropped: 'They dropped a support crate! Grab it for more points.',
    everyoneIn: 'All in! Send every last man!',
    outOfReserves: 'No men left and nothing in reserve!',
    diceOn: 'The dice are rolling: {code}!',
    diceOff: 'The dice are quiet.',
    uavDown: 'Flak got the UAV!',
    dropDown: 'Flak got the supply plane!',
    dropMissed: 'We missed the supplies!',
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
  /** HQ during a map's goals and olive steps (any map made in the map lab). */
  mission: {
    nextObjective: 'Good work holding. Next objective: the {place}, {s}. Move!',
    wave: 'Contact at {s}! Here they come!',
    waveWith: 'Contact at {s}! Here they come, with {with}!',
    cutOff: "Enemy at {s} can't get across. They're cut off!",
    cutOffArmor: "Their armor at {s} can't get across. It's cut off!",
    cutOffMen: "Enemy infantry at {s} can't get across.",
    mortarsAt: 'Incoming mortars on {s}! Spread out!',
    beamCharging: 'The lens is lighting up! Get out of the killzone!',
    beamFirst: 'It is turning toward us! Stay out of the light!',
    beamDown: 'The lens is dark! The light is out!',
    greatFirst: 'Something big is aiming at us! Get off the mark!',
    greatAim: 'It is aiming again! Get off the mark!',
    greatDown: 'Their big gun is quiet. It is ours!',
    mortarsOn: 'Mortars on the {place}! Spread out!',
    mortarsConvoy: 'Mortars on the convoy! Keep rolling!',
    mortars: 'Incoming mortars! Spread out!',
    targetBurning: '{target} is burning! {left} left.',
    lastTarget: '{target} is burning! That was the last one!',
    charges: 'Charges on the {target}! Keep the enemy off them for {secs} seconds!',
    convoyBridgeGone: 'Convoy, the bridge is gone! Take the long way round!',
    bridgeDownOurs: "Bridge is down! The enemy can't cross there now.",
    bridgeDownTheirs: 'They blew the bridge! Find another way over!',
    sappers: 'Sappers on the bridge in {s}! Get down there!',
    sappersMoving: 'Sappers moving on the bridge in {s}!',
    bridgeHits: 'The bridge is taking hits! Lose it and we need another way over!',
    reveal: "We're in their net! Enemy marked for {secs} seconds. Make it count!",
    convoyTruckDown: 'Truck down! {n} left. We need {need}!',
    convoyFinished: 'Another truck gone. The convoy is finished.',
  },
  /** Big banners across the map at turning points (a title and a line under it). */
  banners: {
    firstWave: { title: 'The enemy is coming', text: 'The first wave is coming in at {s}.' },
    armor: { title: 'Enemy armor', text: 'Tanks are coming.' },
    convoyArmor: { title: 'Enemy armor', text: 'A tank is coming for the convoy.' },
    nextObjective: { title: 'Take the {place}', text: 'Ground held. Now take the {place} in {s}.' },
    beam: { title: 'The lens wakes', text: 'A beam sweeps the field. Stay out of the killzone.' },
    great: { title: 'Heavy fire', text: 'The ground is marked before it lands. Move.' },
    everyoneIn: { title: 'All in', text: 'That is every man we have. Make it count.' },
    mortarsOn: { title: 'Mortars on the {place}', text: 'Enemy artillery is zeroing in. Spread out.' },
  },
  /** The convoy on escort maps: what it says, and the word on its squad card. */
  convoy: {
    contact: "Contact near the trucks! Holding until it's clear.",
    escort: 'We need an escort up here before we move.',
    outpost: 'The enemy still holds the outpost. Take it and we roll in.',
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
  /** Breaking into a fort (packs with siege engines): the answer to the order, the map words, and HQ when there is a way in. */
  siege: { aim: 'Aiming at that wall!', gate: 'On our way to the gate!', wall: 'On our way to that wall!', breach: 'WALL DOWN', gateDown: 'GATE DOWN', gateOpen: 'The gate is down. Go in!', wayIn: 'The wall is open. Go in!', gateLost: 'They broke our gate! Stop them there!', wallLost: 'They broke through our wall! Stop them there!' },
  /** Engineers on a job: the answer to your order, starting work, and done (radio + map word). */
  jobs: {
    blowBridge: { order: 'Moving to wire the bridge!', start: 'Charges going on the bridge. Keep them off us!', done: 'Fire in the hole! The bridge is gone.', callout: 'BRIDGE BLOWN' },
    blowBld: { order: 'Moving to rig that building!', start: 'Rigging the building. Cover us!', done: 'Fire in the hole! That building is rubble.', callout: 'BUILDING DOWN' },
    gate: { order: 'On our way to the gate!', start: 'Working the gate. Cover us!', done: 'Gate is open. Road is clear!', callout: 'GATE OPEN' },
    rebuild: { order: 'Moving to fix the bridge!', start: 'Hammering the bridge back together. Cover us!', done: 'Bridge is up. You can cross!', callout: 'BRIDGE UP' },
    mines: { order: 'Moving to sweep the minefield!', start: 'Sweeping for mines. Nobody walk in here!', done: 'Minefield is clear. Safe to cross!', callout: 'MINES CLEARED' },
    cut: { order: 'Moving up to cut the wire!', start: 'Cutting the wire. Cover us!', done: 'Wire is cut. Go, go, go!', callout: 'WIRE CUT' },
    traps: { order: 'Moving up to blow the tank traps!', start: 'Charges on the tank traps. Cover us!', done: 'Fire in the hole! Tank traps are down.', callout: 'TRAPS BLOWN' },
  },
  /** Khaki allies in the field (the blue-gray squads you don't control). */
  allies: {
    coming: "{squad} coming in at {s}.",
    cutOff: '{squad} are cut off in {s}! Get to them!',
    freed: "We're back in the fight!",
    freedMoving: "We're back in the fight. Moving out!",
    hunting: "Tank hunting. We'll take care of their armor!",
    huntDone: 'Their armor is scrap. {squad} pulling out. Good hunting!',
  },
  /** Words that pop up on the map for a moment. */
  callouts: {
    contact: 'CONTACT',
    pinned: 'PINNED',
    mine: 'MINE!',
    wireDown: 'WIRE DOWN',
    riflemenArrived: 'RIFLEMEN ARRIVED',
    specialArrived: '{unit} ARRIVED',
    manDown: 'MAN DOWN',
    specialLost: '{unit} LOST',
    oliveDown: 'ENEMY DOWN',
    friendlyFire: 'FRIENDLY FIRE',
    multiKill: 'MULTI KILL ×{n}',
    megaKill: 'MEGA KILL ×{n}',
    tankLost: 'TANK DESTROYED',
    oliveTank: 'ENEMY TANK DESTROYED',
    truckLost: 'TRUCK LOST',
    truckDestroyed: 'TRUCK DESTROYED',
    truckAboard: 'TRUCK DESTROYED · {n} ABOARD',
    captured: 'CAPTURED',
    cp: '+{n} SUPPORT',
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
    allyFreed: '{squad} FREED · +{n} SUPPORT',
    allyOut: '{squad} OUT',
    patchedUp: 'PATCHED UP',
    manBack: '+{n} BACK IN THE FIGHT',
    reinforcements: 'Reinforcements here',
  },
  /** Who is talking on the radio. Squads go by their own names (units lab). The game's code knows headquarters as
   *  'HQ' whatever it is called here: speaker() below swaps in the name when a line is shown. */
  speakers: {
    hq: 'HQ',
    gunship: 'Gunship',
    transport: 'Transport',
    bomber: 'Bomber',
    napalm: 'Napalm run',
    para: 'Para',
    convoy: 'Convoy',
    convoyBadge: 'V',
    two: '{squad} & {other}',
    more: '{squad} and {n} more',
  },
  /** Small words the game drops into the lines above and into support power lines. */
  words: {
    north: 'north', northEast: 'north-east', east: 'east', southEast: 'south-east',
    south: 'south', southWest: 'south-west', west: 'west', northWest: 'north-west',
    aPower: 'a {power}',
    mortars: 'mortars',
    targetOne: '{n} target',
    targetMany: '{n} targets',
  },
  /** Numbers as the radio says them; past twelve it uses figures. */
  numbers: {
    n0: 'no', n1: 'one', n2: 'two', n3: 'three', n4: 'four', n5: 'five', n6: 'six',
    n7: 'seven', n8: 'eight', n9: 'nine', n10: 'ten', n11: 'eleven', n12: 'twelve',
  },
  /** What a squad is doing, on its card and its map tag. */
  status: {
    regroup: 'Regrouping', pinned: 'Pinned!', escort: 'Escorting', flank: 'Flanking', pin: 'Pinning',
    attack: 'Attacking', capture: 'Capturing', moving: 'Moving', fighting: 'Fighting', cover: 'In cover', waiting: 'Waiting', working: 'Working',
  },
}
// a pack's own wording goes over these (pack-words.ts); the army men game changes nothing
overlay(LINES, LINES_CHANGES)

/** Fill a line's blanks: line('Contact, {s}!', { s: 'C3' }) gives 'Contact, C3!'. A blank with no value stays as it is. */
export function line(text: string, blanks: Record<string, string | number> = {}): string {
  return text.replace(/\{(\w+)\}/g, (m, k) => (k in blanks ? String(blanks[k]) : m))
}

/** A radio speaker's name as shown: the code's 'HQ' reads as whatever the radio lab or the pack calls it. */
export const speaker = (from: string): string => (from === 'HQ' ? LINES.speakers.hq : from)
/** A number in words, up to twelve: 3 gives 'three'. */
export const numberWord = (n: number): string => (LINES.numbers as Record<string, string>)[`n${n}`] ?? String(n)

// The names the rest of the game has always used.
export const ORDER_ACK: Record<OrderType, string> = LINES.orders
export const ORDER_ACK_ARMOR = { get defend() { return LINES.orders.defendArmor } }
export const ACT_LABEL: Record<Activity, string> = LINES.status
export const SECTOR_LINES = LINES.sector
export const REQUEST_LINES = LINES.requests
export const CHAT_MERGED: Record<string, string> = LINES.merged
