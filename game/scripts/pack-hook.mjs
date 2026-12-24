// Lets a script run on a pack's data the way the pages do (packs.ts): with PACK=<name>, every import of
// src/data/<file> picks src/packs/<name>/<file> when the pack has one. Without PACK it changes nothing.
//   PACK=cobalt npm run balance
import { existsSync } from 'node:fs'
import { registerHooks } from 'node:module'

const pack = (process.env.PACK ?? '').trim()
const src = new URL('../src/', import.meta.url).href, data = `${src}data/`, own = `${src}packs/${pack}/`
if (pack && (!/^[a-z][a-z0-9]{1,19}$/.test(pack) || !existsSync(new URL(own)))) throw new Error(`No such pack: ${pack}`)
if (pack) registerHooks({
  resolve(source, ctx, next) {
    const r = next(source, ctx)
    if (!r.url.startsWith(data)) return r
    const url = own + r.url.slice(data.length), file = url.split('?')[0]
    // a pack file that builds on the army men game's own means that one, not itself
    return file === ctx.parentURL?.split('?')[0] || !existsSync(new URL(file)) ? r : { ...r, url }
  },
})
