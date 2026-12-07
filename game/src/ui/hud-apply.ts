// Puts the HUD settings (src/data/hud.ts) on the page: sizes become CSS variables,
// on/off switches become classes on <body>. The game's own code reads the rest (radio lines, chips, labels).
import type { HudSettings } from '../data/hud'

export function applyHud(h: HudSettings, root: HTMLElement = document.body) {
  const v = (k: string, val: string | number) => root.style.setProperty(k, String(val))
  v('--radio-fs', h.radio.fontSize + 'px')
  v('--radio-fs-lap', h.radio.laptopFontSize + 'px')
  v('--sq-name', h.squads.nameSize + 'px')
  v('--sq-minw', h.squads.cardMinWidth + 'px')
  v('--sq-ch', h.squads.compactHeight + 'px')
  v('--cb-h', h.calls.buttonHeight + 'px')
  v('--cb-gap', h.calls.gap + 'px')
  v('--ico', h.calls.iconSize + 'px')
  v('--panel-w', h.laptop.panelWidth + 'px')
  v('--sq-cols', h.laptop.squadColumns)
  v('--call-cols', h.laptop.callColumns)
  v('--o-squads', h.phone.order.indexOf('squads') + 1)
  v('--o-calls', h.phone.order.indexOf('calls') + 1)
  const c = (name: string, on: boolean) => root.classList.toggle('hud-' + name, on)
  c('no-brand', !h.top.brand)
  c('no-speed', !h.top.speedButton)
  c('no-chips', !h.top.objectiveChips && !h.top.cpChip && !h.top.lostChip)
  c('no-zoom', !h.map.zoomButtons)
  c('no-all', !h.squads.allCard)
  c('no-pips', !h.squads.pips)
  c('no-act', !h.squads.activity)
  c('fb-start', h.squads.fallBack === 'start')
  c('fb-off', h.squads.fallBack === 'off')
  c('lbl-short', h.calls.label === 'short')
  c('lbl-full', h.calls.label === 'full')
  c('no-counter', !h.calls.counter)
  c('pw-row', h.calls.powersOwnRow)
}
