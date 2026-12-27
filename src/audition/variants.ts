import type { LayerFactory } from '../audio/types.ts';
import type { LayerId } from '../state/mix.ts';

/** Other versions of a recipe, to compare with the one in the app. Remove them once decided. */
export const VARIANTS: Partial<Record<LayerId, Record<string, LayerFactory>>> = {};
