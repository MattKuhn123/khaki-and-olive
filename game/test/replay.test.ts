// Playing a mission again. Matt won Sandbox, went back to the operations list, started it again,
// and got a black map: the ground was painted once per mission and reused, and if the browser had
// wiped that picture in the meantime (phones do, to save memory) nothing ever painted it again.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { sandbox } from '../src/missions/sandbox'
import { bootcamp } from '../src/missions/bootcamp'
import { Sim } from '../src/sim/sim'

// Node has no canvas: a stand-in that remembers its listeners and swallows every drawing call.
type FakeCanvas = { width: number; height: number; wiped?: boolean; refuse?: boolean; listeners: Record<string, (() => void)[]>; addEventListener(t: string, f: () => void): void; fire(t: string): void; getContext(): any; getBoundingClientRect(): any }
const pen: any = new Proxy(() => pen, { get: (_t, k) => (k === 'canvas' ? undefined : pen), set: () => true, apply: () => pen })
function fakeCanvas(): FakeCanvas {
  return {
    width: 0, height: 0, listeners: {},
    addEventListener(t, f) { (this.listeners[t] ??= []).push(f) },
    fire(t) { for (const f of this.listeners[t] ?? []) f() },
    // a wiped canvas reads back see-through; a refused one (no memory left) gives no pen at all
    getContext() { const c = this; return c.refuse ? null : new Proxy(pen, { get: (t, k) => (k === 'getImageData' ? () => ({ data: [0, 0, 0, c.wiped ? 0 : 255] }) : pen) }) },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 500 }),
  }
}
let refuseNext = 0 // how many new canvases the "phone" refuses to give a pen to
const g = globalThis as any
let Renderer: typeof import('../src/render/renderer').Renderer
const docListeners: Record<string, (() => void)[]> = {}
beforeAll(async () => {
  g.window = { matchMedia: () => ({ matches: false }), devicePixelRatio: 1 }
  g.document = { createElement: () => { const c = fakeCanvas(); if (refuseNext > 0) { refuseNext--; c.refuse = true } return c }, visibilityState: 'visible', addEventListener: (t: string, f: () => void) => (docListeners[t] ??= []).push(f) }
  Renderer = (await import('../src/render/renderer')).Renderer
})
afterAll(() => { delete g.window; delete g.document })

const game = (m = sandbox) => new Sim(m, { seed: 1, powers: [] })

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
  it('abandoning one mission and starting another (Boot camp too) paints the new ground fresh', () => {
    const rend = new Renderer(fakeCanvas() as any)
    rend.setSim(game(), true)
    ;(rend.terrain as any as FakeCanvas).wiped = true
    rend.setSim(game(bootcamp), true) // Abandon operation -> Boot camp
    expect((rend.terrain as any as FakeCanvas).wiped).toBeUndefined()
  })
  it('the map checks its ground about once a second and paints it again if the browser quietly wiped it', () => {
    const rend = new Renderer(fakeCanvas() as any)
    rend.setSim(game(bootcamp), true)
    expect(rend.checkGround(0)).toBe(false) // all there: nothing to do
    ;(rend.terrain as any as FakeCanvas).wiped = true
    expect(rend.checkGround(500)).toBe(false) // not yet: once a second is plenty
    expect(rend.checkGround(1000)).toBe(true)
    expect((rend.terrain as any as FakeCanvas).wiped).toBeUndefined()
  })
  it('it also notices when the screen-sized copy of the ground was wiped, not just the full map picture', () => {
    const rend = new Renderer(fakeCanvas() as any)
    rend.setSim(game(), true)
    const ground = (rend as any).layer('ground', '', () => {}) // the copy the screen draws from
    ground.cv.wiped = true
    expect(rend.checkGround(1e6)).toBe(true)
  })
  it('a phone short on canvas memory gets the ground at half detail instead of a black map', () => {
    const rend = new Renderer(fakeCanvas() as any)
    refuseNext = 1 // the full-size picture is refused
    rend.setSim(game(), true)
    expect(rend.terrain!.width).toBe(sandbox.size.w)
    expect((rend.terrain as any as FakeCanvas).refuse).toBeUndefined()
  })
})
