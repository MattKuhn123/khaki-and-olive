# Khaki and Olive

A casual real-time strategy game about toy army men, played in the browser on a phone or a laptop. Khaki squads fight waves of the enemy across desert, alpine, swamp and town maps.

- **Start page:** https://mattkuhn123.github.io/khaki-and-olive/ (Play, every lab, the dev log, the old prototype)
- **Play:** https://mattkuhn123.github.io/khaki-and-olive/play/
- **Playtest** (every mission open, campaign progress untouched): https://mattkuhn123.github.io/khaki-and-olive/play/?playtest

This README is for whoever works on the game: designers tuning it in the labs, and developers changing the code. The game itself explains its controls in the Manual on the Operations screen.

## Contents

- [How a change reaches the game](#how-a-change-reaches-the-game)
- [Send to game](#send-to-game)
- [Copy settings](#copy-settings)
- [The labs](#the-labs)
- [Packs (sci-fi, medieval and other versions)](#packs)
- [Balance badges and the balance report](#balance-badges-and-the-balance-report)
- [Working on the code](#working-on-the-code)
- [Tests and the rulebook](#tests-and-the-rulebook)
- [Deploying](#deploying)
- [Handy addresses](#handy-addresses)
- [Troubleshooting](#troubleshooting)

## How a change reaches the game

Almost everything you can see or tune in the game is data: plain files in [`game/src/data/`](game/src/data/) (numbers, words, colours, maps, songs). Each lab edits one or more of those files, live, using the game's real code, so what you see in a lab is what ships.

There are two ways out of a lab:

| You changed... | Use | What happens |
|---|---|---|
| Anything the lab's controls can set | **Send to game** | A GitHub issue opens with your changes; an Action writes them into the data files, runs the tests, rebuilds the pages and, if the tests pass, merges them. The change is live a few minutes later. |
| Something the lab can show but not save, or an idea that needs new code | **Copy settings** | A readable list of your changes goes to the clipboard, to hand to a developer along with what you want. |

Lab changes are kept in your browser (local storage) until you send them, so you can close a lab and come back. **Reset** in a lab throws your changes away and goes back to what the game has now.

## Send to game

Every lab has a **Send to game** button. Use it whenever you're happy with a change.

1. Press **Send to game**. A GitHub issue titled "Lab settings: ..." opens in a new tab with your changes already filled in.
2. Press **Submit new issue**. You must be signed in to GitHub as the repository owner; issues from anyone else are ignored.
3. Within a few minutes the **Lab settings to the game** Action ([`.github/workflows/lab-settings.yml`](.github/workflows/lab-settings.yml)) writes the changes into the data files, runs the rulebook tests, rebuilds every page and, if the tests pass, merges the changes. The issue gets a comment with a table of every change and the pull request they went in with.
4. GitHub Pages serves the new version a minute or two later.

Good to know:

- **Each send carries all of that lab's changes**, not just the latest tweak. A newer send from the same lab replaces the older one, so keep tuning and send again as often as you like.
- **To undo a send**, open its pull request (the issue links it) and press **Revert**.
- **You can keep a lab open and send again.** The send says which version of the game the page was built from, and the Action merges your changes into today's version. If both changed the same lines, the lab's version wins.
- **The maps lab keeps only the missions you touched**; the rest are always the game's own. If the game's version of a mission you touched has changed since, the lab says so in orange before you send.
- **Big changes** (a whole new map, say) are packed small to fit in the link. If they still don't fit, the lab puts them on your clipboard and says so: paste them into the issue before you press Submit, and don't press Copy settings in between, or you'll paste the wrong text. If you submitted before pasting, edit the issue, paste, and save: it runs again.
- **If the tests fail**, the issue says so and shows the failing rules. The game is unchanged and the pull request stays open; later sends add to it. Usually a change broke a rule on purpose (see [Tests and the rulebook](#tests-and-the-rulebook)); a developer then fixes the test or the change.
- **If the game changed while the send was running**, it isn't merged and the issue says to send again.
- **If no pull request appears**, the changes may be waiting on the `lab-settings` branch. Open a pull request from `lab-settings` into `main` yourself. The Action can only open pull requests when the repository setting *Allow GitHub Actions to create and approve pull requests* is on (Settings, Actions, General); if it's off, the issue gets an "Open the pull request" link instead.
- The writer only touches files under `game/src/data/`, `game/src/missions/` and `game/src/packs/`, and keeps their comments and layout. You can run it by hand: `cd game && npx tsx scripts/apply-lab.ts summary.md issue-body.md`.

## Copy settings

**Copy settings** puts a readable list of the lab's changes (everything that differs from the game) on your clipboard. If the browser blocks the clipboard, the text appears in a box below the button to copy by hand.

Use it when Send to game isn't enough:

- **The change needs new code**, not just new numbers. For example a new kind of power, a new mission rule, or a slider that should exist but doesn't. Tune what you can in the lab, press Copy settings, and give the text to the developer with a sentence on what you want. The text shows them exactly which values you landed on.
- **Send to game failed** and you want a developer to put the changes in by hand.
- **You want to share or keep a snapshot** of where you got to, without sending it.

Don't paste Copy settings text into a Send to game issue: the Action can't read it, and says so.

## The labs

Labs are tools for working on the game, not part of it: the game never links to them. Reach them from the [start page](https://mattkuhn123.github.io/khaki-and-olive/) or by typing the address. They're built for a laptop or desktop; most show the real game in a phone frame and a laptop frame side by side. Every lab has the bar along the top (home, Play, every lab, the **Pack** picker and a **Guide** link back to its section here) and the Send to game, Copy settings and Reset buttons.

A setting that is used in another lab links to it: a map's song, intel, ground and powers link to their labs, and those labs list the maps that use them. The links are made in [`game/src/ui/lab-link.ts`](game/src/ui/lab-link.ts); `/maps/#c-gully/story` opens one mission on one tab.

The list of labs lives in [`game/src/data/pages.ts`](game/src/data/pages.ts).

### Units lab

`/units/`. Every unit as a recipe: body, weapon and how it fires, numbers, traits, call-in timer, and its look (gear, weapon style, pose). Army look sets both sides' colours (body, helmet, weapon, straps, pack) and how strong the light, shade and bold edge are. Make a new unit or change one and watch it fight with the real game.

- **Words**: each unit's name, plural, and the radio lines when it arrives, is spotted or is lost. **Strong against** ticks drive the threat radio and which unit the bots pick as a counter.
- **Fight rules**: the numbers every unit shares (when **All in** turns up and how many squads it brings, hit chances, cover, stray rounds, friendly fire switch), how strong enterable buildings and pillboxes are, and how wide a gap opens in barbed wire and tank traps.
- **Test fight**: pit any two armies against each other 20 times, with powers to drop. Each army gets its own orders (attack or hold), cover (sandbags, rocks, scrub, buildings, pillboxes), ground (flat, hill, marsh) and what's in front of it (barbed wire, tank traps, mines); pick how far apart they start and the map.
- **Gear maker**: every weapon, hat, pack, strap, tank part and map prop is a list of shapes. Drag points on the big grid, add and recolour shapes, save as a new piece.
- Writes `stats.ts`, `look.ts`, `gear.ts`, `props.ts`.

### Maps lab

`/maps/`. Missions are made here. Pick a mission or make a new one, then:

- paint ground (roads, rivers with fords and bridges, marsh, lakes, hills, cliffs, town), drop buildings, cover, props, barbed wire, tank traps, minefields, gates, pillboxes, flak guns and allies;
- **high ground**: whoever stands on a hill or along the top of a cliff, either side, sees and shoots further and aims better. How much, and how deep a clifftop is, are the High ground sliders under Fight rules in the units lab (`highGround` in `stats.ts`);
- pick the **time of day** (noon, sunset, dusk or night): looks only, it changes the ground's colours and the shadows, never the rules;
- place objectives and pick the goal (take and hold, escort a convoy, destroy targets, survive, and more);
- script the enemy as **when / who / do** steps (waves, squads, attacks): each step is one line on a timeline under Rules > Olive; click it to change it;
- write the briefing (story, then objective bullets), pick the music;
- **Watch** the commander bot play it on the map, run a **bot report** against the game's current version, save **replays**, write **player plans** for the bot to follow, or **Play this** in the real game (opens `/play/?maplab=<id>`, titled "· draft").

Writes `maps.ts`, `briefings.ts` and `biomes.ts`. Mission rules live in [`game/src/missions/`](game/src/missions/). Don't build missions by hand in code: the maps lab is the source of truth, and tests never check what's on a real map (see [Tests and the rulebook](#tests-and-the-rulebook)).

### Campaign lab

`/campaign/`. The campaign's chapters, their names and the operations in each, in the order players meet them. "In planning" slots hold a place for a mission not made yet and never block progress. Each operation shows its balance badge (see [Balance badges](#balance-badges-and-the-balance-report)). Chapter-opening films are picked here too. The phone frame shows the real Operations screen with your campaign.

Unlock rules: operations open one at a time in order; clearing every built operation in a chapter opens the next. They live in [`game/src/sim/campaign.ts`](game/src/sim/campaign.ts). Writes `briefings.ts`.

### Powers lab

`/powers/`. All support powers (airstrike, artillery, napalm and the rest): timings, costs, cooldowns, splash, words, colours, sounds and HUD icons, plus squad flare requests. Drop each power on a live test map. Writes `stats.ts` (numbers) and `powers.ts` (everything else).

### Terrain lab

`/terrain/`. How each ground looks (sand, snow, mud, town) and everything on it: rocks, bushes, houses, water, roads, cliffs. Each ground also has its colours at noon, sunset, dusk and night. Colours, sliders and switches on a real map drawn by the game. Players can turn the light down or off (Settings > Lighting). Writes `biomes.ts`.

### Theme lab

`/theme/`. The look of the menus and panels: panel style (folder, console or parchment), every colour and font, live on the real game. This is where a new pack's look starts. Writes `theme.ts`.

### Title lab

`/title/`. The title screen: the dusk battle behind it, the camera pan, the lettering, the slam and the music. Writes `title.ts`.

The chapter-opening films are tuned here too: pick one at the top (or press **Tune** next to it in the campaign lab). A film stands still at the moment on its time slider while you change it; **Play film** and **Play from here** run it with sound. Each film has its radio lines (when, who, what), timing, song, title slam, camera, colours, figure sizes, weather and layer depths. A line that gets cut off before it finishes typing says so. Which chapter plays which film is set in the campaign lab. Writes `cinematics.ts`. **+ New film** makes one as a copy of another, with its own name; send it to the game, then pick it for a chapter in the campaign lab. **Delete film** takes one out; a chapter that used it plays no film. A new painted scene needs code: the painters are in [`game/src/ui/cinematic.ts`](game/src/ui/cinematic.ts).

### HUD lab

`/hud/`. The buttons and panels around the map on a phone and a laptop: sizes, positions, squad tags, zoom levels. The game must fit one phone screen without covering the map, and the laptop layout must not scroll. Writes `hud.ts`.

### Sound lab

`/sfx/`. Every sound effect and the radio voice, each with a few plain sliders (loudness, pitch, length) that play the sound when you let go. **Advanced** opens every single setting. A **Battle mix** button plays them together. All sound is synthesised in the browser; there are no audio files. Writes `sounds.ts`.

### Radio lab

`/radio/`. Every radio line and map word, grouped by when it plays. Reword them and hear them on the radio. Player-facing wording rules: say *HQ* (not Command), *lieutenant* (not troops), and *the enemy* or *hostiles* (never olive or junta). Writes `lines.ts`.

### Menus lab

`/menus/`. Every word on the menus and screens: top bar, mission chips, Skirmish names and briefings, Operations, briefing, Manual, requisition form, pause and report card. Same wording rules as the radio lab. Writes `ui-text.ts`.

### Intel lab

`/intel/`. The Intel blueprints that missions unlock: spin each odd object, edit its parts, its code name and what the Khaki think it is. Writes `intel.ts`.

### Charity lab

`/charity/`. The Give tab on the Operations screen: its name, a paragraph, and the button out to a donation site. Writes `charity.ts`.

### Music lab

`/music/`. The soundtrack library. Make songs in [BeepBox](https://www.beepbox.co/), paste the song's link here to add it, press **Edit** on a song to replace it with a new link (its name, channel tags and everywhere it plays stay the same), say which channels belong to the calm and the combat layer, listen with the calm/combat mix, and see each song's length. Take songs out you don't want. This lab only decides which songs exist; which song plays where is picked per map in the maps lab and for the title in the title lab. Writes `songs.ts`.

## Packs

A pack is another version of the game on the same engine (a sci-fi or a medieval one, say) with its own look, units, words, campaign, story and missions. The army men game is `game/src/data/` itself. A pack is a folder `game/src/packs/<name>/` holding only the data files it changes; everything else comes from the army men game.

- **Make one:** in any lab's bar, open **Pack** and choose **+ New pack…**. Give it a name (lower-case letters and digits; it becomes the address, e.g. `/scifi/play/`) and a starting look, then press Send to game. The new pack starts with its theme, one practice map and one chapter.
- **Work on one:** pick it in the **Pack** picker. Every lab then edits that pack, and Send to game writes into its folder. The first change to a file the pack doesn't have yet starts from the army men copy.
- **Words:** a pack lists only the radio and menu lines it rewords (`pack-words.ts`); the rest fall back to the army men wording.
- **Saves are kept apart:** each pack's lab drafts and campaign progress live under their own browser keys, so packs never mix.
- **Games list:** the operations screen of every version has a Games button beside Save and Clear, listing them all. A new pack joins by itself, with the name on its title screen and its app icon (`src/packs/<name>/icons/`).
- **Pages:** each pack is built to `/<pack>/play/`, `/<pack>/maps/` and so on. Build details are in [`game/packs.ts`](game/packs.ts) and [`game/scripts/build-packs.mjs`](game/scripts/build-packs.mjs).

## Balance badges and the balance report

Bots play every mission many times with its own squads and powers, at three paces: the relaxed bot gives orders every 40 seconds, the steady bot every 15, and the commander never looks away. A mission's **measured tier** is the slowest bot that wins at least 80% of its games: relaxed = Easy, steady = Medium, commander = Hard. Missions should be won in 5 to 10 minutes.

- **Badges** in the campaign lab come from [`game/src/data/measured.ts`](game/src/data/measured.ts).
- The **Balance check** Action ([`.github/workflows/balance.yml`](.github/workflows/balance.yml)) runs after any change that can alter a fight lands on `main`. Five machines share the games, then the new badges merge themselves through a **Balance badges** pull request that holds the full report. A running check always finishes; whatever changed meanwhile is measured by one more check after it. You can also start it by hand: Actions tab, Balance check, Run workflow.
- A game where 400 enemies are alive at once is called off as not won (`OVERRUN` in [`game/src/bot/bot.ts`](game/src/bot/bot.ts)), because on Last Light the enemy never stops coming.
- Locally: `cd game && npm run balance -- 12` (games per bot per mission) writes [`game/balance-report.md`](game/balance-report.md) and `measured.ts`.
- For a pack: `PACK=cobalt npm run balance -- 12` plays the pack's own missions by its own stats, and writes `balance-report-cobalt.md` and the pack's `measured.ts`. The Balance check Action does this for every pack too.
- For one mission while you work on it, use the maps lab's bot report.
- Targets (win time, win bar, how often each bot gives orders) live in the `difficulty` section of [`game/src/data/stats.ts`](game/src/data/stats.ts).

## Working on the code

The game is TypeScript with Vite, drawn on a plain 2D canvas, with sound from Web Audio and music from the BeepBox synth. It lives in [`game/`](game/).

```sh
cd game
npm install
npm run dev          # the game at http://localhost:5173/, labs at /units/, /maps/, /campaign/ ...
npm test             # rulebook tests
npm run typecheck
npm run build        # rebuilds every page (army men + every pack) into the repo root
```

Where things live:

| Folder | What's in it |
|---|---|
| `game/src/data/` | Everything the labs tune: numbers (`stats.ts`), maps, words, looks, songs. Keep values plain literals so Send to game can rewrite them; a test checks this. |
| `game/src/sim/` | The battle itself: a deterministic simulation (same inputs, same battle), campaign rules, replays. |
| `game/src/missions/` | Mission rules: goals, convoys, allies, triggers, skirmish map maker. |
| `game/src/render/` | Drawing: figures, tanks, terrain, props, effects. |
| `game/src/audio/` | Sound effects, radio voice, music director. |
| `game/src/bot/` | The test bots and the balance report. |
| `game/src/ui/` | Shared page parts: lab bar, Send to game, packs. |
| `game/src/*-lab.ts` | One file per lab; `main.ts` is the game page. |
| `game/scripts/` | Build, Send to game writer, rulebook, skirmish codes, benchmarks, app icons. |
| `game/test/` | The rulebook tests. |

Adding things:

- **A new lab:** add it to `LABS` in `game/src/data/pages.ts`, call `mountLabNav('<id>')` and `wireSend(...)` from its entry file, give it a `vite.<id>.config.ts`, add it to `build:pages` in `package.json` and to the `git add` lists in the two workflows, add a card on the root `index.html`, and add a section to this README under [The labs](#the-labs). `test/site.test.ts` checks the start page, the bar and this README.
- **A new setting a lab can send:** put it in a data file as a plain literal, show it in the lab, and include it in that lab's `edits()`; `test/lab-send.test.ts` checks it can be written.
- **Other scripts:** `npm run skirmish` checks random-map battle codes with the bot and keeps the winnable ones; `npm run rulebook` regenerates the rulebook; `node scripts/perf-bench.mjs` runs a heavy-battle benchmark on a slowed CPU; `node scripts/make-icons.mjs` redraws the app icons.

## Tests and the rulebook

`npm test` runs the rulebook: one plain-English rule of the game per test, checked against the real game code. [`game/RULEBOOK.md`](game/RULEBOOK.md) lists them all; regenerate it with `npm run rulebook`.

- **Tests never depend on real maps or lab tuning.** Rules that need a specific map use the hidden, frozen **test range** (`game/test/test-range.ts`), which isn't in the game or the labs. Real missions only get generic checks (loads, runs, has a goal). Changing a map or a number in a lab should never break a test; if it does, the test is wrong.
- **Whether a mission is winnable or easy is balance, not a test.** See [Balance badges](#balance-badges-and-the-balance-report).
- Write rules from `STATS` and `HUD` values, not from today's numbers.
- CI ([`.github/workflows/rebuild.yml`](.github/workflows/rebuild.yml)) runs the typecheck, the tests and the build on every pull request that touches `game/`.

## Deploying

GitHub Pages serves the `main` branch from the repository root as it is. **The built pages (`play/`, every lab folder, pack folders) are committed**, and CI does not rebuild them for you.

So **any change to `game/` must also run `npm run build` and commit the rebuilt pages in the same pull request**, or the live site keeps the old code. Send to game and Balance check pull requests already include the rebuild.

The game installs as an app from `/play/` (manifest and service worker in [`game/public/`](game/public/)). It always fetches the newest page when online, so a deploy reaches phones on their next launch.

## Handy addresses

All under https://mattkuhn123.github.io/khaki-and-olive/:

| Address | What it does |
|---|---|
| `play/?playtest` | Every operation open; campaign progress untouched. |
| `play/?maplab=<id>` | Play the maps lab's draft of a mission (the lab's Play this). |
| `play/?ending` | Press the title, then Start, to watch the ending. |
| `devlog/` | The dev log: how the game was made, day by day. A plain page, edited by hand; how to add a day is in a comment at its top. |
| `prototype/` | The first playable prototype, kept as it was. |

Cheat codes for testing are typed into the Codes box in the game's Settings; the list is in [`game/src/data/cheats.ts`](game/src/data/cheats.ts). Any code switches medals and Intel off for that win.

## Troubleshooting

- **My change isn't in the game.** Does the issue say it was merged? Give Pages a couple of minutes, then reload (on a phone, close and reopen the app). If a code change was merged without the rebuilt pages, run `npm run build` and commit them.
- **Send to game says there are too many changes and the clipboard is blocked.** Press Copy settings and hand that text to a developer, or try again in a browser that allows clipboard access.
- **The issue says the tests fail.** The game is unchanged. Read which rule failed in the issue: either undo the change in the lab and send again, or have a developer decide whether the rule should change.
- **The issue says it couldn't put the changes in the game.** Most often Copy settings text was pasted instead of the Send to game changes. Go back to the lab, press Send to game again, and paste nothing else in between.
- **No pull request after a send.** Look for the `lab-settings` branch and open a pull request from it into `main`.
- **A lab shows old values after a merge.** Lab drafts live in your browser. Press Reset in that lab to start again from the game.

## Credits

Music playback uses the [BeepBox](https://github.com/johnnesky/beepbox) synth by John Nesky, included under the MIT license (notice kept in `prototype/index.html`).
