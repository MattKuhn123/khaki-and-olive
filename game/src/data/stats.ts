// =====================================================================
// KHAKI & OLIVE: every balance number in the game lives in this file.
//
// Edit freely. Times are in seconds, distances in map pixels (the whole
// Sandbox map is 1500 x 950), speeds in pixels per second, health in
// hit points (a rifleman has 100). Rebuild and the game, the tests and the
// balance bots all pick up the new values.
//
// After a change, run `npm run balance` to see how the bots fare.
// =====================================================================

export const STATS = {
  // ---------------- Soldiers and vehicles ----------------
  // armor: "soft" men take full damage; "armor" (tanks) multiplies incoming
  // damage by the weapon's vsArmor number. profile: how easy to hit (machine
  // gunners lie prone, so they are smaller targets).
  units: {
    rifle:   { name: 'Rifleman',     hp: 100, speed: 26, sight: 200, weapon: 'rifle',   armor: 'soft',  size: 5, profile: 1 },
    mg:      { name: 'Machine gunner', hp: 110, speed: 22, sight: 220, weapon: 'mg',    armor: 'soft',  size: 5, profile: 0.6 },
    bazooka: { name: 'Bazooka',      hp: 100, speed: 25, sight: 210, weapon: 'bazooka', armor: 'soft',  size: 5, profile: 1 },
    flame:   { name: 'Flamethrower', hp: 130, speed: 27, sight: 180, weapon: 'flame',   armor: 'soft',  size: 5, profile: 1.1 },
    tank:    { name: 'Tank',         hp: 520, speed: 30, sight: 230, weapon: 'cannon',  armor: 'armor', size: 16, profile: 1 },
  },

  // ---------------- Weapons ----------------
  // range: how far it shoots. cooldown: seconds between shots (or bursts).
  // accuracy: hit chance at point blank, falling off with range.
  // damage: per hit. suppress: how much a near miss pins the target (0..1).
  // burst / burstGap: rounds per burst and the gap between them.
  // vsArmor: damage multiplier against tanks. vsSoftAccuracy: accuracy
  // multiplier against men (the bazooka's rocket overshoots small targets).
  // splash / splashDamage: blast radius and damage at the centre.
  // falloff: how much accuracy drops at max range (0.6 = 60% worse).
  // setup: the gunner stops to fire, even on Attack (heavy weapons).
  weapons: {
    rifle:   { range: 210, cooldown: 1.9, accuracy: 0.50, damage: 38, suppress: 0.18, burst: 1, burstGap: 0,    vsArmor: 0.04, vsSoftAccuracy: 1,    splash: 0,  splashDamage: 0, falloff: 0.6, setup: false },
    mg:      { range: 250, cooldown: 2.4, accuracy: 0.30, damage: 30, suppress: 0.34, burst: 6, burstGap: 0.08, vsArmor: 0.5, vsSoftAccuracy: 1,    splash: 0,  splashDamage: 0, falloff: 0.5, setup: true },
    bazooka: { range: 245, cooldown: 3.8, accuracy: 0.85, damage: 190, suppress: 0.5, burst: 1, burstGap: 0,    vsArmor: 1.0,  vsSoftAccuracy: 0.3, splash: 22, splashDamage: 55, falloff: 0.25, setup: true },
    cannon:  { range: 245, cooldown: 3.0, accuracy: 0.55, damage: 40, suppress: 0.5,  burst: 1, burstGap: 0,    vsArmor: 0.45, vsSoftAccuracy: 1,    splash: 28, splashDamage: 50, falloff: 0.4, setup: false },
    // The flamethrower sprays a cone every `cooldown` seconds. It ignores cover.
    flame:   { range: 90,  cooldown: 0.25, accuracy: 1, damage: 11, suppress: 0.35, burst: 1, burstGap: 0,    vsArmor: 0.3,  vsSoftAccuracy: 1,    splash: 0,  splashDamage: 0, falloff: 0, setup: false },
  },
  flameCone: 0.42,           // half-angle of the flame cone, in radians
  rocketSpeed: 230,          // bazooka rocket flight speed
  // Riflemen who get close to a tank lob a grenade: how grunts can (slowly, bloodily) kill armor.
  grenade: { range: 50, cooldown: 7, damage: 70, chance: 0.55 },

  // ---------------- Combat rules ----------------
  coverHard: 0.35,           // hit chance multiplier behind rocks, walls and sandbags
  coverScrub: 0.7,           // hit chance multiplier inside scrub
  movingShooter: 0.5,        // hit chance multiplier while walking (Attack shoots on the move)
  movingTarget: 0.85,        // hit chance multiplier against a moving target
  suppressedAccuracy: 0.55,  // at full suppression, hit chance drops by this share
  pinnedAt: 0.75,            // suppression level that pins a soldier in place
  suppressionRecovery: 0.3,  // suppression lost per second
  leaderlessAccuracy: 0.8,   // a rifle squad without its sergeant shoots this well
  blastPush: 14,             // how far a blast shoves survivors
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
    recon:    { speed: 0.6, sight: 1.25, conceal: 0.6 },
    fallback: { speed: 1.3 },
    suppress: { speed: 0.9, suppression: 2.5, rate: 1.3 }, // pin one enemy: x2.5 suppression, fire 1.3x as often, stay put
    flank:    { speed: 1.1, sightWeight: 4, distance: 0.65 }, // circle round to a spot ~90 deg off, avoiding enemy sight lines
    escort:   { speed: 1.0, ring: 38, guard: 170 }, // follow a friendly unit, spread round it, fight threats near it
  },

  // ---------------- Postures (khaki squads) ----------------
  // Aggressive: chase anything spotted within `chase` of the squad, charge or flank on attack.
  // Defensive: fight anything within `leash` of where you sent them, then go back. Fire from cover on attack.
  // Hold ground: never move on their own; on attack, shoot only from where they stand.
  postures: {
    default: 'defensive' as 'aggressive' | 'defensive' | 'hold',
    aggressive: { chase: 380 },
    defensive: { leash: 160 },
  },

  // Jams: a man who can't make headway (crowd, tank in the way) skips a waypoint that's within `near`
  // after `skip` seconds, and settles where he is after `giveUp` seconds.
  jam: { near: 30, skip: 1.2, giveUp: 4 },

  // ---------------- Riflemen: cheap, endless grunts ----------------
  riflemen: {
    squads: 2,               // Alpha and Bravo
    squadSize: 6,
    // Nobody respawns. Instead you call fresh rifle squads from a command post, as many as you like:
    cooldown: 10,            // wait between calls
    firstReady: 10,          // first call available this far in
    cap: 4,                  // most rifle squads on the field at once (Alpha and Bravo count)
  },

  // ---------------- Special units: the triangle ----------------
  // Machine gunners beat bazookas, bazookas beat tanks, tanks beat machine gunners.
  // Called from a command post mid-battle. `pool`: how many you can call per
  // mission. `cooldown`: wait after a call. `firstReady`: when the first one is
  // available. Losing specials is what costs you; riflemen never run out.
  specials: {
    mg:      { label: 'MG team',  short: 'MG',      men: ['mg', 'mg'],           pool: 3, cooldown: 25, firstReady: 0 },
    bazooka: { label: 'Bazookas', short: 'Bazooka', men: ['bazooka', 'bazooka'], pool: 3, cooldown: 25, firstReady: 0 },
    tank:    { label: 'Tank',     short: 'Tank',    men: ['tank'],               pool: 2, cooldown: 60, firstReady: 20 },
    // The flamethrower: a panic button that burns out dug-in defenders.
    flame:   { label: 'Flamer',   short: 'Flame',   men: ['flame'],              pool: 2, cooldown: 70, firstReady: 40 },
  },

  // ---------------- Support powers ----------------
  // timer powers recharge on `cooldown`; cp powers cost command points.
  // req: requisition cost on the quartermaster screen.
  powers: {
    uav:    { kind: 'timer', cooldown: 50, firstReady: 0,  req: 1, radius: 240, duration: 15 },
    smoke:  { kind: 'timer', cooldown: 35, firstReady: 0,  req: 1, radius: 78, duration: 22 },
    supply: { kind: 'timer', cooldown: 60, firstReady: 20, req: 2, radius: 100, specialCooldownCut: 15 },
    arty:   { kind: 'cp', cost: 3, req: 2, shells: 7, spread: 70, radius: 44, damage: 130 },
    napalm: { kind: 'cp', cost: 4, req: 2, burn: 9, radius: 36, damage: 9 },
    para:   { kind: 'cp', cost: 4, req: 3, men: ['rifle', 'rifle', 'mg', 'rifle', 'rifle'] },
    air:    { kind: 'cp', cost: 5, req: 3, bombs: 5, radius: 54, damage: 150 },
  },
  commandPoints: { start: 3, perKill: 0.25, perCapture: 2, perWave: 1, max: 15, lockout: 8 },
  quartermaster: { budget: 7, maxPowers: 4 },

  // ---------------- Objectives ----------------
  capture: { ratePerMan: 3.5, maxMen: 3, baseMult: 0.5 },  // progress points per second (100 to capture); the khaki trucks fall at half speed
  explosion: { radius: 44, damage: 130 },   // olive mortar shells
}

export type Stats = typeof STATS
export type UnitKind = keyof typeof STATS.units
export type WeaponId = keyof typeof STATS.weapons
export type SpecialId = keyof typeof STATS.specials
export type PowerId = keyof typeof STATS.powers
export type OrderType = keyof typeof STATS.orders
