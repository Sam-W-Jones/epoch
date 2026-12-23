import type { WayPatch } from '../../ways';

/** What the Middle Sea changes in the common ways: its traders send a cargo, and what makes them and its scribes the more. */
export const WAYS: readonly WayPatch[] = [
  { id: 'trade', verb: 'Send out a cargo', party: { more: [{ tech: 'barter' }, { tech: 'longboats' }, { tech: 'mules' }, { tech: 'seaways' }, { building: 'market', level: 3 }] } },
  { id: 'learning', opens: [{ tech: 'script' }], party: { more: [{ tech: 'lawgivers' }, { tech: 'archives' }, { tech: 'oracle' }] } },
];
