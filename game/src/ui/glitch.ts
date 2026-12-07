// Keeping the game loop alive. Each part of a frame (battle, effects, map, music, screen) runs on its own:
// one error used to stop every frame after it, which left a black map under a working HUD.
// What went wrong shows once, in a small note on the map, so Matt can tell us.

/** say: show the note (or log it). Returns `part(where, f)`, which runs f and reports instead of throwing. */
export function makeGuard(say: (msg: string) => void) {
  const seen = new Set<string>()
  const report = (where: string, e: unknown) => {
    const msg = `${where}: ${e instanceof Error ? e.message : String(e)}`
    console.error('[glitch]', msg, e)
    if (!seen.has(msg)) { seen.add(msg); say(msg) }
  }
  const part = (where: string, f: () => void) => { try { f() } catch (e) { report(where, e) } }
  return { part, report }
}
