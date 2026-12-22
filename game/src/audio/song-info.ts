// What a BeepBox song is made of, read straight from its link: how long it is, how long the
// part that repeats is, and what each channel is. The music lab shows this next to every song, and
// checks a pasted link against it. `bb` is the BeepBox synth (loadBeepbox() in the game and the lab).

import type { LayerName, Layers } from '../data/songs'

/** A loop shorter than this many seconds gets a "short loop" flag: over a 5 to 10 minute mission it repeats too often. */
export const SHORT_LOOP_SECONDS = 60

export interface SongInfo {
  /** one entry per channel, in BeepBox's order: drum channels come after the pitch channels */
  channels: { drum: boolean }[]
  bars: number
  /** seconds in the whole song, intro included */
  seconds: number
  /** the part that repeats forever, in bars and seconds (the whole song when it has no intro) */
  loopBars: number
  loopSeconds: number
  /** bars played once before the loop starts */
  introBars: number
}

/** Reads a song from the part of a BeepBox link after the #. Throws a plain sentence when it isn't one. */
export function songInfo(bb: any, hash: string): SongInfo {
  const text = hash.trim()
  if (!text) throw new Error('Paste a BeepBox link first.')
  let song: any
  try { song = new bb.Song(text) } catch (_) { throw new Error("That isn't a BeepBox song link.") }
  if (!(song.barCount > 0) || !(song.channels?.length > 0) || !(song.tempo > 0)) throw new Error("That isn't a BeepBox song link.")
  const perBar = (song.beatsPerBar * 60) / song.tempo
  const channels = song.channels.map((_: unknown, i: number) => ({ drum: i >= song.pitchChannelCount }))
  return { channels, bars: song.barCount, seconds: song.barCount * perBar, loopBars: song.loopLength, loopSeconds: song.loopLength * perBar, introBars: song.loopStart }
}

/** Which layer each channel belongs to after a song's link is replaced by another one. Notes keep their tags in
 *  order and so do drums, counted apart: BeepBox puts drums last, so a new notes channel moves every drum along.
 *  Channels the old song didn't have play always. If nothing would be left to hear, everything plays always. */
export function carryLayers(layers: Layers, was: { drum: boolean }[], now: { drum: boolean }[]): Layers {
  const out: Layers = { base: [], calm: [], combat: [] }
  for (const drum of [false, true]) {
    const old = was.flatMap((c, i) => c.drum === drum ? [i] : [])
    now.flatMap((c, i) => c.drum === drum ? [i] : []).forEach((ch, n) => {
      const layer = n < old.length ? LAYER_NAMES.find(l => layers[l].includes(old[n])) : 'base'
      if (layer) out[layer].push(ch)
    })
  }
  if (!LAYER_NAMES.some(l => out[l].length)) out.base = now.map((_, i) => i)
  return out
}
const LAYER_NAMES: LayerName[] = ['base', 'calm', 'combat']

/** Where BeepBox lives. A song's link is this plus its text, unchanged. */
export const BEEPBOX_URL = 'https://www.beepbox.co/#'
/** The link that opens this song in BeepBox, exactly as it was pasted in (layer tags are kept apart, never in the song text). */
export const beepboxLink = (hash: string) => BEEPBOX_URL + hash.trim()

/** The song text from whatever was pasted: a whole link, or just the part after the #. */
export function hashOf(pasted: string): string {
  const t = pasted.trim()
  const i = t.indexOf('#')
  return (i >= 0 ? t.slice(i + 1) : t).trim()
}

/** 2:05 style */
export const clock = (s: number) => { const r = Math.round(s); return `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}` }
