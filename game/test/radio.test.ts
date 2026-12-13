// The radio sorts what it hears so the lines that need you can't get buried in chatter.
// Three tiers: red lines that need you now, Command's news, and squad chatter (folded and thinned).
import { describe, expect, it } from 'vitest'
import { HUD } from '../src/data/hud'
import { CHAT_MERGED, SECTOR_LINES } from '../src/data/lines'
import { RadioFeed, radioKind } from '../src/ui/radio-feed'
import { radioIcon } from '../src/ui/radio-icons'
import { RADIO } from '../src/data/sounds'
import { radioLength } from '../src/audio/radio-length'
import { arena, place, run } from './helpers'

const K = { actHold: HUD.radio.actHold, chatGap: HUD.radio.chatGap, chatMerge: HUD.radio.chatMerge }
const feed = () => new RadioFeed(() => K)

describe('Radio: what matters stays on screen', () => {
  it(`a red line (a threat, a flare, an objective slipping) sticks on top for ${K.actHold} s, however much chatter follows`, () => {
    const f = feed()
    f.hear({ from: 'CMD', text: 'Armor in D2! Bazookas up front!', tier: 'act', key: 'armor' }, 0)
    for (let t = 1; t < K.actHold; t++) f.hear({ from: 'CMD', text: `News ${t}`, tier: 'news' }, t)
    expect(f.view(HUD.radio.phoneLines, HUD.radio.pinPhone).pinned[0].text).toBe('Armor in D2! Bazookas up front!')
    f.tick(K.actHold + 0.1)
    expect(f.view(HUD.radio.phoneLines, HUD.radio.pinPhone).pinned).toHaveLength(0)
  })

  it(`red lines stick: ${HUD.radio.pinPhone} on the phone strip, ${HUD.radio.pinLaptop} on the laptop log, newest first to show`, () => {
    const f = feed()
    // one more red line than either place keeps
    const keys = Array.from({ length: Math.max(HUD.radio.pinPhone, HUD.radio.pinLaptop) + 1 }, (_, i) => `red ${i + 1}`)
    for (const k of keys) f.hear({ from: 'CMD', text: k, tier: 'act', key: k }, 0)
    expect(f.view(HUD.radio.phoneLines, HUD.radio.pinPhone).pinned.map(l => l.text)).toEqual(keys.slice(-HUD.radio.pinPhone))
    expect(f.view(HUD.radio.laptopLines, HUD.radio.pinLaptop).pinned.map(l => l.text)).toEqual(keys.slice(-HUD.radio.pinLaptop))
  })

  it('a flare request stays up until it is answered or burns out, not just for a while', () => {
    const f = feed()
    f.hear({ from: 'Rifles 1', text: 'Pinned in C3! Flare is up, requesting artillery!', tier: 'act', key: 'request', sticky: true }, 0)
    f.tick(999)
    expect(f.pinned).toHaveLength(1)
    f.done('request')
    expect(f.pinned).toHaveLength(0)
  })

  it('a newer red line of the same kind replaces the old one up top', () => {
    const f = feed()
    f.hear({ from: 'CMD', text: 'Armor in D2!', tier: 'act', key: 'armor' }, 0)
    f.hear({ from: 'CMD', text: 'Armor in E4!', tier: 'act', key: 'armor' }, 1)
    expect(f.pinned.map(l => l.text)).toEqual(['Armor in E4!'])
  })

  it(`the same kind of chatter within ${K.chatMerge} s folds into one line that names every sector`, () => {
    const f = feed()
    expect(f.hear({ from: 'Rifles 1', text: SECTOR_LINES.contact.replace('{s}', 'C3'), key: 'contact', s: 'C3' }, 0)).toBe('chat')
    expect(f.hear({ from: 'Rifles 2', text: SECTOR_LINES.contact.replace('{s}', 'D4'), key: 'contact', s: 'D4' }, 1)).toBe('merged')
    const l = f.log[f.log.length - 1]
    expect(l.text).toBe(CHAT_MERGED.contact.replace('{s}', 'C3, D4'))
    expect(l.from).toBe('Rifles 1 & Rifles 2')
  })

  it(`other chatter sooner than ${K.chatGap} s after the last chatter line is skipped; Command and your own orders never are`, () => {
    const f = feed()
    f.hear({ from: 'Rifles 1', text: 'Contact, C3!', key: 'contact', s: 'C3' }, 0)
    expect(f.hear({ from: 'Rifles 2', text: 'Man down. 3 left.', key: 'down' }, K.chatGap / 2)).toBe('skipped')
    expect(f.hear({ from: 'CMD', text: 'Well is ours! Hold it!' }, K.chatGap / 2)).toBe('news')
    expect(f.hear({ from: 'Rifles 2', text: 'Moving on C3!', cmd: true }, K.chatGap / 2)).toBe('chat')
    expect(f.hear({ from: 'Rifles 2', text: 'Man down. 3 left.', key: 'down' }, K.chatGap + 0.1)).toBe('chat')
  })

  it('squads tag their chatter with its kind and sector, so it can fold', () => {
    const sim = arena()
    place(sim, 'khaki', ['rifle', 'rifle'], 520, 330)
    place(sim, 'olive', ['rifle'], 520, 180)
    run(sim, 1.5)
    const radio = sim.drainEvents().filter(e => e.e === 'radio') as { text: string; tier?: string; key?: string; s?: string }[]
    const contact = radio.find(e => e.key === 'contact')
    expect(contact?.tier).toBe('chat')
    expect(contact?.s).toBe('C1')
  })
})

describe('Radio: how long a garbled line lasts', () => {
  const words = (n: number) => Array.from({ length: n }, () => 'word').join(' ') + '.'
  const roomy = { ...RADIO, longest: 999 } // no time limit, to see the syllable rules on their own
  const stretch = 1 + RADIO.pauseChance * (RADIO.pause - 1)

  it(`each written word becomes ${RADIO.perWord} garbled syllables, at least ${RADIO.fewest} and at most ${RADIO.most} a line`, () => {
    const mid = Math.ceil(RADIO.fewest / RADIO.perWord) + 1
    expect(radioLength(words(mid), roomy).syl).toBe(Math.min(RADIO.most, Math.max(RADIO.fewest, Math.round(mid * RADIO.perWord))))
    expect(radioLength('Roger.', roomy).syl).toBe(Math.min(RADIO.most, RADIO.fewest))
    expect(radioLength(words(RADIO.most * 3), roomy).syl).toBe(RADIO.most)
  })

  it(`each syllable takes about ${RADIO.syllable} s (${RADIO.urgent} s when the line ends in "!"), and ${RADIO.pauseChance * 100}% of them run ${RADIO.pause}x long for a pause`, () => {
    const calm = radioLength(words(4), roomy), hot = radioLength(words(4).replace('.', '!'), roomy)
    expect(calm.rate).toBe(RADIO.syllable); expect(hot.rate).toBe(RADIO.urgent); expect(hot.urgent).toBe(true)
    expect(calm.seconds).toBeCloseTo(calm.syl * RADIO.syllable * stretch)
  })

  it(`no line talks for more than about ${RADIO.longest} s: slower speech says fewer syllables instead of running long`, () => {
    const long = words(RADIO.most * 3)
    expect(radioLength(long).seconds).toBeLessThanOrEqual(RADIO.longest + 1e-9)
    const slow = { ...RADIO, syllable: RADIO.syllable * 2 }
    const a = radioLength(long), b = radioLength(long, slow)
    expect(b.seconds).toBeLessThanOrEqual(RADIO.longest + 1e-9)
    expect(b.syl).toBeLessThanOrEqual(a.syl)
    expect(radioLength(long, { ...RADIO, longest: 0 }).syl).toBe(1) // always at least one syllable
  })
})

describe('Radio: every kind of line has its own sound and icon', () => {
  it('a red line opens with the alarm; your own order being taken opens with the "roger" chirp', () => {
    expect(radioKind({ tier: 'act', key: 'armor' })).toBe('alert')
    expect(radioKind({ cmd: true })).toBe('order')
  })

  it('squad chatter gets its kind from what it is about: contact and pinned, man down, fresh squads, a cleared spot', () => {
    expect(['contact', 'pinned'].map(key => radioKind({ key }))).toEqual(['contact', 'contact'])
    expect(radioKind({ key: 'down' })).toBe('loss')
    expect(['fresh', 'arrive', 'saved'].map(key => radioKind({ key }))).toEqual(['arrive', 'arrive', 'arrive'])
    expect(radioKind({ key: 'clear' })).toBe('good')
    expect(radioKind({ kind: 'good', key: 'down' })).toBe('good') // a line's own kind wins over its key
  })

  it('plain talk with no kind gets no sound tag and no icon, just the voice', () => {
    expect(radioKind({ tier: 'news' })).toBeNull()
    expect(radioIcon(null)).toBe('')
  })

  it(`each kind has its own tag sound (pitch and loudness in RADIO.tags) and its own icon`, () => {
    const kinds = Object.keys(RADIO.tags) as (keyof typeof RADIO.tags)[]
    expect(kinds.sort()).toEqual(['arrive', 'contact', 'good', 'loss', 'order'])
    for (const k of kinds) {
      expect(RADIO.tags[k].pitch).toBeGreaterThan(0); expect(RADIO.tags[k].volume).toBeGreaterThan(0)
      expect(radioIcon(k)).toContain(`k-${k}`)
    }
    expect(radioIcon('alert')).toContain('k-alert')
    // the loss tag sits lowest and the contact crackle highest, so they can't be mixed up
    expect(RADIO.tags.loss.pitch).toBeLessThan(Math.min(RADIO.tags.arrive.pitch, RADIO.tags.good.pitch, RADIO.tags.order.pitch))
    expect(RADIO.tags.contact.pitch).toBeGreaterThan(RADIO.tags.order.pitch)
  })

  it('in a real fight, contact comes in as contact, men lost as losses, and a wiped squad as a loss from Command', () => {
    const sim = arena()
    place(sim, 'khaki', ['rifle'], 520, 330)
    place(sim, 'olive', ['rifle', 'rifle', 'rifle', 'mg'], 520, 200)
    const heard: ReturnType<typeof radioKind>[] = []
    for (let i = 0; i < 60; i++) { run(sim, 1); for (const e of sim.drainEvents()) if (e.e === 'radio') heard.push(radioKind(e)) }
    expect(heard).toContain('contact')
    expect(heard).toContain('loss')
  })
})
