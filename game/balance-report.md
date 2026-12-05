# Balance report

12 bot games per play style per mission. Numbers come from `src/data/stats.ts`.

## Operation Sandbox

| Play style | Win rate | Avg length | Riflemen lost | Specials lost | Specials called | Olive melted | Losses reached wave |
|---|---|---|---|---|---|---|---|
| commander | 100% | 8:46 (wins 8:46) | 45 | 7.4 | 6.1 | 85 | none |
| grunts | 75% | 15:06 (wins 15:01) | 246 | 0.0 | 0.0 | 81 | 6, 8, 8 |

## Operation Frostbite

| Play style | Win rate | Avg length | Riflemen lost | Specials lost | Specials called | Olive melted | Losses reached wave |
|---|---|---|---|---|---|---|---|
| commander | 92% | 6:36 (wins 6:39) | 51 | 2.9 | 5.1 | 79 | 6 |
| grunts | 0% | 4:08 (wins n/a) | 95 | 0.0 | 0.0 | 36 | 4, 3, 3, 4, 4, 3, 6, 5, 4, 4, 3, 3 |

`commander` plays the triangle and the standard powers. `grunts` only ever uses riflemen, no specials and no powers: it should be able to win, but slower and bloodier.

## Triangle duels

Even-cost fights in open desert, 40 seeds each. The counter should win most of them (about 2:1 or better), but not all.

| Matchup | Counter wins | Counter loses | Draw |
|---|---|---|---|
| MG team vs bazookas | 86% | 14% | 0% |
| Bazookas vs tank | 83% | 18% | 0% |
| Tank vs MG team | 100% | 0% | 0% |
