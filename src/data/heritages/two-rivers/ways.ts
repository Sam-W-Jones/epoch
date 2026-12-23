import type { WayPatch } from '../../ways';

/** What the Land of Two Rivers changes in the common ways: what makes its traders and its scribes the more. */
export const WAYS: readonly WayPatch[] = [
  { id: 'trade', party: { more: [{ tech: 'barter' }, { tech: 'boats' }, { tech: 'donkeys' }, { tech: 'caravans' }, { building: 'market', level: 3 }] } },
  { id: 'learning', opens: [{ tech: 'writing' }], party: { more: [{ tech: 'school' }, { tech: 'archives' }, { tech: 'omens' }] } },
];
