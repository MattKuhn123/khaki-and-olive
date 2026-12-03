# Balance report: Operation Sandbox

12 bot games per play style. Numbers come from `src/data/stats.ts`.

| Play style | Win rate | Avg length | Riflemen lost | Specials lost | Specials called | Olive melted | Losses reached wave |
|---|---|---|---|---|---|---|---|
| commander | 100% | 9:31 (wins 9:31) | 62 | 12.7 | 8.4 | 85 | none |
| grunts | 75% | 15:34 (wins 12:38) | 217 | 0.0 | 0.0 | 84 | 8, 8, 8 |

`commander` plays the triangle and the standard powers. `grunts` only ever uses riflemen, no specials and no powers: it should be able to win, but slower and bloodier.

## Triangle duels

Even-cost fights in open desert, 40 seeds each. The counter should win most of them (about 2:1 or better), but not all.

| Matchup | Counter wins | Counter loses | Draw |
|---|---|---|---|
| MG team vs bazookas | 86% | 14% | 0% |
| Bazookas vs tank | 79% | 21% | 0% |
| Tank vs MG team | 100% | 0% | 0% |
