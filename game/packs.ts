// Theme packs: one engine, one pack per version of the game (army men today; sci-fi and medieval later).
// The army men game is src/data itself. A pack is a folder src/packs/<name>/ holding only the data
// files it changes, named like the ones in src/data (theme.ts, ui-text.ts, look.ts...). Build with
// PACK=<name> and every import of src/data/<file> picks the pack's copy when it has one.
// The theme (colours, fonts) is also written straight into play/index.html here, so the page never
// flashes the wrong colours while the script loads.
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'

const ROOT = fileURLToPath(new URL('.', import.meta.url))
const DATA = join(ROOT, 'src', 'data')

/** The pack being built: PACK=<name>, or '' for the army men game (src/data as it is). */
export function packName(): string { return (process.env.PACK ?? '').trim() }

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
      return own === r.id ? null : own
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
      const { THEME } = await tsImport(packFile('theme.ts', pack), import.meta.url)
      const css = await tsImport(join(ROOT, 'src', 'ui', 'theme-css.ts'), import.meta.url)
      const fonts = css.fontsHref(THEME)
      if (!fonts) html = html.replace(/<link [^>]*%THEME_FONTS%[^>]*>\n?/, '')
      return html.replace('%THEME_FONTS%', fonts).replace('%THEME_VARS%', css.themeCss(THEME)).replace('%THEME_TABLE%', THEME.colors.table).replace('%THEME_PANEL%', THEME.panel).replace('%THEME_BTN%', THEME.buttons.shape).replace('%THEME_BTN_FINISH%', THEME.buttons.finish).replace('%THEME_BTN_CASE%', THEME.buttons.letters)
    } },
  }
}
