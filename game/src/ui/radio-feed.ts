// The radio sorts what it hears into three tiers so the lines that need you can't get buried.
//   act:  needs you now (a squad request, armor, an objective slipping). Sticks on top in red with an alarm.
//   news: Command's word. A normal line.
//   chat: squads talking. The same kind of line soon after folds into one ("Contact, C3, D4!"),
//         and anything else that comes too soon after the last chatter line is skipped.
// Your own orders being acknowledged always show: they answer what you just pressed.
// Each line also has a kind (your order taken, contact, a loss, help arriving, good news, or a red alarm),
// so it opens with its own little sound and carries its own icon: you can tell what it is without reading.
import { CHAT_MERGED, LINES, line as fill } from '../data/lines'
import type { RadioKind, RadioTags, RadioTier } from '../sim/types'

export interface RadioKnobs { actHold: number; chatGap: number; chatMerge: number }
export interface RadioIn extends RadioTags { from: string; text: string; cmd?: boolean }
export interface RadioLine { from: string; text: string; tier: RadioTier; kind: Kind; key?: string; t: number; until: number; names: string[]; secs: string[]; n: number }
/** What happened to a line, so the sound can match: alarm, voice, quiet voice, or nothing. */
export type Heard = 'act' | 'news' | 'chat' | 'merged' | 'skipped'

const LOG_MAX = 12

/** A line's kind, for its sound tag and icon. 'alert' = a red line. null = no tag (plain talk). */
export type Kind = RadioKind | 'alert' | null
/** Squad chatter gets its kind from what it is about, so nobody has to tag it twice. */
export const KEY_KIND: Record<string, RadioKind> = {
  contact: 'contact', pinned: 'contact',
  down: 'loss',
  fresh: 'arrive', arrive: 'arrive',
  clear: 'good', clearArmor: 'good',
  capture: 'order', inAttack: 'order', inDefend: 'order',
}
/** Red lines are alarms; your own orders being taken are 'order'; then the line's own kind, then its key's. */
export function radioKind(m: RadioTags & { cmd?: boolean }): Kind {
  if (m.tier === 'act') return 'alert'
  if (m.cmd) return 'order'
  return m.kind ?? (m.key ? KEY_KIND[m.key] ?? null : null)
}

export class RadioFeed {
  log: RadioLine[] = []
  pinned: RadioLine[] = []
  private lastChat = -999
  constructor(private knobs: () => RadioKnobs) {}

  clear() { this.log = []; this.pinned = []; this.lastChat = -999 }

  hear(m: RadioIn, t: number): Heard {
    const K = this.knobs(), tier: RadioTier = m.tier ?? (m.from === 'HQ' ? 'news' : 'chat')
    if (tier === 'chat' && !m.cmd && m.key && CHAT_MERGED[m.key]) {
      const last = [...this.log].reverse().find(l => l.tier === 'chat' && l.key === m.key && t - l.t <= K.chatMerge)
      if (last) { fold(last, m, t); return 'merged' }
    }
    if (tier === 'chat' && !m.cmd && t - this.lastChat < K.chatGap) return 'skipped'
    const line: RadioLine = { from: m.from, text: m.text, tier, kind: radioKind({ ...m, tier }), key: m.key, t, until: tier === 'act' ? (m.sticky ? Infinity : t + K.actHold) : t, names: [m.from], secs: m.s ? [m.s] : [], n: 1 }
    if (tier === 'chat' && !m.cmd) this.lastChat = t
    this.log.push(line); if (this.log.length > LOG_MAX) this.log.shift()
    if (tier === 'act') {
      // a newer line of the same kind replaces the old one up top
      if (line.key) this.pinned = this.pinned.filter(p => p.key !== line.key)
      this.pinned.push(line); if (this.pinned.length > 3) this.pinned.shift()
    }
    return tier
  }

  /** A sticky line's business is over: the squad's request was answered or ran out. */
  done(key: string) { this.pinned = this.pinned.filter(p => p.key !== key) }

  /** Drop red lines whose time is up. Returns true if anything changed. */
  tick(t: number) { const n = this.pinned.length; this.pinned = this.pinned.filter(p => p.until > t); return n !== this.pinned.length }

  /** What fits on screen: up to pinMax red lines on top, then the newest of the rest. */
  view(lines: number, pinMax: number): { pinned: RadioLine[]; log: RadioLine[] } {
    const pinned = this.pinned.slice(-Math.min(pinMax, lines))
    const rest = lines - pinned.length, log = rest > 0 ? this.log.filter(l => !pinned.includes(l)).slice(-rest) : []
    return { pinned, log }
  }
}

function fold(l: RadioLine, m: RadioIn, t: number) {
  if (!l.names.includes(m.from)) l.names.push(m.from)
  if (m.s && !l.secs.includes(m.s)) l.secs.push(m.s)
  l.n++; l.t = t
  l.from = l.names.length < 2 ? l.names[0] : l.names.length === 2 ? fill(LINES.speakers.two, { squad: l.names[0], other: l.names[1] }) : fill(LINES.speakers.more, { squad: l.names[0], n: l.names.length - 1 })
  l.text = CHAT_MERGED[m.key!].replace('{s}', l.secs.join(', '))
}
