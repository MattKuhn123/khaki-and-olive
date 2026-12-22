// Balance report: the bots play every mission many times and we summarise.
// Each mission is played by three bots, one per difficulty toolkit (riflemen only; all units;
// all units and powers), and the report says which tier the mission really is.
// It also writes src/data/measured.ts, which the campaign lab reads to badge each mission.
// Usage: npm run balance -- [games per style, default 12]
// The games are dealt out over this computer's processors. The Balance check Action deals them out over
// several machines too: `--machine 2/5 --out dir` plays that machine's share and leaves the results in dir,
// and `--from dir` writes the report from the results gathered there. Same seeds, so the same numbers either way.
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { availableParallelism, tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { STATS } from '../data/stats'
import { allMissions } from '../missions'
import { fmtT } from '../sim/report'
import { inTargetLength, measuredTier, TIER_LABEL, TOOLKIT, TOOLKIT_LABEL } from '../sim/difficulty'
import type { Measured } from '../data/measured'
import { runBotGame, type BotStyle, type GameResult } from './bot'
import { duelReport } from './duel'

const args = process.argv.slice(2)
const flag = (name: string) => { const i = args.indexOf(name); return i < 0 ? undefined : args.splice(i, 2)[1] }
const share = (v?: string) => { const m = /^(\d+)\/(\d+)$/.exec(v ?? '1/1'); if (!m || +m[1] < 1 || +m[1] > +m[2]) throw new Error(`Not a share: ${v}`); return [+m[1] - 1, +m[2]] }
const [machine, machines] = share(flag('--machine')), hand = flag('--hand'), out = flag('--out'), from = flag('--from')
const n = Number(args[0] ?? 12)
if (!(n >= 1)) throw new Error('Games per style must be a number.')
const styles: BotStyle[] = ['grunts', 'army', 'commander']
type Played = GameResult & { mission: string }

// one hand (a process of its own): every so-many-th game, so each hand gets a bit of every mission
if (hand) {
  const [k, of] = share(hand), mine: Played[] = []
  allMissions().flatMap(m => styles.flatMap(s => Array.from({ length: n }, (_, i) => ({ m, s, i }))))
    .forEach(({ m, s, i }, at) => { if (at % of === k) mine.push({ ...runBotGame(m, 1000 + i, s), mission: m.id }) })
  writeFileSync(join(out!, `games-${k}.json`), JSON.stringify(mine))
  process.exit(0)
}
// this machine's share of the games, over its processors
const dir = from ?? out ?? mkdtempSync(join(tmpdir(), 'balance-'))
if (!from) {
  mkdirSync(dir, { recursive: true })
  const cpus = Number(process.env.BALANCE_HANDS) || availableParallelism(), of = machines * cpus
  await Promise.all(Array.from({ length: cpus }, (_, c) => new Promise<void>((ok, bad) => {
    spawn(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), String(n), '--hand', `${machine * cpus + c + 1}/${of}`, '--out', dir], { stdio: 'inherit' })
      .on('error', bad).on('exit', code => code === 0 ? ok() : bad(new Error(`A share of the games failed (exit ${code}).`)))
  })))
  if (out) process.exit(0)
}
const played: Played[] = readdirSync(dir).filter(f => /^games-\d+\.json$/.test(f)).flatMap(f => JSON.parse(readFileSync(join(dir, f), 'utf8')))
const want = allMissions().length * styles.length * n
if (played.length !== want) throw new Error(`Expected ${want} games, found ${played.length}.`)

const D = STATS.difficulty
const lines: string[] = ['# Balance report', '', `${n} bot games per play style per mission. Numbers come from \`src/data/stats.ts\`.`, '']
lines.push(`Each mission is played by three bots, one per difficulty toolkit. A mission's measured tier is the first toolkit that wins at least ${D.winBar * 100}% of its games: Easy = ${TOOLKIT_LABEL.grunts.toLowerCase()}, Medium = ${TOOLKIT_LABEL.army.toLowerCase()}, Hard = ${TOOLKIT_LABEL.commander.toLowerCase()}. Wins should take ${fmtT(D.winTime[0])} to ${fmtT(D.winTime[1])}.`, '')
const summary: string[] = ['## Difficulty', '', '| Mission | Meant to be | Bots say | Win length with its toolkit |', '|---|---|---|---|']
const measured: Record<string, Measured> = {}
const body: string[] = []
for (const mission of allMissions()) {
  body.push(`## ${mission.name}`, '')
  body.push('| Play style | Win rate | Avg length | Riflemen lost | Reserves left | Specials called | Olive melted | Losses reached wave |', '|---|---|---|---|---|---|---|---|')
  console.log(mission.name)
  const win: Partial<Record<BotStyle, number>> = {}, winTime: Partial<Record<BotStyle, number>> = {}
  for (const style of styles) {
    const rs = played.filter(r => r.mission === mission.id && r.style === style).sort((a, b) => a.seed - b.seed)
    const avg = (f: (r: GameResult) => number) => rs.reduce((a, r) => a + f(r), 0) / rs.length
    const wins = rs.filter(r => r.result === 'win'), losses = rs.filter(r => r.result !== 'win')
    win[style] = wins.length / rs.length
    if (wins.length) winTime[style] = wins.reduce((a, r) => a + r.time, 0) / wins.length
    body.push(`| ${style} | ${Math.round((100 * wins.length) / rs.length)}% | ${fmtT(avg(r => r.time))} (wins ${wins.length ? fmtT(winTime[style]!) : 'n/a'}) | ${avg(r => r.riflesLost).toFixed(0)} | ${avg(r => r.reservesLeft).toFixed(0)} | ${avg(r => r.specialsCalled).toFixed(1)} | ${avg(r => r.oliveLost).toFixed(0)} | ${losses.length ? losses.map(r => r.wave).join(', ') : 'none'} |`)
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
