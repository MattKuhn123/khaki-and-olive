# Balance report

12 bot games per play style per mission. Numbers come from `src/data/stats.ts`.

## Operation Sandbox

| Play style | Win rate | Avg length | Riflemen lost | Specials lost | Specials called | Olive melted | Losses reached wave |
|---|---|---|---|---|---|---|---|
| commander | 100% | 8:57 (wins 8:57) | 56 | 10.0 | 7.5 | 85 | none |
| grunts | 67% | 10:58 (wins 12:21) | 193 | 0.0 | 0.0 | 77 | 8, 5, 8, 8 |

## Operation Frostbite

| Play style | Win rate | Avg length | Riflemen lost | Specials lost | Specials called | Olive melted | Losses reached wave |
|---|---|---|---|---|---|---|---|
| commander | 100% | 6:41 (wins 6:41) | 54 | 4.5 | 5.1 | 80 | none |
| grunts | 8% | 4:38 (wins 7:38) | 77 | 0.0 | 0.0 | 48 | 4, 4, 4, 4, 3, 4, 4, 5, 4, 4, 6 |

`commander` plays the triangle and the standard powers. `grunts` only ever uses riflemen, no specials and no powers: it should be able to win, but slower and bloodier.

## Triangle duels

Even-cost fights in open desert, 40 seeds each. The counter should win most of them (about 2:1 or better), but not all.

| Matchup | Counter wins | Counter loses | Draw |
|---|---|---|---|
| MG team vs bazookas | 86% | 14% | 0% |
| Bazookas vs tank | 83% | 18% | 0% |
| Tank vs MG team | 100% | 0% | 0% |
