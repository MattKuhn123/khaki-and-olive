// Every word the menus and screens say that isn't a radio line: the top bar and panels, the
// operations list and skirmish sheet, the briefing and its manual, the requisition form, the pause
// folder, the after-action report and its medals. One place, so the menus lab (/menus/) can
// reword them. Send to game writes the new wording back into this file.
// Words in {braces} are filled in by the game ({n} a number, {name} a name...). {tap}, {Tap},
// {drag on} and {Drag on} become the right word for the device (tap or click, drag on or right-drag on),
// and **double stars** make bold. src/data/ui-info.ts says where each one shows and which blanks it may use.
// Not here: radio lines and map words (lines.ts, radio lab), support power names and hints (powers.ts),
// mission names, briefings (map lab), unit names (units lab), the title screen (title lab).
import { line } from './lines'
import { overlay } from './overlay'
import { UI_CHANGES } from './pack-words'

export const UI = {
  /** The bar along the top of the battle, and the objective chips. */
  top: {
    pause: 'Pause',
    resume: 'Resume',
    play: 'Play',
    speed: 'Speed {x}×',
    speedShort: '{x}×',
    cp: 'CP: {n}',
    reserves: 'Reserves: {n}',
    lost: 'Specialists lost: {n}',
  },
  /** The side panel (the strips under the map on a phone): squad cards, support, theater. */
  panels: {
    squads: 'Squads',
    support: 'Support',
    radio: 'Radio',
    theater: 'Theater',
    fogLifted: 'Fog lifted',
    winding: 'Winding…',
    leftHere: 'Left here',
    paused: 'Paused',
    secured: 'Secured',
    failed: 'Failed',
    report: 'Report',
    theaterBack: 'Theater',
    all: 'All',
    allSub: 'every squad',
    paratroopers: 'Paratroopers',
    powerReady: 'ready',
    slotNoReserves: '{label}: no reserves',
    slotFull: '{label}: field full',
    slotWait: '{label} {secs}s',
    slotNow: '{label} now',
    waitNoReserves: 'no reserves',
    waitFull: 'field full',
    waitSecs: 'in {secs}s',
    waitArriving: 'arriving',
  },
  /** Teaching banners (each shows once, ever) and hints on the radio strip. */
  tips: {
    selectTitle: 'Give an order',
    selectTouch: 'Tap a squad card, then drag on the ground on the map.',
    selectMouse: 'Click a squad card, then right-click the ground on the map.',
    orderTitle: 'Send them to a spot',
    orderTouch: 'Drag on the ground: length is how far they roam, direction is where they face.',
    orderMouse: "Right-drag on the ground: the drag's length is how far they may roam, its direction is where they face.",
    reinforceTitle: 'Reinforcements',
    reinforce: 'When reinforcements arrive, they use up your reserves. Run out with nobody left and the mission is lost.',
    postsTitle: 'Pick where they arrive',
    postsTouch: "Tap a command post's name tag to send fresh squads there.",
    postsMouse: "Click a command post's name tag to send fresh squads there.",
    pickFirst: 'Pick a squad to give orders, or hold to sweep up several. Two fingers move the map.',
    flareUp: '**Flare up!** {Tap} {power} again to hit the flare, or {tap} the map to aim it yourself.',
    flareWants: '**{squad} wants {power}.** {Tap} the flashing button to see the flare.',
  },
  /** The operations list: the campaign index, one chapter per tab, with a Skirmish slip above. */
  ops: {
    header: 'Khaki HQ',
    tabCampaign: 'Campaign',
    tabSkirmish: 'Skirmish',
    tabMedals: 'Medals',
    tabTheater: 'Theater',
    tabMusic: 'Music',
    tabIntel: 'Intel',
    tabSettings: 'Settings',
    chapter: 'Chapter {num} of {total} · {tab}',
    chapterShut: 'Clear chapter {num}, {tab}, first.',
    planning: '(in planning)',
    soon: 'soon',
    locked: 'locked',
    next: 'next →',
    fieldTests: 'Field tests',
    unassigned: 'Unassigned',
    fieldTestsLine: 'Operations no campaign lists yet.',
    playtestTag: 'Playtest',
    playtestRest: 'every operation open.',
    tapToOpen: 'Tap an operation to open its orders.',
    done: '{done} of {total} done',
  },
  /** Backing up campaign progress: one code to copy out and paste back in. */
  /** The Medal room: the sheet that opens from its slip on the operations screen. */
  medals: {
    title: 'Medal room',
    count: 'Medals {on} of {n} · Ribbons {done} of {total}',
    empty: 'No operations to show.',
    speed: 'Speed',
    carnage: 'Carnage',
    thrift: 'Thrift',
    tapRow: 'Tap an operation to see how each is earned',
  },
  /** The Soundtrack: songs unlocked by beating the operation each is assigned to. */
  soundtrack: {
    title: 'Soundtrack',
    count: 'Songs {on} of {n}',
    empty: 'No songs to show.',
    tapRow: 'Tap a song to play it, tap again to stop',
    locked: 'Beat {name} to unlock',
    playing: 'Playing',
  },
  /** The Intel file: blueprints of strange objects, opened by winning an operation with all three medals. */
  intel: {
    title: 'Intel',
    count: 'Files {on} of {n}',
    empty: 'No intel to show.',
    hint: 'Drag to spin, pinch to zoom',
    reset: 'Reset',
    locked: 'Win {name} with all three medals',
    lockedLeft: 'Win {name}, still needed: {list}',
    guess: 'Field assessment',
    sealed: '???',
  },
  /** The Theater: the sheet that opens from its slip on the operations screen. */
  theater: {
    title: 'Theater',
    count: 'Last {n} battles on this device',
    empty: 'No battles yet. Play one and it shows up here.',
    tapRow: 'Tap a battle to watch it back',
    won: 'Secured',
    lost: 'Failed',
    left: 'Left early',
    old: 'Game changed since: may play out differently',
    broken: 'This battle can no longer be played back.',
    copy: 'Copy code',
    copied: 'Copied ✓',
    codeHint: 'Paste a battle code here',
    add: 'Add battle',
    added: 'Added.',
    notCode: 'That is not a battle code.',
    damaged: 'That code is damaged.',
    full: 'No room left on this device.',
  },
  /** Cheat codes (called code words, so they don't read as save codes): the box in Settings, and the marks that show they are on. */
  cheats: {
    label: 'Code words',
    hint: 'Enter a code word',
    add: 'Add',
    unknown: 'Not a code word.',
    on: '{name} on',
    off: '{name} off',
    none: 'No code words on',
    mark: 'Code words on',
    nothingSaved: 'Code words were on: nothing was saved.',
    found: 'Code word discovered: {word}',
  },
  backup: {
    open: 'Save',
    title: 'Save progress',
    hint: 'Copy this code somewhere safe. Paste a code here to bring your progress to this device.',
    copy: 'Copy code',
    copied: 'Copied ✓',
    restore: 'Restore',
    sure: 'Replace this device\'s medals?',
    done: 'Restored {n} operations.',
    empty: 'Paste a code first.',
    notCode: 'That is not a save code.',
    broken: 'That code is damaged.',
    close: 'Close',
  },
  /** Clearing all progress on this device (two steps: a warning sheet, then a confirm). */
  clear: {
    open: 'Clear',
    title: 'Clear progress',
    warn: 'This wipes every medal, win, ribbon, kept battle and tip on this device. It cannot be undone.',
    keep: 'Save first? Use the Save code to keep it.',
    confirm: 'Clear everything',
    cancel: 'Keep my progress',
  },
  /** The ending after the campaign's last operation has no words of its own; only the playtest link. */
  /** Chapter openings (the short film before a chapter's first briefing). */
  cine: {
    chapter: 'Chapter {num}',
    skip: 'Skip',
  },
  ending: {
    watch: 'Watch the ending',
  },
  /** The Skirmish sheet (a random battle). */
  skirmish: {
    title: 'Skirmish',
    ground: 'Biome',
    goal: 'Objective',
    forces: 'Enemy forces',
    any: 'Any',
    hold: 'Hold',
    destroy: 'Destroy',
    escort: 'Escort',
    survive: 'Survive',
    light: 'Light',
    normal: 'Normal',
    heavy: 'Heavy',
    locked: 'Ch. {num}',
    shut: 'Clear Chapter I first',
    lockedCode: 'That battle needs Chapter {num} cleared.',
    random: 'Random battle',
    none: 'No maps like that yet',
    codeHint: 'Battle code, e.g. DUNE-0042',
    codePlay: 'Play',
    last: 'Last: {code}',
    fresh: 'One tap, one fight. Nothing is saved.',
    noMedals: 'no medals kept',
    badCode: "That isn't a battle code. Try DUNE-0042.",
    drawing: 'Drawing up the map…',
    label: 'Skirmish · {code}',
    labelPlain: 'Skirmish',
  },
  /** The briefing folder: the quick view and its buttons. */
  brief: {
    back: '‹ Operations',
    backSkirmish: '‹ Skirmish',
    eyebrowFieldTest: '{biome} · Field test',
    eyebrow: 'Chapter {num} · {tab}',
    stamp: 'Orders',
    tabUnits: 'Units',
    tabOrders: 'Controls',
    tabSupport: 'Support',
    prev: '‹ Back',
    okay: 'Okay',
    next: 'Next ›',
    tip: 'Tip: {tip}',
  },
  /** The manual: the Units, Orders and Support pages (in the briefing and under Pause > How to Play). */
  manual: {
    unitsTitle: 'Units',
    unitHead: 'Unit',
    counterHead: 'Counters',
    rifleName: 'Riflemen',
    rifleCounters: 'Generalist',
    mgName: 'MG team',
    mgCounters: 'Bazookas',
    bazookaName: 'Bazookas',
    bazookaCounters: 'Tanks',
    tankName: 'Tank',
    tankCounters: 'MG teams',
    flameName: 'Flamer',
    flameCounters: 'Men in cover',
    reinforcements: 'When reinforcements arrive, they use some of your reserves. Lose everyone with no reserves left and the mission is lost. If you hold more than one command post, {Tap} a post\'s name tag to designate it as the reinforcements entry position.',
    ordersTitle: 'Controls',
    howHead: 'How to do it',
    selOneWhat: 'Select one squad',
    selOneHow: '{Tap} it on the map or {tap} its squad card{laptop:, or press its number key}.',
    selAreaWhat: 'Select several squads at once',
    selAreaHow: 'With nobody picked, {phone:press and hold on open ground}{laptop:hold the left button on open ground}, slide the circle over them, then let go.',
    selTypeWhat: 'Select every squad of one type',
    selTypeHow: 'Double-{tap} a squad or its card.',
    selAllWhat: 'Select every squad',
    selAllHow: '{Tap} the All card{laptop: or press 0}.',
    orderWhat: 'Send the picked squads to a spot',
    orderHow: "{Drag on} the exact spot, starting the drag there. The drag's length is how far they may roam; its direction is the way they face.",
    escortWhat: 'Escort a friendly vehicle',
    escortHow: '{phone:Press and hold on it}{laptop:Right-click it}. The squad sticks close and defends it.',
    unpickWhat: 'Un-pick everything',
    unpickHow: "{Tap} open ground{laptop:, press Esc,} or {tap} the picked squad's card again.",
    panWhat: 'Move the map',
    panHow: '{phone:Drag with two fingers.}{laptop:Left-click and drag on the map.}',
    zoomWhat: 'Zoom',
    zoomHow: '{phone:Tap + or −.}{laptop:Roll the mouse wheel, or click + or −.}',
    supportTitle: 'Support abilities',
    supportBody: '{Tap} an ability, then {tap} the map. Some re-charge over time, some re-charge by engaging in combat.',
    aiming: '**Aiming:** for an airstrike or napalm, press and drag the way the plane should fly. For artillery, press and drag outward to spread the shells wider.',
    flares: '**Flares:** a squad in trouble pops a red flare and asks for support, and that support\'s button flashes. {Tap} it once to see the flare, and again to drop the power on it.',
    powerHead: 'Support',
    costHead: 'Cost',
    doesHead: 'What it does',
    powerSecs: '{n} s',
    powerCp: '{n} CP',
  },
  /** The quartermaster: requisition form QM-7, a read-only look at what the mission issues. */
  qm: {
    top: 'Quartermaster',
    back: '‹ Orders',
    form: 'Form QM-7',
    from: 'Khaki HQ · Supply',
    title: 'Requisition of support',
    operation: 'Operation:',
    supportHead: 'SUPPORT',
    issueHead: 'COST',
    issuedNote: 'Issued for this mission.',
    squadsHead: 'SQUADS',
    callHead: 'COST',
    timer: '{n} s recharge',
    cp: '{n} CP',
    none: 'None',
    noneSub: 'No support this time.',
    costs: '{n} reserves',
    deploy: 'Play',
  },
  /** The pause folder. */
  pause: {
    paused: 'Paused · {clock}',
    tabOrders: 'Orders',
    tabManual: 'How to Play',
    tabSettings: 'Settings',
    soundOn: 'Sound on',
    soundOff: 'Sound off',
    music: 'Music {level}',
    musicLoud: 'loud',
    musicQuiet: 'quiet',
    musicOff: 'off',
    radio: 'Radio {level}',
    effects: 'Effects {level}',
    sharpness: 'Graphical sharpness: {level}',
    low: 'low',
    medium: 'medium',
    high: 'high',
    take: 'Take the {name}',
    hold: 'Hold the {name}',
    quit: 'Quit',
    restart: 'Restart',
    sure: 'Confirm?',
    play: 'Play',
  },
  /** The after-action report: Form AAR-1, medals and commendations. */
  report: {
    top: 'Khaki HQ',
    form: 'Form AAR-1',
    title: 'After-action report',
    eyebrowFieldTest: '{biome} · Field test',
    eyebrow: '{tab} · Chapter {num}',
    intelNew: 'New intel: {name}',
    secured: 'Victory',
    failed: 'Defeat',
    time: 'Time',
    specialsLost: 'Specialists lost',
    oliveLost: 'Enemy lost',
    commendations: 'Commendations · {on} of {n}',
    newBest: 'new best: {list}!',
    chapterOpen: 'Chapter {num}, {tab}, open',
    opOpen: '{name} open',
    operations: 'Operations',
    skirmish: 'Skirmish',
    watch: 'Watch it back',
    newMap: 'New map',
    again: 'Play again',
    medalSpeed: 'Speed',
    medalCarnage: 'Carnage',
    medalThrift: 'Thrift',
    noWin: 'no win',
    winToEarn: 'Win to earn it',
    topMarks: 'Top marks',
    speedSilver: 'Silver: under {t}',
    speedGold: 'Gold: under {t}',
    carnagePts: '{n} pts',
    carnageBronze: 'Bronze: {n} pts',
    carnageSilver: 'Silver: {n} pts',
    carnageGold: 'Gold: {n} pts',
    thriftVal: '{n} specialists lost',
    thriftBronze: 'Bronze: {n} or fewer',
    thriftSilver: 'Silver: {n} or fewer',
    thriftGold: 'Gold: {n} or fewer',
    busterName: 'Tank buster',
    convoyName: 'Full convoy',
    bridgeName: 'Bridge holds',
    convoyHow: 'Every truck arrived',
    bridgeHow: 'Win, bridge still up',
    busterHow: 'Bazookas killed 2+ tanks',
    bombsName: 'Bombs away',
    bombsHow: 'Airstrike melted 5+',
    rainName: 'Steel rain',
    rainHow: 'Artillery melted 5+',
    bigGunName: 'Big gun',
    bigGunHow: 'Tank took a point alone',
    roadName: 'Road closed',
    roadHow: 'Wrecked 3+ trucks',
    rescueName: 'No man left behind',
    rescueHow: 'Freed every cut-off squad',
  },
}

// a pack's own wording goes over these (pack-words.ts); the army men game changes nothing
overlay(UI, UI_CHANGES)

/** Every string in UI by its dotted path, like 'ops.soon'. */
export function uiAt(path: string): string {
  const v = path.split('.').reduce((o: any, k) => o?.[k], UI)
  return typeof v === 'string' ? v : `[${path}]`
}

/** One of the words above, with its blanks filled in. */
export const ut = (path: string, blanks: Record<string, string | number> = {}): string => line(uiAt(path), blanks)

const esc = (s: string) => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!)

/** Already-filled text as HTML: **bold**, {tap} / {Tap} / {drag on} / {Drag on} as the words main.ts swaps for the device,
 *  and {phone:words} / {laptop:words}, shown only on that kind of device. */
export function richHtml(text: string): string {
  return esc(text)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/\{phone:([^}]*)\}/g, '<span class="dev-touch">$1</span>')
    .replace(/\{laptop:([^}]*)\}/g, '<span class="dev-mouse">$1</span>')
    .replace(/\{(tap|Tap)\}/g, (_, w) => `<span class="tap-word">${w}</span>`)
    .replace(/\{(drag on|Drag on)\}/g, (_, w) => `<span class="order-word${w[0] === 'D' ? ' cap' : ''}">${w}</span>`)
}

/** One of the words above with its blanks filled in, as HTML. */
export const utHtml = (path: string, blanks: Record<string, string | number> = {}): string => richHtml(ut(path, blanks))

/** Fill every element marked data-ui="group.key" (words) or data-ui-html (with bold and tap words) under root. */
export function applyUiText(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>('[data-ui]').forEach(el => { el.innerHTML = utHtml(el.dataset.ui!) })
}
