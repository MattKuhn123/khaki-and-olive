# Khaki and Olive

A casual real-time strategy game about toy army men, played in the browser. Command khaki squads against waves of olive plastic soldiers across the desert and the alpine passes. Works on phones and desktop.

**Start page:** https://mattkuhn123.github.io/khaki-and-olive/ (Play, every lab, and the old prototype)

**Play:** https://mattkuhn123.github.io/khaki-and-olive/play/

**Playtest (every mission open, campaign progress untouched):** https://mattkuhn123.github.io/khaki-and-olive/play/?playtest

**First prototype:** https://mattkuhn123.github.io/khaki-and-olive/prototype/

## How to play

- Tap a squad card (or "All") to pick squads.
- Hold on a map sector (right-click on a laptop), then choose Attack or Defend. Hold on your tank or truck to escort it. Fall back is the ↩ button.
- Call in fresh riflemen and specials (MG, bazooka, tank, flamer) from the icon row.
- Tap a power, then tap the map. Press and drag to aim airstrikes and napalm, or to spread artillery. When a squad pops a flare, its power's button flashes: tap it twice to answer.
- Pick a loadout of powers before each mission and earn medals on the report card.

## About

The first playable prototype is a single self-contained `prototype/index.html` with canvas graphics, Web Audio sound effects and an original soundtrack composed in BeepBox.

Music playback uses the [BeepBox](https://github.com/johnnesky/beepbox) synth by John Nesky, included under the MIT license (notice kept in `prototype/index.html`).

## The rebuild (`game/`)

The rebuild is a TypeScript project in `game/`. Its build writes one self-contained page to `play/index.html`, plus one page per lab (`units/`, `battle/`, `maps/`, `campaign/`, `powers/`, `hud/`, `sfx/`). The list of pages lives in [`game/src/data/pages.ts`](game/src/data/pages.ts): it feeds the bar along the top of every lab, and a test checks the start page (`index.html` at the root) links them all.

- **Balance numbers:** every damage, health, speed, cooldown and cost lives in [`game/src/data/stats.ts`](game/src/data/stats.ts).
- **Rulebook:** [`game/RULEBOOK.md`](game/RULEBOOK.md) lists how the game works, one tested rule per line. Regenerate with `npm run rulebook`.
- **HUD layout:** sizes and switches for the controls around the map live in [`game/src/data/hud.ts`](game/src/data/hud.ts). Tune them live in the HUD lab at https://mattkuhn123.github.io/khaki-and-olive/hud/ and paste its Copy settings to Claude.
- **Support powers:** numbers live in `stats.ts`; names, words, colours, sounds and HUD icons in [`game/src/data/powers.ts`](game/src/data/powers.ts). Tune all of them live in the Powers lab at https://mattkuhn123.github.io/khaki-and-olive/powers/ and paste its Copy settings to Claude.
- **Mission maps and olive plans:** where objectives, cover, sector lines and olive squads sit, and the wave tables, live in [`game/src/data/maps.ts`](game/src/data/maps.ts). Move them and edit the waves in the Map lab at https://mattkuhn123.github.io/khaki-and-olive/maps/, watch the bot play your version, run a bot report against the game's own, or play it yourself, then paste its Copy settings to Claude. The Map lab also makes new maps (missions 3 on, `MAPS.custom`): paint roads and streets, rivers with fords and bridges, marsh, lakes and town ground, drop buildings men can go into, and pick a goal (take & hold, escort a convoy, destroy targets, survive) and the briefing. Their rules are in [`game/src/missions/custom.ts`](game/src/missions/custom.ts).
- **Balance report:** [`game/balance-report.md`](game/balance-report.md) comes from bots playing whole missions and unit duels. Regenerate with `npm run balance`.

```sh
cd game
npm install
npm run dev        # play locally
npm test           # rules tests
npm run build      # writes ../play/index.html
```
