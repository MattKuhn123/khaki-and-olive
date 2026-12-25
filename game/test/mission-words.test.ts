// The words a mission puts on screen (its chips, how it ended, who is on the radio) come from ui-text.ts and
// lines.ts like every other word, so the labs and a pack can change them. The maps here are the hidden test range.
import { describe, expect, it } from 'vitest'
import { LINES, line, numberWord, speaker } from '../src/data/lines'
import { UI, ut } from '../src/data/ui-text'
import { reportData } from '../src/sim/report'
import { Sim } from '../src/sim/sim'
import { RadioFeed } from '../src/ui/radio-feed'
import { rangeFrostbite, rangeSandbox } from './test-range'

const hold = () => new Sim(rangeSandbox, { seed: 1 })
const convoy = () => new Sim(rangeFrostbite, { seed: 1 })
/** Everyone on foot dies and there is nothing left to send: the battle is lost. */
function spend(sim: Sim) {
  sim.tick(); sim.reserves = 0
  for (const q of sim.squads.filter(s => s.side === 'khaki' && s.role !== 'convoy')) for (const m of [...q.members]) sim.kill(m, 'melt')
  for (let i = 0; i < 120 && !sim.over; i++) sim.tick()
}

describe('Mission words: chips, endings and radio names', () => {
  it('running out of squads and reserves says so, on a hold map and on a convoy map alike', () => {
    for (const sim of [hold(), convoy()]) {
      spend(sim)
      expect(sim.over?.result).toBe('lose')
      expect(sim.mission.endText(sim, 'lose')).toEqual({ title: UI.report.reservesLost, text: UI.report.reservesLostText })
    }
  })
  it('"Ambushed" is only for a convoy with too few trucks left, and a taken start area says Outnumbered', () => {
    const c = convoy(); c.tick()
    for (const t of c.squads.find(q => q.role === 'convoy')!.members.slice()) c.kill(t, 'melt')
    expect(c.mission.endText(c, 'lose').title).toBe(UI.report.convoyLost)
    const h = hold(); h.tick(); h.points.find(p => p.base)!.owner = 'olive'
    expect(h.mission.endText(h, 'lose').title).toBe(UI.report.baseLost)
  })
  it('an objective\'s chip never names the sides: ours, enemy, neutral or contested, and the pause checklist knows which without reading the words', () => {
    const sim = hold(); sim.tick()
    const p = sim.points.find(q => !q.base)!, chip = () => sim.mission.hud(sim).find(c => c.point?.name === p.name)!
    p.owner = 'olive'; expect(chip().text).toBe(ut('chips.point', { name: p.name, state: UI.chips.enemy })); expect(chip().point!.ours).toBe(false)
    const was = UI.chips.ours; UI.chips.ours = 'held'
    try { p.owner = 'khaki'; expect(chip().text).toContain('held'); expect(chip().point!.ours).toBe(true) } finally { UI.chips.ours = was }
    for (const [k, t] of [...Object.entries(UI.chips), ...Object.entries(UI.report)]) expect(t, k).not.toMatch(/khaki(?! hq)|olive|junta/i)
  })
  it('rewording a convoy commendation changes the report too', () => {
    const was = UI.report.convoyName; UI.report.convoyName = 'All aboard'
    try {
      const sim = convoy(); sim.tick()
      expect(sim.mission.missionRibbons!(sim, false).find(r => r.id === 'convoy')!.name).toBe('All aboard')
      expect(reportData(sim).medals).toHaveLength(3)
    } finally { UI.report.convoyName = was }
  })
  it('headquarters can be renamed: the name shown changes, and its lines are still news', () => {
    const was = LINES.speakers.hq; LINES.speakers.hq = 'The Keep'
    try {
      expect(speaker('HQ')).toBe('The Keep'); expect(speaker('Rifles 1')).toBe('Rifles 1')
      expect(new RadioFeed(() => ({ actHold: 5, chatGap: 5, chatMerge: 5 })).hear({ from: 'HQ', text: 'x' }, 0)).toBe('news')
    } finally { LINES.speakers.hq = was }
  })
  it('numbers are said in words up to twelve, then in figures', () => {
    expect([0, 3, 12, 13].map(numberWord)).toEqual([LINES.numbers.n0, LINES.numbers.n3, LINES.numbers.n12, '13'])
    expect(line(LINES.words.targetMany, { n: numberWord(2) })).toContain(LINES.numbers.n2)
  })
})
