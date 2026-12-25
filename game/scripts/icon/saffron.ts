// Saffron & Violet's home-screen icon, drawn with the real figure code: a saffron man-at-arms close up against a violet
// evening, the red sun of his banner behind him. His helmet stays inside the middle 80% circle, so Android's masks only trim his feet.
import * as F from '../../src/render/figures'
import { KNIGHTS } from '../../src/render/knights'

type G = CanvasRenderingContext2D
const disc = (g: G, x: number, y: number, r: number, fill: string) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill() }

function paint(size: number): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = c.height = size
  const g = c.getContext('2d')!
  g.scale(size / 512, size / 512)
  g.fillStyle = '#4c2379'; g.fillRect(0, 0, 512, 512)
  disc(g, 256, 236, 236, '#6d34a8'); disc(g, 256, 236, 178, '#ffc23d'); disc(g, 256, 236, 148, '#ffdc80')
  g.fillStyle = '#6c7a30'; g.beginPath(); g.moveTo(0, 430); g.quadraticCurveTo(256, 390, 512, 430); g.lineTo(512, 512); g.lineTo(0, 512); g.closePath(); g.fill()
  g.translate(250, 486); g.scale(15.4, 15.4)
  F.setCtx(g); F.sunFrom('left')
  const P = F.dressed({ ...F.BASE_PAL.khaki, side: 'khaki' }, 1.1)
  F.inSun(P, () => KNIGHTS.sword!.body(P, 'side', 'ready', false))
  return c
}

const out: Record<string, string> = {}
for (const size of [512, 192, 180]) {
  const c = paint(size); out[size] = c.toDataURL('image/png')
  c.style.cssText = 'margin:8px;width:' + Math.min(size, 256) + 'px'; document.body.append(c)
}
;(window as any).ICONS = out
