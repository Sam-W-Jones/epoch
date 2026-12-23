import type { HeritageId } from '../data/heritage';
import { AEGEAN_WAR } from './aegean/soldiers';
import { TWO_RIVERS_WAR } from './two-rivers/soldiers';
import type { WarKit } from './warband';

/** What each heritage brings to a battle: its soldiers' gear, its carts, its standards and its ground. */
export const WAR_KITS: Readonly<Record<HeritageId, WarKit>> = {
  'two-rivers': TWO_RIVERS_WAR,
  aegean: AEGEAN_WAR,
};
