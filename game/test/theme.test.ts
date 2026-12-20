// The screen theme (src/data/theme.ts) and theme packs (packs.ts): one engine, a pack per version
// of the game. These rules check the theme is complete and wired in, never the colours themselves.
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { THEME } from '../src/data/theme'
import { THEME_PRESETS } from '../src/data/theme-presets'
import { fontsHref, themeCss, themeVars } from '../src/ui/theme-css'
import { packFile } from '../packs'

const css = readFileSync('index.html', 'utf8') + readFileSync('src/ui/dossier.css', 'utf8') + readFileSync('src/ui/panels.css', 'utf8') + readFileSync('src/ui/buttons.css', 'utf8')
const game = readdirSync('src', { recursive: true }).map(String).filter(f => f.endsWith('.ts') && !f.startsWith('data')).map(f => readFileSync(join('src', f), 'utf8')).join('\n')
const used = new Set([...(css + game).matchAll(/var\((--[a-z0-9-]+)/g)].map(m => m[1]))
const declared = new Set([...css.matchAll(/(--[a-z0-9-]+)\s*:/g)].map(m => m[1]))
const vars = new Map(themeVars(THEME))

describe('The screen theme', () => {
  it('every colour is #rrggbb', () => {
    for (const [k, v] of Object.entries({ ...THEME.colors, ...THEME.battle })) expect(v, k).toMatch(/^#[0-9a-f]{6}$/i)
  })
  it('every battlefield colour is drawn by the renderer, so none is a dead setting', () => {
    const r = readFileSync('src/render/renderer.ts', 'utf8')
    for (const k of Object.keys(THEME.battle)) expect(r, k).toMatch(new RegExp(`PAL\\.${k}\\b`))
  })
  it('the starting looks set every setting the theme has', () => {
    const shape = (o: any): string[] => Object.entries(o).flatMap(([k, v]) => v && typeof v === 'object' && !Array.isArray(v) && !('google' in (v as object)) ? shape(v).map(x => k + '.' + x) : [k])
    for (const [id, t] of Object.entries(THEME_PRESETS)) expect(shape(t).sort(), id).toEqual(shape(THEME).sort())
  })
  it('every theme value is used by the page, so none is a dead setting', () => {
    for (const k of vars.keys()) expect(used.has(k), k).toBe(true)
  })
  it('the page declares no colours or fonts of its own that the theme should own', () => {
    for (const k of vars.keys()) expect(declared.has(k), `${k} is set in the page CSS, not only in theme.ts`).toBe(false)
  })
  it('the build writes the theme into the game page', () => {
    const page = readFileSync('index.html', 'utf8')
    for (const slot of ['%THEME_FONTS%', '%THEME_VARS%', '%THEME_TABLE%', '%THEME_PANEL%', '%THEME_BTN%', '%THEME_BTN_FINISH%', '%THEME_BTN_CASE%']) expect(page).toContain(slot)
    expect(themeCss(THEME)).toMatch(/^:root\{--table:#/)
  })
  it('fonts come from one Google Fonts link, each family once with all its weights', () => {
    const href = fontsHref(THEME)
    for (const f of Object.values(THEME.fonts)) if (f.google) expect(href).toContain('family=' + f.google.replace(/ /g, '+'))
    const fams = [...href.matchAll(/family=([^:&]+)/g)].map(m => m[1])
    expect(new Set(fams).size).toBe(fams.length)
    expect(fontsHref({ ...THEME, fonts: { ...THEME.fonts, display: { google: '', weights: [], fallback: 'serif' }, type: { google: '', weights: [], fallback: 'serif' }, pencil: { google: '', weights: [], fallback: 'serif' }, body: { google: '', weights: [], fallback: 'serif' }, mono: { google: '', weights: [], fallback: 'serif' } } })).toBe('')
  })
})

describe('Panel styles', () => {
  const panels = readFileSync('src/ui/panels.css', 'utf8')
  it('the theme picks one of the three styles', () => { expect(['folder', 'console', 'parchment']).toContain(THEME.panel) })
  it('console and parchment each reshape the menus; folder is dossier.css as it is', () => {
    for (const st of ['console', 'parchment']) expect(panels).toContain(`[data-panel="${st}"] :is(#ms,#brief,#qm,.modal) .sheet`)
    expect(panels).not.toContain('[data-panel="folder"]')
  })
  it('panel styles take every colour from the theme (no colour of their own)', () => {
    expect(panels.replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/#[0-9a-f]{3,8}\b/i)
  })
})

describe('Button shapes', () => {
  const btn = readFileSync('src/ui/buttons.css', 'utf8'), lab = readFileSync('src/theme-lab.ts', 'utf8')
  it('every shape, finish and letters choice in the lab has its own rule (rounded, flat and as-designed are the plain look)', () => {
    for (const [attr, key, plain] of [['data-btn', 'shape', 'rounded'], ['data-btn-finish', 'finish', 'flat'], ['data-btn-case', 'letters', 'asis']]) {
      const opts = [...lab.matchAll(new RegExp(`pick\\('${key}'[^\\n]*`, 'g'))][0][0], vals = [...opts.matchAll(/\['([a-z]+)', '/g)].map(m => m[1])
      expect(vals.length, key).toBeGreaterThan(1)
      for (const v of vals) if (v !== plain) expect(btn, `${attr}=${v}`).toContain(`[${attr}="${v}"]`)
    }
  })
  it('button rules change shape, finish and letters only, never size, so tap targets stay the same', () => {
    expect(btn.replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/[{;](width|height|min-height|min-width|padding|font-size|margin)[^-]/)
  })
})

describe('Theme packs', () => {
  const root = mkdtempSync(join(tmpdir(), 'packs-'))
  mkdirSync(join(root, 'src', 'data'), { recursive: true }); mkdirSync(join(root, 'src', 'packs', 'scifi'), { recursive: true })
  for (const f of ['theme.ts', 'stats.ts']) writeFileSync(join(root, 'src', 'data', f), '')
  writeFileSync(join(root, 'src', 'packs', 'scifi', 'theme.ts'), '')
  it('a pack uses its own copy of a data file when it has one', () => {
    expect(packFile('theme.ts', 'scifi', root)).toBe(join(root, 'src', 'packs', 'scifi', 'theme.ts'))
  })
  it('and the army men copy for every file it leaves out', () => {
    expect(packFile('stats.ts', 'scifi', root)).toBe(join(root, 'src', 'data', 'stats.ts'))
  })
  it('the army men game (no pack) is src/data as it is', () => {
    expect(packFile('theme.ts', '', root)).toBe(join(root, 'src', 'data', 'theme.ts'))
  })
})
