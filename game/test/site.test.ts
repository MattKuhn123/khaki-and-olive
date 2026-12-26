// How to find your way around the site: the start page, the bar on every lab, and the way out
// of the game. The list of pages lives in src/data/pages.ts.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DEVLOG, GAME, LABS, PROTOTYPE } from '../src/data/pages'
import { guideHref } from '../src/ui/lab-nav'

const root = new URL('../../', import.meta.url)
const read = (p: string) => readFileSync(new URL(p, root), 'utf8')
const labEntry: Record<string, string> = { units: 'units-lab', maps: 'maps-lab', campaign: 'campaign-lab', powers: 'powers-lab', hud: 'hud-lab', title: 'title-lab', theme: 'theme-lab', terrain: 'terrain-lab', sfx: 'sfx-lab', music: 'music-lab', radio: 'radio-lab', intel: 'intel-lab', menus: 'menus-lab', charity: 'charity-lab' }

describe('Finding your way: start page and lab bar', () => {
  it('the main link opens a start page with a big Play button, every lab, the dev log, and the old prototype', () => {
    const start = read('index.html')
    expect(start).toContain(`class="play" href="${GAME.path}"`)
    for (const p of [...LABS, DEVLOG, PROTOTYPE]) expect(start, p.name).toContain(`href="${p.path}"`)
  })
  it('the first prototype lives on, untouched, at /prototype/', () => {
    expect(read('prototype/index.html')).toContain('<title>Khaki and Olive</title>')
  })
  it('the dev log has every picture it shows, and every day in its list', () => {
    const log = read('devlog/index.html')
    for (const [, src] of log.matchAll(/(?:src|href)="(img\/[^"]+)"/g)) expect(existsSync(new URL('devlog/' + src, root)), src).toBe(true)
    for (const [, id] of log.matchAll(/href="#([^"]+)"/g)) expect(log, id).toContain(`id="${id}"`)
  })
  it('every lab page in the site has a place on the start page', () => {
    const dirs = readdirSync(new URL('game/', root), { withFileTypes: true })
      .filter(d => d.isDirectory() && readdirSync(new URL(`game/${d.name}/`, root)).includes('index.html')).map(d => d.name)
    for (const d of dirs) expect(LABS.map(l => l.id), d).toContain(d)
  })
  it('every lab shows the lab bar along its top: home, the game, then every lab', () => {
    for (const l of LABS) {
      expect(read(`game/src/${labEntry[l.id]}.ts`), l.name).toContain(`mountLabNav('${l.id}')`)
    }
  })
  it('the game never mentions or links to the labs: they are dev tools, not part of the game', () => {
    const page = read('game/index.html').replace(/<!--[^]*?-->|\/\*[^]*?\*\//g, '')
    expect(page).not.toMatch(/\blabs?\b/i)
    expect(page, 'no link out to the start page, which lists the labs').not.toMatch(/href="\.\.\//)
    for (const l of LABS) expect(page, l.name).not.toContain(`../${l.path}`)
    // every string the game's code can show (comments and URL switches like ?maplab are not shown)
    const code = read('game/src/main.ts').replace(/\/\*[^]*?\*\/|\/\/.*$/gm, '')
    const shown = code.match(/'[^'\n]*'|`[^`]*`|"[^"\n]*"/g) ?? []
    expect(shown.filter(t => /\blabs?\b/i.test(t))).toEqual([])
  })
  it("every lab's Guide link opens that lab's own section of the README", () => {
    const readme = read('README.md')
    for (const l of LABS) {
      expect(readme, l.name).toContain(`\n### ${l.name} lab\n`)
      expect(guideHref(l.id), l.name).toMatch(new RegExp(`#${l.name.toLowerCase()}-lab$`))
    }
  })
  it('labs point to the README for how-tos, not to a person or a chat to ask', () => {
    const files = [...LABS.map(l => `game/src/${labEntry[l.id]}.ts`), 'game/src/ui/lab-send.ts', 'game/src/ui/lab-nav.ts', 'game/src/gear-maker.ts', 'game/src/look-panel.ts', 'index.html']
    for (const f of files) expect(read(f), f).not.toMatch(/\bClaude\b/)
  })
})
