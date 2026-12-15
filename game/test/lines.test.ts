// Every radio line and map word lives in src/data/lines.ts, where the radio lab (/radio/) can reword it.
// These rules keep that file and the lab's notes (src/data/line-info.ts) in step, and check the
// game really reads its words from there.
import { describe, expect, it } from 'vitest'
import { line, LINES } from '../src/data/lines'
import { LINE_INFO, SAMPLE, BLANK_HELP } from '../src/data/line-info'
import { sectorName } from '../src/sim/sectors'
import { arena, place, run } from './helpers'

/** Every line as [group, path inside the group, text]. */
function every(): [string, string, string][] {
  const out: [string, string, string][] = []
  const walk = (g: string, o: any, pre: string[]) => {
    for (const [k, v] of Object.entries(o)) typeof v === 'string' ? out.push([g, [...pre, k].join('.'), v]) : walk(g, v, [...pre, k])
  }
  for (const [g, o] of Object.entries(LINES)) walk(g, o, [])
  return out
}
const blanksIn = (t: string) => [...t.matchAll(/\{(\w+)\}/g)].map(m => m[1])

describe('Radio lines and map words: one file the radio lab can reword', () => {
  it('every line has a note in the lab saying when it plays, and every note has its line', () => {
    const lines = every().map(([g, p]) => `${g}.${p}`)
    const notes = Object.entries(LINE_INFO).flatMap(([g, G]) => Object.keys(G.lines).map(p => `${g}.${p}`))
    expect(lines.filter(l => !notes.includes(l)), 'lines with no note in line-info.ts').toEqual([])
    expect(notes.filter(n => !lines.includes(n)), 'notes for lines that are gone').toEqual([])
  })
  it('a line uses only the blanks the game fills in for it (anything else would show up as {braces} on screen)', () => {
    const bad = every().flatMap(([g, p, t]) => blanksIn(t).filter(b => !(LINE_INFO[g].lines[p].blanks ?? []).includes(b)).map(b => `${g}.${p}: {${b}}`))
    expect(bad).toEqual([])
  })
  it('no line is empty, and every blank the lab offers has a sample and a word of help', () => {
    expect(every().filter(([, , t]) => !t.trim()).map(([g, p]) => `${g}.${p}`)).toEqual([])
    const used = new Set(Object.values(LINE_INFO).flatMap(G => Object.values(G.lines).flatMap(l => l.blanks ?? [])))
    for (const b of used) { expect(SAMPLE[b], b).toBeTruthy(); expect(BLANK_HELP[b], b).toBeTruthy() }
  })
  it('blanks are filled by name; one the game does not give is left as it is', () => {
    expect(line('Contact, {s}!', { s: 'C3' })).toBe('Contact, C3!')
    expect(line('Man down. {n} left.', { n: 2 })).toBe('Man down. 2 left.')
    expect(line('{x} here', {})).toBe('{x} here')
  })
  it('the game says what the file says: reword a line and the radio and map words change with it', () => {
    const was = [LINES.sector.contact, LINES.callouts.contact]
    LINES.sector.contact = 'Eyes on olive at {s}!'; LINES.callouts.contact = 'SPOTTED'
    try {
      const sim = arena()
      place(sim, 'khaki', ['rifle', 'rifle'], 450, 450)
      const o = place(sim, 'olive', ['rifle'], 450, 300)
      run(sim, 3)
      const ev = sim.drainEvents()
      const sec = sectorName(sim.sectorOf(o.members[0]))
      expect(ev.some(v => v.e === 'radio' && v.text === `Eyes on olive at ${sec}!`)).toBe(true)
      expect(ev.some(v => v.e === 'callout' && v.text === 'SPOTTED')).toBe(true)
    } finally { [LINES.sector.contact, LINES.callouts.contact] = was }
  })
})
