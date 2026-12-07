# Balance report

12 bot games per play style per mission. Numbers come from `src/data/stats.ts`.

Each mission is played by three bots, one per difficulty toolkit. A mission's measured tier is the first toolkit that wins at least 80% of its games: Easy = riflemen only, no powers, Medium = all units, no powers, Hard = all units and powers. Wins should take 5:00 to 10:00.

## Difficulty

| Mission | Meant to be | Bots say | Win length with its toolkit |
|---|---|---|---|
| Operation Sandbox | not set | Medium | 9:21 |
| Operation Frostbite | not set | Hard | 6:32 |
| Operation Mudlark | not set | Medium | 5:51 |
| Operation Spillway | not set | Hard | 4:23 (outside target) |
| Operation Brickyard | not set | Medium | 10:13 (outside target) |

## Operation Sandbox

| Play style | Win rate | Avg length | Riflemen lost | Specials lost | Specials called | Olive melted | Losses reached wave |
|---|---|---|---|---|---|---|---|
| grunts | 8% | 20:56 (wins 10:31) | 289 | 0.0 | 0.0 | 73 | 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 3 |
| army | 92% | 9:27 (wins 9:21) | 91 | 11.3 | 9.1 | 85 | 8 |
| commander | 100% | 9:11 (wins 9:11) | 47 | 8.5 | 6.8 | 85 | none |

## Operation Frostbite

| Play style | Win rate | Avg length | Riflemen lost | Specials lost | Specials called | Olive melted | Losses reached wave |
|---|---|---|---|---|---|---|---|
| grunts | 0% | 4:04 (wins n/a) | 91 | 0.0 | 0.0 | 35 | 4, 3, 3, 5, 4, 3, 3, 5, 5, 4, 3, 3 |
| army | 33% | 5:13 (wins 6:30) | 56 | 3.0 | 4.3 | 59 | 3, 5, 6, 3, 6, 5, 3, 3 |
| commander | 100% | 6:32 (wins 6:32) | 54 | 2.6 | 4.3 | 76 | none |

## Operation Mudlark

| Play style | Win rate | Avg length | Riflemen lost | Specials lost | Specials called | Olive melted | Losses reached wave |
|---|---|---|---|---|---|---|---|
| grunts | 0% | 30:00 (wins n/a) | 822 | 0.0 | 0.0 | 91 | 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8 |
| army | 92% | 7:52 (wins 5:51) | 87 | 8.3 | 8.3 | 73 | 8 |
| commander | 100% | 4:36 (wins 4:36) | 43 | 2.8 | 4.9 | 62 | none |

## Operation Spillway

| Play style | Win rate | Avg length | Riflemen lost | Specials lost | Specials called | Olive melted | Losses reached wave |
|---|---|---|---|---|---|---|---|
| grunts | 0% | 30:00 (wins n/a) | 313 | 4.0 | 2.0 | 40 | 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6 |
| army | 50% | 16:59 (wins 3:59) | 57 | 10.8 | 8.4 | 41 | 6, 6, 6, 6, 6, 6 |
| commander | 100% | 4:23 (wins 4:23) | 22 | 5.3 | 5.6 | 35 | none |

## Operation Brickyard

| Play style | Win rate | Avg length | Riflemen lost | Specials lost | Specials called | Olive melted | Losses reached wave |
|---|---|---|---|---|---|---|---|
| grunts | 8% | 28:23 (wins 10:41) | 534 | 0.0 | 0.0 | 62 | 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7 |
| army | 100% | 10:13 (wins 10:13) | 30 | 7.9 | 8.0 | 64 | none |
| commander | 100% | 10:02 (wins 10:02) | 24 | 6.4 | 7.2 | 64 | none |

`grunts` only ever uses riflemen, no specials and no powers. `army` calls every special but uses no powers. `commander` plays the triangle and the standard powers.

## Triangle duels

Even-cost fights in open desert, 40 seeds each. Counters should be harsh: the counter wins nearly every time (about 95%).

| Matchup | Counter wins | Counter loses | Draw |
|---|---|---|---|
| MG team vs bazookas | 94% | 6% | 0% |
| Bazookas vs tank | 95% | 5% | 0% |
| Tank vs MG team | 100% | 0% | 0% |
