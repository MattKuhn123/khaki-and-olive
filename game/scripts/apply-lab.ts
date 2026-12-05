// Puts a lab's "Send to game" changes into the data files. Run from game/:
//   npx tsx scripts/apply-lab.ts <issue body file> <summary file to write>
// The GitHub Action "Lab settings to the game" runs this on each lab issue, then the tests,
// then the build, and opens a pull request. The summary becomes the pull request's table of changes.
import { readFileSync, writeFileSync } from 'node:fs'
import { applyEdit, readPatch, type Change } from './lab-patch'

const [bodyFile, summaryFile] = process.argv.slice(2)
if (!bodyFile || !summaryFile) { console.error('usage: apply-lab.ts <issue body file> <summary file>'); process.exit(2) }

const patch = readPatch(readFileSync(bodyFile, 'utf8'))
const texts = new Map<string, string>()
const changes: Change[] = []
for (const e of patch.edits) {
  const before = texts.get(e.file) ?? readFileSync(e.file, 'utf8')
  const { text, change } = applyEdit(before, e)
  texts.set(e.file, text)
  changes.push(change)
}
for (const [f, t] of texts) writeFileSync(f, t)

const cell = (s: string | null) => s === null ? '_none_' : '`' + (s.length > 60 ? s.slice(0, 57) + '...' : s).replace(/\s+/g, ' ').replace(/`/g, "'") + '`'
const rows = changes.filter(c => c.was !== c.now)
const summary = [
  `**${patch.lab}** lab: ${rows.length} change${rows.length === 1 ? '' : 's'}`,
  '',
  '| Setting | Was | Now |',
  '|---|---|---|',
  ...rows.map(c => `| \`${c.path}\` | ${cell(c.was)} | ${cell(c.now)} |`),
].join('\n')
writeFileSync(summaryFile, summary + '\n')
console.log(summary)
