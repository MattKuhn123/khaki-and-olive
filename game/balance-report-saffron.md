# Balance report (saffron)

10 bot games per play style per mission. Numbers come from `src/packs/saffron/stats.ts`.

Each mission is played by three bots, with its own squads and powers. They differ only in how often they give orders. A mission's measured tier is the slowest bot that wins at least 80% of its games: Easy = Relaxed bot (orders every 40 s), Medium = Steady bot (orders every 15 s), Hard = Commander bot (never looks away). Wins should take 5:00 to 10:00. Fair reserves: what the bot for the tier the mission is meant to be used up in 9 of 10 wins, plus a fifth.

## Difficulty

| Mission | Meant to be | Bots say | Win length with that bot | Reserves | Fair reserves |
|---|---|---|---|---|---|
| Millbrook | Easy | Easy ✓ | 9:15 | 60 | 70 |

## Millbrook

| Play style | Win rate | Avg length | Riflemen lost | Reserves left | Specials called | Olive melted | Losses reached wave |
|---|---|---|---|---|---|---|---|
| relaxed | 100% | 9:15 (wins 9:15) | 24 | 10 | 13.4 | 114 | none |
| steady | 100% | 7:37 (wins 7:37) | 17 | 24 | 10.5 | 114 | none |
| commander | 100% | 7:06 (wins 7:06) | 6 | 45 | 6.8 | 114 | none |

