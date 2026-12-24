# Epoch — Game Plan

> **Rescoped on 2026-12-20 at your request, and approved by you that day.** The game is played in rounds, the city contends with a neighbour at the end of every round, and the city is to be opened up so that you choose what is built where. [Section 0](#0-the-rescope-of-2026-12-20) is the record of what was decided; sections 2, 7, 11 and 13 are rewritten to match it.

*v0.8. Drafted 2026-12-19. Milestone 0 was built and its look approved on 2026-12-20, so the art direction (procedural 3D diorama) is settled; see the [style guide](STYLE.md). Also on 2026-12-20 the epoch ladder was extended to run from the Bronze Age to a futuristic age (section 3), and the roadmap was re-cut to match (section 13). Milestone 1 (the city vertical slice) and Milestone 2 (discoveries, mastery, public works and the change of epoch) were built on 2026-12-20 and are waiting for your playtest; section 13 says what is in each. Heritages (section 4) and the event deck with its legendary buildings (section 10) were added to the plan on 2026-12-20. The event deck (Milestone E1) was built the same day and is waiting for your playtest; section 10 ends with how it was built, and section 13 says what is in it. The Middle Sea heritage and the founding screen (Milestone H1) were built on 2026-12-20 too, and the event cards were restyled as tarot cards at your request; section 4 ends with how heritages were built, and section 13 says what is in H1.*

Epoch is a browser city-builder / autobattler. You raise a city from a Bronze Age riverside settlement, epoch by epoch, into a city of the future, growing it through seven interlocking tech trees, and you contend with rival cities in whichever way your city is good at: by arms, or by its priests and poets, its learning, its envoys or its markets (section 11). The city visibly transforms with every upgrade. That transformation is the heart of the game.

---

## 0. The rescope of 2026-12-20

*Proposed on 2026-12-20 after your notes of that day, and approved by you the same day with its three recommendations. It is folded into the sections it changes; this is the record of what was decided and why.*

**What you said.** The city is not customisable enough: plots are tied to particular buildings and each building has one path. Waiting for time to pass is not the game you had in mind: you make build choices, and then the city goes into a quick contest with a neighbouring city, once a round, told as a story more than simulated as a battle. The battle simulator is not unwelcome, but it has too much of the weight. The event cards and the graphics are right.

**Where the game stood.** It was a real-time builder. Stores filled by the minute, buildings, discoveries and companies each took time, and a day lasted five minutes. Of the twenty-seven plots only the town lots gave a choice. Every building had one line of four levels. The contest with other cities was a battle simulator with an order of battle to set, reached through its own screen, against six hosts met in a fixed order.

**What was decided**

1. **Rounds, not a clock.** Dawn, tidings, build, the contest, the reckoning. Everything is finished the day it is begun. Section 2.
2. **A contest every round.** The city butts heads with one neighbour a round, over a matter that names what will count, by arms, by awe or by terms. It is decided at once and told in a few beats. Section 11.
3. **An open city.** Ground with a character that takes several kinds of building, branches at the third level, and quarters. Section 7.1.
4. **The battle simulator is a way of watching.** When the city goes by arms the battle is simulated and can be watched. Nothing more is built onto it: no generals, formations, raids or sieges as simulated modes. Section 11.5.

**The three choices you made**

1. *The city:* ground with a character, not a free grid.
2. *The way:* you choose arms, awe or terms each round. The city does not choose for you.
3. *The neighbour:* fortune and standing decide who comes, and you are told ahead.

**What carries over, what changes, what stops**

| Carries over as it is | Changes | Stops |
|---|---|---|
| The art: both peoples' kits, maps, models, people, weather, the tarot cards | The economy: yields by the minute become yields by the round | The clock as something to wait on, and the speed buttons |
| The event deck. It dealt one hand a day; a day is now a round | Building, discovery and drill times: all finish within the round | Six enemies met in a fixed order |
| The seven trees of discoveries, mastery, public works, legends | Plots become ground; building lines gain branches; quarters | The war council as the way into a contest |
| The seven aspects, which become the city's strengths in a contest | Rival cities, standing and tempers (written at the start of M4b) become the neighbours | New work on the battle simulator; raid and siege as simulated modes (the old M4c) |
| Soldiers, singers, heralds and the battlefield, as a way of watching | The omens become the forecast; the battle report becomes the reckoning | |

**How it is built.** As you asked on 2026-12-20, each stage is cut into subtasks with a written brief kept in the project (`docs/briefs/`). I write the rules, the briefs and the review; helper models, working in this project, do what a brief can fully specify: the words, the screens, the valley's part and the tests. Stage R1's brief is [R1-the-round.md](briefs/R1-the-round.md).

---

## 1. Design pillars

1. **Every upgrade is visible.** No level-up is only a number. Each building level adds something you can see, each epoch re-skins the whole city, and construction itself is an animation worth watching.
2. **Contests are won before they begin.** It is an autobattler: you build the city, you choose how it meets its neighbour, and then the contest plays itself out. Skill lives in what you built and in reading what happened. A city that does not rely on its army contends as what it is (section 11).
3. **Deep but legible progression.** Seven tech trees and six level-up systems, all data-driven, all explained in the UI by what they unlock and what they change on screen.
4. **One world.** The city you build is the city you defend. The enemy city you scout is the city you besiege, rendered from its real state.
5. **No two runs the same.** Every city is founded on its own seed. What the river does, who comes down the road, which legendary building is ever offered: all of it is drawn from a deck that the city's own choices keep reshaping (section 10).
6. **Everything is regenerable text.** Art, animation, content and balance all live in the repo as code and data, so any asset can be regenerated, diffed and reviewed.

## 2. Core loop

*Rewritten 2026-12-20 for the rescope you approved that day (section 0).*

Epoch is played in **rounds**. There is no clock to wait on.

```
 Dawn ──► Tidings ──► Build and learn ──► The contest ──► The reckoning ──► the next dawn
 the yield,  who comes,   one thing a crew;    by arms, awe     what was won,
 and a hand  over what    discoveries;         or terms         and where the
 of cards                 companies                             neighbour stands
```

1. **Dawn.** The round's yield comes into the stores, with tribute from any city in your orbit. Fortune deals three cards and you play one (section 10).
2. **Tidings.** Which neighbour the city meets today and over what, how the city stands in each thing that will be tried, and who is expected tomorrow.
3. **Build.** Each crew raises or improves one thing (three crews in the first epoch, four in the second; it was to be two and three, but the numbers showed that made an epoch thirteen rounds and left no build free to answer a neighbour). Discoveries are bought with the knowledge the city has gathered, or marked as wanted and bought at the next dawn that can afford them, and companies are mustered. Everything is finished the day it is begun.
4. **The contest.** You choose how the city meets its neighbour: by arms, by awe or by terms, or you give way. It is decided at once and told in a few beats (section 11).
5. **The reckoning.** What was won or lost, and where the neighbour now stands toward you. Then the next dawn.

A round takes a minute or two to play, and an epoch about ten rounds.

- **Round to round:** answer today's quarrel with what you build, and get ready for tomorrow's.
- **Epoch to epoch:** meet the epoch's gate (people, a monument, discoveries, stores) and the whole city steps up; new neighbours show themselves.
- **Campaign:** hegemony over the region: every rival city brought into your orbit, by any mix of arms, awe and terms. A city that never musters a company can finish a campaign.

Nothing is timed, and nothing accrues while the game is closed.

## 3. Scope for v1

| Area | v1 (recommended) | Deferred |
|---|---|---|
| Eras | Eleven epochs, from a Bronze Age settlement to a futuristic city (below), built and released age by age | Alternate-history branches |
| Opponents | Four rival cities and two wandering hosts for each people, met one a round (section 11); a regional map in stage R3 | More neighbours; async PvP against other players' cities |
| Chance | An event deck drawn at each dawn, with scenarios whose outcomes scale with the city, and legendary buildings offered only by rare cards (section 10) | Player-made cards, seasonal decks |
| Heritages | Three peoples to found a city as, each with its own art and its own turn of the tech trees (section 4): Land of Two Rivers, The Middle Sea, Northern | The Silt River, the Desert River, the Monsoon Plain, the Land of the Bow, the Oasis Road, and three that need a ladder of their own (section 4, "Other heritages") |
| Maps | One hand-designed home map per heritage: river valley, harbour bay, fjord | Hill fort, oasis, island |
| City layout | About forty pieces of ground, each with a character that takes several kinds of building, opened in rings (section 7.1) | Free-grid placement |
| Platform | Desktop browsers first, touch-friendly UI | Installable PWA, cloud saves |

**The epoch ladder**

The city never stops being the same city on the same river. Each epoch rebuilds it in the materials of its time.

| # | Epoch | Period flavour | City look | Age (art kit) |
|---|---|---|---|---|
| I | Settlement | Early Bronze | Reed huts, first mudbrick, timber palisade, dirt paths | Ancient |
| II | City-State | Middle Bronze | Dense mudbrick quarters, stepped temple platform, brick walls | Ancient |
| III | Kingdom | Late Bronze | Palace, stone walls with towers, harbour, chariot yards | Ancient |
| IV | Empire | Iron Age | Glazed-brick gate, great ziggurat, processional way, paved avenues | Ancient |
| V | Classical | Antiquity | Marble and columns, forum, aqueduct, amphitheatre, tiled roofs | Classical and medieval |
| VI | Medieval | Middle Ages | Timber-framed houses, castle keep, cathedral, curtain walls, guild halls | Classical and medieval |
| VII | Renaissance | Early modern | Brick and stucco, domes, arcaded squares, star fort, great ships | Early modern and industrial |
| VIII | Industrial | Age of steam | Mills and chimneys, iron bridges, railway, gaslight, terraced streets | Early modern and industrial |
| IX | Modern | Twentieth century | Steel and concrete, electric light, towers, motor roads, an airfield | Modern |
| X | Information | Early twenty-first century | Glass towers, solar roofs, data halls, drones, light rail | Modern |
| XI | Futuristic | The future | Arcologies, maglev lines, fusion plant, vertical farms, an orbital elevator | Future |

How this stays buildable:

- **Buildings are lineages, not lists.** A dwelling is one building from reed hut to habitat tower; a farm runs from barley plot to vertical farm; the wall becomes a curtain wall, a star fort, a defence grid. The number of building types stays near 24. What grows is the number of stages each one has.
- **One art kit per age, not per epoch.** Epochs within an age share parts, materials and palette, as reed and mudbrick already do. Five kits cover eleven epochs.
- **Built age by age.** The ancient age (I–IV) is designed in detail below and is what the first milestones deliver. Later ages are added in order, each as a playable release (section 13).
- **Nothing in the code assumes a number of epochs.** Epochs, building levels and tech tiers are data. Milestone 1 plays epochs I and II; the rest of the ladder is already listed in `src/data/epochs.ts` as not yet playable.

The exact count is a proposal: epochs can be merged (III with IV, or IX with X) or split without changing the design.

## 4. Heritages

*Added 2026-12-20 at your request. "Heritage" is my proposal for the name: "lineage" already means something else in this plan (one building rebuilt through the ages), and "culture" and "civilisation" both suggest a rival game.*

You choose a **heritage** when you found a city: the people whose city this is. It is fixed for the campaign. It decides what the city is built of, what it looks like in every age, and what it is able to learn. Two are built so far, through epochs I and II: the **Land of Two Rivers** and **The Middle Sea**.

**Three for v1**

| | Land of Two Rivers | The Middle Sea | Northern |
|---|---|---|---|
| History it follows | Sumer, Babylon, Assyria | Mycenae, the Greek city, Rome | Nordic Bronze Age, the Viking town, the medieval kingdoms |
| Home ground | A river valley between low hills | A rocky bay: harbour, headland, terraced slopes | A fjord under forested slopes, with snow in winter |
| Built of | Reed, mudbrick, fired and glazed brick | Fieldstone and timber, then ashlar, columns, terracotta tile, marble, concrete | Turf, timber and thatch, then tarred plank, stave framing and carved gables |
| Roofs | Flat, with parapets | Low-pitched and tiled | Steep, turfed or shingled |
| Monument line | Temple mound → ziggurat → great ziggurat | Megaron hall → acropolis temple → forum and dome | Great hall → stave temple → stave church |
| Leans toward | Irrigation, brick, writing and statecraft | Seafaring, trade, colonies, civic life | Timber, fishing, iron, far trade and raiding |
| Fights by | Walls and sieges, war carts and chariots | The hoplite line and the fleet, later legions and engineers | The shield wall and the longship raid |
| Contends best without an army by | Learning and statecraft: scribes, the law and the stars | Splendour: games, theatre and the festival; trade by sea | Far trade, and the sagas its poets carry |
| Accent colours | Lapis and gold | Sea blue, white and terracotta | Tar black, ochre red and weathered silver |

Each has a real Bronze Age to start from, so every heritage begins at epoch I and climbs the same ladder. Candidates for later are set out at the end of this section.

**What a heritage changes.** The rule is that heritages differ in kind, never only in tint.

1. **The art kit.** Its own recipe for every building lineage (a Northern dwelling runs turf house → longhouse → stave-built townhouse, where a Two Rivers one runs reed house → mudbrick house → courtyard house), and its own wall, monument, public works, boats, dress for the people and palette accents. The test: at city zoom with the interface hidden, you can name the heritage from the roofs and the skyline.
2. **The ground.** Its own home map: a different height function, water, vegetation and dressing on the same terrain engine. The fjord gets winter.
3. **The tech trees.** The same seven fields, so the screen and the systems are shared. Within each tier of each tree about three of the five discoveries are a **common spine** (Kiln Pottery, Carpentry, Barter, Writing) and about two belong to the heritage (Irrigation Canals and the Temple Mound; Olive & Vine and the Agora; Clinker-Built Hulls and the Thing). So roughly 40% of the nodes differ, and with them the buildings, works and bonuses they unlock. Each heritage also has its own mastery perks and one **favoured tree** with a sixth discovery in every tier.
4. **The economy.** A signature chain on top of the shared goods: irrigated barley and brick; olive oil, wine and marble; timber, iron and furs.
5. **War and the battleground.** A signature unit line and a war mode it does best, and the way of contending without an army that it does best (section 11).
6. **Names.** Buildings, levels, discoveries, people, and the names offered for the city.

What does not change: the simulation, the epochs and their gates, the seven fields, the interface, saves and the battle model. A heritage is content, not code.

**Through the ages.** Heritages are furthest apart where history was: the ancient and the classical-and-medieval ages get fully separate kits. From the industrial age they converge, as cities did. Mills, railways and towers share one kit, and the heritage stays as a regional layer: roof forms, colour, street furniture, a handful of signature buildings, and the monument line, which is never pulled down. A Northern city of the future still has its stave church at the centre; a Two Rivers city still has its ziggurat.

**How it is built.** A heritage is a content pack: `src/data/heritages/<id>/` for its map, buildings, discoveries, mastery perks, public works, cards, goals and names, and `src/kit/<id>/` for its recipes, the dress of its ground and its colours. The simulation is handed one `Heritage` object when a city is founded and reads everything from it; the scene is handed the matching kit. Nothing outside a pack knows which heritage is in play. Saves record the heritage, saves from before heritages existed are Two Rivers, and a save from a heritage the game does not know is refused rather than guessed at.

**As built (Milestone H1).** Three things were settled in the building of it.

- **The ten lineages are slots, not buildings.** Every heritage fills the same ten slots (dwelling, farm, fishery, woodcutter, the yard that makes the building material, storehouse, shrine, market, wall, monument) with its own buildings, names, costs and yields. The Middle Sea's material yard is a quarry, its material is stone, and its monument is a great hall. The simulation, the goals and the cards' judges speak of slots, so they work for every heritage.
- **The trees.** Each heritage has seventy-two discoveries: five in each tier of each tree, and a sixth in its favoured tree, which is Statecraft & Writing for the Two Rivers and Trade & Seafaring for the Middle Sea. Forty of the seventy-two are a heritage's own, a little more than the 40% planned; the common spine is thirty-two. Public works follow the same split: the Middle Sea has twenty-four, eighteen of them its own.
- **The decks are separate.** Each heritage has a whole deck of its own, not a shared deck with a few cards added, because the stories are where a people's character shows most. They share the card format, the kinds, the aspects and the pictures.

The Middle Sea leans as the table says it should: its farms yield less than the valley's and its fisheries more, its favoured tree is trade, and half its works stand on the beach or in the water. A scripted player reaches the second epoch in the same nine to ten minutes with either people, which is the test that the difference is one of kind and not of difficulty.

**What it costs.** Each extra heritage needs a full art kit for each of the first two ages, about 40% of every tier of the trees, a map and a set of unit skins: something like two thirds of the content work of those ages over again, and perhaps a fifth for the later, converged ages. Three heritages roughly double the content of the whole game. Hence three, not more, for v1; the second arriving early as a vertical slice, to prove the boundary of a pack before content piles up on one side of it; and the third once the ancient age is complete (section 13).

**Other heritages, suggested.** *Added 2026-12-20 at your request.* Three tests decide whether a people is worth its cost. Its roofs and skyline can be named with the interface hidden, next to every heritage already built. It brings one rule the others do not have, so that it plays differently and does not only look different. And it is the natural home of one of the ways to contend (section 11.6), so that each way has a people who are best at it.

**Names.** *Changed 2026-12-20 at your request.* A heritage is named for its country, as the Land of Two Rivers and the Northern are: a river, a coast, a kind of ground. It is never named for a real kingdom, river or people. The history each one follows stays as strong as before and is given in the table's first row. The built heritage that was called by a real sea's name is now **The Middle Sea**, as you chose on 2026-12-20: the name fits it from the citadel on the bay to the forum and the dome. Only the name shown changed; in code and in saves its id is still `aegean`, and what it follows is still the Minoans, Mycenae and the Greek cities. One rival city of the Two Rivers bore the name of a real Sumerian town and is now **Keshur**, by the same rule.

Five that climb the same ladder, in the order I would build them after the Northern:

| | The Silt River | The Desert River | The Monsoon Plain | Land of the Bow | The Oasis Road |
|---|---|---|---|---|---|
| History it follows | Shang and Zhou, Han, Tang and Song, Ming | Old and New Kingdom Egypt, the Ptolemies, Cairo | Harappa, the Mauryas and Guptas, the Mughals | Kerma, Napata and Meroë, Aksum, the Sahel cities | Elam and Bactria, Persia, Sogdiana, Samarkand |
| Home ground | Loess terraces above a wide silt river, with millet, mulberry and bamboo | A green strip between a river and desert cliffs | A monsoon plain beside a river that moves | Savanna and rock by a cataract | An oasis under mountains, with the desert on three sides |
| Built of | Rammed earth and timber frame, then grey and glazed tile | Reed and mudbrick for the living, limestone and granite for the gods | Fired brick of one size from the first day | Mudbrick and red sandstone, then banded mud walls with timber spikes | Mudbrick and poplar, then glazed tile |
| Skyline | Sweeping hipped roofs with upturned eaves, gate towers, a pagoda | Pylons, obelisks, a pyramid on the desert edge | A citadel mound over a street grid, later stupas and temple towers | A great brick tower, then clusters of small steep pyramids | Wind towers, a citadel on a mound, then blue domes |
| Monument line | Platform hall → palace on a terrace → pagoda | Mastaba → pyramid → columned temple | Great bath and granary → stupa → temple tower | Deffufa → royal pyramids → stele field | Fire terrace → columned audience hall → domed college |
| Its own rule | **Offices.** Posts in the city are filled by examination; a well-run city is worth more than a big one. Dikes that hold the river, or do not | **The flood.** One rise a year decides the harvest; a nilometer tells you in advance. A monument takes generations and is never finished early | **The plan.** Buildings laid out by the grid pay more, and drains keep the city well. The monsoon arrives late or early | **Gold and the bow.** A second currency that buys what stores cannot, and has to be guarded | **The caravan.** Trade comes in pulses along a road you keep open, with wells and inns as public works; water comes by tunnel |
| Fights by | Massed crossbows and drilled infantry | Chariots and archers in great numbers | Elephants, from the third epoch | Archers, the best there are | Horse archers and armoured horse |
| Contends best without an army by | Governance: the envoys' people | Faith: the priests' people, with the monument itself as a company | Trade and crafts; the peaceful city of the set | Trade: the paymasters' people | Trade and treaty |
| Accent colours | Vermilion, jade and grey tile | Sand, turquoise and gold | Brick red, indigo and carnelian | Ochre, black and gold | Turquoise, cream and lapis |

Three that would need a ladder of their own, because they had no bronze, wheel or draught animal, and because conquest broke their history, so the later ages would be an alternate history (deferred in section 3):

- **The Causeway Lake** (it follows the Olmec, the Maya and the Mexica). A lake city on causeways with floating fields; red-stuccoed pyramids; obsidian where others have bronze. War is for captives, not corpses, which the battle can already express: a company is taken, not killed. It has the one historical contest that is a battleground and not a battle, the ball game. The most unlike of all, and the most work.
- **The High Terraces** (Caral, Chavín, the Inca). A city built up a mountainside on terraces, with fitted stone, rope bridges and storehouses along roads. No markets and no money: labour owed in turns is the economy, which would mean a second set of rules for Trade.
- **The Far Islands** (Lapita, Tonga, Hawaiʻi). A lagoon town of platforms and canoe sheds whose growth is outward: daughter islands found by wayfinding. It needs a sea map, which is itself deferred.

Three I would not build as heritages. The **Grass Sea** (the steppe peoples) has no city that stays where it is, which is the first rule of the ladder; its horse archers are better met as enemies, visitors and cards. The **Western Hill Forts** (the Celts of the Atlantic) would sit too close to the Northern, and the **High Plateau** (the Hittites) too close to the two that exist.

My recommendation is the **Silt River** as the fourth: it is the furthest from the three in silhouette, it has an unbroken line of cities from bronze to the present, and its rule (offices) makes Governance a way to play. Then the **Desert River** and the **Monsoon Plain** as a pair, one for Faith and one for Trade. None of this changes v1, which stays at three (above).

## 5. Languages and tech stack

**One language for everything: TypeScript (strict mode).** Simulation, rendering, UI and build tools are all TypeScript, so types for content (buildings, units, techs) are shared end to end.

| Layer | Choice | Why |
|---|---|---|
| Language | TypeScript | Type-checked content definitions; one toolchain |
| Build/dev | Vite | Fast reload, static output |
| World rendering | three.js (WebGL2 baseline) | Real lighting and shadows, instancing for crowds |
| Shaders | GLSL, a handful of small ones | Water, construction reveal, tilt-shift, colour grade |
| UI | React + plain CSS (variables, no CSS framework) | Tech trees and panels are text-heavy; the DOM does that best |
| State bridge | Zustand | One store readable from both the renderer and React |
| Content validation | zod + custom graph checks | Catch broken tech prerequisites in CI |
| Tests | Vitest | Fast unit tests for the simulation |
| Saves | Versioned JSON, checked against current content on load | In the browser's local storage for now (a city is about 2 KB); IndexedDB when saves grow. Plus export/import as a string |
| Audio | Web Audio via howler.js | Layered ambience and battle intensity |
| Hosting | Static site via GitHub Actions → GitHub Pages | No server needed for v1 |
| Stretch backend | TypeScript on a serverless platform + SQL | Only when async PvP arrives |

Other formats: HTML/CSS for UI, SVG for icons and tech-tree connectors, JSON for saves, Markdown for docs.

**Considered and not recommended**

- *Godot or Unity exported to web:* larger downloads, slower to iterate here, and scenes are harder to author and review as text.
- *Phaser or PixiJS (2D):* excellent engines, but they need a large library of consistent painted sprites, which is the hardest thing for us to produce (see section 12).

## 6. Architecture

```
src/
  core/          Pure simulation. No DOM, no three.js. Deterministic.
    economy/       resources, production, population
    city/          plots, buildings, construction queue
    tech/          tree graph, research
    progression/   epochs, building levels, veterancy, generals, edicts
    battle/        fixed-step autobattle sim → BattleLog
    world/         rival AI, diplomacy, war declarations
  data/          Content as typed TS modules: buildings, units, techs, epochs, war modes
  render/        three.js: city scene, battle scene, world map, fx, camera, post
  kit/           Procedural art kit: building parts, puppet rig, materials, props
  ui/            React: HUD, panels, tech tree, army setup, battle report
tools/           Look-dev gallery, balance simulators, data validators
tests/
docs/
```

That is the destination. As of Milestone 2 the tree is flatter: `core/` holds the city simulation (`city.ts`), what its discoveries add up to (`tech.ts`), the calendar, goals, saves and the road graph as single files; `data/` holds the discoveries (`techs.ts`) and the public works they raise (`works.ts`) beside the buildings, epochs and map; `kit/works/` holds the recipes for those works; `game/` holds the playable city (the controller that owns the clock and the save slot, the scene, townsfolk, plot markers and the React interface); `lookdev/` and `gallery/` are the two art review pages. Folders split out as each area grows.

Three rules hold this together:

1. **`core/` never imports from `render/` or `ui/`.** The whole game can run headless in Node, which is what makes testing and balance simulation cheap.
2. **Battles are simulated first, then played back.** `simulate(armyA, armyB, terrain, seed)` returns a `BattleLog` of timestamped events; the renderer animates the log. This gives pause, fast-forward, skip and replay for free, and later lets a server verify a PvP result.
3. **Determinism under the hood, surprise on top.** Fixed timestep, seeded random numbers, no wall-clock time and no engine-dependent maths inside the sim. This does not make the game predictable: each city has its own seed, and the event deck (section 10) is shuffled from it, so two players never see the same run. It means only that one city's history can be saved, replayed, tested and, later, verified by a server.

## 7. The city and how it grows (top priority)

### 7.1 Layout

The city sits in a river valley seen from an orthographic, slightly tilted "diorama" camera that you can pan, zoom and rotate in 90° steps.

*Rewritten 2026-12-20 for the rescope (section 0). Stage R2 built the open ground, buildings in number and quarters on 2026-12-24 (its [brief](briefs/R2-the-open-city.md)); branches, rings and new kinds of ground are later stages. The last point says what stands today.*

- **Ground with a character, not plots for one thing.** The valley is cut into about forty pieces of ground, and each has a character: town, field, waterside, wood, hillside. Each kind of ground takes several kinds of building. Waterside: a fishery, a quay, a boatyard, a reed works. Field: grain, an orchard, pasture. Town: anything a town holds. The wall and the monument keep their own sites, because the skyline is built round them.
- **Branches, not ladders.** A building's first two levels are one line. At the third it becomes one of two things, each with its own model and its own lean: a dwelling becomes a craftsmen's quarter or courtyard houses; a shrine, an oracle or a temple school; a market, a caravan yard or a bazaar; a storehouse, a granary or a treasury. The choice shows from across the valley.
- **Quarters.** Buildings that suit each other make a quarter when they stand together (potters by the clay, a market by the gate, shrines along a processional street), with a bonus and with dressing in the streets between them.
- **More to build than there is room for.** With more kinds of building than ground to put them on, two cities of the same people come out as different cities, and the contest (section 11) rewards a city for being one thing well.
- **Rings.** New ground opens with each epoch, so the city spreads outward: citadel, inner city, lower town, outskirts.
- **Not a free grid.** Drawing your own streets would be the largest possible rework and would give up the composed look that makes the diorama work. An authored plan guarantees the city is well composed at every stage. It can be revisited.
- **What stands today, after R2:** twenty-seven plots, and every land building may stand on every land plot. Only three things are refused, each with its reason shown: boats and the water legends away from the water; anything but the wall or the monument on their own sites; a pit, a quarry, a woodcutter's yard or a town legend on the bank. A building on the bank stands on a deck or a terrace, and one on a field or a clay bed in a yard. Home ground pays rather than permits: a farm off its fields gives two fifths to three quarters of what it gives there, a woodcutter or a brickyard two fifths or three quarters; houses, shrines, stores and markets give the same anywhere. Two pairings give more: a shrine among the trees and a market at the water. A city may have several markets. A building with no hands counts half toward what the city is known for. **Quarters** come at counts an ordinary city does not reach (four, seven and ten shrines past their first level; five and eight storehouses; three and six markets; five and seven farms; eleven and fourteen houses; four woodcutters; three brickyards), each a named rank with a standing bonus, shown as a banner in the top bar and in the panel. A city that holds the second rank of the shrines' or the markets' quarter, and is overwhelming in the way it feeds, wins an even day **by weight**, for half the spoils (section 11.1). Every building is still one line of four levels.

### 7.2 Five ways the city visibly changes

| Change | Trigger | What you see |
|---|---|---|
| **Adornment** | Every building level | Awnings, storage jars, a rooftop shelter, an annex, banners |
| **Stage transformation** | Every second level, gated by epoch | The building is rebuilt in the materials of its time: reed hut → mudbrick house → courtyard house → townhouse, and on through every age to a habitat tower |
| **Public works** | A discovery | Something new in the valley that takes no plot: a well in the square, boats at the landing, canals to the fields, a watchtower, flagstones on the main street (built in Milestone 2; section 13 lists them) |
| **District prosperity** | Combined level of a district | Dirt becomes cobble then paving; street furniture, denser crowds |
| **Epoch advance** | City-wide milestone | Walls, gates, roads and skyline all step up in a time-lapse sweep |

Monuments grow piece by piece: each ziggurat terrace is its own upgrade, so the skyline records your progress.

### 7.3 Construction sequence

Every build and upgrade plays the same readable sequence. Since the rescope it plays in a few seconds, because everything is finished the day it is begun:

1. Plot is staked out; workers arrive along the roads.
2. Scaffolding goes up; the structure rises course by course behind it.
3. Scaffolding drops away with a dust burst, a chime and a brief warm glow.
4. For major buildings, citizens gather and cheer and the camera nudges in.

### 7.4 Life and atmosphere

- Citizens, carts and animals walking the road network; boats on the river; smoke from kilns and hearths.
- Day and night with real moving shadows, torch and window glow at night. The sun follows the round: sunrise when the yield comes in, the working day while you build, late afternoon for the contest, dusk for the reckoning, and a short night before the next dawn.
- Seasons on the fields (sowing, green, gold, stubble).
- Battle scars: a sacked district shows burnt shells until repaired.

### 7.5 Time-lapse

The build history is an event log, so the game can replay your city's entire growth as a time-lapse at any point, and capture a snapshot at each epoch for a before/after gallery.

## 8. Tech trees

Seven trees with one tier per epoch, roughly five nodes per tier: **about 140 nodes for the ancient age**, detailed in the table below, and about 385 across all eleven epochs. Research costs Knowledge plus materials. Nodes unlock buildings, units, building stages, war modes or modifiers.

| Tree | I Settlement | II City-State | III Kingdom | IV Empire |
|---|---|---|---|---|
| **Agriculture** | Sowing & Harvest, Herding, Granaries, Fish Weirs | Irrigation Canals, The Plough, Orchards, Brewing | Reservoirs, Crop Rotation, Horse Breeding, Land Survey | Iron Ploughshare, Aqueducts, Estates, Royal Granary |
| **Craft & Metallurgy** | Kiln Pottery, Copper Smelting, Weaving, Carpentry | Bronze Casting, Potter's Wheel, Wheel & Cart, Dye Works | Lost-Wax Casting, Glassmaking, Scale Armour, Master Workshops | Iron Smelting, Steeling, Glazed Brick, Guild Quarters |
| **Architecture** | Mudbrick, Palisade, Wells, Storage Pits | Fired Brick, City Walls, Stepped Platform, Paved Streets | Stone Masonry, Towers & Gatehouse, Corbel Arch, Drainage | Monumental Gate, Great Ziggurat, Processional Way, Hanging Terraces |
| **Warfare** | Militia Levy, Slings & Javelins, Hide Shields, Watch Posts | Spear Wall, Composite Bow, Bronze Arms, War Carts, Scaling Ladders | Chariotry, Standing Army, Battering Ram, Marines | Iron Arms, Cavalry, Siege Towers, Sappers, Combined Arms |
| **Trade & Seafaring** | Barter, Reed Boats, Pack Donkeys, Market Day | Weights & Measures, Caravans, Trading Post, River Barges | Silver Standard, Harbour, Sea Galleys, Merchant Houses | Coinage, Trade Leagues, War Galleys, Royal Road |
| **Faith & Culture** | Ancestor Shrines, Festivals, Burial Rites, Oral Epics | Priesthood, Temple Economy, Omens, Music & Feasting | Patron Deity, Monumental Sculpture, Epic Poetry, Royal Cult | Astronomy, Great Library, Mystery Cults, Imperial Ideology |
| **Statecraft & Writing** | Council of Elders, Tally Tokens, Customary Law, Envoys | Kingship, Writing, Scribal School, Taxation | Law Code, Bureaucracy, Treaties, Spy Networks | Provinces, Royal Post, Vassal Kings, Census |

**Structure that makes the trees interesting**

- **Cross-tree prerequisites.** Chariotry needs Wheel & Cart and Horse Breeding. Bronze Arms needs Bronze Casting. Harbour needs Stone Masonry. War Galleys need Sea Galleys and Bronze Casting. You cannot rush one tree in isolation.
- **Ranked nodes.** Some nodes have ranks 1–3 for incremental gains (for example Irrigation Canals).
- **Mastery choices.** Completing a tier in a tree offers one of two permanent perks, so two players with the same techs still differ.
- **Epoch gates.** Advancing needs a population threshold, a number of techs spread across several trees, and a keystone monument.

**The same seven trees run through every age.** Each keeps its theme and changes its subject:

| Tree | Classical and medieval (V–VI) | Early modern and industrial (VII–VIII) | Modern (IX–X) | Future (XI) |
|---|---|---|---|---|
| **Agriculture** | Aqueducts, Three-Field System, Watermills | Enclosure, Mechanised Farming | Fertiliser, Hydroponics | Vertical Farms |
| **Craft & Metallurgy** | Concrete, Steel Forging, Guilds | Printing Press, Steam Power, The Factory | Assembly Line, Electronics, Robotics | Fusion Power, Nanofabrication |
| **Architecture** | The Arch, Castles, Cathedrals | Domes, Star Forts, Iron Frame | Reinforced Concrete, Skyscrapers | Arcologies, Orbital Elevator |
| **Warfare** | Legions, Heavy Cavalry, Trebuchets | Pike and Shot, Cannon, Rifled Artillery | Tanks, Air Power, Drones | Powered Armour, Energy Weapons |
| **Trade & Seafaring** | Road Network, Banking, The Cog | Ocean Trade, Joint-Stock Companies, Railways | Container Shipping, Aviation, The Network | Maglev, Space Trade |
| **Faith & Culture** | Philosophy, Monasteries, Universities | Humanism, The Enlightenment, Newspapers | Broadcasting, Mass Media | Virtual Worlds |
| **Statecraft & Writing** | The Republic, Feudal Law, Charters | The Nation-State, Bureaucracy, Constitutions | Intelligence Services, Open Data | Machine Governance |

These are headline nodes, not the full tiers; each age's trees are authored when that age is built.

All of this is defined as typed data and validated in CI: no cycles, every prerequisite resolves, every node is reachable, costs rise along each path.

**As built for epochs I–II (Milestone 2).** Seventy discoveries: five to a tier in each of the seven trees, so each tier has one more node than the table above names (Ditch & Shaduf, Brick Moulds, Temple Mound, Earthworks, Wandering Traders, Votive Offerings and Work Gangs in the first; Smoking & Salting, Bronze Tools, Courtyard Houses, Seals, The City God and Archives in the second, where Warfare already had five). The full list is [`src/data/techs.ts`](../src/data/techs.ts).

- **Knowledge is a rate, not a stock.** The city learns so much a minute (elders, epics, scribes, traders and head count all add to it) and puts it into the one discovery in hand. Up to five more can be lined up behind it. A little unspent knowledge is kept between discoveries, so nothing is wasted while you choose. Starting a discovery also costs goods, paid when it comes to hand.
- **Every building level beyond the first is opened by exactly one discovery**, and so are the clay pit, granary, shrine, market, palisade and ziggurat themselves. The woodcutters' camp, reed house, farm and fishing camp need none, so a new settlement can always start.
- **Four discoveries have three ranks** (Sowing & Harvest, Irrigation Canals, Bronze Tools, Votive Offerings), each rank dearer than the last.
- **Mastery.** Learning all five discoveries of a tier in one tree offers one of two lasting perks; the choice cannot be undone. Fourteen pairs for the two epochs.
- **The epoch gate** now also asks for eight discoveries spread across at least four trees.
- **Twenty-two discoveries add a public work to the map** (section 7.2), so learning shows in the city and not only in the numbers.
- Warfare and envoy discoveries have modest effects on the city for now (people settle faster, hunters bring in food, the wall costs less). Each also carries a note of what it will do once there are armies and rivals, shown in its description.

## 9. Level-up systems

| System | Range | Earned by | Gives | Seen as |
|---|---|---|---|---|
| **Building level** | 1–22 (two per epoch) | Materials + labour | Output, capacity, adjacency reach | Adornments, then stage rebuild |
| **District prosperity** | 1–3 | Sum of building levels in a district | District-wide bonus | Paving, furniture, crowds |
| **City epoch** | I–XI | Epoch gate | New ring, wall tier, unit and building tiers | City-wide transformation |
| **Unit tier** | 3–4 per line | Tech + armoury | Base stats, new abilities | New armour, shields, weapons on the figures |
| **Unit veterancy** | Recruit → Seasoned → Veteran → Elite → Legendary | Battle experience | Stats, a perk choice at ranks 3 and 5 | Crests, standards, shield devices |
| **Generals** | Level 1–20 | Battles, events | Skill points in three branches (Field / Siege / Guile), auto-triggered abilities, traits | Portrait, bodyguard, banner |
| **Dynasty** | Prestige ranks | Victories, wonders | Edict slots for city-wide policies | Palace and regalia |

Generals can be wounded, captured and ransomed. Veteran units are precious because population is shared between the workforce and the army: every soldier is a worker you are not using.

**Resources:** Food, Timber, Brick, Stone, Copper, Tin → Bronze, Iron (epoch IV), Silver, Knowledge, Favour, Prestige, and Population. Later ages bring their own (Steel, Coal, Oil, Power, Data), and each age folds the oldest materials into a single Materials stock so the interface never shows more than about eight.

**Content budget:** about 24 building lineages, each restyled every epoch; about 16 unit lines that modernise the same way; siege engines and ships per age; one wonder per epoch. For the ancient age alone that is the original budget: 24 buildings, 16 units, 4 siege engines, 2 ship types, 4 wonders.

## 10. Fortune: the event deck and legendary buildings

*Added 2026-12-20 at your request.*

A city that only ever does what you tell it is a spreadsheet. So each city also has a **deck**: weather, visitors, windfalls, troubles and stories, drawn at random and answered by choice.

**A hand at each dawn.** Once every game day (five minutes at normal speed) the city draws **three cards** and you choose **one**. The game pauses on the draw by default; a setting lets it run on, with the hand waiting in a tray until noon. Finishing something major (a monument terrace, a new epoch, a mastered tier of a tree) earns an extra draw at once, so building well is also how you see more of the deck.

**Kinds of card**

| Kind | Examples | What it does |
|---|---|---|
| **Weather and seasons** | The river in flood, a dry year, a locust cloud, a mild winter | A gain or loss now, and a buff or debuff that lasts some days |
| **Visitors** | A travelling merchant, a caravan from the mountains, pilgrims, refugees, a wandering sage, a master builder looking for work | An offer: goods at a rare price, people who join, a discovery half-made, a building raised for free |
| **Windfalls and troubles** | A copper vein in the clay pit, a fire in the reed quarter, a sickness, a bumper catch | Something for the taking, or something to be weathered |
| **Scenarios** | The stranger with a fever; two houses and one field boundary; the priest who has had a dream | A story told over several days. Each choice puts its consequences back into the deck as later cards |
| **Legendary** | A plan for a hanging garden; a foreign architect; a star that fell in the hills | The right to raise a **legendary building** |
| **Threats** (with war, M4) | Raiders on the far bank, a rival's demand for tribute | A fight, a payment, or a bluff |

**Outcomes scale with the city.** A card is not a fixed number. Each outcome is worked out from what the city is:

- The city has seven **aspects**, one for each tech tree: Plenty, Craft, Works, Might, Trade, Faith and Order. An aspect is the discoveries made in that tree, its mastery, and the levels of the buildings that belong to it.
- Every card names the aspects and the particular things it **turns on**. A flood is tamed by Works, and by Irrigation Canals and Earthworks in particular; a sickness by Faith and by Wells; a merchant's prices by Trade and the level of the market; how many refugees stay by Order and by empty housing.
- An outcome has grades (for a trouble: ruinous, hard, shrugged off; for a chance: thin, fair, rich). The card shows what in the city bears on each answer (the aspects it judges, and the discoveries and buildings it names, ticked when the city has them), but **not** the grade the city would get or how likely it is. *(Decided 2026-12-21: "you can keep information about what elements of your city affect the outcome, just not the actual outcome or probability of success itself"; until then the grade was shown before the choice.)* The grade is told once the card is played. The seed then varies the amount within the grade.
- So the same card is a disaster in one city and a windfall in another, and what you chose to learn decides which.

**The deck is yours.** It starts as the heritage's deck for the epoch. Then the city changes it: a discovery or a building adds its cards (Reed Boats brings river traders; a temple brings pilgrims), a scenario's choices add its sequels, some cards remove a trouble for good or shuffle in a boon, and each epoch retires old cards and brings new ones. Late in a run the deck is a portrait of the city that drew it.

**Legendary buildings.** One of a kind, never on the tech tree, and offered only by a legendary card, so no run sees them all and no two runs see the same ones. Accepting the card adds the building to what a plot of the right kind can hold. It costs a great deal, rises through its own construction sequence, changes the skyline, carries one strong effect that nothing else gives, and puts cards of its own into the deck. These are the plan's wonders, reached by fortune instead of by research. Each heritage has its own set of about eight for the ancient age; for the Land of Two Rivers, for example:

| Legendary building | Stands on | Gives |
|---|---|---|
| The Hanging Garden | A town lot | Terraces of trees fed by a screw pump: people settle much faster, and every festival card is improved |
| The House of Tablets | A town lot | A library: a share of all knowledge is never lost when a discovery is dropped or the insight store is full, and sages visit |
| The Blue Gate | The city wall | A gatehouse of glazed lapis brick: favour from every caravan, and visitors arrive in greater number |
| The Great Weir | A river bank | A masonry barrage: floods become boons, and canals water every field |

**Kept fair.** A hand never holds more than one trouble, and choosing a trouble always pays something for braving it. Nothing in the deck can end a city on its own. Outcomes are shown before the choice. A difficulty setting changes how often trouble comes, not how honest the cards are.

**The chronicle.** Every card played is written into the city's chronicle with the day it happened, so a run can be read back as a story, and the time-lapse (section 7) can caption itself.

**As built (Milestone E1).** The rules above, with these settled in the building:

- *When hands come.* A new city is dealt its first hand forty-five seconds after it is founded, then one at every dawn. A monument's terrace, a legendary building, a new epoch or a mastery choice earns an extra hand (two can be owed at most). An unanswered hand lapses at the next dawn, not at noon, and counts as passed.
- *Trouble looms.* A trouble (and the harsher weather) is a **looming** card. Passed over, it happens by itself two dawns later, at whatever grade the city has earned by then; faced from the hand, it happens now and pays a small bonus for the nerve. A hand holds one looming card at most, and none before the third day.
- *The bar rises with the city.* A card's two marks (fair, and good) are written for a city of ordinary size for its epoch, and move with the city's seven aspects on average: lower for a city still smaller than that, higher as it grows. (*Changed 2026-12-21 for the rounds:* a hand now comes every round, so a new city sees ten hands before it is grown, and marks that only ever climbed from the authored figures gave it a poor outcome more than half the time.) So the grade is decided by the city's **shape**: how far the aspects a card names stand above the rest, and whether the discoveries and buildings it names are there. A city that grows evenly gets middling results everywhere; one that has made the water its business rides out a flood. The rate was set from scripted play so that a steady player is shown poor, fair and good outcomes in about equal measure through the first hour.
- *Amounts are shares.* A card gives or takes a share of what the city can store, or of what it has, so the same card matters as much to a town as to a camp.
- *Stories.* Six run over several days: the stranger with a fever, the stolen ox, the girl who dreams of water, two brothers and a field, the beast of the marsh, and the smith at the gate. What you chose is remembered and comes back as later cards.
- *Legendary buildings.* Three for now: the Hanging Garden, the Great Weir, and the **Star Tower** (an observatory, in place of the House of Tablets, because a tower changes the skyline and a library does not). The Blue Gate waits for the wall's later levels. Each is offered by one card, stands for good once raised, works on the whole city, and brings a card of its own.
- *What you see.* Running effects change the valley: rain, the river risen and brown or shrunk in a dry year, a dust wind, locusts over the fields, smoke and sparks from a fire, bright scraps over the square at a festival, a caravan halted outside the gate, a new star with a tail.
- *Not built:* the difficulty setting, cards added to the deck by particular discoveries (conditions on discoveries and buildings do that job for now), and threats, which come with war.

**How it is built.** Cards are data, like everything else: a condition for being in the deck, a weight, the aspects it turns on, and outcomes written in the same vocabulary of modifiers that discoveries use (section 8), with a duration. A buff from a card and a bonus from a discovery go through one code path. Draws use the city's seeded generator, so a saved city draws the same hand when it is loaded.

**How the cards look.** *Changed 2026-12-20 at your request.* Each card is drawn as a tarot card: a tall parchment face with an inked double frame, its number in the deck in Roman numerals at the head, one picture in an arched window with rays behind it, and its name in capitals on the band beneath. The six kinds are six suits, marked in the corners: staves for visitors, coins for windfalls, swords for troubles and cups for stories (the four old suits), the moon for weather and a star for legends. A legend is printed on gold. The hand is dealt face down and turned over card by card, and what the card says and asks is written beneath it as its reading. The chronicle keeps every card played as a small card of the same kind. Reversed cards for a poor outcome are an idea for later.

## 11. The contest, and the other cities

*Rewritten 2026-12-20 for the rescope (section 0). The rules in full are in the [brief for stage R1](briefs/R1-the-round.md).*

Once a round the city butts heads with a neighbour. It is quick, it is told more than it is simulated, and the city contends as what it is: a city of temples by awe, a city of scribes and envoys by terms, a city of soldiers by arms.

### 11.1 The contest

- **A neighbour and a matter.** Each round one neighbour comes over one matter: flocks in the barley, a toll at the landing, whose god the festival is for. The matter names the two or three things that will count, out of the seven the event deck already judges by (Plenty, Craft, Works, Might, Trade, Faith, Order), and what is at stake. Each people has sixteen matters that belong to its own country.
- **Told a round ahead.** The tidings say who comes today and over what, and who is expected tomorrow, so what you build today can answer both.
- **One engagement.** *(Rewritten 2026-12-23 for stage R1b; the rules in full are in its [brief](briefs/R1b-one-engagement.md).)* You choose one way to meet them, and get one outcome. Behind it the city is still tried on each thing the matter names and on the way itself, but the player is never walked through those tests and never shown a score: they are stitched into one short story.
- **The ways.** An open list that grows with the city. Arms, awe and terms are open from the founding; a storehouse opens bounty, a market trade, and in the second epoch the great building opens great works and writing (or script) opens learning. A closed way says what would open it.

| Way | Who goes | It is carried by | A win brings |
|---|---|---|---|
| **By arms** | The host | The battle, simulated, which you may watch | The whole stake. A city beaten this way is held by fear |
| **By awe** | Singers, or elders | Faith, and companies of singers | Under half the stake, with favour, new settlers, and a city held by admiration |
| **By terms** | Heralds, or elders | Order, and companies of heralds | Seven tenths of the stake, and a city held by treaty |
| **By bounty** | Porters under loads | Plenty: stores, granaries, the harvest | A little of the stake and new settlers |
| **By trade** | Traders | Trade: markets, roads, boats | Seven tenths of the stake |
| **By great works** | Builders | Works: the great building and the city's monuments | Half the stake |
| **By learning** | Scribes | Knowledge: discoveries and the city's learning | Some of the stake and knowledge |

- **Giving way.** You may also let them have it. That costs what a loss costs and spares the city anything worse.
- **Every neighbour has a softer side.** Each is harder to move one way than another: the pious city listens to song, the merchant city will always talk, and the Great King is moved by neither easily.
- **The forecast.** Before you choose, each way shows who would go, how the neighbour will take it, how the whole looks in a line ("The odds lean your way", "They have the better of it"), and what a win would bring and a loss would cost. The sheet also names what the city brings to the matter and what else would count. The odds are told in words, never as numbers: no percentages, no counts of trial battles, no figure set against the neighbour's. *(Decided 2026-12-21: "we shouldn't show such detailed diagnostics, such as making your chance to win explicit".)* What is at stake is still in figures.
- **The setting-out.** On sending, the camera goes to the gate and the people sent step out of the city: the host in its gear, singers, heralds, porters, traders, builders, scribes, or elders when the city has nobody better. The neighbour's party waits where the matter is. It lasts about five seconds, looks the same whether the day is won or lost, and Space, Enter, Escape or a click passes it.
- **Won and lost.** A win brings a share of the stake into the stores, by how it was won, and half as much again if everything went the city's way. A loss takes up to a fifth of what the city holds of the goods at stake, and never more than the neighbour itself stood to lose. A rout leaves a building damaged, which a crew mends at the next dawn. An even day changes nothing.
- **Won by weight.** *(Stage R2, 2026-12-24.)* A city that is one thing may carry a day the matter would leave even. Four things must hold together: the way throws an aspect, the city won the way's own trial, it holds the second rank of the quarter that feeds that aspect (seven shrines for awe, six markets for trade, and so on), and its figure in the trial is overwhelming (three times the neighbour's and ten clear). Then the day is won "by weight". It brings half of what a win brings and no settlers, and by itself cannot bring a rival into the orbit. The forecast says so in words when it can happen ("the weight of your faith will still carry the day, for half the spoils"), never as a chance. It cannot lift a city's chance above the 0.85 cap of winning its trial.
- **The telling.** The outcome is a passage of three sentences (who went, what they did, how the matter ended) and one word: won outright, won, even, lost, routed. Under it, two plain lines name the things of the city that told for it and against it, and at most one line says what the city has nothing of yet. After a day decided by arms, "Watch the battle" plays it back.

This is not the cards' judging, though it uses the same seven aspects. A card measures the city against a mark; a contest has an opponent, so the neighbour's strength is the mark and a roll, its odds told beforehand in words, stands for the grade.

### 11.2 The battle simulation

*Since the rescope the simulator decides one beat of a contest by arms, and nothing else in the round. It stands as it was built in M3 and M4a and no more is built onto it: the levers below that were never built (generals, stratagems, terrain) are not planned.*

- **Squads, not individuals, in the sim.** Each squad tracks headcount, morale, cohesion and fatigue. Armies deploy to left wing, centre, right wing, skirmish line and reserve.
- **Phases:** skirmish and missiles → advance and charge → melee → rout and pursuit.
- **Morale decides battles.** Units break and flee rather than die to the last man; flanking, losing a general and seeing neighbours rout all hit morale.
- **Counters:** spears stop chariots and cavalry; chariots run down skirmishers and archers; archers wear down slow unshielded infantry; heavy infantry grinds spears; engines break walls.
- **Your levers:** composition, formation, a stance per wing (hold, advance, flank, feign retreat), general and abilities, up to three single-use stratagems, and terrain when defending.
- **Aftermath:** casualties split into dead and wounded, loot, experience, prestige, and visible damage to the losing city.

### 11.3 Battle animation

*As built in M3, and now a way of watching: after a contest by arms the reckoning offers the battle to watch. Sieges are not planned as simulated battles; a siege is a matter.*

- **Puppet soldiers.** One shared rig (torso, head, arms, legs, weapon, shield, optional mount) with swappable parts per unit and tier. Clips are data: idle, march, charge, thrust, slash, shoot, brace, hit, fall, flee, cheer.
- **Hundreds on screen.** Soldiers are drawn with GPU instancing, so 500–800 figures cost about a dozen draw calls.
- **Projectiles and effects.** Arcing arrow volleys with shadows, dust from marching and charges, sparks, fire, smoke columns, waving banners.
- **Sieges.** Wall sections crack, breach and collapse into rubble; rams swing, ladders rise, towers roll, gates burst. The walls are the defender's actual wall tier with their real skyline behind.
- **Direction.** Camera shake on charges, a brief slow-motion "decisive moment" on breaches and routs, horns on phase changes, crowd roar that follows the number of men engaged.
- **Readability.** Morale bars per wing, a timeline you can scrub, 1×/2×/4×/skip, and a battle report with a casualties graph.

### 11.4 War through the ages

Each later age brings its own forces to the hosts and its own matters to quarrel over. (The ways of war named here were planned as simulated modes; since the rescope they are matters, cards and the look of the host, as section 11.7 says.)

| Age | Signature forces | New ways to make war |
|---|---|---|
| Classical and medieval | Legions, heavy cavalry, crossbows, trebuchets, cogs | Castle sieges, crusades called through Faith |
| Early modern and industrial | Pike and shot, cannon, ships of the line, riflemen, ironclads | Bombardment, blockade by fleet, colonial expeditions |
| Modern | Infantry, tanks, artillery, aircraft, carriers, drones | Air raids, mechanised campaigns, information warfare |
| Future | Powered armour, hover armour, autonomous swarms | Orbital strikes, cyberwar that turns a city's systems against it |

Unit lines are lineages like buildings: the spearman's line becomes pikemen, musketeers, riflemen, infantry, powered armour. The battle model keeps squads, morale and phases throughout, but from epoch VII fire outranges contact, so cover, suppression and artillery take over from the charge. That is a real extension of the simulation and is scheduled with the age that needs it.

### 11.5 Neighbours and standing

- **Six neighbours for each people:** four cities, each with a temper (warlike, pious, merchant, proud), and two bands with no city (herders and marsh raiders; cattle raiders and sea raiders). They show themselves a few at a time, by epoch, and whoever is still a quarrel comes more often.
- **Standing.** Each city has one standing toward you, from enemy through rival and respectful to **in your orbit**. A win moves it, by the way it was won and by the city's temper; a loss moves it back a little. Between meetings it drifts toward a city that outshines it in the things its temper values, so building the city is already contending.
- **Orbit.** A city in your orbit no longer comes to quarrel and sends tribute at each dawn. One held by fear slips away when your host is beaten or has dwindled; one held by treaty or by admiration is slower to win and slower to lose.
- **Hegemony** is every city in your orbit, by any mix of the three ways.
- **They grow.** Every eight rounds a city grows greater, and a defeat in arms sets it back.
- **To come in R3:** the regional map, neighbours that act between rounds and against each other, and your own city falling into a neighbour's orbit and throwing it off.

### 11.6 The battleground: a city contends in its own way

*Kept as the record of how the contest came to have three ways. Since the rescope, awe and terms are ways of their own (section 11.1) and need no battlefield; singers and heralds still march with the host when the city goes by arms, and a battle they end is reckoned as won by awe or by terms.*

*Added 2026-12-20 at your request, in two notes: a city that has not invested in its army should "battle" in its own way and try for a cultural, intellectual or diplomatic victory; and the autobattler should be a battleground, not only a battle. Both are decided: of the two designs set out below, you chose A on 2026-12-20. B is kept for the record.*

**Decided.** The autobattler is the place where two cities meet, and what a city brings to it is whatever the city is. War is one way to bring a rival into your orbit, not the only one, and a city that never musters a soldier can finish a campaign.

**Common to both designs.**

- *Standing.* Each rival has one standing toward you, from enemy through rival and respectful to **in your orbit** (conquered, a vassal, a client or an ally who follows your lead, depending on how it was won). Hegemony is every rival in your orbit, by any mix of means.
- *The city contends by existing.* Between meetings, a rival's standing drifts toward the city with the greater splendour, learning and trade, slowly and visibly on the regional map. Building the city is already contending; a meeting on the battleground is how the matter is forced, or resisted.
- *Tempers.* Each rival's temper makes one way hard against it and one easy: the warlike city scorns priests but respects a battle won, the pious city cannot be bought, the merchant city has no stomach for a fight. No one way is the answer to every rival.
- *Fear and friendship.* Standing won by arms is held by fear and slips when the army is away or beaten. Standing won in peace is slower to win and slower to lose.

**Design A: one battleground, mixed hosts. Chosen.**

When two cities contend they meet on the field that is built (M3), and each draws up a host as now: skirmish line, wings, centre, reserve, twelve companies. What changes is what a company can be. Each field of discovery raises its own kind, as Warfare raises soldiers:

| Raised by | Companies | What they do on the field | The day ends with |
|---|---|---|---|
| Warfare | Soldiers (built) | Take men | The enemy broken and running |
| Faith & Culture | Priests, singers, the god carried in procession | Take nerve at a distance and steady their own side. A company that loses its nerve to them does not run: it kneels, alive and out of the fight | The enemy host won over |
| Governance | Heralds and envoys | Halt a company in parley; bring allied companies onto the field from cities already in your orbit; offer terms when the day is going your way | A truce on your terms |
| Trade | Paymasters | Hire companies for the day with stores instead of people; buy the enemy's hired and wavering companies off the field, or onto your side | The enemy host paid and gone home |
| Crafts, and learning as a whole | Engineers, physicians, scholars | Field works that stop a charge, signals that make the wings quicker to act, fewer dead among the fallen, and the enemy's order of battle known before the day | Nothing of their own: they make every other kind count for more |

Agriculture and Construction sit under all of it, as they do now: how many companies a city can keep, and for how long.

The simulation already keeps two numbers for every company, men and nerve, and already decides battles by nerve. These companies are new ways of moving the second number, plus one new thing a company can do, which is change its mind. The verdict then names the kind of victory (broken, won over, treated with, bought) and that decides the hold you have on the rival: fear, admiration, a treaty, dependence.

A city with no soldiers still takes the field, and it is a gamble worth watching. The enemy line comes on; company by company it slows, wavers, kneels or crosses over before the procession; what does arrive is met by the allies the envoys brought, or paid to stop at the last moment. If it fails, the host is ridden down.

- *For it:* one system, which every tree feeds and everything built in M3 is the base of. Unlike cities make unlike battles, which is where replay value comes from. There is no second game to build, animate and balance.
- *Against it:* a peaceful city still goes to the field, so this is victory by other means on the day, not victory without a day. Learning has no ending of its own. Unlike kinds of company are harder to balance than six kinds of soldier.

**Design B: a separate arena for each way of contending. Not chosen.**

Each way gets its own staged contest, built on the battle's shape (set up, simulate to a log, replay, report): a festival day in your own city with their envoys in the crowd, a disputation in a temple court with rounds drawn from the seven fields, a council of the region's cities whose votes are courted, a season of markets. Each has its own companies by another name (troupes, scholars, envoys, caravans) that are raised, learn and rest as soldiers do.

- *For it:* the clearest picture of each kind of victory, and the festival shows off the city, which is the first pillar.
- *Against it:* four more games to build and balance, each of which will be thinner than the battle, and a campaign that feels like switching between them.

**Still open:** A with one piece of B: festivals, already in the deck as cards, become something the city *holds*, in its own streets, and what it gains is veterancy for its priests and singers and a pull on every rival's standing. That keeps one battleground and still gives the city its day.

**When.** The first slice of A is built (Milestone M4a, below and in section 13): singers and heralds on the field, and the two new endings. Rival cities and standing follow in M4b, and paymasters, engineers, allied companies and the rest in M5.

**As built (Milestone M4a).** What the table above promised of Faith and of Governance, less the allies, who need rival cities to come from.

- *Two new kinds of company.* **Singers** are raised by Faith (the temple singers of the Two Rivers, from Festivals; the chorus of the Middle Sea, from the Games). **Heralds** are raised by Statecraft (from Envoys; from Guest-Friendship). They cost people, food and favour or timber, drill, rest and rise in rank like any company, and seven more discoveries in those two trees make them better. Neither strikes anyone.
- *Song.* A company of singers walks to within thirty paces of an enemy company and sings at it. That company loses nerve every second, more the closer the singers stand, less if it is made up of veterans or guardsmen, and half as much while it is fighting for its life. It cannot get its nerve back while it is sung at. Singers also steady friends within earshot.
- *Kneeling.* A company that breaks having lost nearly half its nerve to song does not run. It kneels where it stands, alive and out of the fight, and nobody may strike it again. The companies beside it lose heart at the sight.
- *Parley.* Heralds go out ahead of the line, pick the enemy company worth most, and stop it to talk. While the talk lasts neither company moves, fights or can be struck, and the company held loses nerve, up to half of what it came with. A company listens once in a day. The talk ends early if the men beside the held company are fighting. A company that was talked to and later breaks goes home instead of running, and is not pursued.
- *Terms.* While a side has heralds on the field and the other has lost half its strength (counted by what its companies are worth, not by heads), the day ends at once: the loser's remaining companies turn and walk home. The better the heralds are heard, the sooner terms are taken, down to three tenths.
- *Sacrilege.* Striking down a singer or a herald costs the company that did it nerve.
- *What stands behind them.* How well a voice is heard is the city's own doing. The host carries its city's **Faith** and **Order** (two of the seven aspects from the event deck) to the field, and each is set against the enemy's: every point ahead makes song, or talk, nine parts in a hundred stronger, and every point behind as much weaker. So a city that has built its temples sings well, one that has not is wasting its breath, and the same host does better against herders than against a king. Every enemy has a temper of its own, shown in the council before you march.
- *Three endings, and what each wins.* By arms: the spoils, as before. **Won over** (most of the enemy knelt): under half the spoils, given freely, favour with the gods, and some of those who knelt come home with the host as new people. **A truce on your terms**: seven tenths of the spoils as tribute. The council remembers how each enemy was beaten, which is what standing will be built on in M4b.
- *The enemy does it too.* The two foreign hosts bring singers, and the two kings bring heralds, who wait behind the line and offer terms once your host is losing. A beaten host that takes terms walks home; it is not ridden down.

What the tests hold it to: singers and heralds never strike a blow; nobody kneeling, in parley or going home is hurt; the more a city believes and the better it is ruled, the more often it wins; singers with nobody in front of them lose to slingers; and for both peoples a city can climb all six enemies with singers, heralds and a levy to stand in front of them, winning its own way and not by arms.

Where it falls short. The first host of this kind (one company of singers and one of heralds, fourteen people) beats the first enemy every time and the second half the time or more, which is too cheap. The answer to singers is meant to be missiles and it is, but only the marsh raiders and the pirates bring enough of them. A host with heralds turns most victories by arms into truces, at seven tenths of the spoils, whether the player wants that or not; it should be an order given before the march. And there is no sound, which song needs more than anything else in the game.

### 11.7 Ways of waging war that were set aside

*The first plan had seven simulated modes of war. Since the rescope only the pitched battle is simulated, as one beat of a contest by arms. The others are kept here because they are good material: each becomes matters to quarrel over and cards in the deck (a raid on the herds, a blockade of the landing, a bribed gate), not a mode with its own simulation.*

| Mode | Unlocks | You prepare | It resolves as | Stakes |
|---|---|---|---|---|
| **Raid** | Epoch I | A small fast force and a target district | Short battle against the watch, on a timer | Loot, low risk |
| **Champion duel** | Epoch I | One general | Single combat, animated close-up | Limited, agreed stakes; general XP |
| **Pitched battle** | Epoch II | Full army, formation, doctrine | Field battle | Tribute, territory, prestige |
| **Siege** | Epoch II | Engines, assault plan, or a blockade | Blockade attrition, then wall assault, then sack | Conquer, vassalise or raze |
| **Subterfuge** | Epoch III | Spies and silver | An operation with odds: sabotage, steal a tech, incite revolt, bribe a gate | Weakens the target before a war |
| **Naval war** | Epoch III | Galleys and marines | River or coastal battle; blockade of trade | Cuts trade income, enables landings |
| **Economic and diplomatic pressure** | Epoch II | Embargo, tribute demand, alliance | Runs over time on the regional map | Wins without fighting, or sets up a war |

Modes chain: bribe a gate, blockade the harbour, then assault a starving city.

## 12. Asset generation plan

### 12.1 The constraint, stated plainly

I can write geometry, shaders, animation and SVG, and I can review results by screenshotting a running build. I cannot paint raster images. A 2D game of this scope needs several hundred consistent hand-painted sprites, including four believable stages of every building from an identical angle. That is the weakest fit for how this project will be built.

### 12.2 Recommended direction: a procedural 3D diorama

Bronze Age architecture is cuboid mudbrick, flat roofs, stepped platforms and crenellated walls, which is close to ideal for geometry built in code. Lighting then does most of the work of making it beautiful.

**The building kit (`src/kit/`).** Parametric parts written in TypeScript: battered mudbrick walls, flat roofs with parapets, reed thatch, doorways, niched temple facades, stairs, terraces, columns, crenellations, awnings, scaffolding. Each building stage is a short *recipe* that composes parts. A per-plot seed varies proportions, tint and props so no two houses match.

**Materials.** A small palette (mudbrick, plaster, reed, timber, fired brick, limestone, glazed brick, bronze) using flat colour with baked vertex shading and small procedural textures generated at load. No image files needed.

**Look.** Warm key light, cool sky fill, soft shadows, subtle tilt-shift blur for a miniature feel, bloom on fire and gold, and time-of-day colour grading.

**Figures.** The same procedural approach: low-poly puppets assembled from parts, shared between soldiers and citizens.

**Terrain.** A sculpted river valley from a height function, a water shader, and instanced crops, palms and reeds.

Benefits: a consistent style by construction, real shadows and day/night, buildings that genuinely rise during construction, a tiny download, and every asset regenerable from code.

**Later ages.** The diorama rules (camera, light, tilt-shift, construction choreography) hold for every age; what changes is the kit. Each age adds its own parts, surfaces and palette family:

| Age | New parts | New surfaces | Fit for procedural geometry |
|---|---|---|---|
| Classical and medieval | Columns, pediments, arches, pitched and tiled roofs, towers, buttresses | Marble, roof tile, timber framing, slate | Good; needs roof and arch builders |
| Early modern and industrial | Domes, arcades, bastions, chimneys, trusses, rails | Stucco, red brick, cast iron, soot | Good; domes and trusses are lathes and struts |
| Modern | Curtain walls, setbacks, pylons, road markings | Concrete, steel, glass with lit windows | Very good; mostly boxes |
| Future | Sweeping shells, pads, elevated rails, energy conduits | Composite, hologram and light-strip emissives | Good; night skyline is the showpiece |

Vehicles and animals (horses, locomotives, tanks, aircraft) are the hard cases and are where the glTF escape hatch in 12.6 is most likely to be used.

### 12.3 2D assets

| Asset | Count | Source |
|---|---|---|
| Tech and resource icons | ~170 | SVG glyph set authored in code, in a cylinder-seal pictograph style |
| UI frames, panels, motifs | 1 set | CSS + SVG |
| Fonts | 2 | Open-licence (OFL) display and text faces |
| Epoch splash art, event cards, general portraits | ~40 | See 12.4 |

### 12.4 Illustrations: two routes

- **If you have an image-generation tool or API:** a scripted pipeline in `tools/illustrate/`. A manifest lists each image (id, prompt, size); a locked style prefix keeps them consistent; the script post-processes (crop, palette-match to the game palette, compress) and records prompt, model and seed beside each file. You approve each image in a gallery page before it ships.
- **If you do not:** the engine photographs itself. Splash art and event cards are rendered from staged diorama scenes with a dramatic camera and grading. This needs nothing external.

### 12.5 Audio

CC0 sound libraries for effects and ambience, and CC0 or commissioned music. Every third-party file is logged in `ASSETS-LICENSES.md` with source and licence.

### 12.6 Escape hatch

The asset layer will also load glTF models, so a CC0 low-poly model can stand in where a procedural shape is not good enough. Horses are the likely case.

### 12.7 The look-dev gate

Art direction is both the top priority and the biggest risk, so it is settled first, with real output:

- A look-dev page (`/lookdev`) showing every building × stage, every unit × tier, animation clips and a time-of-day slider. I use it to self-review by screenshot; you use it to sign off.
- Milestone 0 ends with a small finished scene. If you like it, we proceed. If not, we switch the render layer to 2D sprites with an image-generation pipeline. Because `core/` is renderer-independent, that switch costs the render layer only.

**Outcome (2026-12-20): approved.** The look-dev scene passed the gate, so the game is built as a procedural 3D diorama and the 2D fallback is retired. The rules the scene follows are written down in the [style guide](STYLE.md).

## 13. Roadmap

Each milestone ends in a playable build deployed to the web. *Re-cut on 2026-12-20 for the rescope (section 0): stages R1 to R3 take the place of M4b and M4c, and everything after them is built in rounds.*

| # | Milestone | Contents | Exit test |
|---|---|---|---|
| **M0** | Foundations and look-dev | Toolchain, scaffold, CI, deploy. Style guide. Look-dev scene: river terrain, one house at three levels with construction animation, two wall tiers, a two-terrace ziggurat, ten villagers, twenty spearmen marching and attacking, day/night | You approve the look, or we pivot. **Passed 2026-12-20** |
| **M1** | City vertical slice | River Valley map and plots, 8 buildings through epochs I–II, resource economy, construction and upgrade animation, ambient life, HUD, save/load | Twenty minutes of building that feels good. **Built 2026-12-20; awaiting your playtest** |
| **M2** | Tech and progression | All seven trees for epochs I–II (~70 nodes), tech tree UI, building levels 1–4, mastery perks, epoch I→II transformation | A full run to epoch II with meaningful choices. **Built 2026-12-20; awaiting your playtest** |
| **E1** | Fortune | The event deck: a hand of three at each dawn, timed buffs and debuffs, the seven aspects, outcome grades (shown before the choice when built; since 2026-12-21 only what bears on them is shown), the chronicle. About sixty cards for epochs I–II, six scenario chains among them, and three legendary buildings with their own models | Three runs that tell three different stories. **Built 2026-12-20; awaiting your playtest** |
| **H1** | Heritage vertical slice | The founding screen; heritages as content packs; the **Middle Sea** heritage through epochs I–II: its bay map, all ten building lineages, wall, monument, public works, dress, and its own nodes in all seven trees | Two cities you could not mistake for each other. **Built 2026-12-20; awaiting your playtest** |
| **M3** | Battle vertical slice | Deterministic sim and BattleLog, battle renderer, 6 units, pitched battle, army setup UI, veterancy, battle report, balance harness | A battle you want to rewatch. **Built 2026-12-20; awaiting your playtest** |
| **M4a** | The battleground, first slice | Singers and heralds for both peoples on the field that exists; song, kneeling, parley and terms; two new endings and what each wins (section 11.6) | A day won without a blow. **Built 2026-12-20; awaiting your playtest** |
| **R1** | The round | The clock goes: dawn, tidings, build, the contest, the reckoning. Yields by the round; building, discoveries and mustering finished the same day. The contest's first form: matters, beats, the forecast, three ways and giving way, the telling, and arms read off the simulator. The region's neighbours and standing switched on (section 11) | Ten rounds that play as a game, in fifteen minutes. **Built 2026-12-22; awaiting your playtest** |
| **R1b** | One engagement | Asked for on 2026-12-23. A contest becomes one choice and one outcome: a single passage stitched from the tests behind it, with no walk through them and no score. The ways to contend become an open list that grows with the city: arms, awe and terms from the founding, bounty with a storehouse, trade with a market, great works and learning in the second epoch. The party the city sends is shown setting out by the gate for about five seconds. The battle simulator still decides the test of arms and is watched only on request. Brief: [R1b-one-engagement.md](briefs/R1b-one-engagement.md) | A contest that is one choice, one short setting-out and one story. **Built 2026-12-23; awaiting your playtest** |
| **R2** | The open city | Re-cut on 2026-12-23 at your word: any land building on any land site, with three physical exceptions shown with their reasons; a trade off its home ground yields less instead of being refused; markets in number; quarters at counts a normal city does not reach; possibly a narrow contest edge for a city overwhelmingly one thing. The twenty-seven sites stay; new kinds of building and branches at the third level move to a later stage. Brief: [R2-the-open-city.md](briefs/R2-the-open-city.md) | Odd cities (all shrines, all markets, farms inside the walls) build with no refusal but for the three reasons, reach the second epoch by about round 16, and win no more than twice as often as a balanced city. **Built 2026-12-24; awaiting your playtest.** Measured over ten seeds: the odd cities enter the second epoch by round 16 at worst, and none starves. Against a balanced city that picks its best way each day, the city of shrines wins 1.6 times as often and the city of markets 1.4 times (the shrines' figure is with the edge in); the city inside its walls wins a third as often. Every quarter can be reached by a city that aims for it, and an ordinary city reaches almost none. |
| **R3** | The neighbours | The regional map; neighbours that act between rounds; orbit, tribute and hegemony brought to balance; a whole campaign through the first two epochs. The balance points R1's measurements left for it: from round 6 a city that has invested wins most contests and a day's building barely moves the odds; awe is the likeliest best way in four rounds of five; the first contests of a new city look grim by every way; second-epoch neighbours arrive soon after the epoch turns; a city of soldiers keeps pace only if it musters after about thirty people; the goods and durations on cards are still those of the clock | A campaign won once by arms and once without an army |
| **M5** | Ancient age complete | Epochs III–IV in rounds: all ~140 ancient nodes, all buildings and their branches, the later epochs' neighbours and matters, paymasters and the other kinds of company as ways to contend (section 11), the full ancient deck and its legendary buildings, time-lapse | A full campaign through the ancient age, by any road |
| **H2** | Third heritage | The **Northern** heritage through the ancient age: fjord map with winter, kit, trees, units, its own neighbours and matters, the raid as the matter it brings and far trade as its way of contending in peace | A fjord town you could not mistake for the other two |
| **M6** | Classical and medieval ages | Epochs V–VI: new art kit, building and unit lineages carried forward, the wall as a castle | A city that has visibly lived through three thousand years |
| **M7** | Early modern and industrial ages | Epochs VII–VIII: rail and factories, smoke and gaslight, gunpowder in the hosts | A valley of chimneys where there were reed huts |
| **M8** | Modern age | Epochs IX–X: power and data economy, air power, a lit night skyline | A skyline you recognise |
| **M9** | Futuristic age and end game | Epoch XI, the final wonder, hegemony by every road across the whole ladder | A campaign from reed hut to orbital elevator |
| **M10** | Polish and release | Audio, tutorial, balance pass, quality settings, accessibility, touch support | v1.0 public |
| **M11** | Stretch | Async PvP, cloud saves, leaderboards, new maps | — |

Every milestone is deployed and playable, so the game can go public early (after M5, say) and gain ages as updates.

From E1 on, each milestone adds its own cards to the deck, and from R1 its own matters to quarrel over: each heritage its own visitors and legends, each age its own weather. From H1 on, each milestone carries every heritage that exists: M3's six units come in two skins and M5 finishes the ancient age for both. From M6 each age is built for all three, fully separate through the medieval age and as a regional layer over a shared kit after it (section 4).

### What Milestone 1 contains

- **The map.** River Valley: 27 plots (town lots, fields, river bank, groves, clay beds, the valley mouth for the wall, the sacred ground for the ziggurat), a road network, the founders' camp and a landing. Nine plots stay closed until epoch II.
- **Ten buildings, four levels each** (two for the wall, three for the ziggurat): dwelling, farm, fishing camp, woodcutters' camp, brickyard, storehouse, shrine, market, city wall, ziggurat. Levels 1–2 belong to epoch I and are built of reed and timber; levels 3–4 belong to epoch II and are rebuilt in mudbrick.
- **The economy.** Food, timber, brick and favour; storage caps; people as the workforce, housed by dwellings and fed from the stores; building crews (two in epoch I, three in epoch II) working a queue; barter at the market; a food shortage that shrinks the city rather than ending the game.
- **The epoch gate.** Epoch II needs 40 people, the first terrace of the ziggurat and a payment. It opens the second ring of plots, the third crew and the mudbrick levels.
- **Life.** Townsfolk who keep to the roads and go indoors at night, builders who walk to each site, smoke from every hearth and kiln, a five-minute day with lamplit nights.
- **Interface.** Stores with caps and rates, people and crews, the clock and game speed, a goal ladder, a panel for whatever plot is selected, the epoch panel with the whole eleven-epoch ladder, saves in the browser plus export and import as text.

### What Milestone 2 contains

- **Discoveries.** Seventy of them in seven trees and two tiers, with cross-tree prerequisites, four ranked nodes and fourteen mastery choices (section 8 has the rules as built).
- **The discoveries screen** (the chip in the top bar, or **T**): all seven trees side by side, what each discovery costs, opens and adds to the city, what it needs and leads to, the discovery in hand and the line behind it.
- **Gated levels.** Every building level after the first waits on a discovery. A plot's panel says which, and links to it.
- **Public works.** Twenty-two things that discoveries add to the valley without taking a plot: a well, council shelter, stele and festival bunting in the square; storage pits, a tablet house, smithy, dye works and potter's yard in town; a donkey yard, muster ground, caravan camp and cart shed on the east road; reed boats, a barge and fish weirs on the river; a sheepfold, burial mounds and an orchard on the far bank; watchtowers at the valley's ends; canals that reach the fields in three stages; flagstones on the main streets. Each rises with the same construction animation as a building.
- **The change of epoch.** A ring of light runs out from the square across the valley; every building it passes stirs; the founders' camp is rebuilt as a brick court; kerbs are laid along the streets; the newly opened ground shows itself as the ring reaches it.
- **Pacing**, as measured by a scripted player in the tests: the second epoch in about ten minutes with fourteen of the first tier's thirty-five discoveries made, everything built in about forty, and all seventy discoveries inside the hour.

Left for later milestones, as planned: adjacency bonuses, district prosperity, seasons on the fields, carts and animals on the roads, the epoch time-lapse, sound.

### What Milestone E1 contains

- **The deck.** Seventy-three cards for the first two epochs: twelve of weather, fifteen visitors, eight windfalls, eight troubles, twenty-four story cards in six stories, and six legendary. Twelve of them loom.
- **The hand** (the chip under the top bar, or **F**): three cards, each showing for every answer the grade this city would get, its score against the two marks, which aspects, discoveries and buildings it turns on and which of those the city has, the exact goods, people and knowledge it would bring or cost, and the price. One answer, or none.
- **What happened.** A card that is played, or a trouble that arrives unanswered, tells its outcome in a sentence and counts it out. The game stops for both by default; a setting in the menu lets it run on instead.
- **Running effects** sit under the top bar with the time they have left, next to whatever is on its way. They go through the same modifiers as discoveries.
- **The chronicle**: what is coming, what is running, the seven aspects, the legends held, and every card played since the founding.
- **Three legendary buildings** with their own models, and the look of the weather and events in the valley (section 10).
- **How it plays**, as measured by six scripted games of an hour each: no city starves or stalls, each tells a different story and plays about thirty cards, every one is offered at least one legend, the second epoch still comes in nine to ten minutes, and a city that never answers its hands is struck by what it ignored and still gets through.
- **How it was made.** The engine, the card format, the checks and eighteen pattern cards were written first; the other fifty-five cards were then written by a cheaper model against those checks and reviewed. The same split suits each later milestone's cards.

Not in it: the difficulty setting, cards of war, and the third heritage's deck.

### What Milestone H1 contains

- **The founding screen.** The first thing a new player sees, with the clock stopped behind it, and where "Found a new city" in the menu now leads: a card for each people with a picture of its city, its land, what it builds of, its roofs, its monument, what it leans toward and its favoured field. Choosing one founds the city; a city in play is kept until another is chosen.
- **Heritages as content packs** (section 4). The simulation, scene, interface, saves and tests all take a heritage; the Two Rivers content was moved into its pack unchanged apart from two new discoveries in its favoured tree (Boundary Stones and The Census).
- **The bay of the Middle Sea.** A beach along the south with a rock islet off it, a lower town behind the beach, an upper town on a terrace above it, the acropolis rock in the north-west with a great stair up to it, stone outcrops to the west, pine woods under the northern hills, thin fields and olive slopes to the east. Twenty-seven plots, as in the valley, nine of them closed until epoch II. The ground is dressed with retaining walls, crags, pines, olives, cypresses, scrub, wrack on the tide line and boats drawn up on the sand.
- **Ten building lines, four levels each** (two for the wall, three for the great hall). Epoch I is fieldstone, timber and thatch: stone huts, a barley plot and then olives with a press, a fishing beach, a woodcutters' camp, a stone pit, jar stores, an altar with horns, market stalls, a stockade, and the megaron on the rock. Epoch II rebuilds in squared stone and whitewash under terracotta tile, with red columns and sea-blue doors and shutters: tiled houses with an upper room, a farmstead with a vine arbour, a quay and boathouse, a shipwrights' yard, an ashlar quarry with a treadwheel crane, magazines of sunk jars, a columned temple, a stoa, a wall of fitted boulders with bastions and a gate under carved lions, and a painted hall with wings, a court and a columned gate.
- **Seventy-two discoveries and fourteen mastery choices**, forty of the discoveries its own: the olive and the vine, hillside terraces, quarrying and dressed stone, longboats, sea lanes, daughter towns, the assembly, guest-friendship, bull games, the oracle.
- **Twenty-four public works**: a spring house, assembly steps, a law stone and a festival floor in the square; a potter, smithy, archive and cisterns in town; chariot sheds, a mule yard, a muster ground, goat folds, chamber tombs, a vineyard, purple-dye vats and two watchtowers on the land; drying nets, shipsheds, a harbour mole with a lamp, a war galley, trading ships and salt pans on the beach and in the bay; terraces of olives in three stages, paved streets and kerbs.
- **A deck of seventy-six cards**: fourteen of weather (the north wind, a flat calm, the shaking ground, a wave from the south), visitors by sea, windfalls, troubles, seven stories (the castaway, the bull in the hills, a riddle from the oracle, a suitor from across the water, a ship on the rocks, the far mountain, whose cove) and three legends with their own models: the Labyrinth, the Beacon Tower and the Beehive Tomb.
- **The cards as tarot cards** (section 10), for both heritages.
- **How it plays**, as measured by scripted players for both peoples: the second epoch in nine to ten minutes with either, everything built in about forty, all seventy-two discoveries inside the hour, no city starving, and a spread of poor, fair and good outcomes on the cards through every third of the hour. The Middle Sea deck needed one correction to get there: its tests named three discoveries each where the valley's often name two, which made them too easy for a city that had learned everything.
- **How it was made.** The pack boundary, the map, the buildings' rules, the discoveries, the house, wall, great hall, camp and ground dressing were written first. Then six helpers worked in parallel against the tests and a written brief: one cheaper model on the deck, and five on the other building lines, the public works and the legends. Every model they made was reviewed in the gallery, and the deck by the scripted games. The same split suits the third heritage.

Not in it: the Middle Sea beyond epoch II, heritage-specific dress for the townsfolk, unit skins (these came with the battle milestone), and names offered for the city.

### What Milestone M3 contains

- **Soldiers are the city's people.** A company is raised from people the city can spare, costs food and timber (and more for the better kinds), and has to drill before it can march. Its men are counted out of the workforce for as long as it stands, so an army is paid for in fields left unworked. Up to twelve companies.
- **Six kinds of soldier for each people**, each opened and improved by discoveries that until now only carried a promise: the levy's spearmen, skirmishers, shock infantry, archers, carts and a guard. The Land of Two Rivers fields spearmen behind tall hide shields, slingers, axemen, archers, four-wheeled war carts drawn by onagers, and the royal guard; the Middle Sea fields spearmen behind figure-of-eight and tower shields, javelin men, swordsmen, archers, two-horse chariots, and the companions. Shields, the spear wall and bronze change both the numbers and what the soldiers are seen to carry.
- **The war council** (the crossed-swords chip in the top bar, or **W**): muster, the order of battle, and the enemies. The order of battle is the field seen from behind your own line: a skirmish line, a left wing, a centre, a right wing and a reserve, each with room for two or three companies, and an order for each wing (advance, hold, or flank). The enemy is drawn up above it as they will stand. A company can be moved, have its ranks filled (recruits dilute what it has learned) or be sent home.
- **Six enemies for each people**, met in order, from hill herders and cattle raiders to the Great King's host and the High King's host. Two of them fight in the other people's gear. Each shows its numbers, its prize and **the omens**: how a dozen trial battles went, in words and five pips, before you march. Beating one for the first time brings its prize and renown; beating it again brings a third of the prize. The army rests for a minute and a half after any battle.
- **The battle** is simulated to the end the moment the army marches, and its cost is paid then; what you watch is the record. Companies, not men, are simulated: headcount, nerve, and what each is doing, five times a second. It runs through a skirmish, the advance, the clash, the breaking of a line and the pursuit. Nerve decides it: a company breaks when it has seen too much, and a broken company can rally or leave the field. Spears stop carts, carts ride down skirmishers and archers, missiles wear down the unshielded, a flank attack costs nerve, and a reserve comes up where the line is thinnest.
- **The battlefield** is a second diorama, dressed as the home country: palms, reed beds, a ditch and a stubble field for the valley; olives, pines, drystone walls and a shrine for the bay. Soldiers are the puppet from the look-dev scene with gear hung on it, drawn by instancing (one draw call per kind of part, however many men). Formations march in ranks, the front rank heaves in the melee, the fallen lie where they fell, routed men throw down their shields and scatter. Arrows, javelins and sling stones fly in arcs with shadows under them and stay stuck in the ground; carts and chariots have turning wheels, teams with moving legs and a crew of two, and tip over when they are wrecked. Standards fall when their company breaks. Marching raises dust; an impact jolts the camera; the moment a line breaks plays in slow motion at the ordinary speed.
- **Watching it.** The camera keeps whoever is still fighting in the picture, close when the lines are together and wide when they are apart, until you take hold of it (and a button gives it back). Down each side, every company's men and nerve and what it is doing; across the top, the balance of men standing; a caption at each turn of the battle. Below, stop, three speeds, a timeline that can be dragged to any moment, and a way straight to the end.
- **The report**: the verdict, what it cost, a graph of the men still fighting on each side with the turns of the battle marked, both armies' rolls (men, dead, hurt, and enemies struck down by each company), the spoils, renown and promotions, and "Watch it again". Any past battle can be watched again from the council: it is simulated afresh from its setup and comes out the same.
- **Veterancy.** Companies learn by living through battles, more by winning them and by striking the enemy down: recruits, seasoned, veterans, elite, legendary. Rank adds to attack, defence and nerve. About a third of the fallen are dead; the rest mend over time and return.
- **Tests**: 459 in all. The battle tests fix that the same setup always gives the same battle, that nobody is counted twice or lost, that each counter holds (spears against carts, carts against skirmishers, shields against missiles), that every enemy of both peoples can be beaten by a city of its epoch and not by a handful of recruits, and that a whole battle can be played back forwards and from any moment for both peoples.
- **How it was made.** The simulation, the army's place in the city, the shared soldier rig, the playback and the interface were written first. Two helpers then modelled one people's soldiers, cart, standard and battlefield dressing each, against the rig and a written brief; both were reviewed on the battlefield.

Where it departs from the plan above:

- Field battles are open as soon as the city has a company, in epoch I, where section 11.1 says epoch II. The enemies of epoch I are small enough for it, and it gives the first age something to fight.
- There are no generals, stratagems, feigned retreats or defended ground yet, and no sound. All of these are scheduled later (M5, M10).
- The enemies are hosts with a name and a reason, not cities: there is nothing yet to besiege, scout or be raided by. That is M4.
- Outcomes are steep: most match-ups are won or lost by a wide margin, and a reserve is worth less than a company in the line. That is honest to how such battles went, but it leaves the omens mostly saying "sure" or "hopeless", and it wants another balance pass once rivals give battles more variety.
- **Everything here is war.** Section 11.6 was written after this milestone, and nothing in it was built in it. The first of it is Milestone M4a, below.

Not in it: rival cities, raids and sieges, damage to the city, any way of contending without an army, generals, cards of war, and any age after the second.

### What Milestone M4a contains

- **Singers and heralds**, for both peoples, as section 11.6 describes them: raised in the war council beside the soldiers, by Faith and by Statecraft. The Two Rivers has temple singers with shaven heads, tiered skirts, frame drums and rattles, and heralds in pale robes with a staff of office; the Middle Sea has a chorus in flounced skirts with lyres, and heralds in travelling cloaks and broad hats.
- **Song, kneeling, parley and terms** in the battle simulation, with the city's Faith and Order set against the enemy's.
- **Two new endings**, won over and a truce on your terms, with their own verdicts, rewards and words in the report, and a record in the council of how each enemy was beaten.
- **On the field.** Singers raise their arms, beat a drum or play while motes of light drift from them to the company they sing at. A company that gives way kneels, rank by rank, sitting back on its heels with its weapons laid down, and its standard dips; light rises from it for a moment. In a parley the herald speaks with a raised hand and the company held stands easy. Captions and the company plates say what is happening in words ("Singing", "On their knees", "In parley", "Going home").
- **In the council.** Muster cards for the two kinds show what they do in their own terms (awe, how far it carries, how much they hearten; how fast they talk, how long they can hold a company, how many parleys). Each enemy's card says how your Faith and Order stand against theirs, in numbers and in a word.
- **The enemies** have tempers, and four of the twelve bring singers or heralds of their own.
- **Tests**: 484 in all, 25 of them for this.

Where it departs from the plan: the priests of section 11.6 are singers only, with no god carried in procession; heralds do not yet bring allies, because there are no rival cities to bring them from; and the enemy's Faith and Order are numbers on a card, not the temper of a city. All three wait on M4b.

Changed in passing: the last enemy of each people was rebalanced for its heralds, a company told to hold now comes on if it is sung at, and missiles in the air when a company kneels or stops to talk fall short of it.

## 14. Quality

- **Tests:** unit tests on `core/`; a golden-replay test that fails if a fixed seed stops producing the identical battle.
- **Content validation in CI:** tech graph checks, reference checks, and "every building stage has a recipe, every unit has rig parts".
- **Balance tools:** a headless round-robin that runs thousands of battles and prints a win-rate matrix; an economy sim that reports time-to-epoch.
- **Performance budget:** 60 fps at 1080p on integrated graphics with 600 figures in battle; under 150 draw calls; a quality setting that drops shadows and post-processing for weaker devices.
- **Accessibility:** colour-blind-safe faction colours, scalable text, reduced-motion option, full pause.

## 15. Prerequisites and open decisions

**Checked on this machine on 2026-12-19**

- The repository is empty, with `origin` set to `github.com/Sam-W-Jones/epoch`.
- Node.js was not installed. It has since been added as a portable copy (26 LTS) outside the repository, not on `PATH`.
- GitHub CLI is not installed. Optional; plain `git push` is enough.
- GitHub Pages on a private repository needs a paid GitHub plan. If the repo is private and that is a problem, Cloudflare Pages or Netlify are drop-in alternatives.

**Decisions, with my default if you have no preference**

| # | Decision | Default |
|---|---|---|
| 1 | Visual direction | Procedural 3D diorama. **Decided 2026-12-20:** confirmed at the M0 look-dev gate |
| 2 | Illustrations | In-engine renders, unless you have an image-generation tool to plug in |
| 3 | Opponents in v1 | AI rivals; async PvP later |
| 4 | City layout | Authored plots in rings |
| 5 | Era scope | **Decided 2026-12-20:** the ladder runs to a futuristic age. Eleven epochs proposed (section 3); the count can be merged or split |
| 6 | Install Node.js LTS here | Yes. **Decided 2026-12-19:** portable zip |
| 7 | When to call it 1.0 | When all epochs are in; public early builds from M5 |
| 8 | What to call the choice of people | "Heritage" (section 4). **Decided 2026-12-20** |
| 9 | Which heritages in v1 | Land of Two Rivers, The Middle Sea, Northern. **Decided 2026-12-20** |
| 10 | When the second heritage arrives | After the event deck (H1), before battles, so that units are designed per heritage from the start. **Decided 2026-12-20** |
| 11 | When the event deck arrives | Straight after Milestone 2 (E1), before the second heritage. **Decided 2026-12-20** |
| 12 | How often a hand is drawn | Each dawn, plus an extra draw for each major thing finished. Pausing on the draw is on by default. **Decided 2026-12-20** |
| 13 | Whether a city can win without an army | Yes: the autobattler is a battleground, and a city brings to it whatever it is (section 11.6). **Decided 2026-12-20**, at your request |
| 14 | How a city without an army contends | One battleground with mixed hosts (design A in section 11.6). **Decided 2026-12-20.** Whether festivals are also held in the city is still open |

## 16. Risks

| Risk | Mitigation |
|---|---|
| Procedural art does not look good enough | Look-dev gate in M0 before any content is mass-produced (passed 2026-12-20); glTF escape hatch for shapes the kit cannot do well |
| Scope: 140 techs, 24 buildings, 7 war modes | Vertical slices first (M1–M3); content is data, added in M5 once systems are proven |
| Winning without an army becomes four more half-built games | One battleground for everything (design A, section 11.6): new kinds of company on the field that is built, not new games. One kind is built end to end before the next is started |
| Three heritages roughly double the content again | Shared simulation, interface and tree spine; heritages are content packs with a tested boundary (H1); full kits only for the two oldest ages, a regional layer after that; the count is held at three for v1 |
| Random events feel unfair, or decide a run by luck | Choose one of three; never more than one trouble in a hand; outcomes graded by the city's own aspects, and what bears on each shown before the choice; nothing in the deck ends a city |
| Heritages end up as recolours | The differ-in-kind rule and the skyline test in section 4; a different map, roof form, monument line and about 40% of the tree nodes per heritage |
| Eleven epochs multiply the content roughly threefold | Buildings and units are lineages, so types do not multiply; one art kit per age; ages ship one at a time after the systems are proven; the ladder can be shortened by merging epochs |
| Gunpowder, air and future warfare strain a battle model built for spears | The squad, morale and phase model is kept; ranged-dominant rules are added with the age that needs them (M7), behind the same BattleLog |
| Battles look chaotic rather than readable | Squad-level sim, phase structure, morale bars, timeline scrubber |
| Balance across seven trees | Headless balance tools from M3 onward |
| Performance with large crowds | Instancing from day one, budget enforced, quality settings |
| Determinism breaks across browsers | Integer maths in the sim, golden-replay tests in CI |
