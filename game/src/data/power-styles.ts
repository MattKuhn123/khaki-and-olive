// A game's own versions of the support powers. The army men game has none: its powers work the way
// src/sim/sim.ts plays them. A pack lists here the powers that do something else in its world (an EMP in
// place of napalm); src/sim/power-styles.ts plays them and src/render/power-fx.ts draws them.
// Cost, recharge and the numbers a style doesn't name still come from STATS.powers.
import type { PowerStyles } from '../sim/power-styles'

export const POWER_STYLES: PowerStyles = {}
