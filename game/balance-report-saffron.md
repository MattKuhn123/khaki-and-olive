# Balance report (saffron)

10 bot games per play style per mission. Numbers come from `src/packs/saffron/stats.ts`.

Each mission is played by three bots, with its own squads and powers. They differ only in how often they give orders. A mission's measured tier is the slowest bot that wins at least 80% of its games: Easy = Relaxed bot (orders every 40 s), Medium = Steady bot (orders every 15 s), Hard = Commander bot (never looks away). Wins should take 5:00 to 10:00. Fair reserves: what the bot for the tier the mission is meant to be used up in 9 of 10 wins, plus a fifth.

## Difficulty

| Mission | Meant to be | Bots say | Win length with that bot | Reserves | Fair reserves |
|---|---|---|---|---|---|
| Millbrook | Easy | Easy ✓ | 9:46 | 60 | 70 |
| Thornwick | Easy | Easy ✓ | 7:25 | 70 | 85 |

## Millbrook

| Play style | Win rate | Avg length | Riflemen lost | Reserves left | Specials called | Olive melted | Losses reached wave |
|---|---|---|---|---|---|---|---|
| relaxed | 100% | 9:46 (wins 9:46) | 21 | 13 | 12.6 | 114 | none |
| steady | 100% | 7:56 (wins 7:56) | 13 | 25 | 10.4 | 114 | none |
| commander | 100% | 7:01 (wins 7:01) | 6 | 40 | 7.6 | 114 | none |

## Thornwick

| Play style | Win rate | Avg length | Riflemen lost | Reserves left | Specials called | Olive melted | Losses reached wave |
|---|---|---|---|---|---|---|---|
| relaxed | 100% | 7:25 (wins 7:25) | 26 | 8 | 19.0 | 106 | none |
| steady | 100% | 5:58 (wins 5:58) | 21 | 22 | 15.7 | 106 | none |
| commander | 100% | 5:24 (wins 5:24) | 9 | 40 | 12.5 | 106 | none |

