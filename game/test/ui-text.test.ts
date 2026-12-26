// Every word of the menus and screens lives in src/data/ui-text.ts, where the menus lab (/menus/) can reword it.
// These rules keep that file and the lab's notes (src/data/ui-info.ts) in step, and check the game really reads
// its words from there.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { UI, applyUiText, richHtml, ut, utHtml } from '../src/data/ui-text'
import { UI_BLANK_HELP, UI_INFO, UI_SAMPLE, noteBlanks } from '../src/data/ui-info'
import { reportData } from '../src/sim/report'
import { arena, run } from './helpers'

const every = (): [string, string, string][] => Object.entries(UI).flatMap(([g, o]) => Object.entries(o as Record<string, string>).map(([k, t]) => [g, k, t] as [string, string, string]))
const blanksIn = (t: string) => [...t.matchAll(/\{(\w+)\}/g)].map(m => m[1])
const files = (dir: string): string[] => readdirSync(dir).flatMap(f => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : /\.(ts|html)$/.test(p) ? [p] : [] })

describe('Menu and screen wording: one file the menus lab can reword', () => {
  it('every word has a note in the lab saying where it shows, and every note has its word', () => {
    const words = every().map(([g, k]) => `${g}.${k}`)
    const notes = Object.entries(UI_INFO).flatMap(([g, G]) => Object.keys(G.lines).map(k => `${g}.${k}`))
    expect(words.filter(w => !notes.includes(w)), 'words with no note in ui-info.ts').toEqual([])
    expect(notes.filter(n => !words.includes(n)), 'notes for words that are gone').toEqual([])
  })
  it('a word uses only the blanks the game fills in for it (anything else would show as {braces} on screen)', () => {
    const bad = every().flatMap(([g, k, t]) => blanksIn(t).filter(b => !noteBlanks(UI_INFO[g].lines[k]).includes(b)).map(b => `${g}.${k}: {${b}}`))
    expect(bad).toEqual([])
  })
  it('no word is empty, and every blank the lab offers has a sample and a word of help', () => {
    expect(every().filter(([, , t]) => !t.trim()).map(([g, k]) => `${g}.${k}`)).toEqual([])
    const used = new Set(Object.values(UI_INFO).flatMap(G => Object.values(G.lines).flatMap(noteBlanks)))
    for (const b of used) { expect(UI_SAMPLE[b], b).toBeTruthy(); expect(UI_BLANK_HELP[b], b).toBeTruthy() }
  })
  it('the game reads every word from the file and asks for no word that is not there', () => {
    const src = [...files('src').filter(f => !/ui-text\.ts$|ui-info\.ts$|menus-lab\.ts$/.test(f)), 'index.html'].map(f => readFileSync(f, 'utf8')).join('\n')
    const asked = new Set<string>()
    for (const m of src.matchAll(/\b(?:ut|utHtml|armed)\(\s*'([a-zA-Z0-9]+\.[a-zA-Z0-9]+)'/g)) asked.add(m[1])
    for (const m of src.matchAll(/data-ui="([a-zA-Z0-9]+\.[a-zA-Z0-9]+)"/g)) asked.add(m[1])
    // words picked by a computed key: written out here so the check can see they are used
    for (const k of ['pause.low', 'pause.medium', 'pause.high', 'pause.musicLoud', 'pause.musicQuiet', 'pause.musicOff', 'report.speedSilver']) asked.add(k)
    const mine = ['src/main.ts', 'src/sim/report.ts'].map(f => readFileSync(f, 'utf8')).join('\n')
    for (const m of mine.matchAll(/'((?:top|panels|tips|ops|skirmish|brief|manual|qm|pause|report|backup|ending|cheats|device)\.[a-zA-Z0-9]+)'/g)) asked.add(m[1])
    const have = new Set(every().map(([g, k]) => `${g}.${k}`))
    expect([...asked].filter(a => !have.has(a)), 'asked for but missing').toEqual([])
    const medals = ['Bronze', 'Silver', 'Gold'].flatMap(r => [`carnage${r}`, `thrift${r}`])
    expect([...have].filter(h => !asked.has(h) && !medals.map(m => 'report.' + m).includes(h)), 'in the file but never used').toEqual([])
  })
  it('blanks are filled by name, and device words become markup the game swaps for tap or click', () => {
    expect(ut('top.speed', { x: 2 })).toBe('Speed 2×')
    expect(utHtml('manual.selOneHow')).toBe('<span class="tap-word">Tap</span> its squad card<span class="dev-touch">, or the squad itself while nothing is selected</span><span class="dev-mouse">, click it on the map, or press its number key</span>.')
    expect(richHtml('**Hi** {Drag on}')).toBe('<b>Hi</b> <span class="order-word cap">Drag on</span>')
    expect(richHtml('1 < 2')).toBe('1 &lt; 2')
  })
  it('the static screens are filled from the file when the page starts', () => {
    const el = { dataset: { ui: 'qm.title' }, innerHTML: '' }
    applyUiText({ querySelectorAll: () => [el] } as any)
    expect(el.innerHTML).toBe(UI.qm.title)
  })
  it('the game says what the file says: reword a medal and the report changes with it', () => {
    const was = [UI.report.medalSpeed, UI.report.busterName]
    UI.report.medalSpeed = 'Dash'; UI.report.busterName = 'Rocket ace'
    try {
      const sim = arena(); run(sim, 1)
      const d = reportData(sim)
      expect(d.medals[0].name).toBe('Dash')
      expect(d.medals[1].name).toBe('Carnage')
    } finally { [UI.report.medalSpeed, UI.report.busterName] = was }
  })
  it('medal goals read as they always did', () => {
    const sim = arena(); run(sim, 1)
    const d = reportData(sim)
    expect(d.medals.map(m => m.val)).toEqual(['no win', '0 pts', 'no win'])
    expect(d.medals.map(m => m.goal)).toEqual(['Win to earn it', `Bronze: ${sim.mission.medals.carnage[2]} pts`, 'Win to earn it'])
  })
})
