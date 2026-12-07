// Balance report: the bots play every mission many times and we summarise.
// Each mission is played by three bots, one per difficulty toolkit (riflemen only; all units;
// all units and powers), and the report says which tier the mission really is.
// It also writes src/data/measured.ts, which the campaign lab reads to badge each mission.
// Usage: npm run balance -- [games per style, default 12]
import { writeFileSync } from 'node:fs'
import { STATS } from '../data/stats'
import { allMissions } from '../missions'
import { fmtT } from '../sim/report'
import { inTargetLength, measuredTier, TIER_LABEL, TOOLKIT, TOOLKIT_LABEL } from '../sim/difficulty'
import type { Measured } from '../data/measured'
import { runBotGame, type BotStyle, type GameResult } from './bot'
import { duelReport } from './duel'

const n = Number(process.argv[2] ?? 12)
const styles: BotStyle[] = ['grunts', 'army', 'commander']
const D = STATS.difficulty
const lines: string[] = ['# Balance report', '', `${n} bot games per play style per mission. Numbers come from \`src/data/stats.ts\`.`, '']
lines.push(`Each mission is played by three bots, one per difficulty toolkit. A mission's measured tier is the first toolkit that wins at least ${D.winBar * 100}% of its games: Easy = ${TOOLKIT_LABEL.grunts.toLowerCase()}, Medium = ${TOOLKIT_LABEL.army.toLowerCase()}, Hard = ${TOOLKIT_LABEL.commander.toLowerCase()}. Wins should take ${fmtT(D.winTime[0])} to ${fmtT(D.winTime[1])}.`, '')
const summary: string[] = ['## Difficulty', '', '| Mission | Meant to be | Bots say | Win length with its toolkit |', '|---|---|---|---|']
const measured: Record<string, Measured> = {}
const body: string[] = []
for (const mission of allMissions()) {
  body.push(`## ${mission.name}`, '')
  body.push('| Play style | Win rate | Avg length | Riflemen lost | Specials lost | Specials called | Olive melted | Losses reached wave |', '|---|---|---|---|---|---|---|---|')
  console.log(mission.name)
  const win: Partial<Record<BotStyle, number>> = {}, winTime: Partial<Record<BotStyle, number>> = {}
  for (const style of styles) {
    const rs: GameResult[] = []
    for (let i = 0; i < n; i++) rs.push(runBotGame(mission, 1000 + i, style))
    const avg = (f: (r: GameResult) => number) => rs.reduce((a, r) => a + f(r), 0) / rs.length
    const wins = rs.filter(r => r.result === 'win'), losses = rs.filter(r => r.result !== 'win')
    win[style] = wins.length / rs.length
    if (wins.length) winTime[style] = wins.reduce((a, r) => a + r.time, 0) / wins.length
    body.push(`| ${style} | ${Math.round((100 * wins.length) / rs.length)}% | ${fmtT(avg(r => r.time))} (wins ${wins.length ? fmtT(winTime[style]!) : 'n/a'}) | ${avg(r => r.riflesLost).toFixed(0)} | ${avg(r => r.specialsLost).toFixed(1)} | ${avg(r => r.specialsCalled).toFixed(1)} | ${avg(r => r.oliveLost).toFixed(0)} | ${losses.length ? losses.map(r => r.wave).join(', ') : 'none'} |`)
    console.log(body[body.length - 1])
  }
  body.push('')
  const tier = measuredTier(win)
  const t = tier === 'too hard' ? undefined : winTime[TOOLKIT[tier]]
  measured[mission.id] = { tier, win: { grunts: win.grunts ?? 0, army: win.army ?? 0, commander: win.commander ?? 0 }, ...(t ? { winTime: Math.round(t) } : {}) }
  const meant = mission.tier ? TIER_LABEL[mission.tier] : 'not set'
  const ok = !mission.tier ? '' : mission.tier === tier ? ' ✓' : ' ✗'
  summary.push(`| ${mission.name} | ${meant} | ${TIER_LABEL[tier]}${ok} | ${t ? `${fmtT(t)}${inTargetLength(t) ? '' : ' (outside target)'}` : 'n/a'} |`)
}
lines.push(...summary, '', ...body)
lines.push('`grunts` only ever uses riflemen, no specials and no powers. `army` calls every special but uses no powers. `commander` plays the triangle and the standard powers.', '')
lines.push('## Triangle duels', '', 'Even-cost fights in open desert, 40 seeds each. Counters should be harsh: the counter wins nearly every time (about 95%).', '')
const duel = duelReport(40)
lines.push(...duel.lines)
console.log(duel.lines.join('\n'))
writeFileSync(new URL('../../balance-report.md', import.meta.url), lines.join('\n') + '\n')
// short runs (CI plays 3 games a bot) are too noisy to measure tiers, so only full runs update the badges
if (n >= 10) writeFileSync(new URL('../data/measured.ts', import.meta.url), `// Written by \`npm run balance\`: the difficulty tier the bots measured for each mission
// (see src/sim/difficulty.ts). The campaign lab and the map lab show it next to the tier
// each mission is meant to be. Don't edit by hand: run the balance report again.
import type { Tier } from '../sim/difficulty'

export interface Measured {
  tier: Tier | 'too hard'
  /** win rate of each toolkit's bot, 0..1 */
  win: { grunts: number; army: number; commander: number }
  /** average length of a win with the measured tier's toolkit, in seconds */
  winTime?: number
}

export const MEASURED_ON = '${new Date().toISOString().slice(0, 10)}'
export const MEASURED: Record<string, Measured> = ${JSON.stringify(measured, null, 2)}
`)
console.log(n >= 10 ? '\nWrote game/balance-report.md and src/data/measured.ts' : '\nWrote game/balance-report.md (src/data/measured.ts needs 10+ games a bot)')
