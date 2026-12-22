import { defineUnits, type FoeDef } from '../../units';

/**
 * The army of the Aegean: spearmen behind tower shields of ox-hide, javelin
 * men from the hill farms, swordsmen in boar-tusk helmets, archers, and the
 * two-horse chariot, which is the fastest thing on any field.
 */
export const UNITS = defineUnits({
  spear: {
    name: 'Spearmen', one: 'spearman',
    text: 'Every household owes a spear. Behind a tower shield they are a wall that chariots will not ride into, and that is most of what they are for.',
    needs: ['levy'], cost: { food: 40, timber: 30 }, drill: 40,
    upgrades: [
      { tech: 'shields', text: 'Tower shields of ox-hide: harder to hurt, by hand or from afar.', add: { defence: 2, armour: 0.85 } },
      { tech: 'spearwall', text: 'They lock shields and stand against a charge.', add: { brace: 0.3, morale: 8 } },
      { tech: 'arms', text: 'Bronze spearheads and helmets.', add: { attack: 2, armour: 0.2 } },
    ],
  },
  skirmish: {
    name: 'Javelin men', one: 'javelin man', missile: 'javelin',
    text: 'Goatherds from the terraces with a handful of light spears. They throw hard at close range, then run, and they can outrun anything on two feet.',
    needs: ['slings'], cost: { food: 30, timber: 20 }, drill: 30,
    upgrades: [{ tech: 'arms', text: 'Bronze heads on every javelin.', add: { shot: 0.15 } }],
  },
  shock: {
    name: 'Swordsmen', one: 'swordsman',
    text: 'Men with long bronze swords and helmets of boar tusk. They go through a line of spears like a door, if the arrows leave enough of them.',
    needs: ['arms'], cost: { food: 60, brick: 50 }, drill: 50,
    lean: { defence: 1, armour: 0.15 },
  },
  archer: {
    name: 'Archers', one: 'archer', missile: 'arrow',
    text: 'The horn bow reaches across the whole field. Archers wear down whatever has no shield, and are lost if anything reaches them.',
    needs: ['bow'], cost: { food: 40, timber: 60 }, drill: 50,
    upgrades: [{ tech: 'arms', text: 'Bronze arrowheads.', add: { shot: 0.1 } }],
  },
  cart: {
    name: 'Chariots', one: 'chariot',
    text: 'Two horses, two spoked wheels, a driver and a spearman. They are round your flank before you have turned to look, and they break on a wall of spears.',
    needs: ['chariots'], cost: { food: 80, timber: 150, brick: 30 }, drill: 70,
    lean: { speed: 0.4, run: 0.9, impact: -0.1 },
    upgrades: [{ tech: 'arms', text: 'Bronze fittings and a long thrusting spear.', add: { attack: 1, impact: 0.1 } }],
  },
  guard: {
    name: 'Companions', one: 'companion',
    text: "The lord's followers, who eat at his table and fight where he stands: bronze from throat to knee, and no other trade. There are never many.",
    needs: ['kingship', 'arms'], cost: { food: 100, brick: 100, favour: 40 }, drill: 80,
  },
  priest: {
    name: 'The chorus', one: 'singer',
    text: 'Women of the shrine with lyres, rattles and a hymn both sides were raised on. They kill nobody. Men who walk toward that sound find each step harder than the last, and a company that loses its nerve to it lays down its spears where a beaten one would run. Javelins and arrows do not listen.',
    needs: ['games'], cost: { food: 50, favour: 30 }, drill: 45,
    lean: { calm: 0.2, sway: 3 },
    upgrades: [
      { tech: 'epics', text: 'What the lyre sings of is known on both sides of the field, and carries.', add: { sway: 5 } },
      { tech: 'priesthood', text: 'Serving the gods is their whole work, and they are not afraid of yours.', add: { awe: 0.5, morale: 8 } },
      { tech: 'oracle', text: 'The oracle has spoken on today, and your own side has heard it.', add: { calm: 0.3 } },
      { tech: 'patron', text: 'The Lady of the city walks with them.', add: { awe: 0.5, sacred: 2 } },
    ],
  },
  envoy: {
    name: 'Heralds', one: 'herald',
    text: 'Men with an olive staff whom nobody may touch. They stop a company and talk, and while they talk it does not fight; talk long enough and it goes home. When half an enemy host is out of the fight, heralds offer the rest terms, and they are taken.',
    needs: ['guests'], cost: { food: 50, timber: 30 }, drill: 35,
    lean: { talk: 0.3 },
    upgrades: [
      { tech: 'law', text: 'They say what was decided last time, and nobody can call it new.', add: { talk: 0.5 } },
      { tech: 'script', text: 'A sealed tablet says the same thing tomorrow: they can be heard a third time.', add: { ammo: 1 } },
      { tech: 'kingship', text: 'They speak for the great hall.', add: { talk: 0.7, parley: 4, sacred: 2 } },
    ],
  },
});

/** The hosts a city of the bay may have to face, weakest first. */
export const FOES: FoeDef[] = [
  {
    id: 'rustlers', name: 'Cattle raiders', heritage: 'aegean', epoch: 1,
    text: 'Men from over the ridge who have been lifting your goats, and have now come for the oxen. A few spears and a few javelins.',
    squads: [['spear', 'centre', 0, 9], ['skirmish', 'skirmish', 0, 6]],
    stances: { left: 'advance', centre: 'advance', right: 'advance' }, arms: [],
    // Thieves by need, with the same gods as you and a ridge to go back over.
    faith: 1.5, order: 1,
    prize: { food: 90, timber: 40 }, renown: 1,
  },
  {
    id: 'nextbay', name: 'The men of the next bay', heritage: 'aegean', epoch: 1,
    text: 'They say the fishing ground off the headland is theirs. Their levy is as big as yours and has shields.',
    squads: [['spear', 'centre'], ['skirmish', 'skirmish', 0, 8]],
    stances: { left: 'advance', centre: 'advance', right: 'advance' }, arms: ['shields'],
    // Neighbours: the same gods, and a grievance they believe in.
    faith: 3, order: 2,
    prize: { food: 120, timber: 90, brick: 50 }, renown: 2,
  },
  {
    id: 'pirates', name: 'Sea raiders', heritage: 'aegean', epoch: 1,
    text: 'Three long ships on the beach at dawn. They do this for a living: they will stand off and throw until you come to them.',
    squads: [['spear', 'centre'], ['spear', 'centre', 0, 10], ['skirmish', 'skirmish'], ['skirmish', 'skirmish', 0, 6]],
    stances: { left: 'hold', centre: 'hold', right: 'hold' }, arms: ['shields'],
    // Sailors fear every god there is, and have heard every offer.
    faith: 1.5, order: 4.5,
    prize: { food: 160, timber: 140, brick: 80, favour: 15 }, renown: 3,
  },
  {
    id: 'citadel', name: 'The lord of the high citadel', heritage: 'aegean', epoch: 2,
    text: 'He holds the pass inland and wants the coast as well. A proper army: a wall of tower shields, swordsmen on the wing and archers to soften you first.',
    squads: [['spear', 'centre', 1], ['spear', 'centre'], ['shock', 'right', 0, 8], ['archer', 'reserve', 0, 8], ['skirmish', 'skirmish']],
    stances: { left: 'hold', centre: 'hold', right: 'hold' }, arms: ['shields', 'spearwall', 'arms', 'bow'],
    // He has a shrine of his own on the rock, and men who eat at his table.
    faith: 7, order: 6,
    prize: { food: 260, timber: 220, brick: 220, favour: 30 }, renown: 5,
  },
  {
    id: 'eastern', name: 'An army out of the east', heritage: 'two-rivers', epoch: 2,
    text: 'Ships from the far shore, and off them men with tall shields, slings and heavy carts drawn by wild asses. They fight in a way your captains have not seen.',
    squads: [['cart', 'left'], ['shock', 'left', 1], ['spear', 'centre', 1], ['spear', 'centre', 1], ['shock', 'right', 0, 8], ['skirmish', 'skirmish', 1], ['archer', 'reserve'], ['priest', 'reserve', 0, 6]],
    stances: { left: 'flank', centre: 'advance', right: 'advance' }, arms: ['shields', 'spearwall', 'arms', 'bow', 'warcarts', 'festivals', 'epics'],
    // They have brought their temple singers across the sea, and they are a long way from the temple.
    faith: 5, order: 5.5,
    prize: { food: 340, timber: 320, brick: 280, favour: 50 }, renown: 7,
  },
  {
    id: 'highking', name: "The High King's host", heritage: 'aegean', epoch: 2,
    text: 'The lord of the lion gate has called out every hall that owes him service, to remind yours that it is one of them. Veterans, chariots on both wings and his companions in the middle.',
    squads: [
      ['cart', 'left', 1], ['spear', 'left', 2], ['guard', 'centre', 2], ['spear', 'centre', 2], ['shock', 'right', 2], ['cart', 'right', 2],
      ['skirmish', 'skirmish', 1], ['archer', 'reserve', 2], ['envoy', 'reserve', 1],
    ],
    stances: { left: 'advance', centre: 'advance', right: 'flank' }, arms: ['shields', 'spearwall', 'arms', 'bow', 'chariots', 'kingship', 'guests', 'law'],
    // His heralds wait behind the line until there is something to say, and then say what he will accept. Nobody talks his companions out of anything.
    faith: 6.5, order: 9,
    prize: { food: 600, timber: 600, brick: 600, favour: 120 }, renown: 12,
  },
];
