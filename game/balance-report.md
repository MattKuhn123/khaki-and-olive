# Balance report

12 bot games per play style per mission. Numbers come from `src/data/stats.ts`.

## Operation Sandbox

| Play style | Win rate | Avg length | Riflemen lost | Specials lost | Specials called | Olive melted | Losses reached wave |
|---|---|---|---|---|---|---|---|
| commander | 100% | 9:19 (wins 9:19) | 49 | 7.8 | 5.9 | 85 | none |
| grunts | 83% | 13:02 (wins 13:54) | 222 | 0.0 | 0.0 | 81 | 8, 8 |

## Operation Frostbite

| Play style | Win rate | Avg length | Riflemen lost | Specials lost | Specials called | Olive melted | Losses reached wave |
|---|---|---|---|---|---|---|---|
| commander | 100% | 6:44 (wins 6:44) | 54 | 3.2 | 4.8 | 80 | none |
| grunts | 0% | 4:42 (wins n/a) | 93 | 0.0 | 0.0 | 42 | 5, 4, 4, 9, 4, 3, 4, 4, 4, 6, 4, 5 |

`commander` plays the triangle and the standard powers. `grunts` only ever uses riflemen, no specials and no powers: it should be able to win, but slower and bloodier.

## Triangle duels

Even-cost fights in open desert, 40 seeds each. The counter should win most of them (about 2:1 or better), but not all.

| Matchup | Counter wins | Counter loses | Draw |
|---|---|---|---|
| MG team vs bazookas | 86% | 14% | 0% |
| Bazookas vs tank | 83% | 18% | 0% |
| Tank vs MG team | 100% | 0% | 0% |
