# Epoch

A browser city-builder and autobattler. Raise a Bronze Age settlement, epoch by epoch, into a city of the future; watch it grow building by building, and go to war with rival cities.

**Status: Milestone E1 (fortune).** You can found a settlement in a river valley and build it up through the first two of eleven epochs: reed houses and a timber palisade, then mudbrick, kilns, a brick wall and a three-terrace ziggurat. Seventy discoveries in seven trees decide what you can build and add their own works to the valley: wells, canals, boats, watchtowers, paved streets. A deck of seventy-three event cards (weather, visitors, windfalls, troubles, stories and legends) is dealt three at a time each dawn, and how each card turns out depends on what the city has made of itself, so no two cities have the same history. Heritages, rivals and war come in later milestones.

- [The plan](docs/PLAN.md): design, tech stack, tech trees, war modes, roadmap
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

Click any outlined plot of ground to see what can be built there; click a building to upgrade it. Drag to move the view, right-drag to turn it, scroll to zoom.

- **Stores** (top left): food, timber, brick and favour, each with how much the city can hold and how fast it is changing. People eat; if the food runs out they leave.
- **People** live in dwellings and staff everything else. A building without its workers produces less.
- **Crews** build one thing each at a time. Anything more waits its turn.
- **Discoveries** (the chip in the top bar, or **T**): the city learns at a steady rate and spends it on the discovery in hand; up to five more can be lined up. Most building levels wait on a discovery, and many discoveries add something to the valley you can see. Learning all five discoveries of a tier in one tree offers a choice of two lasting perks.
- **The epoch** (top-left badge) lists what the city needs to become a City-State: people, the first terrace of the ziggurat, eight discoveries in at least four trees, and a payment. It opens more ground, a third crew, the mudbrick levels of every building and a second tier of discoveries.
- **Fortune** (the chip under the top bar, or **F**): a hand of three cards is dealt soon after the founding and at every dawn, and again when something great is finished. Play one card, one way, or none. Each answer shows the grade your city would get and what it turns on: the city's seven aspects (one for each tree of discoveries) and particular discoveries and buildings. The bar rises as the city grows, so a city strong in one thing does best when that thing is asked for. Troubles **loom**: passed over, they arrive by themselves two dawns later. Some cards last for days and change the look of the valley; some begin stories that come back; a few offer the right to raise a legendary building. The chronicle keeps all of it. The menu can stop the game pausing at dawn.
- **Speed**: space pauses, 1, 2 and 3 set the pace. A day lasts five minutes.
- **Saving**: the city is saved in the browser as you play. The menu (☰) can export it as a line of text and import it again.

Two other pages are for looking at the art: `lookdev.html` is the original look-dev scene (with the spearman drill), and `gallery.html` shows every level of every building side by side, and every public work.

## How it is put together

```
src/
  core/     The simulation: city, economy, research, the event deck, calendar, goals, saves, road graph. No DOM, no three.js; it runs headless in the tests.
  data/     Content as typed modules: resources, buildings and their levels, discoveries, public works, the event cards, the epoch ladder, the River Valley map.
  kit/      The procedural art kit: geometry builder, material, palette, parts, building and public-work recipes, puppets.
  render/   Stage (camera, lights, sky, post-processing), terrain, particles, construction sites.
  game/     The playable city: controller (clock, speed, save slot), scene, weather, townsfolk, plot markers, interface.
  lookdev/  The look-dev scene.
  gallery/  The building gallery.
  ui/       Shared interface theme.
tests/      Unit tests: simulation rules, the tech trees, the deck's rules and every card in it, economy pacing with scripted players, map layout, every building and public-work model.
docs/       Plan and style guide.
```

Stack: TypeScript, Vite, three.js, React, Zustand, Vitest. All art is generated in code; there are no image or model files.

## Deployment

`.github/workflows/ci.yml` typechecks, tests and builds every push and pull request.

`.github/workflows/deploy.yml` publishes `main` to GitHub Pages. It needs one setting first: in the repository, **Settings → Pages → Build and deployment → Source: GitHub Actions**.
