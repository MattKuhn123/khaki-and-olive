// How the toy soldiers look. Every number here is safe to tune by hand, or live in the
// figure lab (/lab/), which draws with the same code as the game. The lab's "Copy settings"
// button produces a replacement for the LOOK object below.

export interface TeamColors { col: string; deep: string; light: string; ink: string; tread: string }

export const LOOK = {
  // plastic colors: body, darker shade (back limbs, guns), lighter shade (faces, icons), outline, tank treads
  khaki: { col: '#bfab7f', deep: '#86744f', light: '#d2c29b', ink: '#3b3120', tread: '#665639' } as TeamColors,
  olive: { col: '#6b7249', deep: '#454b2e', light: '#878d65', ink: '#252a17', tread: '#373c24' } as TeamColors,
  colorDrift: 0.14, // how much each figure's shade differs from its teammates (0 = identical)
  dirtDrift: 0.18, // how much random dust each figure's plastic picks up
  grime: 1, // strength of dirt on boots, bases and chests (0 = factory clean)
  shine: 0.13, // strength of the faint highlights on helmets and bodies (0 = fully matte)
  outline: 0.7, // outline thickness around limbs and bodies
  chamfer: 0.55, // how much the corners of limbs are cut (0 = square slabs, 1 = pointy ends)
  headSize: 0.8, // head and helmet size
  bodyWidth: 0.9, // figure width
  bodyHeight: 1.1, // figure height
  figureSize: 1.15, // soldier size on the map
  tankSize: 1, // tank size on the map
  recoil: 1, // how hard figures kick back when they fire
  walkBob: 0, // hop height while walking (Matt removed the hop: 0)
  walkSway: 0, // side-to-side rock while walking (0 = none)
  meltTime: 1.7, // seconds a fallen figure takes to melt into a puddle
  iconPuddles: 0, // 1 = melt puddles stay on the ground in icon view (0 = only at full zoom)
  iconHelmets: 0, // 1 = dropped helmets and bits show in icon view (0 = only at full zoom)
  figureZoom: 3.8, // the map shows icons until you zoom in at least this far (1 = whole map, 4 = all the way in), then plastic figures
  iconSize: 6, // map icon size in pixels
}
export type Look = typeof LOOK
