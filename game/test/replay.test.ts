// Playing a mission again. Matt won Sandbox, went back to the operations list, started it again,
// and got a black map: the ground was painted once per mission and reused, and if the browser had
// wiped that picture in the meantime (phones do, to save memory) nothing ever painted it again.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { sandbox } from '../src/missions/sandbox'
import { Sim } from '../src/sim/sim'

// Node has no canvas: a stand-in that remembers its listeners and swallows every drawing call.
type FakeCanvas = { width: number; height: number; wiped?: boolean; listeners: Record<string, (() => void)[]>; addEventListener(t: string, f: () => void): void; fire(t: string): void; getContext(): any; getBoundingClientRect(): any }
const pen: any = new Proxy(() => pen, { get: (_t, k) => (k === 'canvas' ? undefined : pen), set: () => true, apply: () => pen })
function fakeCanvas(): FakeCanvas {
  return {
    width: 0, height: 0, listeners: {},
    addEventListener(t, f) { (this.listeners[t] ??= []).push(f) },
    fire(t) { for (const f of this.listeners[t] ?? []) f() },
    getContext: () => pen,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 500 }),
  }
}
const g = globalThis as any
let Renderer: typeof import('../src/render/renderer').Renderer
const docListeners: Record<string, (() => void)[]> = {}
beforeAll(async () => {
  g.window = { matchMedia: () => ({ matches: false }), devicePixelRatio: 1 }
  g.document = { createElement: fakeCanvas, visibilityState: 'visible', addEventListener: (t: string, f: () => void) => (docListeners[t] ??= []).push(f) }
  Renderer = (await import('../src/render/renderer')).Renderer
})
afterAll(() => { delete g.window; delete g.document })

const game = () => new Sim(sandbox, { seed: 1, powers: [] })

describe('Playing a mission again', () => {
  it('starting the same mission again paints its ground fresh, so a wiped picture never shows as a black map', () => {
    const rend = new Renderer(fakeCanvas() as any)
    rend.setSim(game(), true)
    const first = rend.terrain as any as FakeCanvas
    first.wiped = true // what the browser does to a canvas it drops
    rend.setSim(game(), true) // Operations -> Sandbox again
    expect(rend.terrain).not.toBe(first)
    expect((rend.terrain as any).wiped).toBeUndefined()
  })
  it('the ground is painted again when the browser says it restored a wiped canvas, mid-game too', () => {
    const cv = fakeCanvas(), rend = new Renderer(cv as any)
    rend.setSim(game(), true)
    let before = rend.terrain
    cv.fire('contextrestored')
    expect(rend.terrain).not.toBe(before)
    before = rend.terrain; (rend.terrain as any as FakeCanvas).fire('contextrestored')
    expect(rend.terrain).not.toBe(before)
  })
  it('coming back to the page from another app paints the ground again', () => {
    const rend = new Renderer(fakeCanvas() as any)
    rend.setSim(game(), true)
    const before = rend.terrain
    for (const f of docListeners.visibilitychange ?? []) f()
    expect(rend.terrain).not.toBe(before)
  })
})
