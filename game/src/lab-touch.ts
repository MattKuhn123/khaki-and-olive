// Phones: a swipe that starts on a slider scrolls the page and leaves the slider alone.
// A slider only changes when the finger moves sideways first; a tap or an up/down swipe
// puts its value back (Matt kept nudging sliders while scrolling the labs).
export function guardSliders() {
  let s: { el: HTMLInputElement; v: string; x: number; y: number; side: boolean | null } | null = null
  const restore = () => {
    if (!s || s.el.value === s.v) return
    s.el.value = s.v
    s.el.dispatchEvent(new Event('input', { bubbles: true })); s.el.dispatchEvent(new Event('change', { bubbles: true }))
  }
  const end = () => { if (s && !s.side) restore(); s = null }
  document.addEventListener('touchstart', e => {
    const el = e.target
    s = el instanceof HTMLInputElement && el.type === 'range' && e.touches.length === 1 ? { el, v: el.value, x: e.touches[0].clientX, y: e.touches[0].clientY, side: null } : null
  }, { capture: true, passive: true })
  document.addEventListener('touchmove', e => {
    if (!s) return
    const dx = Math.abs(e.touches[0].clientX - s.x), dy = Math.abs(e.touches[0].clientY - s.y)
    if (s.side === null && Math.max(dx, dy) > 8) s.side = dx > dy
    if (!s.side) restore()
  }, { capture: true, passive: true })
  // the slider may jump on touch before we know which way the finger goes
  document.addEventListener('input', e => { if (s && e.target === s.el && !s.side) setTimeout(() => { if (s && !s.side) restore() }) }, true)
  document.addEventListener('touchend', end, { capture: true, passive: true })
  document.addEventListener('touchcancel', end, { capture: true, passive: true })
}
