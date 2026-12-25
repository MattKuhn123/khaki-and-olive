// SAFFRON & VIOLET's words for its own films after a lost battle; the rest is the army men game's (src/data/loss.ts).
// What happens in each: loss-acts.ts. A ground without a film of its own yet plays the farmland's.
import { LOSS as ARMY } from '../../data/loss'

export const LOSS: typeof ARMY = {
  ...ARMY,
  names: { desert: 'The hay cart' },
  lines: {
    desert: [{ at: 5.9, from: 'Marshal', text: 'My lord, where is the camp?' }, { at: 11.7, from: 'Marshal', text: 'Never mind. We shall try again, my lord.' }],
  },
}
