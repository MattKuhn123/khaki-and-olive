// The briefing folder's grease-pencil marks, drawn in the Map lab's Briefing tab and sent to the
// game with Send to game (into BRIEFINGS in src/data/briefings.ts).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { applyEdit } from '../scripts/lab-patch'
import { BRIEFINGS, type Mark } from '../src/data/briefings'
import { allMissions } from '../src/missions'
import { smallEdits } from '../src/ui/lab-send'
import { hitMark, movedMark, resizedMark, sizeHandleOf } from '../src/ui/marks-edit'

const clone = <T>(o: T): T => JSON.parse(JSON.stringify(o))
const width = (t: string, s: number) => t.length * s * 0.6
const FILE = 'src/data/briefings.ts'

describe('Briefing marks: drawing them in the Map lab', () => {
  it('every mission has a briefing folder with orders, and its marks sit on or just off its map', () => {
    for (const m of allMissions()) {
      const B = BRIEFINGS[m.id]
      expect(B, m.id).toBeDefined()
      expect(B.orders.length).toBeGreaterThan(20)
      for (const k of B.marks) {
        const pts = k.k === 'arrow' ? k.pts : [k]
        for (const p of pts) { expect(p.x).toBeGreaterThanOrEqual(-60); expect(p.x).toBeLessThanOrEqual(m.size.w + 60); expect(p.y).toBeGreaterThanOrEqual(-60); expect(p.y).toBeLessThanOrEqual(m.size.h + 60) }
      }
    }
  })
  it('a click picks the topmost mark under it: a note by its text, an arrow along its curve, a ring by its line', () => {
    const marks: Mark[] = [
      { k: 'ring', side: 'olive', x: 500, y: 500, rx: 150, ry: 100 },
      { k: 'arrow', side: 'khaki', pts: [{ x: 100, y: 100 }, { x: 300, y: 100 }] },
      { k: 'note', side: 'olive', x: 600, y: 300, text: 'ARTY?' },
    ]
    expect(hitMark(marks, { x: 620, y: 280 }, 9, null, width)?.i).toBe(2)
    expect(hitMark(marks, { x: 200, y: 104 }, 9, null, width)?.i).toBe(1)
    expect(hitMark(marks, { x: 650, y: 500 }, 9, null, width)?.i).toBe(0)
    // the middle of a big ring is open ground: you can pan or pick what is under it
    expect(hitMark(marks, { x: 500, y: 500 }, 9, null, width)).toBeNull()
  })
  it('the picked arrow\'s dots and the picked ring\'s size square come before anything else', () => {
    const marks: Mark[] = [
      { k: 'arrow', side: 'khaki', pts: [{ x: 100, y: 100 }, { x: 200, y: 150 }, { x: 300, y: 100 }] },
      { k: 'ring', side: 'olive', x: 200, y: 150, rx: 60, ry: 40 },
    ]
    expect(hitMark(marks, { x: 200, y: 150 }, 9, 0, width)).toEqual({ i: 0, dot: 1 })
    const h = sizeHandleOf(marks[1])!
    expect(hitMark(marks, h, 9, 1, width)).toEqual({ i: 1, size: true })
  })
  it('moving and sizing keep whole map pixels; rings and boxes never shrink to nothing', () => {
    const a: Mark = { k: 'arrow', side: 'olive', pts: [{ x: 0, y: 0 }, { x: 10, y: 10 }] }
    expect(movedMark(a, 5.4, -2.6)).toEqual({ k: 'arrow', side: 'olive', pts: [{ x: 5, y: -3 }, { x: 15, y: 7 }] })
    const r = resizedMark({ k: 'ring', side: 'olive', x: 100, y: 100, rx: 50, ry: 50 }, { x: 101, y: 101 }) as any
    expect(r.rx).toBeGreaterThanOrEqual(16); expect(r.ry).toBeGreaterThanOrEqual(16)
    const b = resizedMark({ k: 'box', side: 'khaki', x: 100, y: 100, w: 50, h: 50 }, { x: 260.4, y: 170 }) as any
    expect([b.w, b.h]).toEqual([160, 70])
  })
})

describe('Briefing marks: sending them to the game', () => {
  const text = readFileSync(FILE, 'utf8')
  const send = (now: Record<string, unknown>) => smallEdits(FILE, ['BRIEFINGS'], now, BRIEFINGS)
  const apply = (edits: ReturnType<typeof send>) => edits.reduce((t, e) => applyEdit(t, e).text, text)
  it('moving one note sends just its x and y, written in place in briefings.ts', () => {
    const now = clone(BRIEFINGS); const n = now.sandbox.marks.findIndex(m => m.k === 'note'); (now.sandbox.marks[n] as any).x += 40
    const edits = send(now)
    expect(edits).toEqual([{ file: FILE, path: ['BRIEFINGS', 'sandbox', 'marks', n, 'x'], value: (now.sandbox.marks[n] as any).x }])
    expect(apply(edits)).toContain(`x: ${(now.sandbox.marks[n] as any).x}`)
  })
  it('new marks and new orders are written in; a map made in the lab gets its own folder under its quoted id', () => {
    const now = clone(BRIEFINGS) as any
    now.frost.orders = 'Troops. Up the hill.'
    now.frost.marks.push({ k: 'note', side: 'olive', x: 10, y: 20, text: "they're up there" })
    now['c-map9'] = { orders: 'Troops. New ground.', marks: [{ k: 'ring', side: 'olive', x: 5, y: 6, rx: 40, ry: 30, dash: 'dash' }] }
    const out = apply(send(now))
    expect(out).toContain("orders: 'Troops. Up the hill.'")
    expect(out).toContain("text: 'they\\'re up there'")
    expect(out).toContain("'c-map9': {")
  })
  it('deleting a map made in the lab takes its folder out of the game too', () => {
    const now = clone(BRIEFINGS) as any; delete now['c-mudlark']
    const edits = send(now)
    expect(edits).toEqual([{ file: FILE, path: ['BRIEFINGS', 'c-mudlark'], value: null }])
    expect(apply(edits)).not.toContain("'c-mudlark': {")
  })
})
