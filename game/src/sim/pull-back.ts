// Pulling back: a squad in a fight that the player sends to a spot behind it stops fighting and goes, so a mistake can be
// called off (Matt 2026-12-25). Without this, men with hand weapons fight on, and men who have to stop to shoot (machine
// guns, bazookas, bows: Weapon.setup) stop again for every enemy in range. It's no free escape: an enemy that gives chase still catches them.
import type { Unit } from './types'

/** A spot nearer than this is a step aside, not a retreat, px. */
const FAR = 100
/** How squarely the enemy must be behind his back: the cosine between the way he is sent and the way to the enemy. */
const BEHIND = -0.25

/** Is he on his way to a spot the player picked, well away from enemy t? */
export function pullsBack(s: Unit, t: Unit): boolean {
  const spot = s.squad.order.sector?.spot
  if (s.side !== 'khaki' || !spot || !s.path?.length) return false
  const to = s.path[s.path.length - 1], x = to.x - s.x, y = to.y - s.y, d = Math.hypot(x, y)
  if (d < FAR || Math.hypot(to.x - spot.x, to.y - spot.y) > spot.r + FAR) return false // short, or an errand of his own
  const ex = t.x - s.x, ey = t.y - s.y
  return (x * ex + y * ey) / (d * (Math.hypot(ex, ey) || 1)) < BEHIND
}
