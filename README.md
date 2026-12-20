# Epoch

A browser city-builder and autobattler. Raise a Bronze Age settlement, epoch by epoch, into a city of the future; watch it grow building by building, and contend with rival cities, by war or by whatever else your city is good at.

**Status: Milestone M3 (battles).** You choose a people and found a settlement, then build it up through the first two of eleven epochs. There are two peoples so far. The **Land of Two Rivers** builds in a river valley: reed houses and a timber palisade, then mudbrick, kilns, a brick wall and a three-terrace ziggurat. The **Aegean** builds on a rocky bay: stone huts under thatch and a stockade, then whitewash and terracotta tile, red columns, a wall of fitted boulders and a painted hall on the rock. Each has its own map, its own models for every building, seventy-two discoveries in seven trees (forty of them its own), its own public works, and its own deck of some seventy-five event cards, drawn as tarot cards and dealt three at a time each dawn. How each card turns out depends on what the city has made of itself, so no two cities have the same history. A third people, rivals and war come in later milestones. Either can now raise an army of six kinds of soldier, draw it up, and march on six enemies in turn; each battle is fought in a moment and then watched, from the first sling stones to the rout. Rival cities, sieges and the ways of winning without an army are planned next.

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

The game opens on the founding screen: choose a people, and their settlement is founded. Click any outlined plot of ground to see what can be built there; click a building to upgrade it. Drag to move the view, right-drag to turn it, scroll to zoom.

- **Stores** (top left): food, timber, brick and favour, each with how much the city can hold and how fast it is changing. People eat; if the food runs out they leave.
- **People** live in dwellings and staff everything else. A building without its workers produces less.
- **Crews** build one thing each at a time. Anything more waits its turn.
- **Discoveries** (the chip in the top bar, or **T**): the city learns at a steady rate and spends it on the discovery in hand; up to five more can be lined up. Most building levels wait on a discovery, and many discoveries add something to the valley you can see. Learning every discovery of a tier in one tree offers a choice of two lasting perks. Each people has one favoured tree with a sixth discovery in every tier.
- **The epoch** (top-left badge) lists what the city needs to become a City-State: people, the first terrace of the ziggurat, eight discoveries in at least four trees, and a payment. It opens more ground, a third crew, the mudbrick levels of every building and a second tier of discoveries.
- **Fortune** (the chip under the top bar, or **F**): a hand of three cards is dealt soon after the founding and at every dawn, and again when something great is finished. Play one card, one way, or none. Each answer shows the grade your city would get and what it turns on: the city's seven aspects (one for each tree of discoveries) and particular discoveries and buildings. The bar rises as the city grows, so a city strong in one thing does best when that thing is asked for. Troubles **loom**: passed over, they arrive by themselves two dawns later. Some cards last for days and change the look of the valley; some begin stories that come back; a few offer the right to raise a legendary building. The chronicle keeps all of it. The menu can stop the game pausing at dawn.
- **War** (the crossed-swords chip in the top bar, or **W**): once the city has learned the Militia Levy it can muster companies from people it can spare. They cost food and timber, take time to drill, and are missing from the workforce while they stand. Give each a place (skirmish line, left wing, centre, right wing or reserve) by choosing it and then choosing where it goes, give each wing its orders, read the omens for the enemy at the gates, and march. The battle is decided at once and then played back: space stops it, 1, 2 and 3 set the speed, the bar at the bottom can be dragged to any moment, and Esc goes to the report. Drag, turn and zoom the field as you would the city; "Follow" gives the camera back. Winning brings spoils and renown, and the survivors learn. The wounded return in time; the dead do not.
- **Speed**: space pauses, 1, 2 and 3 set the pace. A day lasts five minutes.
- **Saving**: the city is saved in the browser as you play. The menu (☰) can export it as a line of text and import it again, and "Found a new city" there goes back to the choice of people.

Two other pages are for looking at the art: `lookdev.html` is the original look-dev scene (with the spearman drill), and `gallery.html` shows every level of every building of each people side by side, and every public work.

## How it is put together

```
src/
  core/     The simulation: city, economy, research, the event deck, the army, calendar, goals, saves, road graph. `core/battle/` is the battle: a setup goes in, a log of the whole fight comes out. No DOM, no three.js; it runs headless in the tests.
  data/     Content as typed modules: resources, the epoch ladder, and the shapes of buildings, discoveries, works and cards. `data/heritages/<id>/` is one people's content pack: map, buildings, discoveries, works, cards, goals, soldiers and enemies.
  kit/      The procedural art kit: geometry builder, material, palette, shared parts, puppets. `kit/<id>/` is one people's recipes for every building and public work, the dressing of its ground, and its soldiers, cart, standard and battlefield. `kit/warband.ts` is the soldier rig they all share.
  render/   Stage (camera, lights, sky, post-processing), terrain, particles, construction sites.
  game/     The playable city: controller (clock, speed, save slot), scene, weather, townsfolk, plot markers, interface. `game/battle/` plays a battle's log back on a field of its own.
  lookdev/  The look-dev scene.
  gallery/  The building gallery.
  ui/       Shared interface theme.
tests/      Unit tests, run for every heritage: simulation rules, the tech trees, the deck's rules and every card in it, economy pacing with a scripted player for each people, what sets the heritages apart, saves, map layout, every building and public-work model, the army's rules, the battle (the same setup always gives the same fight), every soldier's gear and a whole battle played back for each people.
docs/       Plan and style guide.
```

Stack: TypeScript, Vite, three.js, React, Zustand, Vitest. All art is generated in code; there are no image or model files.

## Deployment

`.github/workflows/ci.yml` typechecks, tests and builds every push and pull request.

`.github/workflows/deploy.yml` publishes `main` to GitHub Pages. It needs one setting first: in the repository, **Settings → Pages → Build and deployment → Source: GitHub Actions**.
