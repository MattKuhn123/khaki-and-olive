// How the power effects look and move (planes, drone, gunships, smoke, flames, parachutes, warning rings)
// is data in POWERS[power].visuals, tuned in the powers lab. These rules pin the defaults to the
// way the effects have always looked, and make sure every setting has words in the lab.
import { describe, expect, it } from 'vitest'
import { PART_FIELDS, VISUAL_FIELDS } from '../src/data/power-visuals-info'
import { POWERS } from '../src/data/powers'
import { drawParts } from '../src/render/parts'

/** Every field of every power's visuals, as 'machine.shadow.x' style paths (the part lists count as one). */
function paths(o: any, pre: string[] = []): string[] {
  if (o === null || typeof o !== 'object' || Array.isArray(o)) return [pre.join('.')]
  return Object.entries(o).flatMap(([k, v]) => paths(v, [...pre, k]))
}
const V = (k: keyof typeof POWERS) => POWERS[k].visuals as any

describe('Power visuals: the lab can tune every one', () => {
  it('every visuals setting has a label and a slider range in the powers lab', () => {
    const missing: string[] = []
    for (const k of Object.keys(POWERS) as (keyof typeof POWERS)[]) for (const p of paths(V(k))) if (!p.endsWith('machine.parts') && !VISUAL_FIELDS[p]) missing.push(`${k}.${p}`)
    expect(missing).toEqual([])
  })
  it('the lab names every field of a drawing part', () => {
    const used = new Set<string>()
    for (const k of Object.keys(POWERS) as (keyof typeof POWERS)[]) for (const part of V(k).machine?.parts ?? []) for (const f of Object.keys(part)) used.add(f)
    expect([...used].filter(f => !(f in PART_FIELDS))).toEqual([])
  })
})

describe('Power visuals: the defaults look as they always did', () => {
  it('planes (napalm, paratroopers, airstrike): 1.6x, a long body, a wide wing and a tail, shadow 34 across and 46 down at 25%', () => {
    for (const k of ['napalm', 'para', 'air'] as const) {
      const m = V(k).machine
      expect(m.scale).toBe(1.6); expect(m.lineWidth).toBe(1.2); expect(m.stroke).toBe('#8a7444')
      expect(m.shadow).toEqual({ x: 34, y: 46, alpha: 0.25 })
      expect(m.parts.map((p: any) => [p.s, p.x, p.y, p.w, p.h])).toEqual([['ellipse', 0, 0, 5, 20], ['rect', -26, -6, 52, 9], ['rect', -10, 14, 20, 5]])
    }
  })
  it('the UAV drone circles 70 px out at 0.8 rad/s inside a dashed ring (6 px dashes, 45% strong, 1.5 px wide)', () => {
    const v = V('uav')
    expect(v.orbit).toEqual({ radius: 70, speed: 0.8 }); expect(v.ring).toEqual({ alpha: 0.45, dash: 6, width: 1.5 })
    expect(v.machine.shadow).toEqual({ x: 16, y: 22, alpha: 0.22 }); expect(v.machine.parts).toHaveLength(2)
  })
  it('the gunships: cabin, tail boom and fin in the shadow; glass and two gun pods only on the machine; a 17 px rotor at 28 rad/s', () => {
    const v = V('heli')
    expect(v.machine.parts.filter((p: any) => !p.top)).toHaveLength(3); expect(v.machine.parts.filter((p: any) => p.top)).toHaveLength(3)
    expect(v.rotor).toEqual({ radius: 17, spin: 28, discAlpha: 0.12, bladeWidth: 1.8, hub: 1.8 }); expect(v.bob).toBe(2); expect(v.machine.shadow).toEqual({ x: 5, y: 4, alpha: 0.25 })
  })
  it('smoke: 11 puffs, blooming in over 1.2 s and fading out over 3 s', () => {
    expect(V('smoke').cloud).toEqual({ puffs: 11, near: 20, reach: 38, size: 26, sizeVar: 14, bloom: 1.2, fadeOut: 3, alpha: 0.78, mid: 0.5, drift: 0.05 })
  })
  it('napalm fires: 7 flames that die down over 2 s', () => {
    expect(V('napalm').fire).toEqual({ flames: 7, reach: 0.55, size: 0.45, wobble: 0.15, flicker: 9, coreAlpha: 0.9, flameAlpha: 0.75, fadeOut: 2, turn: 0.7 })
  })
  it('parachutes (supply, paratroopers): drop 90 px, a 10 px canopy, 3.4 px load', () => {
    for (const k of ['supply', 'para'] as const) expect(V(k).chute).toEqual({ height: 90, sway: 3, grow: 0.8, canopy: 10, cord: 12, load: 3.4, shadow: 0.35 })
  })
  it('the warning ring closes in over the last 1.6 s from 48 px (artillery and airstrike)', () => {
    for (const k of ['arty', 'air'] as const) expect(V(k).warn).toEqual({ lead: 1.6, radius: 48, shrink: 0.6, width: 2 })
  })
})

describe('Power visuals: drawing parts', () => {
  const rec = () => { const calls: string[] = []; const ctx: any = new Proxy({}, { get: (_t, n) => (n === 'fillStyle' || n === 'strokeStyle') ? undefined : (...a: unknown[]) => { calls.push(String(n)); void a }, set: () => true }); return { ctx, calls } }
  it('the shadow skips parts marked top, and outlines only parts marked line', () => {
    const parts = [{ s: 'ellipse', x: 0, y: 0, w: 1, h: 1, line: true }, { s: 'rect', x: 0, y: 0, w: 1, h: 1, top: true }] as const
    const body = rec(); drawParts(body.ctx, [...parts], 1, { fill: '#fff', stroke: '#000' })
    expect(body.calls.filter(c => c === 'fill')).toHaveLength(2); expect(body.calls.filter(c => c === 'stroke')).toHaveLength(1)
    const shadow = rec(); drawParts(shadow.ctx, [...parts], 1, { fill: '#fff', stroke: '#000', shadow: '#111' })
    expect(shadow.calls.filter(c => c === 'fill')).toHaveLength(1); expect(shadow.calls.filter(c => c === 'stroke')).toHaveLength(0)
  })
})
