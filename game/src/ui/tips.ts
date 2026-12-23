// First-time tips: each teaches one thing, once ever on a device. While one is up it owns the radio:
// chatter is dropped, HQ's news waits its turn, and only red lines (and a battle banner) break in, briefly,
// before the tip comes back with the time it had left. A tip ends when you do the thing or its time runs out.
import type { RadioIn } from './radio-feed'

/** seconds on screen before a tip gives up (time spent covered doesn't count) */
export const TIP_SECS: Record<string, number> = { select: 12, order: 12, callin: 7, jobs: 10, posts: 7 }
/** seconds a red line gets the phone's strip before the tip comes back */
export const RED_SECS = 4
/** seconds on screen after which a tip counts as seen, so one cut off early gets another go next battle */
const SEEN_SECS = 3

export class Tips {
  queue: string[] = []
  now: { id: string; left: number; shown: number } | null = null
  /** HQ news that came in while a tip was up */
  held: RadioIn[] = []
  private red = 0
  constructor(private seen: () => Record<string, number>, private keep: (id: string) => void) {}

  /** A new battle: nothing up, nothing waiting. */
  clear() { this.queue = []; this.now = null; this.held = []; this.red = 0 }

  add(id: string) { if (!this.seen()[id] && this.now?.id !== id && !this.queue.includes(id)) this.queue.push(id) }

  /** The player did it: the tip has done its job, or was never needed. */
  done(id: string) {
    if (!this.seen()[id]) this.keep(id)
    this.queue = this.queue.filter(q => q !== id)
    if (this.now?.id === id) this.now = null
  }

  /** Does the tip keep this line off the radio? A red line never waits, nor does a squad answering your order. */
  holds(m: RadioIn): boolean {
    if (m.tier === 'act') { this.red = RED_SECS; return false }
    if (!this.now || m.cmd) return false
    if (m.from === 'HQ') this.held.push(m)
    return true
  }

  /** News to put on the radio now that no tip is up: the latest two, the rest is old. */
  release(): RadioIn[] { if (this.now || !this.held.length) return []; const l = this.held.slice(-2); this.held = []; return l }

  /** Time passes. covered: something else has the tip's place. redCovers: a red line takes it too (the phone's strip). */
  tick(dt: number, covered: boolean, redCovers: boolean) {
    this.red = Math.max(0, this.red - dt)
    if (!this.now && this.queue.length) { const id = this.queue.shift()!; this.now = { id, left: TIP_SECS[id] ?? 7, shown: 0 } }
    if (!this.now || covered || (redCovers && this.red > 0)) return
    this.now.left -= dt; this.now.shown += dt
    if (this.now.shown >= SEEN_SECS && !this.seen()[this.now.id]) this.keep(this.now.id)
    if (this.now.left <= 0) this.now = null
  }

  /** Is the tip on screen, or has something else got its place for a moment? */
  up(covered: boolean, redCovers: boolean) { return !!this.now && !covered && !(redCovers && this.red > 0) }
}
