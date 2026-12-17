// A soldier can carry another body's weapon (STATS.units[id].carry); without it, nothing changes.
import { describe, expect, it } from 'vitest'
import { BASE_PAL, figure, setCtx } from '../src/render/figures'
import { STATS } from '../src/data/stats'

function calls(kind: Parameters<typeof figure>[0], view: 'side' | 'front' | 'back', prone: boolean, id: string) {
  const log: string[] = [], state: Record<string, unknown> = { globalAlpha: 1 }
  setCtx(new Proxy(state, {
    get(t, k: string) { if (k in t) return t[k]; return (...a: unknown[]) => { log.push(k + JSON.stringify(a.map(x => typeof x === 'number' ? +x.toFixed(3) : typeof x === 'object' ? 'o' : x))); return k.startsWith('create') ? { addColorStop() {} } : undefined } },
    set(t, k: string, v) { t[k] = v; return true },
  }) as unknown as CanvasRenderingContext2D)
  figure(kind, view, prone, BASE_PAL.khaki, false, false, null, id)
  return log.join('|')
}
describe('Equipment: carrying another body\'s weapon', () => {
  it('changes only how he is drawn, in every view, and undoes cleanly', () => {
    const u = STATS.units.rifle as { carry?: 'mg' }
    for (const [v, p] of [['side', false], ['side', true], ['front', false], ['back', false]] as const) {
      const before = calls('rifle', v, p, 'rifle')
      u.carry = 'mg'
      const during = calls('rifle', v, p, 'rifle')
      delete u.carry
      expect(during).not.toBe(before)
      expect(calls('rifle', v, p, 'rifle')).toBe(before)
    }
  })
  it('carrying his own body\'s weapon is the same as carrying nothing', () => {
    const u = STATS.units.mg as { carry?: 'mg' }, base = calls('mg', 'side', true, 'mg')
    u.carry = 'mg'; const same = calls('mg', 'side', true, 'mg'); delete u.carry
    expect(same).toBe(base)
  })
})
