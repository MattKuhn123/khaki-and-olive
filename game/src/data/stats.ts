// =====================================================================
// KHAKI & OLIVE: every balance number in the game lives in this file.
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
    rifle:   { name: 'Rifleman',     hp: 100, speed: 26, sight: 200, weapon: 'rifle',   armor: 'soft',  size: 5, profile: 1, body: 'infantry', carry: 'rifle', grenades: true },
    mg:      { name: 'Machine gunner', hp: 110, speed: 22, sight: 220, weapon: 'mg',    armor: 'soft',  size: 5, profile: 0.6, body: 'infantry', carry: 'mg', plural: 'machine guns', spotted: 'Machine gun in {s}!', callout: 'ENEMY MG' },
    bazooka: { name: 'Bazookaman',      hp: 100, speed: 25, sight: 210, weapon: 'bazooka', armor: 'soft',  size: 5, profile: 1, body: 'infantry', carry: 'bazooka', plural: 'bazookas', spotted: 'Bazookas in {s}!', callout: 'ENEMY BAZOOKAS' },
    flame:   { name: 'Flamethrower', hp: 130, speed: 35, sight: 180, weapon: 'flame',   armor: 'soft',  size: 5, profile: 1.1, body: 'infantry', carry: 'flame', plural: 'flamethrowers', spotted: 'Flamer in {s}!', callout: 'ENEMY FLAMER' },
    tank:    { name: 'Tank',         hp: 520, speed: 30, sight: 245, weapon: 'cannon',  armor: 'armor', size: 16, profile: 1, body: 'tank', plural: 'tanks', spotted: 'Armor in {s}!', callout: 'ENEMY ARMOR', lost: 'Tank down!' },
    // A light tank: quicker and smaller, thinner armor (a rifle squad's grenades can finish one). A call-in like the others; olive can field it too, placed in the map lab.
    ltank:   { name: 'Light tank',   hp: 300, speed: 38, sight: 245, weapon: 'lcannon',  armor: 'armor', size: 13, profile: 1, body: 'tank', plural: 'light tanks', spotted: 'Armor in {s}!', callout: 'ENEMY ARMOR', lost: 'Tank down!' },
    // Engineers only fight with pistols: they need riflemen round them to get to the job.
    engineer: { name: 'Engineer',    hp: 90,  speed: 26, sight: 190, weapon: 'pistol',  armor: 'soft',  size: 5, profile: 1, body: 'infantry', carry: 'engineer', engineer: true, plural: 'engineers' },
  } as Record<string, UnitRow>,

  // ---------------- Weapons ----------------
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
    rifle:   { fires: 'bullet', range: 210, cooldown: 1.9, damage: 38, vsArmor: 0, accuracy: 0.50, falloff: 0.6, suppress: 0.18 } as Weapon,
    mg:      { fires: 'burst', range: 250, cooldown: 2.4, damage: 30, vsArmor: 0.02, accuracy: 0.30, falloff: 0.5, suppress: 0.34, burst: 6, burstGap: 0.08, setup: true } as Weapon,
    // A rocket that hits does `damage` to its target, then blasts everything around it.
    bazooka: { fires: 'rocket', range: 245, cooldown: 3.8, damage: 190, vsArmor: 1.4, accuracy: 0.85, falloff: 0.25, vsSoftAccuracy: 0.2, splash: 22, splashDamage: 55, setup: true } as Weapon,
    // A tank shell blasts whatever it lands on; `damage` is the extra a direct hit does to another tank.
    cannon:  { fires: 'shell', range: 245, cooldown: 3.0, damage: 40, vsArmor: 0.45, accuracy: 0.55, falloff: 0.4, splash: 28, splashDamage: 50 } as Weapon,
    // The light tank's smaller gun: shorter reach, a smaller blast.
    lcannon: { fires: 'shell', range: 220, cooldown: 3.4, damage: 30, vsArmor: 0.45, accuracy: 0.5, falloff: 0.4, splash: 18, splashDamage: 35 } as Weapon,
    // The flamethrower sprays a cone every `cooldown` seconds. It never misses and ignores cover.
    flame:   { fires: 'flame', range: 90, cooldown: 0.25, damage: 11, vsArmor: 0.3, suppress: 0.35 } as Weapon,
    pistol:  { fires: 'bullet', range: 110, cooldown: 1.6, damage: 22, vsArmor: 0.01, accuracy: 0.4, falloff: 0.6, suppress: 0.08 } as Weapon,
  } as Record<string, Weapon>,
  // Families: how a weapon behaves. A weapon's `fires` picks one; its `behave` overrides single fields.
  families: {
    bullet: { travel: 'instant', sound: 'rifle', blast: false, strays: true, pins: false, charges: false, hitsHeli: false, huntsCargo: false, callsAs: 'none', sightReach: 1, bandMin: 0, bandMax: 0, bandArmorMin: 0, bandArmorMax: 0, likeSoft: 0, likeArmor: 150, likeVsMG: 0, likeVsBazooka: 0 },
    burst: { travel: 'instant', sound: 'mg', blast: false, strays: true, pins: true, charges: true, hitsHeli: true, huntsCargo: false, callsAs: 'mg', sightReach: 1, bandMin: 0, bandMax: 0, bandArmorMin: 0, bandArmorMax: 0, likeSoft: 0, likeArmor: 400, likeVsMG: 0, likeVsBazooka: -40 },
    rocket: { travel: 'rocket', sound: 'rifle', blast: true, strays: false, pins: false, charges: true, hitsHeli: true, huntsCargo: true, callsAs: 'bazooka', sightReach: 1, bandMin: 120, bandMax: 200, bandArmorMin: 110, bandArmorMax: 190, likeSoft: 60, likeArmor: -180, likeVsMG: 0, likeVsBazooka: 0 },
    flame: { travel: 'cone', sound: 'rifle', blast: false, strays: false, pins: false, charges: true, hitsHeli: false, huntsCargo: false, callsAs: 'flame', sightReach: 1.9, bandMin: 25, bandMax: 65, bandArmorMin: 25, bandArmorMax: 65, likeSoft: 0, likeArmor: 80, likeVsMG: 0, likeVsBazooka: 0 },
    shell: { travel: 'instant', sound: 'cannon', blast: true, strays: false, pins: false, charges: true, hitsHeli: false, huntsCargo: false, callsAs: 'none', sightReach: 1, bandMin: 0, bandMax: 0, bandArmorMin: 0, bandArmorMax: 0, likeSoft: 0, likeArmor: -20, likeVsMG: -70, likeVsBazooka: 0 },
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
  // (Rifles 1, Rifles 2...). beats: the hint under it. squadSize: men per squad (riflemen, all of them).
  riflemen: {
    label: 'Riflemen', short: 'Rifles', beats: 'Generalist',
    squads: 2,               // Rifles 1 and Rifles 2
    squadSize: 6,
    // Nobody respawns. Fresh rifle squads arrive on their own at a command post while reserves last:
    cooldown: 10,            // wait before a lost squad's replacement can arrive
    firstReady: 10,          // a rifle squad that starts later arrives this far in
    cost: 2,                 // what a replacement rifle squad takes from the reserves
  },

  // ---------------- Special units: the triangle ----------------
  // Machine gunners beat bazookas, bazookas beat tanks, tanks beat machine gunners.
  // Arrive on their own at a command post. `cost`: what an arrival takes from the reserves.
  // `cooldown`: wait before a replacement can come after one arrives or is lost. `firstReady`: when
  // the first one can arrive. Losing specials is what costs you.
  // label: the squad's name on its card and the requisition form. short: what each squad is called, numbered (Machine gun 1, Machine gun 2...).
  // Spelled out whole, never shortened: it is what the squad card, the map and the radio all say.
  // beats: the hint under it. counters: the enemy units it is strong against (the test bot's picks). arrive: its first radio words.
  specials: {
    mg:      { label: 'MG team',  short: 'Machine gun',      beats: 'counters bazookas', men: ['mg', 'mg'],           cost: 3, cooldown: 15, firstReady: 15, counters: ['bazooka'], arrive: 'MG team on the field.' },
    bazooka: { label: 'Bazookas', short: 'Bazooka', beats: 'counters tanks',    men: ['bazooka', 'bazooka'], cost: 3, cooldown: 15, firstReady: 15, counters: ['tank', 'ltank'], arrive: 'Bazookas ready.' },
    tank:    { label: 'Tank',     short: 'Tank',    beats: 'counters MGs',      men: ['tank'],               cost: 6, cooldown: 25, firstReady: 25, counters: ['mg'], arrive: 'Tank, rolling in.' },
    // The light tank: a quicker, smaller tank with thinner armor.
    ltank:   { label: 'Light tank', short: 'Light tank', beats: 'quick, thin armor', men: ['ltank'],         cost: 4, cooldown: 22, firstReady: 22 },
    // The flamethrower: a panic button that burns out defenders in cover.
    flame:   { label: 'Flamer',   short: 'Flamer',   beats: 'burns cover',    men: ['flame', 'flame'],              cost: 3, cooldown: 20, firstReady: 20, arrive: 'Flamer here.' },
    // Engineers: only on maps with engineer jobs (a special whose men are all engineers is left out everywhere else).
    engineer: { label: 'Engineers', short: 'Engineer',   beats: 'map jobs',       men: ['engineer', 'engineer'], cost: 3, cooldown: 10, firstReady: 0, arrive: 'Ready to work.' },
  } as Record<string, SpecialRow>,
  // Regiments: the maps' own squads (guards, waves, allies) field this many men for each one listed on the map. 1: just those.
  // Above 1, big squads also stand in wide ranks. The player's squads are sized by squadSize and the specials' men.
  regiment: 1,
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
    smoke:  { kind: 'timer', cooldown: 35, firstReady: 0,  radius: 78, duration: 22, fadeIn: 1.2 },
    // fall: seconds the crate hangs under its chute.
    supply: { kind: 'timer', cooldown: 15, firstReady: 20, radius: 100, specialCooldownCut: 15, fall: 2.6 },
    // delay: first shell lands this long after the call; gap: seconds between shells.
    // spread: scatter around the mark for a plain tap. Drag out from the mark to pick your own,
    // from `minSpread` (all shells on one spot) to `maxSpread` (peppering a whole area).
    arty:   { kind: 'cp', cost: 3, shells: 7, spread: 70, minSpread: 20, maxSpread: 180, radius: 44, damage: 130, delay: 2.2, gap: 0.45 },
    // fires: blobs of fire in a line, `fireGap` apart; tanks take `vsArmor` of the damage; each burn adds `pin` pinning.
    napalm: { kind: 'cp', cost: 4, burn: 9, radius: 36, damage: 9, fires: 6, fireGap: 40, vsArmor: 0.5, pin: 0.3, planeSpeed: 520 },
    // men drop in a ring `spread` px wide around the first man; fall: seconds under the chutes.
    para:   { kind: 'cp', cost: 4, men: ['rifle', 'rifle', 'mg', 'rifle', 'rifle'], spread: 26, fall: 2.8, planeSpeed: 520 },
    // bombGap: px between bombs along the line; scatter: px a bomb may drift sideways.
    air:    { kind: 'cp', cost: 5, bombs: 5, radius: 54, damage: 150, bombGap: 55, scatter: 14, planeSpeed: 520 },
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
      losing: ['heli', 'smoke', 'supply'],
      pinned: ['arty', 'smoke'],
      blind: ['uav'],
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
  commandPoints: { start: 3, perKill: 0.25, perCapture: 2, perWave: 1, max: 15, lockout: 8 },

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
  engineers: { reach: 34, work: 8, helper: 0.5, blast: 30, blastDamage: 220 },
  // Forts (packs with siege engines only): a wall falls a stretch (`stretch` px) at a time. hp: a stretch's strength, gate: a
  // gate's. stones: what a stone of the airstrike's slot (a trebuchet) takes off a wall it lands on. press: how near a wall
  // the player has to press to mean it. setUp: seconds a thrower stands still before its first stone.
  // watch: how far the sentries on your own standing walls see, px.
  walls: { stretch: 60, hp: 700, gate: 900, stones: 260, press: 20, setUp: 2, watch: 340 },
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
  capture: { ratePerMan: 3.5, maxMen: 3, baseMult: 0.5 },  // progress points per second (100 to capture); the khaki trucks fall at half speed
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
