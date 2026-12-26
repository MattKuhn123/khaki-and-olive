# Khaki & Olive rulebook

How the game works under the hood. Each line is an automated test that checks the rule against the real game code, using the numbers in `src/data/stats.ts`. ✓ means the rule holds right now.

Regenerate with `npm run rulebook`.

## Allies

- ✓ An ally is khaki, but not yours: no squad card, no orders, not counted against the call-in cap
- ✓ With no route it digs in where it stands and holds
- ✓ With a route it pushes through the stops once, and holds the last one
- ✓ One turning up later is not on the map until its time
- ✓ A cut-off squad holds until one of your men is within 90 px with no olive within 140 px; that frees it for 3 command points
- ✓ Olive close by keeps it cut off
- ✓ Their men lost never count as yours, and freeing every cut-off squad earns "No man left behind"
- ✓ Allied bazookas hunt olive tanks: the nearest one, wherever it is (aimed afresh every 5 s as it moves); with none left they hold
- ✓ With every olive tank dead and none still to come, allied bazookas walk back to the start area's trucks and leave once within 60 px of them (not lost)
- ✓ Allied bazookas stay on while olive tanks are still to come
- ✓ A cut-off squad of bazookas holds where it is until freed, tanks or not
- ✓ One that keeps coming sends a fresh squad like it, there, every so often: never more than STATS.allies.waveMax (3) out at once
- ✓ A route that ends at (or within STATS.allies.storm = 60 px of) an objective that isn't ours ends by taking it

## The light rig

- ✓ Waits until its first moment, then charges toward the nearest khaki man and shows its wedge
- ✓ Burns a man standing in the line when it fires, but not one outside the wedge
- ✓ A cliff stops the light: a man behind it is safe, one in front of it burns
- ✓ Does not burn olive
- ✓ Rests for its gap between sweeps, then charges again
- ✓ Goes dark for good once the rig is destroyed
- ✓ The rig shows up as a target marked as the rig

## Briefing marks: drawing them in the Map lab

- ✓ Every mission has a briefing text, and its marks sit on or just off its map
- ✓ A click picks the topmost mark under it: a note by its text, an arrow along its curve, a ring by its line
- ✓ The picked arrow's dots and the picked ring's size square come before anything else
- ✓ Moving and sizing keep whole map pixels; rings and boxes never shrink to nothing

## Briefing marks: sending them to the game

- ✓ Moving one note sends just its x and y, written in place in briefings.ts
- ✓ New marks and new orders are written in; a map made in the lab gets its own folder under its quoted id
- ✓ Deleting a map made in the lab takes its folder out of the game too

## Campaign: unlocking operations in order

- ✓ A fresh start opens only the first campaign, and only its first operation
- ✓ Winning an operation opens the next one in its campaign; won ones stay open to replay
- ✓ An operation put in front of ones already won opens to be played, and the won ones stay open
- ✓ Winning every built operation in a campaign opens the next campaign and its first operation
- ✓ Slots still in planning never block: two built desert operations are the whole desert for now
- ✓ Campaigns go strictly in order: wins further on do not open anything while an earlier campaign is unfinished
- ✓ A win reports what it just opened, so the report can say so
- ✓ Playtest mode (/play/?playtest) opens every operation and every campaign, without touching progress
- ✓ A win is on file once the mission saved a win (or, from older saves, any Speed medal, which only a win earns)
- ✓ Chapters can hold any number of operations, from any biome, and an empty chapter never blocks
- ✓ The real campaign: every mission it names sits in one slot only
- ✓ The real campaigns: a fresh start can play only the first desert operation

## Skirmish: campaign wins unlock Olive forces and goals

- ✓ The even spread: every chapter unlocks something, Heavy is the last chapter's reward
- ✓ A fresh start has nothing unlocked; each locked word names the chapter to clear
- ✓ Clearing chapters opens their words
- ✓ The campaign lab can set what a chapter unlocks, and a word no chapter lists is open from the start
- ✓ With no lab setting the spread is used, and playtest opens everything

## One infantry body

- ✓ Every man on foot has the infantry body and names his weapon
- ✓ Older rows that named the weapon as the body still work
- ✓ Usual stances: rifle kneels to fire, MG lies down, flamer stands
- ✓ A unit can take its own stance, and dropping it goes back
- ✓ The firing rifleman is the same whether drawn as aiming or as prone-flagged

## Cheat codes: typing and listing

- ✓ A typed word means a code, whatever the case or spacing
- ✓ There are fourteen codes, helpful, harmful and chaotic, and every one has a kind
- ✓ The dice never roll themselves or BRASS (a menu code has nothing to roll)
- ✓ BRASS changes nothing in a battle; it opens the menus (any code still marks the battle as cheated)

## Cheat codes: helpful

- ✓ IRONMEN: your men cannot die, olive men still can
- ✓ DOUBLETIME: your men walk twice as fast
- ✓ DEEPPOCKETS: reserves never run out

## Cheat codes: harmful

- ✓ GLASSJAW: one hit kills any of your men
- ✓ MOLASSES: your men walk at half speed
- ✓ HORNETS: olive walks and fires twice as fast, your men are as before
- ✓ BLINDFOLD: your men see a fraction as far, olive sees as before

## Cheat codes: chaotic

- ✓ GIANTS: everyone is bigger as a target, and strides longer
- ✓ TINYTOTS: everyone is smaller as a target, and slower
- ✓ CROSSFIRE: your own blasts hurt your own men (and olive's hurt olive)
- ✓ KABOOM: every blast reaches further and hits harder
- ✓ M80S: every death goes off like a firecracker and hurts whoever stands close
- ✓ DICEROLL: now and then Command calls out a random code switching on

## Cheat codes: battle records

- ✓ Switching codes is an order a saved game keeps, so watching it back plays out the same

## Cheat codes: found in the console

- ✓ Clicking the Codes box prints every valid code with console.log

## code words found by winning skirmishes

- ✓ Never gives BRASS, and gives every other word
- ✓ Gives a word not found yet while any are left, then any word

## Cobalt & Crimson

- ✓ Every operation in the campaign is a real map with a briefing, once
- ✓ Every operation has a song that exists
- ✓ Every operation has intel, and the object itself lies on the map
- ✓ Every medal gets harder from bronze to gold
- ✓ Every chapter opens with a film, and the ending has its films
- ✓ Every film has its song, its scene and every setting that scene slides by, and talks within its length

## A shield dome and the sweeping beam

- ✓ The dome shelters the men under it; a man in the open still burns

## which commendations a map lists

- ✓ Steel rain only with artillery, Bombs away only with the airstrike
- ✓ Big gun only when khaki can field a tank
- ✓ Tank buster needs bazookas (own or allied) and 2+ enemy tanks

## Tank buster count

- ✓ Counts khaki rockets killing olive tanks, not olive rockets killing khaki tanks

## Pillboxes

- ✓ Come manned: 2 olive men carrying what the map maker picked (MG or bazooka)
- ✓ A new one in the map lab is 42 x 32 px, and it is a building men can be inside
- ✓ The crew never leaves it, whatever comes at them
- ✓ Bullets from outside are worth x0.25 against the men inside (a plain building: x0.4)
- ✓ Once its crew is dead it is an empty bunker: khaki men can walk in and get its cover
- ✓ One marked "fires out of its slit only" shoots south, 1.1 radians either side, and never behind or beside it
- ✓ Engineers can blow one up when the map maker ticks it: it goes up with its crew

## Flak guns

- ✓ Come with 2 riflemen who never leave the sandbag ring (radius 20 px, nobody walks through it)
- ✓ Reach 230 px unless the map maker sets another
- ✓ Each gun gets one shot at a plane in its reach: down with chance 0.5, and it drops nothing
- ✓ Over many runs about 50% of bombers going over one gun come down
- ✓ A downed plane slows to x0.3 speed, falls for 1.4 s and crashes: a blast (55 px, 140 damage) that hurts olive only
- ✓ A supply drop or a UAV called into its reach can be shot down too (the UAV still sees for 2 s)
- ✓ Gunships in its reach take 45 damage a second
- ✓ Artillery is not an air power: flak never stops it
- ✓ Khaki blasts within 20 px chip its 500 hp; at 0 the gun and its crew are wrecked
- ✓ Kill its crew and it falls silent: planes fly over it untouched
- ✓ Engineers can blow it up like a building, and it puts them on the roster

## The ending: when it plays

- ✓ Only the slot flagged as the finale plays it when won
- ✓ With no flag in the campaign, no mission plays the ending (the last slot is not assumed)

## Engineers

- ✓ Are a special called from a command post, but only on maps that have engineer jobs (STATS.units[k].engineer)
- ✓ Only carry pistols: short range, weak shots
- ✓ Hold on a job and they walk over and work on it: 8 s of work finishes it
- ✓ A second engineer speeds the work up by 50%
- ✓ An engineer works only within 34 px of the job, standing still and not pinned
- ✓ Men without engineers can't take a job; pressing a job finds it

## Engineer jobs

- ✓ A gate blocks the road until engineers open it
- ✓ Blowing a building wrecks it and everyone in it: 30 px past its walls, 220 damage at the middle
- ✓ A minefield holds 2.2 mines per 10,000 square px (at least 4)
- ✓ Anyone who comes within 9 px of a mine sets it off: 30 px blast, 160 damage, either side
- ✓ Men route round a minefield where they can (a step inside counts x12)
- ✓ Cleared mines are gone for good

## Engineer jobs: bridges

- ✓ A bridge marked "blow" stands until engineers blow it: everyone on it goes down, and the river closes
- ✓ A bridge marked "broken" starts down; engineers rebuild it and the river can be crossed there

## All in: the last gamble

- ✓ Can be pressed once the reserves are down to 25% of what the mission started with, and not before
- ✓ Spends every reserve at once, a squad every 0.2 s: a rifle squad for each one they pay for, past the field cap
- ✓ Never brings more than 10 squads
- ✓ Works once, and nobody comes after them
- ✓ Losing the last man on the field while they are still coming is not the end
- ✓ HQ says so on the radio, and a saved game plays it back the same

## Weapon families

- ✓ Every weapon belongs to a family, and each family spells out every setting
- ✓ A weapon starts with its family's settings, and its own `behave` overrides single fields
- ✓ Travel: a weapon set to fly like a rocket sends a rocket that does ITS OWN damage and blast, not the bazooka's
- ✓ Travel: a cone weapon burns everyone in the cone (1.9 x its sight) and never misses
- ✓ Blast: an instant shot that blasts hurts men round where it lands; without it only the target is hurt
- ✓ Strays: a miss can hit the next man on its line only where the weapon says so (STATS.families[f].strays)
- ✓ Sound: the tracer and the report follow the weapon's sound (a cannon-sounding gun fires heavy rounds)
- ✓ Pins and charges: a squad with a pinning weapon pins its enemy; one with a charging weapon never sneaks round
- ✓ HitsHeli: only weapons set to shoot gunships do so; huntsCargo: olive carriers of it pull towards trucks
- ✓ SightReach: above 1 a weapon picks targets that many times its range away, and walks up to them (flamers: x1.9)
- ✓ Fight bands: a weapon with a band (120-200 px, 110-190 against tanks) fights from there; 0 means the standard one
- ✓ Likes: a weapon scores what it wants lower, in pixels: men 60, tanks -180, machine gunners -70, bazooka men -40
- ✓ Spotting: HQ calls out an enemy unit by its own words (STATS.units[k].spotted / callout); a unit without them goes unsaid
- ✓ The game's own weapons read their family: each family's settings reach the weapons that fire it

## Figures: draw order

- ✓ A lying gunner seen side-on has his far arm behind his torso
- ✓ A standing rifleman seen side-on has his near leg in front of his torso

## Films in the Theater

- ✓ Lists each chapter's opening that still exists, open once its chapter is
- ✓ Lists every ground's losing film in the order the campaign reaches it, open only once you have lost on it
- ✓ Remembers each ground lost on once, and survives a broken save

## Mission triggers: the building blocks every mission script is made of

- ✓ After: fires once, that many seconds into the mission
- ✓ Every: repeats on its gap, can speed up as it goes, and stops when told
- ✓ OnCapture: fires the first time a side takes a point, and only then
- ✓ When: fires once, the first moment its condition is true (e.g. "the convoy reached the bridge")

## Operation Frostbite: the convoy

- ✓ Four trucks, 46 px apart, and at least 2 must reach the outpost
- ✓ Each truck has 260 hit points and sees 150 px; it is a big target (x1.4 to hit, 14 px wide)
- ✓ Trucks soak up bullets: they take 50% of bullet damage, but blasts and flames in full
- ✓ The trucks wait until a khaki squad is within 190 px of the lead truck
- ✓ With an escort they drive themselves along the road at 4 px a second
- ✓ They halt while any olive soldier is seen within 165 px of a truck
- ✓ At the end of the road they stop 330 px short while the outpost is olive, and roll in once it is khaki
- ✓ Press a truck and the squad escorts it
- ✓ The lead truck is a command post: fresh squads can join the convoy on the road
- ✓ Trucks are not soldiers: they never count toward taking a point
- ✓ Olive bazookas go for the trucks: they pick a truck over a man up to 120 px closer
- ✓ Win: enough trucks are in, the outpost is khaki, and no olive is left near it
- ✓ The report card gives Full convoy for all four trucks in, and Bridge holds for a win with the bridge up

## Operation Frostbite: the bridge

- ✓ Explosions near the bridge chip at its 900 hit points until it goes
- ✓ An olive soldier within 50 px of the bridge, with no khaki within 110 px, blows it after 12 s
- ✓ One khaki man guarding the bridge stops the sappers
- ✓ Once it is blown nobody can cross there, and trucks still short of it take the detour road (the slow track by the ford)
- ✓ Sapper teams come at the times on the bridge, from the entry it names, and go for it
- ✓ A ford over a ravine is a rough track down and up: no wading, unlike a ford over a river

## Operation Frostbite: sectors

- ✓ Sector lines follow the pass: the bridge is C2, the ford D1, the outpost E1, and each ambush team starts inside one sector

## Snow

- ✓ The ground is looks only: men and tanks move on snow at their normal speed, and a step costs what it does anywhere

## Whole games

- ✓ A bot that escorts the trucks and plays the triangle plays Operation Frostbite (on the test range) through to a win or a loss
- ✓ The same seed plays out exactly the same way
- ✓ A bot that plays the triangle plays Operation Sandbox (on the test range) through to a win or a loss

## gear shape lists

- ✓ Every weapon has a side view, every piece a name
- ✓ Every hat has all three views, every pack a back and side view
- ✓ Every kit wears a hat and pack that exist, and every switchable piece of kit has a drawing
- ✓ Every shape is well formed
- ✓ The defaults exist and sit where they belong
- ✓ Every kit names a piece its soldier can carry
- ✓ Tanks: every look picks a turret that exists, every turret has a main gun, every extra a switch

## The screen: keeping the map clear

- ✓ Squad tags over your men follow the HUD setting (now: picked); with "picked", only the squad you picked spells out what it is doing
- ✓ The HUD lab can switch squad tags to full words, letters only, or none
- ✓ A letter badge glows orange while its squad is pinned, attacking or trading shots, and stays dark otherwise
- ✓ A squad sitting quietly at the start has a dark badge
- ✓ A squad off screen gets only a small letter chip pressed against the map edge, pointing the way to it
- ✓ Chips on the map edge slide out from under the zoom button, still in a row
- ✓ Nine squads off the same edge line up along it, never piling inward over the map or on top of each other
- ✓ A tag never sits on soldiers if it can help it: above its men, else below them, and never on another tag
- ✓ The radio never covers the map: a strip under it on phones, a log in the side panel on laptops (10 lines)

## Intel blueprints

- ✓ A box is 12 edges and a sphere is three rings
- ✓ A cylinder stands on its axis and can taper to a cone end
- ✓ Turning the view moves a point sideways and zooming scales it; the view is kept in bounds
- ✓ Every object in the Intel file has a name, a tag, a guess and parts that stay finite, in a sensible size

## Intel unlocking

- ✓ Lists each file once, in the order the operations use them; none open before a win
- ✓ A win alone is not enough: all three medals, any rank
- ✓ Medals without a win do not open it, and a file shared by two maps opens on either
- ✓ A locked file names the first map that uses it and says which medals it still needs
- ✓ Intel that was taken out of the file is not listed

## Unit lab: marks for changed settings

- ✓ An untouched lab shows no changes in looks, for the Army look or any unit

## Map lab drafts: only the missions you touched are kept

- ✓ A touched mission stands in for the game's; a mission added to the game later is there too
- ✓ A mission made in the lab goes at the end; one deleted in the lab stays out; nothing touched is just the game
- ✓ An old draft (the whole list) never takes out a mission added to the game since, and keeps your changes
- ✓ The same settings written in another order count as the same

## Send to game: the lab may have been open since before the game changed

- ✓ Sending twice from one open tab takes a rock out once, not one more each time
- ✓ A change made to the game elsewhere in the file since is kept
- ✓ A page names its data files the way git does, and a send may only name file versions

## Lab changes: writing them into the data files

- ✓ A changed number is swapped in place; the comments and other values around it stay
- ✓ A list position one past the end adds a new last item; null at a position takes that item out
- ✓ Nested keys, list positions and kit({ ... }) calls are followed down to the value
- ✓ A key the file does not have yet is added at the end of its object, in the file's own style
- ✓ A type note such as `{} as Record<...>` is kept when the value inside it is replaced
- ✓ Null removes a key (the powers lab uses it when a power switches between timer and command points)
- ✓ A new soldier type is written as kit({ ... }) so it gets every default
- ✓ Long values break over lines; short ones stay on one line; text uses single quotes
- ✓ Only the data files can be changed: src/data and src/missions
- ✓ The changes are read from the issue's json block, or from a bare paste of the json

## Lab changes: the real data files

- ✓ Every setting a lab can send is written out plainly in its data file, so Send to game can find it
- ✓ The gear maker can rewrite any built-in piece, add a new one and take it out again
- ✓ The map lab can set which specials a map's command post offers, and take the list out again
- ✓ The title lab can add a chapter film and take it out again, and delete one the game has
- ✓ The campaign lab can rewrite the whole campaign: new chapters, missions moved, slots taken out
- ✓ The campaign lab can also cut the campaign down to fewer chapters
- ✓ Every lab with Copy settings also has Send to game
- ✓ The issue link carries the changes (7500 characters): readable when they fit, packed when not
- ✓ Only sends too big even packed go by clipboard, and the pasted block reads back, fenced or bare
- ✓ Pasting a lab's Copy settings text instead says so in a plain sentence (issue #244)

## Time of day

- ✓ Every ground has a light for every time of day, with four bands of ground
- ✓ A map with no time of day, or one nobody knows, gets the usual light
- ✓ Every map in the game is fought at a time of day the game knows, and the painter gets it
- ✓ A Skirmish code always has the same time of day, and every one comes up
- ✓ Tinting keeps a colour see-through, white changes nothing, and the ground settings are left as they were
- ✓ The bands of ground are closed loops, also where high ground runs off the map
- ✓ Gear gets its own side's colours, also when both sides are drawn brighter, and the man's own colours are left as they were
- ✓ The terrain lab has a control for every light setting

## Radio lines and map words: one file the radio lab can reword

- ✓ Every line has a note in the lab saying when it plays, and every note has its line
- ✓ A line uses only the blanks the game fills in for it (anything else would show up as {braces} on screen)
- ✓ No line is empty, and every blank the lab offers has a sample and a word of help
- ✓ Blanks are filled by name; one the game does not give is left as it is
- ✓ The game says what the file says: reword a line and the radio and map words change with it

## Films after a lost battle

- ✓ Army men: every ground has its own film and its own words from HQ, spoken before the film ends
- ✓ Cobalt & Crimson: every ground has its own film and its own words from HQ, spoken before the film ends
- ✓ The ground a mission names is one with a film

## Rivers, lakes, fords and bridges

- ✓ A deep river stops everyone: the only ways over are the fords and bridges on it
- ✓ But you can see and shoot across it
- ✓ A lake (an outline of water) blocks like a river; a bridge on its edge opens a way
- ✓ Wading a ford is slow, like marsh: men x0.55

## Marsh

- ✓ Bogs men down to x0.55 and nearly stops tanks (x0.2)
- ✓ So routes go round it: a marsh step counts x1.8 for men and x6 for tanks
- ✓ Men and tanks in a marsh or a ford are easier to hit (x1.3), either side, but not on a road through it
- ✓ A road across the marsh is a causeway: as fast as a road on dry ground
- ✓ And routes take the causeway: a road step across the marsh costs no more than a road step on dry ground

## Roads

- ✓ Men and tanks, either side, move x1.25 as fast on a road
- ✓ Squads take a road that gets them there sooner, and stay on it; they cut across when it goes too far round
- ✓ Convoy trucks keep their own speed on it

## Buildings men can go into

- ✓ Men walk in; tanks have to go round
- ✓ A man inside is hard to hit from outside: x0.4
- ✓ He sees out of the windows (and can be seen), but an empty building blocks sight like any other
- ✓ Shells and flames hurt men inside more: blasts x1.6, burns x1.6
- ✓ A squad told to defend next to one goes inside it

## The four goals

- ✓ Take & hold: won once every objective is khaki and the waves are beaten; lost if olive takes the start
- ✓ Survive: won when the clock runs out with the start still khaki
- ✓ Destroy: men on a target with no olive within 140 set a charge; 30 seconds later it blows
- ✓ An olive soldier close by stops the charge
- ✓ A target tells the screen what is happening: idle, charging (ticking) or blocked (olive too close)
- ✓ Blasts chip at targets too: 2000 points of damage and it goes up
- ✓ Escort: trucks drive the chosen road; enough must reach its end, and losing too many loses
- ✓ Escort with no road to drive plays as take & hold

## Olive waves

- ✓ Each wave walks in at its entry at its time, and goes for what khaki holds

## The maps that come with the game

- ✓ Every mission is a map in the list, Sandbox and Frostbite first, numbered in list order from 1
- ✓ The commander bot plays a lab map through to a win or a loss

## Sending a new map to the game

- ✓ A map made in the lab goes into the list in src/data/maps.ts as one new item

## Map size

- ✓ A lab map can be 900 to 4800 wide and 600 to 3200 tall, in steps of 50 (Sandbox is 1500 x 950)
- ✓ Up to 2400 x 1600 is recommended; past that the lab warns, and the ground is painted coarser so it still fits in a phone's canvas (16M pixels)
- ✓ The game plays on the chosen size: the ground, the sector grid and the edges all go with it
- ✓ Changing the size moves everything with the edges, and each thing keeps its own size
- ✓ Briefing marks move with the map too

## Ravines and dry washes

- ✓ A ravine stops everyone like a river: the only ways over are its fords and bridges
- ✓ A ford over a ravine is a rough track down and up, no slower; a ford over a river is waded, slowly
- ✓ A dry wash is only painted: nothing stops you

## Cliffs

- ✓ Nobody climbs a cliff anywhere along it, not even where a ford or a bridge is dropped on it
- ✓ So men and tanks sent across it walk round one of its ends
- ✓ A squad ordered up onto the high ground gets there round the end, never through the face
- ✓ But you can see and shoot across it
- ✓ A thin cliff still has no gaps a man can slip through
- ✓ The briefing says so

## A sector cut in two by a cliff (or a river): orders go to the side you pressed

- ✓ Pressing above the cliff means the top of B1, below it the bottom; a sector with no cliff in it is just the sector
- ✓ Defend below the cliff: the squad takes cover below it and never goes round to the top
- ✓ Defend above the cliff: the squad walks round its end and takes cover on top
- ✓ The order remembers the side, so a saved replay plays it back the same

## Olive patrols

- ✓ An olive squad with a route sets off for its second stop and walks the stops round; one without digs in

## Olive waves: trucks and mortars

- ✓ A wave marked Truck rides in from a north-edge entry, five men a truck; from a side entry it walks
- ✓ A wave marked Mortar brings five shells down on what it is going for
- ✓ A mortar barrage starts at its time and comes back every 80 to 110 seconds, on what khaki holds

## Objectives that matter when you take them

- ✓ Reveal: taking it reads the olive radio net, every olive soldier shows for that many seconds
- ✓ Shelled: olive mortars come down on it a few seconds after khaki takes it

## A convoy's detour and late tank

- ✓ Engineers blowing the bridge on the convoy road send the trucks short of it round by the detour road
- ✓ With no detour road the trucks stay on theirs
- ✓ A late tank comes in at its entry once the lead truck is far enough along
- ✓ With no khaki base, the rally point stays a command post until every objective is khaki

## Our own minefields (olive does not know them)

- ✓ Olive men walk straight into a secret minefield; khaki men still go round it
- ✓ An ordinary minefield: everyone goes round it where they can
- ✓ A map can set how many mines a field holds

## Phase two: an objective that shows up later

- ✓ It is not on the map at first
- ✓ It shows up (olive holds it) once every other objective has been khaki that long in a row, and holding them alone no longer wins
- ✓ Losing an objective starts the clock again

## Blowing the bridges cuts olive off

- ✓ A fresh force comes in while there is a way over
- ✓ Once the bridge is down, a force with no way from its entry to the fight stays away

## Convoy speed and where reinforcements arrive

- ✓ A map can set its trucks' speed (left out: 4 px a second)
- ✓ With an arrival spot, the start area's reinforcements turn up there instead

## High ground: hills and clifftops

- ✓ Whoever stands on a hill, either side, sees and shoots x1.25 as far; on the flat, no further than ever
- ✓ A man on a hill hits an enemy who is too far off to hit back
- ✓ Shots from up there hit x1.15 as often, for either side; nobody is harder to hit or slower up there, and hills don't block sight
- ✓ Anyone can climb a hill, tanks too: the straight way over it stays open
- ✓ A river through a hill runs in a valley: low ground along the water, high ground on both banks
- ✓ The top edge of a cliff is high ground, on its high side only and not past its ends
- ✓ A river through a clifftop is low ground too: no bonus on the bridge over it
- ✓ Round a bend in the cliff the high side stays the high side
- ✓ The briefing says what high ground does

## Mission ground plans: the missions do what the plan says (on the test range)

- ✓ Every mission starts with exactly the olive garrisons its plan lists, each man near his spot
- ✓ Objectives, cover and sector lines come from the plan
- ✓ Sandbox waves come at the times in the wave table, with the men it lists, by truck down from their entry
- ✓ The Sandbox briefing rules count the waves in the table
- ✓ Taking the Radio Mast shows every olive soldier for the seconds in the plan
- ✓ Frostbite waves come at the times in the wave table, from the entry it names, with the men it lists
- ✓ Frostbite medals, powers and standard issue come from the plan

## Sending map changes to the game (tried on a copy of the test range file)

- ✓ The map lab sends only what changed: moving a rock and editing a wave fits in the Send to game link
- ✓ Adding cover or taking a man out of a squad sends just that item, not the whole list

## The game's own maps (whatever the map lab makes of them) › Operation Fox

- ✓ Loads and plays: nobody has won or lost at the start, and it runs a minute without a hitch
- ✓ Has a goal: an objective to take or a job to do, and a khaki start
- ✓ Everything sits on the map, and every olive step points at things the map has
- ✓ Standard issue only picks powers the quartermaster offers

## The game's own maps (whatever the map lab makes of them) › Operation Frostbite

- ✓ Loads and plays: nobody has won or lost at the start, and it runs a minute without a hitch
- ✓ Has a goal: an objective to take or a job to do, and a khaki start
- ✓ Everything sits on the map, and every olive step points at things the map has
- ✓ Standard issue only picks powers the quartermaster offers

## The game's own maps (whatever the map lab makes of them) › Operation Mudlark

- ✓ Loads and plays: nobody has won or lost at the start, and it runs a minute without a hitch
- ✓ Has a goal: an objective to take or a job to do, and a khaki start
- ✓ Everything sits on the map, and every olive step points at things the map has
- ✓ Standard issue only picks powers the quartermaster offers

## The game's own maps (whatever the map lab makes of them) › Operation Highwater

- ✓ Loads and plays: nobody has won or lost at the start, and it runs a minute without a hitch
- ✓ Has a goal: an objective to take or a job to do, and a khaki start
- ✓ Everything sits on the map, and every olive step points at things the map has
- ✓ Standard issue only picks powers the quartermaster offers

## The game's own maps (whatever the map lab makes of them) › Operation Brickyard

- ✓ Loads and plays: nobody has won or lost at the start, and it runs a minute without a hitch
- ✓ Has a goal: an objective to take or a job to do, and a khaki start
- ✓ Everything sits on the map, and every olive step points at things the map has
- ✓ Standard issue only picks powers the quartermaster offers

## The game's own maps (whatever the map lab makes of them) › Operation Wellhead

- ✓ Loads and plays: nobody has won or lost at the start, and it runs a minute without a hitch
- ✓ Has a goal: an objective to take or a job to do, and a khaki start
- ✓ Everything sits on the map, and every olive step points at things the map has
- ✓ Standard issue only picks powers the quartermaster offers

## The game's own maps (whatever the map lab makes of them) › Operation Quickstep

- ✓ Loads and plays: nobody has won or lost at the start, and it runs a minute without a hitch
- ✓ Has a goal: an objective to take or a job to do, and a khaki start
- ✓ Everything sits on the map, and every olive step points at things the map has
- ✓ Standard issue only picks powers the quartermaster offers

## The game's own maps (whatever the map lab makes of them) › Operation Lantern

- ✓ Loads and plays: nobody has won or lost at the start, and it runs a minute without a hitch
- ✓ Has a goal: an objective to take or a job to do, and a khaki start
- ✓ Everything sits on the map, and every olive step points at things the map has
- ✓ Standard issue only picks powers the quartermaster offers

## The game's own maps (whatever the map lab makes of them) › Operation Undertow

- ✓ Loads and plays: nobody has won or lost at the start, and it runs a minute without a hitch
- ✓ Has a goal: an objective to take or a job to do, and a khaki start
- ✓ Everything sits on the map, and every olive step points at things the map has
- ✓ Standard issue only picks powers the quartermaster offers

## The game's own maps (whatever the map lab makes of them) › Operation Breakwire

- ✓ Loads and plays: nobody has won or lost at the start, and it runs a minute without a hitch
- ✓ Has a goal: an objective to take or a job to do, and a khaki start
- ✓ Everything sits on the map, and every olive step points at things the map has
- ✓ Standard issue only picks powers the quartermaster offers

## The game's own maps (whatever the map lab makes of them) › Operation Turnstile

- ✓ Loads and plays: nobody has won or lost at the start, and it runs a minute without a hitch
- ✓ Has a goal: an objective to take or a job to do, and a khaki start
- ✓ Everything sits on the map, and every olive step points at things the map has
- ✓ Standard issue only picks powers the quartermaster offers

## The game's own maps (whatever the map lab makes of them) › Operation Boardwalk

- ✓ Loads and plays: nobody has won or lost at the start, and it runs a minute without a hitch
- ✓ Has a goal: an objective to take or a job to do, and a khaki start
- ✓ Everything sits on the map, and every olive step points at things the map has
- ✓ Standard issue only picks powers the quartermaster offers

## The game's own maps (whatever the map lab makes of them) › Operation Stopwatch

- ✓ Loads and plays: nobody has won or lost at the start, and it runs a minute without a hitch
- ✓ Has a goal: an objective to take or a job to do, and a khaki start
- ✓ Everything sits on the map, and every olive step points at things the map has
- ✓ Standard issue only picks powers the quartermaster offers

## The game's own maps (whatever the map lab makes of them) › Operation Gully

- ✓ Loads and plays: nobody has won or lost at the start, and it runs a minute without a hitch
- ✓ Has a goal: an objective to take or a job to do, and a khaki start
- ✓ Everything sits on the map, and every olive step points at things the map has
- ✓ Standard issue only picks powers the quartermaster offers

## The game's own maps (whatever the map lab makes of them) › Operation Alleycat

- ✓ Loads and plays: nobody has won or lost at the start, and it runs a minute without a hitch
- ✓ Has a goal: an objective to take or a job to do, and a khaki start
- ✓ Everything sits on the map, and every olive step points at things the map has
- ✓ Standard issue only picks powers the quartermaster offers

## The game's own maps (whatever the map lab makes of them) › Operation Kingfisher

- ✓ Loads and plays: nobody has won or lost at the start, and it runs a minute without a hitch
- ✓ Has a goal: an objective to take or a job to do, and a khaki start
- ✓ Everything sits on the map, and every olive step points at things the map has
- ✓ Standard issue only picks powers the quartermaster offers

## The game's own maps (whatever the map lab makes of them) › Operation Stampede

- ✓ Loads and plays: nobody has won or lost at the start, and it runs a minute without a hitch
- ✓ Has a goal: an objective to take or a job to do, and a khaki start
- ✓ Everything sits on the map, and every olive step points at things the map has
- ✓ Standard issue only picks powers the quartermaster offers

## The game's own maps (whatever the map lab makes of them) › Operation Last Light

- ✓ Loads and plays: nobody has won or lost at the start, and it runs a minute without a hitch
- ✓ Has a goal: an objective to take or a job to do, and a khaki start
- ✓ Everything sits on the map, and every olive step points at things the map has
- ✓ Standard issue only picks powers the quartermaster offers

## The game's own maps (whatever the map lab makes of them) › Operation Reveille

- ✓ Loads and plays: nobody has won or lost at the start, and it runs a minute without a hitch
- ✓ Has a goal: an objective to take or a job to do, and a khaki start
- ✓ Everything sits on the map, and every olive step points at things the map has
- ✓ Standard issue only picks powers the quartermaster offers

## The game's own maps (whatever the map lab makes of them) › Operation Kingpin

- ✓ Loads and plays: nobody has won or lost at the start, and it runs a minute without a hitch
- ✓ Has a goal: an objective to take or a job to do, and a khaki start
- ✓ Everything sits on the map, and every olive step points at things the map has
- ✓ Standard issue only picks powers the quartermaster offers

## Medal room

- ✓ Shows every medal and ribbon an operation offers, earned or not
- ✓ Counts a medal of any rank as earned, and keeps the rank for the disc
- ✓ A ribbon a mission does not offer is not counted, and every ribbon id has a name
- ✓ Says how each medal and ribbon is earned: the next goal for a medal, the how-to for a ribbon

## Mission words: chips, endings and radio names

- ✓ Running out of squads and reserves says so, on a hold map and on a convoy map alike
- ✓ "Convoy lost" is only for a convoy with too few trucks left, and a taken start area says Overrun
- ✓ An objective's chip never names the sides: ours, enemy, neutral or contested, and the pause checklist knows which without reading the words
- ✓ Rewording a convoy commendation changes the report too
- ✓ Headquarters can be renamed: the name shown changes, and its lines are still news
- ✓ Numbers are said in words up to twelve, then in figures

## looking only at nearby obstacles

- ✓ Gives the same answer as looking at them all
- ✓ Still does after obstacles are taken away and added

## marking the grid only near each obstacle

- ✓ Gives the same grid as asking every cell about every obstacle

## Soldiers and vehicles

- ✓ Health: rifle 100, mg 110, bazooka 100, flame 130, tank 520, ltank 300, engineer 90
- ✓ Speed in px per second (men walk x0.9 of it on a Move): rifle 26, mg 22, bazooka 25, flame 35, tank 30, ltank 38, engineer 26
- ✓ Sight: an enemy standing still is spotted at x0.9 of it: rifle 200, mg 220, bazooka 210, flame 180, tank 245, ltank 245, engineer 190
- ✓ Profile: how easy each one is to hit (machine gunners lie prone): rifle 1, mg 0.6, bazooka 1, flame 1.1, tank 1, ltank 1, engineer 1
- ✓ Size: nobody stands closer than their two sizes added up (rifle 5, mg 5, bazooka 5, flame 5, tank 16, ltank 13, engineer 5)

## Weapons

- ✓ Range: each weapon fires at an enemy just inside it, not just outside (rifle 210, mg 250, bazooka 245, cannon 245, lcannon 220, flame 90, pistol 110)
- ✓ Cooldown: seconds between shots, give or take a little (rifle 1.9, mg 2.4, bazooka 3.8, cannon 3, lcannon 3.4, flame 0.25, pistol 1.6)
- ✓ A machine gun fires bursts of 6 rounds, 0.08 s apart
- ✓ Accuracy and falloff: the hit chance is accuracy up close and drops by falloff at max range (rifle 0.5 / 0.6, mg 0.3 / 0.5, bazooka 0.85 / 0.25, cannon 0.55 / 0.4, lcannon 0.5 / 0.4, pistol 0.4 / 0.6)
- ✓ The flamethrower never misses: everything in its cone burns
- ✓ A bullet or flame hit does its damage to a man, and x vsArmor to a tank (rifle 38 / x0, mg 30 / x0.02, flame 11 / x0.3)
- ✓ A bazooka rocket that hits does 190 damage (x1.4 to a tank), and its blast hurts everyone within 22 px (up to 55 more)
- ✓ A bazooka rocket flies at 230 px per second
- ✓ A tank shell bursts where it lands: up to 50 damage within 28 px. A direct hit on another tank adds 40 x0.45
- ✓ A light tank's gun bursts smaller: up to 35 damage within 18 px (a tank's: 50 within 28)
- ✓ Suppress: how much one hit pins the target (rifle 0.18, mg 0.34, flame 0.35, pistol 0.08)
- ✓ Setup: mg and bazooka stop to fire, even on Attack; the others shoot on the move
- ✓ The flame cone is 0.42 radians either side of where the flamer aims
- ✓ Riflemen near a tank lob a grenade every 7 s or so; 55.00000000000001% land on it
- ✓ Only units with grenades throw them: rifle yes, mg no, bazooka no, flame no, tank no, ltank no, engineer no
- ✓ Bullets barely scratch a tank: rifles do 0% damage to armor
- ✓ A bazooka rocket is a real projectile that takes time to fly
- ✓ A rocket aimed at a man mostly overshoots him: accuracy against men is x0.2
- ✓ The flamethrower ignores cover and only burns what is in front of it
- ✓ Hard cover between shooter and target cuts the hit chance to 35%

## Combat rules

- ✓ Shooting while walking: hit chance x0.5
- ✓ Shooting at someone walking: hit chance x0.85
- ✓ A fully suppressed shooter's hit chance drops by 55.00000000000001%
- ✓ Suppression wears off at 0.3 per second
- ✓ A blast shoves men near it up to 14 px away
- ✓ A missed round flies on up to x1.3 the weapon's range, hitting a man it passes 40% of the time
- ✓ A pinned machine gunner or bazooka holds fire (pinned heavy weapons can't fire: true); once the pinning wears off he shoots

## Spotting: who sees whom

- ✓ Standing still makes a man harder to see: x0.9
- ✓ A man in scrub is seen x0.55 as far
- ✓ A man in smoke is seen x0.35 as far
- ✓ A khaki squad lying low in cover is seen x0.6 as far
- ✓ Tanks are seen from x1.15 as far, wherever they are
- ✓ Anyone who just fired is seen at full sight

## Orders: one press, the squad works out the rest

- ✓ Walking pace by order, x the man's own speed: move x0.9, attack x1.2, defend x0.9, suppress x0.9, flank x1.1, escort x1
- ✓ Tanks drive at their own speed whatever the order
- ✓ Pinning fire comes 1.3x as often
- ✓ Flankers pick a spot about x0.65 their range from the target (kept between 90 and 170 px)
- ✓ Flankers' routes count every spot the target can see as up to 4 extra steps, so they sneak round behind cover
- ✓ Escorts spread out in a ring 38 px round the tank

## Crowds

- ✓ A man held up within 30 px of a waypoint skips on to the next one
- ✓ A man who makes no headway towards a far spot (a wall in the way) settles where he is after 4 s
- ✓ A man who can't get to his spot (a tank parked on it) settles where he is after 1.2 s instead of shoving forever
- ✓ Two men standing exactly on top of each other get pushed apart

## Riflemen: cheap, endless grunts

- ✓ A replacement rifle squad costs 2 reserves and a late-starting one arrives 10 s in
- ✓ You start with 2 rifle squads
- ✓ Nobody respawns: a fallen rifleman stays down
- ✓ A lost rifle squad's replacement of 6 men can arrive 10 s after the last, and takes 2 from the reserves
- ✓ Fresh rifle squads arrive at the command post nearest where you want them
- ✓ A rifle squad comes only for an empty rifle place on the map's roster: two places, two squads
- ✓ A roster holds at most 6 squads, riflemen and specials together; the rest are dropped
- ✓ Every squad is named by its type and a number: Rifles 1, Rifles 2... tagged R1, R2... on the map, like Machine gun 1 (M1) or Tank 1 (T1)
- ✓ Riflemen are tuned like any special: their card and requisition line say "Riflemen" with the hint "Generalist", and a new name carries into the field
- ✓ A wiped-out rifle squad is gone for good: its card disappears
- ✓ Lost riflemen are counted
- ✓ Riflemen lob grenades at a tank that gets close: grunts can kill armor, slowly

## Special units: called in from a command post

- ✓ Cost, cooldown and first arrival: mg 3 / 15 s / 15 s, bazooka 3 / 15 s / 15 s, tank 6 / 25 s / 25 s, ltank 4 / 22 s / 22 s, flame 3 / 20 s / 20 s, engineer 3 / 10 s / 0 s
- ✓ Command calls out the first olive tank, MG, bazooka or flamer it sees and what beats it: the same kind at most every 20 s, any kind 6 s apart
- ✓ Each map picks which specials its command post offers (map lab Mission tab); a map that picks none offers them all
- ✓ A special costs its price in reserves when it arrives: an MG team, a bazooka team, a tank, a flamer, engineers
- ✓ A squad the reserves cannot pay for does not come
- ✓ After one arrives, the next of its kind waits out the cooldown
- ✓ Specials arrive at the command post nearest where you need them
- ✓ The tank is the first special that isn't ready at the start: it arrives after 25 s

## Support powers

- ✓ Timer powers recharge on their own (first ready / cooldown): uav 0 s / 15 s, smoke 0 s / 35 s, supply 20 s / 15 s
- ✓ Command-point powers cost: arty 3 CP, napalm 4 CP, para 4 CP, air 5 CP, heli 5 CP; after a call, that power can't be called again for 8 s
- ✓ UAV: everything within 240 px is marked for 15 s
- ✓ Smoke: a 78 px cloud that blocks sight for about 22 s
- ✓ A squad told to attack walks on through smoke until it can see, instead of waiting for it to clear
- ✓ Supply drop: patches up every khaki soldier within 100 px of the crate
- ✓ Artillery: 7 shells scattered up to 70 px around the mark, each 130 damage across 44 px
- ✓ Artillery spread is yours to pick: drag out from the mark to scatter the shells anywhere from 20 px (one spot) to 180 px (a whole area)
- ✓ Napalm: a line of fires 36 px across that burn for 9 s, 9 damage four times a second
- ✓ Paratroopers (4 CP): five men drop where you mark
- ✓ Airstrike: 5 bombs in a line, each 150 damage across 54 px
- ✓ Smoke takes 1.2 s to bloom before it blocks sight
- ✓ The supply crate hangs under its chute for 2.6 s before anyone can use it
- ✓ Artillery: the first shell lands 2.2 s after the call, then one every 0.45 s
- ✓ Napalm: 6 fires 40 px apart; tanks take x0.5 of the burn and each burn pins by 0.3
- ✓ Planes fly at napalm 520 px/s, para 520 px/s, air 520 px/s
- ✓ Paratroopers float down for 2.8 s and land in a ring 26 px around their leader
- ✓ Airstrike bombs fall 55 px apart, each drifting up to 14 px off the line
- ✓ Olive mortar shells: 130 damage across 44 px
- ✓ Artillery costs 3 command points and lands after a short warning
- ✓ You cannot call a command-point power you cannot afford
- ✓ Your own shells and rockets only hurt the enemy
- ✓ With friendly fire turned on, explosions hurt your own men too
- ✓ A supply drop gets every special ready 15 s sooner
- ✓ Aim the airstrike by pressing the spot and sliding the way the plane should fly: the line of drops runs that way
- ✓ The airstrike drops in flight order, the first one nearest where the plane came from
- ✓ A plain tap (or a slide under 12 px) sends the airstrike up from the south, like before
- ✓ Aim the napalm run by pressing the spot and sliding the way the plane should fly: the line of drops runs that way
- ✓ The napalm run drops in flight order, the first one nearest where the plane came from
- ✓ A plain tap (or a slide under 12 px) sends the napalm run up from the south, like before
- ✓ HQ says which way the bomber comes in from
- ✓ The plane starts off the map whichever way it flies, and is gone once it has flown out the other side

## Helicopter gunships

- ✓ 3 gunships (5 CP) fly out from HQ at 240 px/s and hover in a ring 40 px round the mark
- ✓ They shoot olive men within 75 px of the mark for 7 s, then fly back to HQ
- ✓ Each heli fires a round every 0.12 s; a round hits 50% of the time for 12 damage (x0.1 on tanks) and pins by 0.12
- ✓ Olive machine guns and bazookas shoot back: they hit a heli 40% of the time; bullets do x0.35, rockets hit in full; each heli has 320 health
- ✓ A heli down to 40% health breaks off and flies home early
- ✓ A wrecked heli spins down for 1.6 s, then crashes: 120 damage across 50 px, never to khaki

## Command points

- ✓ You start with 3 and can bank at most 15
- ✓ Each olive soldier killed earns 0.25; a tank earns 1 more
- ✓ Each olive wave that comes in earns 1

## Objectives

- ✓ More than 3 men in the circle don't capture any faster
- ✓ The khaki trucks fall at x0.5 the normal speed
- ✓ Three men standing in an empty circle take it in about 19 s
- ✓ No capture while any enemy is inside the circle
- ✓ Taking a point earns 2 command points
- ✓ Operation Sandbox is lost if olive overruns the khaki trucks

## Mission difficulty (for Matt and Claude, never shown to players)

- ✓ A mission is Easy if the relaxed bot (orders every 40 s) wins 80% of games, Medium if it takes the steady bot (every 15 s), Hard if it takes the commander
- ✓ The bots differ only in how often they give orders
- ✓ Fair reserves cover 9 of 10 wins plus a fifth to spare, rounded up to the next 5
- ✓ A win should take 5 to 10 minutes

## The game keeps olive as steps

- ✓ An old map's wave list reads as steps: at its time, a fresh force from its entry goes for the goal
- ✓ Every game map has its olive as steps now (no old wave lists left), and they all point at real things
- ✓ The lab warns about a step that points at something the map does not have

## When a step goes

- ✓ At a time: a fresh force walks in at its entry right on time (it is a wave, and counts as one)
- ✓ After another step: that many seconds after it went
- ✓ When khaki takes an objective: the counter-attack goes the moment it turns khaki, not on a clock
- ✓ When khaki walks into a sector
- ✓ When another step's olive is all dead (and not before that step has gone)
- ✓ When targets are blown (destroy maps)
- ✓ Each step goes only once

## Who it is for, and what they do

- ✓ Attack a sector: the force gets the sector order khaki squads get (hunt it down, then hold it)
- ✓ Defend a sector: digs in there and never leaves
- ✓ A fresh force on trucks gets its order when it jumps down
- ✓ A placed squad, by name: a patrol stops walking its route and goes
- ✓ Every placed olive squad at once
- ✓ Another step's olive: a force that went for the goal can be sent somewhere else later
- ✓ And back again: a force holding a sector, sent for the goal later, leaves the sector behind (move in, then push)
- ✓ A force on trucks going for the goal of a destroy map heads for a target, like one that walks in
- ✓ Mortars: five shells in the sector (or on the goal), no men

## Winning a hold map with olive steps (Matt, 2026-12-10)

- ✓ Not while a step is still due on the clock
- ✓ Not while olive a step brought is still alive
- ✓ A step waiting on something khaki never did doesn't hold up the win
- ✓ But a counter-attack on taking the last objective has to be beaten first

## Packs

- ✓ Every page builds into the pack's own folder
- ✓ Every version of the game lists them all, by the name on their title screens
- ✓ Every page loads ui/pack first, so a pack's saves never mix with another's
- ✓ A pack keeps its saves under its own name; the army men game keeps today's keys
- ✓ A pack's copy of a data file still finds the game's code from the pack folder
- ✓ Send to game in a pack writes into the pack's files and counts per pack
- ✓ A pack's first change to a file starts from the army men copy
- ✓ New pack: the starting look, its own campaign and only the practice map
- ✓ Wording in a pack: only the changed lines go in its pack-words.ts; every other line stays the army men game's
- ✓ The lab bar picks a pack and keeps you on the same lab

## A pack file that builds on the army men game's own

- ✓ Reads the army men file, while every other file reads the pack's copy

## A pack's soundtrack

- ✓ Every Cobalt & Crimson mission and its title screen name a song the pack has
- ✓ Cobalt & Crimson opens and closes on its own music, not the army men game's

## A pack as an installed app

- ✓ Cobalt & Crimson has its own icon, id and saved copy, apart from the army men game's

## Crates the enemy leaves behind

- ✓ One in every 1 enemy tanks and trucks destroyed drops one; your own tank never does
- ✓ Set to 0, squads or vehicles never drop any
- ✓ One in every 2 enemy squads wiped out drops one, and only once its last man is down
- ✓ Gives back 40% of the squad's full strength: wounds first, then missing men
- ✓ Men who come back fight on with the squad, and enough crates make it whole again, never more
- ✓ A squad at full strength, an ally or the enemy leaves it where it is
- ✓ It takes a man within 30 px, and an untouched crate is gone after 30 s
- ✓ A squad with nobody to shoot at sends a man for one within 110 px, and he goes back to his place
- ✓ One in every 2 crates holds command points, but only where a power costs them
- ✓ A crate of points gives 2, to any squad, hurt or not; full up at 15, it stays where it is

## Player plans

- ✓ A step at a set time gives its order then, and not before
- ✓ A step can follow another one after a wait
- ✓ A call-in that is still cooling down keeps trying until it goes
- ✓ A group order stands: riflemen called in later join the latest order for all riflemen
- ✓ "when a sector is clear" means our men stand in it and no olive is left alive in it, seen or not
- ✓ A plan can hand the battle to a bot, which plays on from there
- ✓ A step that never got its moment (or its squad) is reported as never went
- ✓ A plan's game is saved and plays back exactly, like anyone's

## Power styles

- ✓ The army men game has none: smoke is smoke and an airstrike is a plane
- ✓ A shield dome stops enemy shots from outside, not yours and not from inside
- ✓ Men under a dome take no harm from a rank firing at them, and shoot back
- ✓ An EMP freezes the enemy in its circle, tanks too, and it wears off
- ✓ A beam sweep burns the enemy along its line and spares your men
- ✓ Drop pods crush what they land on and leave their men
- ✓ A sentry turret lands, shoots the enemy in reach and packs up

## Power visuals: the lab can tune every one

- ✓ Every visuals setting has a label and a slider range in the powers lab
- ✓ The lab names every field of a drawing part

## Power visuals: the defaults look as they always did

- ✓ Planes (napalm, paratroopers, airstrike): 1.6x, a long body, a wide wing and a tail, shadow 34 across and 46 down at 25%
- ✓ The UAV drone circles 70 px out at 0.8 rad/s inside a dashed ring (6 px dashes, 45% strong, 1.5 px wide)
- ✓ The gunships: cabin, tail boom and fin in the shadow; glass and two gun pods only on the machine; a 17 px rotor at 28 rad/s
- ✓ Smoke: 11 puffs, blooming in over 1.2 s and fading out over 3 s
- ✓ Napalm fires: 7 flames that die down over 2 s
- ✓ Parachutes (supply, paratroopers): drop 90 px, a 10 px canopy, 3.4 px load
- ✓ The warning ring closes in over the last 1.6 s from 48 px (artillery and airstrike)

## Power visuals: drawing parts

- ✓ The shadow skips parts marked top, and outlines only parts marked line

## Progress backup code

- ✓ A code carries every mission result and the tips seen, and nothing else on the device
- ✓ Restoring a code on a blank device gives back the same results
- ✓ A code from before defeat films were kept leaves the ones on this device alone, and odd film names are dropped
- ✓ Restoring replaces this device's results: old ones go, and settings are left alone
- ✓ Pasting with stray spaces or line breaks still works
- ✓ Bad input is turned away without crashing: empty, not a code, damaged, too big
- ✓ Only plain results get through: medal ranks 0-3, a win flag, short ribbon names; names and values that could do harm are dropped
- ✓ A broken saved entry on the device is skipped, not fatal
- ✓ Clearing wipes results, tips, kept battles and skirmish picks, and leaves settings and lab drafts alone
- ✓ In a pack, clearing and backing up reach that pack's own saves, and never the army men game's or another pack's

## Everyday objects

- ✓ There are four relics and four wrong-sized shapes, plus one object for every Intel file
- ✓ Every map that opens an Intel file shows that file's object
- ✓ Picking a map's intel swaps the old file's object for the new one and keeps the rest
- ✓ Every prop is a shape list with a name and a size range that holds its start size; at most one waits on each ground
- ✓ Every object on a real map is a known kind, sized, and inside the map
- ✓ They reach the painter, and resizing the map moves them with it
- ✓ They change nothing in a fight: no cover, no objective, no radio

## Pulling back

- ✓ Mg: sent to a spot behind them, they go
- ✓ Bazooka: sent to a spot behind them, they go
- ✓ Rifle: sent to a spot behind them, they go
- ✓ A machine gun crew holds its fire while it leaves, and still stops to shoot when sent forward

## Radio: what matters stays on screen

- ✓ A red line (a threat, a squad request, an objective slipping) sticks on top for 10 s, however much chatter follows
- ✓ Red lines stick: 1 on the phone strip, 2 on the laptop log, newest first to show
- ✓ A squad request stays up until it is answered or runs out, not just for a while
- ✓ A newer red line of the same kind replaces the old one up top
- ✓ The same kind of chatter within 6 s folds into one line that names every sector
- ✓ Other chatter sooner than 3 s after the last chatter line is skipped; Command and your own orders never are
- ✓ Squads tag their chatter with its kind and sector, so it can fold

## Radio: how long a garbled line lasts

- ✓ Each written word becomes 1 garbled syllables, at least 2 and at most 6 a line
- ✓ Each syllable takes about 0.16 s (0.13 s when the line ends in "!"), and 40% of them run 1.45x long for a pause
- ✓ No line talks for more than about 1 s: slower speech says fewer syllables instead of running long

## Radio: every kind of line has its own sound and icon

- ✓ A red line opens with the alarm; your own order being taken opens with the "roger" chirp
- ✓ Squad chatter gets its kind from what it is about: contact and pinned, man down, fresh squads, a cleared spot
- ✓ Plain talk with no kind gets no sound tag and no icon, just the voice
- ✓ Each kind has its own tag sound (pitch and loudness in RADIO.tags) and its own icon
- ✓ In a real fight, contact comes in as contact, men lost as losses, and a wiped squad as a loss from Command

## Playing a mission again

- ✓ Starting the same mission again paints its ground fresh, so a wiped picture never shows as a black map
- ✓ The ground is painted again when the browser says it restored a wiped canvas, mid-game too
- ✓ Coming back to the page from another app paints the ground again
- ✓ Abandoning one mission and starting another (Frostbite) paints the new ground fresh
- ✓ The map checks its ground about once a second and paints it again if the browser quietly wiped it
- ✓ It also notices when the screen-sized copy of the ground was wiped, not just the full map picture
- ✓ The fog's ready-made sight holes are made again whenever the ground is (a phone may wipe them too)
- ✓ A phone short on canvas memory gets the ground at half detail instead of a black map
- ✓ If the phone drops the screen canvas itself, the map asks for it again instead of staying black
- ✓ A screen that is blank only because it was just resized is left alone
- ✓ The ring that flashes where you gave an order does not carry over into the next mission

## Keeping the game running

- ✓ One part of a frame failing (music on a phone, say) never stops the others: it shows once as a note
- ✓ The game asks for its next frame before drawing this one, so no error can end the loop

## Squads call for support with a marker on the map

- ✓ A squad with an olive tank within 230 px asks for air, or else arty, and the marker sits on the tank
- ✓ Enemies farther than 230 px don't count
- ✓ Down to 50% of its men with enemies near, it asks for heli, or else smoke, or else supply
- ✓ Half its men pinned with enemies near: it asks for arty, or else smoke
- ✓ Shot at in the last 3 s with no enemy in sight: it asks for uav over itself
- ✓ It only asks for a power you brought and can pay for right now
- ✓ Older saved games could OK a request: the power lands on the marker and costs what it always costs (5 CP for the airstrike)
- ✓ Sending the power it asked for by hand, anywhere on the map, ends the request: the squad knows it is spent
- ✓ Ignored, the marker goes away after 12 s
- ✓ One request at a time, none sooner than 20 s after the last, and the same squad waits 45 s

## The triangle: machine gunners beat bazookas, bazookas beat tanks, tanks beat machine gunners

- ✓ An MG team beats a bazooka team most of the time, but not always
- ✓ A bazooka team beats a tank most of the time
- ✓ A tank beats an MG team most of the time

## Stray bullets

- ✓ A missed shot keeps flying and can hit the next enemy in its path
- ✓ Friendly fire is off: a stray bullet passes harmlessly through your own men
- ✓ Turning friendly fire on in the stats file lets strays hit your own men again
- ✓ A wall stops a stray round
- ✓ Soldiers off to the side of the bullet line are safe

## Orders: pick a squad, pick a sector, Attack or Defend

- ✓ The map is split into sectors named like a field map: letters across the top, numbers down the side, A1 top-left
- ✓ Sector lines follow the ground: in Sandbox the Mast is A1, the Well C2 and the trucks B4, each whole inside its sector
- ✓ Defend: the squad goes into the sector carefully, takes cover there and stays inside it
- ✓ Defend: enemies outside the sector are left alone, even in plain sight
- ✓ Defend: an enemy who comes into the sector gets fought: men out of sight of it move to firing spots inside the sector
- ✓ Defend: once the fight is over, the men go back to their spots
- ✓ Attack: the squad runs in, shooting on the move, and goes after an enemy inside the sector
- ✓ Attack on a sector with an enemy objective in it: the men fight their way in and capture it
- ✓ Once an attacked sector is clear, the squad holds it: the Attack turns into a Defend ("C2 clear. Digging in!")
- ✓ A tank never digs in, so after clearing a sector it says "C2 clear. Holding here." instead
- ✓ On the way, the order never changes: an Attack shot at from outside its sector shoots back on the run and keeps going
- ✓ Defend goes carefully instead: shot at on the way, the men stop to shoot back
- ✓ Attack: riflemen facing an enemy dug in behind cover sneak round to a side where it has none
- ✓ Flankers that reach the side switch to attacking the target
- ✓ Attack with machine gunners: they stay put and pin the enemy down (x2.5 suppression, even near misses count)
- ✓ Pinning fire pins harder than a plain attack
- ✓ Tanks, bazookas and flamers always charge
- ✓ Hold on one of your tanks: the squad escorts it, following and staying close
- ✓ A squad whose men are mostly pinned shows as Pinned, and says which sector it is stuck in
- ✓ The radio speaks in sectors: first contact names the sector the enemy is in

## Spot orders: press a spot, drag

- ✓ A squad goes to the spot, and the circle is the drag's length, between 60 and 320 px
- ✓ Once there, the men face the way the drag pointed
- ✓ With no drag they face the nearest enemy they know of, else the way they walked
- ✓ A squad hunts known enemies inside the circle and ignores the walk-by beyond it
- ✓ The sector holding the spot is its name on the radio
- ✓ Men never dig in: sitting still changes nothing

## Report card

- ✓ Thrift is the reserves left at the end of a won mission: more is better
- ✓ No commendation depends on riflemen only: an old saved grunt ribbon is just ignored

## Reserves: reinforcements arrive on their own

- ✓ A map starts with 100 reserves unless it sets its own
- ✓ Squads marked "starts on the field" are there at the beginning, for free; the others are not
- ✓ A squad that does not start arrives by itself once its wait is over, 3 s apart, and pays its cost
- ✓ A lost squad is replaced by one of its kind, after its wait, while the reserves last
- ✓ Nobody left on the field and no reserves to pay for another squad: the mission is lost
- ✓ With reserves left, losing the whole field is not the end: the next squad comes
- ✓ You pick where they come in when you hold more than one command post: tap one

## Reserves: what is on its way

- ✓ Each empty place on the roster shows as incoming, with how long until it can come and why it is held back
- ✓ Nothing is incoming once the roster is full

## Regiments

- ✓ A squad drawn on the map fields STATS.regiment men for each one listed, and engines stay single
- ✓ Swordsmen sent into archers by mistake live long enough for knights from across the field to save them (Matt 2026-12-25)

## Hand weapons

- ✓ Men trading blows stand their ground: nobody slides or gets shoved about
- ✓ A mistake can be called off: men ordered well away from a fight turn round and go
- ✓ Archers called back stop shooting and go
- ✓ A swordsman has to come within arm's length before he can strike
- ✓ The enemy never stands and stares at a man he can see
- ✓ Men fighting spread out instead of standing on one spot
- ✓ A knight hits far harder at the end of a gallop, but not a man with a pike

## Arrows

- ✓ A fire-pot sets the ground alight under a crowd, and never burns the side that threw it
- ✓ An arrow flies: it is loosed first and lands a moment later

## The triangle

- ✓ Archers beat pikemen, pikemen beat knights, knights beat archers

## Its powers

- ✓ Arrows, stones and pitch come down on the enemy a moment after the call, with no plane
- ✓ The supply wagon heals the men it reaches

## Its parts fit together

- ✓ Every battle has a map, a briefing, a song and props that exist
- ✓ Its supplies leave a wagon standing, not a drop pod from another game
- ✓ Every sound its powers and weapons ask for exists
- ✓ Its own words never speak of guns, tanks, planes or radios

## Saved games

- ✓ A saved bot game plays back exactly the same, order for order, to the same end
- ✓ Your own orders are kept the same way: where reinforcements come in, sector orders and powers, each on its tick
- ✓ Watching a battle back (Watch it back on the report) is view only: no order or pick-up power changes it
- ✓ A call that was not ready yet changes nothing, so it is not kept
- ✓ A replay keeps its own copy of the map: editing the map later does not change what you watch
- ✓ A replay notes the battle code it was played with: a change to the rules shows, a change to a map doesn't
- ✓ A replay notes the game numbers it was played with, so the lab can warn when they have changed since

## A fort

- ✓ Walls and gates start at full strength
- ✓ A press near enough to a wall means that wall
- ✓ A catapult has to stand still a moment before its first stone
- ✓ A long wall is cut into stretches and a gate stays whole
- ✓ Men sent inside while it is shut walk up to the wall and stay outside
- ✓ No blade reaches through a wall
- ✓ A ram sent at the gate breaks it, and then men can walk in
- ✓ A catapult breaks a stretch from afar, on its own if nobody tells it which
- ✓ Swordsmen can hack through a gate, far slower than a ram, but not through the wall
- ✓ Sappers dig through any stretch of wall they are sent to
- ✓ A man inside a shut fort is out of reach on foot until something gives way
- ✓ A trebuchet stone cracks a wall
- ✓ Siege engines only come where there are walls

## The player's own fort

- ✓ His men walk out through the gate, and the enemy cannot walk in
- ✓ Nobody breaks his own wall
- ✓ An enemy ram goes for the gate and an enemy catapult for the wall, with nobody telling them
- ✓ Once there is a way in, the whole attack goes through it
- ✓ Sentries on the walls see far over the fields

## Finding your way: start page and lab bar

- ✓ The main link opens a start page with a big Play button, every lab, and the old prototype
- ✓ The first prototype lives on, untouched, at /prototype/
- ✓ Every lab page in the site has a place on the start page
- ✓ Every lab shows the lab bar along its top: home, the game, then every lab
- ✓ The game never mentions or links to the labs: they are dev tools, not part of the game
- ✓ Every lab's Guide link opens that lab's own section of the README
- ✓ Labs point to the README for how-tos, not to a person or a chat to ask

## Skirmish: battle codes

- ✓ A code is a ground word and a number, read however it is typed
- ✓ The same code always makes the same map; another code makes another
- ✓ A skirmish is never one of the campaign's maps, so it keeps no progress

## Skirmish: the maps follow the map rules

- ✓ Every map is big (2400 x 1600), on the code's ground, with the code's goal and difficulty
- ✓ No river, ravine or cliff runs right across the map, and nothing to take sits in water or on a cliff
- ✓ Men and tanks can reach every objective from the start, and olive can get in from every entry
- ✓ Olive's steps all point at things the map really has
- ✓ Khaki doesn't always start in the same place: edges, corners, sometimes mid-map
- ✓ Skirmish has no intentional tricks: no wire, mines, traps, pillboxes, flak, rescues or engineers
- ✓ Hold maps come in two phases: outer objectives first, then a main one shows up, and olive hits back when you take ground
- ✓ Every map has at least two olive entries, an objective or targets or a road to drive, and a full squad roster

## Skirmish: hills

- ✓ Hills come up to the number set for the ground, and never in towns
- ✓ Hills are only added: the rest of a code's map is the same with none
- ✓ No hill covers an objective, the start, an entry, a crossing, a building or a guard, or touches water or a cliff
- ✓ Some hills have a job: most battles to take a place have one where a rifle outranges its guards

## Skirmish: the Random button

- ✓ Deals only codes on the checked list, narrowed by ground, goal and difficulty
- ✓ Doesn't deal a map played lately while there are others to choose from
- ✓ The checked list holds only real codes, each with the bot's win time inside 12 minutes

## Skirmish: the names and lines are the menus lab's

- ✓ Changing the names, or how many there are, never moves anything on a map
- ✓ The briefing and the banners say what the lab says
- ✓ A ground's code word can change; the battle's id does not, so saved battles still open
- ✓ No Skirmish word names the enemy's side

## The soundtrack: every song can play

- ✓ The game always has at least one song, and every song has a name and a BeepBox song that reads
- ✓ Each song's layers name only channels it has, and no channel is in two layers; something plays always

## The soundtrack: taking a song back out to BeepBox

- ✓ A song's BeepBox link is beepbox.co plus its text, untouched: what you copy is what was pasted, and BeepBox reads it

## The soundtrack: which song plays

- ✓ A map plays the song it names; with none named, Theme 1: the ground never picks the song
- ✓ No two maps play the same song
- ✓ A skirmish plays a song from an operation on the same ground, the same one every time for a code
- ✓ A song that has been taken out never means silence: the map falls back to Theme 1, then the first song there is
- ✓ Every map and the title screen resolve to a song in the list

## The music lab: what it tells you about a song

- ✓ Reads a pasted link whole or as just the part after the #, and says how long the song is and how much of it repeats
- ✓ A loop shorter than 60 seconds gets a "short loop" flag, so you can see which songs get repetitive over a 5 to 10 minute mission
- ✓ Text that is not a BeepBox song is turned down with a plain sentence
- ✓ Replacing a song with a new link keeps its channel tags: notes and drums each keep theirs in order, new channels play always, and there is always something to hear
- ✓ Lengths read as minutes and seconds

## Soundtrack

- ✓ Lists each song once, in the order the operations use them, and none are open before a win
- ✓ Beating a map unlocks the song assigned to it
- ✓ A song shared by two maps opens on either win, and names the first map while locked
- ✓ A song that was taken out of the soundtrack is not listed

## The stats file

- ✓ Every number in src/data/stats.ts is checked by at least one rule

## Area select: hold to sweep up several squads

- ✓ The circle starts at 34px on screen and grows to 120px over 0.6s of holding, then stops growing
- ✓ With grow time 0 the circle is full size at once
- ✓ A squad is caught when any one of its living men is inside the circle
- ✓ Dead men do not count: a squad whose only man in the circle is dead is not caught
- ✓ Sliding paints the circle along the way: squads anywhere on the trail are caught

## Double-tap a squad: pick every squad of its type

- ✓ Double-tapping a rifle squad picks every rifle squad
- ✓ Each special is its own type: MG teams pick MG teams, not tanks
- ✓ The second tap counts only on the same squad, within 350 ms; slower, it is an ordinary tap (a picked card unpicks)
- ✓ On the map the second tap goes by place, so a tag that shifts under the finger cannot steal it

## The look of each kind of ground

- ✓ There are four grounds today: desert, alpine, swamp and town, each with its own name
- ✓ Every ground sets every look setting (none can be missing or extra)
- ✓ Every colour is #rrggbb, or #rrggbbaa when see-through
- ✓ The drawing choices are ones the painter knows
- ✓ Counts and sizes are never negative; the light share of patches is between 0 and 1
- ✓ A map with an unknown ground is painted as desert rather than failing
- ✓ Every look setting is used by the painter, so no dead setting can hide in the file
- ✓ The terrain lab has a control for every look setting

## unit lab test fights

- ✓ Fields both armies on open ground whatever the scene
- ✓ Puts men in buildings and pillboxes, and everyone on their hill or marsh
- ✓ Cover stands between the men and the enemy, on whichever end they fight
- ✓ Men told to hold stay put; men told to attack come on
- ✓ A saved scene with unknown settings falls back to plain

## Theater

- ✓ Keeps the last 5 battles, newest first, whether won, lost or left early
- ✓ Keeping the same battle twice lists it once
- ✓ When the browser is short of room the oldest battles go first, the new one stays
- ✓ A damaged or empty store gives an empty list, never an error
- ✓ A battle played on other game numbers is marked old but still listed

## Theater: codes

- ✓ A battle copied out as a code comes back the same
- ✓ A wrong or damaged code is refused, not crashed on

## The screen theme

- ✓ Every colour is #rrggbb
- ✓ Every battlefield colour is drawn by the renderer, so none is a dead setting
- ✓ The starting looks set every setting the theme has
- ✓ Every theme value is used by the page, so none is a dead setting
- ✓ The page declares no colours or fonts of its own that the theme should own
- ✓ The build writes the theme into the game page
- ✓ Fonts come from one Google Fonts link, each family once with all its weights

## Panel styles

- ✓ The theme picks one of the three styles
- ✓ Console and parchment each reshape the menus; folder is dossier.css as it is
- ✓ Panel styles take every colour from the theme (no colour of their own)

## Button shapes

- ✓ Every shape, finish and letters choice in the lab has its own rule (rounded, flat and as-designed are the plain look)
- ✓ Button rules change shape, finish and letters only, never size, so tap targets stay the same

## Theme packs

- ✓ A pack uses its own copy of a data file when it has one
- ✓ And the army men copy for every file it leaves out
- ✓ The army men game (no pack) is src/data as it is

## First-time tips

- ✓ Chatter is dropped while a tip is up, and HQ news waits until it is over
- ✓ A squad answering your order is never held
- ✓ A red line takes the phone's strip for 4 s, then the tip comes back with the time it had left
- ✓ Doing the thing ends the tip for good
- ✓ A tip cut off before anyone could read it shows again next battle
- ✓ Tips about things that turn up in battle keep 8 s apart
- ✓ A tip about a crate or a support request goes when the crate or the request does

## Tank traps

- ✓ Tanks and trucks can't get through anywhere along them; men can
- ✓ So a tank sent across a short line drives round one of its ends, while men walk straight through
- ✓ A tank sent past tank traps with no way round stops at them, and a rifle squad walks on through
- ✓ You can see and shoot across them
- ✓ A tank trap line comes in stretches about 48 px long: a gap is always a whole stretch
- ✓ Driving into them does nothing: a tank never flattens tank traps
- ✓ Engineers blow a gap where they're sent: hold on the traps, 8 s of work, that stretch is gone, and a tank drives through
- ✓ A convoy halts when tank traps stand across its road 26 px ahead of a truck, and rolls on once engineers blow them
- ✓ The briefing says so

## Menu and screen wording: one file the menus lab can reword

- ✓ Every word has a note in the lab saying where it shows, and every note has its word
- ✓ A word uses only the blanks the game fills in for it (anything else would show as {braces} on screen)
- ✓ No word is empty, and every blank the lab offers has a sample and a word of help
- ✓ The game reads every word from the file and asks for no word that is not there
- ✓ Blanks are filled by name, and device words become markup the game swaps for tap or click
- ✓ The static screens are filled from the file when the page starts
- ✓ The game says what the file says: reword a medal and the report changes with it
- ✓ Medal goals read as they always did

## Barbed wire

- ✓ Men can't get through it anywhere along it; tanks and trucks can
- ✓ So a man sent across a short stretch walks round one of its ends, while a tank drives straight over
- ✓ A squad sent past wire with no way round waits at it: nobody slips through
- ✓ But you can see and shoot across it
- ✓ A wire line comes in stretches about 44 px long: a gap is always a whole stretch
- ✓ A tank driving over it flattens every stretch it touches (within STATS.wire.crush px), and men then follow through the gap
- ✓ Engineers cut a gap where they're sent: hold on the wire, 8 s of work, and that stretch is gone
- ✓ The briefing says so

## Thick woods

- ✓ Nobody can stand anywhere in them
- ✓ Hide what is behind them, also from a man right at the edge, but not what is beside them
- ✓ A map without woods sees as it always did

## Zoom: two fixed levels

- ✓ There are exactly two levels: Out and In; In is closer than Out
- ✓ Zoomed out shows map icons; zoomed in shows the plastic figures
- ✓ One zoom button switches between the two: in when zoomed out, out when zoomed in
- ✓ The mouse wheel and a pinch zoom in or out; doing it again at either end does nothing
- ✓ A game opens zoomed out, on phone and laptop
- ✓ Phone levels are counted from the view where a Sandbox-sized map fills the screen's height (Out ×0.8, In ×1.8); laptop levels from the whole Sandbox-sized map on screen (Out ×1, In ×2.2), so laptop figures come out bigger
- ✓ On a bigger map every level shows soldiers at the same size as on Sandbox: you pan further, the men stay as big
- ✓ On a phone the map always fills the height: no empty bands above and below it
- ✓ No level zooms out past the whole map
- ✓ A step glides over 0.25s instead of jumping (0 would snap)

## Two fingers on a phone: pan or pinch

- ✓ Spreading two fingers zooms in; pinching them together zooms out
- ✓ One finger may stay still while the other does the pinching
- ✓ Two fingers moving together pan, even when the gap between them drifts
- ✓ A small change of the gap is neither: it takes the share set in the HUD lab, and at least 40 px
