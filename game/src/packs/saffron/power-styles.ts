// SAFFRON & VIOLET's own kinds of support power (what each one does: src/sim/power-styles.ts). Smoke plays the usual way.
// Numbers the powers lab tunes are read from STATS.powers.
import type { PowerStyles } from '../../sim/power-styles'

export const POWER_STYLES: PowerStyles = {
  supply: { as: 'wagon' },
  arty: { as: 'volley' },
  air: { as: 'stones', delay: 2.4, gap: 0.7, flight: 1.5 },
  napalm: { as: 'pitch', delay: 1.8, gap: 0.25, flight: 1.4 },
}
