// The title screen's painted layers, far to near, for a pack that paints its own scene. null: the army men's desert battle
// (ui/title.ts). A layer slides by TITLE.depth[depth] (data/title.ts); painting helpers: ui/scene-paint.ts.
import type { Base, PaintLayer } from '../ui/scene-paint'
import type { TitleSettings } from './title'

export interface TitleLayer { depth: keyof TitleSettings['depth']; top: PaintLayer<Base>['top']; bottom: PaintLayer<Base>['bottom']; paint: PaintLayer<Base>['paint'] }
export const TITLE_LAYERS: ((T: TitleSettings) => TitleLayer[]) | null = null
