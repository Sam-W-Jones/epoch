# Epoch — visual style guide

Version 0.1, written at the end of Milestone 0. This records the rules the look-dev scene follows, so that everything built later belongs in the same world. The look-dev scene (`lookdev.html`) is the reference: when this document and the scene disagree, fix one of them.

## 1. The idea

A city seen as a **tabletop diorama**: a slab of land cut out of the world, lit by a low warm sun, photographed with a tilt-shift lens. Low-poly and chunky, but never flat — every surface carries a little hand-made texture and every object casts a shadow.

**Scope of this guide.** The game runs from the Bronze Age to a futuristic age. Sections 2, 3, 6, 7, 9 and 13 (camera, scale, light, post-processing, construction, performance) hold for every age. The palette, surfaces and building rules below describe the **ancient age**, the first of five art kits; each later age adds its own palette family and parts under the same rules, and gets its own section here when it is built.

Three things the player should always be able to read at a glance:

1. **Materials tell the age.** Reed and timber mean poor and early. Mudbrick means settled. Plaster, fired brick, lapis and gold mean rich and late.
2. **Colour is rationed.** The world is earth-coloured. Blue, red and gold are accents, and they mark what matters: wealth, the sacred, the military.
3. **Everything is built, not spawned.** Nothing appears instantly. Things go up piece by piece, with scaffolding, people and dust.

## 2. Camera and framing

| Setting | Value | Why |
|---|---|---|
| Projection | Orthographic | The diorama look; no perspective distortion, so buildings stay readable at any zoom |
| Azimuth | 42° (looking from the south-east) | Shows the +x and +z faces of every building |
| Elevation | 34° above the horizon | High enough to see streets, low enough to see façades |
| Opening zoom | Fits the whole slab in the window | The first view is the whole city |
| Zoom range | 0.45× to 7× | From the whole slab down to a single doorway |
| Tilt | 30° to 72° from vertical | Never straight down, never along the ground |

**Consequence for modelling:** the camera sees the **south (+z) and east (+x)** faces. Doors, stairs, banners and anything interesting go on those faces. The north and west faces can stay plain.

## 3. Scale and axes

- Units are metres. `+x` is east, `+z` is south, `+y` is up.
- A person is about **1.7 m** tall. A doorway is a little taller. A storey is about 3 m.
- Buildings are modelled around their plot origin, on the ground at `y = 0`, with the **front facing +z**.
- Walls run along local `z` with their outer face toward `+x`.
- Proportions are slightly squat and thick: walls 0.4–0.6 m, posts 0.12–0.2 m. Thin things disappear at city zoom.

## 4. Palette

All colours live in [`src/kit/palette.ts`](../src/kit/palette.ts). Never write a hex colour anywhere else.

| Family | Colours | Used for |
|---|---|---|
| Earth and masonry | mudbrick `#c9a577`, mudbrick dark `#a98459`, mudbrick light `#dcc199`, plaster `#eadcc0`, fired brick `#b9805a`, red ochre `#a9543a`, limestone `#d9cfb6`, bitumen `#2b2622` | Walls, terraces, paving |
| Plant materials | reed `#d2b566`, thatch `#bfa25a`, timber `#7c5837`, palm `#5c8a3a`, barley `#b9b24c` | Early buildings, roofs, scaffolding, vegetation, crops |
| Accents | lapis `#2c55a6`, gold `#dcab3e`, bronze `#b5803d`, madder `#a93b2e`, indigo `#35508f`, saffron `#dba33a`, wool `#e3d7bd` | Trim, shrines, banners, awnings, clothing |
| Ground and water | sand `#c4a574`, earth `#b08f62`, path `#dcc594`, soil `#86663f`, grass `#8f9c50`, water (depth-tinted teal to blue) | Terrain |

Rules:

- **Roughly 80% earth and plant tones, 20% accent at most.** A reed house has no accent colour. A courtyard house has a lapis band and striped awnings. A high shrine is solid lapis and gold.
- **Lapis and gold are earned.** They appear on temples, gates and the houses of the rich, and nowhere on Epoch-1 buildings.
- **Madder versus indigo** separates two armies. Player colours will be chosen from the accent family.
- Vary a base colour a little per object (`vary(color, amount, random)`), never per vertex. Uniform colour looks plastic; noisy colour looks dirty.
- Surfaces darken slightly toward the ground (the `grime` option). It anchors objects to the terrain.

## 5. Surfaces

There are no image textures. One material ([`src/kit/material.ts`](../src/kit/material.ts)) draws procedural detail according to a per-vertex surface type:

| Surface | Looks like | Used for |
|---|---|---|
| Plain | Flat colour with faint mottling | Ground objects, skin, pots |
| Brick | Staggered courses with mortar lines | Mudbrick and fired brick |
| Reed | Vertical streaks | Reed walls, thatch, fences |
| Wood | Grain along the length | Timber, scaffolding |
| Plaster | Soft blotches | Whitewashed upper storeys |
| Stone / Glazed | Larger blocks; glazed adds sheen | Monuments, shrine tiles |
| Cloth | Fine weave | Awnings, banners, clothing |
| Glow | Dark by day, warm light at night | Windows and doorways |
| Fire | Always emissive, flickering | Torches, hearths, kilns, fire bowls |

Detail must survive two distances: readable up close, quiet when zoomed out. If a pattern shimmers at city zoom it is too fine or too contrasty.

## 6. Light

One sun, one sky, no baked lighting. The day is a table of keyframes in [`src/render/stage.ts`](../src/render/stage.ts).

| Time | Sun | Mood |
|---|---|---|
| Dawn (about 06:00) | Low, peach | Long shadows, pink horizon, lamps still lit |
| Midday | High, near white | Clear and legible; the "working" light |
| **Afternoon (15:30) — the default** | Warm, about 50° up | Long soft shadows that show every form. The game opens here |
| Dusk (about 19:00) | Orange, very low | Lamps come on, sky goes violet |
| Night | Cool blue moonlight | Dim but never black; windows, torches and fires carry the scene |

Rules:

- **Shadows are part of the art.** The sun never sits directly overhead and never behind the camera.
- **Night must stay readable.** You should always be able to make out the ground, the river and the outline of every building.
- **Warm against cool.** Sunlit surfaces are warm, shadows lean blue. At night it reverses: cool world, warm lamps.
- Lamps are placed where people are: hearths, the market, the gate, the temple stair.

## 7. Post-processing

In order: bloom (subtle, for fire and lit windows only) → tilt-shift blur (sharp across the middle of the screen, soft at top and bottom) → filmic tone mapping → a light grade (slight saturation and contrast, split-tone, vignette, a trace of grain).

Rules:

- Tilt-shift sells the miniature. Keep the sharp band generous: the player must never feel the thing they are looking at is out of focus.
- Bloom is for light sources. If mudbrick walls are blooming in daylight, the exposure is wrong.
- Nothing in the post chain may hurt legibility of the UI or of small figures.

## 8. Buildings

Buildings are **recipes**: functions that take a level and a seed and return geometry ([`src/kit/buildings/`](../src/kit/buildings)). See `house.ts` for the pattern, and open `gallery.html` to see every level of every building side by side.

- **A level is either an adornment or a rebuild.** An adornment keeps the building and adds to it (a store hut, an awning, a yard wall, a palm). A rebuild replaces it with the next material stage (reed → mudbrick → two-storey courtyard house). Roughly every second level is a rebuild.
- **Every level must be visible from the default camera.** If you cannot tell level 3 from level 4 at city zoom, level 4 has not earned its place.
- **Bigger and taller with every rebuild.** The footprint grows by at least a fifth and the silhouette changes.
- **Signs of life.** Each house has things people left lying about: jars, a ladder, drying cloth, a hearth, a doorway that glows at night.
- **Seeded variety.** The same level with a different seed differs in small ways (proportions, which side the ladder is on, awning colour), never in kind.
- **Declare parts in building order.** Foundations first, then walls, roof, fittings, decoration. The construction animation plays them back in that order.
- Every recipe reports a `core` box, which is what the scaffolding wraps.
- **Stay on the plot.** The core lies inside the plot and nothing but a palm crown or a banner reaches more than two metres past its edge (jetties over the water excepted). The tests check this for every building on every plot it can stand on.
- A recipe may also report where its **smoke** rises and where its **lamp** burns at night.

## 9. Construction

Every change to the city plays the same five beats ([`src/render/site.ts`](../src/render/site.ts)):

1. **Demolish** (rebuilds only): the old building sinks into a cloud of dust.
2. **Scaffold up**: timber poles, planks and ladders rise lift by lift.
3. **Build**: parts grow from their base one after another, each with a slight overshoot. Builders hammer; dust puffs at the base.
4. **Scaffold down**.
5. **Settle**: a small bounce, a ring of dust, a scatter of golden motes.

In the game the simulation sets the pace: a job's progress drives the first three beats, so construction speeds up, slows down and pauses with the game clock, and a city loaded mid-build picks up where it left off. A reed house takes about 10 seconds at normal speed, a mudbrick rebuild 20 to 30, a ziggurat terrace up to a minute. Additions go up without scaffolding. Shadows follow the animation.

## 10. People

People are **puppets**: ten boxy parts (torso, kilt, head, hair, arms, legs, spear, shield), posed in code ([`src/kit/puppet.ts`](../src/kit/puppet.ts)).

- 1.7 m tall, big heads, no faces. They read as people at city zoom and as charming toys up close.
- Clothing is wool-white kilts and tunics with one accent colour each. Soldiers wear their army's colour and carry a shield in it.
- Motion is slightly exaggerated: a bouncy walk, a leaning charge, a big wind-up before a thrust. Poses blend, never snap.
- People have somewhere to go. Villagers walk the roads between houses, market, well and jetty. Nobody walks through a building.
- In battle: formations hold ranks while marching, break into a charge, and fight in pairs. Hits flash, the fallen stay down.

## 11. Terrain and dressing

- The world is a slab with visible strata on its cut edges. The edge is part of the picture.
- Ground colour varies in broad patches (dry, grassy near water, trodden near buildings). Paths are paler and worn in by use.
- The river has a visible bed, darkens with depth, and ripples.
- Vegetation follows water: reeds on the bank, palms near it, scrub and bare ground further out.
- Dressing (jars, stalls, boats, fences, tufts, stones) clusters where people are and thins out away from them. Empty ground should still have something in it every few metres.

## 12. Interface

- Dark lapis panels with thin gold rules, over the scene, never framing it. The city is the screen.
- Display type is a classical serif in capitals with wide tracking. Body type is a plain sans. (System fonts for now.)
- Gold is for things you can press. Level is shown with pips.
- **Plots are drawn on the ground**: corner brackets joined by dashes, cream for empty ground, amber for a site waiting for a crew, gold for the selection. Ground that is not yet open is not drawn at all, so a new epoch visibly adds land.
- Each good has one colour (barley yellow, timber brown, brick orange, lapis for favour), used for its icon and its bar and nowhere else.
- Numbers that are a problem turn red; a store that is full says so in gold.
- Variables live in [`src/ui/theme.css`](../src/ui/theme.css).

## 13. Performance budget

Measured at 2048 × 1536 on an integrated Intel Arc GPU, with the GPU forced to finish each frame: about 17 ms per frame on the look-dev scene, 17.5 ms on the empty River Valley and 18.6 ms with every plot built to the top of epoch II.

- Target 60 fps on integrated graphics at the default view.
- One material for the whole kit. Static scenery is merged into as few meshes as possible.
- People are instanced: one draw call per body part, not per person.
- One shadow-casting light (the sun). Lamps do not cast shadows.

## 14. Checklist for a new asset

- [ ] Uses only palette colours and kit surfaces
- [ ] Front faces +z; interesting detail on the +z and +x faces
- [ ] Reads at city zoom and holds up at the closest zoom
- [ ] Accent colour is justified by wealth, faith or war
- [ ] Parts are declared in building order; reports a `core` box
- [ ] Deterministic for a given seed
- [ ] Has something that glows at night, if people live or work there
- [ ] Covered by the recipe tests in [`tests/kit.test.ts`](../tests/kit.test.ts)
