// What the radio lab says about each line in lines.ts: when it plays, which blanks it may use,
// and how it reaches you. Not settings: the wording itself lives in lines.ts.
// A rulebook test (test/lines.test.ts) checks every line here has its entry and uses only its blanks.
import type { RadioKind } from '../sim/types'

/** How a line reaches the player.
 *  act: red line stuck on top of the radio with an alarm. news: HQ, always shown.
 *  chat: squad chatter, folded and thinned when busy. order: a squad answering your order.
 *  word: a word that pops up on the map. banner: big banner across the map. status: a squad card's word. */
export type LineHow = 'act' | 'news' | 'chat' | 'order' | 'word' | 'banner' | 'status'

export interface LineInfo { when: string; blanks?: string[]; how?: LineHow; kind?: RadioKind; from?: string }
export interface GroupInfo { title: string; note: string; how: LineHow; from?: string; kind?: RadioKind; lines: Record<string, LineInfo> }

/** Made-up values the lab puts in the blanks to show a line as it would read. */
export const SAMPLE: Record<string, string> = {
  s: 'C3', n: '3', squad: 'Rifles 2', unit: 'Bazookas', place: 'Well', power: 'artillery', target: 'Fuel dump',
  left: 'Two targets', code: 'GIANTS', secs: '20', need: '3', with: 'a tank, machine guns', other: 'Rifles 3',
}
/** What each blank stands for, for the lab's help line. */
export const BLANK_HELP: Record<string, string> = {
  s: 'a sector, like C3', n: 'a number', squad: "a squad's name", unit: 'a unit type, like Bazookas', place: "an objective's name",
  power: 'the support asked for', target: "a target's name", left: 'how many are left, in words', secs: 'seconds', need: 'how many must get through',
  with: 'what comes with the wave', code: 'a cheat code, like GIANTS', other: "a second squad's name",
}

export const LINE_INFO: Record<string, GroupInfo> = {
  orders: {
    title: 'Order replies', note: 'A squad answers the moment you give an order. Always shown, never thinned.', how: 'order', from: 'Rifles 1', kind: 'order',
    lines: {
      move: { when: 'Ordered to a spot (plain move).' },
      attack: { when: 'Ordered to attack a spot or an enemy.' },
      defend: { when: 'Ordered to hold a spot.' },
      defendArmor: { when: 'A tank ordered to hold a spot.', from: 'Tank 1' },
      suppress: { when: 'An MG team ordered at enemies: it pins them.', from: 'MG 1' },
      flank: { when: 'Riflemen told to hit enemies behind cover: they go round.' },
      escort: { when: 'Ordered to stick with a tank or truck.' },
    },
  },
  squad: {
    title: 'Squad chatter', note: 'Your squads talking about themselves. Chatter is thinned when the radio is busy.', how: 'chat', from: 'Rifles 2',
    lines: {
      inPosition: { when: 'A squad reaches the spot you sent it to (attack orders).', kind: 'order' },
      inCover: { when: 'A squad reaches a spot you told it to move to or hold.', kind: 'order' },
      fresh: { when: 'A new rifle squad comes in from reserves.' },
      arrived: { when: 'A special squad arrives that has no line of its own below.', blanks: ['unit'] },
      manDown: { when: 'A rifleman is killed and the squad still has men.', blanks: ['n'] },
      shellHit: { when: 'A shell or rocket kills one of them.', blanks: ['n'] },
      burning: { when: 'A flamer kills one of them.' },
      lostOne: { when: 'A special squad (MG, bazookas…) loses a man.', blanks: ['n'], from: 'Bazooka 1' },
      lostGuard: { when: 'The tank or truck a squad was escorting is gone.', kind: 'loss' },
      targetDown: { when: 'The enemy a squad was told to attack is dead.', kind: 'good' },
      onFlank: { when: 'Riflemen sent round the side reach the flank.', kind: 'contact' },
      capture: { when: 'A squad starts taking an objective.', blanks: ['place'] },
      crate: { when: 'A squad picks up a health crate the enemy left behind.', kind: 'good' },
      cpCrate: { when: 'A squad picks up a crate of support points.', kind: 'good' },
    },
  },
  sector: {
    title: 'Sector talk', note: 'Squads naming the sector they are in.', how: 'chat', from: 'Rifles 1',
    lines: {
      attack: { when: 'Old sector orders (bots and scripts still use them): heading in to attack.', blanks: ['s'] },
      defend: { when: 'Old sector orders: heading in to hold.', blanks: ['s'] },
      arriveAttack: { when: 'Old sector orders: arrived, clearing it.', blanks: ['s'] },
      arriveDefend: { when: 'Old sector orders: arrived, holding.', blanks: ['s'] },
      clear: { when: 'A squad clears its sector of olive.', blanks: ['s'] },
      clearArmor: { when: 'A tank clears its sector of olive.', blanks: ['s'], from: 'Tank 1' },
      contact: { when: 'A squad spots olive and opens fire. Also pops CONTACT on the map.', blanks: ['s'], kind: 'contact' },
      pinned: { when: 'Half a squad or more is pinned down.', blanks: ['s'] },
    },
  },
  merged: {
    title: 'Folded chatter', note: 'Several squads saying the same thing within a few seconds fold into one line. {s} lists every sector, like C3, D4.', how: 'chat', from: 'Rifles 1 & Rifles 2',
    lines: {
      contact: { when: 'Several squads call contact.', blanks: ['s'], kind: 'contact' },
      pinned: { when: 'Several squads pinned.', blanks: ['s'] },
      clear: { when: 'Several squads clear their sectors.', blanks: ['s'] },
      clearArmor: { when: 'Several tanks clear their sectors.', blanks: ['s'] },
      inAttack: { when: 'Old sector orders: several squads arrive to attack.', blanks: ['s'] },
      inDefend: { when: 'Old sector orders: several squads arrive to hold.', blanks: ['s'] },
      down: { when: 'Several squads lose men at once.' },
      fresh: { when: 'Several fresh rifle squads come in at once.' },
      arrive: { when: 'Several specials arrive at once.', kind: 'arrive' },
    },
  },
  requests: {
    title: 'Squads asking for support', note: 'A squad in trouble marks the map with the support it wants. The red line stays as long as the marker.', how: 'act', from: 'Rifles 3',
    lines: {
      armor: { when: 'An olive tank is on them.', blanks: ['s', 'power'] },
      losing: { when: 'They are losing men fast.', blanks: ['s', 'power'] },
      pinned: { when: 'They are pinned and cannot move.', blanks: ['s', 'power'] },
      blind: { when: 'Shot at by olive they cannot see.', blanks: ['s', 'power'] },
      gone: { when: 'The marker ran out unanswered.', how: 'chat' },
    },
  },
  command: {
    title: 'HQ: news', note: 'Losses, kills and objectives. HQ always gets through.', how: 'news', from: 'HQ',
    lines: {
      tankLost: { when: 'One of your tanks is destroyed.', kind: 'loss' },
      oliveTankRocket: { when: 'Bazookas kill an olive tank.', kind: 'good' },
      oliveTank: { when: 'Anything else kills an olive tank.', kind: 'good' },
      lostAlly: { when: 'A khaki ally squad (blue-gray) is wiped out.', blanks: ['squad'], kind: 'loss' },
      lostSpecial: { when: 'One of your special squads is wiped out.', blanks: ['squad'], kind: 'loss' },
      lostRifles: { when: 'One of your rifle squads is wiped out.', blanks: ['squad'], kind: 'loss' },
      truckDown: { when: 'An olive truck is destroyed (empty).', kind: 'good' },
      truckDownAboard: { when: 'An olive truck is destroyed with men aboard.', blanks: ['n'], kind: 'good' },
      captured: { when: 'You take an objective.', blanks: ['place'], kind: 'good' },
      retaken: { when: 'Olive takes back one of your objectives.', blanks: ['place'], how: 'act' },
      losing: { when: 'Olive starts taking one of your objectives.', blanks: ['place'], how: 'act' },
      baseOverrun: { when: 'Olive overruns your trucks (the base point).', how: 'act' },
      baseThreat: { when: 'Olive starts taking your trucks (the base point).', how: 'act' },
      diceOn: { when: 'The DICEROLL code rolls a new random code on (every 30 seconds).', blanks: ['code'] },
      diceOff: { when: 'The DICEROLL code has nothing left to roll.' },
      cpDropped: { when: 'The first crate of support points the enemy leaves behind in a battle.', kind: 'good' },
      crateDropped: { when: 'The first health crate the enemy leaves behind in a battle.', kind: 'good' },
      everyoneIn: { when: 'You press All in: all the reserves come at once.', kind: 'arrive' },
      outOfReserves: { when: 'No squad left and reserves can\'t pay for another: the mission is lost.', kind: 'loss' },
      uavDown: { when: 'Flak shoots down your UAV.', kind: 'loss' },
      dropDown: { when: 'Flak shoots down the supply plane.', kind: 'loss' },
      dropMissed: { when: 'A supply drop lands with nobody near to grab it.', kind: 'arrive' },
      flakCrewDown: { when: 'An olive flak gun\'s crew is killed.', kind: 'good' },
      flakScrap: { when: 'An olive flak gun is blown up.', kind: 'good' },
    },
  },
  air: {
    title: 'Pilots', note: 'Planes hit by flak, and the gunship.', how: 'chat',
    lines: {
      transportHit: { when: 'Flak hits the paratroop transport.', from: 'Transport', kind: 'loss' },
      planeHit: { when: 'Flak hits a bomber or napalm plane.', from: 'Bomber', kind: 'loss' },
      gunshipDone: { when: 'The gunship has used its time and leaves.', from: 'Gunship' },
      gunshipDown: { when: 'The gunship is shot down.', from: 'Gunship', kind: 'loss' },
      gunshipBreak: { when: 'The gunship takes fire and breaks off.', from: 'Gunship', kind: 'contact' },
    },
  },
  mission: {
    title: 'HQ: map goals and enemy steps', note: 'Lines from map goals and enemy (olive) steps, on every map made in the map lab.', how: 'act', from: 'HQ',
    lines: {
      nextObjective: { when: 'Hold-then-take maps: held long enough, on to the next objective.', blanks: ['place', 's'], how: 'news', kind: 'good' },
      wave: { when: 'An olive wave comes in (riflemen only).', blanks: ['s'] },
      waveWith: { when: 'An olive wave comes in with heavier kit.', blanks: ['s', 'with'] },
      cutOff: { when: 'A wave can\'t reach the fight at all (a bridge is down).', blanks: ['s'], how: 'news', kind: 'good' },
      cutOffArmor: { when: 'A wave\'s tanks can\'t reach the fight.', blanks: ['s'], how: 'news', kind: 'good' },
      cutOffMen: { when: 'A wave\'s infantry can\'t reach the fight.', blanks: ['s'], how: 'news', kind: 'good' },
      beamCharging: { when: 'The light rig starts to charge another sweep.' },
      beamFirst: { when: 'The light rig charges its first sweep.' },
      beamDown: { when: 'The light rig is destroyed.' },
      mortarsAt: { when: 'An olive step drops mortars on a spot.', blanks: ['s'] },
      mortarsOn: { when: 'You take an objective olive has zeroed in on.', blanks: ['place'] },
      mortarsConvoy: { when: 'Olive mortars walk onto the convoy.' },
      mortars: { when: 'Olive mortars walk onto what you hold.' },
      targetBurning: { when: 'Destroy maps: a target is blown, more are left.', blanks: ['target', 'left'], how: 'news', kind: 'good' },
      lastTarget: { when: 'Destroy maps: the last target is blown.', blanks: ['target'], how: 'news', kind: 'good' },
      charges: { when: 'Destroy maps: your men start setting charges on a target.', blanks: ['target', 'secs'] },
      convoyBridgeGone: { when: 'Escort maps: the bridge on the convoy\'s road is blown.', how: 'news', kind: 'loss' },
      bridgeDownOurs: { when: 'You blow a bridge.', how: 'news', kind: 'good' },
      bridgeDownTheirs: { when: 'Olive blows a bridge.', how: 'news', kind: 'loss' },
      sappers: { when: 'Olive sappers reach a bridge.', blanks: ['s'] },
      sappersMoving: { when: 'Olive sappers set off for a bridge.', blanks: ['s'] },
      bridgeHits: { when: 'A bridge olive wants starts taking damage.' },
      reveal: { when: 'You take an objective that shows every olive for a while.', blanks: ['secs'], how: 'news', kind: 'good' },
      convoyTruckDown: { when: 'Escort maps: a convoy truck is lost, enough are left.', blanks: ['n', 'need'], how: 'news', kind: 'loss' },
      convoyFinished: { when: 'Escort maps: too few trucks left to win.', how: 'news', kind: 'loss' },
    },
  },
  banners: {
    title: 'Banners', note: 'A big title and a line under it across the map, at turning points. A map\'s own olive steps can set their own.', how: 'banner',
    lines: {
      'beam.title': { when: 'The light rig charges its first sweep (title).' },
      'beam.text': { when: 'The light rig charges its first sweep (line under it).' },
      'firstWave.title': { when: 'The first olive wave (title).' },
      'firstWave.text': { when: 'The first olive wave (line under it).', blanks: ['s'] },
      'armor.title': { when: 'The first wave with tanks (title).' },
      'armor.text': { when: 'The first wave with tanks (line under it).' },
      'convoyArmor.title': { when: 'Escort maps: a tank comes for the convoy (title).' },
      'convoyArmor.text': { when: 'Escort maps: a tank comes for the convoy (line under it).' },
      'nextObjective.title': { when: 'Hold-then-take maps: on to the next objective (title).', blanks: ['place'] },
      'nextObjective.text': { when: 'Hold-then-take maps: on to the next objective (line under it).', blanks: ['place', 's'] },
      'everyoneIn.title': { when: 'You press All in (title).' },
      'everyoneIn.text': { when: 'You press All in (line under it).' },
      'mortarsOn.title': { when: 'You take an objective olive has zeroed in on (title).', blanks: ['place'] },
      'mortarsOn.text': { when: 'Same (line under it).', blanks: ['place'] },
    },
  },
  convoy: {
    title: 'Convoy', note: 'The convoy on escort maps says why it stopped or that it rolls again.', how: 'chat', from: 'Convoy',
    lines: {
      contact: { when: 'Halts: olive near the trucks.', kind: 'contact' },
      escort: { when: 'Waits: no khaki squad close enough to escort it.' },
      outpost: { when: 'Waits: the outpost ahead is still olive.' },
      traps: { when: 'Halts: tank traps across the road.' },
      arrived: { when: 'Reaches the end of the road.', kind: 'good' },
      go: { when: 'Rolls again.', kind: 'order' },
    },
  },
  convoyStatus: {
    title: 'Convoy card', note: 'The word on the convoy\'s squad card.', how: 'status',
    lines: {
      contact: { when: 'Halted by olive.' }, escort: { when: 'Waiting for an escort.' }, traps: { when: 'Halted by tank traps.' },
      outpost: { when: 'Waiting for the outpost.' }, arrived: { when: 'Delivered.' }, go: { when: 'Rolling.' },
    },
  },
  siege: {
    title: 'Breaking into a fort', note: 'Only in games with siege engines: the answer when you send one at a wall, the word on the map when a wall falls, and HQ when there is a way in.', how: 'chat', from: 'Ram 1',
    lines: {
      aim: { when: 'A catapult is sent at a wall.', how: 'order', kind: 'order' },
      gate: { when: 'A ram (or men with swords) is sent at a gate.', how: 'order', kind: 'order' },
      wall: { when: 'A ram is sent at a wall.', how: 'order', kind: 'order' },
      breach: { when: 'A stretch of wall falls.', how: 'word' },
      gateDown: { when: 'A gate falls.', how: 'word' },
      gateOpen: { when: 'HQ: the gate is down.', from: 'HQ', how: 'news', kind: 'good' },
      wayIn: { when: 'HQ: the first stretch of wall is down.', from: 'HQ', how: 'news', kind: 'good' },
      gateLost: { when: 'HQ: the enemy broke a gate of your own fort.', from: 'HQ', how: 'news', kind: 'loss' },
      wallLost: { when: 'HQ: the enemy broke through the wall of your own fort.', from: 'HQ', how: 'news', kind: 'loss' },
    },
  },
  jobs: {
    title: 'Engineer jobs', note: 'Engineers answer the order, say when they start, and call it done (with a word on the map).', how: 'chat', from: 'Engineers 1',
    lines: Object.fromEntries((['blowBridge', 'blowBld', 'gate', 'rebuild', 'mines', 'cut', 'traps'] as const).flatMap(k => {
      const what = { blowBridge: 'blow a bridge', blowBld: 'blow a building', gate: 'open a gate', rebuild: 'fix a broken bridge', mines: 'clear a minefield', cut: 'cut barbed wire', traps: 'blow tank traps' }[k]
      return [
        [`${k}.order`, { when: `Ordered to ${what}.`, how: 'order', kind: 'order' }],
        [`${k}.start`, { when: `Start work: ${what}.`, kind: 'order' }],
        [`${k}.done`, { when: `Done: ${what}.`, kind: 'good' }],
        [`${k}.callout`, { when: `Done: ${what} (map word).`, how: 'word' }],
      ] as [string, LineInfo][]
    })),
  },
  allies: {
    title: 'Allies', note: 'Khaki squads in the field you don\'t control (blue-gray).', how: 'chat', from: 'Hatchet Team',
    lines: {
      coming: { when: 'An ally squad joins partway through.', blanks: ['squad', 's'], from: 'HQ', how: 'news', kind: 'arrive' },
      cutOff: { when: 'An ally squad is cut off and needs rescuing.', blanks: ['squad', 's'], from: 'HQ', how: 'act' },
      freed: { when: 'You reach a cut-off squad.', kind: 'arrive' },
      freedMoving: { when: 'You reach a cut-off squad that has a route to follow.', kind: 'arrive' },
      hunting: { when: 'An ally bazooka team goes after olive tanks.' },
      huntDone: { when: 'No olive armor left: the tank hunters leave.', blanks: ['squad'], kind: 'good' },
    },
  },
  callouts: {
    title: 'Map words', note: 'Words that pop up on the map for a moment.', how: 'word',
    lines: {
      contact: { when: 'A squad spots olive.' },
      pinned: { when: 'Half a squad pinned.' },
      mine: { when: 'One of your men steps on a mine.' },
      wireDown: { when: 'A tank flattens barbed wire.' },
      riflemenArrived: { when: 'A rifle squad comes in.' },
      specialArrived: { when: 'A special squad comes in.', blanks: ['unit'] },
      manDown: { when: 'One of your riflemen dies.' },
      specialLost: { when: 'One of your special men dies.', blanks: ['unit'] },
      oliveDown: { when: 'An olive man you can see dies.' },
      friendlyFire: { when: 'Your fire hits your own men (only with friendly fire on).' },
      multiKill: { when: '3 or 4 olive killed by one blast.', blanks: ['n'] },
      megaKill: { when: '5 or more olive killed by one blast.', blanks: ['n'] },
      tankLost: { when: 'Your tank is destroyed.' },
      oliveTank: { when: 'An olive tank is destroyed.' },
      truckLost: { when: 'A convoy truck is destroyed.' },
      truckDestroyed: { when: 'An empty olive truck is destroyed.' },
      truckAboard: { when: 'An olive truck is destroyed with men aboard.', blanks: ['n'] },
      captured: { when: 'You take an objective.' },
      cp: { when: 'Support points for taking an objective or a crate.', blanks: ['n'] },
      targetDestroyed: { when: 'Destroy maps: a target is blown.', blanks: ['target'] },
      bridgeBlown: { when: 'A bridge is blown.' },
      sappers: { when: 'Olive sappers reach a bridge.' },
      convoyHalted: { when: 'The convoy halts for olive.' },
      shotDown: { when: 'Flak shoots down a plane.' },
      uavDown: { when: 'Flak shoots down your UAV.' },
      dropDown: { when: 'Flak shoots down the supply plane.' },
      gunshipDown: { when: 'The gunship is shot down.' },
      flakSilenced: { when: 'A flak gun\'s crew is killed.' },
      flakDestroyed: { when: 'A flak gun is blown up.' },
      allyFreed: { when: 'You rescue a cut-off ally squad.', blanks: ['squad', 'n'] },
      allyOut: { when: 'Ally tank hunters leave the map.', blanks: ['squad'] },
      patchedUp: { when: 'A squad takes a crate and its wounded are healed.' },
      manBack: { when: 'A squad takes a crate and missing men are back.', blanks: ['n'] },
      reinforcements: { when: 'Over the command post you picked for reinforcements.' },
    },
  },
  speakers: {
    title: 'Who is talking', note: 'The names in front of radio lines. Squads use their own names, from the units lab.', how: 'status',
    lines: {
      hq: { when: 'Headquarters, on every news line and red alarm.' }, gunship: { when: 'The gunship pilots.' }, transport: { when: 'The paratroop plane, when flak hits it.' },
      bomber: { when: 'The airstrike plane, when flak hits it.' }, napalm: { when: 'The napalm plane, when flak hits it.' },
      para: { when: 'The paratroopers: on the radio and on their squad card. Its first letter is their map badge.' },
      convoy: { when: 'The convoy on escort maps.' }, convoyBadge: { when: 'The convoy\'s letter on the map.' },
      two: { when: 'Two squads saying the same thing, folded into one line.', blanks: ['squad', 'other'] },
      more: { when: 'Three or more squads folded into one line.', blanks: ['squad', 'n'] },
    },
  },
  words: {
    title: 'Small words', note: 'Dropped into other lines: where a plane comes from, what a squad asks for, how many targets are left.', how: 'status',
    lines: {
      ...Object.fromEntries((['north', 'northEast', 'east', 'southEast', 'south', 'southWest', 'west', 'northWest'] as const).map(k => [k, { when: 'Where a plane comes from: fills {from} in the airstrike and napalm lines.' }])),
      aPower: { when: 'A squad asking for a power whose name is all capitals, like UAV: fills {power}.', blanks: ['power'] },
      mortars: { when: 'A wave that brings mortars: part of {with}.' },
      targetOne: { when: 'Destroy maps, one target left: fills {left}.', blanks: ['n'] }, targetMany: { when: 'Destroy maps, any other number left: fills {left}.', blanks: ['n'] },
    },
  },
  numbers: {
    title: 'Numbers', note: 'Numbers said in words, up to twelve.', how: 'status',
    lines: Object.fromEntries(Array.from({ length: 13 }, (_, n) => [`n${n}`, { when: `The number ${n}.` }])),
  },
  status: {
    title: 'Squad card words', note: 'What a squad is doing, on its card and its map tag.', how: 'status',
    lines: {
      regroup: { when: 'Gathering up after a move.' }, pinned: { when: 'Half or more pinned.' },
      escort: { when: 'Sticking with a tank or truck.' }, flank: { when: 'Going round enemies in cover.' }, pin: { when: 'MG pinning enemies.' },
      attack: { when: 'Charging.' }, capture: { when: 'Taking an objective.' }, moving: { when: 'On the way.' }, fighting: { when: 'Shooting.' },
      cover: { when: 'In cover at its spot.' }, waiting: { when: 'Nothing to do.' }, working: { when: 'Engineers at a job.' },
    },
  },
}
