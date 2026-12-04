# Balance report: Operation Sandbox

3 bot games per play style. Numbers come from `src/data/stats.ts`.

| Play style | Win rate | Avg length | Riflemen lost | Specials lost | Specials called | Olive melted | Losses reached wave |
|---|---|---|---|---|---|---|---|
| commander | 100% | 8:49 (wins 8:49) | 43 | 10.0 | 8.0 | 85 | none |
| grunts | 33% | 12:58 (wins 21:27) | 224 | 0.0 | 0.0 | 64 | 8, 8 |

`commander` plays the triangle and the standard powers. `grunts` only ever uses riflemen, no specials and no powers: it should be able to win, but slower and bloodier.

## Triangle duels

Even-cost fights in open desert, 40 seeds each. The counter should win most of them (about 2:1 or better), but not all.

| Matchup | Counter wins | Counter loses | Draw |
|---|---|---|---|
| MG team vs bazookas | 86% | 14% | 0% |
| Bazookas vs tank | 83% | 18% | 0% |
| Tank vs MG team | 100% | 0% | 0% |
