// Every word the menus and screens say that isn't a radio line: the top bar and panels, the
// operations list and skirmish sheet, the briefing and its manual, the requisition form, the pause
// folder, the after-action report and its medals. One place, so the menus lab (/menus/) can
// reword them. Send to game writes the new wording back into this file.
// Words in {braces} are filled in by the game ({n} a number, {name} a name...). {tap}, {Tap},
// {drag on} and {Drag on} become the right word for the device (tap or click, drag on or right-drag on),
// and **double stars** make bold. src/data/ui-info.ts says where each one shows and which blanks it may use.
// Not here: radio lines and map words (lines.ts, radio lab), support power names and hints (powers.ts),
// mission names, briefings and boot camp drills (map lab), unit names (units lab), the title screen (title lab).
import { line } from './lines'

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
    lost: 'Specials lost: {n}',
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
    orderTouch: 'Drag on the ground: length = how far they roam, direction = where they face.',
    orderMouse: "Right-drag on the ground: the drag's length is how far they may roam, its direction is where they face.",
    reinforceTitle: 'Reinforcements',
    reinforce: 'Fresh squads arrive on their own and use up your reserves. Run out with nobody left and the mission is lost.',
    postsTitle: 'Pick where they arrive',
    postsTouch: "Tap a command post's name tag to send fresh squads there.",
    postsMouse: "Click a command post's name tag to send fresh squads there.",
    pickFirst: 'Pick a squad to give orders, or hold to sweep up several. Two fingers move the map.',
    flareUp: '**Flare up!** {Tap} {power} again to hit the flare, or {tap} the map to aim it yourself.',
    flareWants: '**{squad} wants {power}.** {Tap} the flashing button to see the flare.',
    drill: '**Drill:** {text}',
  },
  /** The operations list: the campaign index, one chapter per tab, with boot camp and Skirmish slips above. */
  ops: {
    header: 'Khaki Command · Operations',
    bootCamp: 'Boot camp',
    bootDone: 'done ✓',
    bootStart: 'start here →',
    skirmishSlip: 'Skirmish',
    skirmishSub: 'A new fight every time',
    slipOpen: 'open',
    slipGo: '→',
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
  backup: {
    open: 'Backup',
    title: 'Progress backup',
    hint: 'Copy this code somewhere safe. Paste a code here to bring your progress to this device.',
    copy: 'Copy code',
    copied: 'Copied ✓',
    restore: 'Restore',
    sure: 'Replace this device\'s medals?',
    done: 'Restored {n} operations.',
    empty: 'Paste a code first.',
    notCode: 'That is not a backup code.',
    broken: 'That code is damaged.',
    close: 'Close',
  },
  /** The ending after the campaign's last operation has no words of its own; only the playtest link. */
  ending: {
    watch: 'Watch the ending',
  },
  /** The Skirmish sheet (a random battle). */
  skirmish: {
    back: '‹ Campaign',
    title: 'Skirmish',
    ground: 'Ground',
    goal: 'Goal',
    forces: 'Enemy forces',
    any: 'Any',
    hold: 'Hold',
    destroy: 'Destroy',
    escort: 'Escort',
    survive: 'Survive',
    light: 'Light',
    normal: 'Normal',
    heavy: 'Heavy',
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
    eyebrowTraining: 'Training · Boot camp',
    eyebrowFieldTest: '{biome} · Field test',
    eyebrow: 'Chapter {num} · {tab}',
    stamp: 'Orders',
    foot: 'MG › Bazooka › Tank › MG',
    tabMission: 'Mission',
    tabUnits: 'Units',
    tabOrders: 'Orders',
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
    rifleCounters: 'Nobody in particular',
    mgName: 'MG team',
    mgCounters: 'Bazookas',
    bazookaName: 'Bazookas',
    bazookaCounters: 'Tanks',
    tankName: 'Tank',
    tankCounters: 'MG teams',
    flameName: 'Flamer',
    flameCounters: 'Men in cover',
    reinforcements: "Reinforcements arrive on their own. Each squad that comes in uses some of your reserves (the Reserves chip along the top); a heavier squad costs more. Lose everyone with no reserves left and the mission is lost. Hold more than one command post? {Tap} a post's name tag to pick where they come in.",
    ordersTitle: 'Orders',
    step1: '{Tap} a squad',
    step2: '{Drag on} the ground',
    step3: 'Let go',
    ordersBody: "Pick a squad, then {drag on} the exact spot you want, starting the drag there: the drag's length is how far the squad may roam from the spot, and its direction is the way they face. They go there, hunt any enemy inside the circle, then hold. Holding still without dragging gives a tight circle. {phone:Two fingers move the map.} {Tap} open ground (or a picked squad's card again) to unpick it. {laptop:Esc works too.} To pick several squads, unpick first, then {phone:hold on the map}{laptop:hold the left button on the map}: a circle grows; slide to paint it over them and let go. Double-{tap} a squad or its card to pick every squad of that type. The map's sectors (letters across the top, numbers down the side) are how the radio and briefings name places.",
    orderHead: 'Order',
    whatHead: 'What the squad does',
    spotName: 'Spot and drag',
    spotWhat: "Runs to the spot, shooting on the move. Machine gunners pin, riflemen sneak round enemies behind cover, the rest charge anyone inside the circle. Once it's clear they hold the spot facing your arrow. The circle shows orange.",
    escortName: 'Your tank or truck',
    escortWhat: '{phone:Hold your finger on it}{laptop:Right-click it} to escort it: the squad sticks close and shoots anything that comes near.',
    supportTitle: 'Support powers',
    supportBody: '{Tap} a power, then {tap} the map. Timer powers recharge. Big booms cost command points (CP), earned by killing, capturing and surviving waves. They only hurt the enemy.',
    aiming: '**Aiming:** for an airstrike or napalm, press and drag the way the plane should fly. For artillery, press and drag outward to spread the shells wider.',
    flares: "**Flares:** a squad in trouble pops a red flare and asks for a power, and that power's button flashes. {Tap} it once to see the flare, and again to drop the power on it.",
    powerHead: 'Power',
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
    from: 'Khaki Command · Supply',
    title: 'Requisition of support',
    operation: 'Operation:',
    supportHead: 'SUPPORT',
    issueHead: 'COST',
    issuedNote: 'Issued for this mission. Nothing to fill in: just press Play.',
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
    sharpness: 'Sharpness: {level}',
    sharp: 'sharp',
    medium: 'medium',
    fast: 'fast',
    take: 'Take the {name}',
    hold: 'Hold the {name}',
    quit: 'Quit',
    restart: 'Restart',
    sure: 'Confirm?',
    play: 'Play',
  },
  /** The after-action report: Form AAR-1, medals and commendations. */
  report: {
    top: 'Khaki Command',
    form: 'Form AAR-1',
    title: 'After-action report',
    eyebrowTraining: 'Training',
    eyebrowFieldTest: '{biome} · Field test',
    eyebrow: '{tab} · Chapter {num}',
    secured: 'Secured',
    failed: 'Failed',
    time: 'Time',
    specialsLost: 'Specials lost',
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
    thriftVal: '{n} specials lost',
    thriftBronze: 'Bronze: {n} or fewer',
    thriftSilver: 'Silver: {n} or fewer',
    thriftGold: 'Gold: {n} or fewer',
    busterName: 'Tank buster',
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
    gruntName: 'Grunt work',
    gruntHow: 'Win with riflemen only',
  },
}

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
