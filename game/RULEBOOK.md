# Khaki & Olive rulebook

How the game works under the hood. Each line is an automated test that checks the rule against the real game code, using the numbers in `src/data/stats.ts`. ✓ means the rule holds right now.

Regenerate with `npm run rulebook`.

## Riflemen: cheap, endless grunts

- ✓ Nobody respawns: a fallen rifleman stays down
- ✓ Riflemen never run out: a fresh squad of 6 can be called every 10 s, as often as you like
- ✓ Fresh rifle squads arrive at the command post nearest where you want them
- ✓ At most 4 rifle squads can be on the field at once
- ✓ A wiped-out rifle squad is gone for good: its card disappears
- ✓ Losing riflemen does not count against Thrift
- ✓ Riflemen lob grenades at a tank that gets close: grunts can kill armor, slowly

## Special units: called in from a command post

- ✓ Each special comes from a small pool; once it is empty, no more can be called
- ✓ After a call, that special is on cooldown
- ✓ Specials arrive at the command post nearest where you need them
- ✓ Every special lost counts against Thrift
- ✓ The tank is the first special that isn't ready at the start: it arrives after 20 s

## The triangle: machine gunners beat bazookas, bazookas beat tanks, tanks beat machine gunners

- ✓ An MG team beats a bazooka team most of the time, but not always
- ✓ A bazooka team beats a tank most of the time, but not always
- ✓ A tank beats an MG team most of the time

## Weapons

- ✓ Bullets barely scratch a tank: rifles do 4% damage to armor
- ✓ A bazooka rocket is a real projectile that takes time to fly
- ✓ A rocket aimed at a man mostly overshoots him: accuracy against men is x0.3
- ✓ The flamethrower ignores cover and only burns what is in front of it
- ✓ Hard cover between shooter and target cuts the hit chance to 35%

## Stray bullets

- ✓ A missed shot keeps flying and can hit the next enemy in its path
- ✓ Friendly fire is off: a stray bullet passes harmlessly through your own men
- ✓ Turning friendly fire on in the stats file lets strays hit your own men again
- ✓ A wall stops a stray round
- ✓ Soldiers off to the side of the bullet line are safe

## Objectives

- ✓ Three men standing in an empty circle take it in about 19 s
- ✓ No capture while any enemy is inside the circle
- ✓ Taking a point earns 2 command points
- ✓ Operation Sandbox is lost if olive overruns the khaki trucks

## Orders: one press, the squad works out the rest

- ✓ Hold on the ground: the squad goes there and takes cover when it stops
- ✓ A squad sitting quietly in cover lies low on its own: olive spots it x0.6 as easily
- ✓ Hold on an enemy objective: the men fight their way in and spread out inside the circle to capture it
- ✓ Hold on an enemy in the open: riflemen charge it, and the whole squad shoots that one first
- ✓ Aggressive riflemen facing an enemy dug in behind cover sneak round to a side where it has none
- ✓ Flankers that reach the side switch to attacking the target
- ✓ Hold on an enemy with machine gunners: they stay put and pin it (x2.5 suppression, even near misses count)
- ✓ Pinning fire pins harder than a plain attack
- ✓ Tanks, bazookas and flamers always charge
- ✓ Hold on one of your tanks: the squad escorts it, following and staying close
- ✓ When the enemy it was after dies, the squad digs in where it is
- ✓ A squad whose men are mostly pinned shows as Pinned
- ✓ Fall back (the ↩ next to the posture switch) sends the squad running home to the trucks

## Crowds

- ✓ A man who can't get to his spot (a tank parked on it) settles where he is after 1.2 s instead of shoving forever
- ✓ Two men standing exactly on top of each other get pushed apart

## Postures: how far a squad goes after enemies on its own

- ✓ Every khaki squad starts defensive
- ✓ Aggressive: goes after any enemy it knows of within 380
- ✓ Defensive: ignores enemies more than 160 from where it was sent
- ✓ Defensive: once the fight is over, the men go back to their spots
- ✓ Hold ground: told to attack an enemy out of reach, the men stay where they are
- ✓ An order on open ground is an attack move: Aggressive squads charge there, the others go steady and stop to fight

## Support powers

- ✓ Artillery costs 3 command points and lands after a short warning
- ✓ You cannot call a command-point power you cannot afford
- ✓ Your own shells and rockets only hurt the enemy
- ✓ With friendly fire turned on, explosions hurt your own men too
- ✓ A supply drop gets every special ready 15 s sooner

## Report card

- ✓ Thrift counts only special units lost

## Whole games

- ✓ The same seed plays out exactly the same way
- ✓ A bot that plays the triangle can win Operation Sandbox
- ✓ Grunt spam is allowed: a riflemen-only bot can win, but it is slower and bloodier
