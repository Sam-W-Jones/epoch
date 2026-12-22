import type { MatterDef, Things } from '../../matters';

/**
 * What the Land of Two Rivers quarrels over: sixteen matters, told to the
 * player as "you", and what each of its six neighbours sets against the city
 * in each of the seven things that can count. The rules are in `core/contest.ts`
 * and the shapes in `data/matters.ts`. `{them}` may be a city ("Keshur") or a
 * people ("the herders of the east bank"), so no line starts with it or puts a
 * present-tense verb after it.
 */
export const MATTERS: readonly MatterDef[] = [
  // Bands.
  {
    id: 'flocks-in-the-barley', name: 'Flocks in the barley', with: 'band', place: 'fields',
    text: 'Flocks belonging to {them} have come down onto your fields, and the barley is going into their mouths. Their herdsmen say that grass was never yours to fence.',
    aspects: ['plenty', 'might'], stake: { food: 3 },
    ends: {
      won: 'The flocks were driven back up the hill, and the barley stood.',
      lost: 'The barley was grazed to the stubble, and the herdsmen kept to their claim.',
      even: 'The flocks went home with the field half eaten and nothing settled about whose grass it was.',
    },
  },
  {
    id: 'nets-across-the-reach', name: 'Nets across the reach', with: 'band', place: 'water',
    text: 'Nets belonging to {them} are staked across the best reach of the river, where your boats fish. The fish are running, and neither side will lift a stake.',
    aspects: ['plenty', 'craft'], stake: { food: 3 },
    ends: {
      won: 'The stakes came out, and your boats fished the reach.',
      lost: 'The nets stayed, and your boats fished what was left below them.',
      even: 'Both sides fished the reach, each watching the other\'s nets.',
    },
  },
  {
    id: 'cattle-on-the-road', name: 'Cattle on the road', with: 'band', place: 'road',
    text: 'A herd of yours was driven off the valley road, and it is said to be with {them}. You want it back, and you want it known whose road this is.',
    aspects: ['might', 'order'], stake: { food: 3 },
    ends: {
      won: 'The herd came home along the road it had left by.',
      lost: 'The herd was not seen again, and the road was walked by {them} as they pleased.',
      even: 'Some of the herd came back, and nobody said who had kept the rest.',
    },
  },
  {
    id: 'the-clay-beds', name: 'The clay beds', with: 'band', place: 'water',
    text: 'Diggers sent by {them} have come to the clay beds by the river and begun to cut. Your brickmakers have no other clay, and the beds are worth a wall.',
    aspects: ['craft', 'works', 'might'], stake: { brick: 3 },
    ends: {
      won: 'The diggers were sent away, and the clay stayed yours.',
      lost: 'The best of the clay went to {them}, and your brickmakers took the scrapings.',
      even: 'Both sides dug the beds, and neither would leave the other the best of them.',
    },
  },
  {
    id: 'the-northern-grove', name: 'The grove under the hills', with: 'band', place: 'road',
    text: 'The axes of {them} are ringing in the grove under the northern hills, where your carpenters get their beams. A grove cut bare is years in growing back.',
    aspects: ['might', 'works'], stake: { timber: 3 },
    ends: {
      won: 'The axes went quiet, and your carpenters kept their beams.',
      lost: 'The grove was felled for {them}, and your carpenters had the leavings.',
      even: 'The cutting stopped halfway, with the best trees marked by both sides.',
    },
  },

  // Cities.
  {
    id: 'the-sluice', name: 'The sluice on the canal', with: 'city', place: 'water',
    text: 'Men of {them} shut the sluice on the canal that waters your fields, saying the water was their god\'s to give. Your barley is thirsty, and your priests say the god gave it to everyone.',
    aspects: ['plenty', 'faith', 'order'], stake: { food: 3, favour: 1 },
    ends: {
      won: 'The sluice was opened, and the water came down to your fields.',
      lost: 'The sluice stayed shut until {them} chose to open it.',
      even: 'The sluice was opened a hand\'s breadth, and the arguing went on.',
    },
  },
  {
    id: 'the-landing-toll', name: 'The toll at the landing', with: 'city', epoch: [2, 2], place: 'water',
    text: 'Word has come from {them} that every boat tying up at your landing must pay a toll and leave a share of its cargo. Your own boats pay at their quay, and it is time the two were weighed.',
    aspects: ['trade', 'order'], stake: { food: 2, timber: 1 },
    ends: {
      won: 'The tolls were set by your measure, and the boats paid at your landing.',
      lost: 'The tolls were set by {them}, and your landing took the smaller share.',
      even: 'The toll was halved on both banks, and each side counted the other\'s boats.',
    },
  },
  {
    id: 'the-festival', name: 'Whose god the festival is for', with: 'city', place: 'plaza',
    text: 'The feast is kept when the river rises, and priests from {them} have set up their god\'s image in your square. The people say that whichever god is fed first has the harvest.',
    aspects: ['faith', 'plenty'], stake: { favour: 3, food: 1 },
    ends: {
      won: 'Your god was fed first, and the people went home content.',
      lost: 'Their god was fed first, and your people stood and watched.',
      even: 'Both gods were fed together, and the priests did not speak of it after.',
    },
  },
  {
    id: 'the-boundary-stones', name: 'The boundary stones', with: 'city', place: 'fields',
    text: 'Someone has moved the boundary stones between your fields and the fields of {them}. They say it was the flood, and you say it was a spade.',
    aspects: ['order', 'works'], stake: { food: 2, brick: 1 },
    ends: {
      won: 'The stones were set back where the old tablets put them.',
      lost: 'The stones stayed where {them} had set them, and your field was the smaller.',
      even: 'The stones were set in a new line, halfway between the two old claims.',
    },
  },
  {
    id: 'the-runaway-potters', name: 'The runaway potters', with: 'city', place: 'plaza',
    text: 'Potters and brickmakers have left your quarter for the markets of {them}, where the pay is better. You want them back at your kilns, and their wares in your own market.',
    aspects: ['craft', 'trade'], stake: { brick: 2, timber: 1 },
    ends: {
      won: 'The craftsmen came home, and their wares were sold in your market.',
      lost: 'The craftsmen stayed where they were, and their wares were sold by {them}.',
      even: 'Some craftsmen came home, and the rest stayed where the work was better.',
    },
  },
  {
    id: 'the-treaty-tablet', name: 'The treaty tablet', with: 'city', epoch: [2, 2], place: 'plaza',
    text: 'A tablet of terms has come from {them}, to be sworn before the gods of both cities. It binds trade and borders for as long as the tablet lasts, and a bad oath is a long grief.',
    aspects: ['order', 'trade', 'faith'], stake: { favour: 2, food: 1 },
    ends: {
      won: 'The terms were sworn as your scribes had written them.',
      lost: 'The terms were sworn as {them} had written them, with your mark beneath.',
      even: 'Neither tablet was sworn, and the matter was left for another year.',
    },
  },
  {
    id: 'the-brick-wall', name: 'The wall across the old road', with: 'city', epoch: [2, 2], place: 'gate',
    text: 'Builders from {them} are raising a wall of brick across the old road to the east, closer to your gate every month. A wall like that is a claim written in clay.',
    aspects: ['works', 'craft'], stake: { brick: 3, timber: 1 },
    ends: {
      won: 'The wall was stopped, and your gate kept its road.',
      lost: 'The wall was finished, and your gate looked at it every morning.',
      even: 'The wall stopped half built, and both sides went on claiming the road.',
    },
  },

  // Either.
  {
    id: 'the-gleaners', name: 'The gleaners', with: 'any', place: 'fields',
    text: 'After your harvest, gleaners from {them} came into your border fields for the fallen ears, saying the gods leave them for the hungry. Your own poor glean those fields, and there is not enough for both.',
    aspects: ['plenty', 'faith'], stake: { food: 3, favour: 1 },
    ends: {
      won: 'The gleaners were sent home, and your own poor had the fallen ears.',
      lost: 'The gleaners from {them} had the fallen ears, and your own poor went without.',
      even: 'The fallen ears were shared, and nobody went home with a full basket.',
    },
  },
  {
    id: 'the-ford', name: 'The ford on the road', with: 'any', place: 'road',
    text: 'The ford where the valley road crosses the stream has washed out, and an offer has come from {them} to lay it again with their own timbers. Whoever builds the crossing says who may use it.',
    aspects: ['trade', 'works'], stake: { timber: 2, food: 1 },
    ends: {
      won: 'The ford was laid with your timbers, and your carts crossed free.',
      lost: 'The ford was laid by {them}, and your carts paid to cross it.',
      even: 'The ford was laid by both, and nobody could say who owned the crossing.',
    },
  },
  {
    id: 'strangers-at-the-gate', name: 'Strangers at the gate', with: 'any', place: 'gate',
    text: 'A band of strangers has come to your gate, asking for shelter and a hearing before the gods. The strangers are claimed by {them} as runaways, to be given up at once.',
    aspects: ['order', 'might', 'faith'], stake: { favour: 2, food: 1 },
    ends: {
      won: 'The strangers were heard and sheltered, and the claim of {them} was turned away at your gate.',
      lost: 'The strangers were given up, and your gate was shut behind them.',
      even: 'Some of the strangers were given up, and the rest went on their way.',
    },
  },
  {
    id: 'who-keeps-the-market', name: 'Who keeps the market', with: 'any', place: 'plaza',
    text: 'Stalls belonging to {them} have gone up in your square on market day, selling for less than your own people can. The market has always been yours to keep.',
    aspects: ['trade', 'craft'], stake: { food: 1, timber: 1 },
    ends: {
      won: 'The stalls were packed up, and the market was yours again.',
      lost: 'The stalls stayed, and the market was kept by leave of {them}.',
      even: 'The stalls stayed in one corner, and each side kept to its own half.',
    },
  },
];

/** What each of the six neighbours sets against the city, by foe id. */
export const THINGS: Readonly<Record<string, Things>> = {
  herders: {
    plenty: 'their flocks on the hill pastures',
    craft: 'their tanners and felt-makers',
    works: 'their stone folds and cairns',
    might: 'their spears and slings',
    trade: 'their wool and hides, brought down to the river',
    faith: 'their hill-god\'s heaped stones',
    order: 'their elders at the council fire',
  },
  upriver: {
    plenty: 'their terraced barley at the head of the stream',
    craft: 'their potters at the old village',
    works: 'their dam of earth and reeds',
    might: 'their levy behind its tall shields',
    trade: 'their boats on the upper stream',
    faith: 'the old shrine at Ubara',
    order: 'their priest-elders at the shrine',
  },
  marsh: {
    plenty: 'their eel-weirs and fowling nets',
    craft: 'their builders of reed boats',
    works: 'their reed houses on stilts',
    might: 'their slingers in the reeds',
    trade: 'their bundles of smoked fish',
    faith: 'their spirits of the marsh',
    order: 'their headmen of the reed beds',
  },
  kesh: {
    plenty: 'the granaries of Keshur',
    craft: 'the potters\' yards of Keshur',
    works: 'the quays and walls of Keshur',
    might: 'their hired shield wall and archers',
    trade: 'the toll-masters of Keshur',
    faith: 'the temple of Keshur',
    order: 'the scribes of Keshur',
  },
  sealords: {
    plenty: 'the barley of the river villages, carried off to their ships',
    craft: 'their shipwrights at the river mouth',
    works: 'their stockade at the Landing',
    might: 'their boar-tusk helmets and their chariots',
    trade: 'their ships\' holds of tin and amber',
    faith: 'their sea-god\'s altar of oars',
    order: 'their lords and their sworn oaths',
  },
  greatking: {
    plenty: 'the king\'s granaries, filled by tribute',
    craft: 'the king\'s bronze-workers',
    works: 'the walls of Dur-Sharri',
    might: 'the king\'s guard and his carts',
    trade: 'the king\'s caravans',
    faith: 'the king\'s god and his temple-priests',
    order: 'the king\'s scribes and his law',
  },
};
