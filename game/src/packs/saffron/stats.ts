// =====================================================================
// SAFFRON & VIOLET: every balance number in the game lives in this file.
// The four kinds of soldier keep the ids the engine knows its own four by, because they do the same jobs in the same
// triangle: rifle = man-at-arms, mg = archer, bazooka = pikeman, tank = mounted knight.
//
// Edit freely. Times are in seconds, distances in map pixels (the whole
// Sandbox map is 1500 x 950), speeds in pixels per second, health in
// hit points (a rifleman has 100). Rebuild and the game, the tests and the
// balance bots all pick up the new values.
//
// After a change, run `npm run balance` to see how the bots fare.
// Every number here must be named by a rule in test/ (RULEBOOK.md); `npm test`
// fails if you add one without a rule.
// =====================================================================

// Building blocks. A unit is a recipe: a body (which plastic sculpt and map icon it uses,
// and how it poses), a weapon, and a few traits. A weapon belongs to a family that says
// how it fires. New units and weapons can mix these freely (the unit lab at /units/).
/** bullet: aimed single shots. burst: machine-gun bursts that pin. rocket: a flying rocket that blasts.
 *  flame: a short cone that never misses. shell: a tank shell that blasts where it lands.
 *  Only packs arm anyone with these: blade: a hand weapon, its men run at what they see. arrow: a slow shot that arcs over. */
export type Family = 'bullet' | 'burst' | 'rocket' | 'flame' | 'shell' | 'blade' | 'arrow' | 'siege'
/** infantry: one soldier sculpt for every man on foot; the weapon in his hands (`carry`) and his stance say the rest. tank: a tank. */
export type Body = 'infantry' | 'tank'
/** The weapon in a soldier's hands and how he holds it. rifle: kneels to fire. mg: lies prone to fire. bazooka: kneels with a tube.
 *  flame: tanks on the back, fires standing. engineer: shovel over the shoulder, kneels to dig and hammer on a job.
 *  sword, pike, bow, lance (a rider on his horse): only a pack that sculpts them has these (data/sculpts.ts). */
export type Hand = 'rifle' | 'mg' | 'bazooka' | 'flame' | 'engineer' | 'sword' | 'pike' | 'bow' | 'lance' | 'sabre' | 'ram' | 'catapult' | 'firepot' | 'pick'
export type Posture = 'stand' | 'kneel' | 'prone'
export interface UnitRow {
  name: string; hp: number; speed: number; sight: number; weapon: string; armor: 'soft' | 'armor'; size: number; profile: number
  body: Body
  /** Infantry: the weapon he holds (its grip, arms and extras are drawn from it). Look only: `weapon` decides how he fights. Default rifle. */
  carry?: Hand
  /** Infantry: how he stands moving and firing, set in the unit lab's Look tab (Posing); leave out for what his weapon usually does (rifle kneels to fire, MG lies prone ...). */
  stance?: { walk: Posture; fire: Posture }
  grenades?: boolean // lobs grenades at tanks that come close (STATS.grenade)
  /** a siege engine (src/sim/siege.ts): a ram that pounds walls, or a thrower of stones. Only comes on maps with walls. */
  engine?: 'ram' | 'thrower'
  /** breaks any wall with the tools in his hands, given time (siege.ts). Only comes on maps with walls. */
  sapper?: boolean
  engineer?: boolean // does engineer jobs on the map: blow bridges and buildings, open gates, rebuild bridges, clear mines (STATS.engineers)
  // Its own words (the radio lab and the unit lab edit them):
  /** what the radio calls several of them ("machine guns"); default the name with an s */
  plural?: string
  /** HQ's radio line when the enemy has one and you first see it ({s} = the sector). Leave out to say nothing. */
  spotted?: string
  /** the word over it on the map when spotted (with `spotted`) */
  callout?: string
  /** HQ's radio line when you lose one of yours (vehicles; men go unsaid) */
  lost?: string
}
export interface SpecialRow {
  label: string; short: string; beats: string; men: string[]; cost: number; cooldown: number; firstReady: number
  /** the enemy units this squad is strong against: the test bot calls it when it sees them */
  counters?: string[]
  /** the squad's first words on the radio when it reaches the field */
  arrive?: string
}
/** A weapon row. Only the fields that apply to a weapon appear on it. */
export interface Weapon {
  fires: Family
  range: number; cooldown: number; damage: number; vsArmor: number
  accuracy?: number; falloff?: number; vsSoftAccuracy?: number; suppress?: number
  burst?: number; burstGap?: number; splash?: number; splashDamage?: number; setup?: boolean
  /** Damage multiplier against single kinds of unit (left out: 1). Its men also go for the ones they beat. */
  vs?: Record<string, number>
  /** blade: how far off an enemy pulls him away from where he is walking, and how far from his post he goes after one (src/sim/melee.ts) */
  notice?: number; leash?: number
  /** blade: a blow struck after `after` seconds on the move does `mult` times the damage and shoves the man `push` px */
  charge?: { after: number; mult: number }
  /** blade: a charge gains nothing against a man holding this */
  braced?: boolean
  /** a rider's: an archer with him this close (px) has eyes for nobody else, so a charge breaks up a volley */
  scatters?: number
  /** arrow: how fast it flies, px a second */
  flight?: number
  /** arrow: it is a pot of fire. Where it comes down the ground burns: `radius` px wide, `burn` seconds, `damage` a quarter second */
  fire?: { radius: number; burn: number; damage: number }
  /** what a blow or a stone takes off a wall. Men with blades only hurt gates; siege engines break any stretch. */
  wall?: number
  /** a thrower: nothing nearer than this, px, and how far off its stones land, px */
  near?: number; scatter?: number
  /** Settings of this one weapon that differ from its family's (STATS.families): a new kind of gun without code. */
  behave?: Partial<Behaviour>
}
/** How a weapon behaves, apart from its numbers. Every family has a full set (STATS.families); a weapon can override single fields. */
export interface Behaviour {
  /** instant: the shot lands at once. rocket: a rocket flies (STATS.rocketSpeed) and blasts. cone: a flame spray that never misses and ignores cover.
   *  melee: a blow at arm's length, no cover from it. arrow: flies over, harms where it comes down. */
  travel: 'instant' | 'rocket' | 'cone' | 'melee' | 'arrow' | 'none'
  /** tracer and sound: a rifle crack, a low machine-gun rattle, or a cannon boom */
  sound: 'rifle' | 'mg' | 'cannon'
  /** an instant shot blasts where it lands (uses the weapon's splash and splashDamage). A rocket always blasts. */
  blast: boolean
  /** a miss keeps flying and can hit the next enemy on its line (STATS.stray) */
  strays: boolean
  /** squads with it pin an enemy down instead of rushing it (the Suppress order) */
  pins: boolean
  /** squads with it charge straight in; false lets a squad sneak round an enemy dug in behind cover */
  charges: boolean
  /** shoots at gunships in reach */
  hitsHeli: boolean
  /** olive carriers of it go for supply trucks first (STATS.convoy.bazookaPull) */
  huntsCargo: boolean
  /** what other units take it for when picking targets (likeVsMG, likeVsBazooka) and hints: none, mg, bazooka or flame. HQ's spotting words are the unit's own (UnitRow.spotted). */
  callsAs: 'none' | 'mg' | 'bazooka' | 'flame'
  /** sees targets this many times its range, and walks up to reach them when above 1 */
  sightReach: number
  /** the distance band it likes to fight from (0 = the standard one for its range). Against tanks it uses the armor band. */
  bandMin: number; bandMax: number; bandArmorMin: number; bandArmorMax: number
  /** what it prefers to shoot, as a nudge to the target score (lower = more wanted, in pixels of distance) */
  likeSoft: number; likeArmor: number; likeVsMG: number; likeVsBazooka: number
}

export const STATS = {
  // ---------------- Soldiers and vehicles ----------------
  // armor: "soft" men take full damage; "armor" (tanks) multiplies incoming
  // damage by the weapon's vsArmor number. profile: how easy to hit (machine
  // gunners lie prone, so they are smaller targets). size: body radius; units
  // can't stand closer together than their two sizes added up.
  units: {
    rifle:   { name: 'Man-at-arms', hp: 100, speed: 24, sight: 195, weapon: 'sword', armor: 'soft', size: 5, profile: 0.85, body: 'infantry', carry: 'sword', plural: 'men-at-arms' },
    mg:      { name: 'Archer',      hp: 90,  speed: 22, sight: 235, weapon: 'bow',   armor: 'soft', size: 5, profile: 1.05, body: 'infantry', carry: 'bow', plural: 'archers', spotted: 'Archers in {s}, my lord. Ride them down!', callout: 'ARCHERS' },
    bazooka: { name: 'Pikeman',     hp: 120, speed: 20, sight: 195, weapon: 'pike',  armor: 'soft', size: 5, profile: 1.1, body: 'infantry', carry: 'pike', plural: 'pikemen', spotted: 'Pikes in {s}, my lord. Leave them to the archers!', callout: 'PIKES' },
    tank:    { name: 'Knight',      hp: 245, speed: 45, sight: 215, weapon: 'lance', armor: 'soft', size: 9, profile: 1, body: 'infantry', carry: 'lance', plural: 'knights', spotted: 'Riders in {s}, my lord! Bring up the pikes!', callout: 'KNIGHTS' },
    // Light horse: fast and thinly clad. They ride down archers and wreck siege engines, and lose to anyone who stands his ground.
    horse:   { name: 'Light rider', hp: 130, speed: 60, sight: 250, weapon: 'sabre', armor: 'soft', size: 8, profile: 0.95, body: 'infantry', carry: 'sabre', plural: 'light horse', spotted: 'Light horse in {s}, my lord. Pikes and swords will stop them!', callout: 'LIGHT HORSE' },
    // Siege engines (src/sim/siege.ts). Each is one piece with its crew. The ram's roof keeps arrows off; blades wreck it.
    ram:      { name: 'Battering ram', hp: 560, speed: 19, sight: 170, weapon: 'ram', armor: 'soft', size: 13, profile: 1.2, body: 'infantry', carry: 'ram', engine: 'ram', plural: 'battering rams', spotted: 'A ram in {s}, my lord! Riders or swords can wreck it.', callout: 'RAM', lost: 'Our ram is firewood, my lord!' },
    catapult: { name: 'Catapult',      hp: 260, speed: 15, sight: 230, weapon: 'catapult', armor: 'soft', size: 13, profile: 1, body: 'infantry', carry: 'catapult', engine: 'thrower', plural: 'catapults', spotted: 'A catapult in {s}, my lord! Riders can reach it first.', callout: 'CATAPULT', lost: 'They wrecked our catapult, my lord!' },
    // The forest's men. Fire-pots burn whoever stands close together; sappers cut through any wall, given time.
    firepot: { name: 'Fire-pot thrower', hp: 105, speed: 23, sight: 200, weapon: 'firepot', armor: 'soft', size: 5, profile: 1, body: 'infantry', carry: 'firepot', plural: 'fire-pot throwers', spotted: 'Fire-pots in {s}, my lord! Ride them down, and do not stand close together.', callout: 'FIRE-POTS' },
    sapper:  { name: 'Sapper',           hp: 115, speed: 24, sight: 190, weapon: 'pick',    armor: 'soft', size: 5, profile: 0.95, body: 'infantry', carry: 'pick', sapper: true, engineer: true, plural: 'sappers' },
  } as Record<string, UnitRow>,

  // ---------------- Weapons ----------------
  // Killing is slow on purpose (Matt 2026-12-25): swordsmen sent into archers by mistake must live until cavalry from half a map away arrives.
  // Every weapon has: range (how far it shoots), cooldown (seconds between
  // shots or bursts), damage (per hit) and vsArmor (damage multiplier against
  // tanks). The rest only appear on the weapons they apply to:
  // accuracy: hit chance at point blank. falloff: how much of it is lost at
  // max range (0.6 = 60% worse). suppress: how much a hit or near miss pins
  // the target (0..1). burst / burstGap: rounds per burst and the gap between
  // them. vsSoftAccuracy: accuracy multiplier against men (the bazooka's rocket
  // overshoots small targets). splash / splashDamage: blast radius and damage
  // at the centre. setup: the gunner stops to fire, even on Attack.
  // fires: the weapon's family (see Family above).
  weapons: {
    // Hand weapons: `range` is his reach. notice: how close an enemy must come to pull him off his way. leash: how far he
    // goes from his post after one. vs: damage against single kinds of soldier. charge: a blow after a run-up.
    sword:   { fires: 'blade', range: 18, cooldown: 1.25, damage: 5, vsArmor: 0.5, accuracy: 0.75, notice: 85, leash: 150, wall: 2, vs: { ram: 4, catapult: 4 } } as Weapon,
    pike:    { fires: 'blade', range: 31, cooldown: 1.6, damage: 7, vsArmor: 0.5, accuracy: 0.72, notice: 70, leash: 130, vs: { tank: 1.9, horse: 1.25, ram: 4 }, braced: true } as Weapon,
    lance:   { fires: 'blade', range: 25, cooldown: 1.4, damage: 7.5, vsArmor: 0.5, accuracy: 0.78, notice: 150, leash: 260, vs: { mg: 1.4, catapult: 5 }, scatters: 70, charge: { after: 0.9, mult: 6 } } as Weapon,
    sabre:   { fires: 'blade', range: 22, cooldown: 1.05, damage: 5, vsArmor: 0.5, accuracy: 0.78, notice: 130, leash: 240, vs: { mg: 1.5, ram: 8, catapult: 8 }, scatters: 70 } as Weapon,
    // Arrows fly at `flight` px a second and harm where they come down. An archer stands still to shoot.
    bow:     { fires: 'arrow', range: 215, cooldown: 2.2, damage: 7.3, vsArmor: 0.2, accuracy: 0.66, falloff: 0.45, suppress: 0.08, setup: true, flight: 330, vs: { bazooka: 1.1, tank: 0.6, ram: 0.3, catapult: 1.2 } } as Weapon,
    // A pot is lobbed a short way and sets the ground alight, so it hurts a crowd most.
    firepot: { fires: 'arrow', range: 125, cooldown: 4.4, damage: 5, vsArmor: 0.5, accuracy: 0.8, falloff: 0.3, suppress: 0.12, setup: true, flight: 150, fire: { radius: 21, burn: 4, damage: 0.8 }, behave: { bandMin: 70, bandMax: 110, bandArmorMin: 70, bandArmorMax: 110 } } as Weapon,
    pick:    { fires: 'blade', range: 18, cooldown: 1.35, damage: 3.6, vsArmor: 0.5, accuracy: 0.72, notice: 60, leash: 90, wall: 10, vs: { ram: 5, catapult: 5 } } as Weapon,
    // Siege engines: `wall` is what one blow or stone takes off a wall.
    ram:      { fires: 'siege', range: 26, cooldown: 2.6, damage: 0, vsArmor: 0, wall: 90 } as Weapon,
    catapult: { fires: 'siege', range: 330, cooldown: 7, damage: 0, vsArmor: 0, wall: 175, near: 90, scatter: 16, flight: 260, splash: 30, splashDamage: 75 } as Weapon,
  } as Record<string, Weapon>,
  // Families: how a weapon behaves. A weapon's `fires` picks one; its `behave` overrides single fields.
  families: {
    blade: { travel: 'melee', sound: 'rifle', blast: false, strays: false, pins: false, charges: true, hitsHeli: false, huntsCargo: false, callsAs: 'none', sightReach: 9, bandMin: 10, bandMax: 18, bandArmorMin: 10, bandArmorMax: 18, likeSoft: 0, likeArmor: 0, likeVsMG: 0, likeVsBazooka: 0 },
    arrow: { travel: 'arrow', sound: 'rifle', blast: false, strays: false, pins: false, charges: false, hitsHeli: false, huntsCargo: false, callsAs: 'none', sightReach: 1, bandMin: 110, bandMax: 185, bandArmorMin: 110, bandArmorMax: 185, likeSoft: 0, likeArmor: 0, likeVsMG: 0, likeVsBazooka: 0 },
    siege: { travel: 'none', sound: 'cannon', blast: false, strays: false, pins: false, charges: true, hitsHeli: false, huntsCargo: false, callsAs: 'none', sightReach: 1, bandMin: 0, bandMax: 0, bandArmorMin: 0, bandArmorMax: 0, likeSoft: 0, likeArmor: 0, likeVsMG: 0, likeVsBazooka: 0 },
  } as Record<Family, Behaviour>,
  flameCone: 0.42,           // half-angle of the flame cone, in radians
  rocketSpeed: 230,          // bazooka rocket flight speed
  // Riflemen who get close to a tank lob a grenade: how grunts can (slowly, bloodily) kill armor.
  grenade: { range: 60, cooldown: 7, damage: 85, chance: 0.55 },

  // ---------------- Combat rules ----------------
  coverHard: 0.35,           // hit chance multiplier behind rocks, walls and sandbags
  coverScrub: 0.7,           // hit chance multiplier inside scrub
  movingShooter: 0.5,        // hit chance multiplier while walking (Attack shoots on the move)
  movingTarget: 0.85,        // hit chance multiplier against a moving target
  suppressedAccuracy: 0.55,  // at full suppression, hit chance drops by this share
  pinnedAt: 0.75,            // suppression level that pins a soldier in place
  pinnedHeavyHoldFire: true, // a pinned machine gunner or bazooka can't set up to fire (heavy weapons need a steady moment)
  suppressionRecovery: 0.3,  // suppression lost per second
  blastPush: 14,             // how far a blast shoves survivors
  // Spotting: an enemy is seen when he is within the viewer's sight x these multipliers.
  // A soldier who just fired is always seen at full sight.
  spotting: {
    still: 0.9,              // standing still
    scrub: 0.55,             // in scrub
    smoke: 0.35,             // in smoke
    lyingLow: 0.6,           // his squad has settled quietly in cover (a Move or a spot order that's done, and nobody has shot at them lately)
    tank: 1.15,              // tanks are big and loud: seen from further, and nothing hides them
  },
  // A bullet that misses keeps flying. It can hit the first other soldier
  // (friend or foe) within `width` px of its line, out to range x `reach`,
  // with this `chance` per soldier it passes (cover still helps).
  // Friendly fire: true lets stray bullets, splash, napalm and flames hurt your own side. Off by default (Matt: too brutal).
  friendlyFire: false,
  stray: { width: 6, reach: 1.3, chance: 0.4 },

  // ---------------- Orders ----------------
  // speed: multiplier on the unit's own speed.
  orders: {
    move:     { speed: 0.9 },
    attack:   { speed: 1.2 },
    defend:   { speed: 0.9 },
    suppress: { speed: 0.9, suppression: 2.5, rate: 1.3 }, // pin one enemy: x2.5 suppression, fire 1.3x as often, stay put
    flank:    { speed: 1.1, sightWeight: 4, distance: 0.65 }, // circle round to a spot ~90 deg off, avoiding enemy sight lines
    escort:   { speed: 1.0, ring: 38 }, // follow a friendly unit, spread round it at `ring`
  },

  // ---------------- Spot orders ----------------
  // The player presses a spot and drags: the squad goes to the spot, may roam up to the drag's length from it
  // (never under `minRadius`, which is also what a plain tap gets, never over `maxRadius`) and faces the drag's way.
  spot: { minRadius: 60, maxRadius: 320 },

  // Jams: a man who can't make headway (crowd, tank in the way) skips a waypoint that's within `near`
  // after `skip` seconds, and settles where he is after `giveUp` seconds.
  jam: { near: 30, skip: 1.2, giveUp: 4 },

  // ---------------- Riflemen: generalists ----------------
  // label: the squad's name on its card and the requisition form. short: what each squad is called, numbered
  // (Swords 1, Swords 2...). beats: the hint under it. squadSize: men per squad (riflemen, all of them).
  riflemen: {
    label: 'Men-at-arms', short: 'Swords', beats: 'all-rounders',
    squads: 2,
    squadSize: 14,
    // Nobody respawns. Fresh rifle squads arrive on their own at a command post while reserves last:
    cooldown: 10,            // wait before a lost squad's replacement can arrive
    firstReady: 10,          // a rifle squad that starts later arrives this far in
    cost: 2,                 // what a replacement rifle squad takes from the reserves
  },

  // ---------------- Special units: the triangle ----------------
  // Archers beat pikemen, pikemen beat knights, knights beat archers.
  // label, short, beats, men, cost, cooldown, firstReady, counters, arrive: see the army men game's stats.ts.
  specials: {
    mg:      { label: 'Archers', short: 'Archers', beats: 'beat pikemen', men: Array(12).fill('mg'), cost: 3, cooldown: 15, firstReady: 15, counters: ['bazooka'], arrive: 'Bows strung, my lord.' },
    bazooka: { label: 'Pikemen', short: 'Pikes',   beats: 'beat knights', men: Array(12).fill('bazooka'), cost: 3, cooldown: 15, firstReady: 15, counters: ['tank'], arrive: 'Pikes to the front!' },
    tank:    { label: 'Knights', short: 'Knights', beats: 'beat archers', men: Array(7).fill('tank'), cost: 5, cooldown: 25, firstReady: 25, counters: ['mg'], arrive: 'Mounted and ready, my lord.' },
    horse:   { label: 'Light horse', short: 'Riders', beats: 'wreck siege engines', men: Array(9).fill('horse'), cost: 4, cooldown: 20, firstReady: 20, counters: ['ram', 'catapult'], arrive: 'Fast horses, my lord. Point us at something slow.' },
    ram:      { label: 'Battering ram', short: 'Ram', beats: 'breaks the gate', men: ['ram'], cost: 4, cooldown: 30, firstReady: 20, arrive: 'The ram is here, my lord. Show it the gate.' },
    catapult: { label: 'Catapult', short: 'Catapult', beats: 'breaks walls from afar', men: ['catapult'], cost: 4, cooldown: 35, firstReady: 20, arrive: 'Catapult ready, my lord. Show us the wall.' },
    firepot: { label: 'Fire-pots', short: 'Pots', beats: 'burn a crowd', men: Array(8).fill('firepot'), cost: 4, cooldown: 22, firstReady: 20, arrive: 'The pots are lit, my lord. Stand well back.' },
    sapper:  { label: 'Sappers', short: 'Sappers', beats: 'cut walls and bridges', men: Array(10).fill('sapper'), cost: 3, cooldown: 20, firstReady: 20, arrive: 'Sappers here, my lord. Show us a wall, and give us a minute.' },
  } as Record<string, SpecialRow>,
  // Regiments: the maps' own squads (guards, waves, allies) field this many men for each one listed on the map. 1: just those.
  // Above 1, big squads also stand in wide ranks. The player's squads are sized by squadSize and the specials' men.
  regiment: 1.9,
  // Field cap: the most squads you can have out at once, riflemen and specials together
  // (paratroopers and convoys don't count). Full means: a new squad waits until one is lost.
  fieldCap: 6,
  // Reserves: every mission has a number of them. Each arrival (a replacement for a squad that was lost) pays its
  // cost out of the reserves. When the field is empty and the reserves can't pay for another squad, the mission is lost.
  // `start`: reserves when the mission sets none. `gap`: seconds between one arrival and the next.
  reserves: { start: 100, gap: 3 },
  // All in: a losing player's last gamble (Sim.everyoneIn). Once per battle, when the reserves are down to `share` of
  // what the mission started with, a button spends all of them at once: a rifle squad for every `riflemen.cost` reserves, at
  // most `squads` of them, one every `gap` s, past the field cap. Nobody comes after them.
  // It must never be the obvious best move (Matt 2026-12-24). Bots that press it at once win fewer battles than bots that
  // never do: 33 of 143 pressing at the start, 130 at half, 137 at a quarter, against 138 without it.
  everyoneIn: { share: 0.25, squads: 10, gap: 0.2 },
  // When khaki first spots an olive tank, MG, bazooka or flamer, command calls it out and names the counter:
  // at most once per `sameKind` seconds for each kind, and `anyKind` seconds apart for any kind.
  threatCall: { sameKind: 20, anyKind: 6 },

  // ---------------- Mission difficulty (for Matt and Claude, never shown to players) ----------------
  // The bots play every mission as it is, with its own squads and powers, and differ only in how often they give
  // orders: every `orderEvery` seconds. A mission is Easy if the relaxed bot wins it, Medium if it takes the steady
  // bot, Hard if it takes the commander, who never looks away. "Wins" = at least `winBar` of its games.
  // winTime: how long a win should take, in seconds (5 to 10 minutes).
  difficulty: { winBar: 0.8, orderEvery: { relaxed: 40, steady: 15, commander: 0.5 }, winTime: [300, 600] as [number, number] },

  // ---------------- Support powers ----------------
  // timer powers recharge on `cooldown`; cp powers cost command points.
  // Times are seconds, distances px.
  // Names, words, colours, sounds and HUD icons live in data/powers.ts (the powers lab tunes both).
  powers: {
    uav:    { kind: 'timer', cooldown: 15, firstReady: 0,  radius: 240, duration: 15 },
    // Smoke blocks sight both ways; squads told to attack walk on through it. Keep cooldown longer than fadeIn +
    // duration, or one spot can stay smoked for good. fadeIn: how long the canister takes to bloom before it blocks sight.
    smoke:  { kind: 'timer', cooldown: 35, firstReady: 0,  radius: 82, duration: 22, fadeIn: 1.6 },
    // fall: seconds the crate hangs under its chute.
    supply: { kind: 'timer', cooldown: 30, firstReady: 20, radius: 100, specialCooldownCut: 15, fall: 3.2 },
    // The arrow storm: `shells` arrows over a spot, `gap` s apart, the first after `delay` s. Each hits the enemy within `radius` px of where it lands.
    // spread: scatter round the mark for a plain tap; drag out from the mark for anything from `minSpread` to `maxSpread`.
    arty:   { kind: 'cp', cost: 3, shells: 70, spread: 70, minSpread: 35, maxSpread: 150, radius: 13, damage: 75, delay: 1.5, gap: 0.035 },
    // Burning pitch: `fires` pots in a line, `fireGap` apart. Each burns `burn` s, `damage` every quarter second to anyone within `radius`.
    napalm: { kind: 'cp', cost: 4, burn: 9, radius: 34, damage: 9, fires: 5, fireGap: 42, vsArmor: 0.5, pin: 0.2, planeSpeed: 520 },
    // men drop in a ring `spread` px wide around the first man; fall: seconds under the chutes.
    para:   { kind: 'cp', cost: 4, men: ['rifle', 'rifle', 'mg', 'rifle', 'rifle'], spread: 26, fall: 2.8, planeSpeed: 520 },
    // Trebuchet shots: `bombs` stones along a line, `bombGap` apart; scatter: px one may land off it.
    air:    { kind: 'cp', cost: 5, bombs: 4, radius: 52, damage: 190, bombGap: 58, scatter: 14, planeSpeed: 520 },
    // Helicopter gunships: `helis` fly out from HQ at `speed`, hover in a ring `spread` px round the
    // mark and rake olive men within `radius` of it for `duration` s, then fly home. Each heli fires a round every
    // `rate` s: it hits with `accuracy` for `damage` (x`vsArmor` on tanks), pins by `pin`, and ignores cover and
    // foxholes. Olive MGs and bazookas shoot back: they hit a heli `aaHit` of the time, bullets do x`bulletDamage`.
    // A heli with `hp` health leaves early once it's down to `smokeAt` of it; at 0 it spins down for `fall` s
    // and crashes, blasting `crashRadius` px for `crashDamage` (it never hurts khaki).
    heli:   { kind: 'cp', cost: 5, helis: 3, speed: 240, spread: 40, radius: 75, duration: 7, rate: 0.12, accuracy: 0.5, damage: 12, vsArmor: 0.1, pin: 0.12,
              hp: 320, aaHit: 0.4, bulletDamage: 0.35, smokeAt: 0.4, fall: 1.6, crashRadius: 50, crashDamage: 120 },
  },
  // ---------------- Squads calling for support ----------------
  // A khaki squad in trouble marks the map with the icon of the power that fits, and radios for it.
  // It is only a marker: you send the power (or don't) with its button, as ever.
  // Every `check` s each squad looks at the enemies it knows of within `range` px. Its trouble,
  // first match wins: armor (an olive tank), losing (down to
  // `losing` of its men with enemies near), pinned (half its men pinned, enemies near), blind
  // (shot at in the last `blind` s with no enemy in sight). It asks for the first power in
  // `wants` that you brought and can pay for right now. The marker stays `expire` s.
  // One request at a time; none sooner than `gap` s after the last, a squad waits `squadGap` s.
  requests: {
    check: 1, range: 230, expire: 12, gap: 20, squadGap: 45, losing: 0.5, blind: 3,
    wants: {
      armor: ['air', 'arty'],
      losing: ['supply', 'smoke'],
      pinned: ['smoke', 'arty'],
      blind: ['smoke'],
    } as Record<string, string[]>,
  },
  // ---------------- Supply crates the enemy leaves behind (src/sim/pickups.ts) ----------------
  // One in every `everyVehicle` enemy tanks and trucks destroyed drops one (1: all of them), and one in every
  // `every` enemy squads wiped out. 0: never.
  // One in every `cpEvery` crates holds `cp` command points, which any squad can take (0: never; and never on a
  // mission whose powers cost none). The rest are health:
  // a squad within `reach` px that is hurt or missing men takes it and wins back `share` of its full strength:
  // wounds first, then missing men. A squad with nobody to shoot at sends a man for a crate within `fetch` px of
  // him. Left alone, a crate is gone after `life` s.
  pickups: { everyVehicle: 1, every: 2, cpEvery: 2, cp: 2, share: 0.4, reach: 30, fetch: 110, life: 30 },
  // Allies (src/sim/allies.ts): khaki squads on the map you don't command. A cut-off one is freed once
  // one of your men is within `reach` px of it with no olive within `clear` px; that pays `reward`
  // command points. Freed, it goes on with its script. An ally carrying bazookas hunts olive tanks first:
  // the nearest one anywhere on the map, aiming afresh every `retask` seconds as the tank moves. With no tank
  // left and none still to come, it walks back to the start area's trucks (the rally point) and is gone once all its men are within `exit` px of them.
  // An ally that keeps coming (the map lab's "Keeps coming every") sends no more fresh squads while `waveMax` of them are still out.
  // A route whose last stop is within `storm` px of an objective's circle that isn't ours ends by storming it.
  allies: { reach: 90, clear: 140, reward: 3, retask: 5, exit: 60, waveMax: 3, storm: 60 },
  commandPoints: { start: 3, perKill: 0.1, perCapture: 2, perWave: 1, max: 15, lockout: 8 },

  // ---------------- Convoy trucks (Operation Frostbite) ----------------
  // Supply trucks drive themselves along the road, unarmed. They are not soldiers you can
  // call in or select: you escort one by pressing it. They roll only while a khaki squad is
  // within `escortRange` of the lead truck and no olive soldier is seen within `contactRange`
  // of any truck. They stop `outpostStop` short of the road's end until the outpost is khaki.
  convoy: {
    hp: 260, sight: 150, size: 14, profile: 1.4,
    speed: 4,                // px per second on the road
    trackSpeed: 0.7,         // speed multiplier on the snowy detour track by the ford
    gap: 46,                 // spacing between trucks
    escortRange: 190, contactRange: 165, outpostStop: 330,
    bulletDamage: 0.5,       // trucks take this share of bullet damage (blasts and flames hurt in full)
    bazookaPull: 120,        // olive bazookas prefer a truck over a man this much closer (px)
  },
  // The bridge on the pass. Blasts nearby chip at it. An olive soldier standing on it with no
  // khaki within `guard` plants a charge that blows after `charge` seconds.
  bridge: { hp: 900, reach: 50, guard: 110, charge: 12 },

  // ---------------- Painted ground (maps made in the map lab) ----------------
  // Marsh (and a ford across a river) bogs everyone down, tanks nearly to a stop.
  // pathCost: how much more a marsh step counts when men pick a route; tanks count it x`tankPathCost`.
  // hitChance: a shot at a man or tank wading is worth this much more.
  marsh: { men: 0.55, tank: 0.2, pathCost: 1.8, tankPathCost: 6, hitChance: 1.3 },
  // Roads: every man and tank, either side, moves x`speed` on one, and picks routes along roads where that gets him there sooner.
  // Convoy trucks keep their own speed (STATS.convoy).
  roads: { speed: 1.25 },
  // High ground (hills, and the top edge of a cliff): whoever stands on it, either side, sees and shoots further, and aims better.
  // reach: sight and weapon range x this; aim: hit chance x this (not flamethrowers, they never miss); clifftop: how far back from a cliff's edge still counts, in px.
  // skirmish: how many hills a Skirmish map gets on each ground, if there's room (0: none).
  highGround: { reach: 1.25, aim: 1.15, clifftop: 90, skirmish: { desert: 7, alpine: 14, swamp: 7, urban: 0 } },
  // Buildings marked "can be entered": a squad inside shoots out through the windows.
  // hitChance: what a shot from outside at a man inside is worth (x); blast and burn: men inside
  // take this much more from shells, rockets and flames, so flamers and tanks clear houses.
  buildings: { hitChance: 0.4, blast: 1.6, burn: 1.6 },

  // ---------------- Emplacements (placed in the map lab) ----------------
  // A pillbox: a concrete bunker with an olive crew (`crew` men of the kind the map maker picked) who
  // never leave it. Bullets from outside are worth `hitChance` (x) against them; shells, rockets and
  // flames hurt them like men in a building (STATS.buildings.blast / burn). Once they're dead it's an
  // empty bunker either side can use. w, h: the size a new one gets in the map lab.
  // A pillbox the map maker marks "fires out of its slit only" has a field of fire `arc` radians either side of straight south.
  pillbox: { crew: 2, hitChance: 0.25, w: 42, h: 32, arc: 1.1 },
  // A flak gun: an olive anti-aircraft gun in a sandbag ring with `crew` riflemen who never leave it.
  // While any of them lives, every plane (airstrike, napalm, paratroopers) that flies within its reach
  // (`reach` px unless the map maker sets another) is shot down with chance `shootDown`, once per gun;
  // it drops nothing, slows to `glide` (x) of its speed, falls for `fall` s and crashes (`crashRadius`, `crashDamage`, hurts olive only).
  // A supply drop or UAV called into its reach is shot down the same way (the UAV still sees for
  // `uavLife` s). Gunships in reach take `vsHeli` damage a second. Blasts within `size` px of the gun
  // chip its `hp`; engineers can blow it up. `size`: the sandbag ring's radius (blocks men).
  flak: { reach: 230, shootDown: 0.5, glide: 0.3, fall: 1.4, crashRadius: 55, crashDamage: 140, uavLife: 2, vsHeli: 45, hp: 500, crew: 2, size: 20 },
  // Targets to destroy: blasts chip at them; khaki men standing at one with no olive within
  // `guard` set a charge that blows after `charge` seconds. `reach`: how close the men must be.
  targets: { hp: 2000, reach: 60, guard: 140, charge: 30 },

  // ---------------- Engineer jobs ----------------
  // Pick engineers and hold on a job the map maker marked: blow up a bridge or a building, open a gate,
  // rebuild a broken bridge, clear a minefield. They walk over and kneel to it. An engineer within
  // `reach` px of the job's edge, standing still and not pinned, works on it; `work` seconds of work
  // finish it (a second engineer adds `helper` more speed). Blowing a building blasts `blast` px past its walls for
  // `blastDamage`; blowing a bridge wrecks everyone and everything on it.
  engineers: { reach: 40, work: 55, helper: 0.5, blast: 30, blastDamage: 220 },
  // Forts (packs with siege engines only): a wall falls a stretch (`stretch` px) at a time. hp: a stretch's strength, gate: a
  // gate's. stones: what a stone of the airstrike's slot (a trebuchet) takes off a wall it lands on. press: how near a wall
  // the player has to press to mean it. setUp: seconds a thrower stands still before its first stone.
  // watch: how far the sentries on your own standing walls see, px.
  walls: { stretch: 60, hp: 850, gate: 1400, stones: 260, press: 20, setUp: 2, watch: 340 },
  // Minefields: `per` mines for every 10,000 square px (at least `min`). Anyone (either side, tanks too) who
  // comes within `trigger` px of a mine sets it off: a blast `radius` px wide doing `damage`. Men pick
  // routes round a minefield where they can (a step inside counts x`pathCost`), but go through if they must.
  mines: { per: 2.2, min: 4, trigger: 9, radius: 30, damage: 160, pathCost: 12 },
  // Barbed wire (drawn in the map lab): men can't get through it anywhere. Tanks and trucks drive over it and
  // flatten the stretch they touch (`crush` px past the wire's edge counts as touching). Engineers cut the
  // stretch they're sent to (STATS.engineers.work seconds). A wire line is made of stretches `gap` px long,
  // so a gap is always about that wide.
  wire: { gap: 44, crush: 6 },
  // Tank traps (steel hedgehogs, drawn in the map lab): tanks and trucks can't get through them anywhere; men
  // walk straight through, and see and shoot across. Engineers blow the stretch they're sent to
  // (STATS.engineers.work seconds). A tank trap line is made of stretches `gap` px long, so a gap is about that wide.
  // A convoy halts while a standing stretch is across its road, `stop` px ahead of the lead truck.
  traps: { gap: 48, stop: 26 },

  // ---------------- Objectives ----------------
  capture: { ratePerMan: 3.5, maxMen: 3, baseMult: 0.2 },  // progress points per second (100 to capture); the khaki trucks fall at half speed
  explosion: { radius: 44, damage: 130 },   // olive mortar shells
}

export type Stats = typeof STATS
export type UnitKind = string // a key of STATS.units
export type WeaponId = string // a key of STATS.weapons
export type SpecialId = string // a key of STATS.specials
/** how a unit's weapon fires */
/** How a unit's weapon behaves (a unit with no weapon behaves as nothing). */
export const behaviourOfKind = (kind: UnitKind): Behaviour => behaviourOf(rowOf(kind).weapon)
export const familyOf = (kind: UnitKind): Family | 'none' => STATS.weapons[rowOf(kind).weapon]?.fires ?? 'none'
const NO_WEAPON: Behaviour = { travel: 'instant', sound: 'rifle', blast: false, strays: false, pins: false, charges: false, hitsHeli: false, huntsCargo: false, callsAs: 'none', sightReach: 1, bandMin: 0, bandMax: 0, bandArmorMin: 0, bandArmorMax: 0, likeSoft: 0, likeArmor: 0, likeVsMG: 0, likeVsBazooka: 0 }
/** How a weapon behaves: its family's settings, with the weapon's own overrides on top. */
export function behaviourOf(weapon: WeaponId): Behaviour {
  const W = STATS.weapons[weapon]
  if (!W) return NO_WEAPON
  const base = STATS.families[W.fires]
  return W.behave ? { ...base, ...W.behave } : base
}
/** Scripted vehicles that are not in the unit roster (the labs never show them). */
export const CARGO = ['truck']
/** A unit's row. Convoy trucks are built from STATS.convoy; everything else is in STATS.units. */
export function rowOf(kind: UnitKind): UnitRow {
  if (kind === 'truck') { const C = STATS.convoy; return { name: 'Supply truck', hp: C.hp, speed: C.speed, sight: C.sight, weapon: 'none', armor: 'soft', size: C.size, profile: C.profile, body: 'truck' as Body } }
  return STATS.units[kind]
}
const HANDS: string[] = ['rifle', 'mg', 'bazooka', 'flame', 'engineer']
/** 'infantry' for any man on foot (older saves and pastes name his weapon here), 'tank', or the kind itself (truck). */
export const bodyOf = (kind: string): Body => { const b = STATS.units[kind]?.body ?? kind; return (HANDS.includes(b) ? 'infantry' : b) as Body }
/** The weapon a man on foot holds, which picks his grip and how he is drawn; undefined for tanks and trucks. */
export const handOf = (kind: string): Hand | undefined => {
  const row = STATS.units[kind]
  if (row?.carry) return row.carry
  const b = row?.body ?? kind
  return HANDS.includes(b) ? b as Hand : b === 'infantry' ? 'rifle' : undefined
}
export type PowerId = keyof typeof STATS.powers
export type OrderType = keyof typeof STATS.orders
