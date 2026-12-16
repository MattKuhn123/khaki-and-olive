// Figure draw order: in a side view the far arm is behind the body, never painted over the torso.
import { describe, expect, it } from 'vitest'
import { BASE_PAL, figure, setCtx, showHiddenParts } from '../src/render/figures'

type Fill = { alpha: number; x: number; y: number; x0: number; x1: number; y0: number; y1: number }
// a stand-in canvas that remembers, for every filled shape, its first corner and how see-through it was
function recorder() {
  const fills: Fill[] = [], saved: number[] = []
  let first: [number, number] | null = null, box = [0, 0, 0, 0]
  const grow = (x: number, y: number) => { box = [Math.min(box[0], x), Math.max(box[1], x), Math.min(box[2], y), Math.max(box[3], y)] }
  const state: Record<string, unknown> = { globalAlpha: 1 }
  const ctx = new Proxy(state, {
    get(t, k: string) {
      if (k === 'save') return () => { saved.push(t.globalAlpha as number) }
      if (k === 'restore') return () => { t.globalAlpha = saved.pop() ?? 1 }
      if (k === 'moveTo') return (x: number, y: number) => { first = [x, y]; box = [x, x, y, y] }
      if (k === 'lineTo') return (x: number, y: number) => grow(x, y)
      if (k === 'fill') return () => { if (first) fills.push({ alpha: t.globalAlpha as number, x: first[0], y: first[1], x0: box[0], x1: box[1], y0: box[2], y1: box[3] }); first = null }
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} })
      if (k in t) return t[k]
      return () => {}
    },
    set(t, k: string, v) { t[k] = v; return true },
  }) as unknown as CanvasRenderingContext2D
  return { ctx, fills }
}

describe('Figures: draw order', () => {
  it('a lying gunner seen side-on has his far arm behind his torso', () => {
    const { ctx, fills } = recorder()
    setCtx(ctx); showHiddenParts(true) // the far arm is hidden until posed: show it faintly
    figure('mg', 'side', true, BASE_PAL.khaki)
    showHiddenParts(false)
    const arm = fills.findIndex(f => f.alpha < 1 && f.x > -1 && f.x < 2 && f.y > -7 && f.y < -3) // the far arm, from the shoulder at (0.4, -4.4)
    const torso = fills.findIndex(f => f.alpha === 1 && f.x < -7.5 && f.y > -6 && f.y < -2) // the torso slab from (-8, -2.6)
    expect(arm).toBeGreaterThanOrEqual(0)
    expect(torso).toBeGreaterThanOrEqual(0)
    expect(arm).toBeLessThan(torso)
  })
  it('a standing rifleman seen side-on has his near leg in front of his torso', () => {
    const { ctx, fills } = recorder()
    setCtx(ctx)
    figure('rifle', 'side', false, BASE_PAL.khaki)
    const nearLeg = fills.findIndex(f => f.x0 > -1 && f.y1 > -1 && f.y0 < -9 && f.y0 > -11) // the near thigh and shin, from the hip at (0.5, -10) to the foot
    const torso = fills.map((f, i) => (f.y0 < -16 && f.y0 > -18 && f.y1 > -11 && f.x1 - f.x0 < 8 ? i : -1)).filter(i => i >= 0) // the torso slab from (0, -10) up to the shoulders
    expect(nearLeg).toBeGreaterThanOrEqual(0)
    expect(torso.length).toBeGreaterThan(0)
    for (const t of torso) expect(nearLeg).toBeGreaterThan(t)
  })
})
