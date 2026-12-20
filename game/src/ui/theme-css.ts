// Turns a theme (src/data/theme.ts) into page CSS: the :root variables and the Google Fonts link.
// The build writes both into play/index.html (vite.config.ts); the theme lab applies them live.
import type { Theme, ThemeFont } from '../data/theme'

const kebab = (k: string) => k.replace(/([a-z])([A-Z0-9])/g, '$1-$2').toLowerCase()

/** The CSS font list for one font: its own family first, then the fallback. */
export function fontStack(f: ThemeFont): string { return f.google ? `"${f.google}",${f.fallback}` : f.fallback }

/** Every theme value as CSS variable declarations, e.g. `--table:#1b1d16;--f-display:...`. */
export function themeVars(t: Theme): [string, string][] {
  return [
    ...Object.entries(t.colors).map(([k, v]) => [`--${kebab(k)}`, v] as [string, string]),
    ...Object.entries(t.fonts).map(([k, f]) => [`--f-${kebab(k)}`, fontStack(f)] as [string, string]),
    ['--btn-r', `${t.buttons.corner}px`], ['--btn-bw', `${t.buttons.border}px`],
  ]
}

/** A :root rule holding every theme variable. */
export function themeCss(t: Theme): string { return `:root{${themeVars(t).map(([k, v]) => `${k}:${v}`).join(';')}}` }

/** The Google Fonts stylesheet address for the theme's fonts, or '' when none come from Google. */
export function fontsHref(t: Theme): string {
  const fams = Object.values(t.fonts).filter(f => f.google)
  const seen = new Set<string>(), parts: string[] = []
  for (const f of fams) {
    if (seen.has(f.google)) continue
    seen.add(f.google)
    const w = [...new Set(fams.filter(g => g.google === f.google).flatMap(g => g.weights))].sort((a, b) => a - b)
    parts.push('family=' + f.google.replace(/ /g, '+') + (w.length ? ':wght@' + w.join(';') : ''))
  }
  return parts.length ? `https://fonts.googleapis.com/css2?${parts.join('&')}&display=swap` : ''
}

/** Applies a theme to a live page: variables on <html>, fonts link swapped (theme lab previews). */
export function applyTheme(doc: Document, t: Theme) {
  for (const [k, v] of themeVars(t)) doc.documentElement.style.setProperty(k, v)
  doc.documentElement.dataset.panel = t.panel
  doc.documentElement.dataset.btn = t.buttons.shape
  doc.documentElement.dataset.btnFinish = t.buttons.finish
  doc.documentElement.dataset.btnCase = t.buttons.letters
  const href = fontsHref(t)
  let link = doc.querySelector<HTMLLinkElement>('link[data-theme-fonts]')
  if (!link) { link = doc.createElement('link'); link.rel = 'stylesheet'; link.dataset.themeFonts = ''; doc.head.appendChild(link) }
  if (link.href !== href) link.href = href
  doc.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.colors.table)
}
