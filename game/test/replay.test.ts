// Playing a mission again. Matt won Sandbox, went back to the operations list, started it again,
// and got a black map: the ground was painted once per mission and reused, and if the browser had
// wiped that picture in the meantime (phones do, to save memory) nothing ever painted it again.
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { rangeFrostbite as frostbite, rangeSandbox as sandbox } from './test-range'
import { Sim } from '../src/sim/sim'
import { makeGuard } from '../src/ui/glitch'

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
  g.Path2D ??= class { moveTo() {} lineTo() {} quadraticCurveTo() {} closePath() {} arc() {} rect() {} } // the painted light's shapes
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
  it('abandoning one mission and starting another (Frostbite) paints the new ground fresh', () => {
    const rend = new Renderer(fakeCanvas() as any)
    rend.setSim(game(), true)
    ;(rend.terrain as any as FakeCanvas).wiped = true
    rend.setSim(game(frostbite), true) // Abandon operation -> another one
    expect((rend.terrain as any as FakeCanvas).wiped).toBeUndefined()
  })
  it('the map checks its ground about once a second and paints it again if the browser quietly wiped it', () => {
    const rend = new Renderer(fakeCanvas() as any)
    rend.setSim(game(frostbite), true)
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
  it("the fog's ready-made sight holes are made again whenever the ground is (a phone may wipe them too)", () => {
    const rend = new Renderer(fakeCanvas() as any)
    rend.setSim(game(), true)
    const hole = (rend as any).hole(40, 0.6)
    expect((rend as any).hole(40, 0.6)).toBe(hole) // kept: stamping a ready hole is the cheap part of the fog
    for (const f of docListeners.visibilitychange ?? []) f() // back from another app: the ground is repainted
    expect((rend as any).hole(40, 0.6)).not.toBe(hole)
  })
  it('a phone short on canvas memory gets the ground at half detail instead of a black map', () => {
    const rend = new Renderer(fakeCanvas() as any)
    refuseNext = 1 // the full-size picture is refused
    rend.setSim(game(), true)
    expect(rend.terrain!.width).toBe(sandbox.size.w)
    expect((rend.terrain as any as FakeCanvas).refuse).toBeUndefined()
  })
  it('if the phone drops the screen canvas itself, the map asks for it again instead of staying black', () => {
    const cv = fakeCanvas(), rend = new Renderer(cv as any)
    rend.setSim(game(), true); rend.screenDrawn = true // a frame has been drawn
    cv.wiped = true // ...but the screen reads back see-through
    rend.checkGround(1e6)
    expect(rend.screenLost).toBe(1)
  })
  it('a screen that is blank only because it was just resized is left alone', () => {
    const cv = fakeCanvas(), rend = new Renderer(cv as any)
    rend.setSim(game(), true) // resize clears the screen until the next frame
    cv.wiped = true
    rend.checkGround(1e6)
    expect(rend.screenLost).toBe(0)
  })
  it('the ring that flashes where you gave an order does not carry over into the next mission', () => {
    // Matt's second mission of a session showed "Glitch (map: ... The radius provided (-6749.11) is negative)":
    // the last order flash of mission one (given minutes in) was still remembered, and fourteen seconds
    // into mission two it looked like it lay far in the future, so its ring got a huge negative size.
    const cv = fakeCanvas(), rend = new Renderer(cv as any)
    const one = game(); rend.setSim(one, true)
    one.t = 170; rend.apply({ e: 'orderFlash', x: 300, y: 300 }, () => {})
    expect(rend.orderFlash).not.toBeNull()
    const two = game(); rend.setSim(two, true)
    expect(rend.orderFlash).toBeNull()
    two.t = 14
    // a real canvas refuses a circle with a negative size; this one does too
    const radii: number[] = []
    cv.getContext = () => new Proxy(pen, { get: (_t, k) => (k === 'arc' ? (_x: number, _y: number, r: number) => { radii.push(r); return pen } : k === 'measureText' ? () => ({ width: 10 }) : pen) })
    const r2 = new Renderer(cv as any); r2.setSim(two, true)
    r2.orderFlash = { x: 300, y: 300, t0: 170 } // even a flash left behind somehow is just skipped
    r2.pings = [{ x: 300, y: 300, t0: 170 }]
    r2.render({ squads: [], all: false } as any, null)
    expect(radii.every(r => r >= 0)).toBe(true)
  })
})

describe('Keeping the game running', () => {
  it('one part of a frame failing (music on a phone, say) never stops the others: it shows once as a note', () => {
    const said: string[] = [], ran: string[] = []
    const { part } = makeGuard(m => said.push(m))
    const quiet = console.error; console.error = () => {}
    for (let i = 0; i < 3; i++) {
      part('music', () => { throw new Error('audio went away') })
      part('map', () => ran.push('map'))
    }
    console.error = quiet
    expect(ran).toEqual(['map', 'map', 'map'])
    expect(said).toEqual(['music: audio went away'])
  })
  it('the game asks for its next frame before drawing this one, so no error can end the loop', () => {
    const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8')
    expect(main).toMatch(/function frame\(now: number\) \{\s*requestAnimationFrame\(frame\)/)
  })
})
