// COBALT & CRIMSON's own wording, as changes on top of the army men game's: only the lines it rewords.
// The radio lab and the menus lab fill this when you Send to game from inside this pack.
// Any line not listed here stays the army men game's, so new lines added later reach this pack too.
/** Radio lines and map words (lines.ts LINES), in the same shape, only the ones changed. */
export const LINES_CHANGES = {
  squad: {
    shellHit: 'Hull hit! {n} left.',
  },
  requests: {
    armor: 'Juggernaut on us in {s}! Need {power}!',
  },
  command: {
    tankLost: 'We lost the hover tank!',
    oliveTankRocket: 'Juggernaut cracked open!',
    oliveTank: 'Juggernaut is scrap!',
  },
  mission: {
    beamCharging: 'The Core is lighting up! Get behind a wall!',
    beamFirst: 'The Core is turning toward us! Get behind a storm wall!',
    beamDown: 'The Core is dark! It is over for them!',
  },
  allies: {
    hunting: "Juggernaut hunting. We'll crack them open!",
  },
  convoy: {
    outpost: 'The machines still hold the end of the road. Clear it and we roll in.',
    arrived: 'Convoy is in. Good work out there!',
  },
  banners: {
    beam: { title: 'The Core wakes', text: 'Its beam sweeps the city. Walls and shield domes stop it.' },
    firstWave: { title: 'The machines are coming', text: 'First ranks at {s}.' },
    armor: { title: 'Juggernaut', text: 'Heavy armor on the move.' },
  },
  callouts: {
    riflemenArrived: 'TROOPERS ARRIVED',
    oliveDown: 'MACHINE DOWN',
    tankLost: 'HOVER TANK LOST',
    oliveTank: 'JUGGERNAUT DESTROYED',
  },
}
/** Menu and screen words (ui-text.ts UI), in the same shape, only the ones changed. */
export const UI_CHANGES = {
  map: { startPost: 'Landing zone · Command post', startConvoy: 'Landing zone · Convoy' },
  ops: { header: 'Colony HQ' },
  panels: { paratroopers: 'Drop troops' },
  skBrief: { tipTown: 'Burners clear domes fast.' },
  manual: {
    rifleName: 'Troopers',
    mgName: 'Repeaters', mgCounters: 'Lancers',
    bazookaName: 'Launchers', bazookaCounters: 'Juggernauts',
    tankName: 'Hover tank', tankCounters: 'Suppressors',
    flameName: 'Burners', flameCounters: 'Machines in cover',
  },
  qm: { from: 'Colony HQ · Supply' },
  report: {
    top: 'Colony HQ',
    holdWonText: 'Every objective is ours and the machines are scrap.',
    dealtTanks: 'You took down {n} of them, {tanks} Juggernauts included.',
    busterName: 'Juggernaut buster', busterHow: 'Launchers killed 2+ Juggernauts',
    bombsName: 'Clean sweep', bombsHow: 'Beam sweep wrecked 5+', rainName: 'Star fall', rainHow: 'Orbital strike wrecked 5+', bigGunHow: 'Hover tank took a point alone',
  },
}
