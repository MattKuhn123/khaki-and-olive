// Mission triggers: the building blocks every mission script is made of.
// A mission's setup() adds rules to sim.script, and the sim checks them every tick:
//   after(30, fn)                  once, 30 seconds into the mission
//   every(60, fn, { from: 90 })    every 60 seconds, starting 90 seconds in
//   onCapture('well', 'khaki', fn) once, the first time khaki takes the Well
//   when(() => cond, fn)           once, the first tick cond is true (e.g. the convoy reached a spot)
// A rule's fn gets the sim. `every` can be stopped by returning 'stop' from fn or with `until`.
import type { Sim } from '../sim/sim'
import type { ControlPoint } from '../sim/types'

type Fn = (sim: Sim) => void | 'stop'
type Gap = number | ((n: number) => number)
interface Rule { kind: 'after' | 'every' | 'when' | 'capture'; fn: Fn; at: number; gap: Gap; n?: number; cond?: (sim: Sim) => boolean; until?: (sim: Sim) => boolean; point?: string; owner?: string; done: boolean; name?: string }

export class Script {
  private rules: Rule[] = []
  /** Names of rules that have fired, in order (tests and the rulebook read this). */
  fired: string[] = []

  /** Once, `seconds` into the mission. */
  after(seconds: number, fn: Fn, name?: string) { this.rules.push({ kind: 'after', fn, at: seconds, gap: 0, done: false, name }); return this }
  /** Every `gap` seconds, from `from` (default: one gap in), until `until` says stop.
   *  gap can be a function of how many times it has fired (1 after the first), for waves that speed up. */
  every(gap: Gap, fn: Fn, opts: { from?: number; until?: (sim: Sim) => boolean; name?: string } = {}) {
    this.rules.push({ kind: 'every', fn, at: opts.from ?? (typeof gap === 'number' ? gap : gap(0)), gap, n: 0, until: opts.until, done: false, name: opts.name }); return this
  }
  /** When a repeating rule fires next (Infinity once it's done). */
  nextAt(name: string) { const r = this.rules.find(q => q.name === name); return !r || r.done ? Infinity : r.at }
  /** Once, the first time `owner` takes point `id`. */
  onCapture(id: string, owner: 'khaki' | 'olive', fn: Fn, name?: string) { this.rules.push({ kind: 'capture', fn, at: 0, gap: 0, point: id, owner, done: false, name }); return this }
  /** Once, the first tick `cond` is true. */
  when(cond: (sim: Sim) => boolean, fn: Fn, name?: string) { this.rules.push({ kind: 'when', fn, at: 0, gap: 0, cond, done: false, name }); return this }

  private fire(sim: Sim, r: Rule) { if (r.name) this.fired.push(r.name); return r.fn(sim) }
  tick(sim: Sim) {
    for (const r of this.rules) {
      if (r.done) continue
      if (r.kind === 'after' && sim.t >= r.at) { r.done = true; this.fire(sim, r) }
      else if (r.kind === 'when' && r.cond!(sim)) { r.done = true; this.fire(sim, r) }
      else if (r.kind === 'every') {
        if (r.until?.(sim)) { r.done = true; continue }
        if (sim.t >= r.at) { r.n!++; r.at = sim.t + (typeof r.gap === 'number' ? r.gap : r.gap(r.n!)); if (this.fire(sim, r) === 'stop') r.done = true }
      }
    }
  }
  /** The sim calls this when a point changes hands. */
  captured(sim: Sim, pt: ControlPoint) {
    for (const r of this.rules) if (!r.done && r.kind === 'capture' && r.point === pt.id && r.owner === pt.owner) { r.done = true; this.fire(sim, r) }
  }
}
