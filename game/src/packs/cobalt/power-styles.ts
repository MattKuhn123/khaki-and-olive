// COBALT & CRIMSON's own kinds of support power (what each one does: src/sim/power-styles.ts).
// Numbers the powers lab tunes are read from STATS.powers, so its sliders work here too.
import type { PowerStyles } from '../../sim/power-styles'
import { STATS } from './stats'

const E = STATS.powers.napalm, T = STATS.powers.heli
export const POWER_STYLES: PowerStyles = {
  uav: { as: 'scan', open: 1.4 },
  smoke: { as: 'dome' },
  supply: { as: 'pod' },
  arty: { as: 'beams', width: 9 },
  air: { as: 'sweep', delay: 1, speed: 130, width: 34, damage: 1000, vsArmor: 0.75 },
  napalm: { as: 'emp', delay: 0.9, get radius() { return E.radius }, get freeze() { return E.burn }, get freezeArmor() { return E.burn } },
  para: { as: 'pods', crush: 34, damage: 160 },
  heli: { as: 'turret', get fall() { return T.fall }, get duration() { return T.duration }, get range() { return T.radius }, get rate() { return T.rate }, get accuracy() { return T.accuracy }, get damage() { return T.damage }, get vsArmor() { return T.vsArmor }, get pin() { return T.pin } },
}
