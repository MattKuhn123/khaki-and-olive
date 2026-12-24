// COBALT & CRIMSON's words for its own films after a lost battle; the rest is the army men game's (src/data/loss.ts).
// What happens in each: loss-acts.ts.
import { LOSS as ARMY } from '../../data/loss'

const again = (at: number) => ({ at, from: 'HQ', text: 'Never mind. Regroup and hit them again!' })
export const LOSS: typeof ARMY = {
  ...ARMY,
  names: { desert: 'The drop ship', alpine: 'The heater', swamp: 'The clearing', urban: 'The new shield' },
  lines: {
    desert: [{ at: 9.3, from: 'HQ', text: 'Lieutenant, this is HQ. Did your ship land all right?' }, again(12.3)],
    alpine: [{ at: 9.4, from: 'HQ', text: 'Lieutenant, this is HQ. Are you all keeping warm?' }, again(12.3)],
    swamp: [{ at: 8.8, from: 'HQ', text: 'Lieutenant, this is HQ. Remember, do not eat anything!' }, again(12.3)],
    urban: [{ at: 8.9, from: 'HQ', text: 'Lieutenant, this is HQ. How is the new shield?' }, again(12.4)],
  },
}
