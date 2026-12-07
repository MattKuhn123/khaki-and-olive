# Balance report

12 bot games per play style per mission. Numbers come from `src/data/stats.ts`.

Each mission is played by three bots, one per difficulty toolkit. A mission's measured tier is the first toolkit that wins at least 80% of its games: Easy = riflemen only, no powers, Medium = all units, no powers, Hard = all units and powers. Wins should take 5:00 to 10:00.

## Difficulty

| Mission | Meant to be | Bots say | Win length with its toolkit |
|---|---|---|---|
| Operation Sandbox | not set | Too hard | n/a |
| Operation Frostbite | not set | Hard | 6:54 |
| Operation Mudlark | not set | Medium | 6:52 |
| Operation Spillway | not set | Too hard | n/a |
| Operation Brickyard | not set | Medium | 10:09 (outside target) |

## Operation Sandbox

| Play style | Win rate | Avg length | Riflemen lost | Specials lost | Specials called | Olive melted | Losses reached wave |
|---|---|---|---|---|---|---|---|
| grunts | 8% | 20:56 (wins 10:31) | 289 | 0.0 | 0.0 | 73 | 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 3 |
| army | 67% | 9:29 (wins 10:02) | 95 | 9.5 | 7.9 | 81 | 8, 8, 8, 8 |
| commander | 75% | 9:05 (wins 9:00) | 51 | 6.3 | 5.5 | 83 | 8, 6, 8 |

## Operation Frostbite

| Play style | Win rate | Avg length | Riflemen lost | Specials lost | Specials called | Olive melted | Losses reached wave |
|---|---|---|---|---|---|---|---|
| grunts | 0% | 4:04 (wins n/a) | 91 | 0.0 | 0.0 | 35 | 4, 3, 3, 5, 4, 3, 3, 5, 5, 4, 3, 3 |
| army | 33% | 5:07 (wins 6:38) | 57 | 2.1 | 3.3 | 59 | 3, 6, 3, 6, 4, 4, 4, 3 |
| commander | 92% | 6:41 (wins 6:54) | 58 | 2.8 | 3.5 | 78 | 4 |

## Operation Mudlark

| Play style | Win rate | Avg length | Riflemen lost | Specials lost | Specials called | Olive melted | Losses reached wave |
|---|---|---|---|---|---|---|---|
| grunts | 0% | 30:00 (wins n/a) | 822 | 0.0 | 0.0 | 91 | 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8 |
| army | 92% | 8:48 (wins 6:52) | 138 | 12.4 | 9.4 | 80 | 8 |
| commander | 100% | 4:20 (wins 4:20) | 43 | 2.1 | 3.4 | 59 | none |

## Operation Spillway

| Play style | Win rate | Avg length | Riflemen lost | Specials lost | Specials called | Olive melted | Losses reached wave |
|---|---|---|---|---|---|---|---|
| grunts | 0% | 30:00 (wins n/a) | 313 | 4.0 | 2.0 | 40 | 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6 |
| army | 58% | 15:01 (wins 4:19) | 49 | 8.8 | 6.8 | 39 | 6, 6, 6, 6, 6 |
| commander | 75% | 11:07 (wins 4:50) | 27 | 6.3 | 5.3 | 39 | 6, 6, 6 |

## Operation Brickyard

| Play style | Win rate | Avg length | Riflemen lost | Specials lost | Specials called | Olive melted | Losses reached wave |
|---|---|---|---|---|---|---|---|
| grunts | 8% | 28:23 (wins 10:41) | 534 | 0.0 | 0.0 | 62 | 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7 |
| army | 100% | 10:09 (wins 10:09) | 41 | 7.4 | 6.6 | 64 | none |
| commander | 100% | 10:14 (wins 10:14) | 33 | 5.8 | 5.8 | 64 | none |

`grunts` only ever uses riflemen, no specials and no powers. `army` calls every special but uses no powers. `commander` plays the triangle and the standard powers.

## Triangle duels

Even-cost fights in open desert, 40 seeds each. Counters should be harsh: the counter wins nearly every time (about 95%).

| Matchup | Counter wins | Counter loses | Draw |
|---|---|---|---|
| MG team vs bazookas | 94% | 6% | 0% |
| Bazookas vs tank | 95% | 5% | 0% |
| Tank vs MG team | 100% | 0% | 0% |
