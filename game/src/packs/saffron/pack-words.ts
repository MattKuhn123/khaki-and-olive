// SAFFRON & VIOLET's own wording, as changes on top of the army men game's: only the lines it rewords.
// The voice (Matt 2026-12-24): a touch of court. Short lines from your marshal, who calls the player "my lord".
// Any line not listed here stays the army men game's, so new lines added later reach this pack too.
/** Radio lines and map words (lines.ts LINES), in the same shape, only the ones changed. */
export const LINES_CHANGES = {
  orders: {
    move: 'At once, my lord.', attack: 'To arms!', defend: 'We stand here.', defendArmor: 'We wait here.',
    suppress: 'Loose at will!', flank: 'Around their side!', escort: 'We ride with them.',
  },
  squad: {
    inPosition: 'We are in place.', inCover: 'Behind the wall, my lord.', fresh: 'Fresh men, my lord.', arrived: '{unit}, at your service.',
    manDown: 'We lost a man. {n} left.', shellHit: 'A rider is down! {n} left.', burning: 'Fire! We are burning!', targetDown: 'He is down.',
    onFlank: 'We are on their side. Strike now!', capture: 'We are at the {place}. It will be ours!', crate: 'Their bread and bandages are ours!', cpCrate: 'A royal chest! It is ours.',
  },
  sector: {
    attack: 'We march on {s}!', defend: 'We march to hold {s}.', arriveAttack: 'We are in {s}. Drive them out!', arriveDefend: 'We are in {s}, watching.',
    clear: '{s} is clear. We hold it!', clearArmor: '{s} is clear. We wait here.', contact: 'Violet banners at {s}!', pinned: 'Hard pressed in {s}!',
  },
  merged: {
    contact: 'Violet banners at {s}!', pinned: 'Hard pressed in {s}!', clear: '{s} is clear. We hold it!', clearArmor: '{s} is clear. We wait here.',
    inAttack: 'We are in {s}. Drive them out!', inDefend: 'We are in {s}, watching.', down: 'We are losing men!', fresh: 'Fresh men, my lord.', arrive: 'More men are here, my lord.',
  },
  requests: {
    armor: 'Knights upon us in {s}! Send {power}!', losing: 'They are cutting us down in {s}! Send {power}, quickly!', pinned: 'We are held fast in {s}! Send {power}!',
    blind: 'Arrows in {s}, and we cannot see from where! Send {power}!', gone: 'No help is coming. Stand fast!',
  },
  command: {
    tankLost: 'We lost our knights!', oliveTankRocket: 'Their knight is unhorsed!', oliveTank: 'Their knight is unhorsed!',
    lostAlly: 'We lost {squad}, my lord.', lostSpecial: 'We lost {squad}, my lord.', lostRifles: 'We lost {squad}, my lord.',
    captured: 'The {place} is ours, my lord! Hold it!', retaken: 'They took back the {place}, my lord!', losing: 'My lord, the {place} is slipping!',
    baseOverrun: 'They are in our camp!', baseThreat: 'My lord, they march on our camp!',
    crateDropped: 'They dropped bread and bandages, my lord. Take them.', cpDropped: 'They dropped a royal chest, my lord. Take it.',
    everyoneIn: 'Every last man! Forward!', outOfReserves: 'There is no one left to send, my lord.',
  },
  mission: {
    nextObjective: 'Well held, my lord. Now the {place}, at {s}.',
    wave: 'My lord, they come from {s}!', waveWith: 'My lord, they come from {s}, with {with}!',
    cutOff: 'They cannot cross at {s}, my lord.', cutOffArmor: 'Their knights cannot cross at {s}.', cutOffMen: 'Their footmen cannot cross at {s}.',
    charges: 'Torches to the {target}! Keep the enemy off them for {secs} seconds!', targetBurning: 'The {target} is burning, my lord! {left} left.', lastTarget: 'The {target} is burning, my lord! That was the last of them!',
    greatFirst: 'The great trebuchet has seen us! Off the mark, all of you!', greatAim: 'Another one, my lord! Off the mark!', greatDown: 'The great trebuchet is ours, my lord. I do not know what to do with it.',
    convoyTruckDown: 'A wagon is lost! {n} left. We need {need}!', convoyFinished: 'Another wagon gone. The bread will not come through.',
  },
  banners: {
    firstWave: { title: 'The violet host', text: 'They come from {s}.' },
    convoyArmor: { title: 'Riders', text: 'Knights are coming for the wagons.' },
    armor: { title: 'Riders', text: 'Knights are coming. Pikes forward!' },
    great: { title: 'The great trebuchet', text: 'The ground is marked before it lands. Do not be there.' },
    nextObjective: { title: 'Take the {place}', text: 'Now take the {place} in {s}.' },
    everyoneIn: { title: 'Every last man', text: 'That is all we have, my lord. Make it count.' },
  },
  convoy: {
    contact: 'Violet banners near the wagons! We wait until the road is clear.', escort: 'We need men beside us before we roll.', outpost: 'They still hold the place ahead. Take it and we roll in.',
    arrived: 'The wagons are in. There will be bread tonight!', go: 'The road is clear. We roll.',
  },
  convoyStatus: { contact: 'HALTED: ENEMY NEAR', escort: 'WAITING FOR MEN', outpost: 'WAITING: TAKE THE PLACE', arrived: 'BREAD DELIVERED' },
  allies: { hunting: 'Pikes forward! We will see to their knights!', huntDone: 'Their knights are down. {squad} march home.' },
  jobs: { blowBridge: { order: 'To the bridge, my lord!', start: 'We are cutting the timbers. Keep them off us!', done: 'The bridge is down, my lord!', callout: 'THE BRIDGE IS DOWN' } },
  siege: { aim: 'We have the range, my lord.', gate: 'To the gate!', wall: 'To the wall!', breach: 'THE WALL IS DOWN', gateDown: 'THE GATE IS DOWN', gateOpen: 'The gate is down, my lord! In, all of you!', wayIn: 'The wall is open, my lord! In, all of you!', gateLost: 'They have broken our gate, my lord! Stand in the gap!', wallLost: 'They have broken our wall, my lord! Stand in the gap!' },
  // no word for each man down: in a sword fight they fall close together, and the words hid the fight
  callouts: {
    oliveDown: '', manDown: '', specialLost: '',
    contact: 'TO ARMS', pinned: 'HELD FAST', riflemenArrived: 'MEN-AT-ARMS ARRIVED', multiKill: '{n} AT A STROKE', megaKill: '{n} AT A STROKE',
    targetDestroyed: '{target} BURNS', truckLost: 'WAGON LOST', convoyHalted: 'WAGONS HALTED',
    tankLost: 'KNIGHT LOST', oliveTank: 'KNIGHT UNHORSED', captured: 'TAKEN', patchedUp: 'BANDAGED', manBack: '+{n} BACK ON THEIR FEET', cp: '+{n} FAVOR',
  },
  speakers: { hq: 'Marshal', convoy: 'Wagons', convoyBadge: 'W' },
  status: { pinned: 'Held fast', cover: 'Behind cover' },
}
/** Menu and screen words (ui-text.ts UI), in the same shape, only the ones changed. */
export const UI_CHANGES = {
  panels: {
    // a squad is a regiment here (Matt 2026-12-25)
    allSub: 'every regiment',
    everyoneSub: '{n} regiments',
    everyoneSub1: '1 regiment',
    squads: 'Regiments', radio: 'Heralds', paratroopers: 'Men', everyoneHelp: 'All in: all your reserves come now, as men-at-arms. Nobody comes after them.', cpLabel: 'favor' },
  map: { startPost: 'Saffron camp · Command tent', startConvoy: 'Saffron camp · Wagons', post: '{name} · Muster', convoyPost: 'Wagons' },
  chips: { trucks: 'Wagons: {n}/{total}', targets: 'Workshops left: {n}/{total}', trucksIn: 'Wagons: {n}/{total} · {done} in', convoy: 'Wagons: {state} · {n}%' },
  tips: {
    selectTouch: 'Tap a regiment card, then tap the ground on the map.',
    selectMouse: 'Click a regiment card, then right-click the ground on the map.',
    reinforce: 'Each new regiment uses up some of your reserves.',
    requestTitle: 'A regiment wants support',
    allies: "The pulsing regiments are on your side, but don't take your orders.",
    manyTitle: 'Pick several regiments',
    manyTouch: 'Hold open ground and sweep. Double-tap a regiment card for all its type.',
    manyMouse: 'Hold the left button on open ground and sweep over them. Double-click a regiment for all its type.',
    pickFirst: 'Pick a regiment to give orders, or hold to sweep up several. Two fingers move the map.',
    postsTouch: "Tap a place's name tag to send fresh men there.", postsMouse: "Click a place's name tag to send fresh men there.",
    crate: 'Send a regiment over it. A plus heals them, a star gives favor.',
  },
  // no name, no tab: Skirmish waits until this game has more grounds and units
  ops: { tabSkirmish: '', tabIntel: "Clerk's book", header: 'Your war tent', tapToOpen: 'Tap a battle to hear your marshal.' },
  /** The royal clerk's inventory: odd things found on the field, written up with care. He is always wrong about them. */
  intel: {
    title: "The clerk's book", count: 'Entries {on} of {n}', empty: 'The clerk has written nothing yet.', hint: 'Drag to turn it, pinch to look closer',
    guess: 'The royal clerk writes:',
  },
  brief: { stamp: 'Sealed', back: '‹ Battles', quartermaster: 'Stores' },
  manual: {
    screenReserves: '**Reserves.** New regiments use these up.',
    screenSquads: '**Your regiments.** One dot per man.',
    screenNext: '**On the way.** The next regiments, and how long they take.',
    selOneWhat: 'Select one regiment',
    selOneHow: '{Tap} its regiment card{phone:, or the regiment itself while nothing is selected}{laptop:, click it on the map, or press its number key}.',
    selAreaWhat: 'Select several regiments at once',
    selTypeWhat: 'Select every regiment of one type',
    selTypeHow: 'Double-{tap} its {phone:card}{laptop:card, or the regiment itself}.',
    selAllWhat: 'Select every regiment',
    orderWhat: 'Send the picked regiments to a spot',
    escortHow: '{phone:Press and hold on it}{laptop:Right-click it}. The regiment sticks close and defends it.',
    unpickHow: "{phone:Tap the picked regiment's card again.}{laptop:Click open ground, press Esc, or click the picked regiment's card again.}",
    flares: '**Regiments asking for help:** a regiment in trouble marks the spot on the map with the icon of the support it wants. Send that support there if you like. The marker goes away on its own.',
    screenPoints: '**Favor.** Earned by fighting.', screenPowers: '**Support.** ★ is the cost in favor.',
    rifleName: 'Men-at-arms', rifleCounters: 'Generalist',
    mgName: 'Archers', mgCounters: 'Pikemen',
    bazookaName: 'Pikemen', bazookaCounters: 'Knights',
    tankName: 'Knights', tankCounters: 'Archers',
    flameName: 'Fire-pots', flameCounters: 'Men in a crowd',
    jobWhat: 'Break down a wall, a gate or a bridge', jobHow: 'Pick the ram, the catapult or the sappers, then {phone:tap}{laptop:right-click} what you want down. Only sappers can cut a timber bridge.', escortWhat: 'Guard the wagons',
    reinforcements: "When fresh men arrive, they use some of your reserves. Lose everyone with no reserves left and the battle is lost. If you hold more than one place, {Tap} its name tag to choose where fresh men arrive.",
    crates: 'Beaten enemies sometimes leave crates behind, knights most of all. Walk a regiment over one to take it. Green plus: heals the regiment and brings back lost men. Blue star: more favor.',
    supportBody: '{Tap} one, then {tap} the map. Some recharge over time. The others cost favor, which you earn by fighting, taking places and picking up blue star crates. The star by the buttons shows how much you have.',
    everyone: '**All in:** this button turns up when your reserves are nearly gone. It brings all of them at once, as men-at-arms, but nobody comes after them. You can do it once per battle.',
    aiming: '**Aiming:** for burning pitch and trebuchets, press and drag the way the shots should fall. For an arrow storm, press and drag outward to spread the arrows wider.',
  },
  qm: {
    squadsHead: 'REGIMENTS',
    top: 'Stores', form: 'Under seal', from: 'The royal stores', title: 'What the crown sends', operation: 'Battle:' },
  report: {
    reservesLostText: 'Every regiment is gone and there is nobody left to send. Keep your regiments in cover and alive.',
    rescueHow: 'Freed every cut-off regiment',
    top: 'Your war tent', form: 'Under seal', title: 'After the battle', operations: 'Battles',
    holdWonText: 'Every place is ours, my lord, and the violet host is broken.', holdWonQuiet: 'Every place is ours, my lord.',
    escortWon: 'The bread is through', escortWonText: '{n} of {total} wagons made it, my lord.', convoyLost: 'The wagons are lost', convoyLostText: 'Too many wagons were lost. Clear the lanes ahead of them, then keep men on the road.',
    surviveWon: 'We held', surviveWonText: 'You held out for {t}, my lord. They will not try again.',
    intelNew: "In the clerk's book: {name}", convoyName: 'Every last loaf', convoyHow: 'Every wagon arrived',
    baseLostText: 'The enemy took your camp. Keep a regiment at home when they march.',
    busterName: 'Unhorsed', busterHow: 'Pikemen brought down 2+ knights',
    bombsName: 'Falling stones', bombsHow: 'Trebuchets crushed 5+', rainName: 'Black sky', rainHow: 'An arrow storm felled 5+', bigGunName: 'The charge', bigGunHow: 'Knights took a place alone',
  },
}
