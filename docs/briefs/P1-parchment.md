# P1. The parchment interface: scrolls and leaves on the city table

**Status: approved by the owner on 2026-12-24 ("Approve as proposed").** The owner's questions were answered by taking the plan's own defaults:

- **Rulings (owner, 2026-12-24)**
  1. **Fonts.** System faces only: no webfont is bundled or downloaded. `--font-display` stays as it is, and the new `--font-body` uses the system book-serif stack. Bundling a webfont needs a fresh word from the owner.
  2. **The battlefield HUD** is the charred tablet: dark fired clay, light ink, no blur. It is the one dark surface.
  3. **Heritage trim: yes.** After wave 3 the owner answered "Add heritage trim". Wave 4 is built, and the Northern heritage will add its own `[data-heritage]` block.

Work happens on branch `parchment`, cut from `main` at `8ee1707`. Nothing is committed or pushed until the owner says so. Build chats share the project folder, and each edits only the files its wave lists.

The owner asked for an interface that looks rustic and ancient, like papers and scrolls laid on a page, instead of today's dark lapis glass panels with gold. This brief is the plan. Seven agents wrote it: three surveyed every surface in the interface, three designed a direction each, and one judged them and merged the result. The lead has reviewed it.

A throwaway prototype of the side panel, top bar, tidings card and goal note (an injected stylesheet, no source change) showed the look holds over the scene at 1280x800. The screenshots shown to the owner are `docs/briefs/P1/before-today.jpg` and `docs/briefs/P1/after-parchment.jpg`. The prototype stylesheet, `docs/briefs/P1/proto.css`, is a reference for wave 1's look: it is not code to copy, because it overrides with `!important` where the plan re-points tokens.

## The three directions, scored

Scores out of 10 on four criteria: rustic read / legibility over the scene and on small screens / build cost and performance risk (high = cheap and safe) / fit with the tarot and emblems.

Direction A, "Scrolls on a table": 9 / 7 / 6 / 9. Total 31. The winner.
- Rustic read 9: it is literally what the owner asked for. Scrolls on wooden rollers, deckled leaves, torn slips, wax, red-ochre initials. One form per kind of document makes it read as a system, not a skin.
- Legibility 7: every ink is checked at 4.5:1 or better, faint labels included. But a serif in the top bar and in fixed columns will overflow, and paper battle plates over sunlit sand separate at only 1.8:1.
- Cost 6: the most work of the three (splitting game.css, 9-slice rollers, a serif everywhere, many glyph swaps in TSX). Performance is fine: it removes all 18 blurs, and the border-image edge does not scroll and adds no layout width.
- Fit 9: it makes the tarot the reference, moves the tarot's own parchment values into shared tokens, splits kind colours into sky and ink, and turns emblem cut-outs into holes.

Direction B, "The scribe's materials by epoch": 8 / 8 / 5 / 8. Total 29.
- Rustic read 8: the most historically grounded (papyrus fibre, clay tablets, cylinder-seal bands, a lentoid seal). But tablets, pennants and papyrus together are three materials, and rollers only appear on frames that do not scroll.
- Legibility 8: keeps the sans for the bar and for figures, uses a dark charred tablet for the battle HUD, and adds a vitest that fails if any contrast pair drops below the floor.
- Cost 5: trim by epoch and heritage, data attributes, stubs for later ages and nine waves. The fibre gradients add background layers, and a border-image with the fill keyword would paint over the grain.
- Fit 8: the tarot is the reference and the loom becomes a real red seal. Its fibred papyrus differs from the smooth parchment of the tarot face.

Direction C, "Parchment with restraint": 6 / 8 / 8 / 8. Total 30.
- Rustic read 6: it reads as a parchment theme rather than scrolls. There are no rollers, only a torn top edge, and the sans stays in many places.
- Legibility 8: geometry is frozen, the top bar must show identical offsetWidth values before and after, the battle HUD is dark smoke, and every ink is checked. It loses a point because masked scrollers lose their outer shadow over bright ground.
- Cost 8: the cheapest. Re-pointing the existing tokens inside a paper scope flips hundreds of rules at once, and there are few waves. Masks on scroll containers are a small compositing risk.
- Fit 8: it reuses the parchment recipe from the tarot and the passage card, and edges each reading in the card kind's colour mixed with sepia.

The synthesis takes A's forms and materials and grafts on:
- from C: the cascade re-point of existing tokens, the frozen top-bar geometry with its offsetWidth check, and sans kept on measured chips;
- from B: the vitest contrast test, the battle HUD as a dark charred tablet, meter stops fed from the game constants, heritage trim, and the merged study/war chip and badge rules.

## The direction

**Synthesis: "Scrolls and leaves on the city table".** The base is Direction A.

The city stays the screen and is the table. Every interface surface is a document laid on it, and each kind of document has one form, so the form tells you what you are looking at.

**The three forms**
- **Scroll**: parchment between two turned wooden rollers, with deckled sides. It is for anything that scrolls and is read: the side panel, the chronicle, the contest sheet, the battle report and the epoch banner (which unrolls once). The discoveries sheet and the war council get the same rollers in bone and wood. Content passes under the rollers, and the paper darkens slightly as it curls toward each one.
- **Leaf**: one deckled sheet with a soft warm shadow. It is for fixed cards: tidings card, menu, epochs panel, goal, way pane, neighbour dossiers, the reading under each tarot card, and the founding cards.
- **Slip**: a small piece of lighter paper with square-cut corners, for things that come and go: toasts, Fortune strip notes, the hover tip, notices, cost tallies and top-bar chips.

**Ink and pressables**
- Text is iron-gall sepia ink. Display type is a classical serif in capitals and small capitals.
- Rubrication in red ochre is decoration only: initials, eyebrows, the ◆ and ¶ marks, margin rules. It never colours a number or a sentence, so red still means a problem.
- Gilt and amber wax are for things you can press.
- Lapis and gold leave the chrome. That fits STYLE 4, where they are earned in the city.

**Grafts from the other plans**
- **From C**: the main lever is a cascade trick. A `.paper` scope class re-points the existing token names (`--ink`, `--ink-soft`, `--ink-faint`, `--line`, `--line-soft`, `--good`, `--bad`, `--gold`, `--res-*`, `--cut`, and the new `--press-*`) to their ink-on-paper values. Hundreds of existing `var(--ink…)` rules, including the `!important` ones, then flip on their own. Only the dark-only literals need swapping by hand.
- **From C**: top-bar geometry is frozen. Padding, borders, font family and size stay the same, and the offsetWidth of every chip must be identical before and after.
- **From B**: the battlefield HUD is the one dark surface, a "charred tablet" (dark fired clay, light ink, no blur), so the fight stays visible. Pending owner question 2.
- **From B**: heritage trim is a late, optional wave (owner question 3):
  - Two Rivers gets wedge-mark dividers and a clay-bulla seal.
  - The Aegean gets a running-spiral band and a lentoid seal.
  - It is keyed by `data-heritage` on #ui, so the Northern heritage adds one block.
- **From B**: a vitest that fails if any contrast pair falls below the floor.
- **From B**: the meter stops are written from `ENEMY_AT` and `RESPECT_AT`.

**The city stays the screen**
- Every sheet keeps today's position, width and margins.
- The top bar has no strip. Each chip is its own slip.
- Full covers sit on a thin warm-umber "table shadow" with no blur. They are founding, discoveries, the hand, tidings, the war council and the report.
- All 18 backdrop-filter uses go. Opaque paper makes them pointless, and removing them frees GPU time over the WebGL canvas.

## Materials (drawn, never downloaded)

Everything is drawn in CSS, with gradients and inline SVG data URIs held as tokens in a new src/game/paper.css. There are no image files and nothing is downloaded.

1. **Paper ground (`--paper-bg`)**: at most four background layers, all static.
   - (a) `--grain`: a 160x160 SVG tile using `feTurbulence` (fractalNoise, baseFrequency .8, numOctaves 2, stitchTiles=stitch) and an `feColorMatrix` to sepia at no more than .06 alpha. It is a background-image only, so the browser rasterises it once and tiles it. It is never set as `filter:`, never blended and never animated.
   - (b) The mottle used today by the tarot and `.rd-story`, as two radials: `radial-gradient(120% 90% at 0 0, rgba(255,250,235,.35), transparent 55%)` and `radial-gradient(140% 120% at 100% 100%, rgba(110,80,30,.16), transparent 60%)`.
   - (c) `linear-gradient(var(--paper), var(--paper-deep))`.
   - Slips take only the flat `--slip` fill plus the grain. The grain alpha cap is what keeps faint text at 4.5:1 or better.

2. **Deckled edge (`--deckle`)**: a 9-slice SVG border-image with 24px slices, drawing a ragged edge in `--paper-edge`.
   - Rule: `border: 1px solid transparent; border-image: var(--deckle) 24 / 8px / 7px round; background-clip: padding-box`.
   - Do not use the `fill` keyword: it would paint over the grain.
   - The outset puts the edge outside the box, so it adds no layout width. Panel offsets and measured chips are untouched.
   - Borders do not scroll, so this works on elements that scroll themselves (`.panel`, `.report`, `.hand`, `.found`) with no TSX change. Direction C's mask and its lost box-shadow are not needed.

3. **Rollers (`--rollers-wood`, `--rollers-bone`)**: a second 9-slice SVG.
   - The top and bottom slices are a 14px rod. Wood is a vertical gradient `#3e2614 / #a7774a / #6b4527 / #3e2614`. Bone is `#8f7c58 / #efe3c8 / #c9b48a / #8f7c58`.
   - The corner slices are turned knob ends. The side slices are the deckle.
   - Settings: repeat `stretch round`, outset 10px top and bottom and 7px at the sides.
   - Where the frame does not scroll (`.tech`, `.war`, `.rd-contest`, `.banner`), use `::before`/`::after` rods instead, with `pointer-events: none`. They are easier to tune.
   - Curl shade: two 10px ink gradients at top and bottom as extra background layers, with the default `background-attachment: scroll`. They stay put while text scrolls under them.

4. **Shadows**, warm umber and box-shadow only:
   - `--shadow-leaf: 0 1px 0 rgba(43,34,24,.35), 0 10px 26px rgba(20,12,4,.45)`
   - `--shadow-slip: 0 1px 0 rgba(43,34,24,.3), 0 4px 10px rgba(20,12,4,.35)`
   - Over sunlit sand, paper is only 1.8:1 against the scene, so the shadow plus the deckle are what separate a sheet from it. Never put `clip-path` or `filter` on a surface that has a shadow.

5. **Rules**: all derived with `color-mix(in srgb, var(--ink) N%, transparent)`.
   - `--rule` 45% and `--rule-soft` 22%.
   - Section heads take a double ink rule, `border-top: 3px double var(--rule)`.
   - Side notes and marginalia take a 2px rubric left rule.
   - The fleuron rule is a tiny inline-SVG ❧ centred on a hairline, behind `h4.group`. It is SVG because system fonts may not have ❧.
   - `--tint` (ink 6%) and `--shade` (ink 12%) replace every `rgba(255,255,255,x)` and `rgba(0,0,0,x)` fill.
   - `--track` (ink 15%) is for empty bars and pips.

6. **Gilt leaf (primary press)**: the existing `linear-gradient(#e7c063, #c2912f)`, now named `--gilt-leaf`.
   - `inset 0 1px 0 rgba(255,244,210,.55)` gives the leaf sheen.
   - A hard ink under-edge: `0 2px 0 color-mix(in srgb, var(--ink) 40%, transparent)`.
   - `--gilt-edge` `#6b4e17` border.

7. **Amber wax** for discs and drops: `radial-gradient(circle at 35% 30%, var(--wax-hi), var(--wax) 45%, var(--wax-deep))`.
   - An uneven outline: `border-radius: 48% 52% 50% 47% / 51% 47% 53% 49%`.
   - An impression ring: `inset 0 0 0 3px rgba(0,0,0,.15), inset 0 0 0 4px rgba(255,255,255,.12)`.
   - The mark is impressed in `--wax-deep` with `text-shadow: 0 1px 0 var(--wax-hi)`.

8. **Ink-stamped tab** (ordinary button):
   - `--slip` fill, a 1px `--ink-soft` border, and an inner gilt line: `inset 0 0 0 2px var(--slip), inset 0 0 0 3px var(--gilt)`.
   - A hard 2px under-shadow.
   - Text in display small capitals.

9. **Hatching** for bars, meter zones and strength bars: `repeating-linear-gradient(45deg, c 0 2px, transparent 2px 4px)` inside a 1px ink trough.

10. **Table veil** for full covers: `radial-gradient(rgba(28,18,8,.30), rgba(28,18,8,.60))`, no blur. The founding screen goes to .80.

11. **Charred tablet** (battle HUD only):
    - `--char: rgba(36,26,18,.86)`, a 1px `rgba(201,150,47,.35)` gilt hairline, no blur.
    - It keeps the light `--ink` `#f0e6d2` (13.8:1) and today's pale side and goods colours.

12. **Cut-outs**: the 21 `#0e1424` cut-outs in emblems.tsx, plus icons.tsx:16, 52, 53 and War.tsx:75, become `className="cut"` with `.cut { fill: var(--cut, #0e1424) }` (and stroke where they are strokes).
    - Each scope sets `--cut` to its own ground: `--parch` on the tarot, `--paper` on sheets, `--slip` on slips.
    - They then read as holes in the woodcut, not blue-black blots.

13. **Founding skylines** stay in their own colours. One static `.found-art::after` per card adds the grain plus an 18% sepia radial, with `mix-blend-mode: multiply` confined to that small box.

14. **Tilt**: leaves and slips get a fixed ±0.3 to 0.8deg rotation by class or `nth-child`.
    - Never on `.tip`, whose transform JS writes.
    - Never on `.toasts`, the stack.
    - Never on `.node`, which TechTree measures.
    - Where a transform is animated (`.banner`, `deal`, `rd-deal`), the rotation goes inside the keyframes.

## Palette and contrast

All tokens live in src/game/paper.css. theme.css is not edited, because lookdev.html and gallery.html share it. Ratios below are WCAG, computed for this plan, in the order paper / slip / card / paper-deep.

**Grounds**
- `--paper` `#efe3c6`: sheets
- `--paper-deep` `#dcc89c`: gradient end and bands; no small text on it
- `--paper-edge` `#cdb684`: deckle
- `--slip` `#f6eedb`: slips, tabs, cards inside a sheet
- `--card` `#e9d9b2`: a pasted inner card that has to show against `--paper`
- `--paper-dusk` `#d8c69c`: the setting-out card only, ink text only
- `--parch` `#f0e4c8`, `--parch-deep` `#dbc89c`, `--sepia` `#2b2218`: promoted unchanged from `.tarot` and round.css

**Ink.** Inside `.paper`, the existing token names are re-pointed:
- `--ink` `#2b2218`: 12.3 / 13.5 / 11.2 / 9.5
- `--ink-soft` `#4a3c2b`: 8.4 / 9.2 / 7.6 / 6.5
- `--ink-faint` `#5c4c38`: 6.5 / 7.1 / 5.9 / 5.0. It replaces `#8d846f`, so faint labels still pass 4.5.
- `--line` and `--line-soft` become `--rule` (ink 45%) and `--rule-soft` (ink 22%).
- `--rubric` `#8f3c1c`: 5.8 / 6.4 / 5.3. Decoration only.

**Problems.** `--bad` `#9a2418` (vermilion-madder): 6.2 / 6.9 / 5.7 / 4.8. For numbers and reason lines that are a problem.

**Odds and outcomes.** One set replaces round.css `--win/--even/--poor/--lose`, host.css `.said.*` and the card grades g0/g1/g2.
- `--odds-good` `#36601f`: 5.8 / 6.4 / 5.3
- `--odds-fair` `#6c520a`: 5.8 / 6.4 / 5.3. It also serves as "even".
- `--odds-poor` `#8a410d`: 5.8 / 6.4 / 5.3
- `--odds-grim` `#7a1a12`: 8.3 / 9.2 / 7.6
- `--good` re-points to `--odds-good`.
- The paper-safe passage edges stay as decorative 8px edges: `#4f8a3f`, `#b4492f`, `#b08a2e`, `#7a7566`.

**Press family**
- `--gilt` `#b8892e` and `--gilt-hi` `#e2bd62`: fills, inner lines and sheen only. `--gilt` is 2.5:1 on paper, so it is never text and never the only sign of a state.
- `--gilt-edge` `#6b4e17`: the ring for selected and on states, and the gilt bar border.
- `--gilt-deep` `#735410`: 5.5 / 6.0 / 5.0. Text-capable. Used for "full" and for link underlines where 3:1 is needed.
- `--gilt-leaf`: `#e7c063` to `#c2912f`. Sepia text on it is 9.0 at the top and 5.5 at the bottom.
- `--wax-hi` `#c68f3a`, `--wax` `#9a6420`, `--wax-deep` `#5e3a10`.
- `--focus` `#1f3f7a`: 8.0 on paper and 6.2 on paper-deep. It is distinct from gilt, so focus never reads as hover.
- Inside `.paper`, `--gold` re-points to `--ink`. Wave 0a first moves every non-text gold use onto `--gilt`, so the re-point only changes text.

**Goods.** One ink each, for the icon and the bar only; 3:1 is needed. Inside `.paper` the `--res-*` tokens re-point to these, and amounts are always in `--ink`.
- food `#7a5c0e` (about 4.9)
- timber `#7a5226` (5.4)
- brick `#9a4a22` (4.9)
- favour `#3d5da8` (4.9)
- Knowledge is not a good and becomes `--ink-soft`.
- The pastel values stay for the charred tablet.

**Armies (STYLE 4 and 10)**
- On paper: `--ours-ink` `#2f4f8f` (6.2) and `--theirs-ink` `#9a2f22` (5.9). Board washes are these inks at 8-12%.
- The 3D soldiers and the charred HUD keep `#5f8fe0` / `#e0644c` and the pale `#a9c4f5` / `#f5b3a4`.

**Discovery trees.** Each is at least 5.6 on paper and 4.4 on paper-deep:
- agriculture `#525d14`
- craft `#7a4520`
- architecture `#6e5230`
- warfare `#8e2a20`
- trade `#25605a`
- faith `#34508f`
- statecraft `#5e3c7a`

**Round holds.** Their own inks, no longer borrowing the food and favour colours:
- arms `#7d2f1e` (7.2)
- awe `#5e3c7a` (6.9)
- terms `#55602a`

**Card kinds**
- `--kind` stays pastel, because it paints the tarot sky.
- A new `--kind-ink` is for edges, suits and the reading rule:
  - weather `#2f5e80`
  - visitor `#735410`
  - windfall `#3f6a28`
  - trouble `#9e2b1d`
  - story `#64468a`
  - legend: gilt

**Heritage accents** (founding cards and trim). Rules and bands only, never body text.
- Two Rivers: bitumen `#2b2622` and red ochre `#7a4a14`.
- Aegean: woad `#2f5e80` and fresco red `#b0402c`.

**Wood** `#3e2614`, `#6b4527`, `#a7774a`. **Bone** `#8f7c58`, `#c9b48a`, `#efe3c8`.

**Notes**
- Fair and poor share luminance and differ only in hue. The words carry the meaning, but check them in a colour-vision simulator in wave 5.
- The `.paper` scope also sets `color: var(--ink)` and `color-scheme: light`, so native scrollbars, the textarea and the range input stop being dark.

## Type

**System faces only; no approval needed for any of this.**

**Display**
- Keep `--font-display`: 'Palatino Linotype', 'Book Antiqua', Palatino, 'Iowan Old Style', Georgia, serif.
- Use it the way STYLE already asks: sheet titles in capitals with .08-.14em tracking. An h2 has an ochre `::first-letter` at 1.25em.
- Eyebrows go to 11.5px small capitals in rubric. Palatino Linotype has real small caps.
- Headings are ink, never gold.

**Prose on paper**
- A new `--font-body`: 'Iowan Old Style', 'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif.
- It covers panel paragraphs, story, passage, card text, blurbs, effects, ledger lines and toasts.
- At least 13px, with line-height 1.5-1.6.
- Sitka is dropped because it is too wide. Constantia is dropped because its figures are oldstyle by default.
- Each surface switches in its own wave.

**Figures**
- `font-variant-numeric: lining-nums tabular-nums` everywhere on paper. Georgia, the last fallback, has only oldstyle figures.

**Top bar and fixed columns**
- The top bar keeps today's family and size in wave 3, so the offsetWidth check holds. The epoch name is already set in display type.
- Fixed-column labels may move to the serif only in their owning wave, and only after re-measuring. These columns are rd-choose 268, rd-test 150, rd-row 104, host-brings 62, nb-aspect 52/96, nb-ear 52, war-body 262-340, tech-detail 296, plates 190/158 and coy 128. Text that overflows is tightened by about 0.5px, never cut.
- Monospace stays only in the save-code textarea.

**Bug fixes in wave 0a**
- game.css:1222 uses `var(--font-body)` before it is defined. It becomes the real token.
- game.css:2615 has `font: 600 11px/18px inherit`, which is invalid and dropped. It becomes `600 11px/18px var(--font-text)`.

**Webfonts (owner question 1)**
- **Cinzel** (Natanael Gama, SIL OFL 1.1) for display capitals.
- **Alegreya with Alegreya SC** (Huerta Tipográfica, SIL OFL 1.1) for body. It has true small capitals and lining tabular figures on every OS. **EB Garamond** (OFL 1.1) is the quieter alternative.
- They would be self-hosted woff2 under public/fonts with `@font-face` and `font-display: swap`, two weights each, about 150-250KB in all, with no new npm package.
- If approved, TechTree.tsx must re-measure its prerequisite lines on `document.fonts.ready`.
- Neither face goes on top-bar chips unless the ladder is re-tuned.

## Pressables

"Gold is for things you can press" becomes **"Gilt and wax are for things you can press, and a pressable stands up off the paper."** The code token `--press` keeps its meaning.

**The base button rule.** Wave 0a rewrites it so it reads only `--press-*` tokens:
- `--press-fill`, `--press-fill-hover`, `--press-edge`, `--press-foot`, `--press-text`, `--press-shadow`.
- The tokens start at today's lapis values. The `.paper` scope re-points them.
- The piecemeal resets keep working with no rewrite: `.pick`, `.close`, `.link`, `.host-tab`, `.stance`, `.coy`, `.post-here`, `button.rd-wayrow`.
- Surfaces not yet converted stay lapis.

**The press cue.** Every pressable has:
- a hard under-edge (`0 2px 0`, ink at 35-40%);
- gilt or wax on it somewhere;
- `cursor: pointer`.
Hover lifts it 1px and brightens the gilt. Active sinks it like a stamp (translateY 1px, no under-edge, `inset 0 1px 2px` shade); this is not done on `.node`, because the link SVG measures node rects. Nothing that cannot be pressed has an under-edge, gilt or wax.

**Variants**
1. **Primary (commit)**: the gilt-leaf bar. Sepia display small capitals, a `--gilt-edge` border, a leaf sheen and a hard under-edge, full width as now. Used for Meet them, Send, Discover, Muster, Go on, To the next dawn and the card answers.
   - Disabled: no gilt, a `--shade` fill, ink-faint text and a dashed `--rule-soft` border.
2. **Ordinary**: an ink-stamped tab. Slip fill, ink-soft border, inner gilt line, hard under-edge, display small capitals.
3. **Quiet and links**: ink-soft text with a 1.5px `--gilt-deep` underline at offset 3px. Hover turns the text to ink and the underline to 2px gilt.
4. **Danger** (Pull down, Disband): a stamped tab in `--bad` ink and border, with no gilt and no fill. Hover fills it with bad at 10%. Red stays "a loss", never "go".
5. **Disabled tab**: flat, a dashed ink-faint border, ink-faint text, no gilt and no shadow. This replaces opacity .45.
6. **Selected or on** (`.pick .on`, stances, battle speeds, host tabs, way rows, nodes, companies, foe rows): pressed in. Inset shade, a 2px `--gilt-edge` ring or underline (gilt alone is 2.5:1, below the 3:1 a state indicator needs), no lift. This adds the `.speeds button.on` rule that is missing today.
7. **Wax discs and drops** for chip-sized pressables:
   - the epoch coin becomes the city's amber seal with the numeral impressed;
   - the study and war badges become wax drops with the count;
   - the battle scrubber thumb becomes a wax drop.
8. **Close ×**: a small stamped slip with an inked saltire.

**Colour rules**
- Red wax is never a pressable. The red loom seal on the tarot stays, because it means trouble.
- Gilt is taken off every non-pressable: panel h2, the round chip, test and way headings, neighbour names, the report headline, renown, tech and war titles, the epoch name, the goal edge.
- There are two exceptions, both written into STYLE: a full store says "full" in `--gilt-deep`, and a legend is printed on gold.
- On the epoch ladder, the current epoch is a wax seal, past epochs are ink impressions and future ones dashed rings. None of them are pressable, so none get a shadow.
- **Focus** is a 2px `--focus` outline at offset 2px on paper, and gold on the charred tablet.

## Surface by surface

**Top bar** (wave 3; geometry frozen, so every chip's offsetWidth stays identical)
- There is no strip. The navy fade becomes an umber fade, rgba(30,20,10,.35) to 0, so slip shadows still read against a bright sky.
- **Chips**: opaque slips with a 1px `--rule-soft` border, the deckle via outset, and `--shadow-slip`.
- **Epoch chip**: a stamped tab carrying the amber seal with the numeral impressed. The eyebrow is rubric; the name is ink display caps. The 38px / 30px / hidden steps stay. Ready shows a gilt "READY" tag and a gilt ring pulse on that chip's box-shadow only.
- **Quarter chips**: flat `--card` cloth banners with no shadow and no gilt, a rubric ◆ and ink names. A swallowtail is drawn by an absolutely placed `::after` hanging below, so the width does not change.
- **Stores**: tallies. The glyph disc becomes an impressed `--shade` circle with the icon in the good's ink and the amount in ink. The bar is a hatched trough. The rate is in good or bad ink, and "full" is `--gilt-deep`.
  - Low: a `--bad` border with a pulsing ring on box-shadow. Background is no longer animated.
  - The crews `font-size: 0` / `attr(data-n)` trick is kept.
- **Study and war chips**: one merged `.store.press` rule (stamped tab) and one `.badge` (wax drop). The unrendered war badge is deleted.
- **Round chip**: ink display caps. ☀ and ☾ become inked SVGs at the same width. "Done" is in rubric.
- **Menu**: a rolled-scroll SVG at the same 44/36px width.

**Side panel**: a wood-rolled scroll via border-image. Width 340, the top and all margins are unchanged.
- h2: ink caps with an ochre initial. `h4.group`: small caps over the fleuron rule.
- Cards are `--slip` slips. `.card.legend` is a gilt-wash slip (gilt 18% in `--slip`) with a bone rule.
- Effect bullets are rubric lozenges; warn bullets are bad lozenges.
- `.effects.now` is a ruled box with a 2px rubric margin rule.
- `.damage` is a rubric-edged notice opening with ¶. Closed rows and the quarter section are ruled-margin notes.
- Pips are ink lozenges, hollow when empty and filled in rubric when earned.
- Cost chips are 2px tally tags with tabular figures. Short ones are bad ink with a wavy underline.
- Barter `.pick` is a row of stamps with the chosen one pressed in. Demolish is a quiet tab, then a danger tab.

**Menu and epochs**: leaves.
- The save textarea is a ruled `--slip` with `color-scheme: light`. Key caps are small ink-bordered boxes.
- Gate checks ✓ and ○ become inked SVG tick and ring.
- The ladder becomes a row of seals.

**Overlays**
- Goal: a leaf pinned bottom-left with an ink pin dot. Its edge is ink, not gold. Done gets a good-ink tick.
- Toasts: slips with alternating ±0.6deg rotation per toast (never on the stack). The left rule is good or bad ink.
- Tip: a plain slip with no CSS transform.
- Hint: unchanged bare text, or a tiny slip.
- Banner: an unrolling scroll. `::before`/`::after` rods, and the keyframes animate `clip-path: inset()` from the centre out once in about .6s, with the rotation inside the keyframes. The h1 is ink caps with a rubric initial and no glow.

**Round** (round.css plus Round.tsx)
- `--parch` and `--sepia` alias the paper tokens. `--win`, `--even`, `--poor` and `--lose` alias the odds inks. `.rd-chip.ink` becomes the default and the dark chip is deleted.
- Tidings card: a leaf. Its 3px left edge becomes a 4px tone-ink margin rule. Aspect pills become underlined small-caps terms. Meet them is the gilt bar. right 364 and top 74 are untouched.
- Tidings sheet: table veil. The close × becomes a stamped saltire. The `.rd-scroll` backdrop click target is untouched, and every decoration is `pointer-events: none`.
- Who panel: a leaf with the name in ink caps and tier tags as small stamps.
  - The meter is a ruled trough with hatched bad / neutral / good zones.
  - Its stops become `--enemy-at` and `--respect-at`, written as inline custom properties from `ENEMY_AT` and `RESPECT_AT` in Round.tsx, so they cannot drift.
- Story: unchanged; it is the template. Its prose moves to the serif.
- Notices (`.rd-later`) are pinned slips. Tests are a ruled ledger with aspect names in ink caps and "against" in rubric small caps.
- Ways: stamped tabs with a 3px hold-ink ribbon. The chosen one is pressed in with a gilt-edge ring; shut ways are dashed. Under 1020px they wrap as tabs.
- Way pane: a leaf that keeps `rd-deal` -1deg. Outlook is a ruled box in the tone ink with its line in the odds ink. Need pills are dashed boxes that ink in with a tick when met. Send is the gilt bar.
- Contest sheet: a scroll with rods on the frame. The footer sits on a `--paper-deep` band above the bottom rod (fix the duplicated radius). Watch is a tab; Next dawn is gilt.
- Setting-out: a small `--paper-dusk` slip with ink only and no tone colour.
- Verdict: a stamp. Display caps inside a double-rule box in its tone ink, rotated -2deg.
- Ledger: ruled lines that keep the `--i` stagger. Renown becomes an ink star.

**Discoveries**: a bone-rolled sheet with rods on `.tech`. The 12px margins stay.
- Trees are columns separated by ink rules, each name in its tree ink over a 2px rule. Tier labels are rubric small caps.
- Nodes are `--slip` slips with ink names (`#fff` goes) and no hover transform. The left edge carries the state:
  - tree ink: can be begun
  - gilt-edge: in hand
  - dashed gilt-edge: lined up
  - a tree wash at 10% plus a tick: known
  - ink-faint dashed: something still needed
  - Selected: pressed in, gilt-edge ring.
- Links: "needs" in solid ink-soft, "leads to" in dashed ink-faint.
- The queue is a numbered list with rubric ordinals. Mastery is a dashed ruled row that becomes the gilt bar when open. The detail column is a ruled-margin slip.

**Fortune**
- The strip is slips with a kind-ink rule. The mini backs stay lapis.
- The hand sits on the table veil.
- Each reading under a tarot becomes a parchment leaf with a kind-ink rule.
  - Answers are ruled boxes. Factor pills are underlined terms that take a good-ink tick.
  - Grades are in the odds inks, effects in good or bad ink, and the answer is the gilt bar.
  - Its deckle is an `::before` strip, never a mask, filter or opacity on `.fcard`, `.hand-cards` or `.tarot` ancestors, which would flatten the 3D turn.
- The tarot face and back are unchanged, apart from `--cut: var(--parch)`. The `.tarot-back` re-scopes `--ink` to light.
- The card report is a passage with the grade stamped.
- The chronicle is a wood-rolled scroll. Its thumbnails read the shared parch tokens.

**Founding**
- A dark umber table (veil .80). The "EPOCH" title is ink caps on a short unrolled banner with no glow.
- Heritage cards are deckled leaves. The skyline is aged by the multiply overlay; the accent becomes the heritage ink; the facts are a ruled list. The hover lift and tilt are one transform.

**War council**: a wood-rolled sheet, sharing one `.sheet` rule with `.tech`.
- Tabs are bookmark ribbons, the active one pressed in with a gilt-edge underline.
- Facts are ledger figures; short ones are bad ink. Unit cards are slips with the glyph in ink in an impressed ring. The host warning is a rubric-ruled note.
- Board: a campaign plan. Our band is an indigo wash and theirs a madder wash, sectors are `--shade` wells, post-here is a dashed gilt-edge slot. Companies are slips with a side-ink left edge; picked ones get a gilt-edge ring. Stance is three stamped tabs.
- Neighbour cards: dossier leaves with a tier-ink top rule and the name in ink caps. "Today" is a rubric stamp. The track is a ruled scale and strength is hatched madder. `.said` uses the odds inks. Re-measure 52/96.

**Battle**
- Field top, plates, transport bar: the charred tablet (pending question 2).
  - Plates: a gilt hairline, no blur, the pale side colours.
  - Speed buttons get `.on` pressed in with a gilt ring.
  - The range input gets a ruled groove and a wax-drop thumb (`::-webkit-slider-*`, `::-moz-range-*`).
- Caption: paper-coloured display caps with an umber shadow.
- Report: a paper despatch scroll over the veil, with rods via border-image.
  - The headline is ink caps (bad ink when lost).
  - The graph sits in a ruled `--shade` well with an ink axis, indigo and madder lines, and rubric dashed phase marks.
  - Roll tables are ruled ledgers.

## Waves

Work on a new branch, `parchment`, cut from main, and merge only after wave 5.

Rules for every wave:
- Paper values apply only under `.paper`, so every wave can land on its own while unconverted surfaces keep the dark look.
- Each builder edits only the files listed for its wave.
- Every wave ends with `npm test` (843 tests at present) plus tsc, a vite build, and screenshots on 127.0.0.1:5174 at 1920 / 1800 / 1280 / 1140 / 960 / 800px. Drive the game through window.epoch and step frames by hand, because the pane is hidden.
- Each wave also spot-checks frame time against the 17-18.6ms baseline. The budget is no worse than about +0.5ms.

**Wave 0a: groundwork, no visible change.** One builder.
- Files: src/game/game.css, new src/game/css/*.css, new src/game/paper.css.
- Steps:
  1. Split game.css at its section markers into 01-base, 02-topbar, 03-panels, 04-overlays, 05-topbar-media, 06-tech, 07-fortune, 08-founding, 09-war, 10-battle and 99-last. game.css becomes ordered `@import`s with paper.css first, and the 800px block stays last.
  2. Move both `:root` blocks into paper.css.
  3. Add the role and press tokens at today's values: `--press-*`, `--gilt*`, `--tint`, `--shade`, `--track`, `--rule*`, `--cut`, `--topbar-h`, `--font-body`, `--shadow-*`.
  4. Move every non-text `var(--gold)` and `var(--gold-dim)` onto `--gilt`. Swap the white, black and lapis alpha literals onto tokens or `color-mix`.
  5. Put the sheet tops on `calc(var(--topbar-h) + n)`.
  6. Rewrite the `button` rule to read only the press tokens.
  7. Merge `.store.study` and `.store.war-chip`, and the two `.badge` rules.
  8. Remove the `!important` on `.reason`, `.note`, `.later`, `.state.known`, `.keys` and `.unit-card .reason`, using specificity instead.
  9. Fix the two badge font bugs.
- Check:
  - Concatenating the split files reproduces game.css (diff).
  - Screenshots are pixel-identical apart from the two badges.
  - lookdev and gallery are unchanged.
  - A grep of `var(--gold)` shows only `color:` uses.

**Wave 0b and 0c, in parallel after 0a.**
- 0b. Files: src/game/ui/round.css, src/game/ui/host.css, src/game/ui/Round.tsx.
  - Swap literals onto tokens; unify the odds tones; add the hold tokens.
  - Write `--enemy-at` and `--respect-at` from `ENEMY_AT` and `RESPECT_AT`.
  - Drop the dead reduced-motion names (`.rd-stamp`, `.rd-pop`, `.rd-pip`) and fix the `.rd-cscroll` comment.
- 0c. Files: src/game/ui/emblems.tsx, src/game/ui/icons.tsx, src/game/ui/War.tsx (line 75 only), src/game/ui/Hud.tsx (one useEffect setting `data-heritage` and `data-epoch` on #ui).
  - Change the cut-outs to `className="cut"`.
- Check: no visual change apart from the intended odds-tone unification.

**Wave 1: materials, the `.paper` scope and the press language, proven on the side panel.** One builder.
- Files: src/game/paper.css, css/01-base.css, css/03-panels.css (the panel, card, effects, chips, pips and notes part only), src/game/ui/parts.tsx, src/game/ui/SidePanel.tsx (add `paper`), new src/game/ui/paper.test.ts.
- Steps:
  1. Add the `.paper` block: the re-pointed tokens, `color: var(--ink)`, `color-scheme: light`.
  2. Add the material tokens: `--grain`, `--deckle`, `--rollers-wood` and `--rollers-bone`, gilt leaf, wax, stamp, hatch, veil, fleuron and char.
  3. Restyle the button variants under `.paper`.
  4. Convert the side panel to a scroll.
  5. paper.test.ts reads paper.css, parses the hex values, and asserts every listed text pair is at least 4.5:1 and every icon, bar and rule pair at least 3:1.
- Check:
  - Every side-panel state: home card, away row, closed row, quarter, damage, barter, demolish.
  - The panel scrolls while the rollers and deckle stay put.
  - The top roller clears the bar.
  - Frame time against today.

**Wave 2: six parallel builders on disjoint files.**
- 2A, Hud panels and overlays. Files: src/game/ui/Hud.tsx (Menu, EpochPanel, Goal, Toasts, Banner, Tip, Hint only), css/03-panels.css (the menu, epochs and chronicle-panel part), css/04-overlays.css.
- 2B, Round. Files: src/game/ui/round.css, src/game/ui/Round.tsx.
- 2C, Discoveries. Files: css/06-tech.css (not the study-chip block or its media), src/game/ui/TechTree.tsx (adds a re-measure on `document.fonts.ready`).
- 2D, Fortune, chronicle and founding. Files: css/07-fortune.css, css/08-founding.css, src/game/ui/Fortune.tsx, src/game/ui/Founding.tsx. Not skylines.tsx.
- 2E, War council. Files: css/09-war.css (not the war-chip block), src/game/ui/host.css (not line 11), src/game/ui/War.tsx.
- 2F, Battle and report. Files: css/10-battle.css, src/game/ui/Battle.tsx. Includes the frame-time measurement with 12 or more plates per side.
- Each builder checks its own screens, contrast and frame time. 2D also confirms the 3D card turn is intact.

**Wave 3: top bar, serial after wave 2.** One builder.
- Files: css/02-topbar.css, css/05-topbar-media.css, css/99-last.css, the chip blocks in css/06-tech.css and css/09-war.css, host.css:11, src/game/ui/Hud.tsx (TopBar and Quarters), src/game/ui/icons.tsx (scroll, sun and moon glyphs).
- Check:
  - Dump the offsetWidth of every chip and of the spacer before and after, at every rung of the ladder; they must be identical.
  - Test with 1, 3 and 5 quarters: they collapse at the same widths as before.
  - Panels clear the bar.

**Wave 4: heritage trim (only if question 3 says yes).** One builder.
- Files: src/game/paper.css (`[data-heritage]` blocks), css/08-founding.css (cards preview their own trim).
- Two Rivers: a wedge-mark divider tile, rules in bitumen and ochre, a clay-bulla shape for the seal.
- Aegean: a running-spiral band and a lentoid seal.
- Optionally an epoch II upgrade: a double rule plus a head band on the large sheets, timed to the epoch banner.
- Check: a city of each heritage, then advance from epoch I to II.

**Wave 5: motion, audit and docs.** Serial.
- Files: css/99-last.css, the reduced-motion blocks in each section file and in round.css, docs/STYLE.md.
- Steps:
  - Add the unroll, seal pulse and slip-deal animations to the `prefers-reduced-motion` lists.
  - Delete `--glass` and `--glass-strong` once nothing uses them.
  - Run a colour-vision simulator pass on the odds words and the board.
  - Do a full playthrough: found, build, a contest, a hand, discoveries, war, battle, report.
  - Replace STYLE §12.

**Wave 6: owner review, then merge `parchment` to main.**

## Risks

1. **Top-bar ladder.** Hud.tsx `chipsMini` and `Quarters` measure `offsetWidth`, and five breakpoints plus the 1540px budget are tuned to today's chips.
   - Mitigation: the family, size, padding and border all stay the same. The deckle uses border-image-outset and the swallowtail is an absolutely placed `::after`.
   - Wave 3 passes only if the width dump is identical.
2. **The roller outset at the top** (10px at top 74px) may touch the bottom of the top bar. Allow 4-6px in `--topbar-h`, and check at the 60 and 100px tops.
3. **Cascade order after the split.** The `@import`s must keep the original rule order.
   - round.css and host.css are imported from JS, so their order can differ between dev and build.
   - Paper overrides must win on specificity, never on order. Verify with a vite build.
4. **Scope gaps.** Dark surfaces nested inside `.paper` inherit dark ink on a dark fill. Known cases: `.tarot-back`, the mini fanned backs, and anything charred. Each must re-scope `--ink` to light.
   - Mitigation: each wave greps its section for leftover white-alpha, black-alpha and lapis-alpha literals and lists any it keeps on purpose.
5. **Brightness over the scene.**
   - Cream against sunlit sand is only 1.8:1, so the deckle plus the umber shadow must do the separating.
   - The setting-out card in late light uses `--paper-dusk`, and the battle HUD stays charred.
   - The owner should review at noon, dusk and night on both heritages.
6. **The 3D tarot turn.** Any filter, mask, overflow or opacity on `.fcard`, `.hand`, `.hand-cards` or `.tarot` ancestors flattens `preserve-3d`.
7. **Performance.**
   - The grain must be a static tiled data URI and nothing else: no `filter:`, no `backdrop-filter`, no animated `clip-path` except the one-off banner, no `mix-blend-mode` beyond the two small founding boxes.
   - At most four background layers per sheet.
   - Removing the 18 blurs should give headroom. Measure in waves 1, 2 and 5.
8. **Serif width.** Prose grows taller. The hand may need to scroll at 768px high. The fixed columns listed under type are re-measured in their owning waves.
9. **Measured SVG links.** TechTree's prerequisite lines (TechTree.tsx:419-477) misalign if node size changes after mount, for example from a font swap or a hover transform. Use no size transitions on nodes and re-measure on `fonts.ready`.
10. **Reds.** Rubric (decoration), `--bad` (problems), theirs madder, the trouble kind and the loom seal are all reds.
    - Rubric never touches a number or a sentence.
    - The press family is amber and gilt only.
11. **Similar hues.**
    - Fair and poor odds share luminance.
    - Brick ink and poor odds are close in hue.
    - The ours ink sits near favour lapis.
    - The context and the words carry the meaning, but check them in a colour-vision simulator.
12. **Click targets.**
    - Rods, strips and grain overlays must be `pointer-events: none`.
    - The `.rd-scroll` backdrop click-to-close needs `e.target === currentTarget` to keep working.
13. **Mixed looks mid-branch.** Until wave 5, paper and glass sit side by side. That is acceptable on the branch, never on main.
14. **The covering rule.** Tidings and the war council already cover the city, against today's STYLE. The new §12 names them explicitly instead of pretending they do not.
15. **Cut-out halos.** An emblem on a ground of another tone shows a halo if `--cut` is wrong, so each scope sets `--cut` to its own ground.

## Questions for the owner

1. Should two open-licence webfonts be bundled? The pair would be Cinzel (SIL OFL 1.1) for display capitals and Alegreya with Alegreya SC (SIL OFL 1.1) for body, or EB Garamond (OFL 1.1) as the quieter body choice. They would be self-hosted woff2 under public/fonts, about 150-250 KB in all, with no npm package. Without them the plan uses system Palatino Linotype / Iowan Old Style, which look different on Windows and macOS.
2. The battlefield HUD (plates, balance bar, transport bar) sits over bright sand and a moving fight. Should it stay the one dark surface, a 'charred tablet' with light ink and no blur (the plan's default, which is easier to read over the scene), or become small paper slips like the rest of the interface (more consistent, but paper is only 1.8:1 against sunlit sand)?
3. Should the trim follow the heritage now, in an optional wave 4? Two Rivers would get wedge-mark dividers and a clay-bulla seal, the Aegean running spirals and a lentoid seal, and an epoch II upgrade would add a double rule and head band. Northern would then need its own trim block. The alternative is one shared ancient trim for every city until the Northern heritage is done.

## Lead's notes

- The standing rulings hold unchanged: odds are words; a card names what bears on it, never how it will go; nothing shows a chance to win.
- STYLE.md today contradicts itself. Line 216 says a card never shows "the grade the city would get" before it is played. Line 218 lists "the grade and a gauge" in each answer box. Wave 5 reconciles them, in favour of line 216: the box names the marks the answer asks for, never the city's own grade.
- Every builder works from this brief as a subchat on the `parchment` branch, editing only the files listed for its wave. The lead reviews every wave in the browser before the next starts.

## Lead's look after wave 0a (passed)

I checked it again myself: tsc is clean, 843 tests pass, and the build succeeds. The builder showed three things: the split concatenates back to the old `game.css` byte for byte, computed styles are identical except the study badge in every listed state at eight widths, and the lookdev and gallery bundles hash the same as before.

**For wave 1 (important).** A custom property whose value is `var(--x)` is resolved where it is declared and then inherited as a finished value. So re-pointing `--line` or `--ink` under `.paper` does **not** move tokens that `:root` built from them. The `.paper` block must therefore declare again every derived token in `paper.css`, including:
- `--rule`, `--rule-soft`
- `--press-edge`, `--press-edge-hover`, `--press-text`, `--press-focus`
- `--font-body`
- anything else written as `var(...)` there.

The same holds for `--tree`, `--kind` and `--accent`, which now read `--gilt`. Wave 2C (trees) and 2D (card kinds) re-point those in their own scopes.

**Names 0a added beyond the brief, for later waves to use:**
- `--wash` and `--murk`: the bases of every light and dark translucent fill, via `color-mix`. Under `.paper` they become ink and umber.
- `--lapis-cover`, `--lapis-night`, `--lapis-veil`, `--lapis-sheet`, `--lapis-raised` and `--lapis-pit`.
- `--gilt-lo`, `--gilt-leaf-hi`, `--press-edge-hover` and `--press-focus`.

**Other changes 0a made:**
- `--topbar-h` is 74px, and 100px once the bar wraps. Sheets whose old tops did not follow the bar use per-breakpoint `calc(var(--topbar-h) - n)`.
- The doubled-class specificity (`.reason.reason` and so on) is now (0,2,0). Paper overrides of those rules need more than that.
- The war badge rule was deleted because nothing renders it, and so was the dead `.option .reason`.

## Lead's look after waves 0b and 0c (passed)

On the two together: tsc is clean, 843 tests pass, and the build succeeds.

**Wave 0b**
- Added `--odds-*`, `--hold-*`, `--parch`, `--parch-deep` and `--sepia` to paper.css.
- The only visible change is on the neighbour cards: `.said.fair` (`#d4a53c` became `#e7c063`) and `.said.poor` (`#f0a36a` became `#f2a96b`).
- The meter's stops follow `ENEMY_AT` and `RESPECT_AT` through `--enemy-at` and `--respect-at`.
- 07-fortune.css still repeats `--parch`, `--parch-deep` and `--sepia` on `.tarot`, which wave 2D removes.
- `.host-warn` text reads `--gilt-hi`, which wave 2E moves off gilt.

**Wave 0c**
- Converted 25 cut-outs: `.cut` for fills and `.cut-stroke` for strokes, both in 01-base.css. They keep the attribute as a fallback, and nothing is rasterised.
- `#ui` carries `data-heritage` (`two-rivers` or `aegean`) and `data-epoch` (1-based).

**Correction to wave 1.** The contrast test goes in `tests/paper.test.ts`, not `src/game/ui/`, because vitest only collects `tests/**/*.test.ts`.

## Lead's look after wave 1 (passed)

On my own run, tsc is clean and 923 tests pass (843 + 80 contrast pairs). No new `!important` was added, and the screenshots in `docs/briefs/P1/wave1/` match the approved mock.

Frame time is **not yet measured**: the pane was hidden for both the builder and the lead. It is carried to wave 5, which must measure with the pane on screen.

The builder's hand-over is "How to put a surface on paper" and "Traps", reproduced below. Every wave-2 builder follows it.

**Putting a surface on paper**
1. Add the class `paper` to the surface's root element.
2. Ground: `background: var(--paper-bg)` for a leaf, or `var(--scroll-bg)` for a scroll. Always add `background-clip: padding-box`.
3. Edge:
   - A leaf takes `border: 1px solid transparent; border-image: var(--deckle) 24 / 8px / 7px round;`.
   - A scroll takes `border-style: solid; border-color: transparent; border-width: 8px 1px; border-image: var(--rollers-wood) var(--rollers-fit);` and takes **7px off its top and bottom padding**. An absolutely placed child then moves down 7px, so set its `top` 7px less (see `.panel.side.paper > button.close`).
   - The discoveries sheet uses `--rollers-bone`.
4. Set `backdrop-filter: none` (and `-webkit-`), `border-radius: 0` and `box-shadow: var(--shadow-leaf)`.

**Traps**
- `.paper button` (0,1,1) sets display small caps, and `.paper button:hover:not(:disabled)` (0,3,1) lifts it 1px.
  - A reset that must stay plain needs its own `.paper button.x` rule.
  - Not yet handled: `.host-tab`, `.stance`, `.coy`, `.post-here`, `button.rd-wayrow`, `.node` (it must never lift: TechTree measures its rects), `.speeds button` and `.perk`.
- A later `.x button.on` rule (0,2,1) beats `.paper button.on` on order. Repeat the pressed-in rules under `.paper .x button.on`.
- Generic primitives apply on every paper surface: `.paper .card` (it tilts; reset `transform` where a card is measured or animated), `.paper .effects`, `.paper .chip`, `.paper .pips`, `.paper .reason.reason`, `.paper .note.note` and `.paper .eyebrow`.
- `.paper.panel p` is (0,2,1), so a (0,2,0) text rule inside a paper panel needs (0,3,0).
- Never `element.remove()` a React node in the browser: the HUD unmounts until a reload.
- Names added: see the wave-1 report, or read `paper.css` itself.

## Rules for wave 2 (all six builders)

**What you own**
- Each builder edits **only** its listed files.
- **Off limits in wave 2:** `src/game/paper.css`, `src/game/css/01-base.css`, the side-panel part of `03-panels.css`, `tests/paper.test.ts`, `SidePanel.tsx`, and every file another builder owns.
- **A surface's own inks** (tree inks, kind inks, hold inks, army inks, the dusk slip and so on) are declared as tokens **in your own CSS file**, inside your surface's scope (for example `.paper.tech { --tree-craft: #7a4520; }`). Use the hex values from "Palette and contrast". List each ink, its hex, the grounds it sits on and its floor (4.5 for text, 3 for icons and rules) in your report. The lead moves them into `paper.css` and the contrast test after the wave.
- **Your own buttons** (those listed as not yet handled) are restyled in your own CSS file with `.paper .x` rules.

**Browser.** Six chats edit CSS at once, and the dev server on 5174 reloads the page on every edit, so:
- Do your edits.
- Then build a snapshot: `npx vite build --outDir <your scratchpad>/snap --emptyOutDir`.
- Serve it on your own port in the background: `npx vite preview --outDir <your scratchpad>/snap --port <port> --strictPort --host 127.0.0.1`.
- Navigate the browser pane to `http://127.0.0.1:<port>/`.
- Rebuild the snapshot after each round of fixes. Stop your preview server when you are done.
- Ports: 2A 5181, 2B 5182, 2C 5183, 2D 5184, 2E 5185, 2F 5186.
- Never use localhost:5173, which holds the owner's save. Set `game.save = () => false` after every `newCity` or `importCode`.

**Checks.** tsc, vitest and the build are run as before.
- If they fail in a file you do not own, say so and do not fix it.
- Screenshots go in `docs/briefs/P1/wave2/<letter>-<state>-<width>.jpg`. Take each main state at 1280, and the narrowest layout at 800.

**Every builder also confirms:**
- nothing outside its surface changed;
- every pressable looks pressable and nothing else does;
- odds stay words;
- no `backdrop-filter`, `filter:` or large `mix-blend-mode` is added;
- every animation keeps a reduced-motion fallback.

## Lead's look after wave 2 (passed)

**Checks.** All six builders reported. The screenshots are in `docs/briefs/P1/wave2/`, prefixed `a-` to `F-`. On a quiet machine, tsc is clean, all 1000 tests pass, and the build succeeds. Earlier timeouts in battle, map, army and contest were load from the shared runs; each file passed alone.

**Surface inks moved into paper.css.** The lead moved each surface's inks into a second `:root` block in paper.css: trees, card kinds, armies, heritage accents and the seal mark. The hold inks are now re-pointed in the `.paper` block. The surfaces now read these tokens, and `tests/paper.test.ts` checks every one of them (157 pairs). I checked in the browser that every moved token resolves to the same hex as before.

**Builder choices the lead accepts:**
- 2A put the seal numeral in light `--seal-mark` with a wax-deep shadow; impressed wax-deep would have been about 2:1. The hint stays bare text. Each toast's tilt follows its id.
- 2C fixed the link overlay, which did not draw on first open.
- 2E kept 12px side margins at 800px, because the rod knobs would clip at 6px. Company names wrap.
- 2F lifted the tablet's `--ink-faint` to `#b0a58c`, because it failed over sand.

**Still open:**
- Frame time has not been measured on any surface; wave 5 must do it with the pane on screen.
- The Firefox range-thumb rules are not yet seen.
- 2E asks wave 3 to look at 99-last.css's 6px margin on `.tech, .war`.
- 2A notes that the reduced-motion list in 05-topbar-media.css does not reach pseudo-elements.

## Lead's look after wave 3 (passed)

**Checks.** On my own run, tsc is clean, all 1000 tests pass, and the build succeeds.

**Geometry.** `docs/briefs/P1/wave3/geometry-after.txt` reports 66 of 66 rows identical to `geometry-before.txt`, across 11 widths, 2 city states and 1, 3 and 5 quarters. The rows cover width, height and offsets, and the quarters fold to ◆ at the same widths as before. Above 1800px the tech and war sheets now sit 4px lower, because their rods already reached into the stores there before this wave.

**Cleanup.** The lead cleared the builder's test save and its scratch keys on 127.0.0.1:5174.

**Left for wave 5:**
- The base `.panel` rule still has `backdrop-filter: blur(12px)` and the `--glass-strong` ground. Every `.panel` is `.paper` now, so delete them, along with `--glass` and `--glass-strong` once nothing reads them.
- Measure frame time with the pane on screen.
- The Firefox range-thumb rules have never been seen.
- The reduced-motion list in 99-last.css names `.rd-hint`, the hand pill's wait state, `.rd-way` and `.rd-contest`, but the builder did not open those states. Check them.

## Lead's look after wave 4 (passed)

On my own run tsc is clean, 1010 tests pass (10 new contrast pairs), and the build succeeds. I checked the screenshots in `docs/briefs/P1/wave4/`.

**What wave 4 built**
- A heritage is one block of tokens, keyed `#ui[data-heritage="<id>"], .found-<id>`. The block sets `--fleuron`, `--rubric`, `--trim-rule`, `--trim-rule-soft`, `--trim-band`, `--trim-band-h`, `--seal-shape` and `--seal-face`. It is documented at the head of the section.
- The Aegean mark ink is `--her-aegean-mark` `#92301f`, because `#b0402c` fails on a scroll's foot.
- From epoch II, the large sheets gain a head band and a double rule.
- Epoch II was reached by meeting the gate in state, then calling the real `game.advanceEpoch()`.

**Left for wave 5**
- A few hairlines are written as literal ink `rgba(43,34,24,…)` and three `var(--line)` uses remain. They ignore the trim; move them onto `--rule` / `--rule-soft` where they are rules.
- Reduced motion for the epoch II fade has not been checked in the browser.

## Lead's look after wave 5 (passed; the stage is built)

On my own run tsc is clean, 1010 tests pass, and the build succeeds. The built game stylesheet has no `backdrop-filter`; it had 44 before. Only the look-dev page keeps its own blur.

**What wave 5 measured**
- **Frame time** (`wave5/frame-time.txt`): headless Chrome with the frame cap off, three alternating pairs against `main`. The means are level or better: side panel 9.52 → 9.45 ms, hand 9.61 → 9.33, battle with 12 a side 9.34 → 9.44. That is within the +0.5 ms budget. The battle's p95 is about 0.6 ms higher, inside its own run-to-run swing.
- **Reduced motion** (`wave5/reduced-motion.txt`): all 33 animated states read `none` under reduce. The battle caption is the one exception; it falls back to a still fade.
- **Colour vision** (`wave5/colour-vision.txt`): good, fair and poor odds merge under red-green blindness, and even and lost merge under deuteranopia. The words carry the meaning in both cases. Indigo and madder stay apart.
- **Playthrough**: both heritages at 1280 and 800, founding through to epoch II. No faults found.

**Lead's fix.** The epoch banner's rubric first letter caught only the first "I" of a Roman numeral, so "II" read as "Ii". The `.banner h1::first-letter` rule is removed. No other heading begins with a numeral.

**Still open, outside this stage:**
- ~~The epochs panel shows the shared Two Rivers epoch text for the Middle Sea too.~~ Fixed by the lead at the owner's word: EpochPanel reads `city.heritage.look()`, and `tests/epoch-panel.test.ts` holds it.
- The Firefox range-thumb rules have not been seen: Firefox is not installed here.
- The base, non-`.paper` rules still hold glass-era values that nothing shows. Folding them in is a later tidy.
- Hud.tsx, TechTree.tsx and icons.tsx have CRLF line endings in the working copy. Git normalises them on commit.

## Replacement for STYLE.md section 12 (lands in wave 5)

- **Papers on the city.** The city is the table and the screen. Every panel is a document laid over it, never a frame round it. Sheets keep a margin so the valley shows at their edges. The top bar is a row of separate slips, not a strip.
- **One form per kind of document.**
  - A **scroll** is parchment between turned rollers, wood or (for discoveries) bone. It is for anything that scrolls and is read: the side panel, chronicle, contest, report, discoveries, the war council, and the epoch banner, which unrolls once.
  - A **leaf** is one deckled sheet with a soft shadow, for a fixed card.
  - A **slip** is a small piece of lighter paper with square-cut corners, for what comes and goes: toasts, strip notes, the tip, tallies, top-bar chips.
  - Only seals, coins and pips are round.
- **Paper and ink.**
  - Paper is parchment with a faint grain, darkening at its deckled edge.
  - Text is sepia iron-gall ink at 4.5:1 or better on its paper, faint labels included, checked by `src/game/ui/paper.test.ts`.
  - Rubrication in red ochre is decoration only (first letters, eyebrows, ◆ and ¶ marks, margin rules) and never colours a number or a sentence.
- **What may cover the city**: the founding screen (once, before there is a city), the discoveries screen, the war council and the tidings (read, not glanced at), the battle report, and the hand of cards while one is being answered. Each lies on a thin warm shadow, never a dark veil or a blur, so the city is felt beneath.
- **The battlefield HUD is a charred tablet**: light ink on dark fired clay, with no blur, small enough to keep the fight in view. Nothing else is dark.
- **The founding screen** is a dark table with a leaf for each heritage, carrying a flat picture of its skyline in its own colours under its own sky ([`src/game/ui/skylines.tsx`](../src/game/ui/skylines.tsx)), aged by the paper's grain but not recoloured, so the choice is made by eye before a word is read.
- **Type.**
  - Display type is a classical serif in capitals or small capitals with wide tracking, inked and never gilt; a sheet title's first letter may be rubricated.
  - Prose on paper is a book serif at 13px or more.
  - The top bar and measured labels keep the plain sans so their widths never move.
  - Figures are always lining and tabular.
  - System fonts, unless an open-licence face has been approved and bundled.
- **Gilt and wax are for things you can press, and a pressable stands up off the paper.**
  - The commit in any choice is a gilt-leaf bar. Other buttons are ink-stamped tabs with an inner gilt line. Links are ink with a gilt underline. Small pressables (the epoch seal, count badges, the scrubber) are amber wax.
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
- **Odds are words.** A contest's chances are never shown as a number: no percentage, no count of trial battles, no figure of the city's set against a neighbour's. They are said in a short line in one of four inks, good (green), fair or even (ochre), poor (rust) and grim (oxblood), the same four on every screen (`src/game/odds.ts`). What is at stake (goods, favour, standing) may be in figures.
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
  - Beneath the face lies a parchment leaf: two or three lines of story, then one ruled box per answer, always in the same order: the grade and its gauge, the things it turns on as underlined terms (ticked if the city has them), what it would do in plain amounts (green ink for gain, red for loss), the gilt button, the price.
  - In lists, a card is a thumbnail of the same parchment.
- **Emblems** are flat single-colour glyphs on a 48-unit square, printed in sepia ink like a woodcut: one shape you could name from across the room. No outlines, no gradients, no faces. Their cut-outs are holes showing the ground beneath (`--cut`), never a painted colour. Suit marks are the same on a 16-unit square ([`src/game/ui/emblems.tsx`](../src/game/ui/emblems.tsx)).
- **Textures are drawn, not downloaded.**
  - Grain, deckle, rollers, gilt and wax are static gradients and inline SVG.
  - No backdrop blur, no animated filter, no blend mode over a large area, nothing looping on a large area.
  - Every animation has a reduced-motion fallback (section 13).
- Card text is in the voice of the city's own chronicle: past or present tense, concrete, no numbers and no dashes. The numbers go in the answer's box.
- Variables live in [`src/game/paper.css`](../src/game/paper.css) (the game interface and its `.paper` scope) and [`src/ui/theme.css`](../src/ui/theme.css) (faces and colours shared with the look-dev tools).
