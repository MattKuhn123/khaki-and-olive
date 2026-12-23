// Cobalt & Crimson's home-screen icon, drawn with the real figure code: one trooper close up in a cobalt sky, a crimson
// planet behind him. Helmet and visor stay inside the middle 80% circle, so Android's round and squircle masks only trim
// his rifle, pack and feet.
import * as F from '../../src/render/figures'

type G = CanvasRenderingContext2D

const disc = (g: G, x: number, y: number, r: number, fill: string) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill() }
/** The ground across the bottom: a wavy, sunlit top edge. */
function ground(g: G, y: number, high: number, fill: string, edge: string) {
  const top = () => { g.beginPath(); g.moveTo(-10, y); for (let x = -10; x <= 522; x += 6) g.lineTo(x, y - Math.sin(x / 95 + 1.2) * high - Math.sin(x / 41 + 2.4) * high * 0.3) }
  top(); g.lineTo(522, 522); g.lineTo(-10, 522); g.closePath(); g.fillStyle = fill; g.fill()
  top(); g.strokeStyle = edge; g.lineWidth = 5; g.stroke()
}

function paint(size: number): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = c.height = size
  const g = c.getContext('2d')!
  g.scale(size / 512, size / 512)
  g.fillStyle = '#12336e'; g.fillRect(0, 0, 512, 512)
  for (const [x, y, r] of [[60, 60, 4], [120, 130, 3], [40, 220, 3], [230, 40, 3], [470, 380, 3]]) disc(g, x, y, r, '#a9d8ff')
  disc(g, 320, 230, 226, '#1f58ad'); disc(g, 320, 230, 176, '#d8273a')
  g.save(); g.beginPath(); g.arc(320, 230, 176, 0, Math.PI * 2); g.clip(); disc(g, 360, 190, 170, '#f04a4a'); g.restore()
  ground(g, 410, 12, '#7c2740', '#ff8a6a')
  g.translate(178, 524); g.scale(27, 27)
  F.setCtx(g); F.sunFrom('right')
  F.figure('rifleAim', 'side', false, F.dressed({ ...F.BASE_PAL.khaki, side: 'khaki' }, 1.1))
  return c
}

const out: Record<string, string> = {}
for (const size of [512, 192, 180]) {
  const c = paint(size); out[size] = c.toDataURL('image/png')
  c.style.cssText = 'margin:8px;width:' + Math.min(size, 256) + 'px'; document.body.append(c)
}
;(window as any).ICONS = out
