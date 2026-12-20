# Epoch — Game Plan

*v0.3. Drafted 2026-12-19. Milestone 0 was built and its look approved on 2026-12-20, so the art direction (procedural 3D diorama) is settled; see the [style guide](STYLE.md). Also on 2026-12-20 the epoch ladder was extended to run from the Bronze Age to a futuristic age (section 3), and the roadmap was re-cut to match (section 11). Milestone 1 (the city vertical slice) was built on 2026-12-20 and is waiting for your playtest; section 11 says what is in it.*

Epoch is a browser city-builder / autobattler. You raise a city from a Bronze Age riverside settlement, epoch by epoch, into a city of the future, growing it through seven interlocking tech trees, and you contend with rival cities by waging war in several distinct ways. The city visibly transforms with every upgrade. That transformation is the heart of the game.

---

## 1. Design pillars

1. **Every upgrade is visible.** No level-up is only a number. Each building level adds something you can see, each epoch re-skins the whole city, and construction itself is an animation worth watching.
2. **Wars are won before the battle.** It is an autobattler: you choose composition, equipment, formation, doctrine and commander, then watch the battle play out. Skill lives in preparation and in reading the replay.
3. **Deep but legible progression.** Seven tech trees and six level-up systems, all data-driven, all explained in the UI by what they unlock and what they change on screen.
4. **One world.** The city you build is the city you defend. The enemy city you scout is the city you besiege, rendered from its real state.
5. **Everything is regenerable text.** Art, animation, content and balance all live in the repo as code and data, so any asset can be regenerated, diffed and reviewed.

## 2. Core loop

```
 Build & upgrade ──► Produce ──► Research ──► Advance epoch
        ▲                                         │
        │                                         ▼
     Spoils ◄──── Wage war ◄──── Muster & equip army
```

- **Minute to minute:** assign plots, queue construction, watch the city fill in, spend Knowledge on tech.
- **Session to session:** reach the next epoch, raise an army, pick a rival and a way of making war on them.
- **Campaign:** achieve hegemony over the region (conquest, vassals, wonder or culture victory).

The economy runs in real time with pause and 1×/2×/4× speed. There are no wait-timers designed to be paid past and no offline accrual in v1; the game pauses when you close it.

## 3. Scope for v1

| Area | v1 (recommended) | Deferred |
|---|---|---|
| Eras | Eleven epochs, from a Bronze Age settlement to a futuristic city (below), built and released age by age | Alternate-history branches |
| Opponents | 5–8 AI rival city-states on a regional map | Async PvP against other players' cities |
| Maps | One hand-designed map, "River Valley" | Coast, hill fort, oasis |
| City layout | ~60 authored plots unlocked in rings | Free-grid placement |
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
- **Built age by age.** The ancient age (I–IV) is designed in detail below and is what the first milestones deliver. Later ages are added in order, each as a playable release (section 11).
- **Nothing in the code assumes a number of epochs.** Epochs, building levels and tech tiers are data. Milestone 1 plays epochs I and II; the rest of the ladder is already listed in `src/data/epochs.ts` as not yet playable.

The exact count is a proposal: epochs can be merged (III with IV, or IX with X) or split without changing the design.

## 4. Languages and tech stack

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
- *Phaser or PixiJS (2D):* excellent engines, but they need a large library of consistent painted sprites, which is the hardest thing for us to produce (see section 9).

## 5. Architecture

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

That is the destination. As of Milestone 1 the tree is flatter: `core/` holds the city simulation (`city.ts`), the calendar, goals, saves and the road graph as single files; `game/` holds the playable city (the controller that owns the clock and the save slot, the scene, townsfolk, plot markers and the React interface); `lookdev/` and `gallery/` are the two art review pages. Folders split out as each area grows.

Three rules hold this together:

1. **`core/` never imports from `render/` or `ui/`.** The whole game can run headless in Node, which is what makes testing and balance simulation cheap.
2. **Battles are simulated first, then played back.** `simulate(armyA, armyB, terrain, seed)` returns a `BattleLog` of timestamped events; the renderer animates the log. This gives pause, fast-forward, skip and replay for free, and later lets a server verify a PvP result.
3. **Determinism.** Fixed timestep, seeded random numbers, no wall-clock time and no engine-dependent maths inside the sim.

## 6. The city and how it grows (top priority)

### 6.1 Layout

The city sits in a river valley seen from an orthographic, slightly tilted "diorama" camera that you can pan, zoom and rotate in 90° steps.

- **Plots, not a free grid.** About 60 authored plots in sizes small / medium / large / monument, plus the wall ring, harbour and field plots. You choose what goes on each plot; adjacency matters (a potter beside a clay pit, a market beside the harbour).
- **Rings and districts.** Citadel → inner city → lower town → outskirts. New rings unlock with each epoch, so the city physically spreads outward.
- **Why plots:** an authored street plan looks organic, as real Bronze Age cities were, and guarantees the city is well composed at every stage. Free-grid placement is a later option.

### 6.2 Four ways the city visibly changes

| Change | Trigger | What you see |
|---|---|---|
| **Adornment** | Every building level | Awnings, storage jars, a rooftop shelter, an annex, banners |
| **Stage transformation** | Every second level, gated by epoch | The building is rebuilt in the materials of its time: reed hut → mudbrick house → courtyard house → townhouse, and on through every age to a habitat tower |
| **District prosperity** | Combined level of a district | Dirt becomes cobble then paving; street furniture, denser crowds |
| **Epoch advance** | City-wide milestone | Walls, gates, roads and skyline all step up in a time-lapse sweep |

Monuments grow piece by piece: each ziggurat terrace is its own upgrade, so the skyline records your progress.

### 6.3 Construction sequence

Every build and upgrade plays the same readable sequence:

1. Plot is staked out; workers arrive along the roads.
2. Scaffolding goes up; the structure rises course by course behind it as progress accrues.
3. Scaffolding drops away with a dust burst, a chime and a brief warm glow.
4. For major buildings, citizens gather and cheer and the camera nudges in.

### 6.4 Life and atmosphere

- Citizens, carts and animals walking the road network; boats on the river; smoke from kilns and hearths.
- Day/night cycle with real moving shadows, torch and window glow at night.
- Seasons on the fields (sowing, green, gold, stubble).
- Battle scars: a sacked district shows burnt shells until repaired.

### 6.5 Time-lapse

The build history is an event log, so the game can replay your city's entire growth as a time-lapse at any point, and capture a snapshot at each epoch for a before/after gallery.

## 7. Tech trees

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

## 8. Level-up systems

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

## 9. War

### 9.1 Ways of waging war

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

### 9.2 The battle simulation

- **Squads, not individuals, in the sim.** Each squad tracks headcount, morale, cohesion and fatigue. Armies deploy to left wing, centre, right wing, skirmish line and reserve.
- **Phases:** skirmish and missiles → advance and charge → melee → rout and pursuit.
- **Morale decides battles.** Units break and flee rather than die to the last man; flanking, losing a general and seeing neighbours rout all hit morale.
- **Counters:** spears stop chariots and cavalry; chariots run down skirmishers and archers; archers wear down slow unshielded infantry; heavy infantry grinds spears; engines break walls.
- **Your levers:** composition, formation, a stance per wing (hold, advance, flank, feign retreat), general and abilities, up to three single-use stratagems, and terrain when defending.
- **Aftermath:** casualties split into dead and wounded, loot, experience, prestige, and visible damage to the losing city.

### 9.3 Battle animation

- **Puppet soldiers.** One shared rig (torso, head, arms, legs, weapon, shield, optional mount) with swappable parts per unit and tier. Clips are data: idle, march, charge, thrust, slash, shoot, brace, hit, fall, flee, cheer.
- **Hundreds on screen.** Soldiers are drawn with GPU instancing, so 500–800 figures cost about a dozen draw calls.
- **Projectiles and effects.** Arcing arrow volleys with shadows, dust from marching and charges, sparks, fire, smoke columns, waving banners.
- **Sieges.** Wall sections crack, breach and collapse into rubble; rams swing, ladders rise, towers roll, gates burst. The walls are the defender's actual wall tier with their real skyline behind.
- **Direction.** Camera shake on charges, a brief slow-motion "decisive moment" on breaches and routs, horns on phase changes, crowd roar that follows the number of men engaged.
- **Readability.** Morale bars per wing, a timeline you can scrub, 1×/2×/4×/skip, and a battle report with a casualties graph.

### 9.4 War through the ages

The seven modes above are the ancient set. Each later age keeps what still makes sense and adds its own:

| Age | Signature forces | New ways to make war |
|---|---|---|
| Classical and medieval | Legions, heavy cavalry, crossbows, trebuchets, cogs | Castle sieges, crusades called through Faith |
| Early modern and industrial | Pike and shot, cannon, ships of the line, riflemen, ironclads | Bombardment, blockade by fleet, colonial expeditions |
| Modern | Infantry, tanks, artillery, aircraft, carriers, drones | Air raids, mechanised campaigns, information warfare |
| Future | Powered armour, hover armour, autonomous swarms | Orbital strikes, cyberwar that turns a city's systems against it |

Unit lines are lineages like buildings: the spearman's line becomes pikemen, musketeers, riflemen, infantry, powered armour. The battle model keeps squads, morale and phases throughout, but from epoch VII fire outranges contact, so cover, suppression and artillery take over from the charge. That is a real extension of the simulation and is scheduled with the age that needs it.

### 9.5 Rivals

Five to eight AI city-states with distinct personalities (aggressive, mercantile, pious, isolationist). They grow by simplified versions of the same rules, so they have real cities with real walls and armies, and they wage every war mode against you and each other.

## 10. Asset generation plan

### 10.1 The constraint, stated plainly

I can write geometry, shaders, animation and SVG, and I can review results by screenshotting a running build. I cannot paint raster images. A 2D game of this scope needs several hundred consistent hand-painted sprites, including four believable stages of every building from an identical angle. That is the weakest fit for how this project will be built.

### 10.2 Recommended direction: a procedural 3D diorama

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

Vehicles and animals (horses, locomotives, tanks, aircraft) are the hard cases and are where the glTF escape hatch in 10.6 is most likely to be used.

### 10.3 2D assets

| Asset | Count | Source |
|---|---|---|
| Tech and resource icons | ~170 | SVG glyph set authored in code, in a cylinder-seal pictograph style |
| UI frames, panels, motifs | 1 set | CSS + SVG |
| Fonts | 2 | Open-licence (OFL) display and text faces |
| Epoch splash art, event cards, general portraits | ~40 | See 10.4 |

### 10.4 Illustrations: two routes

- **If you have an image-generation tool or API:** a scripted pipeline in `tools/illustrate/`. A manifest lists each image (id, prompt, size); a locked style prefix keeps them consistent; the script post-processes (crop, palette-match to the game palette, compress) and records prompt, model and seed beside each file. You approve each image in a gallery page before it ships.
- **If you do not:** the engine photographs itself. Splash art and event cards are rendered from staged diorama scenes with a dramatic camera and grading. This needs nothing external.

### 10.5 Audio

CC0 sound libraries for effects and ambience, and CC0 or commissioned music. Every third-party file is logged in `ASSETS-LICENSES.md` with source and licence.

### 10.6 Escape hatch

The asset layer will also load glTF models, so a CC0 low-poly model can stand in where a procedural shape is not good enough. Horses are the likely case.

### 10.7 The look-dev gate

Art direction is both the top priority and the biggest risk, so it is settled first, with real output:

- A look-dev page (`/lookdev`) showing every building × stage, every unit × tier, animation clips and a time-of-day slider. I use it to self-review by screenshot; you use it to sign off.
- Milestone 0 ends with a small finished scene. If you like it, we proceed. If not, we switch the render layer to 2D sprites with an image-generation pipeline. Because `core/` is renderer-independent, that switch costs the render layer only.

**Outcome (2026-12-20): approved.** The look-dev scene passed the gate, so the game is built as a procedural 3D diorama and the 2D fallback is retired. The rules the scene follows are written down in the [style guide](STYLE.md).

## 11. Roadmap

Each milestone ends in a playable build deployed to the web.

| # | Milestone | Contents | Exit test |
|---|---|---|---|
| **M0** | Foundations and look-dev | Toolchain, scaffold, CI, deploy. Style guide. Look-dev scene: river terrain, one house at three levels with construction animation, two wall tiers, a two-terrace ziggurat, ten villagers, twenty spearmen marching and attacking, day/night | You approve the look, or we pivot. **Passed 2026-12-20** |
| **M1** | City vertical slice | River Valley map and plots, 8 buildings through epochs I–II, resource economy, construction and upgrade animation, ambient life, HUD, save/load | Twenty minutes of building that feels good. **Built 2026-12-20; awaiting your playtest** |
| **M2** | Tech and progression | All seven trees for epochs I–II (~70 nodes), tech tree UI, building levels 1–4, mastery perks, epoch I→II transformation | A full run to epoch II with meaningful choices |
| **M3** | Battle vertical slice | Deterministic sim and BattleLog, battle renderer, 6 units, pitched battle, army setup UI, veterancy, battle report, balance harness | A battle you want to rewatch |
| **M4** | World and war | Regional map, rival AI, raid and siege, diplomacy basics, city damage and repair | A campaign against two rivals from start to conquest |
| **M5** | Ancient age complete | Epochs III–IV, all ~140 ancient nodes, all buildings and units, generals, subterfuge, naval, duels, wonders, events, time-lapse | A full campaign through the ancient age |
| **M6** | Classical and medieval ages | Epochs V–VI: new art kit, building and unit lineages carried forward, castle sieges | A city that has visibly lived through three thousand years |
| **M7** | Early modern and industrial ages | Epochs VII–VIII: gunpowder battle model, rail and factories, smoke and gaslight | A battle won by firepower rather than the charge |
| **M8** | Modern age | Epochs IX–X: power and data economy, air power, a lit night skyline | A skyline you recognise |
| **M9** | Futuristic age and end game | Epoch XI, the final wonder, victory conditions across the whole ladder | A campaign from reed hut to orbital elevator |
| **M10** | Polish and release | Audio, tutorial, balance pass, quality settings, accessibility, touch support | v1.0 public |
| **M11** | Stretch | Async PvP, cloud saves, leaderboards, new maps | — |

Every milestone is deployed and playable, so the game can go public early (after M5, say) and gain ages as updates.

### What Milestone 1 contains

- **The map.** River Valley: 27 plots (town lots, fields, river bank, groves, clay beds, the valley mouth for the wall, the sacred ground for the ziggurat), a road network, the founders' camp and a landing. Nine plots stay closed until epoch II.
- **Ten buildings, four levels each** (two for the wall, three for the ziggurat): dwelling, farm, fishing camp, woodcutters' camp, brickyard, storehouse, shrine, market, city wall, ziggurat. Levels 1–2 belong to epoch I and are built of reed and timber; levels 3–4 belong to epoch II and are rebuilt in mudbrick.
- **The economy.** Food, timber, brick and favour; storage caps; people as the workforce, housed by dwellings and fed from the stores; building crews (two in epoch I, three in epoch II) working a queue; barter at the market; a food shortage that shrinks the city rather than ending the game.
- **The epoch gate.** Epoch II needs 40 people, the first terrace of the ziggurat and a payment. It opens the second ring of plots, the third crew and the mudbrick levels.
- **Life.** Townsfolk who keep to the roads and go indoors at night, builders who walk to each site, smoke from every hearth and kiln, a five-minute day with lamplit nights.
- **Interface.** Stores with caps and rates, people and crews, the clock and game speed, a goal ladder, a panel for whatever plot is selected, the epoch panel with the whole eleven-epoch ladder, saves in the browser plus export and import as text.

Left for later milestones, as planned: tech trees and mastery (M2), adjacency bonuses, district prosperity, seasons on the fields, carts and animals, the epoch time-lapse, sound.

## 12. Quality

- **Tests:** unit tests on `core/`; a golden-replay test that fails if a fixed seed stops producing the identical battle.
- **Content validation in CI:** tech graph checks, reference checks, and "every building stage has a recipe, every unit has rig parts".
- **Balance tools:** a headless round-robin that runs thousands of battles and prints a win-rate matrix; an economy sim that reports time-to-epoch.
- **Performance budget:** 60 fps at 1080p on integrated graphics with 600 figures in battle; under 150 draw calls; a quality setting that drops shadows and post-processing for weaker devices.
- **Accessibility:** colour-blind-safe faction colours, scalable text, reduced-motion option, full pause.

## 13. Prerequisites and open decisions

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

## 14. Risks

| Risk | Mitigation |
|---|---|
| Procedural art does not look good enough | Look-dev gate in M0 before any content is mass-produced (passed 2026-12-20); glTF escape hatch for shapes the kit cannot do well |
| Scope: 140 techs, 24 buildings, 7 war modes | Vertical slices first (M1–M3); content is data, added in M5 once systems are proven |
| Eleven epochs multiply the content roughly threefold | Buildings and units are lineages, so types do not multiply; one art kit per age; ages ship one at a time after the systems are proven; the ladder can be shortened by merging epochs |
| Gunpowder, air and future warfare strain a battle model built for spears | The squad, morale and phase model is kept; ranged-dominant rules are added with the age that needs them (M7), behind the same BattleLog |
| Battles look chaotic rather than readable | Squad-level sim, phase structure, morale bars, timeline scrubber |
| Balance across seven trees | Headless balance tools from M3 onward |
| Performance with large crowds | Instancing from day one, budget enforced, quality settings |
| Determinism breaks across browsers | Integer maths in the sim, golden-replay tests in CI |
