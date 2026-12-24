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
| The Middle Sea kit | fieldstone, ashlar and whitewash; terracotta tile; column red; sea blue; olive, pine and cypress greens; pale bay rock, cliff and dust | Everything on the bay (section 8) |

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

Buildings are **recipes**: functions that take a level and a seed and return geometry. Each heritage has a kit of its own in [`src/kit/<heritage>/`](../src/kit), which holds a recipe for every building line and public work, the dressing of its ground and its ground colours. See `two-rivers/house.ts` for the pattern, and open `gallery.html` to see every level of every building of each heritage side by side.

- **A level is either an adornment or a rebuild.** An adornment keeps the building and adds to it (a store hut, an awning, a yard wall, a palm). A rebuild replaces it with the next material stage (reed → mudbrick → two-storey courtyard house). Roughly every second level is a rebuild.
- **Every level must be visible from the default camera.** If you cannot tell level 3 from level 4 at city zoom, level 4 has not earned its place.
- **Bigger and taller with every rebuild.** The footprint grows by at least a fifth and the silhouette changes.
- **Signs of life.** Each house has things people left lying about: jars, a ladder, drying cloth, a hearth, a doorway that glows at night.
- **Seeded variety.** The same level with a different seed differs in small ways (proportions, which side the ladder is on, awning colour), never in kind.
- **Declare parts in building order.** Foundations first, then walls, roof, fittings, decoration. The construction animation plays them back in that order.
- Every recipe reports a `core` box, which is what the scaffolding wraps.
- **Stay on the plot.** The core lies inside the plot and nothing but a palm crown or a banner reaches more than two metres past its edge (jetties over the water excepted). The tests check this for every building on every plot it can stand on.
- A recipe may also report where its **smoke** rises and where its **lamp** burns at night.
- **Off its home ground a building stands on something of its own.** On the bank a house, a store, a shrine or a market stands on a timber deck (the Two Rivers) or a stone terrace (the Middle Sea) built out over the water or the sand. On a field or a clay bed it stands in a yard of beaten earth or a paved court, so it never sits in a crop or a pit. The deck or yard is raised first on a new building and stands still on an addition. A trade off its own ground draws its smaller form (a quarry with no hill, a farm pulled in to fit a town lot) and never a cut one. The tests check every pair the rules allow.

**Public works** are what discoveries add to the valley or the bay (they live in the kit beside the buildings). They follow the same rules as buildings, with four of their own:

- **They take no plot.** Each has a fixed spot on the map with a footprint; plots, roads, other works and the scattered trees and rocks keep clear of it. The tests check every spot.
- **Small beside a building.** A work is a detail of the city, not a rival to the houses: a well, a fold of sheep, a moored barge. Only the watchtowers stand taller than a reed house.
- **They sit where their trade is.** Boats at the landing, weirs in the shallows, the donkey yard by the gate, burial mounds across the river.
- **Works that run along the ground** (canals, flagstones, kerbs) are built outward from where they start, a few metres to a part, so they are seen to be dug or laid. A ranked work adds to what is there and animates only the new length.

**The two kits.** A heritage differs in kind, never only in tint: another material, another roof, another skyline. With the interface hidden you should be able to name the people from the roofs.

| | Land of Two Rivers | The Middle Sea |
|---|---|---|
| Epoch I | Reed and timber: bundled reed walls, arched reed roofs, wattle fences | Fieldstone and thatch: rubble walls in proud courses, steep thatch with crossed ridge poles, drystone yard walls |
| Epoch II | Mudbrick: flat roofs with parapets, beam ends, ladders to the roof, striped awnings | Squared stone and whitewash: an ashlar base course, low gables of terracotta tile, a porch on posts |
| Accent | Lapis and gold, earned by temples and the rich | Column red, sea-blue doors, shutters and bands, earned the same way |
| Columns | None: piers and buttresses | Red, tapering downward, with a dark capital, on anything that has a porch |
| Sacred mark | The stepped mound, and the high shrine in lapis | Horns of consecration on roofs and altars; the round hearth |
| Wall | Palisade, then a brick wall with stepped merlons and a glazed gate | Stockade on a rubble bank, then fitted boulders with bastions and a gate under a carved lintel |
| Monument | The ziggurat: three terraces and a stair | The great hall on the rock: a megaron, then wings and a court, then an upper storey and a columned gate |
| Trees | Date palms, poplar, tamarisk, reeds | Pines, olives, cypresses, scrub |
| Water's edge | Reed boats, a landing, weirs | Planked boats with a painted strake and an eye, drawn up on the sand; a mole |
| Ground | Tan earth, green banks, a brown river | Pale dust and rock, retaining walls between the terraces, blue sea |

Rules that hold for both: thatch and reed never meet tile or fired brick on one building; a rebuild changes the roof; nothing uses another kit's accent.

## 9. Construction

Every change to the city plays the same five beats ([`src/render/site.ts`](../src/render/site.ts)):

1. **Demolish** (rebuilds only): the old building sinks into a cloud of dust.
2. **Scaffold up**: timber poles, planks and ladders rise lift by lift.
3. **Build**: parts grow from their base one after another, each with a slight overshoot. Builders hammer; dust puffs at the base.
4. **Scaffold down**.
5. **Settle**: a small bounce, a ring of dust, a scatter of golden motes.

A discovery's public work goes up the same way, without scaffolding, in three to fourteen seconds depending on its size.

**A change of epoch** is the one moment the whole city moves at once. A ring of gold light leaves the square and crosses the valley at about eight metres a second. Each building it passes gives the settle bounce and a scatter of motes; ground newly open to the city is drawn as the ring reaches it; whatever the epoch rebuilds city-wide (the founders' camp, the kerbs) starts as the ring sets out. The ring stops at the edge of the diorama.

In the game the simulation sets the pace: a job's progress drives the first three beats, so construction speeds up, slows down and pauses with the game clock, and a city loaded mid-build picks up where it left off. A reed house takes about 10 seconds at normal speed, a mudbrick rebuild 20 to 30, a ziggurat terrace up to a minute. Additions go up without scaffolding. Shadows follow the animation.

## 10. People

People are **puppets**: ten boxy parts (torso, kilt, head, hair, arms, legs, spear, shield), posed in code ([`src/kit/puppet.ts`](../src/kit/puppet.ts)).

- 1.7 m tall, big heads, no faces. They read as people at city zoom and as charming toys up close.
- Clothing is wool-white kilts and tunics with one accent colour each. Soldiers wear their army's colour and carry a shield in it.
- Motion is slightly exaggerated: a bouncy walk, a leaning charge, a big wind-up before a thrust. Poses blend, never snap.
- People have somewhere to go. Villagers walk the roads between houses, market, well and jetty. Nobody walks through a building.
- In battle: formations hold ranks while marching, break into a charge, and fight in pairs. Hits flash, the fallen stay down.

### Soldiers and the battlefield

Soldiers are the same puppet with gear hung on it ([`src/kit/warband.ts`](../src/kit/warband.ts)). Each people's gear, cart, standard and battlefield are in `src/kit/<heritage>/soldiers.ts`.

- **Whose side.** Your host is blue and the enemy red, whoever they are, so a battle between two armies of the same people still reads. A people's own colours stay on what is theirs (bronze, leather, fleece, a plume); the army's colour goes on what armies have always painted: the shield's face, a sash, a headband, a cloak, the cart's sides, the cloth of the standard. Those parts are modelled white and tinted.
- **Gear is small and hangs from six places:** the right hand, the left hand, the shield arm, the head, the body and the hips. A piece is a few dozen triangles. A soldier is told apart at field zoom by one thing: the shape of his shield, what is in his hand, or what is on his head.
- **A discovery shows.** Shields, bronze and the spear wall change what the soldiers carry as well as their numbers: flint spearheads become bronze, a cap becomes a helmet, the front rank locks shields.
- **Carts and chariots** are a body, wheels that turn with the ground covered, a team whose legs move, and a crew of two puppets. A wreck tips over and stays.
- **Standards.** Every company has one behind it, with its people's device on a pole (a gold crescent; a double axe) and cloth in the army's colour. It goes down when the company breaks, which is how a rout is seen from far off.
- **Motion carries the meaning.** Ranks while marching, a lean and a run in the charge, the front rank heaving in the melee, shields thrown down in a rout. Missiles fly in arcs with a blob of shadow under each, and arrows and javelins stay in the ground, so the field keeps a record of the fight.
- **The field** is flat where the armies fight and rolls outside it, dressed round the edge as the home country and never in the middle. The camera sits lower and more side-on than the city's (14° round, 37° up), with the player's host on the left, and keeps whoever is still fighting in the picture until the player takes hold of it.
- **Light.** Battles are fought at mid-morning or late afternoon, when shadows are long enough to pick out the ranks.
- **Direction is sparing:** dust under moving feet, a jolt of the camera at an impact, and slow motion once, when a line breaks.

### Singers and heralds

The companies that do not fight (section 11.6 of the plan) are the same puppet in the same host, so they follow every rule above. What sets them apart:

- **They read as unarmed at field zoom.** Nothing in the right hand that could be a weapon, no shield, and pale cloth where soldiers show leather and bronze. A singer is known by an instrument or by raised empty hands; a herald by a staff taller than he is, with ribbons in the army's colour.
- **A third of a company carries each thing.** In a company of singers some have a drum or lyre, some a rattle, some nothing, so it looks like a choir and not a rank.
- **Song is seen as light.** Warm motes drift from the singers to the company they sing at, a few at a time. It is the only thing on the field that glows, and it is never a beam or a ring. When a company gives way, motes rise from it once.
- **Kneeling is not falling.** A company that kneels sits back on its heels with a straight back and a bowed head, weapons laid in front, rank by rank from the front. Nobody lies down: on this field lying down means dead. Its standard dips and stays up.
- **Talk is stillness.** In a parley the herald raises a hand and the company he holds stands easy. No dust, no motes.
- **Going home is a walk.** A company that leaves under terms turns and walks off in its ranks with its shields. Only the beaten run and throw things down.

## 11. Terrain and dressing

- The world is a slab with visible strata on its cut edges. The edge is part of the picture.
- Ground colour varies in broad patches (dry, grassy near water, trodden near buildings). Paths are paler and worn in by use.
- The river has a visible bed, darkens with depth, and ripples.
- Vegetation follows water: reeds on the bank, palms near it, scrub and bare ground further out.
- Dressing (jars, stalls, boats, fences, tufts, stones) clusters where people are and thins out away from them. Empty ground should still have something in it every few metres.

## 12. Interface

- **Papers on the city.** The city is the table and the screen. Every panel is a document laid over it, never a frame round it. Sheets keep a margin so the valley shows at their edges. The top bar is a row of separate slips, not a strip.
- **One form per kind of document.**
  - A **scroll** is parchment between turned rollers, wood or (for discoveries) bone. It is for anything that scrolls and is read: the side panel, chronicle, contest, report, discoveries, the war council, and the epoch banner, which unrolls once.
  - A **leaf** is one deckled sheet with a soft shadow, for a fixed card: the tidings card, the menu, the epochs panel, the goal, the way pane, the neighbour dossiers, the reading under each tarot card and the founding cards.
  - A **slip** is a small piece of lighter paper with square-cut corners, for what comes and goes: toasts, strip notes, the tip, tallies, top-bar chips.
  - Only seals, coins and pips are round.
- **Paper and ink.**
  - Paper is parchment with a faint grain, darkening at its deckled edge and where a scroll curls toward its rollers.
  - Text is sepia iron-gall ink at 4.5:1 or better on its paper, faint labels included, checked by [`tests/paper.test.ts`](../tests/paper.test.ts).
  - Rubrication in red ochre is decoration only (first letters, eyebrows, ◆ and ¶ marks, margin rules) and never colours a number or a sentence.
- **What may cover the city**: the founding screen (once, before there is a city), the discoveries screen, the war council and the tidings (read, not glanced at), the battle report, and the hand of cards while one is being answered. The hand, the tidings and the report lie on the table veil, a warm umber shade; the discoveries and the war council are large sheets with a wide soft shadow; the founding screen's veil is darker. Nothing is blurred, so the city is felt beneath.
- **The battlefield HUD is a charred tablet**: dark fired clay at 86% under a 1px gilt hairline, with no blur, light ink (its faint ink lifted so it holds over sand) and the pale side colours, small enough to keep the fight in view. The speed buttons sit pressed in when on, the scrubber's thumb is a wax drop, and focus there is gold. Nothing else is dark, apart from the backs of the cards.
- **The founding screen** is a dark table with a leaf for each heritage, carrying a flat picture of its skyline in its own colours under its own sky ([`src/game/ui/skylines.tsx`](../src/game/ui/skylines.tsx)), aged by the paper's grain but not recoloured, so the choice is made by eye before a word is read. Each leaf already wears its heritage's trim.
- **Each heritage dresses the same paper in its own trim**: a divider, the rules, the mark ink and the shape of the epoch seal. It changes no size.
  - Two Rivers: a cuneiform sign for the divider, bitumen rules, red ochre marks, and a clay bulla for the seal with a band of wedges rolled across it.
  - The Aegean: a running spiral in woad for the divider, woad rules, fresco-red marks (deepened to `#92301f`, because marks are text), and a lentoid sealstone for the seal.
  - A heritage is one block of tokens in [`src/game/paper.css`](../src/game/paper.css), keyed on `#ui[data-heritage="<id>"]` and on its founding card, `.found-<id>`: `--fleuron`, `--rubric`, `--trim-rule`, `--trim-rule-soft`, `--trim-band`, `--trim-band-h`, `--seal-shape` and `--seal-face`. A new heritage adds one block and no selector; its mark ink must pass the contrast test.
  - **From epoch II** the large sheets (side panel, chronicle, discoveries, war council and the contest's head) carry the heritage's frieze as a band under the top roller, over a double rubric rule. It fades in once, after the epoch banner.
- **Type.**
  - Display type is a classical serif in capitals or small capitals with wide tracking, inked and never gilt; a sheet title's first letter may be rubricated.
  - Prose on paper is a book serif at 13px or more.
  - The top bar and measured labels keep the plain sans so their widths never move.
  - Figures are always lining and tabular.
  - System fonts, unless an open-licence face has been approved and bundled.
- **Gilt and wax are for things you can press, and a pressable stands up off the paper.**
  - The commit in any choice is a gilt-leaf bar. Other buttons are ink-stamped tabs with an inner gilt line. Links are ink with a gilt underline. Small pressables (the epoch seal, count badges, the scrubber) are amber wax.
  - The numeral on the epoch seal is light (`--seal-mark`) with a dark wax shadow, because a numeral pressed in dark wax would not read.
  - A chosen or open thing sits pressed in with a gilt ring.
  - Nothing that cannot be pressed carries gilt, wax or a raised edge.
  - Gold is never a text colour on paper, and red wax is never a press, because red is for trouble.
  - Keyboard focus is a dark blue ring.
- Level is shown with pips: ink lozenges, hollow when empty, filled in rubric when earned.
- **A site lists what it takes in three groups:** at home here (full slips), can also stand here (compact rows, each saying what it gives on this ground and what it stands on), and cannot stand here (a name and its reason in the margin, muted, with no button).
- **A quarter is a banner, not a button.** Its chip in the top bar comes straight after the epoch seal, is a flat cloth banner, and carries no gilt and no raised edge. It shows the rank's whole name, or a ◆ alone when the bar has no room, never a name cut short.
- **Plots are drawn on the ground**: corner brackets joined by dashes, cream for empty ground, amber for a site waiting for a crew, gold for the selection. Ground that is not yet open is not drawn at all, so a new epoch visibly adds land.
- **Each good has one ink** (barley, timber brown, brick orange, lapis for favour), used for its icon and its bar and nowhere else, with a pale tint of it on the charred tablet. Amounts are in plain ink. Holds, trees, card kinds and sides have their own inks, never a good's.
- Numbers that are a problem are in vermilion-madder ink. A store that is full says so in gilt.
- **Odds are words.** A contest's chances are never shown as a number: no percentage, no count of trial battles, no figure of the city's set against a neighbour's. They are said in a short line in one of four inks, good (green), fair or even (ochre), poor (rust) and grim (oxblood), the same four on every screen (`src/game/odds.ts`). The words carry the meaning: to red-green colour-blind eyes good, fair and poor look alike. What is at stake (goods, favour, standing) may be in figures.
- **A contest is one choice and one outcome.**
  - The ways are stamped tabs, each ribboned in its hold's ink with its outlook in words. The one looked at is dealt below as a leaf with who goes and what a win and a loss would bring.
  - Sending shows a small dusk-toned slip at top left (what set out and whom it meets) and the city's own people leaving by the gate for about five seconds, the camera closed in so a man stands about 28 px tall, in the late light whatever the hour.
  - Nothing in the setting-out, the top bar or the streets says how the day went.
  - The outcome is one scroll: a parchment passage of three sentences, then one word stamped in a double-ruled box in its ink (green for a win, ochre for an even day, red for a loss), then two plain lines of what told for and against, then what changed hands.
- **Armies are indigo and madder**: your host in indigo ink and theirs in madder on paper, pale on the charred tablet (sections 4 and 10).
- **A card shows what bears on it, not how it will go.** Before an answer is chosen the card names the aspects it judges and the discoveries and buildings it asks after (ticked in ink when the city has them), and what each outcome would bring. It never shows the grade the city would get, a bar of marks, or the city's figure. The grade is told once the card is played.
- **The discoveries screen** is a large bone-rolled sheet.
  - Seven ruled columns, one per tree, each with its own ink (used for that tree's rules, ticks and rank pips and nowhere else); tiers run downward.
  - A discovery is a small slip: name, cost in knowledge, and two tags, a key if it opens a building and a ziggurat glyph if it adds a work to the city.
  - Its left edge says where it stands: tree ink if it can be begun, gilt if in hand, dashed gilt if lined up, tinted and ticked if known, faint if something is still needed.
  - Prerequisites are named on the slip and drawn as ink lines only for the discovery under the pointer.
- **Event cards are tarot cards**, and their face is the reference parchment for the whole interface.
  - The face is parchment with an inked double frame: the number in Roman numerals at the head, the suit in the two top corners, one picture in an arched window with rays behind the figure and a band of ground under it, and the name in capitals below with the kind in small letters under that.
  - Each kind has one colour for the sky and a darker ink of it for the suit marks and the reading's edge: sky blue for weather, gold for visitors, green for windfalls, red for troubles (and anything that looms, which also carries a red seal), violet for stories. A legend is printed on gold.
  - The suits are staves for visitors, coins for windfalls, swords for troubles, cups for stories, the moon for weather and a star for legends.
  - The back is lapis with a gold lattice and a sun. A hand is dealt face down and turned one card at a time.
  - Beneath the face lies a parchment leaf: two or three lines of story, then one ruled box per answer, always in the same order: the aspects it is judged on, the things it turns on as underlined terms (ticked if the city has them), what each grade would bring in plain amounts (green ink for gain, red for loss), the gilt button, the price. The box names what the answer asks for, never the grade the city would get.
  - In lists, a card is a thumbnail of the same parchment.
- **Emblems** are flat single-colour glyphs on a 48-unit square, printed in sepia ink like a woodcut: one shape you could name from across the room. No outlines, no gradients, no faces. Their cut-outs are holes showing the ground beneath (`--cut`), never a painted colour. Suit marks are the same on a 16-unit square ([`src/game/ui/emblems.tsx`](../src/game/ui/emblems.tsx)).
- **Textures are drawn, not downloaded.**
  - Grain, deckle, rollers, gilt and wax are static gradients and inline SVG.
  - No backdrop blur, no animated filter, no blend mode over a large area, nothing looping on a large area.
  - Every animation stops when the player asks for reduced motion (the list is in [`src/game/css/99-last.css`](../src/game/css/99-last.css)). The battle caption keeps its fade, which is not motion.
- Card text is in the voice of the city's own chronicle: past or present tense, concrete, no numbers and no dashes. The numbers go in the answer's box.
- Variables live in [`src/game/paper.css`](../src/game/paper.css) (the game interface: its tokens, the paper materials, the `.paper` scope that re-points them to ink on paper, and the heritage trim) and [`src/ui/theme.css`](../src/ui/theme.css) (faces and colours shared with the look-dev tools).

### Weather and events in the scene

A card that lasts shows in the valley, and fades in and out over a few seconds:

- **Rain**: thin slanting streaks over the whole slab and a cool cast. **Flood**: a second, browner sheet of water cut for the higher level, thin over the drowned banks. **Drought**: the river sinks a little and the light goes straw-coloured. **Dust**: a tan haze and big soft puffs driven up the valley from the east.
- **Locusts**: a dark, restless cloud of specks that drifts over the fields and never settles. **Fire**: soot, sparks and an orange glare from one house (nothing is damaged in the model: the card says what was lost).
- **Festival**: bright scraps of madder, saffron and indigo rising over the square, glowing after dark. **Visitors**: a caravan halted on the roadside outside the gate, with a striped shade, pack donkeys, a cart and a fire. **A new star**: one bright point low over the hills, with a tail.
- The cast is a tint and a haze in the final grade, so it reaches the sky too. Effects use the shared particle pool; rain is its own line mesh, moved in the shader.

**Legendary buildings** follow section 8 and are allowed two liberties: one accent the rest of the city does not have (lapis glaze and a gold star on the Star Tower, greenery spilling down every wall of the Hanging Garden), and a footprint that leaves the plot when the thing demands it (the Great Weir crosses the river, adding gates until it reaches the far bank).

## 13. Performance budget

Measured at 2048 × 1536 on an integrated Intel Arc GPU, with the GPU forced to finish each frame: about 17 ms per frame on the look-dev scene, 17.5 ms on the empty River Valley and 18.6 ms with every plot built to the top of epoch II.

- Target 60 fps on integrated graphics at the default view.
- One material for the whole kit. Static scenery is merged into as few meshes as possible.
- People are instanced: one draw call per body part, not per person. So is a battle: one draw call per kind of body part and piece of gear, however many soldiers; missiles, their shadows, carts and standards likewise.
- One shadow-casting light (the sun). Lamps do not cast shadows.
- The interface draws no blur and nothing that loops on a large area (section 12). With the side panel, a hand or a battle of twelve companies a side open, the paper costs the same per frame as the glass it replaced.

## 14. Checklist for a new asset

- [ ] Uses only palette colours and kit surfaces
- [ ] Front faces +z; interesting detail on the +z and +x faces
- [ ] Reads at city zoom and holds up at the closest zoom
- [ ] Accent colour is justified by wealth, faith or war
- [ ] Parts are declared in building order; reports a `core` box
- [ ] Deterministic for a given seed
- [ ] Has something that glows at night, if people live or work there
- [ ] Covered by the recipe tests in [`tests/kit.test.ts`](../tests/kit.test.ts), or for soldiers' gear by [`tests/warkit.test.ts`](../tests/warkit.test.ts)
