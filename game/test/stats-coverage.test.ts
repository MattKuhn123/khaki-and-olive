// Keeps the rulebook honest: every number in the stats file has to be named by a rule.
// A rule names a number by writing its path, e.g. STATS.weapons.rifle.range, or a whole
// column at once with any index, e.g. STATS.weapons[w].range covers every weapon's range.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { STATS } from '../src/data/stats'

/** Every number and true/false setting in the stats file, as a dotted path. */
export function statLeaves(o: any = STATS, pre: string[] = []): string[] {
  if (typeof o === 'number' || typeof o === 'boolean') return [pre.join('.')]
  if (!o || typeof o !== 'object' || Array.isArray(o)) return []
  return Object.entries(o).flatMap(([k, v]) => statLeaves(v, [...pre, k]))
}
/** The stat paths the rule tests name. An index that isn't a plain 'key' becomes a wildcard. */
function namedPaths(src: string) {
  const out: string[][] = []
  for (const m of src.matchAll(/STATS((?:\.\w+|\[[^\]\n]+\])+)/g)) {
    out.push([...m[1].matchAll(/\.(\w+)|\[([^\]]+)\]/g)].map(s => s[1] ?? (/^'(\w+)'$/.exec(s[2].trim())?.[1] ?? '*')))
  }
  return out
}

describe('The stats file', () => {
  it('every number in src/data/stats.ts is checked by at least one rule', () => {
    const dir = __dirname
    const src = readdirSync(dir).filter(f => f.endsWith('.test.ts') && f !== 'stats-coverage.test.ts').map(f => readFileSync(join(dir, f), 'utf8')).join('\n')
    const named = namedPaths(src)
    const missing = statLeaves().filter(leaf => {
      const p = leaf.split('.')
      return !named.some(n => n.length === p.length && n.every((s, i) => s === '*' || s === p[i]))
    })
    expect(missing, `These stats have no rule yet. Write a test that names them, or remove them if nothing uses them:\n${missing.join('\n')}`).toEqual([])
  })
})
