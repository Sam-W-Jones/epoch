/**
 * The things a city stores and spends. Milestone 1 runs on four; the plan's
 * metals, silver and knowledge arrive with the systems that use them.
 */
export const RESOURCES = ['food', 'timber', 'brick', 'favour'] as const;
export type ResourceId = (typeof RESOURCES)[number];

/** An amount of some resources. Missing entries mean zero. */
export type Bundle = Partial<Record<ResourceId, number>>;

export const RESOURCE_INFO: Record<ResourceId, { name: string; blurb: string }> = {
  food: { name: 'Food', blurb: 'Barley and fish. Every person eats; a fed city grows.' },
  timber: { name: 'Timber', blurb: 'Poplar, tamarisk and palm. The first thing every building needs.' },
  brick: { name: 'Brick', blurb: 'Sun-dried mudbrick. What a city, as opposed to a village, is made of.' },
  favour: { name: 'Favour', blurb: 'The goodwill of the gods, earned at shrines and spent on monuments.' },
};

/** Storage every city has before it builds a storehouse. */
export const BASE_STORAGE: Record<ResourceId, number> = { food: 200, timber: 200, brick: 200, favour: 50 };

export function emptyBundle(): Record<ResourceId, number> {
  return { food: 0, timber: 0, brick: 0, favour: 0 };
}
