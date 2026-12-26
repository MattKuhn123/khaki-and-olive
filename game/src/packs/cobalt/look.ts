// How the toy soldiers look. Every number here is safe to tune by hand, or live in the
// unit lab (/units/, its Look tab), which draws with the same code as the game. Its "Send to game"
// button writes the changes into the LOOK object below.

export interface TeamColors { col: string; deep: string; light: string; ink: string; tread: string }
/** Colours of what a soldier wears and carries (his body keeps the plastic colour). Shades and outlines are worked out from these. */
export interface GearColors { helmet: string; gun: string; straps: string; pack: string }

// What each soldier type wears and carries. Pieces are mixed from WWII, Vietnam, Napoleonic and modern
// kit, picked for looks, not history. 'own' holds this type's own value for any "All soldiers"
// number (figureSize, headSize, bodyWidth, bodyHeight, outline, chamfer, shine, grime, recoil);
// anything not in 'own' follows the All soldiers setting.
export type Hat = 'sealed' | 'slit'
export type Pack = 'none' | 'power' | 'bigcells' | 'vent' | 'drum'
export type Shared = 'figureSize' | 'headSize' | 'bodyWidth' | 'bodyHeight' | 'outline' | 'chamfer' | 'shine' | 'grime' | 'recoil'
// a posed part: moved by (x, y) figure units and turned by r degrees around its pivot; arms and legs can also be stretched
export interface PartFix { x: number; y: number; r: number; len?: number } // len: arm, leg or shin length (1 = as sculpted)
export interface Kit {
  own: Partial<Record<Shared, number>>
  parts: Record<string, PartFix> // posed head, arms and weapon, keyed pose.facing.part, e.g. 'fire.side.weapon' (pose walk|fire, facing side|front|back, part head|weapon|arm1|arm2|leg1|leg2|shin1|shin2; legN turns at the hip, shinN at the knee); set by dragging in the unit lab's Look tab
  hat: Hat // pot = WWII steel pot, brodie = flat dish helmet, boonie = Vietnam jungle hat, shako = tall Napoleonic cap, bicorne = Napoleonic two-point hat, ballistic = modern high-cut helmet with night-vision mount, cap = modern patrol cap
  pack: Pack // field = small haversack, bedroll = haversack with a rolled blanket, ammo = big ammo box, alice = Vietnam frame pack, knapsack = Napoleonic square pack with blanket roll, assault = modern assault pack with webbing loops
  canteen: boolean // canteen at the hip
  pouches: boolean // ammo pouches on the belt
  bandolier: boolean // cloth ammo bandolier across the chest
  crossbelts: boolean // Napoleonic X straps over the chest
  radio: boolean // field radio with an aerial on the back
  plates: boolean // modern plate carrier vest with magazine pouches
  kneepads: boolean // modern knee pads
  gun: string // weapon style: rifle (rifle | musket | assault | carbine), mg (heavy | light | lmg), bazooka (tube | flared | rocket | atgm | disposable), flame (twin | single | triple | modern), engineer (shovel | spade | pick)
  gunLength: number // weapon length (1 = normal)
  gunThick: number // weapon thickness (1 = normal)
  bayonet: boolean // blade on the muzzle (rifles only)
  lean: number // forward lean of the upper body in degrees, side view (0 = upright)
  stride: number // how far apart the feet stand (1 = normal)
}
// A unit's map icon: its outer shape and the mark inside it (a picture, or up to 2 letters when
// mark is 'letter'). Units not listed in LOOK.icons use their body's icon: a circle with the body's
// weapon inside (rifle, machine gun, bazooka, flamethrower, tank, shovel), drawn as bold solid shapes.
export type IconShape = 'circle' | 'square' | 'triangle' | 'diamond' | 'pill' | 'hexagon' | 'star' | 'cross'
export type IconMark = 'none' | 'rifle' | 'rifles' | 'mgun' | 'bazooka' | 'rocket' | 'flamer' | 'tank' | 'truck' | 'mortar' | 'grenade' | 'helmet' | 'shovel' | 'dot' | 'dots' | 'ring' | 'bar' | 'flame' | 'gun' | 'star' | 'knife' | 'plus' | 'chevron' | 'bolt' | 'crosshair' | 'skull' | 'letter'
export interface UnitIcon { shape: IconShape; mark: IconMark; letter: string }
export interface TankLook {
  hull?: string // hull shape, a key of HULLS in data/gear.ts; left out = tracked
  turret: string // turret shape, a key of TURRETS in data/gear.ts (round, box, or wedge = modern angled armor)
  turretSize: number
  barrelLength: number
  barrelThick: number
  hullHeight: number
  wheels: number // road wheels along each track
  hatch: boolean // commander's hatch on the turret
  turretMg: boolean // machine gun on the turret roof
  skirts: boolean // modern armor skirts over the tracks
  smoke: boolean // modern smoke grenade launchers on the turret sides
}
const kit = (k: Partial<Kit>): Kit => ({ own: {}, parts: {}, hat: 'sealed', pack: 'power', canteen: false, pouches: false, bandolier: false, crossbelts: false, radio: false, plates: false, kneepads: false, gun: '', gunLength: 1, gunThick: 1, bayonet: false, lean: 0, stride: 1, ...k })

export const LOOK = {
  /** Burnt-out tank hulls, in the battle and in painted scenes. */
  char: { col: '#3a3a42', deep: '#212127', light: '#4d4d57', ink: '#0d0d11', tread: '#1a1a1f' },
  // plastic colors: body, darker shade (back limbs, guns), lighter shade (faces, icons), outline, tank treads
  khaki: { col: '#c3ccd2', deep: '#87939d', light: '#e6ecef', ink: '#1b2530', tread: '#5d6872' } as TeamColors,
  // allies you don't command (loyal holdouts, other companies): blue-gray plastic
  ally: { col: '#8fb3a6', deep: '#5c7f74', light: '#b9d6cb', ink: '#17302a', tread: '#45645b' } as TeamColors,
  olive: { col: '#6a6676', deep: '#413d4b', light: '#908b9d', ink: '#100d14', tread: '#26242c' } as TeamColors,
  // gear colours, light and shade, and the bold edge: drawn unless Settings > Lighting is off
  gearColors: {
    khaki: { helmet: '#eef2f3', gun: '#46525e', straps: '#5f86ad', pack: '#4f6f90' } as GearColors,
    ally: { helmet: '#dcebe4', gun: '#46525e', straps: '#4f8f7c', pack: '#3f7565' } as GearColors,
    olive: { helmet: '#57525f', gun: '#2f2d35', straps: '#6b6676', pack: '#3a3742' } as GearColors,
  },
  shade: 0.4, // how dark the side away from the sun is (0 = flat)
  sunlit: 0.42, // how bright the strip facing the sun is (0 = none)
  edge: 1.1, // how much bolder the outline round the whole figure is (0 = no bolder than between its parts)
  colorDrift: 0.05, // how much each figure's shade differs from its teammates (0 = identical)
  dirtDrift: 0.05, // how much random dust each figure's plastic picks up
  grime: 0.25, // strength of dirt on boots, bases and chests (0 = factory clean)
  shine: 0.13, // strength of the faint highlights on helmets and bodies (0 = fully matte)
  outline: 0.7, // outline thickness around limbs and bodies
  chamfer: 0.55, // how much the corners of limbs are cut (0 = square slabs, 1 = pointy ends)
  headSize: 0.8, // head and helmet size
  bodyWidth: 0.9, // figure width
  bodyHeight: 1.1, // figure height
  figureSize: 1.15, // soldier size on the map
  tankSize: 1, // tank size on the map
  recoil: 1, // how hard figures kick back when they fire
  meltTime: 1.7, // seconds a fallen figure takes to melt into a puddle
  iconPuddles: 0, // 1 = melt puddles stay on the ground in icon view (0 = only at full zoom)
  iconHelmets: 0, // 1 = dropped helmets and bits show in icon view (0 = only at full zoom)
  figureZoom: 3.8, // the map shows icons until you zoom in at least this far (1 = whole map, 4 = all the way in), then plastic figures
  iconSize: 6, // map icon size in pixels
  // each soldier type's gear, weapon and pose (the unit lab's Look tab for each unit; a new unit can get its own entry)
  kits: {
    // the people
    rifle: kit({ hat: 'sealed', plates: true, kneepads: true, own: { headSize: 0.92, bodyWidth: 1.02 }, pack: 'power', gun: 'pulse', gunLength: 0.95, lean: -1, stride: 0.7, parts: {
      'walk.side.weapon': { x: 0, y: 0, r: 13 },
      'walk.side.arm1': { x: -2.3, y: -0.2, r: 19, len: 1.45 },
      'walk.side.head': { x: 0, y: 0, r: 9 },
      'walk.front.weapon': { x: -8.2, y: 3.7, r: 179 },
      'fire.side.head': { x: -1.6, y: -0.7, r: 15 },
    } }),
    mg: kit({ hat: 'sealed', plates: true, kneepads: true, own: { headSize: 0.92, bodyWidth: 1.02 }, pack: 'bigcells', gun: 'repeater', parts: {
      'fire.side.leg1': { x: 4.4, y: 2, r: -83, len: 0.75 },
      'fire.side.leg2': { x: -0.8, y: 0.9, r: 0, len: 1.55 },
      'fire.side.shin1': { x: 0, y: -0.4, r: 98, len: 2.5 },
    } }),
    bazooka: kit({ hat: 'sealed', plates: true, kneepads: true, own: { headSize: 0.92, bodyWidth: 1.02 }, pack: 'power', gun: 'guided', gunLength: 0.95, gunThick: 0.85, stride: 1.1, parts: {
      'fire.side.leg1': { x: 0, y: 0, r: 1 },
      'fire.side.leg2': { x: 0, y: 0, r: -18, len: 0.85 },
      'fire.side.shin2': { x: 0, y: 0, r: 30 },
      'walk.side.weapon': { x: -0.2, y: 2.8, r: 30 },
      'walk.side.arm1': { x: -1.4, y: 0.1, r: 65 },
      'walk.side.leg1': { x: 0, y: 0, r: 16, len: 0.6 },
      'walk.side.shin1': { x: 0, y: 0, r: -26 },
      'walk.side.leg2': { x: 0, y: 0, r: -31, len: 0.6 },
      'walk.side.shin2': { x: 0, y: 0, r: 43 },
    } }),
    flame: kit({ hat: 'sealed', plates: true, kneepads: true, own: { headSize: 0.92, bodyWidth: 1.02 }, pack: 'none', gun: 'coils', parts: {
      'walk.side.weapon': { x: 0.8, y: -0.3, r: 6 },
      'walk.side.arm1': { x: -0.4, y: -0.6, r: 18 },
    } }),
    engineer: kit({ hat: 'sealed', plates: true, kneepads: true, own: { headSize: 0.92, bodyWidth: 1.02 }, pack: 'power', gun: 'fuser' }),
    // the machines: they stand to fire
    regular: kit({ hat: 'slit', crossbelts: true, kneepads: true, own: { headSize: 0.86, bodyWidth: 0.86, bodyHeight: 1.2 }, pack: 'vent', gun: 'linegun', lean: -1, stride: 1.1, parts: {
      'fire.side.weapon': { x: 1.2, y: 1.2, r: -20 },
      'fire.side.arm1': { x: 0, y: 0, r: -6 },
    } }),
    suppressor: kit({ hat: 'slit', crossbelts: true, kneepads: true, own: { headSize: 0.86, bodyWidth: 0.86, bodyHeight: 1.2 }, pack: 'drum', gun: 'autogun', gunThick: 0.95, stride: 1.25 }),
    lancer: kit({ hat: 'slit', crossbelts: true, kneepads: true, own: { headSize: 0.86, bodyWidth: 0.86, bodyHeight: 1.2 }, pack: 'vent', gun: 'lance', gunThick: 0.9, stride: 1.1 }),
    scorcher: kit({ hat: 'slit', crossbelts: true, kneepads: true, own: { headSize: 0.86, bodyWidth: 0.86, bodyHeight: 1.2 }, pack: 'none', gun: 'shockpack', stride: 1.15 }),
  },
  // each unit's own map icon, by unit id (the unit lab's Look tab, Map icon)
  icons: {
    ltank: { shape: 'pill', mark: 'gun', letter: '' },
    tank: { shape: 'pill', mark: 'tank', letter: '' },
    rifle: { shape: 'circle', mark: 'chevron', letter: '' },
    regular: { shape: 'diamond', mark: 'chevron', letter: '' },
    suppressor: { shape: 'diamond', mark: 'mgun', letter: '' },
    lancer: { shape: 'diamond', mark: 'rocket', letter: '' },
    flame: { shape: 'circle', mark: 'bolt', letter: '' },
    scorcher: { shape: 'diamond', mark: 'bolt', letter: '' },
    jugg: { shape: 'hexagon', mark: 'tank', letter: '' },
  } as Record<string, UnitIcon>,
  // painted scenes (title screen, chapter films): the unit each of the enemy's men and tanks is drawn as, for a
  // game whose enemy has units of its own. Left out = the same unit as yours, in the enemy's colours.
  foes: { rifle: 'regular', mg: 'suppressor', bazooka: 'lancer', flame: 'scorcher', tank: 'jugg' } as Partial<Record<'rifle' | 'mg' | 'bazooka' | 'flame' | 'tank', string>>,
  tank: { hull: 'hover', turret: 'round', turretSize: 1, barrelLength: 1, barrelThick: 1, hullHeight: 1.5, wheels: 5, hatch: false, turretMg: false, skirts: false, smoke: false } as TankLook,
  // a tank with a look of its own, by unit id (the light tank), so changing it leaves the Tank alone; size multiplies the map size
  tankOwn: {
    ltank: { hull: 'hover', turret: 'round', turretSize: 0.8, barrelLength: 1.1, barrelThick: 0.6, hullHeight: 1.2, wheels: 5, hatch: false, turretMg: false, skirts: false, smoke: false, size: 1 },
    jugg: { hull: 'tracked', turret: 'slab', turretSize: 1, barrelLength: 1, barrelThick: 1, hullHeight: 1.3, wheels: 6, hatch: false, turretMg: false, skirts: false, smoke: false, size: 1 },
  } as Record<string, TankLook & { size: number }>,
}
export type Look = typeof LOOK
