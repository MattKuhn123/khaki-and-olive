// Runs the test suite and writes RULEBOOK.md: every rule of the game, with a tick if it holds.
import { execSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
try { execSync('npx vitest run --reporter=json --outputFile=.vitest.json', { stdio: 'inherit' }) } catch (_) {}
const r = JSON.parse(readFileSync('.vitest.json', 'utf8'))
const groups = new Map()
for (const f of r.testResults) for (const t of f.assertionResults) {
  const g = t.ancestorTitles.join(' › ') || 'General'
  if (!groups.has(g)) groups.set(g, [])
  groups.get(g).push(`- ${t.status === 'passed' ? '✓' : '✗'} ${t.title.charAt(0).toUpperCase() + t.title.slice(1)}`)
}
const out = ['# Khaki & Olive rulebook', '', 'How the game works under the hood. Each line is an automated test that checks the rule against the real game code, using the numbers in `src/data/stats.ts`. ✓ means the rule holds right now.', '', 'Regenerate with `npm run rulebook`.', '']
for (const [g, lines] of groups) out.push(`## ${g}`, '', ...lines, '')
writeFileSync('RULEBOOK.md', out.join('\n'))
console.log(`Wrote RULEBOOK.md (${r.numPassedTests}/${r.numTotalTests} rules hold)`)
