// Words for every field in a power's `visuals` (data/powers.ts): what the powers lab calls it, and
// the range of its slider. A test makes sure no visuals field is left without a line here.
export interface VisualField { label: string; help?: string; max: number; step?: number; color?: boolean }

export const VISUAL_FIELDS: Record<string, VisualField> = {
  // planes, the drone and the gunships
  'machine.scale': { label: 'Size', help: 'Multiplies every part below', max: 4, step: 0.05 },
  'machine.stroke': { label: 'Outline colour', max: 0, color: true },
  'machine.lineWidth': { label: 'Outline width (px)', max: 4, step: 0.1 },
  'machine.shadow.x': { label: 'Shadow sideways (px)', help: 'How far the shadow sits from the machine', max: 80 },
  'machine.shadow.y': { label: 'Shadow down (px)', max: 80 },
  'machine.shadow.alpha': { label: 'Shadow darkness', max: 1, step: 0.01 },
  // UAV
  'orbit.radius': { label: 'Drone circles at (px)', max: 200 },
  'orbit.speed': { label: 'Drone circling speed (rad/s)', max: 4, step: 0.05 },
  'ring.alpha': { label: 'Ring strength', max: 1, step: 0.01 },
  'ring.dash': { label: 'Dash length (px)', max: 30 },
  'ring.width': { label: 'Ring line width (px)', max: 6, step: 0.1 },
  // gunship
  'rotor.radius': { label: 'Rotor radius (px)', max: 50 },
  'rotor.spin': { label: 'Rotor spin (rad/s)', max: 80 },
  'rotor.discAlpha': { label: 'Faint rotor disc', max: 0.6, step: 0.01 },
  'rotor.bladeWidth': { label: 'Blade width (px)', max: 6, step: 0.1 },
  'rotor.hub': { label: 'Hub size (px)', max: 8, step: 0.1 },
  'bob': { label: 'Hover bob (px)', help: 'How far a hovering gunship rises and sinks', max: 10, step: 0.1 },
  // smoke
  'cloud.puffs': { label: 'Puffs in the cloud', max: 30 },
  'cloud.near': { label: 'Nearest a puff sits to the centre (px)', max: 80 },
  'cloud.reach': { label: 'Spread of puffs beyond that (px)', max: 100 },
  'cloud.size': { label: 'Smallest puff radius (px)', max: 80 },
  'cloud.sizeVar': { label: 'Puff size variation (px)', max: 60 },
  'cloud.bloom': { label: 'Fades in over (s)', max: 6, step: 0.1 },
  'cloud.fadeOut': { label: 'Fades out over (s)', max: 10, step: 0.1 },
  'cloud.alpha': { label: 'Thickness at the heart', max: 1, step: 0.01 },
  'cloud.mid': { label: 'Thickness toward the edge', max: 1, step: 0.01 },
  'cloud.drift': { label: 'Puffs drift (rad/s)', max: 0.4, step: 0.01 },
  // napalm
  'fire.flames': { label: 'Flames per fire', max: 20 },
  'fire.reach': { label: 'Flames sit this far out (share of radius)', max: 1, step: 0.01 },
  'fire.size': { label: 'Flame size (share of radius)', max: 1, step: 0.01 },
  'fire.wobble': { label: 'Flame size flicker', max: 0.4, step: 0.01 },
  'fire.flicker': { label: 'Flicker speed', max: 30, step: 0.5 },
  'fire.coreAlpha': { label: 'Hot centre strength', max: 1, step: 0.01 },
  'fire.flameAlpha': { label: 'Flame strength', max: 1, step: 0.01 },
  'fire.fadeOut': { label: 'Dies down over (s)', max: 8, step: 0.1 },
  'fire.turn': { label: 'Flames swirl (rad/s)', max: 3, step: 0.05 },
  // parachutes
  'chute.height': { label: 'Drops from this high (px)', max: 250 },
  'chute.sway': { label: 'Sways sideways (px)', max: 20, step: 0.5 },
  'chute.grow': { label: 'Looks bigger up high by', max: 3, step: 0.05 },
  'chute.canopy': { label: 'Canopy radius (px)', max: 30, step: 0.5 },
  'chute.cord': { label: 'Cord length (px)', max: 40, step: 0.5 },
  'chute.load': { label: 'Man or crate dot (px)', max: 12, step: 0.1 },
  'chute.shadow': { label: 'Landing shadow strength', max: 1, step: 0.01 },
  // warning ring before a shell or bomb lands
  'warn.lead': { label: 'Ring appears (s) before the blast', max: 5, step: 0.1 },
  'warn.radius': { label: 'Ring radius (px)', max: 150 },
  'warn.shrink': { label: 'Ring closes in by (share)', max: 1, step: 0.01 },
  'warn.width': { label: 'Ring line width (px)', max: 8, step: 0.5 },
}

/** Every field of the drawing-part lists (planes, drone, gunships), for the part editor. */
export const PART_FIELDS = { s: 'Shape', x: 'x', y: 'y', w: 'Width', h: 'Height', r: 'Corner', col: 'Colour', line: 'Outlined', top: 'Not in shadow' } as const
