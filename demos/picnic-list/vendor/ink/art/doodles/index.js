import { nature } from './nature.js';
import { things } from './things.js';
import { marks } from './marks.js';
export const doodleBatches = { nature, things, marks };
export const doodles = { ...nature, ...things, ...marks };
