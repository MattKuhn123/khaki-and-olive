// Theme packs: one engine, one pack per version of the game (army men today; sci-fi and medieval later).
// The army men game is src/data itself. A pack is a folder src/packs/<name>/ holding only the data
// files it changes, named like the ones in src/data (theme.ts, stats.ts, look.ts...). Wording is the exception: a pack
// lists only the radio and menu lines it rewords, in pack-words.ts, over the army men game's (data/overlay.ts). Build with
// PACK=<name> and every import of src/data/<file> picks the pack's copy when it has one.
// The theme (colours, fonts) is also written straight into play/index.html here, so the page never
// flashes the wrong colours while the script loads.
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'
import { PACK_NAME } from './src/ui/pack'

export { PACK_NAME }

const ROOT = fileURLToPath(new URL('.', import.meta.url))
const DATA = join(ROOT, 'src', 'data')

/** The pack being built: PACK=<name>, or '' for the army men game (src/data as it is). */
export function packName(): string { return (process.env.PACK ?? '').trim() }


/** Every pack there is: the folders in src/packs (the army men game itself is not one). */
export function packList(root = ROOT): string[] {
  const dir = join(root, 'src', 'packs')
  return existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).filter(d => d.isDirectory() && PACK_NAME.test(d.name)).map(d => d.name).sort() : []
}

/** Where a page builds to in a pack: '../play' becomes '../scifi/play', '../../units' becomes '../../scifi/units'. */
export function packOut(dir: string, pack = packName()): string { return pack ? dir.replace(/([^/]+)$/, `${pack}/$1`) : dir }

/** The build settings every page shares: the pack's data files, its theme, its name and the pack list for the lab bar. */
export function packed(pack = packName()) {
  return { plugins: [packData(pack), packTheme(pack), dataStamp()], define: { __PACK__: JSON.stringify(pack), __PACKS__: JSON.stringify(packList()) } }
}

/** Tells the page every version of the game there is, with the name on its title screen (data title.ts), so the
 *  operations screen can link to the others (ui/pack.ts otherGames). The army men game comes first. */
export function gameNames(): Plugin {
  return {
    name: 'game-names',
    async config() {
      const { tsImport } = await import('tsx/esm/api')
      const games = []
      for (const pack of ['', ...packList()]) {
        const { first, and, second } = (await tsImport(packFile('title.ts', pack), import.meta.url)).TITLE.logo
        games.push({ pack, name: [first, and, second].filter(Boolean).join(' ') })
      }
      return { define: { __GAMES__: JSON.stringify(games) } }
    },
  }
}

/** The file a data import resolves to in a pack: the pack's copy if it has one, else src/data's. */
export function packFile(file: string, pack = packName(), root = ROOT): string {
  const own = join(root, 'src', 'packs', pack, file)
  return pack && existsSync(own) ? own : join(root, 'src', 'data', file)
}

/** Points imports of src/data files at the pack's copies (when building a pack). */
export function packData(pack = packName()): Plugin {
  return {
    name: 'pack-data',
    enforce: 'pre',
    async resolveId(source, importer, opts) {
      if (!pack) return null
      const r = await this.resolve(source, importer, { ...opts, skipSelf: true })
      if (!r || !r.id.startsWith(DATA)) return null
      const file = r.id.slice(DATA.length + 1)
      const own = packFile(file, pack)
      // a pack file that builds on the army men game's own (ending.ts) means that one, not itself
      return own === r.id || own === importer?.split('?')[0] ? null : own
    },
  }
}

/** The id git gives a file with this text: its `git cat-file` name. */
export const gitBlob = (text: string | Buffer) => { const b = Buffer.from(text); return createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex') }

/** Each data file a page is built with leaves its git id on the page. A lab's Send to game passes them on, so
 *  the Action knows which version of the file the changes were made on (scripts/apply-lab.ts). */
export function dataStamp(): Plugin {
  return {
    name: 'data-stamp',
    transform(code, id) {
      const file = relative(ROOT, id.split('?')[0]).replace(/\\/g, '/')
      if (!/^src\/(data|missions|packs\/[^/]+)\/[\w-]+\.ts$/.test(file)) return null
      return { code: `${code}\n;(globalThis.__DATA_FILES__ ??= {})[${JSON.stringify(file)}] = ${JSON.stringify(gitBlob(readFileSync(join(ROOT, file))).slice(0, 16))}\n`, map: null }
    },
  }
}

/** Writes the pack's theme (colours, fonts) into index.html at build time. */
export function packTheme(pack = packName()): Plugin {
  return {
    name: 'pack-theme',
    transformIndexHtml: { order: 'pre', async handler(html) {
      if (!html.includes('%THEME_')) return html
      const { tsImport } = await import('tsx/esm/api')
      // the game's own name on the page (browser tab, home screen, top bar) comes from the pack's title screen
      if (pack) {
        const { first, second } = (await tsImport(packFile('title.ts', pack), import.meta.url)).TITLE.logo
        html = html.replaceAll('Khaki and Olive', `${first} and ${second}`).replaceAll('Khaki &amp; Olive', `${first} &amp; ${second}`)
      }
      const { THEME } = await tsImport(packFile('theme.ts', pack), import.meta.url)
      const css = await tsImport(join(ROOT, 'src', 'ui', 'theme-css.ts'), import.meta.url)
      const fonts = css.fontsHref(THEME)
      if (!fonts) html = html.replace(/<link [^>]*%THEME_FONTS%[^>]*>\n?/, '')
      return html.replace('%THEME_FONTS%', fonts).replace('%THEME_VARS%', css.themeCss(THEME)).replace('%THEME_TABLE%', THEME.colors.table).replace('%THEME_PANEL%', THEME.panel).replace('%THEME_BTN%', THEME.buttons.shape).replace('%THEME_BTN_FINISH%', THEME.buttons.finish).replace('%THEME_BTN_CASE%', THEME.buttons.letters)
    } },
    // the installed app (public/, copied next to the page): the pack's own name, colours, icon (src/packs/<name>/icons)
    // and saved copy. Its id keeps a phone from taking it for the army men game.
    async writeBundle(opts) {
      const file = join(opts.dir ?? '', 'manifest.webmanifest')
      if (!pack || !opts.dir || !existsSync(file)) return
      const { tsImport } = await import('tsx/esm/api')
      const { first, second } = (await tsImport(packFile('title.ts', pack), import.meta.url)).TITLE.logo
      const { table } = (await tsImport(packFile('theme.ts', pack), import.meta.url)).THEME.colors
      const m = JSON.parse(readFileSync(file, 'utf8'))
      writeFileSync(file, JSON.stringify({ ...m, name: `${first} and ${second}`, short_name: `${first} & ${second}`, description: 'Real-time battles.', id: `./${pack}`, background_color: table, theme_color: table }, null, 2) + '\n')
      const icons = join(ROOT, 'src', 'packs', pack, 'icons'), own = existsSync(icons) ? readdirSync(icons) : []
      for (const f of own) copyFileSync(join(icons, f), join(opts.dir, f))
      // a new icon gets a new saved copy, so phones drop the old one
      const sw = join(opts.dir, 'sw.js'), stamp = own.length ? gitBlob(Buffer.concat(own.map(f => readFileSync(join(icons, f))))).slice(0, 8) : 'v1'
      writeFileSync(sw, readFileSync(sw, 'utf8').replace(/'kao-play-v\d+'/, `'kao-${pack}-${stamp}'`).replaceAll("'kao-play-'", `'kao-${pack}-'`))
    },
  }
}
