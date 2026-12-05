// Balance report: the bots play every mission many times and we summarise.
// Usage: npm run balance -- [games per style, default 12]
import { writeFileSync } from 'node:fs'
import { allMissions } from '../missions'
import { fmtT } from '../sim/report'
import { runBotGame, type BotStyle, type GameResult } from './bot'
import { duelReport } from './duel'

const n = Number(process.argv[2] ?? 12)
const styles: BotStyle[] = ['commander', 'grunts']
const lines: string[] = ['# Balance report', '', `${n} bot games per play style per mission. Numbers come from \`src/data/stats.ts\`.`, '']
const all: GameResult[] = []
for (const mission of allMissions()) {
  lines.push(`## ${mission.name}`, '')
  lines.push('| Play style | Win rate | Avg length | Riflemen lost | Specials lost | Specials called | Olive melted | Losses reached wave |', '|---|---|---|---|---|---|---|---|')
  console.log(mission.name)
  for (const style of styles) {
    const rs: GameResult[] = []
    for (let i = 0; i < n; i++) rs.push(runBotGame(mission, 1000 + i, style))
    all.push(...rs)
    const avg = (f: (r: GameResult) => number) => rs.reduce((a, r) => a + f(r), 0) / rs.length
    const wins = rs.filter(r => r.result === 'win'), losses = rs.filter(r => r.result !== 'win')
    lines.push(`| ${style} | ${Math.round((100 * wins.length) / rs.length)}% | ${fmtT(avg(r => r.time))} (wins ${wins.length ? fmtT(wins.reduce((a, r) => a + r.time, 0) / wins.length) : 'n/a'}) | ${avg(r => r.riflesLost).toFixed(0)} | ${avg(r => r.specialsLost).toFixed(1)} | ${avg(r => r.specialsCalled).toFixed(1)} | ${avg(r => r.oliveLost).toFixed(0)} | ${losses.length ? losses.map(r => r.wave).join(', ') : 'none'} |`)
    console.log(lines[lines.length - 1])
  }
  lines.push('')
}
lines.push('`commander` plays the triangle and the standard powers. `grunts` only ever uses riflemen, no specials and no powers: it should be able to win, but slower and bloodier.', '')
lines.push('## Triangle duels', '', 'Even-cost fights in open desert, 40 seeds each. The counter should win most of them (about 2:1 or better), but not all.', '')
const duel = duelReport(40)
lines.push(...duel.lines)
console.log(duel.lines.join('\n'))
writeFileSync(new URL('../../balance-report.md', import.meta.url), lines.join('\n') + '\n')
console.log('\nWrote game/balance-report.md')
