import type { HeritageId } from '../data/heritage';
import { AEGEAN_KIT } from './aegean';
import type { Kit } from './kit';
import { TWO_RIVERS_KIT } from './two-rivers';

/** The art kit of each heritage. */
export const KITS: Readonly<Record<HeritageId, Kit>> = {
  'two-rivers': TWO_RIVERS_KIT,
  aegean: AEGEAN_KIT,
};

export type { DressLook, GroundLook, Kit } from './kit';
