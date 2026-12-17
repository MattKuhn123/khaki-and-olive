// One Infantry body: the weapon in a man's hands (`carry`) picks his grip, and `stance` picks how he stands or lies.
import { describe, expect, it } from 'vitest'
import { BASE_PAL, figure, handStance, stanceOf, setCtx } from '../src/render/figures'
import { STATS, bodyOf, handOf, type UnitRow } from '../src/data/stats'

function calls(kind: Parameters<typeof figure>[0], view: 'side' | 'front' | 'back', prone: boolean, id?: string) {
  const log: string[] = [], state: Record<string, unknown> = { globalAlpha: 1 }
  setCtx(new Proxy(state, {
    get(t, k: string) { if (k in t) return t[k]; return (...a: unknown[]) => { log.push(k + JSON.stringify(a.map(x => typeof x === 'number' ? +x.toFixed(3) : typeof x === 'object' ? 'o' : x))); return k.startsWith('create') ? { addColorStop() {} } : undefined } },
    set(t, k: string, v) { t[k] = v; return true },
  }) as unknown as CanvasRenderingContext2D)
  figure(kind, view, prone, BASE_PAL.khaki, false, false, null, id)
  return log.join('|')
}
const row = (over: Partial<UnitRow>): UnitRow => ({ ...STATS.units.rifle, ...over })

describe('One infantry body', () => {
  it('every man on foot has the infantry body and names his weapon', () => {
    for (const id of ['rifle', 'mg', 'bazooka', 'flame', 'engineer']) { expect(bodyOf(id)).toBe('infantry'); expect(handOf(id)).toBe(id) }
    expect(bodyOf('tank')).toBe('tank'); expect(handOf('tank')).toBeUndefined()
  })
  it('older rows that named the weapon as the body still work', () => {
    STATS.units.legacy = row({ body: 'mg' as never, carry: undefined })
    expect(bodyOf('legacy')).toBe('infantry'); expect(handOf('legacy')).toBe('mg')
    delete STATS.units.legacy
  })
  it('usual stances: rifle kneels to fire, MG lies down, flamer stands', () => {
    expect(handStance('rifle')).toEqual({ walk: 'stand', fire: 'kneel' })
    expect(handStance('mg').fire).toBe('prone'); expect(handStance('flame').fire).toBe('stand')
  })
  it('a unit can take its own stance, and dropping it goes back', () => {
    STATS.units.tester = row({})
    const before = calls('rifle', 'side', true, 'tester')
    STATS.units.tester.stance = { walk: 'stand', fire: 'prone' }
    expect(stanceOf('tester').fire).toBe('prone')
    const during = calls('rifle', 'side', true, 'tester')
    expect(during).not.toBe(before)
    delete STATS.units.tester.stance
    expect(calls('rifle', 'side', true, 'tester')).toBe(before)
    delete STATS.units.tester
  })
  it('the firing rifleman is the same whether drawn as aiming or as prone-flagged', () => {
    for (const v of ['side', 'front', 'back'] as const) expect(calls('rifle', v, true)).toBe(calls('rifleAim', v, false))
  })
})
