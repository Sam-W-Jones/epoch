# Epoch

A browser city-builder and autobattler. Raise a Bronze Age settlement, epoch by epoch, into a city of the future; watch it grow building by building, and go to war with rival cities.

**Status: Milestone 1 (the city).** You can found a settlement in a river valley and build it up through the first two of eleven epochs: reed houses and a timber palisade, then mudbrick, kilns, a brick wall and a three-terrace ziggurat. Tech trees, rivals and war come in later milestones.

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
- **The epoch** (top-left badge) lists what the city needs to become a City-State, which opens more ground, a third crew and the mudbrick levels of every building.
- **Speed**: space pauses, 1, 2 and 3 set the pace. A day lasts five minutes.
- **Saving**: the city is saved in the browser as you play. The menu (☰) can export it as a line of text and import it again.

Two other pages are for looking at the art: `lookdev.html` is the original look-dev scene (with the spearman drill), and `gallery.html` shows every level of every building side by side.

## How it is put together

```
src/
  core/     The simulation: city, economy, calendar, goals, saves, road graph. No DOM, no three.js; it runs headless in the tests.
  data/     Content as typed modules: resources, buildings and their levels, the epoch ladder, the River Valley map.
  kit/      The procedural art kit: geometry builder, material, palette, parts, building recipes, puppets.
  render/   Stage (camera, lights, sky, post-processing), terrain, particles, construction sites.
  game/     The playable city: controller (clock, speed, save slot), scene, townsfolk, plot markers, interface.
  lookdev/  The look-dev scene.
  gallery/  The building gallery.
  ui/       Shared interface theme.
tests/      Unit tests: simulation rules, economy pacing, map layout, every building model.
docs/       Plan and style guide.
```

Stack: TypeScript, Vite, three.js, React, Zustand, Vitest. All art is generated in code; there are no image or model files.

## Deployment

`.github/workflows/ci.yml` typechecks, tests and builds every push and pull request.

`.github/workflows/deploy.yml` publishes `main` to GitHub Pages. It needs one setting first: in the repository, **Settings → Pages → Build and deployment → Source: GitHub Actions**.
