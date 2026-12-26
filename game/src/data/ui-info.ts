// What the menus lab says about each word in ui-text.ts: where it shows, and which blanks it may use.
// Not settings: the wording itself lives in ui-text.ts. A rulebook test (test/ui-text.test.ts) checks every
// word has its note here, uses only its blanks, and is really read by the game.

/** [where it shows, ...blanks the game fills in]; a plain string has no blanks. */
export type UiNote = string | [string, ...string[]]
export interface UiGroupInfo { title: string; note: string; lines: Record<string, UiNote> }

/** Made-up values the lab puts in the blanks to show a word as it would read. */
export const UI_SAMPLE: Record<string, string> = {
  x: '2', n: '3', label: 'Rifles 2', secs: '12', num: 'II', total: 'IV', tab: 'Desert', name: 'Well', biome: 'Desert', done: '4', code: 'DUNE-0042',
  tip: 'Keep the tank behind the MGs.', clock: '03:25', level: 'loud', list: 'speed, carnage', on: '3', t: '2:30', power: 'Airstrike',
  squad: 'Rifles 1', text: 'Tap a squad.', Tap: 'Tap', tap: 'tap', 'drag on': 'drag on', 'Drag on': 'Drag on', word: 'KABOOM', state: 'ours',
  job: 'Take the Well. Hold it, then take the Old Fort.', places: 'Well', last: 'Old Fort', chapter: 'Chapter II', place: 'Swamp',
}
/** What each blank stands for, for the lab's help line. */
export const UI_BLANK_HELP: Record<string, string> = {
  x: 'the speed, like 2 or ½', n: 'a number', label: "a squad's name", secs: 'seconds', num: 'a chapter number in Roman numerals, like II',
  total: 'how many there are (chapters in Roman numerals)', tab: "a chapter's tab name, like Desert", name: 'a name', biome: "the ground's name",
  done: 'how many are done', code: 'a battle code', tip: "the mission's tip", clock: 'the battle clock', level: 'a setting, like loud',
  list: 'the medals, comma-separated', on: 'how many are earned', t: 'a time like 2:30', power: "a support power's name", squad: "a squad's name",
  text: "the drill's line", Tap: 'Tap or Click, by device', tap: 'tap or click, by device', 'drag on': 'drag on or right-drag on, by device',
  'Drag on': 'Drag on or Right-drag on, by device', word: 'a cheat code word, like KABOOM', state: 'one of the state words below it',
  job: 'the goal line for this kind of map', places: 'the names so far, strung together', last: 'the objective that shows up later', chapter: 'the chapter, like Chapter II', place: "the ground's name",
}
/** Words the game swaps for the device, in any text, as well as the blanks each word lists. */
export const DEVICE_WORDS = ['tap', 'Tap', 'drag on', 'Drag on']

export const UI_INFO: Record<string, UiGroupInfo> = {
  top: {
    title: 'Top bar', note: 'The buttons and chips along the top of a battle. A phone uses the short forms.',
    lines: {
      pause: 'Pause button, while the battle runs', resume: 'The same button while paused (laptop)', play: 'The same button while paused (phone, and in theater mode)',
      speed: ['Speed button on a laptop', 'x'], speedShort: ['Speed button on a phone', 'x'],
      reserves: ['Reserves chip', 'n'],
    },
  },
  panels: {
    title: 'Side panel', note: 'Squad cards, the support box and the theater bar.',
    lines: {
      squads: 'Heading over the squad cards', support: 'Heading over the support buttons', radio: 'Heading over the radio (laptop)',
      theater: 'Heading of the replay bar', theaterBack: 'Replay bar button when the battle came from the Theater', fogLifted: 'Replay bar: running', winding: 'Replay bar: jumping about', leftHere: 'Replay bar: the battle was left unfinished',
      paused: 'Replay bar: paused', secured: 'Replay bar: ended in a win', failed: 'Replay bar: ended in a loss', report: 'Button back to the report',
      all: 'The card that picks every squad', allSub: 'Small line on that card', paratroopers: 'A paratrooper squad card, under its name', powerReady: 'Under a timer-only power (no cost) when it is ready',
      powerSecs: ['Under a support button while it recharges', 'secs'], powerCost: ['Under a support button that costs support points', 'n'], cpLabel: 'Under the count of your support points',
      everyone: 'The button that spends all your reserves at once (shows when they are nearly gone)', everyoneSub: ['Under it: how many squads would come', 'n'], everyoneSub1: 'The same, for one squad', everyoneSure: 'On that button after the first press: press again to do it', everyoneHelp: 'With the mouse over that button',
      slotNoReserves: ['An empty slot: next squad is waiting on reserves', 'label'], slotFull: ['An empty slot: the field is full', 'label'],
      slotWait: ['An empty slot: squad arrives in a few seconds', 'label', 'secs'], slotNow: ['An empty slot: squad is arriving', 'label'],
      waitNoReserves: 'Small line on an empty slot: no reserves', waitFull: 'Small line: field full', waitSecs: ['Small line: arrives soon', 'secs'], waitArriving: 'Small line: arriving',
    },
  },
  chips: {
    title: 'Mission chips', note: 'The mission\'s own chips along the top of the battle: objectives, trucks, targets and waves.',
    lines: {
      point: ['An objective and who holds it', 'name', 'state'], ours: 'Fills {state}: you hold it', enemy: 'Fills {state}: the enemy holds it', neutral: 'Fills {state}: nobody holds it', contested: 'Fills {state}: both sides are in it',
      holdAll: ['Hold-then-take maps: time until the next objective shows up', 't'], takeAll: 'The same chip while an objective is still missing',
      trucks: ['Escort maps: trucks still running', 'n', 'total'], trucksIn: ['The same once some have arrived', 'n', 'total', 'done'],
      convoy: ['Escort maps: what the convoy is doing and how far along it is', 'state', 'n'], delivered: 'Fills {state}: the convoy is in', halted: 'Fills {state}: the convoy is stopped', moving: 'Fills {state}: the convoy is rolling',
      bridgeBlown: 'A bridge on the map is gone', targets: ['Destroy maps', 'n', 'total'], holdOut: ['Survive maps: time left', 't'],
      finalWave: ['The last wave is on the map', 'n'], enemyLeft: ['The same on maps with scripted enemy moves', 'n'], wavesIn: 'No more waves are coming', quiet: 'The same on maps with scripted enemy moves',
      nextWave: ['Countdown to the next wave', 'n', 'total', 'secs'], nextMove: ['The same on maps with scripted enemy moves', 'secs'],
    },
  },
  map: {
    title: 'Words on the map', note: 'Drawn on the battlefield itself, always in capitals.',
    lines: {
      startPost: 'Painted by the tape round your start area', startConvoy: 'The same on escort maps', post: ['Name tag of a place that is a command post', 'name'],
      convoyPost: 'Name tag of the convoy as a command post', rallyPost: 'Name of the gathering spot on escort maps with no base', flak: 'On a flak gun\'s red circle while an air power is armed',
    },
  },
  device: {
    title: 'Tap and click', note: 'The words that fill {tap} and {drag on} everywhere. The game makes the capital letter for {Tap} and {Drag on}.',
    lines: { tap: 'On a phone', click: 'On a laptop', dragOn: 'On a phone', rightDragOn: 'On a laptop' },
  },
  tips: {
    title: 'Tips and hints', note: 'Teaching banners (each shows once ever on a device) and hints on the radio strip. A phone and a laptop get different wording.',
    lines: {
      selectTitle: 'First tip, title', selectTouch: 'First tip, on a phone', selectMouse: 'First tip, on a laptop',
      orderTitle: 'Second tip, title', orderTouch: 'Second tip, on a phone', orderMouse: 'Second tip, on a laptop',
      reinforceTitle: 'Reinforcements tip, title', reinforce: 'Reinforcements tip',
      jobsTitle: 'Engineer jobs tip, title', jobsTouch: 'Engineer jobs tip, on a phone', jobsMouse: 'Engineer jobs tip, on a laptop',
      postsTitle: 'Two command posts tip, title', postsTouch: 'Two command posts tip, on a phone', postsMouse: 'Two command posts tip, on a laptop',
      powerTitle: 'Support tip, title', power: ['Support tip (first battle with support to call in)', 'tap', 'Tap'],
      crateTitle: 'Supply crate tip, title', crate: 'Supply crate tip (a crate has dropped)',
      requestTitle: 'Support request tip, title', request: 'Support request tip (a squad has marked the map)',
      alliesTitle: 'Allies tip, title', allies: 'Allies tip (your men are near a squad you do not command)',
      everyoneTitle: 'All in tip, title', everyone: ['All in tip (the button has turned up)', 'Tap'],
      manyTitle: 'Several squads tip, title', manyTouch: 'Several squads tip, on a phone', manyMouse: 'Several squads tip, on a laptop',
      pickFirst: 'Radio strip hint when a drag starts with no squad picked (phone)',
    },
  },
  ops: {
    title: 'Operations list', note: 'The campaign index: a tab per chapter, under a row of tabs: Campaign, Skirmish, Medals, Theater, Music, Intel.',
    lines: {
      header: 'Top of the operations screen',
      tabCampaign: 'Tab: Campaign', tabSkirmish: 'Tab: Skirmish', tabMedals: 'Tab: Medal room', tabTheater: 'Tab: Theater', tabMusic: 'Tab: Soundtrack', tabIntel: 'Tab: Intel', tabSettings: 'Tab: Settings',
      chapter: ['Small line over a chapter title', 'num', 'total', 'tab'], chapterShut: ['A chapter still locked', 'num', 'tab'],
      planning: 'A slot with no mission built yet', soon: 'Right edge of that slot', locked: 'Right edge of a locked operation', next: 'Right edge of the operation to play next',
      fieldTests: 'Tab for maps no campaign lists, and its title', unassigned: 'Small line over that title', fieldTestsLine: 'Line under that title',
      playtestTag: 'Bottom of the sheet in playtest mode', playtestRest: 'Rest of that line', tapToOpen: 'Bottom of the sheet', done: ['Pencilled count at the bottom', 'done', 'total'],
    },
  },
  medals: {
    title: 'Medal room', note: 'The sheet opened from the Medal room slip on the operations screen: every medal and ribbon earned on this device.',
    lines: {
      title: 'Heading of the sheet', count: ['Line under the heading', 'on', 'n', 'done', 'total'], empty: 'When there is nothing to list',
      speed: 'Medal name under its disc', carnage: 'Medal name under its disc', thrift: 'Medal name under its disc', tapRow: 'Small hint under the count',
    },
  },
  soundtrack: {
    title: 'Soundtrack', note: 'The sheet opened from the Soundtrack slip on the operations screen: the songs of the operations beaten on this device.',
    lines: {
      title: 'Heading of the sheet', count: ['Line under the heading', 'on', 'n'], empty: 'When there is nothing to list', tapRow: 'Small hint at the bottom',
      locked: ['Under a song not yet unlocked', 'name'], playing: 'Mark on the song that is playing', sealed: 'Name shown on a locked song',
    },
  },
  intel: {
    title: 'Intel', note: 'The sheet opened from the Intel slip on the operations screen: blueprints of odd objects, opened by winning an operation with all three medals.',
    lines: {
      title: 'Heading of the sheet', count: ['Line under the heading', 'on', 'n'], empty: 'When there is nothing to list',
      hint: 'Small hint under the blueprint', reset: 'Button that turns the blueprint back to the start', locked: ['Under a file not yet opened, before its operation is won', 'name'],
      lockedLeft: ['Under a file not yet opened, once its operation is won', 'name', 'list'], guess: 'Small heading above the survey team notes on the object', sealed: 'Name shown on a file not yet opened',
    },
  },
  theater: {
    title: 'Theater', note: 'The sheet opened from the Theater slip on the operations screen: the last few battles on this device, to watch back, and the films.',
    lines: {
      title: 'Heading of the sheet', count: ['Line under the heading', 'n'], empty: 'When no battle is kept yet', tapRow: 'Small hint at the bottom',
      won: 'Stamp on a won battle', lost: 'Stamp on a lost battle', left: 'Stamp on a battle left early', old: 'Note under a battle played on older game rules', broken: 'When a battle cannot be played back',
      copy: 'Button on a battle', copied: 'The copy button after copying', codeHint: 'Hint in the paste box', add: 'Button next to the paste box',
      added: 'After adding a battle', notCode: 'Add with a wrong code', damaged: 'Add with a damaged code', full: 'When the device has no room',
      battles: 'Switch at the top: the battles', films: 'Switch at the top: the films', openings: 'Heading over the chapter films', losses: 'Heading over the films after a lost battle', victory: 'Heading over the film that ends the campaign', sealedVictory: 'On the victory film before the campaign is won',
      sealed: 'Name shown on a film not yet opened', sealedNote: ['On a chapter film not yet opened', 'chapter'], sealedLoss: ['On a defeat film not yet earned', 'place'], tapFilm: 'Small hint at the bottom of the films',
    },
  },
  games: {
    title: 'Games list', note: 'The other versions of the game. Their names come from their own title screens, their pictures are their app icons.',
    lines: { open: 'Link next to Clear on the operations screen', title: 'Top of the list', here: 'Under the version you are in', close: 'Bottom button' },
  },
  clear: {
    title: 'Clear progress', note: 'Wipes medals, wins, kept battles and tips on this device. Settings and lab drafts stay.',
    lines: {
      open: 'Link next to Save on the operations screen', title: 'Top of the warning sheet', warn: 'What is lost', keep: 'Pointer to the save code',
      confirm: 'Red button that really clears', cancel: 'Safe button that closes the sheet',
    },
  },
  cheats: {
    title: 'Cheat codes', note: 'The code word box in Settings (in the pause screen) and the marks that show a code is on. Any code on means nothing is saved for that battle.',
    lines: {
      label: 'Name of the code word box in Settings', hint: 'Greyed text in the empty box', add: 'Button beside the box', unknown: 'A typed word that is not a code word',
      on: ['A code was switched on', 'name'], off: ['A code was switched off', 'name'], none: 'Under the box when no code is on',
      mark: 'Small mark on the operations screen while any code is on', nothingSaved: 'On the report when any code was on', found: ['Last line of the report after a skirmish win: the code word it gave', 'word'],
    },
  },
  backup: {
    title: 'Save progress', note: 'Copy campaign progress out as a code and paste it back in on another device.',
    lines: {
      open: 'Button on the operations screen', title: 'Top of the save sheet', hint: 'Under the code box',
      copy: 'Button', copied: 'The copy button after copying', restore: 'Button', sure: 'What Restore asks on the first press',
      done: ['After a restore', 'n'], empty: 'Restore with nothing pasted', notCode: 'Restore with a wrong code', broken: 'Restore with a damaged code', close: 'Bottom button',
    },
  },
  cine: {
    title: 'Chapter openings', note: 'The short film before the briefing of a chapter\'s first operation (its radio lines are in the title lab).',
    lines: { chapter: ['Small line over the chapter title as it slams in', 'num'], skip: 'Button in the corner that jumps to the briefing' },
  },
  ending: {
    title: 'Ending', note: 'The ending has no words; only the link that replays it.',
    lines: { watch: 'Playtest link on the operations screen' },
  },
  skirmish: {
    title: 'Skirmish sheet', note: 'The random battle sheet.',
    lines: {
      title: 'Sheet title', ground: 'Filter row', goal: 'Filter row', forces: 'Filter row', any: 'Chip: no filter',
      hold: 'Goal chip', destroy: 'Goal chip', escort: 'Goal chip', survive: 'Goal chip', light: 'Forces chip', normal: 'Forces chip', heavy: 'Forces chip', locked: ['Padlock hint under a locked forces chip: the chapter to clear', 'num'], lockedTip: ['The same chip, held with the mouse over it', 'num'], shut: 'The big button before any chapter is cleared', lockedCode: ['When a typed code needs a locked forces tier', 'num'],
      random: 'Big button', none: 'The big button when no map fits the filters', codeHint: ['Hint and label of the battle code box', 'code'], codePlay: 'Button beside the code box',
      last: ['Footer after a battle', 'code'], fresh: 'Footer before any battle', noMedals: 'Pencilled note, bottom right', badCode: ['When the typed code is no good', 'code'], drawing: 'Button while the map is made',
      label: ['Small line on briefing and report of a skirmish', 'code'], labelPlain: 'The same with no code',
    },
  },
  skNames: {
    title: 'Skirmish names', note: 'What the made-up maps call things. The same code still makes the same map, whatever the names.',
    lines: {
      codeDesert: 'The word at the front of a desert battle code. Letters only. Old codes stop working if it changes',
      codeAlpine: 'The word at the front of an alpine battle code. Letters only. Old codes stop working if it changes',
      codeSwamp: 'The word at the front of a swamp battle code. Letters only. Old codes stop working if it changes',
      codeUrban: 'The word at the front of a town battle code. Letters only. Old codes stop working if it changes',
      operation: ['The battle\'s name', 'name'],
      operations: 'Fills {name} above: names with commas between; add or remove as many as you like',
      placesDesert: 'Where a desert battle is, under its name: names with commas between; add or remove as many as you like',
      placesAlpine: 'Where an alpine battle is, under its name: names with commas between; add or remove as many as you like',
      placesSwamp: 'Where a swamp battle is, under its name: names with commas between; add or remove as many as you like',
      placesUrban: 'Where a town battle is, under its name: names with commas between; add or remove as many as you like',
      pointsDesert: 'Objectives on desert maps: names with commas between, at least four',
      pointsAlpine: 'Objectives on alpine maps: names with commas between, at least four',
      pointsSwamp: 'Objectives on swamp maps: names with commas between, at least four',
      pointsUrban: 'Objectives on town maps: names with commas between, at least four',
      targets: 'Things to blow up on Destroy maps: names with commas between, at least three',
      starts: 'Your start area: names with commas between; add or remove as many as you like',
    },
  },
  skBrief: {
    title: 'Skirmish briefing and banners', note: 'The briefing of a random battle and the banners that come up during it.',
    lines: {
      intro: ['The briefing. {job} is the goal line below', 'job', 'code'], hold: ['Goal line, Hold maps', 'places', 'last'], destroy: ['Goal line, Destroy maps', 'places'], escort: ['Goal line, Escort maps', 'name'], survive: ['Goal line, Survive maps', 'name', 'n'],
      joinMore: ['How a third name joins the list in {places}', 'places', 'name'], joinLast: ['How the last name joins the list in {places}', 'places', 'name'],
      tipTown: 'Tip on town maps', tipMarsh: 'Tip on maps where a road crosses a marsh', noteThen: 'Pencilled on the briefing map by the second-phase objective', noteArmor: 'Pencilled on the briefing map by a parked tank',
      hitBackTitle: 'Hold maps, when you take the first objective: banner title', hitBack: 'The same banner, its line', counterTitle: 'Hold maps, when you take the last objective: banner title', counter: ['The same banner, its line', 'name'],
      lastPushTitle: 'Hold maps, the last wave: banner title', lastPush: 'The same banner, its line', awakeTitle: 'Destroy maps, after the first target blows up: banner title', awake: 'The same banner, its line', allInTitle: 'Survive maps, when the guards leave their posts: banner title', allIn: 'The same banner, its line',
    },
  },
  brief: {
    title: 'Briefing', note: 'The quick view of a mission and its buttons.',
    lines: {
      back: 'Top left, back to the operations', backSkirmish: 'Top left, in a skirmish',
      eyebrowFieldTest: ['Top right, a map no campaign lists', 'biome'], eyebrow: ['Top right, a campaign mission', 'num', 'tab'],
      stamp: 'Red stamp on the folder', tabScreen: 'Manual tab', tabUnits: 'Manual tab', tabOrders: 'Manual tab', tabSupport: 'Manual tab',
      manual: 'Bottom left of the quick view, opens the manual', quartermaster: 'Between How to Play and Okay, opens the requisition form', prev: 'Bottom left in the manual and on the requisition form', okay: 'Bottom right (quick view and last manual page)', next: 'Bottom right on the first manual pages', tip: ['Line under the mission text', 'tip'],
    },
  },
  manual: {
    title: 'Manual', note: 'The Screen, Units, Orders and Support pages, in the briefing and under Pause > How to Play. {tap} and {drag on} turn into click and right-drag on on a laptop; **stars** make bold.',
    lines: {
      screenReserves: 'Screen page, beside its number', screenSquads: 'Screen page, beside its number', screenNext: 'Screen page, beside its number', screenPoints: 'Screen page, beside its number', screenPowers: 'Screen page, beside its number',
      unitsTitle: 'Units page heading', unitHead: 'Table heading', counterHead: 'Table heading', rifleName: 'Table row', rifleCounters: 'Table row', mgName: 'Table row', mgCounters: 'Table row',
      bazookaName: 'Table row', bazookaCounters: 'Table row', tankName: 'Table row', tankCounters: 'Table row', flameName: 'Table row', flameCounters: 'Table row',
      reinforcements: ['Under the units table', 'Tap'],
      everyone: 'On the Support page: the All in button',
      crates: 'Under the reinforcements line',
      ordersTitle: 'Controls page heading', howHead: 'Controls table heading (the left one reads What it does)',
      selOneWhat: 'Orders table row, left', selOneHow: ['Orders table row, right', 'Tap', 'tap', 'Drag on', 'drag on'],
      selAreaWhat: 'Orders table row, left', selAreaHow: ['Orders table row, right', 'Tap', 'tap', 'Drag on', 'drag on'],
      selTypeWhat: 'Orders table row, left', selTypeHow: ['Orders table row, right', 'Tap', 'tap', 'Drag on', 'drag on'],
      selAllWhat: 'Orders table row, left', selAllHow: ['Orders table row, right', 'Tap', 'tap', 'Drag on', 'drag on'],
      orderWhat: 'Orders table row, left', orderHow: ['Orders table row, right', 'Tap', 'tap', 'Drag on', 'drag on'],
      jobWhat: 'Orders table row, left', jobHow: ['Orders table row, right', 'Tap', 'tap', 'Drag on', 'drag on'],
      escortWhat: 'Orders table row, left', escortHow: ['Orders table row, right', 'Tap', 'tap', 'Drag on', 'drag on'],
      unpickWhat: 'Orders table row, left', unpickHow: ['Orders table row, right', 'Tap', 'tap', 'Drag on', 'drag on'],
      panWhat: 'Orders table row, left', panHow: ['Orders table row, right', 'Tap', 'tap', 'Drag on', 'drag on'],
      zoomWhat: 'Orders table row, left', zoomHow: ['Orders table row, right', 'Tap', 'tap', 'Drag on', 'drag on'],
      supportTitle: 'Support page heading', supportBody: ['Support page text', 'Tap', 'tap'], aiming: 'Support page text', flares: 'Support page text',
      powerHead: 'Powers table heading', costHead: 'Powers table heading', doesHead: 'Powers table heading', powerSecs: ['A timer power\'s cost', 'n'], powerCp: ['A support-point power\'s cost', 'n'],
    },
  },
  qm: {
    title: 'Requisition form', note: 'The quartermaster form QM-7: a read-only look at what the mission issues.',
    lines: {
      top: 'Top right', back: 'Top left', form: 'Form number', from: 'Form header', title: 'Form title', operation: 'Before the operation name',
      supportHead: 'Column heading', issueHead: 'Column heading', issuedNote: 'Line under the operation name', squadsHead: 'Column heading', callHead: 'Column heading',
      timer: ['A timer power\'s line', 'n'], cp: ['A support-point power\'s line', 'n'], none: 'When no support is issued', noneSub: 'Under it',
      costs: ['Reserve cost of a squad', 'n'], deploy: 'The button that starts the battle',
    },
  },
  pause: {
    title: 'Pause folder', note: 'Pause opens the orders folder: Orders, How to Play and Settings.',
    lines: {
      paused: ['Top left of the folder', 'clock'], tabOrders: 'Tab', tabManual: 'Tab', tabSettings: 'Tab',
      soundOn: 'Settings button', soundOff: 'Settings button', music: ['Settings button', 'level'], musicLoud: 'Fills the music button', musicQuiet: 'Fills the music button', musicOff: 'Fills the music button',
      radio: ['Settings button', 'level'], effects: ['Settings button', 'level'],
      lighting: ['Settings button: how much sunlight and shadow the battle shows', 'level'], lightFull: 'Fills the lighting button', lightSimple: 'Fills the lighting button (the painted ground only)', lightOff: 'Fills the lighting button',
      sharpness: ['Settings button', 'level'], low: 'Fills the sharpness button', medium: 'Fills the sharpness button', high: 'Fills the sharpness button',
      take: ['Objective checklist: a point not yet ours', 'name'], hold: ['Objective checklist: a point we hold', 'name'],
      quit: 'Bottom left button', restart: 'Bottom button', sure: 'What Quit and Restart ask for on the first press', play: 'Bottom right, back to the battle',
    },
  },
  report: {
    title: 'After-action report', note: 'Form AAR-1: stamp, stats, medals and commendations.',
    lines: {
      top: 'Top right', form: 'Form number', title: 'Form title', eyebrowFieldTest: ['Top left, a map no campaign lists', 'biome'], eyebrow: ['Top left, a campaign mission', 'tab', 'num'],
      intelNew: ['Line on the report when a win opens intel', 'name'], secured: 'Stamp after a win', failed: 'Stamp after a loss',
      holdWon: 'Win on a hold map', holdWonText: 'Line after it', holdWonQuiet: 'The same, on a map with no enemy waves', escortWon: 'Win on an escort map', escortWonText: ['Line after it', 'n', 'total'], destroyWon: 'Win on a destroy map', destroyWonText: 'Line after it', surviveWon: 'Win on a survive map', surviveWonText: ['Line after it', 't'],
      baseLost: 'Loss: the start area was taken', baseLostText: 'Line after it', convoyLost: 'Loss: too few trucks left', convoyLostText: 'Line after it', reservesLost: 'Loss: no squads and no reserves left', reservesLostText: 'Line after it',
      time: 'Stats line', reservesLeft: 'Stats line', oliveLost: 'Stats line',
      commendations: ['Heading over the ribbons', 'on', 'n'], newBest: ['Pencilled note after a better medal', 'list'], chapterOpen: ['Pencilled note: a chapter opened', 'num', 'tab'], opOpen: ['Pencilled note: an operation opened', 'name'],
      operations: 'Button back to the operations', skirmish: 'The same button after a skirmish', watch: 'Replay button', newMap: 'Skirmish button', again: 'Replay button',
      medalSpeed: 'Medal name', medalCarnage: 'Medal name', medalThrift: 'Medal name', bronze: 'Medal colour (Medal room, and with the mouse over a medal)', silver: 'Medal colour', gold: 'Medal colour', noWin: 'Under a medal after a loss', winToEarn: 'Under a medal you cannot earn yet', topMarks: 'Under a gold medal',
      speedSilver: ['Under the Speed medal', 't'], speedGold: ['Under the Speed medal', 't'],
      carnagePts: ['Under the Carnage medal', 'n'], carnageBronze: ['Carnage goal', 'n'], carnageSilver: ['Carnage goal', 'n'], carnageGold: ['Carnage goal', 'n'],
      thriftVal: ['Under the Thrift medal', 'n'], thriftBronze: ['Thrift goal', 'n'], thriftSilver: ['Thrift goal', 'n'], thriftGold: ['Thrift goal', 'n'],
      convoyName: 'Ribbon', convoyHow: 'What it takes', bridgeName: 'Ribbon', bridgeHow: 'What it takes', busterName: 'Ribbon', busterHow: 'What it takes', bombsName: 'Ribbon', bombsHow: 'What it takes', rainName: 'Ribbon', rainHow: 'What it takes', bigGunName: 'Ribbon', bigGunHow: 'What it takes',
      roadName: 'Ribbon', roadHow: 'What it takes', rescueName: 'Ribbon', rescueHow: 'What it takes',
    },
  },
}

export const noteWhen = (n: UiNote) => (typeof n === 'string' ? n : n[0])
/** The blanks a word may use: its listed ones, plus the device words in the manual and tips. */
export const noteBlanks = (n: UiNote) => (typeof n === 'string' ? [] : n.slice(1))
