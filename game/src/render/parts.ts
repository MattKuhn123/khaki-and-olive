import type { MachinePart } from '../data/powers'
import { rr } from './terrain'

/** Draws a machine's parts (plane, drone, gunship) around the origin. Shadow: every part not marked top, in one flat colour. */
export function drawParts(ctx: CanvasRenderingContext2D, parts: MachinePart[], k: number, o: { fill: string; stroke: string; shadow?: string }) {
  for (const p of parts) {
    if (o.shadow && p.top) continue
    ctx.fillStyle = o.shadow ?? p.col ?? o.fill
    if (p.s === 'ellipse') { ctx.beginPath(); ctx.ellipse(p.x * k, p.y * k, p.w * k, p.h * k, 0, 0, 7) } else rr(ctx, p.x * k, p.y * k, p.w * k, p.h * k, p.r ?? 0)
    ctx.fill(); if (p.line && !o.shadow) { ctx.strokeStyle = o.stroke; ctx.stroke() }
  }
}
