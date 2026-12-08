// How long a garbled radio line lasts. Pure numbers, no sound, so the rulebook can check it.
import { RADIO } from '../data/sounds'

type RadioTiming = Pick<typeof RADIO, 'syllable' | 'urgent' | 'perWord' | 'fewest' | 'most' | 'longest' | 'pauseChance' | 'pause'>

/** The plan for one radio line: how many syllables, how long each one is, and about how long it all takes. */
export function radioLength(text: string, R: RadioTiming = RADIO) {
  const urgent = /!/.test(text), words = text.trim().split(/\s+/).filter(Boolean).length
  const rate = urgent ? R.urgent : R.syllable
  const stretch = 1 + R.pauseChance * (R.pause - 1) // pauses make the average syllable a bit longer
  const wanted = Math.min(R.most, Math.max(R.fewest, Math.round(words * R.perWord)))
  const fits = Math.max(1, Math.floor(R.longest / (rate * stretch) + 1e-9)) // slow talkers say less, so the line never runs long
  const syl = Math.max(1, Math.min(wanted, fits))
  return { syl, rate, urgent, seconds: syl * rate * stretch }
}
