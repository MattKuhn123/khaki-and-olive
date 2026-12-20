// Puts the labs' "Send to game" changes into the data files. Run from game/:
//   npx tsx scripts/apply-lab.ts <summary file to write> <issue body file>...
// The GitHub Action "Lab settings to the game" runs this from a fresh copy of main with every send
// still waiting in the Lab settings PR, oldest first, then the new one. Each lab sends ALL its
// changes from the game every time, so only a lab's latest send counts: an older one from the
// same lab is skipped (that also drops anything you reset in the lab since).
// The summary becomes the table of changes on the issue and the pull request.
import { readFileSync, writeFileSync } from 'node:fs'
import { PACKED } from '../src/ui/lab-send'
import { applyEdit, readPatch, type Change, type Patch } from './lab-patch'
import { copyToPack, makePack } from './pack-files'

const [summaryFile, ...bodyFiles] = process.argv.slice(2)
if (!summaryFile || !bodyFiles.length) { console.error('usage: apply-lab.ts <summary file> <issue body file>...'); process.exit(2) }

try {
  const latest = new Map<string, Patch>()
  bodyFiles.forEach((f, i) => {
    const body = readFileSync(f, 'utf8')
    if (!body.includes('{') && !body.includes(PACKED) && !/[A-Za-z0-9_-]{60,}/.test(body)) throw new Error(i === bodyFiles.length - 1
      ? "There are no changes in this issue. If the lab said they're on your clipboard, edit the issue, paste them in and save: they'll go through then."
      : `An earlier send (${f}) has no changes in it.`)
    const p = readPatch(body)
    latest.delete(p.lab) // keep send order, latest wins
    latest.set(p.lab, p)
  })
  const texts = new Map<string, string>()
  const changes: Change[] = []
  for (const patch of latest.values()) for (const e of patch.edits) {
    // "+ New pack" in the lab bar: make the pack's folder and starting files
    if (e.path[0] === 'NEW_PACK') { for (const [f, t] of texts) writeFileSync(f, t); texts.clear(); changes.push(...makePack(String(e.value), String(e.path[1]))); continue }
    // a pack's first change to a file starts from the army men copy
    if (!texts.has(e.file)) copyToPack(e.file)
    const before = texts.get(e.file) ?? readFileSync(e.file, 'utf8')
    const { text, change } = applyEdit(before, e)
    texts.set(e.file, text)
    changes.push(change)
  }
  for (const [f, t] of texts) writeFileSync(f, t)

  const cell = (s: string | null) => s === null ? '_none_' : '`' + (s.length > 60 ? s.slice(0, 57) + '...' : s).replace(/\s+/g, ' ').replace(/`/g, "'") + '`'
  const rows = changes.filter(c => c.was !== c.now)
  const labs = [...latest.keys()].join(', ')
  const summary = [
    `Changes from the game (${labs} lab${latest.size === 1 ? '' : 's'}): ${rows.length}`,
    '',
    '| Setting | Was | Now |',
    '|---|---|---|',
    ...rows.map(c => `| \`${c.path}\` | ${cell(c.was)} | ${cell(c.now)} |`),
  ].join('\n')
  writeFileSync(summaryFile, summary + '\n')
  console.log(summary)
} catch (e) {
  console.error((e as Error).message) // a plain sentence for the issue comment, no stack trace
  process.exit(1)
}
