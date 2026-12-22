// The home-screen icon, drawn with the real figure code so it matches the game: one khaki rifleman close up, in light
// and shade with his gear colours, against a low sun. Helmet, face and arms stay inside the middle 80% circle, so
// Android's round and squircle masks only trim his rifle and feet.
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
  g.fillStyle = '#e07a41'; g.fillRect(0, 0, 512, 512)
  disc(g, 300, 236, 226, '#f0a052'); disc(g, 300, 236, 170, '#ffd680')
  ground(g, 404, 12, '#93463e', '#f0a25a')
  g.translate(178, 524); g.scale(27, 27)
  F.setCtx(g); F.sunFrom('right')
  // a little brighter than in battle, so he reads at thumbnail size
  F.figure('rifleAim', 'side', false, F.dressed({ ...F.BASE_PAL.khaki, side: 'khaki' }, 1.25))
  return c
}

const out: Record<string, string> = {}
for (const size of [512, 192, 180]) {
  const c = paint(size); out[size] = c.toDataURL('image/png')
  c.style.cssText = 'margin:8px;width:' + Math.min(size, 256) + 'px'; document.body.append(c)
}
;(window as any).ICONS = out
