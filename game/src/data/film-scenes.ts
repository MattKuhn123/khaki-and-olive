// A pack's own painted scenes for its films (data/cinematics.ts names them, ui/cinematic.ts plays them). The army men
// game's scenes (desert, swamp, alpine, urban) live in ui/cinematic.ts, so this list is empty here; a pack's copy adds scenes, or
// replaces one by using its name.
import type { FilmLayer } from '../ui/cinematic'

/** Each scene's layers, far to near. */
export const FILM_SCENES: Record<string, FilmLayer[]> = {}
/** Where each scene's light comes from, across the screen (0 left, 1 right). */
export const FILM_SUN: Record<string, number> = {}
