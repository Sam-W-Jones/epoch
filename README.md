# Epoch

A browser city-builder and autobattler. Raise a Bronze Age settlement, epoch by epoch, into a city of the future; watch it grow building by building, and contend with rival cities, by war or by whatever else your city is good at.

**Status: stage R2 (the open city).** The game is played in rounds. Each round has a dawn, the tidings of which neighbour comes and why, a day of building and learning, one contest with that neighbour, and the reckoning. Nothing takes time: a building goes up the day it is paid for, and a discovery is learned the moment it is bought. You choose a people and found a settlement, then build it up through the first two of eleven epochs. There are two peoples so far. The **Land of Two Rivers** builds in a river valley: reed houses and a timber palisade, then mudbrick, kilns, a brick wall and a three-terrace ziggurat. **The Middle Sea** builds on a rocky bay: stone huts under thatch and a stockade, then whitewash and terracotta tile, red columns, a wall of fitted boulders and a painted hall on the rock. Each has its own map, its own models for every building, seventy-two discoveries in seven trees (forty of them its own), its own public works, its own deck of some seventy-five event cards drawn as tarot cards, and its own neighbours: two bands and four cities, each city with a temper and a standing toward you, and sixteen matters to quarrel over. A contest is met in one of up to seven ways (by arms, awe or terms from the founding; by bounty, trade, great works and learning as the city grows), or given way to. The people sent are seen leaving by the gate, and the day is told as one short story. By arms, the battle at its heart can be watched, from the first sling stones to the rout. Any land building may be raised on any land site, so a city can be all shrines, all markets or farms inside its walls. A trade off its own ground gives less, buildings of one kind in number make named quarters, and a city overwhelmingly one thing can carry an even day by weight. A third people, the Northern, comes next.

- [The plan](docs/PLAN.md): design, tech stack, tech trees, war and the other ways to contend, roadmap
- [The style guide](docs/STYLE.md): the visual rules everything on screen follows

## Running it

Needs [Node.js](https://nodejs.org) 26 or later.

```sh
npm install
npm run dev
```

Then open <http://localhost:5173/>.

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm test` | Unit tests (Vitest) |
| `npm run typecheck` | TypeScript, strict |
| `npm run build` | Typecheck, then production build into `dist/` |
| `npm run preview` | Serve the production build locally |

## Playing

The game opens on the founding screen: choose a people, and their settlement is founded. Drag to move the view, right-drag to turn it, scroll to zoom.

A round goes like this:

1. **Dawn.** The stores fill with what the round brought, people arrive, the knowledge comes in, anything on the wanted list that can now be paid for is bought, and damaged buildings are mended. A hand of three fortune cards is dealt.
2. **The hand.** Play one card, one way; the other two go back into the deck. Only when the city can pay for none of the answers may the hand be let go. Each answer names what in your city bears on it (an aspect, particular discoveries and buildings) and what each outcome would bring, but not how it will turn out: that is told once it is played. Troubles **loom**: passed over, they come by themselves a few rounds later. Some cards change the look of the valley; some begin stories that come back; a few offer a legendary building.
3. **The tidings** (the card at top right, or **Enter**). Who comes today, over what, and what is at stake. The sheet shows what the city brings to the matter and the ways to meet them: **by arms**, **by awe** and **by terms** from the start, and **by bounty**, **by trade**, **by great works** and **by learning** as the city grows (a closed way says what opens it). Each says who would go, how it looks ("The odds lean your way", "They have the better of it") and what a win would bring and a loss would cost. Or **give way**, which costs a little and risks nothing.
4. **The day.** Each crew raises, improves or mends one building (three crews in the first epoch). Click any outlined plot to see what can be built there: what is at home on that ground, what else can stand there and what it would give (a trade off its own ground gives less; a house, shrine, store or market gives the same anywhere), and what cannot, with the reason. Discoveries (**T**) are bought outright with knowledge and goods, or put on the wanted list for a later dawn. Up to five can wait. The host (**W**) is mustered here.
5. **The contest.** The people you sent leave by the gate (about five seconds; **Space**, **Enter** or a click passes it). Then the day is told in three sentences and one word (a city that is overwhelmingly one thing may win a day that would have been even "by weight", for half the spoils), with what told for and against the city, and reckoned: spoils, losses, favour, settlers, how your standing with that city moved. By arms, "Watch the battle" plays the battle back.
6. **The reckoning.** "To the next dawn" (or **Enter**) begins the next round.

- **Stores** (top left): food, timber, brick (or stone) and favour, each with how much the city can hold and what a round brings. People eat; if the food runs out they leave.
- **People** live in dwellings and staff everything else. A building without its workers produces less, and counts only half toward what the city is known for. Soldiers do not work.
- **Quarters** (a banner in the top bar and in the panel): enough buildings of one kind past their first level make a named quarter with a standing bonus, such as four shrines for a temple quarter, three markets for a merchants' quarter, or five farms for the breadbasket. The counts are beyond what an ordinary city builds, so a strange city has a reason to be strange.
- **The epoch** (top-left badge) lists what the city needs to become a City-State: people, the first terrace of the great building, eight discoveries in at least four trees, and a payment. It opens more ground, another crew, the mudbrick levels of every building and a second tier of discoveries.
- **The host and the neighbours** (the crossed-swords chip, or **W**): muster companies from people the city can spare, give each a place and each wing its orders. Festivals (or the Games) let the city raise **singers**, and Envoys (or Guest-Friendship) **heralds**: they carry awe and terms. The neighbours page shows every neighbour the city knows: its temper, its standing, how strong it is in each aspect beside your city, and how easily it is moved by song or by talk. A city whose standing rises far enough comes into your orbit and pays tribute.
- **Saving**: the city is saved in the browser as you play. The menu (☰) can export it as a line of text and import it again, and "Found a new city" there goes back to the choice of people.

Two other pages are for looking at the art: `lookdev.html` is the original look-dev scene (with the spearman drill), and `gallery.html` shows every level of every building of each people side by side, and every public work.

## How it is put together

```
src/
  core/     The simulation: city, economy, research, the round, the contest, the region and its standing, the event deck, the army, goals, saves, road graph. `core/battle/` is the battle: a setup goes in, a log of the whole fight comes out. No DOM, no three.js; it runs headless in the tests.
  data/     Content as typed modules: resources, the epoch ladder, and the shapes of buildings, discoveries, works and cards. `data/heritages/<id>/` is one people's content pack: map, buildings, discoveries, works, cards, goals, soldiers, neighbours and the matters they come over.
  kit/      The procedural art kit: geometry builder, material, palette, shared parts, puppets. `kit/<id>/` is one people's recipes for every building and public work, the dressing of its ground, and its soldiers, cart, standard and battlefield. `kit/warband.ts` is the soldier rig they all share.
  render/   Stage (camera, lights, sky, post-processing), terrain, particles, construction sites.
  game/     The playable city: controller (the round, the save slot), scene, weather, townsfolk, plot markers, interface, and the words the screens use for odds. `game/battle/` plays a battle's log back on a field of its own.
  lookdev/  The look-dev scene.
  gallery/  The building gallery.
  ui/       Shared interface theme.
tests/      Unit tests, run for every heritage: the round and the contest, simulation rules, the tech trees, the deck's rules and every card in it, economy pacing with a scripted player for each people, what sets the heritages apart, saves, map layout, every building and public-work model, the army's rules, the battle (the same setup always gives the same fight), singers, heralds and the endings they bring, every soldier's gear and a whole battle played back for each people.
docs/       Plan and style guide; `docs/briefs/` holds each stage's brief and its builders' notes.
```

Stack: TypeScript, Vite, three.js, React, Zustand, Vitest. All art is generated in code; there are no image or model files.

## Deployment

`.github/workflows/ci.yml` typechecks, tests and builds every push and pull request.

`.github/workflows/deploy.yml` publishes `main` to GitHub Pages. It needs one setting first: in the repository, **Settings → Pages → Build and deployment → Source: GitHub Actions**.
