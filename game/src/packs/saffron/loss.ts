// SAFFRON & VIOLET's words for its own films after a lost battle; the rest is the army men game's (src/data/loss.ts).
// What happens in each: loss-acts.ts.
import { LOSS as ARMY } from '../../data/loss'

export const LOSS: typeof ARMY = {
  ...ARMY,
  names: { desert: 'The hay cart', swamp: 'One tree for a ram', alpine: 'Sir Bors goes first', urban: 'The open gate' },
  lines: {
    desert: [{ at: 5.9, from: 'Marshal', text: 'My lord, where is the camp?' }, { at: 11.7, from: 'Marshal', text: 'Never mind. We shall try again, my lord.' }],
    swamp: [{ at: 3.2, from: 'Marshal', text: 'One tree for a new ram, my lord. A clean cut.' }, { at: 11, from: 'Marshal', text: 'We shall not be short of wood.' }],
    alpine: [{ at: 1.2, from: 'Marshal', text: 'Sir Bors goes first, my lord. If it holds him, it holds.' }, { at: 12.1, from: 'Marshal', text: 'Stay where you are, Sir Bors. Please.' }],
    urban: [{ at: 0.8, from: 'Marshal', text: 'One good run at the gate, my lord, and we are in.' }, { at: 8.6, from: 'Marshal', text: 'We were in, my lord.' }],
  },
}
