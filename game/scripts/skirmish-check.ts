// Check skirmish battle codes with the commander bot and keep the ones it wins.
//   npm run skirmish -- --from 0 --to 299            codes 0 to 299 (counted across the four grounds: 0 = DUNE-0000, 1 = PEAK-0000, ...)
//   npm run skirmish -- --from 300 --to 599 --procs 4 --seeds 2
//   ... --max 10                                     the longest battle to keep, in minutes (left out: 12)
//   ... --goal hold --tier hard --ground alpine     only the codes with this objective, forces or ground (any of the three)
// Each code's map is made (src/missions/skirmish.ts) and played by the commander bot (all units and
// the map's standard powers) for up to 12 minutes per game. A code goes on the list when the bot won
// at least one game, lost none, and its wins took 12 minutes or less. The list is
// src/data/skirmish-codes.ts: codes already there and not checked this run stay as they are.
// For a pack with a list of its own (src/packs/<name>/skirmish-codes.ts): PACK=<name> npm run skirmish -- ...
// Slow: 15 to 50 seconds a game. Run it again after changing the map maker or the game's rules,
// because the same code can then make a different map.
import { spawn } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { customMission } from '../src/missions/custom'
import { codeText, codeTraits, skirmishMap, SK_BIOMES } from '../src/missions/skirmish'
import { runBotGame } from '../src/bot/bot'
import { SKIRMISH_CODES } from '../src/data/skirmish-codes'
import type { Biome } from '../src/data/maps'

const arg = (k: string, d: number) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? Number(process.argv[i + 1]) : d }
const MAX = arg('max', 12) * 60
const codeOf = (j: number) => ({ biome: SK_BIOMES[j % 4], n: Math.floor(j / 4) })

/** One code: its bot games. Printed as a JSON line for the parent. */
function check(j: number, seeds: number) {
  const c = codeOf(j), m = skirmishMap(c), M = customMission(m.id, () => [m])
  const games = Array.from({ length: seeds }, (_, k) => runBotGame(M, 1001 + k, 'commander', MAX)).map(r => ({ r: r.result, t: Math.round(r.time), left: r.reservesLeft }))
  return { j, code: codeText(c), games }
}

if (process.argv.includes('--worker')) {
  const seeds = arg('seeds', 1)
  for (const j of process.argv.slice(process.argv.indexOf('--worker') + 1).map(Number).filter(n => Number.isFinite(n))) console.log(JSON.stringify(check(j, seeds)))
} else {
  const from = arg('from', 0), to = arg('to', 99), procs = arg('procs', 4), seeds = arg('seeds', 1)
  const word = (k: string) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : '' }
  const goal = word('goal'), tier = word('tier'), ground = word('ground')
  const jobs = Array.from({ length: to - from + 1 }, (_, k) => from + k).filter(j => { const c = codeOf(j), t = codeTraits(c); return (!goal || t.goal === goal) && (!tier || t.tier === tier) && (!ground || c.biome === ground) })
  const results: ReturnType<typeof check>[] = []
  const self = fileURLToPath(import.meta.url)
  await Promise.all(Array.from({ length: procs }, (_, p) => new Promise<void>(done => {
    const mine = jobs.filter((_, k) => k % procs === p)
    if (!mine.length) return done()
    const ch = spawn(process.execPath, ['--import', 'tsx', '--import', fileURLToPath(new URL('./pack-hook.mjs', import.meta.url)), self, '--max', String(MAX / 60), '--seeds', String(seeds), '--worker', ...mine.map(String)], { stdio: ['ignore', 'pipe', 'inherit'] })
    let buf = ''
    ch.stdout.on('data', d => {
      buf += d; let i
      while ((i = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1); try { const r = JSON.parse(line); results.push(r); console.log(`${r.code} ${Object.values(codeTraits(codeOf(r.j))).join(' ')} ${r.games.map((g: any) => `${g.r} ${g.t}s, ${g.left} in reserve`).join(', ')}`) } catch (_) { /* not ours */ } }
    })
    ch.on('exit', () => done())
  })))
  // merge into the list
  const list: Record<Biome, Map<number, number>> = Object.fromEntries(SK_BIOMES.map(b => [b, new Map(SKIRMISH_CODES[b])])) as any
  let kept = 0
  for (const r of results) {
    const c = codeOf(r.j), wins = r.games.filter(g => g.r === 'win').map(g => g.t)
    const ok = wins.length > 0 && !r.games.some(g => g.r === 'lose') && Math.max(...wins) <= MAX
    if (ok) { list[c.biome].set(c.n, Math.round(wins.reduce((a, b) => a + b, 0) / wins.length)); kept++ } else list[c.biome].delete(c.n)
  }
  const pack = (process.env.PACK ?? '').trim()
  const file = fileURLToPath(new URL(pack ? `../src/packs/${pack}/skirmish-codes.ts` : '../src/data/skirmish-codes.ts', import.meta.url))
  const text = readFileSync(file, 'utf8'), head = text.slice(0, text.indexOf('export const SKIRMISH_CODES'))
  const body = SK_BIOMES.map(b => {
    const items = [...list[b]].sort((a, b) => a[0] - b[0]), rows: string[] = []
    for (let i = 0; i < items.length; i += 10) rows.push('    ' + items.slice(i, i + 10).map(([n, t]) => `[${n}, ${t}]`).join(', ') + ',')
    return `  ${b}: [\n${rows.join('\n')}\n  ],`
  }).join('\n')
  writeFileSync(file, `${head}export const SKIRMISH_CODES: Record<Biome, [number, number][]> = {\n${body}\n}\n`)
  console.log(`Checked ${results.length} codes, kept ${kept}. List: ${SK_BIOMES.map(b => `${b} ${list[b].size}`).join(', ')}.`)
}
