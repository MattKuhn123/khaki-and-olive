// Lays a pack's changed words over the army men game's, in place (see pack-words.ts).
/** Copy every string in `changes` onto `base` at the same path. Paths the base doesn't have are left out. */
export function overlay(base: Record<string, any>, changes: Record<string, any>): void {
  for (const [k, v] of Object.entries(changes)) {
    if (!(k in base)) continue
    if (v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object') overlay(base[k], v)
    else if (typeof v === typeof base[k]) base[k] = v
  }
}
