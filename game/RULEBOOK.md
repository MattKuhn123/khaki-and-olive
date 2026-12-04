# Khaki & Olive rulebook

How the game works under the hood. Each line is an automated test that checks the rule against the real game code, using the numbers in `src/data/stats.ts`. ✓ means the rule holds right now.

Regenerate with `npm run rulebook`.

## Riflemen: cheap, endless grunts

- ✓ A fallen rifleman pops back up next to his sergeant after 10 seconds
- ✓ Riflemen never run out: a squad killed over and over keeps coming back
- ✓ A dead sergeant comes back at a command post, and his men then rejoin him
- ✓ Losing riflemen does not count against Thrift
- ✓ Riflemen lob grenades at a tank that gets close: grunts can kill armor, slowly

## Special units: called in from a command post

- ✓ Each special comes from a small pool; once it is empty, no more can be called
- ✓ After a call, that special is on cooldown
- ✓ Specials arrive at the command post nearest where you need them
- ✓ Specials never respawn, and every one lost counts against Thrift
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

## Orders: what you get depends on where you press

- ✓ Attack on an enemy objective: the men fight their way in and spread out inside the circle to capture it
- ✓ Attack on an enemy soldier: the whole squad shoots that one first
- ✓ Suppress: the squad stays put and pins its target (x2.5 suppression, even near misses count)
- ✓ Suppress pins harder than a plain Attack
- ✓ Flank: the squad circles round to a spot where the target has no cover
- ✓ Escort: the squad follows a friendly tank and stays close to it
- ✓ When the target of an order dies, the squad digs in where it is
- ✓ Fall back sends the squad running home to the trucks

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
