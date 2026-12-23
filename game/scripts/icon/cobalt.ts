// Cobalt & Crimson's home-screen icon, drawn with the real figure code: a trooper on cobalt facing a machine on
// crimson. Both heads stay inside the middle 80% circle, so Android's round and squircle masks only trim the edges.
import { LOOK } from '../../src/data/look'
import * as F from '../../src/render/figures'

type G = CanvasRenderingContext2D
type P2 = [number, number]

const disc = (g: G, x: number, y: number, r: number, fill: string) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill() }
/** One half of the picture: its colours, then whoever stands in it. */
function half(g: G, edge: P2[], sky: string, sun: string, sunX: number, man: () => void) {
  g.save(); g.beginPath(); for (const [x, y] of edge) g.lineTo(x, y); g.closePath(); g.clip()
  g.fillStyle = sky; g.fillRect(0, 0, 512, 512); disc(g, sunX, 250, 190, sun); man(); g.restore()
}
function stand(g: G, x: number, y: number, k: number, side: 'khaki' | 'olive', by: number, unit?: string) {
  const own = side === 'khaki'
  g.translate(x, y); g.scale(own ? k : -k, k); F.setCtx(g); F.sunFrom(own ? 'right' : 'left')
  F.figure('rifleAim', 'side', false, F.dressed({ ...F.BASE_PAL[side], side }, by), false, false, null, unit)
}

function paint(size: number): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = c.height = size
  const g = c.getContext('2d')!
  g.scale(size / 512, size / 512)
  half(g, [[300, -5], [520, -5], [520, 520], [212, 520]], '#b01a30', '#e8413f', 400, () => stand(g, 408, 800, 28, 'olive', 1.35, LOOK.foes.rifle))
  half(g, [[-5, -5], [300, -5], [212, 520], [-5, 520]], '#1d5fc4', '#3f93ea', 110, () => stand(g, 50, 575, 26, 'khaki', 1.1))
  g.strokeStyle = '#fff'; g.lineWidth = 12; g.beginPath(); g.moveTo(302, -10); g.lineTo(210, 522); g.stroke()
  return c
}

const out: Record<string, string> = {}
for (const size of [512, 192, 180]) {
  const c = paint(size); out[size] = c.toDataURL('image/png')
  c.style.cssText = 'margin:8px;width:' + Math.min(size, 256) + 'px'; document.body.append(c)
}
;(window as any).ICONS = out
