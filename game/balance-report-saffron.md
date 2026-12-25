# Balance report (saffron)

12 bot games per play style per mission. Numbers come from `src/packs/saffron/stats.ts`.

Each mission is played by three bots, with its own squads and powers. They differ only in how often they give orders. A mission's measured tier is the slowest bot that wins at least 80% of its games: Easy = Relaxed bot (orders every 40 s), Medium = Steady bot (orders every 15 s), Hard = Commander bot (never looks away). Wins should take 5:00 to 10:00. Fair reserves: what the bot for the tier the mission is meant to be used up in 9 of 10 wins, plus a fifth.

## Difficulty

| Mission | Meant to be | Bots say | Win length with that bot | Reserves | Fair reserves |
|---|---|---|---|---|---|
| Millbrook | Easy | Easy ✓ | 5:58 | 55 | 65 |

## Millbrook

| Play style | Win rate | Avg length | Riflemen lost | Reserves left | Specials called | Olive melted | Losses reached wave |
|---|---|---|---|---|---|---|---|
| relaxed | 100% | 5:58 (wins 5:58) | 28 | 9 | 13.2 | 106 | none |
| steady | 100% | 5:17 (wins 5:17) | 26 | 21 | 9.4 | 106 | none |
| commander | 100% | 4:33 (wins 4:33) | 10 | 33 | 8.3 | 106 | none |

