// Which pack this page was built for (packs.ts): '' for the army men game, else e.g. 'scifi',
// served at /<pack>/play/, /<pack>/maps/ ... Every page imports this FIRST, before anything reads
// a save: in a pack, every save key starting 'kao' gets the pack's name in front, so each pack
// keeps its own progress, settings and lab work even though all packs share one web address.
declare const __PACK__: string | undefined
declare const __PACKS__: string[] | undefined
declare const __GAMES__: Game[] | undefined

/** A version of the game: its pack ('' = the army men game) and the name on its title screen. */
export interface Game { pack: string; name: string }

/** This page's pack ('' = the army men game). */
export const PACK: string = typeof __PACK__ !== 'undefined' ? __PACK__ : ''
/** Every pack there was when the page was built. */
export const PACKS: string[] = typeof __PACKS__ !== 'undefined' ? __PACKS__ : []

/** Every version of the game for the Games list: its page and icon as reached from this one's /play/ page, and whether it is this one. */
export function gameList(games: Game[] = typeof __GAMES__ !== 'undefined' ? __GAMES__ : [], pack = PACK): { name: string; href: string; icon: string; here: boolean }[] {
  const root = pack ? '../../' : '../'
  return games.map(g => { const href = `${root}${g.pack ? g.pack + '/' : ''}play/`; return { name: g.name, href, icon: href + 'icon-192.png', here: g.pack === pack } })
}

/** A pack's name: lower-case letters and digits, starting with a letter (it becomes part of the address). */
export const PACK_NAME = /^[a-z][a-z0-9]{1,19}$/

/** The key a save is kept under in a pack. */
export function packKey(key: string, pack = PACK): string { return pack && key.startsWith('kao') ? `kao@${pack}:${key}` : key }

/** The other way round, for listing saves: the key as the game knows it, or null for a save that belongs to another pack or the army men game. */
export function ownKey(raw: string | null, pack = PACK): string | null {
  if (raw === null || !pack || !raw.startsWith('kao')) return raw
  const mine = `kao@${pack}:`
  return raw.startsWith(mine) ? raw.slice(mine.length) : null
}

/** Makes a storage read, write, remove and list only this pack's saves. */
export function keepApart(S: Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key'>, pack: string) {
  const get = S.getItem, set = S.setItem, del = S.removeItem, key = S.key
  S.getItem = function (k: string) { return get.call(this, packKey(String(k), pack)) }
  S.setItem = function (k: string, v: string) { set.call(this, packKey(String(k), pack), v) }
  S.removeItem = function (k: string) { del.call(this, packKey(String(k), pack)) }
  S.key = function (i: number) { return ownKey(key.call(this, i), pack) }
}

if (PACK && typeof Storage !== 'undefined') keepApart(Storage.prototype, PACK)
