// The charity tab on the Operations screen: a short paragraph and one button that opens a
// donation site in a new browser tab. Tune it in the charity lab (/charity/) and press Send to game.
// Until `url` holds a full https:// link the button stays hidden, so the tab never shows a dead button.

export const CHARITY = {
  show: true,          // false hides the whole tab
  tab: 'Give',         // the tab's name (short: eight tabs share one phone row)
  icon: '♥',           // the tab's symbol, above the name on a phone
  title: 'Give back',  // the heading on the panel
  // The paragraph. A blank line starts a new paragraph.
  text: 'We are picking a cause to support. When it is chosen, this is where you can help it.\n\nThanks for playing.',
  button: 'Donate',    // the button's words
  url: '',             // the donation site, starting https:// (empty = no button)
}

export type CharitySettings = typeof CHARITY
export const charityDefaults = (): CharitySettings => JSON.parse(JSON.stringify(CHARITY))
/** Only a full https:// address makes a button: anything else (empty, typo, other schemes) shows none. */
export function charityLink(url: string): string | null {
  const u = url.trim()
  if (!/^https:\/\/[^\s/]+\.[^\s]+$/i.test(u)) return null
  try { return new URL(u).protocol === 'https:' ? u : null } catch (_) { return null }
}
