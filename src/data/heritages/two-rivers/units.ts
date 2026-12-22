import { defineUnits, type FoeDef } from '../../units';

/**
 * The host of the Land of Two Rivers: a levy of spearmen behind tall hide
 * shields, slingers out in front, axemen and archers once there is bronze and
 * horn to arm them, and four-wheeled battle carts behind teams of onagers.
 * And, for a city that would sooner not fight, the singers of the temple and
 * heralds with sealed gifts.
 */
export const UNITS = defineUnits({
  spear: {
    name: 'Spearmen', one: 'spearman',
    text: 'The levy: a spear from every household, shoulder to shoulder. They stop carts and hold the line while others win the battle.',
    needs: ['levy'], cost: { food: 40, timber: 30 }, drill: 40,
    upgrades: [
      { tech: 'shields', text: 'Tall hide shields: harder to hurt, by hand or from afar.', add: { defence: 2, armour: 0.85 } },
      { tech: 'spearwall', text: 'They lock shields and stand against a charge.', add: { brace: 0.3, morale: 8 } },
      { tech: 'arms', text: 'Bronze spearheads and copper helmets.', add: { attack: 2, armour: 0.2 } },
    ],
  },
  skirmish: {
    name: 'Slingers', one: 'slinger', missile: 'stone',
    text: 'Herd boys with slings. A stone carries farther than a thrown spear and there are always more stones. They run from anything heavy.',
    needs: ['slings'], cost: { food: 30, timber: 15 }, drill: 30,
    lean: { range: 5, shot: -0.15, ammo: 1 },
    upgrades: [{ tech: 'arms', text: 'Cast lead shot flies truer than river stones.', add: { shot: 0.12 } }],
  },
  shock: {
    name: 'Axemen', one: 'axeman',
    text: 'Picked men with bronze axes and no shields to slow them. They cut through a line of spears, and arrows cut through them.',
    needs: ['arms'], cost: { food: 60, brick: 50 }, drill: 50,
    lean: { attack: 1.5 },
  },
  archer: {
    name: 'Archers', one: 'archer', missile: 'arrow',
    text: 'The horn bow reaches across the whole field. Archers wear down whatever has no shield, and are lost if anything reaches them.',
    needs: ['bow'], cost: { food: 40, timber: 60 }, drill: 50,
    upgrades: [{ tech: 'arms', text: 'Bronze arrowheads.', add: { shot: 0.1 } }],
  },
  cart: {
    name: 'War carts', one: 'war cart',
    text: 'Four solid wheels, four onagers, a driver and a man with javelins. Slow to turn and terrible to stand in front of, unless you have a spear and the nerve to plant it.',
    needs: ['warcarts'], cost: { food: 80, timber: 150, brick: 30 }, drill: 70,
    lean: { speed: -0.4, run: -0.9, impact: 0.2, armour: 0.3, defence: 1 },
    upgrades: [{ tech: 'arms', text: 'Bronze tyres and javelin heads.', add: { attack: 1, impact: 0.1 } }],
  },
  guard: {
    name: 'Royal guard', one: 'guardsman',
    text: "The king's own household: copper helmets, studded cloaks, long spears, and nothing to do all year but practise. There are never many.",
    needs: ['kingship', 'arms'], cost: { food: 100, brick: 100, favour: 40 }, drill: 80,
  },
  priest: {
    name: 'Temple singers', one: 'singer',
    text: 'Lamentation priests with drums and a hymn older than the city. They kill nobody. Men who walk toward that sound find each step harder than the last, and a company that loses its nerve to it lays down its spears where a beaten one would run. Stones and arrows do not listen.',
    needs: ['festivals'], cost: { food: 50, favour: 30 }, drill: 45,
    lean: { awe: 0.2, speed: -0.1 },
    upgrades: [
      { tech: 'epics', text: 'The long songs of the flood carry farther than a hymn.', add: { sway: 5 } },
      { tech: 'priesthood', text: 'Servants of the god, who do nothing else and fear nothing else.', add: { awe: 0.5, morale: 8 } },
      { tech: 'omens', text: 'They have read the day, and tell your own side how it ends.', add: { calm: 0.3 } },
      { tech: 'citygod', text: 'The god of the city walks with them.', add: { awe: 0.5, sacred: 2 } },
    ],
  },
  envoy: {
    name: 'Heralds', one: 'herald',
    text: 'Men with a staff, a sealed gift and the right to cross a battlefield. They stop a company and talk, and while they talk it does not fight; talk long enough and it goes home. When half an enemy host is out of the fight, heralds offer the rest terms, and they are taken.',
    needs: ['envoys'], cost: { food: 50, timber: 30 }, drill: 35,
    lean: { parley: 2 },
    upgrades: [
      { tech: 'law', text: 'They speak for what has always been done, and are believed.', add: { talk: 0.5 } },
      { tech: 'writing', text: 'A sealed tablet says the same thing tomorrow: they can be heard a third time.', add: { ammo: 1 } },
      { tech: 'kingship', text: "They speak with the king's voice.", add: { talk: 0.7, parley: 4, sacred: 2 } },
    ],
  },
});

/** The hosts a city of the Two Rivers may have to face, weakest first. */
export const FOES: FoeDef[] = [
  {
    id: 'herders', name: 'Hill herders', heritage: 'two-rivers', epoch: 1,
    text: 'Herdsmen from the eastern hills, come down in a dry year for your barley. They have spears, slings and no plan.',
    squads: [['spear', 'centre', 0, 9], ['skirmish', 'skirmish', 0, 6]],
    stances: { left: 'advance', centre: 'advance', right: 'advance' }, arms: [],
    // Hungry men a long way from their own shrines, who would as soon be given barley as take it.
    faith: 1.5, order: 1,
    prize: { food: 90, timber: 40 }, renown: 1,
  },
  {
    id: 'upriver', name: 'The village upriver', heritage: 'two-rivers', epoch: 1,
    text: 'They have dammed the stream that feeds your fields, and say it was always theirs. Their levy is as big as yours and has shields.',
    squads: [['spear', 'centre'], ['skirmish', 'skirmish', 0, 8]],
    stances: { left: 'advance', centre: 'advance', right: 'advance' }, arms: ['shields'],
    // Neighbours: the same gods, and a grievance they believe in.
    faith: 2.5, order: 3,
    prize: { food: 120, timber: 90, brick: 50 }, renown: 2,
  },
  {
    id: 'marsh', name: 'Marsh raiders', heritage: 'two-rivers', epoch: 1,
    text: 'Reed-boat people from the great marsh, who take what they want from the river villages and are gone. Many slings, and they will not come to you.',
    squads: [['spear', 'centre'], ['spear', 'centre', 0, 10], ['skirmish', 'skirmish'], ['skirmish', 'skirmish', 0, 6]],
    stances: { left: 'hold', centre: 'hold', right: 'hold' }, arms: ['shields'],
    // They fear what lives in the reeds, and nothing a townsman can say to them.
    faith: 1.5, order: 4.5,
    prize: { food: 160, timber: 140, brick: 80, favour: 15 }, renown: 3,
  },
  {
    id: 'kesh', name: 'The men of Keshur', heritage: 'two-rivers', epoch: 2,
    text: 'The next city down the river, older than yours and sure of it. A proper army: a wall of shields, axemen behind it and archers to soften you first.',
    squads: [['spear', 'centre', 1], ['spear', 'centre'], ['shock', 'right', 0, 9], ['archer', 'reserve'], ['skirmish', 'skirmish']],
    stances: { left: 'hold', centre: 'hold', right: 'hold' }, arms: ['shields', 'spearwall', 'arms', 'bow'],
    // An old temple city: it has heard hymns before, and better ones.
    faith: 7.5, order: 5,
    prize: { food: 260, timber: 220, brick: 220, favour: 30 }, renown: 5,
  },
  {
    id: 'sealords', name: 'Lords from the sea', heritage: 'aegean', epoch: 2,
    text: 'Ships drawn up at the river mouth, and men in boar-tusk helmets marching inland behind chariots. They fight in a way your captains have not seen.',
    squads: [['cart', 'left'], ['shock', 'left', 1], ['spear', 'centre', 1], ['spear', 'centre', 1], ['shock', 'right', 0, 8], ['skirmish', 'skirmish', 1], ['archer', 'reserve'], ['priest', 'reserve', 0, 6]],
    stances: { left: 'flank', centre: 'advance', right: 'advance' }, arms: ['shields', 'spearwall', 'arms', 'bow', 'chariots', 'games', 'epics'],
    // A long way from their own shrines, with a chorus to remind them; sworn to a lord who is here.
    faith: 6.5, order: 5.5,
    prize: { food: 340, timber: 320, brick: 280, favour: 50 }, renown: 7,
  },
  {
    id: 'greatking', name: "The Great King's host", heritage: 'two-rivers', epoch: 2,
    text: 'The king of the four quarters has heard of your city and sent an army to explain whose it is. Veterans, carts on both wings and his own guard in the middle.',
    squads: [
      ['cart', 'left', 1], ['spear', 'left', 2], ['guard', 'centre', 2], ['spear', 'centre', 2], ['shock', 'right', 2], ['cart', 'right', 2],
      ['skirmish', 'skirmish', 1], ['archer', 'reserve', 2], ['envoy', 'reserve', 1],
    ],
    stances: { left: 'advance', centre: 'advance', right: 'flank' }, arms: ['shields', 'spearwall', 'arms', 'bow', 'warcarts', 'kingship', 'envoys', 'law'],
    // His heralds wait behind the line until there is something to say, and then say what he will accept. Nobody talks his veterans out of anything.
    faith: 6.5, order: 9,
    prize: { food: 600, timber: 600, brick: 600, favour: 120 }, renown: 12,
  },
];
