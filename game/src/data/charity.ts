// The charity tab on the Operations screen: a short paragraph and one button that opens a
// donation site in a new browser tab. Tune it in the charity lab (/charity/) and press Send to game.
// Until `url` holds a full https:// link the button stays hidden, so the tab never shows a dead button.

export const CHARITY = {
  show: true,          // false hides the whole tab
  tab: 'Give',         // the tab's name (short: eight tabs share one phone row)
  icon: '♥',           // the tab's symbol, above the name on a phone
  title: 'Thank you for playing!',  // the heading on the panel
  // The paragraph. A blank line starts a new paragraph.
  text: 'I created this game entirely by vibe coding with AI. My employer pays for my AI subscription fee. If you enjoyed playing this game, pay it forward by donating to the charitable cause my employer sponsors.',
  button: 'Go',    // the button's words
  url: 'https://www.payitforwardcincinnati.org/social-impact-fund',             // the donation site, starting https:// (empty = no button)
}

export type CharitySettings = typeof CHARITY
export const charityDefaults = (): CharitySettings => JSON.parse(JSON.stringify(CHARITY))
/** Only a full https:// address makes a button: anything else (empty, typo, other schemes) shows none. */
export function charityLink(url: string): string | null {
  const u = url.trim()
  if (!/^https:\/\/[^\s/]+\.[^\s]+$/i.test(u)) return null
  try { return new URL(u).protocol === 'https:' ? u : null } catch (_) { return null }
}
