import type { CardDef } from '../../../cards/types';

/**
 * Legends: the cards that offer a legendary building, and the cards those
 * buildings bring into the deck once they stand. A legend is rare (low
 * weight), is offered while the right is neither held nor used, and costs
 * something to accept; the building itself costs a great deal more.
 */
export const LEGENDARY: readonly CardDef[] = [
  {
    id: 'craftsman-in-flight', kind: 'legendary', name: 'The Craftsman in Flight', emblem: 'labyrinth', weight: 0.6, rest: 4,
    text: 'A craftsman has come ashore in the night, running from a king across the water. He says he can build a house that nobody who enters will ever find the way out of.',
    when: { epoch: [2, 2], people: 40 },
    options: [{
      label: 'Shelter him', price: { favour: 0.25 },
      outcomes: [{ text: 'He drew the plan with a stick in the sand, and the elders paid him in oil and silence. The Labyrinth can be raised on any building ground but the beach.', legend: 'labyrinth' }],
    }],
  },
  {
    id: 'light-for-the-ships', kind: 'legendary', name: 'A Light for the Ships', emblem: 'beacon', weight: 0.6, rest: 4,
    text: 'A captain has come ashore with a cracked hull and a long face. He says ships keep wrecking on this coast for want of a light, and that a tower and a fire would end it.',
    when: { epoch: [2, 2], techs: ['longboats'] },
    options: [{
      label: 'Plan a tower', price: { timber: 0.15 },
      outcomes: [{ text: 'The captain paced out a stage on the beach and left the plan with the harbour master. The Beacon Tower can be raised on the shore.', legend: 'beacon' }],
    }],
  },
  {
    id: 'death-of-the-founder', kind: 'legendary', name: 'The Death of the Founder', emblem: 'tholos', weight: 0.6, rest: 4,
    text: 'The one who led the first families to this bay has died. The elders are asking how the founder should be buried, and who will keep the tomb.',
    when: { epoch: [2, 2], day: 4, techs: ['tombs'] },
    options: [{
      label: 'Raise a great tomb', price: { food: 0.12 },
      outcomes: [{ text: 'The body was laid in the shrine under flowers, and the masons were sent for. The Beehive Tomb can be raised on any building ground but the beach.', legend: 'tholos', knowledge: 1 }],
    }],
  },

  // -------------------------------------------- cards the legends bring
  {
    id: 'lost-in-the-labyrinth', kind: 'visitor', name: 'Lost in the Labyrinth', emblem: 'labyrinth', rest: 5,
    text: 'A party of strangers went into the Labyrinth to look at the red columns and have not come out. Their servants are waiting at the door.',
    when: { epoch: [2, 2], buildings: { labyrinth: 1 } },
    options: [{
      label: 'Send in a guide',
      judge: { aspects: ['craft'], techs: ['ashlar', 'script', 'palace'], marks: [8, 15] },
      outcomes: [
        { text: 'The guide found them on the third day, thin and furious. They left without paying.', gain: { favour: 0.1 } },
        { text: 'They were found by the clue of thread the builders had left, and they paid well for the privilege of being shown the way.', gain: { favour: 0.2, brick: 0.15 } },
        { text: 'The builder’s own plan was brought out, and they were led through it in an hour. They left gifts, and asked to see the plan again.', gain: { favour: 0.3, brick: 0.25 }, knowledge: 2, mods: { barter: 0.1 }, days: 2, sky: 'visitors' },
      ],
    }],
  },
  {
    id: 'fire-seen-from-far', kind: 'windfall', name: 'The Fire Seen from Far', emblem: 'beacon', rest: 5,
    text: 'Ships that have never touched here are rowing into the bay by night, steering for the fire on the tower. The harbour is full of strange hulls.',
    when: { epoch: [2, 2], buildings: { beacon: 1 } },
    options: [{
      label: 'Open the quay',
      judge: { aspects: ['trade'], techs: ['harbour', 'seaways', 'emporion'], marks: [8, 15] },
      outcomes: [
        { text: 'The harbour was crowded and the quay was too short. Some captains went on to the next bay.', gain: { timber: 0.15 } },
        { text: 'A long day of business. Every captain was given a berth and a bargain.', gain: { timber: 0.25, brick: 0.2 }, mods: { barter: 0.1 }, days: 2, sky: 'visitors' },
        { text: 'The harbour master set every ship in its place by torch. By morning the market was full, and the town’s name had gone out along the coast.', gain: { timber: 0.35, brick: 0.3, favour: 0.1 }, mods: { barter: 0.15 }, days: 3, sky: 'visitors' },
      ],
    }],
  },
  {
    id: 'feast-of-the-dead', kind: 'windfall', name: 'The Feast of the Dead', emblem: 'tholos', rest: 5,
    text: 'It is the day of the founder’s feast. Families have climbed to the Beehive Tomb with garlands and jars, and the mound is thick with people.',
    when: { epoch: [2, 2], buildings: { tholos: 1 } },
    options: [{
      label: 'Keep the feast',
      judge: { aspects: ['faith'], techs: ['feasting', 'priesthood', 'games'], marks: [8, 15] },
      outcomes: [
        { text: 'The old rites were kept, though some forgot the words. People went home quietly.', gain: { favour: 0.2 } },
        { text: 'Oil was poured at the door, and a bull was given to the dead. The feast ran until the stars were out.', gain: { favour: 0.35 }, mods: { growth: 0.2 }, days: 2, sky: 'festival' },
        { text: 'The singers named every founder in turn, and the priests gave the gods their due. Strangers have come to see the tomb, and some will stay.', gain: { favour: 0.5 }, people: 0.05, mods: { growth: 0.3 }, days: 3, sky: 'festival' },
      ],
    }],
  },
  {
    id: 'ships-saved-by-the-light', kind: 'visitor', name: 'Ships Saved by the Light', emblem: 'beacon', rest: 6,
    text: 'A storm has been blowing for two nights. A fleet that would have been wrecked on the rocks has come into the bay by the light, and their captains are on the beach.',
    when: { epoch: [2, 2], buildings: { beacon: 1 } },
    options: [{
      label: 'Feed and house them',
      price: { food: 0.1 },
      outcomes: [{ text: 'The captains slept in every house on the quay. They swore to light a fire to the town in every harbour they reach.', gain: { favour: 0.25, timber: 0.2 }, mods: { barter: 0.1 }, days: 3, sky: 'visitors' }],
    }],
  },
];
