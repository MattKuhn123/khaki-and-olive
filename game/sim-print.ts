// A fingerprint of the battle code (the sim, the missions and the game data they read), baked into the
// game and the map lab at build time. A saved replay keeps the fingerprint it was played with; if the
// code changes later, the lab warns that the replay may not play out the same (see src/sim/replay.ts).
// Map and briefing data are left out: a replay keeps its own copy of the map.
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const SKIP = new Set(['maps.ts', 'briefings.ts', 'hud.ts', 'maplab-save.ts', 'pages.ts', 'measured.ts', 'look.ts', 'sounds.ts', 'theme.ts', 'theme-presets.ts', 'gear.ts', 'props.ts', 'sculpts.ts', 'title-scene.ts'])
function files(dir: string): string[] {
  return readdirSync(dir).sort().flatMap(f => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : f.endsWith('.ts') && !SKIP.has(f) ? [p] : [] })
}
export function simPrint(root = process.cwd()): string {
  const h = createHash('sha1')
  for (const d of ['src/sim', 'src/missions', 'src/data']) for (const f of files(join(root, d))) h.update(f.slice(root.length)).update(readFileSync(f))
  return h.digest('hex').slice(0, 10)
}
