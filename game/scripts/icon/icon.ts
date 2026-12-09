// The home-screen icon, drawn with the real figure code so it matches the game.
// One khaki rifleman, kneeling and firing, on a full-bleed square. The figure stays
// inside the middle 80% circle so Android's round and squircle masks never cut him.
import * as F from '../../src/render/figures'

type Variant = 'olive' | 'dusk'

function paint(size: number, v: Variant, maskable: boolean): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = c.height = size
  const g = c.getContext('2d')!, s = size / 512
  if (v === 'olive') {
    const bg = g.createRadialGradient(256 * s, 220 * s, 40 * s, 256 * s, 256 * s, 380 * s)
    bg.addColorStop(0, '#5d6a34'); bg.addColorStop(1, '#2f3619')
    g.fillStyle = bg; g.fillRect(0, 0, size, size)
  } else {
    const bg = g.createLinearGradient(0, 0, 0, size)
    bg.addColorStop(0, '#2a2338'); bg.addColorStop(0.45, '#a8553a'); bg.addColorStop(0.62, '#e0a35a'); bg.addColorStop(0.63, '#a77a46'); bg.addColorStop(1, '#6e4c28')
    g.fillStyle = bg; g.fillRect(0, 0, size, size)
  }
  // a rounded-off frame only for the plain (non-maskable) icon; maskable ones get cut by the phone
  if (!maskable) {
    g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 10 * s; g.strokeRect(5 * s, 5 * s, size - 10 * s, size - 10 * s)
  }
  // ground shadow
  g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(216 * s, 338 * s, 150 * s, 22 * s, 0, 0, Math.PI * 2); g.fill()
  const k = 13.5 * s
  g.save(); g.translate(202 * s, 338 * s); g.scale(k, k)
  F.setCtx(g)
  F.figure('rifleAim', 'side', false, F.BASE_PAL.khaki)
  g.restore()
  return c
}

const out: Record<string, string> = {}
const add = (name: string, size: number, v: Variant, mask: boolean) => {
  const c = paint(size, v, mask); out[name] = c.toDataURL('image/png')
  c.style.cssText = 'margin:8px;width:' + Math.min(size, 256) + 'px'; document.body.append(c)
}
for (const v of ['olive', 'dusk'] as Variant[]) {
  add(`${v}-512`, 512, v, true)
  add(`${v}-192`, 192, v, true)
  add(`${v}-180`, 180, v, false)
}
;(window as any).ICONS = out
