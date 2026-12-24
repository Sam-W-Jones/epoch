# Stage R2: the open city

*This brief builds section 3 of the city critique (stages 1 to 6 of "the plan I would build") and replaces `docs/PLAN.md` section 7.1 where that section says what stands today. It comes after stage R1b (`docs/briefs/R1b-one-engagement.md`) and before the Northern heritage. Where this brief and PLAN 7.1 disagree, this brief wins; everything in R1 and R1b that is not named here still holds. Root: `C:/Users/sam/Modelling/AI/personal/Epoch/epoch`; every path below is under it. "The lead" in this brief is the chat that hands it out.*

*Line numbers. Every line number in this brief cites the committed tree, HEAD, commit af3ec0a (R1b as committed), read with `git show HEAD:<path>`. The brief was first written against 040148a, while R1b was being built; the lead refreshed every number against R1b as committed on 2026-12-23, before wave 1. Where a function or constant is named beside a number, go by the name if they ever disagree.*

*What was run for this brief. Nothing was built or run in the repository. The fit figures, the seat table, the map changes and the code given verbatim in sections 3.1 and 3.2 were checked on a scratch copy of the committed tree, outside the repository. Four verifiers then checked the brief against the committed tree on scratch copies of their own, and their corrections are in the text: what they measured is in sections 10.2 and 10.4, and what was and was not checked is in "Not verified" near the end.*

## The lead's rulings after the checks

Written by the lead on 2026-12-23, after the four checks and the fixes. They overrule anything below that disagrees.

1. **The river bank stays closed to the woodcutter and the four town legends** as well as to pits and quarries, for the look. The owner is told so in those words. Opening them later is five cells of `GROUND`.
2. **Quarter counts.** The storehouse's ranks are at 5 and 8 and the house's at 11 and 14, so that a count an ordinary city reaches gives nothing. The other counts stand. The tests chat confirms both with the balanced player in its first measurement and reports if an ordinary city still reaches them.
3. **Bar 3 of the exit test** (no odd city wins twice as often as a balanced one) is measured on the contest as R1b leaves it, with the `lots` control city, before any rule of this stage is built. If it fails there, the fault is R1b's balance: the lead takes it to the owner, and nobody tunes this stage to hide it.
4. **Sub-stage 6, the contest edge, is built only if the wave 4 measurements leave clear room under bar 3.** Otherwise it is cut from this stage and the owner is told why. It stays specified here so it can be built without a new brief.
5. **"The city inside out" may enter the second epoch a few rounds after round 16.** The shares off home ground are not raised past 0.75 to make it pass.
6. **Shares, the market step and first levels.** The shares of 0.6 and 0.75 stand and are measured. The market step stays a flat 0.03 this stage. First levels in number stay the cheapest roofs and aspect points this stage; the owner is told, and the measurement says how far it goes.
7. **`LIFT` 0.15** is judged in the lead's look A; a figure for each people is the remedy if the valley's yards look too proud.
8. **Before wave 1** the lead refreshes the line numbers against R1b as built and checks section 4.5's figures against R1b's code.

**The lead's rulings after R1b landed (2026-12-23).** Every line number was refreshed against af3ec0a and section 4.5's figures recomputed with R1b's `PLAIN` 1.1 (the rows of 4.5 are already corrected). These settle what the check raised:

9. **`byWeight` written out by hand.** Besides `src/core/city.ts`, a `ContestRecord` or `Forecast` is written out in full in `readContest` (`src/core/save.ts`), `forecastOf` (`src/core/contest.ts`) and `made()` (`tests/contest.test.ts:632-638`). All three are core's: core adds `byWeight` to each in wave 5 (`false` in `made()`), so `npx tsc --noEmit` is clean after wave 5.
10. **The telling of a win by weight.** The passage stays three sentences and reads as a won day (`ends.won`); the words "by weight" are in the verdict row and in `telling.notes` only, as section 3.6 says. No matter gets a new ending. Core also updates the `Telling.notes` doc comment and excepts a `byWeight` record from the `notes` assertion in `tests/contest.test.ts` (near line 511).
11. **"Opens a way" and "Adds to a way" are read against the city** (city-ui, wave 4), now that a site may hold a second market or a twentieth storehouse. "Opens a way: X" shows only while the city lacks that thing for X (`lacksOf`), and "Adds to a way: X" only while the city does not yet have it (`has`); otherwise the line is left out.
12. **The day's one-line summary** (`resultLine` in `src/game/ui/Round.tsx`) reads "Won by weight against {them}" for a `byWeight` record (round-ui, wave 6), beside the verdict row and the choosing-screen line of sections 3.6 and 8.6.
13. **The re-based example cities of section 4.5** (eight storehouses, fourteen houses) follow ruling 2 and stand. Appendix rows that speak of the old counts are history.
14. **The new contract checks in `Heritage`'s constructor** go after R1b's checks of the ways (`src/data/heritage.ts`, after the foe and way checks), throwing in the same manner.

**The owner's ruling on the hand (2026-12-23), built in this stage.** The owner: "you should not be allowed to take none of the 3 cards for the hand; you must choose one".

15. **The hand is a choice of one card.** Fortune's hand can no longer be passed: the player plays one card, one way, and the others are passed over as they are today (a card that looms is then on its way). The one exception is a hand none of whose answers the city can pay for (about one card in six has a price on every answer): then, and only then, the hand may be let go, as `passHand` does today. Who builds it:
    - **Core, wave 3:** `City.canPass()` (OK only when the hand holds no answer `canPlay` allows, else "Choose one of the cards."); `passHand` refuses through it; the save is unchanged. In `tests/helpers.ts` (core's in wave 3) every place that passes a hand plays one instead: the scripted player's `hands` option keeps `'play'` and loses `'pass'`, `'play'` takes the best playable answer even when its value is not positive, and the plain loops (`while (city.state.fortune.hand) city.passHand()`) become a helper `answerHand(city)` that plays the first answer it can, or passes when `canPass` allows. Core brings its own test files (`round`, `contest`, `ways`, `open`) onto it, and adds tests of the rule: a hand with a playable answer cannot be passed; a hand with none can; playing one card still passes the others over and a looming one is on its way.
    - **City-ui, wave 4:** `src/game/ui/Fortune.tsx` loses the "Take none" button. When `canPass` allows it, one quiet button takes its place, reading "The city can pay for none of these: let them go".
    - **Tests, wave 4:** `tests/fortune.test.ts` and `tests/economy.test.ts` come onto `answerHand` and the rule; the pace figures of section 10.2 are taken with hands played, since a hand can no longer be passed. The README's step 2 and `docs/PLAN.md` are the lead's.
    - **Pace.** Playing a card every round moves the pace. The tests chat takes the "before" figures of wave 2a both with hands passed (R1b as it stands) and with hands played, so the change of this ruling is seen apart from the open ground's. A pace that moves by more than a round is reported, not tuned.

**The lead's rulings after wave 2a (2026-12-24).**

16. **The storehouse's first rank stays at 5.** The balanced player reaches five storehouses at level 2 on 3 of 10 seeds on each map, and only in rounds 25 to 27 of thirty: a small, late reward (`eat -0.05`, `insight 40`) for a well-stocked city. No other rank is reached. The counts are measured again in wave 4, with the ground open and hands played.
17. **The pace with hands played** (ruling 15) is the stage's new baseline. By terms the balanced player enters the second epoch a round sooner (valley 9, worst 10; bay 10, worst 11), inside the pace test's eight to twelve rounds; by arms much sooner. The "before" figures of section 10.2 are the hands-played ones.

18. **The owner's ruling on bar 3 (2026-12-24): the fairer comparison.** Measured as written, the control `lots` already wins about twice as often as the balanced city by terms (2.0 valley, 2.15 bay, hands played). But a balanced city that meets by terms every day is not a balanced city playing well. Bar 3's balanced city is now the balanced player choosing, each day, the open way the forecast likes best (its outlook in words, and on a tie the higher win share). A specialist winning more often is the point of odd cities, and the contest is not weakened for it. Bar 3 itself stands: no odd city wins more than twice as often as that balanced city. The tests chat adds the way-choosing balanced player in wave 4 (a `way: 'best'` option of `scriptedPlayer`, adding only) and reports both comparisons, the old one beside the new. Ruling 3's measurement is redone on it, and ruling 4 (whether sub-stage 6 is built) is judged on the new comparison.

**The lead's first look (A), 2026-12-24: passed.** Both peoples pass `tests/ground.test.ts` with their away pairs on (120 of 120). In the gallery and in the game nothing is cut through or floats, the decks stand over the water and the yards on the ground, the bay quarry's away form reads as a stone yard, and the farms off their fields read as small farms. The pits, the lane between the valley's pits and the ziggurat, river-1 and river-3, field-3, and the courts on the bay's fields are as the brief says.

19. **What wave 2b left to the look stands as built.** The lift stays at 0.15; `seatModel` raises `core` by it and does not shrink it for `keep`; the away quarry's scaffold over bare ground stands; the valley farm on the bank at level 4 has no palms (none fits without standing on a bin or the shaduf); the gallery's bank ground is its own stand-in. Wave 3 is open.

**The lead's rulings after wave 3 (2026-12-24).** Wave 3 is accepted. tsc has one error (`tests/economy.test.ts:183`, `hands: 'pass'`, ruling 15's); 744 pass and 13 fail, all in the tests chat's files: the 9.2 list, ruling 15's four in `fortune` and two in `economy`, and two in `army`. A review against sections 3.3 to 3.5, 5 and 9.8 found no fault in the code.

20. **Wave 3's loose ends.**
    - The pace test answers each hand with the best playable answer (`playBest`): it is ruling 17's balanced player. Answered with the first payable answer, it leaves its bounds (13 and 14), which says only that a careless hand is slow.
    - `tests/army.test.ts` "pays for a battle…" (295) and "gets nothing for losing…" (349): `contendBy` now answers a hand before the contest, after the test took its snapshot of the stores. The tests chat answers the hand before the snapshot in wave 4; no figure is tuned.
    - Core's legend check in `tests/open.test.ts` (a legend on allowed ground is never refused for its ground, since an empty city cannot store 534 brick) stands.
    - Core tightens five of its own tests, which claim more than they check: within each group of `options()`, legends first and then the pack's order, and `under` read; a field that comes before a lot in staffing (a map reordered in the test); the better market placed second in the map; a load and a rout raise no `quarter` event and leave `quarters()` as it was; a hand of priced answers that looms, passed, is on its way (a card made in the test).
    - `goals.ts:6` ("Fields lie outside the wall…") and the garden's "in the middle of the town" stay: the first says where a farm's home is, the second is the story.
    - The fortune screen's head line (`Fortune.tsx:49`, "Play one card, one way, or none of them.") becomes "Play one card, one way." (the conditional sentence after it stays). City-ui's, in wave 4, with ruling 15's button.

**The lead's rulings after wave 4 (2026-12-24).** Wave 4 is accepted: tsc clean, 833 tests pass and none is skipped, the build works. The lead's look B passed: the panel's three groups, the away rows, a built site off its ground, the barter card of two markets, the quarter block, the fortune screen's head line, and its "let them go" button shown only when the city can pay for nothing.

21. **Two fixes from look B** (city-ui): the progress line writes a rank's leading "The" in lower case ("At 5 they are called the breadbasket."); a quarter chip shows the whole rank name or the ◆ alone, never a name cut short, and the bar does not wrap at 1280 or 1000 with two quarters held.
22. **Bar 3, by ruling 18's comparison, passes with room:** against the balanced player choosing its way (43.0% valley, 42.0% bay) the odd cities win 1.21 to 1.36 times as often, and inside-out 0.34. Against the balanced player by terms they win 2.01 to 2.30 times, as the control `lots` does, so none of that is this stage's. Before ruling 4 is settled, the tests chat counts the days sub-stage 6 would turn for each city (a scratch count, nothing built), so the room is measured with the edge, not guessed.
23. **Sub-stage 6 is built (ruling 4).** The tests chat's count (2026-12-24, `R2-tests-weight-count.md` in the notes folder; a first approximation that leaves out the halved spoils and the missing settlers): with the edge, the city of shrines would win 68.0% of its days in the valley and 67.0% in the bay, 1.58 and 1.60 times the balanced player choosing its way. The city of markets would win 62.0% and 59.3%, 1.44 and 1.41 times. No other city turns a day: the balanced players, `lots` and inside-out hold no second rank, and a city of granaries or of farms is almost never overwhelming. Every turned day came by awe or by trade. That is clear room under twice, and the edge is narrow where it should be: it rewards the two quarters that can be both held and overwhelming. The constants are as section 3.6 gives them; nobody tunes them. Wave 6's tests part three measures the edge built, knock-on included. If an odd city then reaches 1.8 times the balanced player choosing its way, the lead takes it to the owner with `WEIGHT_SPOILS` as the lever.

**The lead's rulings after wave 5 (2026-12-24).** Wave 5 is accepted: tsc clean, 841 pass, the build works. A review against sections 3.6, 8.6 and 9.13 found no fault in the code. Over 2,047 pairings of city, neighbour and matter, the forecast and 500 seeded days each agree to within sampling noise (largest gap z = 2.1). Only `odd.test.ts` moves: shrines 68.7% and 67.0% (1.60 times the balanced player choosing its way), markets 62.0% and 59.3% (1.44 and 1.41), as ruling 23's count foretold.

24. **Seven shrines that have learnt nothing may still win by weight, now and then.** Section 3.6 says such a city "does not win by weight either". The review found it does, a little: in 10 of 124 pairings its forecast holds a part by weight of 0.05 to 0.11, all against the weakest neighbours in matters where awe is at home. The rule stands as built, and that sentence of 3.6 is history: the city has had to raise seven shrines past their first level, which is being one thing, and against the weakest neighbour at home its faith is overwhelming whatever it has learnt. Nothing is tuned.
25. **Core tightens two of its tests in `tests/contest.test.ts`.** "With the trial lost is not won" never meets a day that is even with the trial lost, so dropping `trial?.result === 'won'` from `contend` passes. Build such a day outright. "Over one already held moves it as half a win does" starts the held rival at 60, where the cap could not bite. Start it where the cap would bite (90).

**The lead's third look (C), 2026-12-24: passed.** From the tests chat's Two Rivers save (seed 2, round 16, ten shrines, the Sea Lords over the boundary stones), played by awe: the choosing pane carries the weight line, the setting-out shows nothing of the outcome, and the sheet reads "Won by weight" with "The day itself was even. The spoils are halved." The ledger shows 48 food, 24 brick and 16 favour, half of the forecast's full win, with no settlers, and the notes end with the telling's sentence. Wave 6 is accepted: tsc clean, 843 tests pass, bar 3 asserted on ruling 18's comparison (shrines 1.60 on both maps, markets 1.44 and 1.41).

26. **One older slip, put right in this stage:** the ledger's "the goodwill your singers won" (R1b's) names who went, singers or elders (round-ui).

The owner asked for this, and it is the measure of the stage:

> "I still think the city building is too restrictive in that there are only certain things you can build in each spot.... the 'concept' of the game was that people would be able to build crazy cities with weird strategies if they wanted"

Earlier: "I had imagined your city would be much more 'customizable'". And from the first day: "Above all else nice graphics on how you upgrade the city."

What the owner approved ("As proposed"):

- Any land building on any land plot: a shrine in the fields, a market on the clay, farms inside the walls.
- Three physical exceptions, each with its reason shown: boats and fisheries need water; the wall and the monument keep their sites; no pit or quarry on a built deck.
- Home ground gives a bonus, not permission: a trade building off its home ground yields less (about 40 to 75%) instead of being refused.
- Buildings in number: several markets become possible, each adding a little.
- Quarters: bonuses at counts a normal city never reaches, such as four, seven or ten shrines. "This is what makes a strange city a strategy."
- A contest edge for extremes: a city that is overwhelmingly one thing wins narrowly by that alone, at half spoils.
- No free placement (sliding buildings, own streets) for now.
- Order of stages: R1b (the contest), then this stage, then the Northern heritage.

Standing rulings that bear on this stage: odds are said in words only, never as a number of chance (R1b); yields are not odds, and are shown in figures as the game shows them today; upgrade graphics are the point, so nothing in this stage may make a building look wrong where it stands (section 7).

Two names used throughout. "The valley" is the Land of Two Rivers (`two-rivers`, map "River Valley"). "The bay" is the Middle Sea (`aegean`, map "The Bay"). A "site" is one of the twenty-seven plots of a map. A building's "home ground" is the kind of ground it could be built on before this stage (`BuildingDef.kind`). An "away pair" is a building and a kind of ground that is not its home.

## 1. What the player gets

- **Every land site takes every land building.** On each of the four kinds of land (town lot, field, grove or pine wood, clay bed or stone outcrop) the player may found a house, a farm, a woodcutter, a brickyard or quarry, a storehouse, a shrine, a market, and any town legend whose right the city holds. The bank (river bank or beach) takes boats, as now, and also a house, a storehouse, a shrine or a market on a built platform over the water or the sand, and a farm on the bank itself.
- **Three things are refused, and the panel says why**: a fishery or a water legend away from the water; anything but the wall on the wall's site and anything but the monument on the monument's; a pit, a quarry, a woodcutter's yard or a town legend on the bank, where only a house, a store, a shrine or a market is built out on a platform. The owner's words for the third were "no pit or quarry on a built deck". The woodcutter and the town legends are added to it for the look, because the critique names them as harm on a deck. That is one step further than the owner approved, on the sites with the fewest choices (a bank offers six buildings, every other land site seven), and it is the lead's to confirm (appendix, choice 1).
- **Home ground pays, other ground does not forbid.** A farm on a town lot or among the trees gives three fifths of what it gives on a field, on the bank three quarters, on the clay two fifths. A woodcutter or a brickyard gives three quarters on a field and two fifths on any other ground that is not its own. Houses, shrines, stores and markets give the same anywhere. The panel shows the figure for this site before the player builds.
- **Two pairings have a name and give more**: a shrine among the trees, and a market at the water.
- **Markets in number.** A city may have several. They trade at the rate of the best, and give 3% more for every trade for each further market that has its hands, up to the cap that stands today. The first level of a market costs timber only, so a city with no brickyard can still buy brick.
- **Quarters.** Four, seven or ten shrines past their first level, five or eight storehouses, three or six markets, four woodcutters, three brickyards, five or seven farms, eleven or fourteen houses: each makes a named quarter with a standing bonus. A named banner shows in the top bar and in the panel. A city that reaches none of these counts loses nothing.
- **Hands matter.** A building with no hands counts half toward what the city is known for. Spamming buildings the city cannot staff no longer inflates it.
- **The city that is one thing** (the last sub-stage, which the lead may cut): a city that holds the second rank of a quarter, and whose strength in the way that quarter feeds is overwhelming, wins an even day "by weight", for half the spoils.
- **The balanced city of today is all but untouched**: its buildings look as they looked and yield what they yielded. What does change for it is listed in sections 2 and 3.2 and is small: its market's first level costs 80 timber and no brick; two bank sites of the valley stand 2 m further west; the scatter of reeds, trees and stones round it is drawn afresh; and a building of its own that has no hands counts half toward what the city is known for.

## 2. What goes, and what stays

**Goes**:

| Where (HEAD) | What |
|---|---|
| `src/core/city.ts:464`, in `canBuild` | the test `b.kind !== def.kind` and its refusal "A ... cannot be built on this ground." |
| `src/data/heritage.ts:191-193`, `buildingsFor` | the equality of kinds: it becomes the table of section 4.1 |
| `src/core/save.ts:86`, in the plots loop of the reader | the line that drops a building whose kind is not the plot's; and with it the import at `save.ts:1` (`import type { BuildingDef } from '../data/buildings';`), which line 86 alone uses |
| `src/game/ui/SidePanel.tsx:41-43`, the empty-site branch | the list drawn from `h.buildingsFor(def.kind)` as one full card each |
| `src/game/weather.ts:227`, `hearthOf` | the reading of "any built lot" as "a house" |
| both packs' `buildings.ts`, the market (valley line 79, bay line 83) | `unique: true`; and the brick in its first level's cost |
| `src/core/city.ts:508`, `canDemolish` | the words `&& ps.building !== 'market'`, which are dead once the market is not unique |
| `src/game/describe.ts:104`, `modLines` | the singular "The market gives": it becomes "Markets give" (section 3.4) |
| `tests/city.test.ts:34-42, 55-60, 309-322`, `tests/cards.test.ts:41-54` | the expectations that pin the restriction (section 9.12 says what each becomes) |

**Stays**:

- The twenty-seven sites of each map, their ids, their origins and their epochs. PLAN 7.1's "about forty pieces of ground" is **not** built. Seven sites change size or place by a metre or two (five in the valley and two in the bay: section 3.2); none is added and none is removed.
- `BuildingDef.kind`. It now means the building's home ground. `staffOrder`, every level, every cost but the market's first, every name.
- Every building recipe as it draws on its home ground. A building on its home ground is the same model, vertex for vertex, as today, but for the valley brickyard's five trimmed coordinates (section 3.2). Three home pairs stand or are drawn a little differently because their sites change: a fishery or the weir on river-1 or river-3 stands 2 m further west, and a farm on the valley's field-3 is drawn for a field 10 m deep, not 9. The farm's clamp does nothing on a field.
- The fit rule of `tests/buildings.test.ts:119-146` for home pairs, as it is.
- The wall and the monument: their sites, their uniqueness, "This cannot be pulled down."
- The epoch gate (`src/data/epochs.ts`), untouched.
- The contest of R1b, whole, until sub-stage 6; and in sub-stage 6 every part of it but one case of an even day.
- The dressing of both maps (`src/kit/two-rivers/dressing.ts`, `src/kit/aegean/dressing.ts`), but for two things. Nothing is taken from open ground except the 3.5 m in front of each bank site, which a deck or a terrace may one day cover and which the scatter now keeps clear of (section 3.2). And the scatter is drawn afresh on both maps, because it is one seeded stream that keeps clear of the sites, and the sites have moved: every reed, palm, tree and stone of the valley, and about a third of the bay's, falls somewhere new. Today's rule is `clear()` (`two-rivers/dressing.ts:23-32`, `aegean/dressing.ts:25-35`).
- `src/render/**`, `src/data/map.ts`, `src/game/townsfolk.ts`, `src/game/markers.ts`: no change.

## 3. The rules, by sub-stage

Six sub-stages, in the critique's order. Each leaves the game playable. Sections 3.1 and 3.2 change nothing the player can do; 3.3 opens the ground; 3.4 and 3.5 are small and ride with 3.3; 3.6 is last and can be cut.

### 3.1 Sub-stage 1: the contract

Three new files, three new fields on `ModelSite`, and the additions to `Heritage`. The files are given whole. Each was type-checked on the scratch copy with the project's own compiler settings, and `seat.ts` was run on real models.

`src/data/ground.ts` (NEW, core):

```ts
import type { BuildingId, PlotKind } from './buildings';

/** Why a building may not stand on a kind of ground: it needs water, the site is kept for another, or the bank has no room for it and a built platform will not carry it. */
export type Closed = 'water' | 'site' | 'deck';
/** What a building does on a kind of ground: the share of its home yield it gives there, or why it may not stand there. */
export type Cell = number | Closed;
export type GroundRow = Readonly<Record<PlotKind, Cell>>;

const TOWN: GroundRow = { lot: 1, field: 1, river: 1, grove: 1, clay: 1, wall: 'site', monument: 'site' };
const WONDER: GroundRow = { lot: 1, field: 1, river: 'deck', grove: 1, clay: 1, wall: 'site', monument: 'site' };
const WATER: GroundRow = { lot: 'water', field: 'water', river: 1, grove: 'water', clay: 'water', wall: 'site', monument: 'site' };

/** Which building stands on which ground, for every people. A building's home ground is always 1. */
export const GROUND: Readonly<Record<BuildingId, GroundRow>> = {
  house: TOWN,
  storehouse: TOWN,
  market: TOWN,
  shrine: { ...TOWN, grove: 1.25 },
  farm: { lot: 0.6, field: 1, river: 0.75, grove: 0.6, clay: 0.4, wall: 'site', monument: 'site' },
  fishery: WATER,
  woodcutter: { lot: 0.4, field: 0.75, river: 'deck', grove: 1, clay: 0.4, wall: 'site', monument: 'site' },
  brickyard: { lot: 0.4, field: 0.75, river: 'deck', grove: 0.4, clay: 1, wall: 'site', monument: 'site' },
  wall: { lot: 'site', field: 'site', river: 'site', grove: 'site', clay: 'site', wall: 1, monument: 'site' },
  ziggurat: { lot: 'site', field: 'site', river: 'site', grove: 'site', clay: 'site', wall: 'site', monument: 1 },
  garden: WONDER,
  tower: WONDER,
  labyrinth: WONDER,
  tholos: WONDER,
  weir: WATER,
  beacon: WATER,
};

/** A pairing of building and ground that has a name of its own. */
export const PAIRING_IDS = ['sacred-grove', 'harbour-market'] as const;
export type PairingId = (typeof PAIRING_IDS)[number];
export interface Pairing {
  id: PairingId;
  building: BuildingId;
  ground: PlotKind;
  /** Added to a market's own barter rate here. */
  barter?: number;
}
export const PAIRINGS: readonly Pairing[] = [
  { id: 'sacred-grove', building: 'shrine', ground: 'grove' },
  { id: 'harbour-market', building: 'market', ground: 'river', barter: 0.05 },
];

export function pairingOf(id: BuildingId, kind: PlotKind): Pairing | null {
  return PAIRINGS.find((p) => p.building === id && p.ground === kind) ?? null;
}

/** What a building stands on when the ground itself will not do: a platform over the water, or a court over tilled soil or dug clay. */
export type Under = 'deck' | 'yard';
const DECKED: readonly BuildingId[] = ['house', 'storehouse', 'shrine', 'market'];

export function underOf(id: BuildingId, kind: PlotKind): Under | null {
  if (typeof GROUND[id][kind] !== 'number') return null;
  if (kind === 'river') return DECKED.includes(id) ? 'deck' : null;
  if (kind === 'field') return id === 'farm' ? null : 'yard';
  if (kind === 'clay') return id === 'farm' || id === 'brickyard' ? null : 'yard';
  return null;
}
```

The table is one for every people, because lineage ids name the slot and not the thing (`src/data/buildings.ts:12-16`): the `brickyard` row is the valley's brickyard and the bay's quarry. Section 4.1 shows it with both peoples' names. There is **one figure a cell**. The shrine's 1.25 in the grove is that cell's one figure; the harbour market's bonus is not a yield at all, it is 0.05 on its own barter rate.

`src/data/quarters.ts` (NEW, core):

```ts
import type { Mods } from './techs';

/** A quarter is named for the lineage that makes it. */
export const QUARTER_IDS = ['shrine', 'storehouse', 'market', 'woodcutter', 'brickyard', 'farm', 'house'] as const;
export type QuarterId = (typeof QUARTER_IDS)[number];

/** A building counts toward its quarter from this level. */
export const QUARTER_LEVEL = 2;

export interface QuarterRank {
  /** How many buildings of the lineage, at QUARTER_LEVEL or above, make this rank. */
  at: number;
  /** Everything the rank gives. A higher rank replaces the one below: it is not added to it. */
  mods: Mods;
}

export const QUARTERS: Readonly<Record<QuarterId, readonly QuarterRank[]>> = {
  shrine: [
    { at: 4, mods: { growth: 0.15, favourCap: 100 } },
    { at: 7, mods: { growth: 0.15, favourCap: 100, yields: { shrine: { food: 4 } } } },
    { at: 10, mods: { growth: 0.25, favourCap: 200, yields: { shrine: { food: 4 } }, crews: 1 } },
  ],
  storehouse: [
    { at: 5, mods: { eat: -0.05, insight: 40 } },
    { at: 8, mods: { eat: -0.1, insight: 80, knowledgePct: 0.1 } },
  ],
  market: [
    { at: 3, mods: { barter: 0.05, forage: { food: 6, timber: 6 } } },
    { at: 6, mods: { barter: 0.1, growth: 0.2, forage: { food: 12, timber: 12, brick: 6 } } },
  ],
  woodcutter: [{ at: 4, mods: { buildSpeed: 0.08 } }],
  brickyard: [{ at: 3, mods: { cost: -0.04 } }],
  farm: [
    { at: 5, mods: { output: { farm: 0.1 } } },
    { at: 7, mods: { output: { farm: 0.2 }, growth: 0.2 } },
  ],
  house: [
    { at: 11, mods: { perHouse: 1 } },
    { at: 14, mods: { perHouse: 2, crews: 1 } },
  ],
};

/** What a people calls its quarters: a name for each rank, and one line of words. */
export interface QuarterWords {
  ranks: readonly string[];
  words: string;
}
```

`src/kit/seat.ts` (NEW, kit-valley):

```ts
import { BufferGeometry, Float32BufferAttribute } from 'three';
import type { BuildingId, PlotKind } from '../data/buildings';
import type { V3 } from './geo';
import type { BuildingModel } from './model';

/**
 * The height of a yard's or a deck's top above the plot's ground. A building that stands on one is lifted by as much.
 * It must clear the ground everywhere inside a site: the bay's fields rise up to 0.11 m above their origins.
 */
export const LIFT = 0.15;
/** How far a bank deck reaches out past the plot's front edge, toward the water. */
export const DECK = 3.5;
/** How far a deck's sides stand out past the plot's. */
export const DECK_SIDE = 0.3;

/** Where a building is put on ground that is not its own, in the plot's frame. Nothing is ever turned. */
export interface Seat {
  dx: number;
  dz: number;
  /** In the model's own frame: a part whose pivot lies outside this box is left off whole. */
  keep?: { x0: number; x1: number; z0: number; z1: number };
}

export type SeatTable = Readonly<Partial<Record<BuildingId, Readonly<Partial<Record<PlotKind, Seat>>>>>>;

const ITEMS: readonly (readonly [string, number])[] = [['position', 3], ['normal', 3], ['color', 3], ['aSurf', 1], ['aPart', 4]];

function read(geometry: BufferGeometry, name: string): Float32Array {
  return geometry.getAttribute(name).array as Float32Array;
}

function make(data: Readonly<Record<string, number[]>>): BufferGeometry {
  const g = new BufferGeometry();
  for (const [name, size] of ITEMS) g.setAttribute(name, new Float32BufferAttribute(data[name] as number[], size));
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

/** The same model moved by the seat and lifted by dy, with the parts the seat does not keep left off. The model given is not changed. */
export function seatModel(model: BuildingModel, seat: Seat, dy = 0): BuildingModel {
  const src = model.geometry, keep = seat.keep;
  const part = read(src, 'aPart');
  const out: Record<string, number[]> = { position: [], normal: [], color: [], aSurf: [], aPart: [] };
  // The geometry is not indexed: every three vertices are a triangle, and a triangle belongs to one part, whose pivot each of its vertices carries.
  for (let v = 0; v + 2 < part.length / 4; v += 3) {
    const px = part[v * 4] as number, pz = part[v * 4 + 2] as number;
    if (keep && (px < keep.x0 || px > keep.x1 || pz < keep.z0 || pz > keep.z1)) continue;
    for (const [name, size] of ITEMS) {
      const from = read(src, name), to = out[name] as number[];
      for (let i = v * size; i < (v + 3) * size; i++) to.push(from[i] as number);
    }
  }
  const pos = out.position as number[], pivot = out.aPart as number[];
  for (let i = 0; i < pos.length; i += 3) {
    pos[i] = (pos[i] as number) + seat.dx;
    pos[i + 1] = (pos[i + 1] as number) + dy;
    pos[i + 2] = (pos[i + 2] as number) + seat.dz;
  }
  for (let i = 0; i < pivot.length; i += 4) {
    pivot[i] = (pivot[i] as number) + seat.dx;
    pivot[i + 1] = (pivot[i + 1] as number) + dy;
    pivot[i + 2] = (pivot[i + 2] as number) + seat.dz;
  }
  const move = (p: V3): V3 => [p[0] + seat.dx, p[1] + dy, p[2] + seat.dz];
  return {
    geometry: make(out),
    core: { ...model.core, x: model.core.x + seat.dx, z: model.core.z + seat.dz },
    partCount: model.partCount,
    ...(model.smoke ? { smoke: model.smoke.map(move) } : {}),
    ...(model.lamp ? { lamp: move(model.lamp) } : {}),
  };
}

/**
 * One model of two: what a building stands on, and the building. The parts of
 * the first rise before the parts of the second. The core, the smoke and the
 * lamp are the building's.
 */
export function joinModels(under: BuildingModel, over: BuildingModel): BuildingModel {
  const nu = under.partCount, no = over.partCount, total = Math.max(1, nu + no);
  const out: Record<string, number[]> = { position: [], normal: [], color: [], aSurf: [], aPart: [] };
  for (const [model, first, count] of [[under, 0, nu], [over, nu, no]] as const) {
    for (const [name] of ITEMS) {
      const from = read(model.geometry, name), to = out[name] as number[];
      for (let i = 0; i < from.length; i++) {
        const n = from[i] as number;
        // aPart's fourth figure is the part's order as a share of its own model's parts, or -1 for what already stood.
        to.push(name === 'aPart' && i % 4 === 3 && n >= 0 ? (first + n * Math.max(1, count)) / total : n);
      }
    }
  }
  return {
    geometry: make(out),
    core: over.core,
    partCount: nu + no,
    ...(over.smoke ? { smoke: over.smoke } : {}),
    ...(over.lamp ? { lamp: over.lamp } : {}),
  };
}
```

`src/kit/model.ts:42-53`, `ModelSite` (kit-valley) gains three optional fields, after `far`:

```ts
  /** The kind of ground the plot is. Left out, the building is drawn as on its home ground. */
  ground?: PlotKind;
  /** The centre of the plot's rectangle in the plot's own frame: 0, 0 unless the map says otherwise. */
  cx?: number;
  cz?: number;
```

with `import type { PlotKind } from '../data/buildings';` at the head of the file.

`src/data/heritage.ts` (core). The pack and the class gain three fields of words, and the class three methods. Nothing calls the methods until sub-stage 3.

```ts
// HeritagePack, and Heritage as readonly fields copied from the pack:
/** What it calls its quarters. Every QuarterId, with one name a rank. */
quarters: Readonly<Record<QuarterId, QuarterWords>>;
/** What it calls the pairings that have a name. */
pairings: Readonly<Record<PairingId, { name: string; words: string }>>;
/** What a building stands on where the ground will not do, each as one sentence. */
standing: Readonly<Record<Under, string>>;

// Heritage:
/** May this building be founded on this kind of ground? */
standsOn(id: BuildingId, kind: PlotKind): boolean {
  return this.has(id) && typeof GROUND[id][kind] === 'number';
}
/** The share of its home yield a building gives on this kind of ground: 1 at home, 0 where it may not stand. */
yieldOn(id: BuildingId, kind: PlotKind): number {
  const cell = this.has(id) ? GROUND[id][kind] : 0;
  return typeof cell === 'number' ? cell : 0;
}
/** Why a building may not be founded on a kind of ground, as the player is told it; null where it may. */
refusal(id: BuildingId, kind: PlotKind): string | null {
  const b = this.buildings[id];
  if (!b) return 'These people build no such thing.';
  const cell = GROUND[id][kind];
  if (typeof cell === 'number') return null;
  const subject = b.legend ? b.name : `A ${b.name.toLowerCase()}`;
  const bank = this.grounds.river.name.toLowerCase();
  if (cell === 'water') return `${subject} needs water. It can stand only on a ${bank}.`;
  if (cell === 'deck') return `${subject} needs more room than a ${bank} has. Only a house, a store, a shrine or a market is built out from it on a platform.`;
  if (b.kind === 'wall' || b.kind === 'monument') return `${b.many} keeps its own site.`;
  const own = this.buildingIds.map((x) => this.buildings[x] as BuildingDef).find((x) => x.kind === kind && !x.legend);
  return own ? `Nothing but ${own.many.toLowerCase()} can stand here.` : 'Nothing can be built here.';
}
```

`heritage.ts` imports `GROUND`, `type PairingId` and `type Under` from `./ground`, and `QUARTERS`, `type QuarterId` and `type QuarterWords` from `./quarters`. Neither new file imports `heritage.ts`.

The constructor checks the contract and throws, as it does for foes (`heritage.ts:158-162`): for every building of the pack, `GROUND[b.id][b.kind] === 1`; for every `QuarterId`, `pack.quarters[id].ranks.length === QUARTERS[id].length`; every `PairingId` and both `Under` values have their words. `buildingsFor` (191-193) is left as it is in this sub-stage; section 3.3 changes it.

`src/data/buildings.ts` (core), two comments. `BuildingDef.kind` is line 69 and has no comment today (line 67 is the comment on `many`, and stays): above line 69 goes `/** The ground it is at home on. Where else it may stand, and what it gives there, is in ground.ts. */`. And the comment on `PlotKind` at line 33, "which decides what can stand on it", becomes `/** What kind of ground a plot is. What can stand on it, and what it gives there, is in ground.ts. */`. Nothing else in that file changes.

The words for `quarters`, `pairings` and `standing` are in section 8 and go into each pack's `index.ts` (core) in this sub-stage.

The fit test, `tests/ground.test.ts` (NEW, tests), is part of the contract. It is specified in section 9.6. It is written in the first step of wave 2, before the kit chats start, behind a ready list for each people, and the ready list is deleted in wave 4: **at the end of the stage every allowed pair of every people is tested, with no list and no skip.**

### 3.2 Sub-stage 2: fit, before anything opens

Nothing opens until every allowed pair fits. "Fits" is the contract of `tests/ground.test.ts` (section 9.6): the two rules `tests/buildings.test.ts` holds today; for away pairs a third, that nothing of the building below 2.6 m lands on a road, in another site, on a public work or on a canal; and three more, for what hangs off a deck, for a farm off its field and for where a deck itself stands. A pair that cannot be made to fit is not allowed: that is what the three reasons of section 4.1 are. Every pair the table allows was measured on a scratch copy with the changes below made, and fits, **but for the farm on a town lot and on the bank, which needs the clamp described here** (measured figures in this section and in 4.3).

What the player sees change in this sub-stage, and nothing else: the two pits of each map, which grow deeper; the lane north of the valley's pits, which moves; river-1 and river-3 of the valley, which stand 2 m further west, with any fishery on them; the valley's field-3, 1 m deeper, with any farm on it; the valley brickyard's trim; and the scatter of reeds, trees and stones on both maps, which is drawn afresh because the sites it keeps clear of have moved, and which now leaves the bank in front of each bank site open.

**The maps.** Seven sites and one road: five sites and the road in the valley, two sites in the bay. Ids, origins of the pits, epochs and seeds do not change. With these edits made on a scratch copy, copies of `tests/map.test.ts`, `tests/works.test.ts`, `tests/buildings.test.ts`, `tests/heritage.test.ts` and `tests/kit.test.ts` all passed (216 tests), with the lane where the table below puts it.

`src/data/heritages/two-rivers/map.ts` (kit-valley):

| Line | Now | Becomes | Why |
|---|---|---|---|
| 52 | `plot('field-3', 'field', 47, 16.2, 18, 9, 1)` | `plot('field-3', 'field', 47, 16.7, 18, 10, 1)` | The one field 9 m deep: nothing 10 m deep fits it. Its north edge stays at z 11.7, clear of the canal, whose reach ends at 11.65; it grows 1 m to the south |
| 56 | `plot('river-1', 'river', -19, 15.95, 9, 6.5, 1)` | `plot('river-1', 'river', -21, 15.95, 9, 6.5, 1)` | The deck of section 3.2 reaches 3.5 m out and would run into the `boats` spot (line 115, x from -16). Moved 2 m west, the deck's side clears it by 0.2 m |
| 58 | `plot('river-3', 'river', -52, 18.5, 9, 7, 2)` | `plot('river-3', 'river', -54, 18.5, 9, 7, 2)` | So that nothing standing on clay-2 lands inside river-3 |
| 66 | `plot('clay-1', 'clay', -31.5, 10.9, 11, 7.5, 1)` | `plot('clay-1', 'clay', -31.5, 10.9, 11, 8.85, 1, { cz: -0.675 })` | The pit is deepened northward: 7.5 m takes no town building. The origin does not move, so the brickyard stands where it stood; the rectangle's centre moves by `cz` |
| 67 | `plot('clay-2', 'clay', -43.5, 10.9, 11, 7.5, 1)` | `plot('clay-2', 'clay', -43.5, 10.9, 11, 8.85, 1, { cz: -0.675 })` | The same |
| 80 | `{ pts: [[-10.5, 1.6], [-22.4, 1.6], [-25.6, 6.2], [-50.5, 6.2], [-52, 13.5]], width: 1.2 }` | `{ pts: [[-10.5, 1.6], [-22.4, 1.6], [-25.6, 5.0], [-50.5, 5.0], [-52, 13.5]], width: 1.2 }` | The lane to the clay pits moves 1.2 m north to make the room. It then runs between two sites with little to spare. To the south, the pits' new north edge is z 5.8 and the lane's south edge 5.6: 0.2 m. To the north, the lane's edge is 4.4 and the monument's site (line 30) ends at z 4.25: 0.15 m clear of the site and 0.25 m of the ziggurat's fabric, for the whole run from x -50.5 to -25.6. `tests/map.test.ts` holds the first (its bar is 0.55 m from the lane's middle to a site, and this is 0.8) and does not look at the monument's site at all (`buildable`, line 25, leaves it out), so the second is the lead's to look at (section 10.3, A) |

`src/data/heritages/aegean/map.ts` (kit-bay):

| Line | Now | Becomes | Why |
|---|---|---|---|
| 88 | `plot('clay-1', 'clay', -41.4, 4.5, 10, 7.5, 1)` | `plot('clay-1', 'clay', -41.4, 4.5, 10, 9.75, 1, { cz: -1.125 })` | The outcrop site is deepened northward to z -1.5. The ground there is level at the upper terrace's height (`heightAt`, 197-237); the main road's edge is at z -3.8 |
| 89 | `plot('clay-2', 'clay', -53.8, 4.5, 10, 7.5, 1)` | `plot('clay-2', 'clay', -53.8, 4.5, 10, 9.75, 1, { cz: -1.125 })` | The same |

The baked tints (`soil` and `clay` in each `map.ts`, read by `src/render/terrain.ts:109-113`) follow the plots by themselves. If `tests/map.test.ts` or `tests/works.test.ts` fails after these edits, the chat stops and reports: it does not move anything else.

**The valley brickyard is trimmed by 0.2 to 0.4 m** (kit-valley). Lot-p2 has 10.56 m between the lane's edge and river-1's site, and the model's low footprint was 10.86 m. In `src/kit/two-rivers/brickyard.ts`, five lines, all in the level 3 and 4 yard:

| Line | Now | Becomes |
|---|---|---|
| 45 | `[4.7, 2.3]` (the straw pile, stage B) | `[4.2, 2.3]` |
| 123 | `g.strut([-5.4, y, z], [-4.4, y, z - 0.1], ...` (firewood) | `g.strut([-5.1, y, z], [-4.1, y, z - 0.1], ...` |
| 137 | the roof posts `[0.75, -1.3], [4.85, -1.3], [0.75, 0.15], [4.85, 0.15]` | `[0.75, -1.3], [4.65, -1.3], [0.75, 0.15], [4.65, 0.15]` |
| 139 | the roof `slab(g, [0.5, 2.3, 0.45], [5.1, 2.3, 0.45], [5.1, 2.55, -1.6], [0.5, 2.55, -1.6], ...` | `slab(g, [0.5, 2.3, 0.45], [4.9, 2.3, 0.45], [4.9, 2.55, -1.6], [0.5, 2.55, -1.6], ...` |
| 145 | the back wall `g.box(3.3, 0, -3.6, 4.2, 0.9, 0.3, ...` | `g.box(3.1, 0, -3.6, 3.8, 0.9, 0.3, ...` |

With the trim the brickyard is clean on every town lot, and `tests/buildings.test.ts` still passes (checked on the scratch copy). This is the one change to how a building looks on its home ground.

**The farm is clamped to its site** (kit-valley: `src/kit/two-rivers/farm.ts`, `buildFarm`, 19-48 and the functions it calls; kit-bay: `src/kit/aegean/farm.ts`, `buildFarm`, 23-31 and the functions it calls). Both recipes take the site's size already and lay their fields inside it, but some props are placed by constants. Measured on the scratch copy, as the recipes stand:

| Farm | Site | What overhangs, by its part's pivot in the model's frame |
|---|---|---|
| valley, levels 1 and 2 | town lot 10 by 10 | one part at pivot (4.6, -0.7), reaching x 5.3: 0.30 m over. On lot-p2 that is on the road |
| valley, levels 1 and 2 | bank 9 by 6.5 or 9 by 7 | the same part, at pivot (5.1, -0.1), reaching x 5.8: 1.30 m over. On river-2 that is inside the wall's site |
| valley, level 3 | lot and bank | one part at pivot (3.2, 3.5) on a lot, (2.7, 1.7 to 2.0) on a bank: 0.10 m over |
| valley, level 4 | town lot | the palms along the ditch, at pivots with z from 4.1 to 5.5, reaching z 7.6. By lot: lot-c1 2.60 m over (the road and lot-d1), lot-d2 1.83, lot-b3 1.70 (the road), lot-c2 1.59 (the road and lot-d2), lot-b1 1.40 (the road), lot-d1 1.27, lot-a3 1.14 |
| valley, level 4 | bank | palms, up to 1.22 m over (river-2) |
| bay, levels 3 and 4 | town lot | one part at pivot (4.4, -3.4), reaching x 5.4: up to 0.41 m over, landing on nothing |
| bay, levels 3 and 4 | beach 9 by 6.5 or 9 by 7 | one part at pivot (4.6 to 4.8, -1.4 to -1.8), reaching x 5.9: on shore-1 1.36 m over, into shore-2; on shore-2 1.12 m, into the wall's site; on shore-3 1.04 m, landing on nothing. And one at (-1.8, 1.9), 0.29 m over the front |

On a grove and on a deepened pit both farms are clean as they stand (at most 0.37 m outside the rectangle, landing on nothing), and the clamp does not touch them.

The rule the clamp must meet, which `tests/ground.test.ts` holds: on every site that is not a field, **no vertex of a farm at or below 2.6 m lies more than 0.45 m outside the site's rectangle, and none lands on a road, another site, a work or a canal**. How to meet it:

- the clamp acts only where `site.ground` is `'lot'` or `'river'`. On a field, in a wood, on a pit, and wherever `ground` is left out, the farm must come out **vertex for vertex as it does today**: guard by the ground, not by the site's size (three fields are less than 12 m deep). Both recipes are handed the site by the dispatcher; the bay's takes `Pick<ModelSite, 'w' | 'd'>` today (`aegean/farm.ts:23`) and is widened to take `ground` as well. `tests/buildings.test.ts`, which passes no `ground`, and the lead's look at a field farm are the check;
- every prop that is placed by a constant, or beside or beyond a field's edge, has its position clamped to the inside of the rectangle less its own half-width: `x = Math.min(size.w / 2 - r, Math.max(-size.w / 2 + r, x))`, and the same in z;
- a prop that would then stand inside a building's walls or on top of another prop is left off whole (its `g.part` call is skipped), never cut;
- the palms of the valley's fourth level (`two-rivers/farm.ts:156-158`) are planted inside the rectangle, not beyond the ditch: at `z <= size.d / 2 - 1.2` and `|x| <= size.w / 2 - 1.2`. Their height is drawn from `more.range(4.2, 4.6)` in place of `more.range(3.4, 4.6)`: a short palm's fronds hang below 2.6 m as far as 3 m from its trunk (measured over forty seeds: 2.99 m at a height of 3.4, 2.65 m at 3.8, 0.63 m at 4.2, 0.52 m at 4.6), and no place inside a town lot keeps that within 0.45 m of its edge. The draw is still one number, so nothing after it in the stream moves. On a site less than 8 m deep there are two palms at most.

The chat finds each overhanging part from the test's message, which names the worst vertex and its part's pivot.

**The bay quarry has an away form** (kit-bay: `src/kit/aegean/quarry.ts`). On its outcrop the quarry builds its own hill: weathered rock 2 to 3.2 m high along the back and the left (`crag`, called from `stonePit` and `ashlarQuarry`), with a cut face (`cutBlock`, `wedges`). That rock in a street, a field or a pine wood would be the critique's "4.6 m built outcrop in a street". So `buildQuarry` takes a fourth argument, `away: boolean`, and when it is true:

- no `crag`, `cutBlock`, `wedges` or `wedges2` call is made (`wedges2`, `quarry.ts:330`, is the row of wedges on the fourth level's second face), and nothing that is drawn on or against a rock face (the higher face of level 2, the second face of level 4, the benches of level 3) is drawn;
- everything that stands on the yard floor stays where it is: the sledge, the rough and squared blocks, the chips, the tools, the lean-to, the shear-legs, the treadwheel crane, the cart, the paved yard of blocks;
- where the shear-legs or the crane would then hang over nothing, one block (`roughBlock` in stage A, `ashlarBlock` in stage B) is set under the hook;
- `core`, `lamp` and the part order are unchanged.

It reads as a stonecutters' yard, working stone carted in, which is why it gives less. The dispatcher passes `away` as `site.ground !== undefined && site.ground !== 'clay'`. The full model fits every away site already (section 4.3), so the away form, which only leaves things off, fits too.

The valley's brickyard keeps its pit off the clay: a shallow clay pit is no hill, and reads as a brickfield anywhere on a river plain. The lead looks at it (section 10).

**The seat.** A building on ground that is not its own is the same model moved a little within the site, so that it fits a rectangle it was not drawn for. A seat is `{ dx, dz }` in the plot's own frame, and for one building a `keep` box. **No seat turns a building**: none of the sixty-four away pairs needs it, so the quarter turn that would have faced the buildings of lot-p1 and lot-p2 north (their `rot` is a quarter turn, `two-rivers/map.ts:40-41`) does not exist in this stage. The seats are data in each kit: `src/kit/two-rivers/seats.ts` and `src/kit/aegean/seats.ts` (NEW), each `export const SEATS: SeatTable = { ... }` holding exactly the entries of section 4.3. A pair with no entry sits at the plot's origin, as at home.

Two seats carry `keep: { x0: -99, x1: 99, z0: -99, z1: 3.52 }`: the valley dwelling on a clay bed and on the bank, five sites in all. `seatModel` leaves off a part only when its pivot is strictly outside the box, and the box's edge is set 0.02 m beyond the nearest part that must stay (the drying rack, whose pivot is at z 3.5 exactly). What it leaves off, whole: at level 2 the two front runs of the wattle fence (`src/kit/two-rivers/house.ts:103-104`), and at level 4 the palm outside the yard gate (line 173) on the sites where its pivot stands forward of z 3.52. That is clay-1 (pivot z 3.55), river-3 (3.61) and river-1 (3.98), where the palm is absent; on clay-2 (3.18) and river-2 (3.21) it stays. The side run of the fence (line 105), the drying rack (line 106), the shade over the door, the jars, the oven and the yard wall all stay. Without the box no seat within the fit rule keeps the palm off the dye works' spot south of clay-1.

What that leaves to be looked at (section 10.3, A): at level 2 the side run of the fence stands alone and ends in the air at its front corner (z 4.5); at level 4 the palm is on two of the five sites and not on three, and on river-2 its crown reaches 3.65 m past the site's front edge, 0.15 m beyond the deck, above the height the fit rule reads.

**What stands under it.** `underOf` (section 3.1) says which away pairs stand on something built:

- **the deck**, under a house, storehouse, shrine or market on the bank: a platform from 0.3 m inside the site's back edge to `DECK` (3.5 m) beyond its front edge, and `DECK_SIDE` (0.3 m) wider than the site on each side. In the valley it is planks on piles over the water (the ground under its outer edge falls to 1.8 m below the site, and a little over half of its reach is over water). In the bay the beach runs 4 m beyond the site before the sea, so the platform is a stone terrace built out over the sand (the sand falls 0.7 to 0.8 m, inside the terrace's 1.3 m of stone);
- **the yard**, under any building but the farm on a field, and under any building but the farm and the brickyard on a clay bed or outcrop: a court of beaten earth over the whole rectangle, which covers the tilled soil or the dug clay that is baked into the terrain. It covers the rectangle and no more: the baked tint fades out beyond it, 0.6 m round a field and 2.5 to 3 m round a pit, so a fringe of tilled soil about 0.4 m wide and a halo of dug clay remain round the court. That is accepted and looked at (section 10.3, A). On a field the yard has a fence or wall across each end and a few things at its east end.

Both rise before the building (`joinModels` orders the parts), both are re-laid when the building is rebuilt at its third level and stand untouched when it is only added to (they follow `freshness`, so the scene's test for a rebuild, `hasStanding` at `src/game/scene.ts:1187-1191`, reads the joined model rightly), and the building is lifted by `LIFT` so that it stands on them. `LIFT` is 0.15 m because the ground inside a site is not flat in the bay: it rises above the site's origin by up to 0.11 m (field-4; field-1 0.09, field-2 0.08, shore-1 0.07, shore-3 0.06), and a court lower than that lets the tilled soil show through it in patches. The valley is level to 0.01 m. The price is that a prop of a lifted building that stands outside the court hovers by 0.15 m: on the valley's clay beds the storehouse reaches up to 0.71 m beyond the yard, the dwelling 0.70 m and the market 0.65 m. The lead looks at those three (section 10.3, A); if they read wrong the remedy is a `LIFT` for each people, 0.05 in the valley and 0.15 in the bay, which this brief does not build. The four recipes, whole. Joined to every seated building on every site, at every level, they pass the fit rules (checked on the scratch copy, with `LIFT` at 0.15).

`src/kit/two-rivers/deck.ts` (NEW, kit-valley):

```ts
import { Rng } from '../../core/rng';
import { Geo, Surf } from '../geo';
import { freshness, stageOf, type BuildingModel, type ModelSite } from '../model';
import { Pal, vary } from '../palette';
import { DECK, DECK_SIDE, LIFT } from '../seat';

/** The deck a town building stands on at the river bank: planks on piles, from the bank out over the water. */
export function buildDeck(level: number, seed: number, prevLevel: number, site: ModelSite): BuildingModel {
  const g = new Geo();
  const rng = new Rng(seed + 7);
  const fresh = freshness(level, prevLevel);
  const first = stageOf(level) * 2 + 1;
  const cx = site.cx ?? 0, cz = site.cz ?? 0;
  const x0 = cx - site.w / 2 - DECK_SIDE, x1 = cx + site.w / 2 + DECK_SIDE;
  const z0 = cz - site.d / 2 + 0.3, bank = cz + site.d / 2, z1 = bank + DECK;
  const bays = Math.max(1, Math.round((x1 - x0) / 2.1)), bay = (x1 - x0) / bays;
  const planks = Math.max(1, Math.floor(bay / 0.345)), plank = bay / planks;
  const pile = (x: number, z: number, top: number): void => { g.strut([x, -2.2, z], [x, top, z], 0.16, Pal.timberDark); };
  for (let i = 0; i < bays; i++) {
    g.part(() => {
      const bx = x0 + i * bay;
      for (let k = 0; k < planks; k++) g.box(bx + (k + 0.5) * plank, LIFT - 0.07, (z0 + z1) / 2, plank - 0.035, 0.07, z1 - z0, vary(Pal.timberLight, 0.16, rng.next()), { surf: Surf.Wood });
      g.strut([bx + 0.08, LIFT - 0.15, z0], [bx + 0.08, LIFT - 0.15, z1 - 0.05], 0.1, Pal.timber);
      pile(bx + 0.08, z1 - 0.15, LIFT + 0.45);
      pile(bx + 0.08, bank + DECK / 2, LIFT - 0.1);
    }, fresh(first));
  }
  g.part(() => {
    g.strut([x1 - 0.08, LIFT - 0.15, z0], [x1 - 0.08, LIFT - 0.15, z1 - 0.05], 0.1, Pal.timber);
    pile(x1 - 0.08, z1 - 0.15, LIFT + 0.45);
    pile(x1 - 0.08, bank + DECK / 2, LIFT - 0.1);
    g.strut([x0 + 0.05, LIFT - 0.15, z1 - 0.1], [x1 - 0.05, LIFT - 0.15, z1 - 0.1], 0.11, Pal.timber);
  }, fresh(first));
  return { geometry: g.build(), core: { x: cx, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, h: 0.5 }, partCount: g.partCount };
}
```

`src/kit/two-rivers/yard.ts` (NEW, kit-valley):

```ts
import { Rng } from '../../core/rng';
import { Geo, Surf } from '../geo';
import { freshness, stageOf, type BuildingModel, type ModelSite } from '../model';
import { Pal, tint, vary } from '../palette';
import { jarCluster, palm, wattleFence } from '../parts';
import { LIFT } from '../seat';

/** The yard a building stands in on a field or on the clay: a court of beaten earth over the tilled soil or the dug clay. */
export function buildYard(level: number, seed: number, prevLevel: number, site: ModelSite): BuildingModel {
  const g = new Geo();
  const rng = new Rng(seed + 11);
  const fresh = freshness(level, prevLevel);
  const stage = stageOf(level), first = stage * 2 + 1;
  const cx = site.cx ?? 0, cz = site.cz ?? 0, hw = site.w / 2, hd = site.d / 2;
  g.part(() => g.box(cx, -0.22, cz, hw * 2, 0.22 + LIFT, hd * 2, vary(Pal.path, 0.05, rng.next()), { grime: 0.5, noBottom: true }), fresh(first));
  if (site.w >= 16) {
    for (const s of [-1, 1]) {
      const x = cx + s * (hw - 0.35);
      if (stage === 0) g.part(() => wattleFence(g, [x, cz - hd + 0.4], [x, cz + hd - 0.4], LIFT, 0.85, rng), fresh(first));
      else g.part(() => g.box(x, LIFT, cz, 0.32, 1.0, hd * 2 - 0.8, tint(Pal.mudbrick, 0.95), { surf: Surf.Brick, grime: 1, taper: [0.85, 1] }), fresh(first));
    }
    // Whatever stands in the yard keeps to its east end: the building may reach to within two metres of the west fence.
    g.part(() => jarCluster(g, cx + hw - 1.3, LIFT, cz - hd + 1.4, 3, rng), fresh(first));
    if (site.w >= 18 && level % 2 === 0) g.part(() => palm(g, cx + hw - 2.6, LIFT, cz + hd - 2.6, rng.range(3.4, 4.2), rng), fresh(first + 1));
  }
  return { geometry: g.build(), core: { x: cx, z: cz, w: hw * 2, d: hd * 2, h: 0.3 }, partCount: g.partCount };
}
```

`src/kit/aegean/deck.ts` (NEW, kit-bay):

```ts
import { Rng } from '../../core/rng';
import { Geo, Surf } from '../geo';
import { freshness, stageOf, type BuildingModel, type ModelSite } from '../model';
import { Pal, blend, vary } from '../palette';
import { DECK, DECK_SIDE, LIFT } from '../seat';
import { drystone } from './parts';

/** The terrace a town building stands on at the beach: a stone platform built out over the sand. */
export function buildDeck(level: number, seed: number, prevLevel: number, site: ModelSite): BuildingModel {
  const g = new Geo();
  const rng = new Rng(seed + 7);
  const fresh = freshness(level, prevLevel);
  const first = stageOf(level) * 2 + 1;
  const cx = site.cx ?? 0, cz = site.cz ?? 0;
  const x0 = cx - site.w / 2 - DECK_SIDE, x1 = cx + site.w / 2 + DECK_SIDE;
  const z0 = cz - site.d / 2 + 0.3, bank = cz + site.d / 2, z1 = bank + DECK;
  const mid = (x0 + x1) / 2;
  g.part(() => g.box(mid, -1.3, (bank - 0.3 + z1) / 2, x1 - x0, 1.3 + LIFT - 0.05, z1 - bank + 0.3, vary(Pal.fieldstone, 0.06, rng.next()), { surf: Surf.Stone, grime: 0.7 }), fresh(first));
  g.part(() => g.box(mid, -0.15, (z0 + z1) / 2, x1 - x0, LIFT + 0.15, z1 - z0, blend(Pal.bayDust, Pal.fieldstone, 0.4), { surf: Surf.Stone, noBottom: true }), fresh(first));
  g.part(() => drystone(g, [x0 + 0.25, z1 - 0.25], [x1 - 0.25, z1 - 0.25], LIFT, 0.35, rng), fresh(first));
  return { geometry: g.build(), core: { x: cx, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, h: 0.5 }, partCount: g.partCount };
}
```

`src/kit/aegean/yard.ts` (NEW, kit-bay):

```ts
import { Rng } from '../../core/rng';
import { Geo } from '../geo';
import { freshness, stageOf, type BuildingModel, type ModelSite } from '../model';
import { Pal, blend, vary } from '../palette';
import { LIFT } from '../seat';
import { drystone, olive, pithoi } from './parts';

/** The yard a building stands in on a field or on the outcrop: a court of beaten earth over the tilled soil or the cut rock. */
export function buildYard(level: number, seed: number, prevLevel: number, site: ModelSite): BuildingModel {
  const g = new Geo();
  const rng = new Rng(seed + 11);
  const fresh = freshness(level, prevLevel);
  const stage = stageOf(level), first = stage * 2 + 1;
  const cx = site.cx ?? 0, cz = site.cz ?? 0, hw = site.w / 2, hd = site.d / 2;
  g.part(() => g.box(cx, -0.22, cz, hw * 2, 0.22 + LIFT, hd * 2, vary(blend(Pal.bayEarth, Pal.bayDust, 0.5), 0.05, rng.next()), { grime: 0.5, noBottom: true }), fresh(first));
  if (site.w >= 16) {
    for (const s of [-1, 1]) {
      const x = cx + s * (hw - 0.4);
      g.part(() => drystone(g, [x, cz - hd + 0.4], [x, cz + hd - 0.4], LIFT, stage === 0 ? 0.7 : 0.9, rng), fresh(first));
    }
    // Whatever stands in the yard keeps to its east end: the building may reach to within two metres of the west wall.
    if (site.w >= 18 && level % 2 === 0) {
      g.part(() => pithoi(g, [cx + hw - 1.3, cz - hd + 1.2], [cx + hw - 1.3, cz - hd + 3.6], LIFT, 3, rng, 0.9), fresh(first + 1));
      g.part(() => olive(g, cx + hw - 1.6, LIFT, cz + hd - 1.6, rng.range(2.3, 2.65), rng), fresh(first + 1));
    }
  }
  return { geometry: g.build(), core: { x: cx, z: cz, w: hw * 2, d: hd * 2, h: 0.3 }, partCount: g.partCount };
}
```

In the valley's deck the bearers run from the deck's back edge (`z0`), not from the bank's edge, so that the planks over the bank lie on timber and not on air; in the bay's the paving is a slab from 0.15 m under the ground to `LIFT` above it, so that no sand shows between the paving and the site.

The recipes are a floor, not a ceiling: a kit chat may add to a deck or a yard (a ladder to the water, a mooring ring, a trough, a second stage in brick or ashlar at level 3) so long as every colour comes from `Pal`, every part follows `fresh`, nothing stands west of `cx + hw - 2.6` in a yard (buildings on a field reach from x -7.2 to x 6.3), and the fit test still passes. It reports what it added. As the recipes stand, nothing of a yard or a deck is inside a building, and nothing but the valley yard's palm comes within 0.5 m of one: the palm stands 0.15 m from the shrine at level 4 on field-1 and its crown overhangs roofs by up to 1.3 m, the deck's piles come within 0.18 m, and the bay's parapet within 0.56 m.

**The scatter keeps off the decks** (kit-valley: `src/kit/two-rivers/dressing.ts`; kit-bay: `src/kit/aegean/dressing.ts`). `clear()` keeps the scatter off a site, not off the 3.5 m a deck adds in front of it. Measured on the edited valley map, a shrub or stone 1.2 m wide and 0.58 m high stands in river-1's reach just where the dwelling's seat puts the house, with tufts to 0.47 m; river-2 has tufts to 0.47 m and river-3 one of 0.06 m. So in both files `plotGap` (valley lines 24-28, bay 26-30) measures a bank site as its rectangle and the deck's reach beyond its front edge:

```ts
/** Distance to the nearest plot's edge (negative inside one). A bank site claims the ground a deck may one day cover. */
const plotGap = (x: number, z: number): number => {
  let best = Infinity;
  for (const p of map.plots) {
    best = Math.min(best, plotDistance(p, x, z));
    if (p.kind !== 'river') continue;
    const [lx, lz] = worldToPlot(p, x, z);
    const ax = Math.abs(lx - p.cx) - p.w / 2 - DECK_SIDE, az = Math.abs(lz - p.cz - p.d / 2 - DECK / 2) - DECK / 2;
    best = Math.min(best, ax <= 0 && az <= 0 ? Math.max(ax, az) : Math.hypot(Math.max(ax, 0), Math.max(az, 0)));
  }
  return best;
};
```

with `worldToPlot` added to the import from `'../../data/map'` and `import { DECK, DECK_SIDE } from '../seat';`. In the bay one more line changes: the wrack along the tide line (`aegean/dressing.ts:176`) lays driftwood up to 1.5 m long by its middle, and a piece beside shore-2 ends 0.05 m inside the terrace's corner. Its test `Math.abs(x - p.x) < p.w / 2 + 0.6` becomes `Math.abs(x - p.x) < p.w / 2 + DECK_SIDE + 0.8`. With both edits made on the scratch copy, no vertex of either map's dressing lies in any deck's reach, both files compile, and the five test files named above still pass. Nothing else in either dressing file is touched. This draws the scatter afresh once more, which is why it lands in the same wave as the map edits: the valley's dressing goes from 169,602 vertices at HEAD to 163,440, the bay's from 88,644 to 87,048.


**The dispatcher.** In `src/kit/two-rivers/buildings.ts` and `src/kit/aegean/buildings.ts`, today's `buildModel` is renamed `homeModel` and is no longer exported; its `farm` case passes the site (its size, and its `ground` for the clamp), and in the bay its `brickyard` case passes `away`. The new `buildModel`, the same in both files:

```ts
export function buildModel(id: BuildingId, level: number, seed: number, prevLevel: number, site: ModelSite): BuildingModel {
  const model = homeModel(id, level, seed, prevLevel, site);
  const ground = site.ground;
  if (!ground) return model;
  const under = underOf(id, ground), seat = SEATS[id]?.[ground];
  if (!under && !seat) return model;
  const seated = seatModel(model, seat ?? { dx: 0, dz: 0 }, under ? LIFT : 0);
  if (!under) return seated;
  return joinModels(under === 'deck' ? buildDeck(level, seed, prevLevel, site) : buildYard(level, seed, prevLevel, site), seated);
}
```

with `import { underOf } from '../../data/ground';`, `import { joinModels, LIFT, seatModel } from '../seat';`, and the pack's own `SEATS`, `buildDeck` and `buildYard`. On home ground `underOf` gives null and there is no seat, so the model is returned untouched.

**The scene** (valley). `src/game/scene.ts:303`, where the `PlotView` is made: the site context gains `ground: def.kind, cx: def.cx, cz: def.cz`. That is the whole change to `scene.ts`; `model()` (888-890) already passes the context. `src/game/weather.ts:225-231`, `hearthOf`: the filter becomes "a plot whose building is `'house'` and whose level is above 0", whatever its kind:

```ts
const houses = this.map.plots.filter((p) => { const ps = city.plot(p.id); return ps?.building === 'house' && ps.level > 0; });
```

**The gallery** (kit-valley: `src/gallery/main.ts`). The lead looks at every away pair there before anything opens, so the gallery must show one as it will stand. Four changes:

- `siteOf(id)` (24-30) becomes `siteOf(id, ground)`: the first plot of that kind on the people's map, with `w`, `d`, `cx`, `cz` and `ground` set, and `water` set whenever `ground === 'river'` (today it is set by the building's own kind, line 30);
- the address gains a third part: `#two-rivers:house:field`, `#aegean:shrine:river`. Under the building buttons there is a row of buttons, one for each kind of ground the building stands on (`heritage.standsOn`), named by `heritage.grounds[kind].name`; the home ground is the default and is what an address with two parts shows;
- in `show()` the slab that stands for the site (line 119) is drawn where the site's rectangle is, `g.box(x + (site.cx ?? 0), -0.3, site.cz ?? 0, site.w, 0.3, site.d, ...)`: today it is centred on the origin, so on a deepened pit every seated building would seem to overhang the back by 0.7 or 1.1 m;
- when the ground shown is `'river'`, `show()` draws what a deck stands over, in place of the flat grass (line 121) in front of the site: in the valley a bank of sand under the site and water at `site.water` below it from the site's front edge outward, as `showShelf` does for a wet work (lines 92-95); in the bay sand that falls 0.8 m over the 3.5 m in front of the site. It need not be the map's own ground. It must be low enough that anything hanging off the deck is seen to hang.

Nothing else in the gallery changes.

### 3.3 Sub-stage 3: open ground

All of this is core's but the panel (section 6) and the words (section 8).

**Where a building may be founded.** `src/core/city.ts:455-468`, `canBuild`. Line 464 goes. In its place:

```ts
const why = this.heritage.refusal(building, def.kind);
if (why) return no(why);
```

The order of the refusals is otherwise as now: no such plot; ground not yet open; something already stands here; no such building; **the ground** (this one); only one of these; only fortune can offer this; then `canRaise`. The refusal strings are those of `Heritage.refusal` (section 3.1), listed with examples in section 8.1.

`src/data/heritage.ts:191-193`, `buildingsFor(kind)`: the filter becomes `this.standsOn(id, kind)`, and the result is ordered with the buildings at home on that kind first, then the rest, each group in the pack's order.

`src/core/city.ts`, new, for the panel:

```ts
export interface GroundOption {
  building: BuildingId;
  /** At home here, allowed here, or not allowed here. */
  group: 'home' | 'away' | 'closed';
  /** The share of its home yield it gives here: 1 at home, 0 when closed. */
  share: number;
  /** The named pairing it makes here, or null. */
  pairing: PairingId | null;
  /** What it stands on here, or null. */
  under: Under | null;
  /** Why it may not stand here, as Heritage.refusal says it; '' when it may. */
  reason: string;
  /** canBuild(plotId, building), whatever it answers. On open, empty ground a closed row's answer is the ground's refusal; on locked or occupied ground canBuild says that first. */
  can: Result;
}

/** Everything that could be asked for on a plot, in the panel's order: home, then away, then closed. Empty for an unknown plot. */
options(plotId: string): GroundOption[];
```

Which buildings are listed, for a plot of kind `k`:

- on a `wall` or `monument` site: only the building at home there (the wall; the monument), as `home`;
- on any other site: every id of `heritage.buildingIds`, **leaving out** the wall and the monument (their `kind` is `'wall'` or `'monument'`), and leaving out a legend unless its right is held and it stands nowhere (today's test at `SidePanel.tsx:42`: `fortune.legends` includes it, `count(id) === 0`);
- `group` is `'home'` when `b.kind === k`, `'away'` when `standsOn`, `'closed'` otherwise;
- within each group, legends first, then the pack's order (today's sort at `SidePanel.tsx:43`).

So a land site lists its home buildings, the away buildings, and as closed rows the fishery and any water legend held: seven buildings to found, and up to two town legends. A bank site lists the fishery (and a water legend held), then the house, farm, storehouse, shrine and market, and as closed rows the woodcutter, the brickyard and any town legend held: six to found, and one water legend.

**What it yields there.** `src/core/city.ts:378-434`, `computeEconomy`. Three changes, and section 3.4 adds a fourth:

1. each entry of `working` (declared at line 389, filled at 400) also carries `ground: this.heritage.yieldOn(ps.building, p.kind)`;
2. the sort at line 402 becomes `working.sort((a, b) => a.order - b.order || b.ground - a.ground || a.index - b.index);`. This is "within a staffing order, hands go by effective yield first": of two farms, the one on a field is staffed before the one on a town lot; of two shrines, the one in the grove first. A city with every building on its home ground is staffed exactly as today, because every `ground` is 1. **It closes the trap inside one staffing order only.** Across orders nothing changes: farms are order 1, so a barley plot on a town lot at 0.6 still takes its three hands before a woodcutter at home (order 3), a brickyard (4) or a shrine (5). That is left so on purpose: to staff away trades last would starve a city whose farms are all away, which is worse. The panel says it (section 6.1), and it bites only when hands are short, after a muster or a famine;
3. the output line (417) and the knowledge line (418) multiply by `w.ground`:

```ts
for (const r of RESOURCES) gross[r] += ((w.def.output?.[r] ?? 0) * more + extra[r]) * share * w.ground;
knowledge += extra.knowledge * share * w.ground;
```

The figure scales everything the building produces by working (its own output, and what discoveries and quarters make "every farm" give). It does not touch housing, storage, the favour cap, growth or a market's rate: town buildings yield the same anywhere, and their cells are 1.

**A building with no hands counts half.** `src/core/fortune.ts`, beside `aspectOf` (140-142). One new function, and `aspects` (149-167) and `thingsFor` (`src/core/contest.ts:264-279`) both read their buildings through it, so the two cannot disagree:

```ts
/** What a building with nobody in it counts for, as a share of what it would. */
export const IDLE_WORTH = 0.5;
/** What every market but the city's best counts for, as a share of what the best does (section 3.4). */
export const FURTHER_MARKET = 1 / 3;

/** What each standing building counts toward its aspect, in the map's order. */
export function standingWorths(city: City): { plot: string; building: BuildingId; level: number; aspect: AspectId; weight: number }[];
```

For each plot of `city.map.plots`, in order, with a building at level 1 or above whose `aspectOf` worth is above 0:

```
weight = worth * level * hands * rank
hands  = 1                                         when city.economy.staff[plot] is absent (it needs no workers, or it is damaged)
       = IDLE_WORTH + (1 - IDLE_WORTH) * assigned / needed    otherwise
rank   = FURTHER_MARKET for every market but the best; 1 for the best and for everything else
```

"The best market" is the one of the highest level; of several, the first in the map's order. `aspects` adds `weight` to `out[aspect]` for each entry in place of its own loop over plots (159-165). `thingsFor` pushes `{ thing: { kind: 'building', building, level }, weight }` for each entry of the aspect in place of its own loop (271-277). Discoveries and mastery count as now.

A building needing hands and having none counts half; with half its hands, three quarters. A dwelling, the wall and the monument need no hands and count in full. A damaged building counts in full, as today: a rout should not punish twice. Because soldiers are not in the fields (`computeEconomy`, 404-406), a city that musters every hand now also loses a little of its faith and order while they are under arms. That is meant, and it is measured: the balanced player that meets by terms is never short of hands, so section 10.2 also runs the one that meets by arms, which is short on most days.

**The save** is in section 5.

### 3.4 Sub-stage 4: markets in number

- Both packs' `buildings.ts` (kit-valley: `src/data/heritages/two-rivers/buildings.ts:79, 82`; kit-bay: `src/data/heritages/aegean/buildings.ts:83, 86`): the market loses `unique: true`, and its first level's cost `{ timber: 60, brick: 20 }` becomes `{ timber: 80 }`. Nothing else in the market changes. A city with no brickyard can now found a market and barter for brick; its second level still asks brick (50), which it buys.
- `src/core/city.ts`, `computeEconomy`. New constant beside `MAX_BARTER` (line 63): `/** What each further market with its hands adds to the rate. */ const MARKET_STEP = 0.03;`. `MAX_BARTER` gains `export`, for the panel (section 6.2). In the first loop (399) the rate of the plot's own market includes its pairing: `barter = Math.max(barter, def.barter ? def.barter + (pairingOf(ps.building, p.kind)?.barter ?? 0) : 0);`. In the staffing loop, `if (w.def.barter) traders += share;` with `let traders = 0` before it. The result (428) becomes:

```ts
barter: barter > 0 ? Math.min(MAX_BARTER, Math.max(MIN_BARTER, barter + MARKET_STEP * Math.max(0, traders - 1) + mods.barter)) : 0,
```

So the rate is the best market's own rate, plus 0.03 for each further market's worth of hands, up to the cap of 0.95 that stands today. One market gives today's rate whether or not it has its hands. Ten market stalls with their hands give 0.5 + 0.27 = 0.77. **The cap is reached early, and that is today's rule, not this stage's**: in the valley one great market is already at 0.95 with three discoveries a trading city makes (0.8, and 0.05 each from Wandering Traders, Envoys and Weights & Measures, the last of which is the discovery that opens the great market); and in the first epoch six markets reach it, with three of them at level 2 (the quarter's first rank), the best of those on the bank, and the two first-tier discoveries (0.65, 0.1, five steps of 0.03 and the quarter's 0.05). Past the cap a further market, or a market's upgrade, adds to what the city counts toward trade and nothing to its rate. So the panel says when the rate is at its cap (section 6.2), and the market quarter gives goods as well as rate (section 4.4), which the cap cannot void. Whether an upgrade should also raise the step is the lead's (section 10.4). A damaged market is not in `working`: it still lends its own rate, as any market does, and adds nothing to `traders`.
- `src/core/city.ts:508`, `canDemolish`: `&& ps.building !== 'market'` is deleted. A market is now an ordinary building: it can be pulled down as before, and a rout can damage it (`damage`, line 1440, skips only what is unique or a legend). That changes which building some seeded routs damage: section 9 names the tests.
- Toward trade, the city's best market counts as today (1.5 a level) and every other market a third of that (`FURTHER_MARKET`, section 3.3). Without this, six great markets would count 36 toward trade against a hardest neighbour's 10 or so, and "by trade" would be won by any merchant city on its first roll. With it they count 16. Shrines and storehouses in number are not damped: several of each could already be built before this stage (thirteen town lots take thirteen shrines today), they count half as much a level as a market, and section 10.2 measures them.
- `src/game/describe.ts:75, 101`, `modLines`: `def.unique ? 'produces' : 'produce'` and `'costs' : 'cost'` now read "Markets produce" and "Markets cost" by themselves. Line 104 is changed by city-ui: "The market gives {n}% more for every trade" becomes "Markets give {n}% more for every trade" (and "less" as now), since a city may have several. No pack has a line that depended on the singular: the kit chats check their people's `techs.ts` for a sentence that reads wrong and report it.

### 3.5 Sub-stage 5: quarters

A quarter is **derived, never stored**: it is a reading of how many buildings of a lineage stand at `QUARTER_LEVEL` (2) or above, wherever they stand, damaged or not, with hands or without. Nothing about it is saved. The data is `QUARTERS` (section 3.1); the names and words are in section 8.3; section 4.4 is the table. Hands cannot be asked of it: `get mods()` reads the quarters, and `computeEconomy`, which hands the workers out, reads `mods` (lines 385-431), so a quarter that waited on staffing would go round in a circle. A building earns its place by its upgrade, which costs goods, and seven magazines nobody works in still hold the name.

`src/core/city.ts` (core), new:

```ts
export interface QuarterHeld {
  id: QuarterId;
  /** Buildings of the lineage at QUARTER_LEVEL or above. */
  count: number;
  /** 0 when the count is below the first rank. */
  rank: number;
  /** The count at which the next rank comes, or null at the last. */
  next: number | null;
}

/** Every quarter, held or not, in QUARTER_IDS order. */
quarters(): QuarterHeld[];
```

`rank` is the number of entries of `QUARTERS[id]` whose `at` is at most `count`.

- `get mods()` (366-376): after the loop over standing buildings, `for (const q of this.quarters()) if (q.rank > 0) addMods(totals, QUARTERS[q.id][q.rank - 1]?.mods);`. A higher rank replaces the lower: only the held rank's `mods` are added. The totals are thrown away whenever the city changes, as now, so a quarter comes and goes with the buildings.
- A new member of `CityEvent` (line 151): `| { type: 'quarter'; quarter: QuarterId; rank: number; from: number }`. In `raise` (584-597) and in `demolish` (599-619): take `this.quarters()` before the plot is changed and again after `this.changed()`, and for each quarter whose rank differs push the event, after the `built` or `demolished` event. Nothing else raises it.

Why from the second level. A reed hut costs 20 timber and a reed shrine 40. If a first level counted, four shrines' worth of bonus would cost 160 timber, and the strongest line would be a field of first levels that never upgrades, which is also the look this stage must not produce (section 7). A building earns its place in a quarter by its first upgrade.

Why these counts. They are the lead's (shrine 4, 7 and 10; storehouse 5 and 8; market 3 and 6; woodcutter 4; brickyard 3; farm 5 and 7; house 11 and 14), and they are starting values. The storehouse's and the house's were raised by the lead's ruling after the checks (from 4 and 7, and from 9 and 12), because ordinary cities reached the lower counts, as follows. A city of today has room for four farms, three woodcutters and two brickyards, and builds one to three shrines, one market and five to eight houses before the second epoch. The rule the counts are meant to keep is that a count a normal city reaches gives nothing. Three of them do not keep it, by the verifiers' runs, and the lead rules on each (section 10.4): the scripted balanced player, played on past the epoch, fills its spare lots with storehouses and holds the first storehouse rank (four) by round 30 on every seed; an ordinary second-epoch city has ten lots to spare for houses and comes within one of the first house rank (nine); and the woodcutter's four and the brickyard's three are each one cheap away building beyond what the home ground holds (60 timber; 95 timber and 30 brick), so every city will take both. For those two the count is kept and what the rank gives is halved from the first draft (`buildSpeed` 0.08, `cost` -0.04): together at 0.15 and 0.08 they were exactly what the Labyrinth gives, a legend that costs 280 timber, 600 brick and 80 favour. The fishery has no quarter: there are three banks.

### 3.6 Sub-stage 6: the city that is one thing

This is the last sub-stage. It is built only after the lead has read the measurements of wave 4, and the lead may cut it; nothing in sub-stages 1 to 5 depends on it.

**The rule, in its safest form.** In R1b a day is decided by the way's own trial and the matter's two or three ordinary tests (R1b section 5): the trial won wins the day unless every ordinary test was lost, and then the day is even. That one case is what this sub-stage changes, and nothing else:

> When the way throws an aspect, the day would be **even**, the way's own trial was **won**, the city holds **the second rank or better of the quarter whose buildings count toward that aspect**, and the city's figure in that trial is **overwhelming**, the day is won "by weight", and what the win brings is halved.

Which quarter stands behind which way, by `aspectOf` (`src/core/fortune.ts:140-142`): seven shrines for awe (faith), eight storehouses for terms (order), six markets for trade, seven farms for bounty (plenty), fourteen houses for great works. The woodcutter's and the brickyard's quarters have one rank and count toward craft, which no way throws. By arms and by learning there is no win by weight.

In `src/core/contest.ts`, beside `HOME`:

```ts
/** A trial is overwhelming when the city's figure is this many times the neighbour's... */
export const WEIGHT_TIMES = 3;
/** ...and also leads it by this much. */
export const WEIGHT_CLEAR = 10;
/** What a day won by weight brings, as a share of what a day won brings. */
export const WEIGHT_SPOILS = 0.5;
/** The rank of a quarter a city must hold to be "one thing". */
export const WEIGHT_RANK = 2;

export function overwhelming(mine: number, theirs: number): boolean {
  return mine >= WEIGHT_TIMES * theirs && mine - theirs >= WEIGHT_CLEAR;
}

/** Whether the city is one thing in the aspect this way throws: it holds rank WEIGHT_RANK of the quarter whose buildings count toward it. */
export function weighty(city: City, way: WayDef): boolean {
  if (way.throws.kind !== 'aspect') return false;
  const aspect = way.throws.aspect;
  return city.quarters().some((q) => {
    const def = city.heritage.buildings[q.id];
    return q.rank >= WEIGHT_RANK && !!def && aspectOf(def)[0] === aspect;
  });
}
```

`mine` and `theirs` are the trial's own figures as R1b section 5 works them out (`throwOf + backingOf + HOME` against `resistanceOf`).

**Why the quarter, and not the figure alone.** The first draft of this rule asked only that the figure be overwhelming, and reckoned that five shrines would not reach it and seven would. That was wrong, because it counted three to five discoveries where the trees hold far more. Counted from the packs at HEAD: the first tier of faith is worth 6 (five discoveries, one of three ranks) and its mastery 2, the second tier 5 and 2; so a learned city has 8 toward faith in the first epoch and 15 in the second before it builds a shrine. Three shrines at level 2 make 12.5, which is overwhelming against Ubara. Against Karum in the second epoch 15 is overwhelming with no temple at all. Against Keshur, the hardest, three temples do it. The same holds by terms (the valley's statecraft is worth 16, the bay's 14) and by trade (14 and 16, and three bands), where one great market is enough against every neighbour that is not proud of its trade but the two greatest, Dur-Sharri and The Lion Gate. So an overwhelming figure is what learning gives, not what being one thing gives, and no pair of constants excludes three shrines with a full tree and still admits seven with half of one. The quarter is what says "this city is one thing": it is counted in buildings past their first level, a rounded city never holds its second rank, and it makes "five shrines do not, seven do" true by construction. `overwhelming` stays as the second condition, so that a city of seven shrines that has learnt nothing of its gods does not win by weight either.

**Why it cannot make seven shrines win everything.** The trial is still rolled. A city can win by weight only on a day when it has **won its own trial**, and the chance of that is capped at 0.85 as before (`beatChance`, `contest.ts:238-240`, with `SUREST` at line 45). So the edge never lifts a city's chance of winning above 0.85, whatever it builds. What it does is turn the even days of a city that is strong in one thing and weak in everything the matter asks into narrow wins at half. For a city at the cap in its trial and at the floor (0.15) in two ordinary tests: today it wins 23.6% of days and is even on 61.8%, 61.4 points of it with its own trial won; with the edge it wins 85%, of which 61.4 points are by weight, at half. A rounded city, which wins its ordinary tests, has few even days to turn, and does not hold the quarter.

**It is still a large edge, and the lead may cut it.** A city of seven shrines that meets by awe every day would win up to 85 days in 100 where a rounded city wins 21 to 31, and the verifiers' runs put the city of shrines above twice the balanced city's share before this sub-stage is built at all (section 10.2). Two more things are held back so that a win by weight is narrow in what it does as well as in what it pays:

- **it brings no settlers**, whatever the way: half of awe's settlers on most days of a round would compound;
- **it cannot by itself bring a city into the orbit**: with a rival that is not held, the standing after a win by weight is at most `ORBIT - 1` (`src/core/region.ts:28`). A full win, or drift, has to finish it.

**What is not built, and why** (decision 7 asked for "even or lost narrowly"). A day is lost only when the trial itself was lost. To win those days by weight would mean the city wins even when its one great strength failed its roll: its chance of winning would rise to between 0.89 (two ordinary tests at the floor) and 0.96 (at evens), and a city of seven shrines would win all but one day in ten or twenty against any neighbour. That is the "wins everything" the decision forbids, so the lost half is left out. The other even day (trial lost, every ordinary test won) is left even too: it is not a day carried by the city's weight. If the lead wants more than this form gives, the constant to move is `WEIGHT_SPOILS`, not the rule.

**In `City.contend`** (`src/core/city.ts:1298`). `result` is declared with `const` today (line 1324) and is read again for the event (1329), the tally (1384) and the record: it becomes `let`. After `result`, `sweep` and `rout` are worked out and before `how`:

```ts
const trial = beats.find((b) => b.decisive);
const byWeight = result === 'even' && !!way && weighty(this, way) && trial?.result === 'won' && overwhelming(trial.mine, trial.theirs);
if (byWeight) result = 'won';
```

From there on the day is a day won: `how` is the way chosen, the `contest` event carries `'won'`, the tally counts a win. `sweep` stays false (not every test was won). With `k = byWeight ? WEIGHT_SPOILS : 1`, what the win brings is scaled:

- spoils: each good of `spoilsBy(matter, w, brings.share, false)` is multiplied by `k` and floored;
- favour: `Math.round((brings.favour ?? 0) * w * k)`;
- settlers: the figure R1b works out, and 0 when `byWeight`;
- knowledge: `Math.round((brings.knowledge ?? 0) * w * k)`, then the cap as R1b has it (no way that brings knowledge can be won by weight today; the line is for a later way);
- standing: scaled by `k`, and by weight held under the orbit for a rival not yet held. Inside the `if (rival && st)` that is there today:

```ts
let worth = brings.standing * k;
if (byWeight && st.hold === null) {
  const sway = swayOf(rival, { ...brings, standing: worth });
  const room = Math.max(0, ORBIT - 1 - st.standing);
  if (sway > room) worth = sway > 0 ? (worth * room) / sway : 0;
}
standing = wonOver(rival, st, { ...brings, standing: worth }, r.no);
```

  (`swayOf(def, brings)` and `wonOver` are R1b's, section 4 of its brief; `ORBIT` and `swayOf` are imported from `./region`.)
- renown for a first win, `army.beaten` and `army.how` are as for any win.

`ContestRecord` (`contest.ts:137-176`) gains `byWeight: boolean`. `readContest` in `src/core/save.ts` reads it as `v.byWeight === true`, beside `sweep` (`save.ts:541`, in `readContest` from line 518): a file without it reads false, whatever its version.

**In `forecastOf`** (`contest.ts:523-573`). `weighty(city, plan.way)` is worked out once, before the walk. The `walk` carries one more flag, whether the decisive beat was won, and at a leaf where `mine === theirs`, that flag is set, the city is weighty and `overwhelming(trial.mine, trial.theirs)` holds for the plan's decisive beat, the probability goes to `win` instead of `even`, and is also added to a new field. `Forecast` gains `byWeight: number`: the part of `win` that would be by weight. The forecast must count exactly the leaves `contend` turns, or forecast and play disagree. `won` (what a win would bring) stays the full win's figures.

**In `tell`** (`contest.ts`, R1b section 7): when `record.byWeight`, one sentence is appended to `telling.notes`, after the lines of `leanLines`: "The day stood even until the weight of the city's {aspect} told." `{aspect}` is `ASPECT_INFO[way.throws.aspect].name` in lower case.

**On the screens** (round-ui). The verdict table of R1b section 7.4 gains one row, read before the plain "won" row: `won` with `byWeight` gives the word **"Won by weight"** and the note "The day itself was even. The spoils are halved." The ledger shows the halved figures, which are simply what the record holds. On the choosing screen, in the pane of the way looked at, when `f.byWeight > 0` one line is added under the lines of `leanLines`: "Should the rest go against you, the weight of your {aspect} will still carry the day, for half the spoils." It is a line in words about what the city has, not a chance; `outlook()` reads `f.win`, which already includes the part.

## 4. The tables

### 4.1 What stands where

This is `GROUND` (section 3.1), with both peoples' names. A figure is the share of its home yield the building gives there; "home" is 1. A word is the reason it may not stand there.

| Building (valley; bay) | Town lot | Field | Bank (river bank; beach) | Wood (grove; pine wood) | Pit (clay bed; stone outcrop) |
|---|---|---|---|---|---|
| `house` Dwelling; House | home | 1, in a yard | 1, on the deck | 1 | 1, in a yard |
| `storehouse` Storehouse | home | 1, in a yard | 1, on the deck | 1 | 1, in a yard |
| `shrine` Shrine | home | 1, in a yard | 1, on the deck | **1.25**, the named pairing | 1, in a yard |
| `market` Market | home | 1, in a yard | 1, on the deck, **and 0.05 on its own rate**, the named pairing | 1 | 1, in a yard |
| `farm` Farm | 0.6 | home | 0.75, on the bank itself | 0.6 | 0.4 |
| `fishery` Fishery | needs water | needs water | home | needs water | needs water |
| `woodcutter` Woodcutter | 0.4 | 0.75, in a yard | no room | home | 0.4, in a yard |
| `brickyard` Brickyard; Quarry | 0.4 | 0.75, in a yard | no room | 0.4 | home |
| town legends: `garden`, `tower`; `labyrinth`, `tholos` | home | 1, in a yard | no room | 1 | 1, in a yard |
| water legends: `weir`; `beacon` | needs water | needs water | home | needs water | needs water |
| `wall` City wall | keeps its site | keeps its site | keeps its site | keeps its site | keeps its site |
| `ziggurat` Ziggurat; Great hall | keeps its site | keeps its site | keeps its site | keeps its site | keeps its site |

On the wall's site only the wall stands, and on the monument's only the monument: every other building is "keeps its site" there. Counted for the owner: on each map thirteen town lots, four fields, three woods and two pits each take seven buildings (and up to two town legends when their right is held); three banks each take six (and a water legend); the wall's site and the monument's take one each. No site but those two offers fewer than six.

The three reasons, and why each is physical:

1. **Needs water** (`'water'`): the fishery and the water legends put boats, jetties, a weir or a beacon in the water. Away from it there is none. A dry or pond fishery is left out (section 11).
2. **Keeps its site** (`'site'`): the wall is drawn to the length of its own site and the monument to its own rock or precinct, and the skyline is built round them.
3. **No room on the bank** (`'deck'`): the bank is 6.5 or 7 m deep. A town building stands there only on a platform built out over the water or the sand, and a platform carries a house, not a pit dug into it, a quarry face, a log yard or a terraced garden. The owner's words were "no pit or quarry on a built deck". The woodcutter and the four town legends are refused with them, because the critique names "a woodcutter or the Hanging Garden on a timber deck" as harm to the look and its plan gives the deck to town buildings only (section 7). That is the brief's reading of decision 13 and one step wider than the owner's words: the two were measured and would fit, so the lead may open them (section 11). The farm needs no platform: it tills the bank itself, which is why the refusal speaks of room and not of solid ground.

### 4.2 The yield off home ground, in the game's own figures

One figure a cell. What the player is shown is that figure applied to the level's own output, in the words `effects` uses today (`src/game/describe.ts:21-38`): a round's yield, through `perRound`.

| Building, level 1 | At home | Town lot | Field | Bank | Wood | Pit |
|---|---|---|---|---|---|---|
| valley farm (20 a minute) | 30 food a round | 18 | | 23 | 18 | 12 |
| bay farm (18) | 27 food a round | 16 | | 20 | 16 | 11 |
| woodcutter (36) | 54 timber a round | 22 | 41 | | | 22 |
| brickyard, quarry (30) | 45 brick or stone a round | 18 | 34 | | 18 | |
| shrine (14) | 21 favour a round | 21 | 21 | 21 | 26 | 21 |

These are for checking the panel against (`perRound(n * share)`); the code holds only the shares. The shares are starting values from the approved range of 40 to 75% and are a balance point (section 10.4). Three of them were raised after the verifiers' runs: the farm on a town lot from 0.4 to 0.6, and the woodcutter and the brickyard on a field from 0.5 to 0.75. At the first figures the owner's own example, "farms inside the walls with trades on the fields", did not reach the second epoch by round 24 on either map, and with farms on town lots at 0.4 the city starved on four of ten seeds in the bay: three hands on a town lot fed too few. At 0.6 nothing starved in any run. Nobody tunes a share further to pass: the tests chat measures the three odd cities (section 10) and the lead rules.

### 4.3 The art work for each pair, and the seats

What each away pair needs, beyond the recipe as it stands. "Seat" is `{ dx, dz }` in metres in the plot's frame; a pair with no seat sits at the origin. Every seat below was measured on the scratch copy with the map changes of section 3.2 made: for every site of the kind, at every level, with the site's own seed, the body is inside the fit rule and nothing below 2.6 m lands on a road, another site, a work or a canal.

The valley, `src/kit/two-rivers/seats.ts`:

| Building | Town lot | Field (yard) | Bank | Grove | Clay bed |
|---|---|---|---|---|---|
| `house` | home | (-0.8, 0) | deck; (-0.2, 1.8) with the `keep` box | (-0.7, 0.4) | yard; (-1.1, -0.1) with the `keep` box |
| `farm` | no seat; **clamp** | home | no seat, no deck; **clamp** | no seat | (0, -0.675) |
| `woodcutter` | (0.2, 0.1) | (-0.2, 0.1) | closed | home | yard; (0, -0.5) |
| `brickyard` | (0.1, 0); **the trim** | (0.1, 0) | closed | (0.5, 0) | home |
| `storehouse` | home | no seat | deck; (-0.1, 1.7) | (0, 0.5) | yard; (0, -0.3) |
| `shrine` | home | (-0.8, -0.5) | deck; (-0.1, 1.1) | (-0.5, -0.1) | yard; (0, -0.7) |
| `market` | home | (-0.4, -0.2) | deck; (-0.1, 1.6) | (-0.3, 0.3) | yard; (-0.3, -0.5) |
| `garden` | home | (0.1, 0.1) | closed | (0, 0.2) | yard; (0, -0.4) |
| `tower` | home | (0, -0.1) | closed | (0, 0.2) | yard; (0, -0.4) |

The bay, `src/kit/aegean/seats.ts`:

| Building | Town lot | Field (yard) | Beach | Pine wood | Stone outcrop |
|---|---|---|---|---|---|
| `house` | home | (0, 0.1) | terrace; (0, 1.3) | no seat | yard; (0, -1.3) |
| `farm` | no seat | home | no seat, no terrace; **clamp** | no seat | (0, -1.125) |
| `woodcutter` | (0, 0.1) | (0, 0.1) | closed | home | yard; (0, -1.1) |
| `brickyard` | no seat; **away form** | no seat; **away form** | closed | no seat; **away form** | home |
| `storehouse` | home | (0, 0.1) | terrace; (0, 1.3) | (0, 0.1) | yard; (0, -1.2) |
| `shrine` | home | (0, 0.1) | terrace; (0, 1.4) | (0, 0.1) | yard; (0, -1.1) |
| `market` | home | (-0.1, 0) | terrace; (0, 1.2) | (-0.1, 0) | yard; (-0.1, -1.3) |
| `labyrinth` | home | (0, 0.1) | closed | (0, 0.1) | yard; (0, -1.1) |
| `tholos` | home | (0.1, 0.1) | closed | (0.1, 0.1) | yard; (0.1, -1.1) |

Every away building on a field stands in the yard, whether or not the cell says so; the farm never does. The seats on a pit centre the building on the deepened rectangle, which is why their `dz` is negative.

The art work, pair by pair:

| Work | For which pairs | What it is | Where specified |
|---|---|---|---|
| Deepen a pit | everything on a clay bed or outcrop | valley: 11 by 7.5 becomes 11 by 8.85, centre moved 0.675 north, and the lane moves from z 6.2 to z 5.0. Bay: 10 by 7.5 becomes 10 by 9.75, centre moved 1.125 north | section 3.2, the maps |
| Move a bank site | town buildings on river-1; anything on clay-2 | river-1 from x -19 to -21; river-3 from x -52 to -54 | section 3.2 |
| Deepen field-3 (valley) | everything on it | 18 by 9 becomes 18 by 10, centre from z 16.2 to 16.7 | section 3.2 |
| The trim | valley brickyard on a town lot (and at home) | five coordinates, 0.2 to 0.4 m | section 3.2 |
| Clamp the farm | valley farm on a town lot and on the bank; bay farm on the beach (and a tidier bay farm on a town lot) | props placed by constants are brought inside the rectangle or left off whole; the valley's palms are planted inside and drawn taller | section 3.2 |
| The seat | fifty-three pairs | a move of at most 1.8 m; for the valley dwelling on clay and bank, the `keep` box, whose `z1` is 3.52 | this section, and section 3.2 |
| The field yard | every building but the farm on a field; every building but the farm and the brickyard on a pit | a court over the whole rectangle; on a field, an end fence or wall and a few things at the east end | `yard.ts`, section 3.2 |
| The bank deck | house, storehouse, shrine, market on the bank | valley: planks on piles, the site's width and 0.3 m more each side, 3.5 m out over the water. Bay: a stone terrace of the same outline over the sand | `deck.ts`, section 3.2 |
| Keep the scatter off the decks | the same four on the bank | `plotGap` in both `dressing.ts` counts the 3.5 m in front of a bank site as the site's; the bay's wrack keeps 0.5 m further from a beach site | section 3.2 |
| The away quarry | bay quarry on a town lot, a field, a pine wood | the quarry with its built rock left off | section 3.2 |

Measured before any clamp, for the record: the valley farm on a town lot is up to 2.60 m outside (level 4, lot-c1) and lands on a road and a neighbour; on the bank up to 1.30 m (levels 1 and 2), inside the wall's site on river-2; the bay farm on the beach up to 1.36 m, landing in the next beach site and, on shore-2, in the wall's site. Those are the only pairs of the table that do not fit as the recipes stand. Re-measured with every correction of this brief made (the lane at z 5.0, `LIFT` at 0.15, the `keep` box at 3.52, the two decks as given, the dressing edits): 740 models a people, and nothing fails but those farms.

### 4.4 The quarters

`QUARTERS` (section 3.1) with what the player reads. The lines in the last column are what `modLines` (`src/game/describe.ts:68-106`) makes of the rank's `mods`: no new words are written for them, and they come in `modLines`'s own order (what buildings produce, what every one of a kind gives, goods a round, knowledge, stores, favour held, knowledge kept, roofs, settling, crews, crews' work, cost, eating, barter). Names are in section 8.3. A rank's line replaces the line of the rank below it.

| Quarter | Count, at level 2 or above | What it gives, as the game will say it |
|---|---|---|
| shrines | 4 | Holds 100 more favour. People settle 15% faster |
| | 7 | Every shrine gives 6 food a round. Holds 100 more favour. People settle 15% faster |
| | 10 | Every shrine gives 6 food a round. Holds 200 more favour. People settle 25% faster. One more building crew |
| storehouses | 5 | Keeps 40 more unspent knowledge. People eat 5% less |
| | 8 | 10% more knowledge. Keeps 80 more unspent knowledge. People eat 10% less |
| markets | 3 | +9 food a round. +9 timber a round. Markets give 5% more for every trade |
| | 6 | +18 food a round. +18 timber a round. +9 brick a round. People settle 20% faster. Markets give 10% more for every trade |
| woodcutters | 4 | Crews do 8% more work each round |
| brickyards, quarries | 3 | Everything costs 4% less to build |
| farms | 5 | Farms produce 10% more |
| | 7 | Farms produce 20% more. People settle 20% faster |
| dwellings, houses | 11 | 1 more person under every roof |
| | 14 | 2 more people under every roof. One more building crew |
| fisheries | none | there are three banks |

The bay reads "stone" where the valley reads "brick". "Markets give" is the line city-ui changes from "The market gives" (section 3.4).

How each quarter is shown. Required: the named banner in the top bar and in the panel (section 6). Left out of this stage unless a kit chat finds it cheap and the lead agrees: dressing in the streets between the buildings of a quarter (a processional way between shrines, awnings between markets). It is listed in section 11.

The figures are starting values and a balance point (section 10.4). Four notes on them:

- **The shrines' food is meant**: it lets a city of shrines feed itself with fewer farms, which is what makes it a strategy and not a handicap. By the quarter alone, seven shrines give 42 food a round, about a level 1 field and a half. It is paid to every shrine with its hands, first levels among them, so it rewards the count and not the level. And it stacks with a discovery the valley has today: with Temple Economy known (8 food a minute from every shrine, `two-rivers/techs.ts`) ten shrines give 180 food a round between the two. In the verifiers' runs the city of shrines ran at more than 200 food a round to the good, with favour past 1,400 that it could not spend, and was not the stronger for it. Its net food at round 30 is reported (section 10.2).
- **The markets' goods** are there because the rate is capped at 0.95 and a trading city reaches the cap with one great market (section 3.4): without them both ranks would give nothing in the second epoch. The 6 brick a minute of the second rank is small beside what a city of markets buys.
- **The storehouses' ranks are weak** beside a discovery of today: Tally Tokens gives 4 knowledge a minute for every storehouse with its hands at any level, so ten raised granaries add 60 knowledge a round, and open ground gives that line twenty-five sites where it had thirteen. The quarter does not change that and does not make upgrading them worth it. The lead rules (section 10.4).
- **The woodcutters' and brickmakers' ranks are halved** from the first draft, and the counts kept (section 3.5).


### 4.5 The edge, against the neighbours

All figures here are checked against R1b's code as built (af3ec0a: `resistanceOf`, `PLAIN` 1.1 and `PROUD` 1.3 in `src/core/region.ts`; `throwOf`, `backingOf` and `HOME` in `src/core/contest.ts`; the packs' `ways.ts`) and against the packs' discoveries, which R1b did not change. A trial is overwhelming when the city's figure reaches `max(3 * theirs, theirs + 10)`. A day is won by weight only when the city also holds the second rank of the way's quarter (section 3.6).

What the figure must reach:

| Neighbour, way | Their resistance | The city's figure must reach | After three growths |
|---|---|---|---|
| epoch I, either people: herders or raiders, by awe | 1.5 | 11.5 | 14.5 against 4.5 |
| epoch I, valley: Ubara, by awe | 2.5 | 12.5 | 16.5 against 5.5 |
| epoch I, valley: marsh raiders, by terms | 4.5 | 14.5 | 22.5 against 7.5 |
| epoch I, valley: Ubara, by bounty (proud) | 3.58 | 13.58 | 22.4 against 7.48 |
| epoch I, bay: Halia, by awe | 3 | 13 | 18 against 6 |
| epoch I, bay: sea raiders, by terms | 4.5 | 14.5 | 22.5 against 7.5 |
| epoch I, bay: sea raiders, by trade (proud) | 3.9 | 13.9 | 23.4 against 7.8 |
| epoch II, valley: Keshur, by awe | 7.5 | 22.5 | 31.5 against 10.5 |
| epoch II, valley: Dur-Sharri, by terms | 9 | 27 | 36 against 12 |
| epoch II, valley: Keshur, by trade (proud) | 8.13 | 24.4 | 36.1 against 12.03 |
| epoch II, valley: Dur-Sharri, by great works (proud) | 10.08 | 30.2 | 41.9 against 13.98 |
| epoch II, valley: Keshur, by bounty (not proud) | 6.88 | 20.6 | 30.5 against 10.18 |
| epoch II, valley: The Landing, by bounty or trade (not proud) | 6.6 | 19.8 | 29.7 against 9.9 |
| epoch II, valley: Dur-Sharri, by bounty or trade (not proud) | 8.53 | 25.6 | 35.5 against 11.83 |
| epoch II, bay: Karum, by awe | 5 | 15 | 24 against 8 |
| epoch II, bay: Akra, by awe | 7 | 21 | 30 against 10 |
| epoch II, bay: The Lion Gate, by terms | 9 | 27 | 36 against 12 |
| epoch II, bay: Karum, by bounty (proud) | 6.83 | 20.5 | 32.2 against 10.73 |
| epoch II, bay: The Lion Gate, by great works (proud) | 10.08 | 30.2 | 41.9 against 13.98 |
| epoch II, bay: Akra, by bounty or trade (not proud) | 7.15 | 21.45 | 31.35 against 10.45 |
| epoch II, bay: The Lion Gate, by bounty or trade (not proud) | 8.53 | 25.6 | 35.5 against 11.83 |

What a city's figure is made of (`src/core/fortune.ts`, `LINEAGE_ASPECT`, and R1b section 5): a shrine or a storehouse counts 0.75 a level, the best market 1.5 a level and each other market 0.5, a farm or fishery 0.3, a dwelling 0.2, the monument 1.5, each with its hands; a discovery in the aspect's tree counts 1 and each further rank a half; a mastery 2; companies of singers or heralds up to 3, or for a party of people one for each of up to three things the way names (`party.more`); `HOME` 1.5 when the matter suits the way. A whole tree, with the mastery of each tier, is worth, in the first epoch and in both: faith 8 and 15 in both peoples; statecraft 8 and 16 in the valley, 7 and 14 in the bay; trade 7 and 14 in the valley, 8 and 16 in the bay; agriculture 8 and 16; architecture 7 and 14.

The cities:

| City | Second rank of the quarter | By | Figure | Overwhelming against | Won by weight |
|---|---|---|---|---|---|
| a rounded city: one shrine at level 2, two discoveries of faith | no | awe | 3.5 | nobody | never |
| three shrines at level 2, the first tier of faith and its mastery | no | awe | 12.5 | Ubara, and every band of the first epoch | never: this is the city the first draft would have let win |
| five temples at level 4, the whole tree, three companies of singers | no (the first rank) | awe | 33 | everybody, grown or not | never: five do not |
| seven shrines at level 2, no discovery of faith | yes | awe | 10.5 | nobody; in a matter of faith (12) the bands of the first epoch | only on those days |
| seven shrines at level 2, three discoveries of faith | yes | awe | 13.5 | every neighbour of the first epoch (Halia 13) | yes |
| seven shrines at level 2, five discoveries, in the second epoch | yes | awe | 15.5 | Karum only (15) | against Karum |
| seven shrines at level 2, the whole tree | yes | awe | 25.5 | every neighbour of the second epoch that has not grown (Keshur 22.5) | yes |
| seven temples at level 4, the whole tree | yes | awe | 36 | everybody, after three growths too (31.5) | yes |
| eight storehouses at level 2, four discoveries of statecraft | yes | terms | 16 | every neighbour of the first epoch (the raiders 14.5) | yes |
| eight storehouses at level 2, the whole tree | yes | terms | 28 valley, 26 bay | every neighbour of the second epoch in the valley, Dur-Sharri (27) too; in the bay all but The Lion Gate (27), and it too with three companies of heralds | yes |
| eight great magazines, the whole tree | yes | terms | 40 valley, 38 bay | everybody, after three growths too (36) | yes |
| six markets at level 2, the first tier of trade, three bands (Barter, Reed Boats and Pack Donkeys; Barter, Longboats and Pack Mules, all of the first tier) | yes | trade | 16 valley, 17 bay | every neighbour of the first epoch (the sea raiders 13.9) | yes |
| one great market, the whole tree, three bands | no | trade | 23 valley, 25 bay | everybody ungrown but Keshur (24.4) and Dur-Sharri (25.6) in the valley, and The Lion Gate (25.6) in the bay | never: one market is no quarter |
| six great markets, the whole tree, three bands | yes | trade | 33 valley, 35 bay | everybody ungrown (25.6 at most); after three growths not Keshur (36.1) or Dur-Sharri (35.5) in the valley, nor The Lion Gate (35.5) in the bay | yes |
| seven farms and two fisheries at level 2, the first tier of agriculture and its mastery | yes | bounty | 13.4 | every neighbour of the first epoch but Ubara (13.58); Ubara in a matter of plenty (14.9) | yes |
| seven estate farms and three fish quays at level 4, the whole tree, three bands | yes | bounty | 31 | everybody ungrown (25.6 at most); after three growths not Dur-Sharri or The Lion Gate (35.5), Karum (32.2) or Akra (31.35) | yes |
| eight houses at level 4, the monument at its third level, the whole tree, three bands | no | great works | 27.9 | everybody but Dur-Sharri and The Lion Gate | never: eight are no quarter |
| fourteen houses at level 4, the monument at its third level, the whole tree, three bands | yes | great works | 32.7 | everybody ungrown (Dur-Sharri and The Lion Gate 30.2); after three growths all but The Landing (35.1), Akra (37.05), Dur-Sharri and The Lion Gate (41.9) | yes |

So, with the quarter as a condition, the edge is within reach of the five cities the quarters name (shrines, storehouses, markets, farms, houses) once each has also learnt its own tree, and of no other: of nothing a rounded city builds, and of nothing a learned city builds with an ordinary count of buildings. It never fires by arms or by learning. What is left unbounded is time: a city of the kind, once made, wins by weight on most of its even days for the rest of the run, against neighbours that have grown as well as those that have not. The tests chat measures how often it fires in the three odd cities and in the balanced city (section 10), and the lead rules on it before round-ui writes a word.


## 5. The save

R1b takes version 8. This stage is **version 9**: `SAVE_VERSION = 9` (`src/core/save.ts:32`), set in sub-stage 3. A file of a later version is refused as now (line 63), so a city saved with a shrine in the fields cannot be opened by an older build and lose it.

- **No shape changes in sub-stages 1 to 5.** `CityState` is as R1b leaves it. Quarters are derived; a plot still holds `building`, `level` and `damaged`. A version 8 file loads unchanged, and so does a version 7 one as far as R1b lets it.
- `src/core/save.ts:86`, in the plots loop of the reader (from line 81): the line becomes `if (!heritage.standsOn(building, def.kind)) continue;`. The import at line 1, `import type { BuildingDef } from '../data/buildings';`, is used by that line alone and is deleted with it: left in, it is an unused import and `npx tsc --noEmit` fails (`noUnusedLocals`).
- **A building on the wrong ground in an old file.** No file written by the game holds one, because the old reader dropped it. If one does (a file edited by hand, as `tests/city.test.ts:309-322` makes), nothing happens to it: it is now allowed, and it is kept wherever section 4.1 lets it stand. It is dropped, as before, only where it may not stand at all (a fishery on a town lot).
- **Several markets in a file of version 8 or older**: there are none. A file of version 9 with several is read as it is.
- Sub-stage 6 adds one field inside `round.contest`, `byWeight`, read as false when it is missing. The version stays 9.
- `tests/round.test.ts:591` and `tests/ways.test.ts:627` assert `SAVE_VERSION` (8 after R1b): core changes both to 9.

## 6. The panel and the top bar

City-ui, wave 4. R1b adds lines to the side panel ("Opens a way: ...", "Adds to a way: ..."): they stay on every row and card that shows them, home or away, but are read against the city (ruling 11).

### 6.1 An empty site

`src/game/ui/SidePanel.tsx:38-77`, the branch for a plot with no building. The list is `city.options(plotId)` (section 3.3), in three groups. Each group has its small heading only when it has a row.

1. **"At home here"**: the `home` rows. Each is today's full card, unchanged (53-74): eyebrow for a legend, the first level's name, the blurb, the effects, the cost, the Build button, the reason.
2. **"Can also stand here"**: the `away` rows, compact. Each row has, in this order:
   - the first level's name as its heading (`h.level(id, 1).name`), and the legend's eyebrow when it is one;
   - **its yield here**, as the game shows yields: the list `effectsOn(h, first, option.share, pairing barter)` (section 6.4), which is today's effects list with the output scaled. So a farm on a town lot reads "18 food a round", "3 workers";
   - **one line saying how that compares** (section 8.2): "Here it gives 60% of what it gives on its own ground, a field.", or "It does as well here as on a town lot.", or the pairing's name and words;
   - when the share is below 1 and the level needs workers, one more line, so that the player is not caught by the staffing order (section 3.3): "When hands are short it still takes its turn as any {name} does, whatever it gives here." `{name}` is `b.name` in lower case: "as any farm does", "as any quarry does";
   - for a market, when the city already has a market and its rate is at the cap (`city.economy.barter >= MAX_BARTER`): "The rate is as good as it gets: 95%. Another market adds to the city's trade, not to its rate." The figure is `MAX_BARTER` as a whole percentage;
   - when `option.under` is set, the people's sentence for it (`h.standing[option.under]`): "It stands on a timber deck built out over the water.";
   - the cost (`<Cost cost={city.cost(id, 1)} city={city} crew />`), the Build button and `<Reason>`, as on a card.
   - It has no blurb: that is what keeps it compact.
3. **"Cannot stand here"**: the `closed` rows. Each is one line: the building's name (`b.name`), and `option.reason` under it. No button.

On the wall's and the monument's site there is one home card and, under it, one plain line: "Nothing else can stand here."

The yields shown are figures, as everywhere else in the city screens. The R1b ruling that odds are said in words does not apply to them.

### 6.2 A site with a building

`SidePanel.tsx:79-154`. With `share = h.yieldOn(id, def.kind)`:

- the effects of the standing level and of the next-level card (130-149) are `effectsOn(h, level, share, pairing barter)`;
- line 118, "Discoveries add {n}% to what it produces", becomes "Discoveries and quarters add {n}% to what it produces": `boost` reads the city's `mods`, and a quarter's share of them (the farms') is now in it;
- when the building is not on its home ground, one line under the level's name, the same line the empty-site row shows (section 8.2), the `standing` sentence when it has one, and the line about its turn when its share is below 1 and it needs workers (section 6.1);
- the staff line (119-124) is unchanged. When the building needs hands and has fewer than it needs, one line is added under it: "With too few hands it counts for less in the city's name.";
- `<Barter>` (128, 200-248) shows on every market, as it does on the one today. When the city has more than one market it gains one line above the rates: "{n} markets. They trade at the best one's rate, and give 3% more for every trade for each of the others that has its hands." The figure is `MARKET_STEP` as a whole percentage; city-ui writes 3 and the lead changes it with the constant. When the rate is at the cap (`city.economy.barter >= MAX_BARTER`) it gains one more: "The rate is as good as it gets: 95%.";
- **the quarter** (section 6.3), when the building's lineage has one.

### 6.3 Quarters: the banner

Required in two places.

**In the panel**, on any building whose lineage is a `QuarterId`, a block under the effects, from `city.quarters()`:

- when the rank is above 0: the rank's name as a heading (`h.quarters[id].ranks[rank - 1]`), the people's one line of words (`h.quarters[id].words`), and the rank's `modLines` as an effects list. The lines are the quarter's own figures. What "every shrine gives" is scaled by the ground like the rest of a shrine's yield, so a shrine in the wood gives a quarter more of it (7.5 food a round for the quarter's 6): the building's own effects list is where the player reads what this one gives here, and the block does not repeat it;
- always, one line of progress, in figures: "{count} {many} past their first level." followed by "At {next} they are called {next rank's name}." when there is a next rank. `{many}` is `b.many` in lower case: "3 shrines past their first level. At 4 they are called Temple quarter.";
- nothing at all when the count is 0.

**In the top bar** (`src/game/ui/Hud.tsx`, `TopBar`, line 70): directly after the epoch chip (the `button.epoch-chip` at line 106), one chip for each quarter held, in `QUARTER_IDS` order, showing the rank's name. Its `title` is the words and the mod lines joined with full stops. It is not a button and is not gold: gold is for things that can be pressed (`docs/STYLE.md`). Nothing is rendered when no quarter is held, so the bar of a city without one is as it is today. While the party sets out (`game.marching`) the bar shows the city as it stood before the contest (the `before` at line 74): the chips are read from the live city all the same, since a quarter cannot change during the setting-out.

**A toast** (shell, `src/game/game.ts`, beside the `built` case at line 501), for the `quarter` event: when `rank > from`, tone good, "{name}. {mod lines joined with '. '}."; when `rank < from`, tone bad, "Lost: {the name of the rank it fell from}."

### 6.4 `describe.ts`

`src/game/describe.ts` (city-ui):

```ts
/** What a level gives on ground where it yields `share` of its home yield, as short phrases. `barter` is added to a market's own rate. */
export function effectsOn(h: Heritage, def: LevelDef, share: number, barter?: number): string[];
/** How a building does on this kind of ground, in one line; '' on its home ground. Section 8.2 has every form. */
export function groundLine(h: Heritage, id: BuildingId, kind: PlotKind): string;
```

`effectsOn` is `effects` (21-38) with two differences: an output line reads `perRound(n * share)`, and the barter line reads `Math.round((def.barter + (barter ?? 0)) * 100)`. `effects(h, def)` stays and is `effectsOn(h, def, 1)`.

### 6.5 The fortune screen

`src/game/ui/Fortune.tsx:421`. The line "The right is held. Raise it on a {ground}." becomes, for a legend at home on the bank, "The right is held. Raise it on a {bank}."; for any other, "The right is held. Raise it on any building ground but the {bank}." `{bank}` is `h.grounds.river.name` in lower case: "river bank", "beach". "Building ground" leaves out the wall's site and the monument's, which take nothing else.

## 7. The look

Upgrade graphics are the point of the game, and nothing in this stage may make a building look wrong where it stands. Every case the critique lists under "Harm to the look", and what is done about it:

| The harm | How it is met or forbidden |
|---|---|
| A clay pit or a quarry outcrop on a timber deck over the river | Forbidden: the brickyard's cell on the bank is `'deck'` (reason 3) |
| A woodcutter on a deck | Forbidden, the same cell. This is wider than the owner's "no pit or quarry on a built deck" and is the lead's to confirm (section 4.1). A woodcutters' wharf is left out (section 11) |
| The Hanging Garden, or any town legend, on a deck | Forbidden, the same cell, and the lead's to confirm in the same way |
| A 4.6 m built outcrop in a street | Met: off its outcrop the bay quarry is drawn in its away form, with no built rock (section 3.2) |
| A 9 m house lost in an 18 by 12 rectangle of tilled soil, which is baked into the terrain | Met: every building but the farm stands on a field in a yard, a court of beaten earth over the whole rectangle, fenced or walled at its ends (section 3.2). The same court covers the dug clay of a pit. It covers the rectangle and no more: a fringe of tilled soil about 0.4 m wide, and a halo of dug clay up to 3 m wide round a pit, remain round it, and the lead looks at them. The court stands 0.15 m proud so that the bay's uneven fields do not show through it |
| The deck against the boats spot | Met: river-1 moves 2 m west; the deck's side is 0.2 m clear of the spot. The fit test now holds every deck's outline off every road, site and work (rule 6, section 9.6). As measured: river-1's deck is 0.20 m from the boats spot, river-2's 0.90 m from the wall's site, shore-1's 0.70 m from shore-2, and shore-2's 0.10 m from the wall's site, which is the tightest on either map |
| A quarter turn that faces a building north on the rotated lots | Forbidden: no seat turns anything (section 3.2) |
| A building cut through by its site's edge, or by a fence | Forbidden by rule: a seat moves a whole model; a `keep` box leaves off whole parts, never a piece of one; a clamp moves or leaves off whole props; the yard's fences stand at the ends, 0.5 m and more clear of anything a building reaches. One thing a `keep` box does leave is a fence that ends in the air: the side run of the valley dwelling's fence at level 2, on a clay bed and on the bank. The lead looks at it (section 10.3, A) |
| A building's props in the road, in a neighbour's site, on a work or in the canal | Forbidden by the fit test's third rule, for every away pair (section 9.6). Home pairs keep today's rule, as today |
| A building's props hovering beside its yard or deck | New with this stage, and looked at: a building on a yard or a deck is lifted 0.15 m, and a prop of it that stands outside the court stands on air by as much. The worst are on the valley's clay beds (storehouse, dwelling and market, up to 0.7 m beyond the yard). If the lead finds it wrong the remedy is a `LIFT` for each people (section 3.2) |
| Reeds and stones growing through a deck | Met: the scatter keeps clear of the 3.5 m a deck may cover, and the fit test holds it (section 9.6) |
| Level-1 spam that never upgrades: "a field of reed huts" | Met only in part, in the rules and not in the art. A first level counts toward no quarter (section 3.5), a building with no hands counts half (section 3.3), further markets count a third, and the contest edge asks for the quarter (section 3.6): so a field of first levels earns no name and no win by weight. **It is still paid for what it is.** A reed house is 5 roofs for 20 timber where a second level adds 3 for 30, houses need no hands, and seven of them meet the gate's forty people for 140 timber; a reed shrine or a raised granary with its one hand counts 0.75 toward its aspect for 40 or 50 timber, where each upgrade buys the same 0.75 for 80 goods and more. What made players upgrade was the shortage of town lots, and open ground gives town buildings twenty-five sites where they had thirteen. That is accepted for this stage and said to the owner; it is measured (how many first levels each odd city stands at, section 10.2); and the remedies not built are in section 11 |
| Dressing stripped from ground that can now be built on | Not stripped, but for one strip, and redrawn. Nothing is taken from open ground except the 3.5 m of bank in front of each bank site, which is kept clear so that no reed or stone stands inside a deck or the house on it; a fishery at home stands over the same ground. And because the scatter is one seeded stream that keeps clear of the sites, moving seven sites and widening three makes it fall differently on both maps: the valley's is new from its first reeds on (163,440 vertices for 169,602 at HEAD), the bay's from about two thirds of the way through (87,048 for 88,644). The lead looks at both maps empty, beside a picture of today's (section 10.3, A) |
| An all-in city repeats one model, varied only by its seed | Accepted for this stage, and said to the owner: ten shrines are ten of the same shrine. Variants for repeated models, and the branches of PLAN 7.1, are left out (section 11) |
| The valley brickyard's pit dug in a street or a grove | Kept, and looked at: a shallow pit is no hill. If the lead finds it wrong, the remedy is an away form like the quarry's, as a follow-up |
| A farm on a beach | Kept, and looked at: it is a strip of tilled earth above the tide line, clamped to the site |
| The balanced city changed | Forbidden, but for what section 2 lists: a home pair is drawn by the same recipe with no seat and nothing under it. The changes on home ground are the valley brickyard's trim, the pits' depth, a fishery or the weir on river-1 or river-3 standing 2 m further west, a farm on the valley's field-3 drawn for a field 1 m deeper, and the scatter round everything |

The lead looks at every one of these (section 10). A kit chat that finds a pair it cannot make look right says so and stops; it does not ship it.

## 8. The words

Every string the stage adds or changes. Plain British English, sentence case. None of them is a number of chance.

### 8.1 Refusals

From `Heritage.refusal` (section 3.1). `canBuild` returns them, the toast shows them, and the panel's closed rows show them. Every form, with examples:

| Reason | Form | Examples |
|---|---|---|
| water | `{Subject} needs water. It can stand only on a {bank}.` | "A fishery needs water. It can stand only on a river bank." "A fishery needs water. It can stand only on a beach." "The Great Weir needs water. It can stand only on a river bank." "The Beacon Tower needs water. It can stand only on a beach." |
| deck | `{Subject} needs more room than a {bank} has. Only a house, a store, a shrine or a market is built out from it on a platform.` | "A brickyard needs more room than a river bank has. Only a house, a store, a shrine or a market is built out from it on a platform." "A quarry needs more room than a beach has. Only a house, a store, a shrine or a market is built out from it on a platform." "A woodcutter needs more room than a river bank has. ..." "The Hanging Garden needs more room than a river bank has. ..." |
| site, the wall or the monument asked for elsewhere | `{Many} keeps its own site.` | "The wall keeps its own site." "The ziggurat keeps its own site." "The great hall keeps its own site." |
| site, something else asked for on the wall's or the monument's site | `Nothing but {many} can stand here.` | "Nothing but the wall can stand here." "Nothing but the ziggurat can stand here." "Nothing but the great hall can stand here." |

`{Subject}` is the building's name after "A " in lower case ("A dwelling", "A quarry"), or a legend's name as it is. `{bank}` is `grounds.river.name` in lower case. `{Many}` is `BuildingDef.many`; `{many}` is the same in lower case. The old refusal "A ... cannot be built on this ground." is gone. The sentence for the bank does not say "needs solid ground": the farm stands on the same bank, and the panel would contradict itself.

### 8.2 How a building does on this ground

`groundLine(h, id, kind)` (section 6.4), with `home` the building's home ground's name in lower case (`h.grounds[b.kind].name`) and `share = h.yieldOn(id, kind)`. The first form that holds:

| When | Line | Examples |
|---|---|---|
| on its home ground | `''` | |
| the pair is a named pairing | `{pairing name}. {pairing words}` | "Shrine in the grove. A shrine among old trees gives a quarter more of all it gives." |
| `share < 1` | `Here it gives {share as a whole percentage}% of what it gives on its own ground, a {home}.` | "Here it gives 60% of what it gives on its own ground, a field." "Here it gives 75% of what it gives on its own ground, a field." "Here it gives 75% of what it gives on its own ground, a pine wood." "Here it gives 40% of what it gives on its own ground, a stone outcrop." |
| otherwise | `It does as well here as on a {home}.` | "It does as well here as on a town lot." |

What it stands on, `standing`:

| | `deck` | `yard` |
|---|---|---|
| valley | "It stands on a timber deck built out over the water." | "It stands in a yard of beaten earth." |
| bay | "It stands on a stone terrace built out over the sand." | "It stands in a yard of beaten earth." |

The pairings, `pairings`:

| | `sacred-grove` | `harbour-market` |
|---|---|---|
| valley | name "Shrine in the grove"; words "A shrine among old trees gives a quarter more of all it gives." | name "Quay market"; words "Boats tie up at its door: it gives 5% more for every trade than a market elsewhere." |
| bay | name "Sacred grove"; words "An altar among the pines gives a quarter more of all it gives." | name "Harbour market"; words "Ships are beached at its door: it gives 5% more for every trade than a market elsewhere." |

The shrine's 1.25 scales everything the shrine yields by working: its favour, and the food a discovery or a quarter makes every shrine give. That is why the words say "all it gives" and not "favour". The market's 0.05 is on its own rate, and the city trades at its best market's rate: the row's effects list shows it ("Barter at 55%").

Panel headings and lines (section 6): "At home here"; "Can also stand here"; "Cannot stand here"; "Nothing else can stand here."; "When hands are short it still takes its turn as any {name} does, whatever it gives here."; "With too few hands it counts for less in the city's name."; "Discoveries and quarters add {n}% to what it produces"; "{n} markets. They trade at the best one's rate, and give 3% more for every trade for each of the others that has its hands."; "The rate is as good as it gets: 95%."; "The rate is as good as it gets: 95%. Another market adds to the city's trade, not to its rate."; "{count} {many} past their first level."; "At {next} they are called {name}." One thing is said one way throughout: a better rate is "{n}% more for every trade", the words `modLines` has today, never "points" and never "{n}% better".

### 8.3 The quarters

`quarters` in each pack's `index.ts`. One name a rank, lowest first; one line of words a quarter.

The valley:

| Quarter | Names | Words |
|---|---|---|
| `shrine` | "Temple quarter"; "Sacred precinct"; "City of the gods" | "So many shrines that the streets between them are never without a procession." |
| `storehouse` | "Granary row"; "The great stores" | "Stores enough that somebody must count them, and nothing spoils uncounted." |
| `market` | "Merchants' quarter"; "Caravan city" | "With this many stalls, every caravan on the road turns in." |
| `woodcutter` | "Timber yards" | "Seasoned timber is always to hand, and no crew waits for it." |
| `brickyard` | "Brickmakers' quarter" | "Brick is made faster than it can be laid, and everything is cheaper for it." |
| `farm` | "The breadbasket"; "Land of barley" | "Farm beside farm, sharing ditches, oxen and hands at harvest." |
| `house` | "Crowded quarter"; "The great town" | "Roof against roof: there is always room for one more, and a neighbour to lend a hand." |

The bay:

| Quarter | Names | Words |
|---|---|---|
| `shrine` | "Sanctuary"; "Sacred way"; "Holy city" | "So many altars that the smoke of one offering meets the next." |
| `storehouse` | "Magazine row"; "The great stores" | "Jars enough that somebody must count them, and nothing spoils uncounted." |
| `market` | "Merchants' quarter"; "Trading port" | "With this many stalls, every ship in the bay puts in." |
| `woodcutter` | "Timber yards" | "Seasoned timber is always to hand, and no crew waits for it." |
| `brickyard` | "Stonecutters' quarter" | "Stone is cut faster than it can be laid, and everything is cheaper for it." |
| `farm` | "The breadbasket"; "Land of oil and barley" | "Farm beside farm, sharing terraces, oxen and hands at harvest." |
| `house` | "Crowded quarter"; "The great town" | "Roof against roof: there is always room for one more, and a neighbour to lend a hand." |

Toasts: "{name}. {mod lines}." on gaining a rank ("Temple quarter. Holds 100 more favour. People settle 15% faster."); "Lost: {name}." on losing one.

### 8.4 The grounds

`grounds` in each pack's `index.ts` (core, wave 3). Names do not change. The blurbs of the five building grounds become (the wall's and the monument's stay):

| | Valley (`two-rivers/index.ts:33-41`) | Bay (`aegean/index.ts:33-41`) |
|---|---|---|
| `lot` | "Level ground inside the valley. Houses, shrines, stores and markets belong here. A farm or a workshop can be squeezed in, and gives less." | "Level ground in the lower town or on the terrace above it. Houses, shrines, stores and markets belong here. A farm or a workshop can be squeezed in, and gives less." |
| `field` | "Good soil outside the wall, within reach of river water. Farms give most here. Anything else stands in a yard." | "Thin soil outside the wall: enough for barley, and for olives. Farms give most here. Anything else stands in a yard." |
| `river` | "A firm stretch of bank. Boats need it. A house, shrine, store or market can stand on a deck over the water, and a farm on the bank itself." | "Firm sand above the tide line. Boats need it. A house, shrine, store or market can stand on a terrace over the sand, and a farm on the strip behind it." |
| `grove` | "Poplar and tamarisk under the northern hills. Woodcutters give most here. Anything else can be built among the trees." | "Pines under the northern hills: straight timber, and pitch. Woodcutters give most here. Anything else can be built among the trees." |
| `clay` | "River clay, the stuff the city will be made of. Brickyards give most here. Anything else can be built on the bed." | "Good pale limestone close under the turf, west of the upper town. Quarries give most here. Anything else can be built on the rock." |

### 8.5 The legends' cards

The last sentence of four cards changes; the two water legends' cards stay ("...can be raised on a river bank.", "...can be raised on the shore.").

| File and line | Now ends | Becomes |
|---|---|---|
| `src/data/heritages/two-rivers/cards/legendary.ts:16` | "The Hanging Garden can be raised on any town lot." | "The Hanging Garden can be raised on any building ground but the river bank." |
| `src/data/heritages/two-rivers/cards/legendary.ts:25` | "the Star Tower can be raised on any town lot." | "the Star Tower can be raised on any building ground but the river bank." |
| `src/data/heritages/aegean/cards/legendary.ts:16` | "The Labyrinth can be raised on any town lot." | "The Labyrinth can be raised on any building ground but the beach." |
| `src/data/heritages/aegean/cards/legendary.ts:34` | "The Beehive Tomb can be raised on any town lot." | "The Beehive Tomb can be raised on any building ground but the beach." |

The longest of the four is then 152 characters, under the 170 that `tests/cards.test.ts:80` allows.

### 8.6 The edge (sub-stage 6)

- Verdict word: "Won by weight". Its note: "The day itself was even. The spoils are halved."
- The sentence in the telling's notes: "The day stood even until the weight of the city's {aspect} told." ("...of the city's faith told.", "...of the city's order told.", "...of the city's trade told.", "...of the city's plenty told.", "...of the city's works told.")
- The line on the choosing screen: "Should the rest go against you, the weight of your {aspect} will still carry the day, for half the spoils."

R1b's line "nowhere a word about weight" is about the weights of the tests, which stay unspoken. "By weight" here is the weight of what the city has built, and is the owner's own idea of the edge.

## 9. Who builds what

Each job below is its own chat in this project, on a cheaper model, working from this brief. Nobody edits a file that is not theirs. **Nobody commits, stashes, checks out, restores or resets.** Nobody installs anything. Node is not on PATH on the build machine: put the portable Node folder, `C:\Users\sam\tools\nodejs`, first on PATH before anything else (in Bash, `export PATH="/c/Users/sam/tools/nodejs:$PATH"`).

**No build chat opens a browser, and none starts a server.** Every look in a browser is the lead's. Section 10 lists what the lead will look at, so that each chat knows what it will be judged on. Each chat is checked by `npx tsc --noEmit`, `npx vitest run` and `npx vite build` only.

**Every chat builds into a scratch folder of its own.** `vite.config.ts` sets no `outDir`, so a plain build empties and writes the project's one `dist/`. Each chat runs `npx vite build --outDir <a scratch folder of its own, outside the project> --emptyOutDir` and never writes `dist/`. A build compiles every chat's files, half-edited ones among them: a failure in a file the chat does not own is reported and is not a failure of its own job.

**Nobody tunes a constant to pass a test or to reach a pace.** A chat that sees a figure it does not like reports the figure and stops. The lead rules.

### 9.1 The files

| Chat | Owns in this stage |
|---|---|
| core | `src/core/{city,contest,fortune,save}.ts`, `src/data/heritage.ts`, `src/data/buildings.ts`, `src/data/map.ts` (no change expected), `src/data/heritages/*/index.ts`, `tests/round.test.ts`, `tests/contest.test.ts`, `tests/ways.test.ts`, `tests/helpers.ts` (no change expected). In wave 3 only: the market's two lines in each pack's `buildings.ts`. NEW: `src/data/ground.ts`, `src/data/quarters.ts`, `tests/open.test.ts` |
| kit-valley (new chat) | `src/kit/two-rivers/**`, `src/kit/model.ts`, every other file directly under `src/kit/` but `parties.ts` (no change expected: a change needs the lead's word), `src/data/heritages/two-rivers/map.ts`, `src/data/heritages/two-rivers/buildings.ts` (core's in wave 3), `src/data/heritages/two-rivers/cards/legendary.ts`, `src/gallery/**`. NEW: `src/kit/seat.ts`, `src/kit/two-rivers/{seats,deck,yard}.ts` |
| kit-bay (new chat) | `src/kit/aegean/**`, `src/data/heritages/aegean/map.ts`, `src/data/heritages/aegean/buildings.ts` (core's in wave 3), `src/data/heritages/aegean/cards/legendary.ts`. NEW: `src/kit/aegean/{seats,deck,yard}.ts` |
| valley | `src/game/{scene,weather,townsfolk,markers}.ts`, `src/render/**` (no change expected) |
| city-ui | `src/game/ui/{Hud,SidePanel,Fortune,parts}.tsx`, `src/game/describe.ts`, `src/game/game.css` |
| shell | `src/game/game.ts`, `src/game/store.ts` |
| round-ui | `src/game/ui/Round.tsx`, `src/game/ui/round.css` |
| tests | every `tests/*.test.ts` but round, contest, ways and open; `tests/helpers.ts` by adding only. NEW: `tests/ground.test.ts`, `tests/odd.test.ts` |
| host-ui | nothing in this stage |

No file is under two chats in the same wave. Three files change hands between waves, and no others. `tests/helpers.ts`, as in R1b: it is core's in waves 1, 3 and 5 (no change expected) and the tests chat's, by adding only, in waves 2, 4 and 6. And each pack's `buildings.ts` (`src/data/heritages/two-rivers/buildings.ts`, `src/data/heritages/aegean/buildings.ts`): they are the kit chats', and in wave 3 alone core holds both, for the market's two lines in each, so that core's own tests of several markets can pass in core's own wave; the kit chats do not open them in wave 3. `src/kit/seat.ts` and `src/kit/model.ts` are kit-valley's alone: kit-bay reads them and does not edit them. Still nobody's: every pack's `matters.ts`, `techs.ts`, `rivals.ts`, `units.ts` and other cards; `src/game/ui/{Founding,emblems,icons,skylines}.tsx`; the docs. The lead updates `docs/PLAN.md` section 7.1 and its roadmap row, `docs/STYLE.md` (a line on the grouped panel and the quarter chip) and the README after the stage is checked.

### 9.2 The order

- **Wave 1**, two chats side by side: core part one (the contract of section 3.1 in `src/data/**`); kit-valley part one (`src/kit/seat.ts` and the three fields of `ModelSite`, both verbatim from section 3.1). Short. Nothing the player sees changes.
- **Wave 2**, all of sub-stage 2, in two steps, because the kit chats are checked by a test that must be written first:
  - **2a**, two chats side by side: tests part one (`tests/ground.test.ts`); valley. Each needs only wave 1, and neither touches a file the other reads.
  - **2b**, two chats side by side, after 2a has handed back: kit-valley part two; kit-bay part one. Each needs wave 1 and the test file of 2a.

  Nothing the player can do changes in wave 2; what the player sees change is listed at the head of section 3.2.
- **The lead's first look** (section 10.3, A): every away pair in the gallery, and the pits, the lane and the scatter in the game. The lead does not open wave 3 until both peoples pass `tests/ground.test.ts` with their away pairs on.
- **Wave 3**, three chats side by side: core part two (sub-stages 3, 4 and 5, the save, and the market's two lines in each pack's `buildings.ts`); kit-valley part three and kit-bay part two (the legends' cards: a few lines each, and a read of their packs). After it the game is playable with open ground: the old panel lists every building that can stand on a site, as full cards, without the grouping.
- **Wave 4**, three chats side by side: city-ui; shell; tests part two (the flipped expectations, the three odd cities, the measurements, and the end of the ready list). Each needs only wave 3.
- **The lead's second look** (B), and the lead's ruling on sub-stage 6 from the measurements.
- **Wave 5**: core part three (sub-stage 6), alone.
- **Wave 6**, two chats side by side: round-ui; tests part three (the edge's measurements). **The lead's third look** (C).

**What `npx tsc --noEmit` may complain of between waves.** After waves 1, 2, 3 and 4: nothing. (The new `quarter` member of `CityEvent` breaks nothing in wave 3: `announce` in `src/game/game.ts` ends in a `default:` at line 584, and `src/game/scene.ts:479` returns early for every event it does not draw. `save.ts` compiles only with its first import deleted, section 5.) After wave 5: only a file that writes a `ContestRecord` or a `Forecast` out by hand without `byWeight`. At HEAD there are three besides `src/core/city.ts`: `readContest`'s literal in `src/core/save.ts:539-545` and `forecastOf`'s in `src/core/contest.ts:565-572`, both core's to change in wave 5 anyway, and `made()` in `tests/contest.test.ts:632-638`, core's file, where core adds `byWeight: false` in wave 5 (ruling 9). After wave 6: nothing. An error anywhere else is reported to the lead, not fixed by a chat that does not own the file.

**What `npx vitest run` may fail between waves.** After waves 1 and 2 every test passes that passed when R1b landed. From wave 3 these may fail, with their figures reported and nothing tuned:

- until tests part two has landed: `tests/city.test.ts` "refuses the wrong ground, locked ground and occupied ground" (34-42), "allows only one market, wall and ziggurat" (55-60) and the saved farm on the wrong ground (309-322); `tests/cards.test.ts`, whatever rests on `aspectCeiling` (41-54);
- R1b's "named tests" of pace, which stay named: `tests/economy.test.ts` 39-51 and 143-149, `tests/round.test.ts` "pace". The balanced player's pace must stay within a round of what it was when R1b landed (section 10.2): a chat that sees it move reports the round each seed entered the second epoch in, and stops;
- tests that rest on seeded runs and may move because a rout can now damage a market, because a building without hands counts half, or because a market's first level costs no brick: `tests/economy.test.ts` 53-63, 66-124 and the suite from 126; the seeded searches at `tests/peace.test.ts:458-515` and in `tests/contest.test.ts` the suites "a rout" (135-209) and "spoils and losses" (from 322, to 354). Where one of these asserts a rule this stage changes, its owner brings it up to date and says so; where it asserts a seeded outcome, the figures are reported and nothing is tuned;
- after wave 5, until core has amended it in the same wave: the first suite of `tests/contest.test.ts`, lines 114 and 117-123, which assert that the result is the comparison of the points and that a day with the trial won and every ordinary test lost is even, with no `how`, no spoils and no losses. A day won by weight breaks both, and core excepts such days there (section 9.13).

Every other test must pass after every wave.

### 9.3 Core, part one (wave 1): the contract

1. `src/data/ground.ts` and `src/data/quarters.ts`, verbatim from section 3.1.
2. `src/data/heritage.ts`: the three fields of words on `HeritagePack` and `Heritage`; `standsOn`, `yieldOn`, `refusal`; the constructor's three checks. `buildingsFor` is not touched yet.
3. Both packs' `index.ts`: `quarters`, `pairings`, `standing`, from sections 8.2 and 8.3. The blurbs are not touched yet.
4. `src/data/buildings.ts`: the two comments, above `kind` at line 69 and on `PlotKind` at line 33.

Check: `npx tsc --noEmit` clean; `npx vitest run` as before; both heritages still construct (`tests/heritage.test.ts`).

### 9.4 Kit-valley, part one (wave 1): the shared kit files

`src/kit/seat.ts` and the three fields of `ModelSite`, verbatim from section 3.1. Nothing imports `seat.ts` yet. Check: `npx tsc --noEmit` clean.

### 9.5 Kit-valley, part two, and kit-bay, part one (wave 2b): fit

Each for its own people, from section 3.2, in this order:

1. the map edits (kit-valley: six lines; kit-bay: two). Run `tests/map.test.ts` and `tests/works.test.ts`; if either fails, stop and report;
2. kit-valley only: the brickyard's trim. Run `tests/buildings.test.ts`;
3. `seats.ts`, from the tables of section 4.3, entry for entry. An entry is `{ dx, dz }`; the two with the box add `keep: { x0: -99, x1: 99, z0: -99, z1: 3.52 }`;
4. `deck.ts` and `yard.ts`, verbatim;
5. the dispatcher: `homeModel` and the new `buildModel`;
6. the farm's clamp;
7. kit-bay only: the quarry's away form;
8. `dressing.ts`: `plotGap`, and in the bay the wrack's line (section 3.2). Nothing else in the file;
9. kit-valley only: the gallery's four changes (section 3.2).

Check, with the people's own away pairs switched on: `GROUND_READY=two-rivers npx vitest run tests/ground.test.ts` (kit-bay: `GROUND_READY=aegean`; that is Bash, and in PowerShell the variable is set first with `$env:GROUND_READY = 'aegean'`). It must pass whole. Then `npx vitest run tests/buildings.test.ts tests/kit.test.ts tests/map.test.ts tests/works.test.ts tests/heritage.test.ts`, `npx tsc --noEmit` and the build. Report: the test's result; every part left off or moved by the clamp, by level and site kind; anything added to a deck or a yard; the count of vertices in the people's dressing before and after; any pair that could not be made to look right.

A seat is not to be changed to make a test pass. If a pair fails with the table's seat, the chat reports the test's message (it names the site, the level and the worst vertex) and stops: the seats were measured, so a failure means something else differs.

### 9.6 Tests, part one (wave 2a): `tests/ground.test.ts`

One file, the contract of sub-stage 2. For each people `h` (both), with `kit = KITS[h.id]` and `map = h.map`, for each plot `p` of the map, for each `id` of `h.buildingIds` for which `typeof GROUND[id][p.kind] === 'number'`, for each level from 1 to `h.maxLevel(id)`:

```
site  = { w: p.w, d: p.d, length: p.length, gateZ: p.gateZ, water: map.waterY - map.heightAt(p.x, p.z),
          ground: p.kind, cx: p.cx, cz: p.cz }      // siteOf of tests/buildings.test.ts:22, and the three new fields
model = kit.building(id, level, p.seed, 0, site)
```

In the plot's frame the site's rectangle is `|x - p.cx| <= p.w / 2`, `|z - p.cz| <= p.d / 2`. For a pair on a deck (`underOf(id, p.kind) === 'deck'`) the **ground** is that rectangle and, beyond its front edge, the deck's: `|x - p.cx| <= p.w / 2 + DECK_SIDE` for `z` from `p.cz + p.d / 2` to `p.cz + p.d / 2 + DECK`. For every other pair the ground is the rectangle. "Outside by d" is the distance to the ground.

1. **The body.** Each corner of `model.core` is outside the ground by less than 0.35 m. (For a home pair this is today's rule, `tests/buildings.test.ts:123-131`.)
2. **The reach.** Every vertex with y at most 2.6 is outside the rectangle by less than the reach: 2.0, or 14 on a bank, or 15 for the weir. (Today's rule, 133-146.)
3. **Away pairs only: it lands on nothing.** With `top = 2.6 + (underOf(id, p.kind) ? LIFT : 0)`: every vertex with y at most `top` that is outside the ground by more than 0.05 m, taken to the world with `plotToWorld`, has `map.roadness(x, z) >= 0.9`, is inside no other plot (`plotDistance(q, x, z) >= 0` for every other `q`), and has `workGap(map, x, z) >= 0`. A building on a yard or a deck is lifted by `LIFT`, so the height the rule reads is lifted with it and the same vertices are read as on the ground. For a pair that is not lifted the height is 2.6, as in rules 2 and 5: at 2.65 the valley farm at level 4 on clay-1 fails by a palm crown between 2.60 and 2.65 m that rule 2 does not see.
4. **Decked pairs only: nothing hangs off the deck.** Every vertex with y at most `2.6 + LIFT` whose z is beyond the rectangle's front edge is outside the ground by at most 0.05 m.
5. **Farms off a field only**: every vertex with y at most 2.6 is outside the rectangle by at most 0.45 m.
6. **Bank sites only, once for each: where the deck itself stands.** Points along the outline of the deck's reach (from the rectangle's front edge to `DECK` beyond it, `DECK_SIDE` wider on each side) at steps of 0.25 m or less, taken to the world, each have `map.roadness(x, z) >= 0.9`, lie in no other plot and have `workGap(map, x, z) >= 0`. The deck's reach counts as ground in rule 3, so without this rule a later map edit could put a deck on a work unseen.

Three more tests in the same file, each once for a people:

- **the ground under a yard or a deck.** On every field, pit and bank site, `map.heightAt` over the rectangle at steps of 0.5 m, less the height at the site's origin, is below `LIFT`. (As measured: at most 0.01 in the valley, 0.11 in the bay.)
- **the scatter keeps off the decks.** No vertex of `kit.dressing(map).geometry` (its positions are in the world's frame; take each to the plot's with `worldToPlot`) lies in the deck's reach of any bank site: `|x - p.cx| <= p.w / 2 + DECK_SIDE` and z from the rectangle's front edge to `DECK` beyond it.
- **the table.** Every building's home cell is 1; `underOf` is `'deck'` exactly for the four town buildings on the bank; the wall's and the monument's rows and columns are `'site'` but for their own cell.


Home pairs are held to rules 1 and 2 only: several of today's home buildings put a prop in a road or a neighbour's site, and this stage does not move them.

Every failure message names the people, the building, the level, the site, the rule, the distance, and the worst vertex with the pivot of its part (the first three figures of `aPart` at that vertex), all in the model's frame.

The ready list: `const READY: readonly string[] = (process.env.GROUND_READY ?? '').split(',');` at the head of the file. For a people whose id is not in it, everything that waits on the kit chats is skipped (`it.skipIf`): its away pairs, rule 6, the ground under a yard, and the scatter. Its home pairs under rules 1 and 2, and the table, always run. Tests part two deletes the constant, the environment reading and the skip in wave 4. **At the end of the stage the file has no list and skips nothing.**

Part one imports neither kit's `seats.ts`, which are written in the next step: the check of the seats is added in part two.

Check: with `GROUND_READY` unset the file passes on the tree as wave 1 left it (the kit chats have not started: this is step 2a). With it set, the file is expected to fail until the kit chats have done step 2b: that is what it is for.

Also in this step, because it is the last moment the rules stand as R1b left them: the tests chat runs the scripted balanced player on both maps, seeds 1 to 10, hands passed, by terms and by arms, thirty rounds, and reports for each the middle and worst round of entry, the days won over the days met, and by arms the days on which a building stood short of hands. These are the "before" figures of section 10.2. It writes no file for them in the repository.

### 9.7 Valley (wave 2a)

The two changes of section 3.2: the three fields in the site context at `src/game/scene.ts:303`, and `hearthOf` in `src/game/weather.ts`. Nothing else: a building on any ground is raised, upgraded, damaged, mended and pulled down by the code that does it today. Check: `npx tsc --noEmit`, the build. Two other places read a plot's kind, and both are about the ground and stay: `scene.ts:602` (the host musters beside the first field) and `weather.ts:217` (`fields`, where a swarm comes down). Report anything else in `scene.ts`, `townsfolk.ts`, `markers.ts` or `weather.ts` that takes a plot's kind to mean what is built on it, with the line; and report how a plot's `door` (`PlotView.door`, made at `scene.ts:303`) is worked out, since a seat moves a building by up to 1.8 m and its door with it. Neither is changed without the lead's word.

### 9.8 Core, part two (wave 3): open ground, markets, quarters, the save

From sections 3.3, 3.4, 3.5 and 5:

1. `canBuild`; `buildingsFor`; `GroundOption` and `options()`;
2. `computeEconomy`: `ground` on each working entry, the sort, the two yield lines, `traders` and `MARKET_STEP`, the pairing's barter; `MAX_BARTER` exported. And in both packs' `buildings.ts`, which core holds for this wave: the market loses `unique: true` and its first level costs `{ timber: 80 }` (section 3.4; valley lines 79 and 82, bay 83 and 86). Nothing else in those two files;
3. `fortune.ts`: `IDLE_WORTH`, `FURTHER_MARKET`, `standingWorths`; `aspects` and `thingsFor` read through it. `aspects` now reads `city.economy`, so nothing in `computeEconomy` or `get mods()` may read `aspects` (nothing does at HEAD: its callers in `city.ts` are `temper`, `neighbours` and `turnRegion`);
4. `canDemolish`: the dead words;
5. `QuarterHeld`, `quarters()`, the quarter's `mods` in `get mods()`, the `quarter` event in `raise` and `demolish`;
6. `save.ts`: version 9, line 86, and the import at line 1 deleted; `tests/round.test.ts`: the version;
7. both packs' `index.ts`: the blurbs of section 8.4;
8. `tests/open.test.ts` (NEW), which holds these rules. On both maps, with a city made rich and all-knowing in its second epoch by the helpers of `tests/helpers.ts`:
   - for every building and every site, `canBuild` is refused for the ground exactly where `GROUND` is not a number, in the words of `heritage.refusal`, and nowhere else;
   - a farm at level 1 on a town lot adds 0.6 of what one on a field adds to `economy.gross.food`; the same for every away cell of the farm, the woodcutter and the brickyard, each read from `GROUND` and not written into the test as a figure; a shrine in the grove adds 1.25; a house, a storehouse and a market give on every ground what they give at home;
   - with hands for one farm only, the farm on the field has them and the farm on the town lot has none, whichever comes first in the map;
   - a shrine with no hands counts 0.375 toward faith and one with its hands 0.75; `thingsFor` gives the same weights;
   - two markets may be founded, and either may be pulled down; with both staffed the rate is the better rate and 0.03; with the second unstaffed it is the better rate; a market on the bank rates 0.05 above its level; the rate never passes 0.95; the second market counts a third toward trade;
   - four shrines at level 1 make no quarter; at level 2 they make rank 1 and `mods.growth` is 0.15 the greater; pulling one down ends it; each change raises one `quarter` event; a save and a load give the same `quarters()` and the file holds no word of them;
   - `SAVE_VERSION` is 9; a version 8 file loads; a hand-made file with a farm on a town lot keeps it, and one with a fishery on a town lot loses it;
   - a city with every building on its home ground has every `ground` figure 1 and is staffed in the map's order within each staffing order, as today.

Check: `npx tsc --noEmit` (see 9.2 for what may remain), `npx vitest run` (see 9.2), the build. Report the round each seed of the pace test entered the second epoch in, before and after.

### 9.9 Kit-valley, part three, and kit-bay, part two (wave 3): data

Each in its own pack: the two changed sentences of `cards/legendary.ts` (section 8.5); and a read of the pack's `techs.ts` and cards for any sentence that says there is one market or names the ground a building needs ("the market", "on a town lot", "on a field"), reported with file and line and **not** edited unless it is in a file the chat owns. The market's two lines in the pack's `buildings.ts` are core's in this wave (section 9.8): the kit chats do not open that file.

### 9.10 City-ui (wave 4)

Section 6, whole: the empty site in three groups, the built site, the quarter block and the top bar's chips, `effectsOn` and `groundLine`, the line at `describe.ts:104` ("Markets give"), the line at `SidePanel.tsx:118` ("Discoveries and quarters add"), the two lines about the rate's cap, the line about an away trade's turn, the fortune screen's line, and the styles for them in `src/game/game.css` (compact rows, the closed rows in the muted tone the panel already uses for a refusal, the chip in the top bar's existing chip style without gold). R1b's "Opens a way" and "Adds to a way" lines stay. Check: `npx tsc --noEmit`, the build. The lead looks at it.

### 9.11 Shell (wave 4)

`src/game/game.ts`: the `quarter` toast (section 6.3), beside the `built` case. It reads names from `heritage.quarters` and lines from `modLines`. Nothing else. Check: `npx tsc --noEmit` clean, the build.

### 9.12 Tests, part two (wave 4)

1. The flipped expectations:
   - `tests/city.test.ts:34-42`: a farm on `lot-a1` and a house on `field-1` are now allowed; add that a fishery on `lot-a1` is refused with `heritage.refusal`'s words; locked and occupied ground as now;
   - `tests/city.test.ts:55-60`: one wall and one monument, as now; a second market is allowed;
   - `tests/city.test.ts:309-322`: the saved farm on `lot-a2` is kept; add a saved fishery on `lot-a2`, which is dropped;
   - `tests/cards.test.ts:41-54`, `aspectCeiling`: `plots` counts the sites whose kind the building stands on (`GROUND`), not only its home; the market counts `each * top * (1 + FURTHER_MARKET * (plots - 1))`;
   - `tests/economy.test.ts:293-312`: both tests are expected to hold as they are (the first builds only on town lots, the second reads the buildings' home grounds). No change.
2. `tests/ground.test.ts`: the ready list goes (section 9.6); and one test is added, that every seat of both kits' `SEATS` is for a pair the table allows and is not a home pair.
3. The three odd cities, the control city and the measurements of section 10.2: `oddPlayer` in `tests/helpers.ts` (adding only) and `tests/odd.test.ts`. The "before" figures are those the chat reported in step 2a.

Report: the table of section 10.2, whole.

### 9.13 Core, part three (wave 5), round-ui and tests part three (wave 6): the edge

Core: section 3.6 in `contest.ts`, `city.ts` and `save.ts`. In `City.contend`, `result` becomes `let`. In `tests/contest.test.ts` core amends the first suite where it asserts what a win by weight changes (lines 114 and 117-123 at HEAD: the result as the comparison of the points, and the day with the trial won and every ordinary test lost as even with no `how`, no spoils and no losses): each excepts a record whose `byWeight` is true, and asserts for it `result` `'won'` and `how` the way chosen. And new tests there: `overwhelming` at its two edges (12.5 against 2.5 holds, 12.4 does not; 22.5 against 7.5 holds, 22.4 does not); `weighty` is true by awe with seven shrines at level 2 and false with six, false with seven at level 1, false by arms and by learning whatever stands; a day that would be even with the trial won, the quarter held and the figures overwhelming is won, with `byWeight` true, `sweep` false, spoils and favour half of a plain win's (floored) and no settlers; the same day without the quarter's second rank is even; the same day with the trial lost is not won; a win by weight over a rival that is not held leaves its standing at most `ORBIT - 1` and its `hold` null, and over one already held moves it as half a win does; `forecastOf`'s `win` and `byWeight` equal the share of such days over the leaves; a record without `byWeight` reads false.

Round-ui: the verdict row and the choosing screen's line (sections 3.6 and 8.6).

Tests part three: the measurement of section 10.2 again with the edge in, and how many days in each run were won by weight. No tests-chat file writes a `ContestRecord` or a `Forecast` out by hand at HEAD (section 9.2); if one has by then, it adds `byWeight` there.

## 10. Checks, and the exit test

### 10.1 What every chat runs

With the portable Node folder first on PATH: `npx tsc --noEmit`; `npx vitest run` (it does not typecheck); `npx vite build --outDir <its own scratch folder> --emptyOutDir`. What may fail between waves is in section 9.2. A chat hands back: what it changed, file by file; the three commands' results; every figure this brief asks it to report; and anything it found that this brief did not foresee.

### 10.2 The exit test, in the owner's terms

"People would be able to build crazy cities with weird strategies if they wanted." The stage is done when, on each map:

1. **three odd cities can be built, and no site refuses but for the three physical reasons**;
2. **each enters the second epoch by about round 16**;
3. **none wins contests twice as often as a balanced city**;
4. **the balanced city of R1 is no worse off**: its pace is within a round of what it was when R1b landed.

The tests chat measures and reports. **Nobody tunes a constant to pass.** If a city misses, the lead rules: a share of section 4.1, a quarter of section 4.4, the market's step, or the plan of the odd city itself. For bar 3 none of these is a lever: if an odd city passes twice the balanced share on R1b's contest as R1b left it, before any rule of this stage, the lead rules on the bar or on R1b's constants, not on this stage. The verifiers' runs say that is likely (below).

Point 1 has two halves. That no site refuses but for the three reasons is asserted for every building on every site by `tests/open.test.ts` (section 9.8). That the three cities can be built is the scripted runs below, whose `refusals` must be empty.

**The three odd cities**, the same on both maps (the maps have the same count of every kind of ground in each epoch: 9 town lots, 3 fields, 2 banks, 2 woods and 2 pits open in the first, and 4, 1, 1, 1 and 0 more in the second). Each is a list of steps.

A step is met when at least `count` of `building` stand at `level` or above. Its action: while fewer than `count` stand, found one on the first open site, in the map's order, of the first kind of ground in `on` that has one; otherwise upgrade the lowest one that is below `level`, the first in the map's order. A step with no open site and nothing to upgrade is passed over that day and is not a refusal. Each day the player takes the first step that is not met and whose action is not refused, does it, and repeats until nothing more can be done that day.

```ts
// tests/helpers.ts, added:
export interface OddStep { building: BuildingId; count: number; level: number; on: readonly PlotKind[] }
export interface OddCity { id: string; name: string; way: readonly WayId[]; barter: boolean; steps: readonly OddStep[]; after: readonly OddStep[] }   // WayId: src/data/ways.ts, from R1b
export function oddPlayer(h: Heritage, seed: number, city: OddCity, options: Omit<PaceOptions, 'way'>): PaceRun;
```

`oddPlayer` plays as `scriptedPlayer` (`tests/helpers.ts:291`) does in everything but what it builds:

- **discoveries.** For each step, in step order, it wants `heritage.gateOf(building, l)` for every `l` from 1 to the step's `level`: a step that jumps levels needs the discovery of every level on the way. Then the cheapest open discovery, until the gate's count and spread are met. The discoveries of the `after` steps are wanted only once the second epoch is entered;
- **the hand** is passed or played as `options.hands` says;
- **the epoch** is entered the moment it can be; `steps` are worked before it and `after` once it is entered, when `stopAtEpoch` is off;
- **the contest.** Each round it meets its neighbour by the first way of `city.way` that is open to it; if none is open, by terms;
- **barter.** With `barter` set it buys what it has no way to make. Whenever what it lacks for a step, for a discovery it wants or for the entry to the second epoch is brick (stone), and it has the rest, it barters timber for the brick it lacks and tries again. For the entry it barters for the food it lacks as well. It keeps 100 timber back each time. The discovery and the entry are in the rule because neither is a step: the monument's own discovery (`mound`; `megaron`) costs 40 brick and the gate 60, and with barter for steps alone the city of markets never enters.

| | `shrines`: "The city of shrines" | `markets`: "The city of markets" | `inside-out`: "The city inside out" |
|---|---|---|---|
| The idea | Shrines wherever there is room, the first in the wood | No brickyard, ever. Brick is bought | Farms inside the walls, the trades on the fields, the houses in the woods and on the pits |
| `way` | `['awe']` | `['trade', 'terms']` | `['terms']` |
| `barter` | false | true | false |
| step 1 | woodcutter, 1 at level 1, on wood | woodcutter, 1 at 1, on wood | woodcutter, 2 at 1, on field |
| 2 | farm, 1 at 1, on field | farm, 1 at 1, on field | farm, 2 at 1, on lot |
| 3 | house, 2 at 1, on lot | house, 2 at 1, on lot | house, 2 at 1, on wood, pit |
| 4 | shrine, 2 at 1, on wood, lot | market, 1 at 1, on bank, lot | brickyard, 1 at 1, on field |
| 5 | brickyard, 1 at 1, on pit | woodcutter, 2 at 2, on wood | shrine, 1 at 1, on bank |
| 6 | woodcutter, 1 at 2, on wood | farm, 2 at 2, on field | farm, 3 at 2, on lot |
| 7 | farm, 2 at 2, on field | house, 5 at 2, on lot | house, 4 at 2, on wood, pit |
| 8 | house, 5 at 2, on lot | market, 3 at 1, on bank, lot | brickyard, 1 at 2, on field |
| 9 | shrine, 4 at 2, on wood, lot, field | shrine, 1 at 1, on lot | farm, 5 at 2, on lot |
| 10 | storehouse, 1 at 1, on lot | storehouse, 1 at 1, on lot | house, 5 at 2, on wood, pit, lot |
| 11 | monument, 1 at 1 | monument, 1 at 1 | storehouse, 1 at 1, on bank, lot |
| 12 | | | monument, 1 at 1 |
| `after`, in order | shrine, 7 at 2, on wood, lot, field, pit, bank; shrine, 10 at 4, on the same | market, 6 at 2, on bank, pit, lot, field; market, 6 at 4, on the same; woodcutter, 3 at 4, on wood | farm, 7 at 4, on lot; house, 9 at 4, on wood, pit, bank, lot |

"wood" is `'grove'`, "pit" is `'clay'`, "bank" is `'river'`. "monument" is the `ziggurat` lineage, with `on: ['monument']`. Every step has its `on`. The city of markets founds its fifth and sixth markets on the two pits, which is the owner's own "market on the clay". The balanced city is `scriptedPlayer(h, seed, { way: 'terms' })`, the player of today's pace test.

A fourth city is the control for bar 3 and is not one of the three: `lots`, "The city of shrines before this stage". It is `shrines` with every building on its home ground, which is all that could be built before: step 4 is "shrine, 2 at 1, on lot", step 9 is "shrine, 3 at 2, on lot" (nine town lots hold five houses, three shrines and the storehouse), and `after` is "shrine, 5 at 4, on lot". It runs on this stage's tree, where a city all on home ground differs from the same city on R1b's tree only by the hands rule and the market's first cost, neither of which it meets.

**What the verifiers' runs showed**, and why the plans above are not the first draft's. Two verifiers each wrote an odd player from the first draft of this section and ran it on a scratch copy of HEAD with sections 3.3 to 3.5 patched in: seeds 1 to 10, both maps, hands passed, on R1's contest, since R1b is not in HEAD. The two players are two readings of a function that is not yet written, so their figures agree to within a round or two and no closer. They are a guide to what the tests chat will find and are not the measurement.

| City | As first drafted | With which change | Entry then |
|---|---|---|---|
| shrines | valley 16 to 19, bay 18 to 20: short of timber the whole way | the seven shrines moved to `after` | valley 13 to 16, bay 15 to 18 |
| | | or the woodcutter's second level moved up to step 6 | valley 14 to 17, bay 16 to 17 |
| | | both, as scripted above | not run |
| markets | never entered, on 20 runs of 20: brick stayed at 0 | barter for the discovery and the entry as well | valley 12 to 18, bay 12 to 19 with one seed not in by round 24 |
| | | that, with food bartered for the entry, 100 timber kept, and the six markets moved to `after`, as scripted above | valley 11 to 13, bay 12 to 13 |
| inside out | not in by round 24 on either map | the plan above at the first draft's shares (0.4 and 0.5) | valley 18 to 23 with one seed not in by 24; bay 18 to 23 with five not in |
| | | the plan above at this brief's shares (0.6 and 0.75) | valley 13 to 17, bay 13 to 17 |
| | | a second verifier's leaner plan at this brief's shares | valley 14 to 23 (middle 17), bay 16 to 24 (middle 19) |
| balanced | valley 9 to 11, bay 11 to 12 | every rule of sub-stages 3 to 5 on | the same, seed for seed |

So the city of markets and the city of shrines look to make "about round 16"; the city inside out, which is the owner's own example, is the nearest to the bar and may miss it by a round or three, at shares already raised to the top of the approved range for the trades on the fields. The lead should know that before wave 4.

On bar 3 the same runs say the bar is likely to be missed, and not by this stage. On R1's contest the city of shrines won 15.8 to 16.2 days of 30 in the valley and 14.5 in the bay against the balanced city's 6.8 and 5.2 to 6.0: about 2.4 times. Worked out by R1b's rules, the share of days won over thirty rounds is 28% and 27% for the balanced city by terms, 58% and 54% for the shrines by awe, 60% and 61% for the markets by trade, and 13% and 14% for the city inside out: 2.0 to 2.3 times, before sub-stage 6. The cause is R1b's own design: the way's trial weighs as much as all the ordinary tests together, its chance is at the cap with a lead of 2.6, and the scripted balanced player builds nothing toward order. Five shrines on town lots reach that cap today, before this stage opens anything. That is why the table below has a control run.

**The measurements**, in `tests/odd.test.ts`, for both peoples, seeds 1 to 10, `hands: 'pass'`:

| Figure | How | The owner's bar |
|---|---|---|
| Refusals | each odd run's `refusals`, with `stopAtEpoch` on and off | none: this one is asserted |
| Entry | the round each seed entered the second epoch (`entered`), `most: 24`, `stopAtEpoch` on: the middle seed and the worst, for each odd city and the balanced one | about 16 for the odd cities |
| Starving | whether any seed starved before entering | reported |
| Contests | thirty rounds, `stopAtEpoch` off: days won over days met (a giving-way is met and not won), for each odd city and the balanced one | no odd city above twice the balanced city's share |
| The control for bar 3 | the same thirty rounds for the odd city `lots` (below): a city of shrines that uses nothing this stage opens | reported. What bar 3 owes to this stage is the difference between this and the row above |
| Quarters | the quarters each odd city and the balanced one held at round 30, and the round it first held each | reported. The balanced city is expected to hold the first storehouse rank (section 3.5) |
| First levels | how many buildings of each lineage each odd city has standing at level 1 at round 30 | reported (section 7, "a field of reed huts") |
| Food | the city of shrines' net food a round at round 30, and its favour | reported (section 4.4) |
| The rate | the round the city of markets first traded at 0.95, and the levels of its markets then | reported (section 3.4) |
| The balanced pace | the middle and worst entry of the balanced city, beside the same figures on the tree as R1b left it, which the tests chat measured in step 2a (section 9.6) | within a round |
| The balanced city by arms | `scriptedPlayer(h, seed, { way: 'arms' })`, thirty rounds: days won, and the days on which a building of its own stood short of hands, beside the same from step 2a | reported. This is the city the hands rule costs (section 3.3) |
| By weight (after wave 6 only) | days won by weight in each run, and the contest shares again | reported; the bar on contests still holds |

The file logs the table (`console.log`; the run needs `--reporter=verbose` to show it) and asserts only the refusals and that every run played its rounds. It does not assert a pace or a share: those are the lead's to read.


### 10.3 What the lead looks at, in a browser

No build chat looks. The lead serves the build and looks at these, and a chat's work is judged on them.

**A, after wave 2** (nothing is open yet):

- in the game, both maps: the two pits at their new depth, empty and with a brickyard or quarry at each level; the valley's lane north of the pits, with 0.2 m to the pits and 0.15 m to the monument's site, beside the ziggurat at each of its levels; river-1 and river-3 where they now are, with a fishery; field-3 with a farm; the valley brickyard at home at levels 3 and 4, with its trim;
- both whole maps, empty, beside a picture of today's: the scatter is drawn afresh, the valley's wholly and the bay's in part, and the bank in front of each bank site is bare for 3.5 m. A new city played for ten rounds differs from today's in that and in the items above, and in nothing else;
- in the gallery, for each people, at every level: each of the thirty-two away pairs (`#two-rivers:house:field` and so on). For each: nothing cut through; nothing floating over water or sand off the deck; the building standing on its deck or yard, not sunk in it; the upgrade from each level to the next still rising part by part, with the deck or yard rising first on a new building and standing still on an addition;
- in the game, since the gallery has no baked ground: a yard on a field and on a pit of each map, with the fringe of tilled soil (about 0.4 m) and the halo of dug clay (up to 3 m) that remain round it; and in the bay, that no soil shows through a court on field-1, field-2 or field-4;
- the props that stand outside a yard and so hover by 0.15 m: the valley storehouse, dwelling and market on a clay bed, from close to;
- the valley yard's palm beside the shrine at level 4 on field-1 (0.15 m from it, its crown over the roof);
- the valley dwelling on a clay bed and on the bank at levels 2 and 4: what the `keep` box left off reads as an open front, not as a missing piece. At level 2 the side run of the fence stands alone and ends in the air at its front corner. At level 4 the palm is there on clay-2 and river-2 and not on clay-1, river-1 and river-3, and on river-2 its crown reaches 0.15 m past the deck;
- both farms on a town lot and on the bank, every level: a small farm, not a cut one; the valley's palms at level 4 inside the lot and a little taller than on a field;
- the bay quarry's away form on a town lot, a field and in the pine wood: a stone yard, with no hill;
- the valley brickyard's pit on a town lot, a field and in the grove;
- a farm on the beach.

**B, after wave 4**:

- on each map, the three odd cities built by hand as far as the first epoch allows, then into the second: every site's panel lists what section 6 says, in three groups; each closed row gives its reason; the figures in the rows match section 4.2;
- a shrine on a field, a market on a pit, a farm on a town lot, a house on the bank: built, upgraded through every level, damaged by a rout and mended, pulled down;
- the rotated lots, lot-p1 and lot-p2 in the valley: a farm, a woodcutter and a brickyard on each face the street;
- river-1 with a deck beside the boat sheds once the boats are discovered; shore-2 with a terrace beside the wall;
- a quarter gained and lost: the toast, the chip in the top bar, the block in the panel; the top bar of a city with no quarter exactly as today;
- several markets: the barter card on each, the rate rising by 3% with the second, and the line when the rate reaches its cap; the row for one more market on an empty site once it has;
- a farm on a town lot and a woodcutter on a field: the line about their turn when hands are short;
- a save made before the stage (version 8) loads and plays; a save with a shrine in the fields reloads with it;
- the fortune screen's line for a legend held; a town legend raised on a field and on a pit;
- the weather's house fire, when a card brings one: it burns at a house, wherever the house stands, and not at a shrine on a town lot;
- the people walking to a building on a field, a pit and the bank's deck: they reach its door.

**C, after wave 6**: a day won by weight, played from a save the tests chat names (people, seed, round): the choosing screen's line, the passage, the word "Won by weight" and its note, the halved ledger.

### 10.4 Balance points to be measured

Every figure below is a starting value. Some were changed after the verifiers' runs; some were questioned and kept because a decision of the lead's fixes them. The tests chat measures (section 10.2), nobody tunes, and the lead rules on each before the stage is called done.

| Point | Where | What was found | What this brief does |
|---|---|---|---|
| The farm on a town lot | `GROUND.farm.lot` | at 0.4 the city inside out did not enter by round 24 and starved on four of ten seeds in the bay | **changed to 0.6**. Entry and starving are measured |
| The trades on a field | `GROUND.woodcutter.field`, `GROUND.brickyard.field` | at 0.5 the same city made 27 timber a round from its first woodcutter and stalled | **changed to 0.75**, the top of the approved range |
| The other shares | farm 0.75 on the bank, 0.6 in the wood, 0.4 on a pit; woodcutter and brickyard 0.4 elsewhere | not exercised by any run | kept |
| A city wholly inside its walls | a verifier's own city: farms, woodcutter and brickyard all on town lots | at 0.4 it never entered and starved on most seeds; with the farm at 0.6 it enters at round 17 to 24 on seven of ten valley seeds and two of ten in the bay, and nobody starves | accepted as a handicap the panel shows. Reported if the tests chat runs it |
| The storehouse quarter's first count | `QUARTERS.storehouse[0].at` (4) | the scripted balanced player holds it by round 30 on every seed | kept (decision 6); the lead may make it 5 and 8 |
| The house quarter's first count | `QUARTERS.house[0].at` (9) | an ordinary second-epoch city has ten lots for houses; the scripted balanced player has eight | kept (decision 6); the lead may make it 11 and 14 |
| The woodcutters' and brickmakers' ranks | `buildSpeed`, `cost` | at 0.15 and -0.08, for one cheap away building each, they matched a legend | **halved to 0.08 and -0.04**; counts kept. The other remedy is counts of 5 and 4 |
| The market quarter's goods | `forage` in both ranks | without them both ranks give nothing once the rate is capped | **added**: 6 food and 6 timber a minute; then 12, 12 and 6 brick |
| The market's step | `MARKET_STEP` (0.03, flat) | ten stalls beat one upgrade for the rate; a great market is at the cap by itself | kept (decision 5). The other form is 0.01 a level of each further market with its hands |
| Further markets toward trade | `FURTHER_MARKET` (a third) | markets are damped and shrines and storehouses are not | kept; measured |
| The storehouse quarter beside Tally Tokens | `QUARTERS.storehouse`; `tokens` in the valley's `techs.ts`, which is nobody's | ten raised granaries add 60 knowledge a round; the quarter does not reward upgrading them | kept. The other form is `knowledgePct` 0.1 and 0.25 |
| The shrines' food | `QUARTERS.shrine`, with Temple Economy | 18 food a round from every shrine between the two; paid to first levels too | kept; the city's net food is reported |
| First levels in number | houses, shrines, storehouses | still the cheapest roofs and the cheapest points of an aspect | accepted and reported (section 7); remedies in section 11 |
| A building with no hands | `IDLE_WORTH` (0.5) | the balanced city by terms never meets it; by arms it is short of hands on most days and loses about one point of an aspect a day, and won 93 days for 96 in the valley | kept; the city by arms is measured |
| Staffing across orders | the sort in `computeEconomy` | an away farm still takes its hands before a home woodcutter | kept; the panel says it |
| The market's first cost | 80 timber for 60 timber and 20 brick | 20 timber dearer where timber is short | kept (decision 5) |
| Bar 3 itself | section 10.2 | 2.0 to 2.4 times before sub-stage 6, by R1b's own rules | not this stage's to tune: the control city is measured, and the lead rules on the bar |
| The edge | `WEIGHT_TIMES`, `WEIGHT_CLEAR`, `WEIGHT_SPOILS`, `WEIGHT_RANK`; no settlers; the orbit | the first draft's rule was reached by three shrines and a full tree; with it the shrines' share rose to 68% and 64% | **tied to the quarter's second rank**, with no settlers and the standing held under the orbit. Not simulated in this form. The lead may cut it |


## 11. Left out

Fixed by the lead for this stage:

- **Free positions**: sliding buildings, turning them, drawing streets.
- **Branches at the third level, and new kinds of building for each ground** (PLAN 7.1: a quay, a boatyard, a reed works, an orchard, pasture). Moved to a later stage. PLAN 7.1's "about forty pieces of ground" is not built: the twenty-seven sites stay.
- **A dry or pond fishery.** The fishery needs water.
- **Traits.**
- **Any change to the epoch gate.**
- **Companies counting toward might.**

Left out by this brief, each for a later stage if the owner wants it:

- A woodcutters' wharf, and legends on the bank: they would fit the deck (they were measured), and are refused for the look. This is one step wider than the owner's words, and the lead confirms it or opens them (section 4.1).
- Dressing in the streets between the buildings of a quarter. Required of a quarter in this stage is its banner only.
- A quarter for the fishery.
- A turn in a seat. A later people that needs one adds `turn` to `Seat`, with the rule that it is never used on a plot whose `rot` is not 0.
- Variants for repeated models, so that ten shrines are not ten of the same shrine.
- An away form for the valley brickyard (without its pit), unless the lead's look asks for it.
- The lost half of the contest edge, and the other even day (section 3.6).
- Upkeep, or any other charge on a building for standing; a dearer first level on a yard or a deck (its timber for the court); a quarter that counts only buildings with their hands. First levels in number are met by the quarter's level, the hands rule and the edge's condition only, and are still the cheapest roofs and the cheapest points of an aspect (section 7). The first two are the remedies if the measurements show a field of first levels; the third cannot be built as the economy stands, because what a quarter gives is read to work out who has hands (section 3.5).
- A market's step that rises with the further market's level (section 10.4).
- A `LIFT` for each people, unless the lead's look asks for it (section 3.2).
- Moving any home building's props that land on a road or a neighbour's site today. The fit test's third rule is for away pairs.
- Ways to contend that a quarter opens. A quarter gives `Mods` only.

## Not verified

Nothing was run in the repository. What follows was checked on scratch copies of the committed tree (040148a), outside the project, by the writer of this brief, by its four verifiers and by the chat that applied their findings, and what was not.

**Checked on a scratch copy**:

- with the map edits of section 3.2 made (the lane at z 5.0), the valley deck's bearers and the bay deck's paving as section 3.2 has them, `LIFT` at 0.15 and the scatter's edit in both `dressing.ts`: copies of `tests/map.test.ts`, `tests/works.test.ts`, `tests/buildings.test.ts`, `tests/heritage.test.ts` and `tests/kit.test.ts` pass (216 tests), and the kit and data folders compile under the project's compiler settings with `src/data/ground.ts`, `src/data/quarters.ts`, `src/kit/seat.ts`, both `seats.ts` and the four deck and yard recipes in them;
- `seatModel` and `joinModels` on real models: a seat of nought changes nothing, the given model is not changed, the parts of what stands under rise first, an addition leaves the old parts standing;
- every away pair of section 4.1, on every site of its kind on both maps, at every level, with the site's own seed, seated by section 4.3 and joined to its deck or yard (740 models a people), under rules 1 to 6 of section 9.6 with the heights as that section now has them: every pair passes but the farm on lots, banks and the beach, which waits on its clamp (23 failures in the valley, 10 in the bay, all the farm). The valley farm at level 4 on clay-1 passes at 2.6 and failed at 2.65;
- the three tests of section 9.6 that are not about a model: the decks' outlines (rule 6) land on no site, work or road, with the distances section 7 gives; the ground under a yard or a deck rises at most 0.01 in the valley and 0.11 in the bay; and with the scatter's edit no vertex of either people's dressing is in any deck's reach (before the bay's second edit, nine were, at shore-2);
- the rules of sub-stages 3 to 5 as the first draft had them, patched into a scratch copy by two verifiers, with an odd player of each verifier's own writing: the figures of sections 10.2 and 10.4. They are indicative. Neither player is the `oddPlayer` the tests chat will write, and the contest they ran on is R1's.


**Not checked**:

- **Anything on a screen.** No recipe, seat, deck, yard or panel was looked at. Whether the deck and the yard look right, whether the `keep` box reads as an open front, whether a farm on a beach or a pit in a street looks right, is the lead's look A.
- **The farm's clamp** and **the quarry's away form** are not written. The overhangs in section 3.2 are measured, with what each lands on; the remedy is specified by its outcome and by the test. The valley farm's palms at their new place and height were not drawn.
- **The rules of sub-stages 3 to 6** as this brief now has them are specified, not built: `canBuild`, `options`, the economy's changes, `standingWorths`, the quarters, the save, the edge. The `Heritage` methods of section 3.1 were not compiled. Changed since the verifiers' runs and run by nobody: the shares of 0.6 and 0.75 together with the plans of section 10.2 (one verifier ran the inside-out plan at them, alone); the market quarter's goods; the halved ranks of the woodcutters and brickmakers; and the whole of sub-stage 6 in its new form (`weighty`, no settlers, the standing held under the orbit).
- **The gallery's four changes** (section 3.2) were not compiled or run.
- **R1b's code as built.** *(Checked by the lead on 2026-12-23 against af3ec0a: the names below are as built and section 3.6 fits; see rulings 9 to 14.)* This brief was written while R1b was being built. Sub-stage 6, section 4.5, the panel's R1b lines, `SAVE_VERSION = 8` and every name in `contest.ts` are taken from R1b's brief. If R1b lands differently (the names `way`, `brings`, `spoilsBy`, `wonOver`, `Telling.notes`, `leanLines`, the verdict table), the lead corrects section 3.6 before wave 5.
- **Every line number** cites af3ec0a (R1b as committed).
- **The pace of any city** on the tree the stage will be built on. What was simulated is in section 10.2, on R1's contest and on two readings of an unwritten player. The shares, the quarters' `mods`, `MARKET_STEP`, `FURTHER_MARKET`, `IDLE_WORTH`, the market's first cost, `LIFT` and the `WEIGHT_` constants are starting values (section 10.4).
- **The three odd cities' plans** as section 10.2 now has them: the shrines' with both of its changes together, and the fourth city `lots`, were not played. A plan that stalls is a fault of the plan first.
- **What a "normal city" builds** (section 3.5): one verifier's run of the scripted balanced player found four storehouses past their first level by round 30 on every seed, and eight houses. Nothing else about it was measured.
- **The cards.** A city with an aspect at 30 will find that aspect's cards easy and, as marks rise with the average (`src/core/fortune.ts`, the judging), the others harder. Not measured, and not changed.
- **`Hud.tsx`'s top bar** was read only as far as line 106: where exactly the chips sit among its children is city-ui's to settle.
- **Whether R1b has added a file that writes a `ContestRecord` or a `Forecast` out by hand** (section 9.2). *Answered 2026-12-23: see ruling 9.*
- **Other code that reads a plot's `kind` to mean a building.** A search of `src/game` and `src/core` at HEAD for a comparison of a kind with one of the five grounds finds `hearthOf` (changed), `scene.ts:602` and `weather.ts:217` (both about the ground, kept). Code that reads kinds another way was not searched for. **Where people walk to** (`PlotView.door`) is the plot's, and a seated building's door is up to 1.8 m from it: not looked at. The valley chat reports on both (section 9.7).
- **Sentences in the packs' discoveries and cards that assume one market or a building's ground** were not searched. The kit chats search and report (section 9.9).
- **The valley dwelling's `keep` box** was measured on the five sites it applies to (two clay beds, three bank sites), at `z1` 3.52. What it leaves off is named from the recipe (at level 2 the two front runs of the fence, the drying rack staying; at level 4 the gate palm on three of the five), not seen.
- **The props that hover beside a yard** at `LIFT` 0.15 were found by measurement (which pairs, how far out), not seen.

## Appendix: choices made

Decisions this brief had to make where the lead's fourteen left room. Each is open to the lead's ruling.

1. **What the bank takes.** The fishery and the water legend at home; the four town buildings on a platform; the farm on the bank itself at 0.75. Refused on the bank under the third reason: brickyard or quarry (the owner's words), and also the woodcutter and the four town legends, because the critique names them as harm to the look on a deck (`city-critique.md`, its list of harms and its plan's "a bank deck for town buildings only"). They would fit. **This is wider than the owner's "no site refuses a building except for three physical reasons" as the owner gave the third**, and the refusal no longer pretends otherwise: it says there is no room. The lead confirms it with the owner or opens the five cells (`'deck'` becomes a share, and `underOf` gives them the deck).
2. **No flag.** The critique's plan has a flag that is flipped. Here the contract (wave 1) and the fit (wave 2) change nothing the player can do without one, and core opens the ground in one wave (3). There is nothing to flip and nothing to forget.
3. **The ready list** is an environment reading in the test file, so that a kit chat can switch its own people on without editing a file it does not own. It is deleted in wave 4.
4. **A third rule in the fit test**, for away pairs only: nothing below 2.6 m lands on a road, another site, a work or a canal. Today's test does not ask this, and several home pairs would fail it, so home pairs are not held to it. Also a fourth (nothing hangs off a deck), a fifth (a farm off a field keeps within 0.45 m) and a sixth (a deck's own outline lands on nothing), and three tests of the ground, the scatter and the table.
5. **The map edits**: seven sites and one lane (section 3.2), found by measurement. The lane moves to z 5.0, not the critique's 5.2 and not the first draft's 4.9: at 5.2 it is on the monument's site, at 4.9 it touches the deepened pits to the hundredth, and at 5.0 it is 0.2 m from the pits and 0.15 m from the monument's site.
6. **`DECK_SIDE` is 0.3 m.** At 0.4 the bay's shore-2 terrace touches the wall's site; at 0.2 a prop of the valley market and of the bay house hangs off the side.
7. **The valley brickyard's trim** changes it on its home ground too, by 0.2 to 0.4 m in five coordinates.
8. **The `keep` box** on two valley seats, in place of a fourth exception or a wider pit.
9. **The yard on a pit** as well as on a field: the dug clay is baked into the terrain as the tilled soil is. Its fences and props only on a site 16 m wide or more, and its props only at the east end, because buildings reach to x -7.2.
10. **The bay quarry's away form.** A fifth kind of art work, not in the lead's list of four, to meet the "built outcrop in a street".
11. **The yield shares**: farm 0.6 on a town lot, 0.75 on the bank, 0.6 in the wood, 0.4 on a pit; woodcutter and brickyard 0.75 on a field and 0.4 elsewhere. The first draft had 0.4 on a town lot and 0.5 on a field, and at those the owner's own example, the city inside out, did not enter the second epoch. All are inside the approved "40 to 75%". The share scales what "every farm gives" from discoveries and quarters as well as the level's own output.
12. **"Count extra" is read as yield, not as an aspect.** The two pairings give a quarter more of all a shrine yields and 5% more for every trade at that market. Neither counts more toward the contest, so that R1b's figures stay where R1b put them. Two pairings, not three.
13. **"Effective yield" in staffing is the ground's share**, so home ground is staffed first within a staffing order and a city all on home ground is staffed exactly as today.
14. **The hands rule is a slope**, not a step: half with no hands, three quarters with half of them. A damaged building counts in full, as today.
15. **Further markets count a third toward trade.** Not in the lead's list. Without it, un-uniquing the market makes "by trade" a sure thing for any city with three great markets.
16. **Further markets add their step only with hands** (`traders`), so unstaffed stalls do not raise the rate.
17. **The market's first level costs 80 timber** (it was 60 timber and 20 brick).
18. **A market can now be damaged in a rout**, as any ordinary building can.
19. **A building counts toward its quarter from its second level** (`QUARTER_LEVEL`). The lead's counts are kept exactly; the level is added so that first levels in number buy nothing, which is also the answer to "a field of reed huts".
20. **What each quarter gives** (section 4.4), all in existing `Mods`, and **its names and words** for each people. A rank replaces the one below.
21. **A `quarter` event and toast**, and a chip in the top bar that is not a button.
22. **The panel**: full cards at home, compact rows away, one-line closed rows; wall and monument are not listed as closed rows on other sites; the closed row's reason is the refusal sentence itself.
23. **Legends**: town legends stand on any land; the fortune screen and four cards say "any building ground but the river bank" or "the beach".
24. **The edge's form**: only an even day with the trial won, only for a way that throws an aspect, only for a city that holds the second rank of that aspect's quarter (`WEIGHT_RANK`), at half the goods and favour, with no settlers, and never carrying a rival into the orbit; `WEIGHT_TIMES` 3 and `WEIGHT_CLEAR` 10. The first draft had no condition on the quarter, and three shrines with a learnt tree met it; decision 7 asks that five shrines do not. The lost half that decision 7 names is left out as unsafe, with the arithmetic (section 3.6). This is the safest form found, it has not been simulated, and the sub-stage can still be cut.
25. **The save**: version 9 with no change of shape; `byWeight` later, without a new version.
26. **The waves**: six, with wave 2 in two steps so that the fit test is written before the kit chats need it, and core alone in waves 3 and 5 so that the tests chat never measures a tree core is editing; `src/kit/seat.ts`, `src/kit/model.ts` and `src/gallery/**` to kit-valley; `src/data/buildings.ts` and `src/data/map.ts` to core; each pack's `buildings.ts` to its kit chat but to core in wave 3, for the market's two lines; `src/render/**` to valley; each pack's `cards/legendary.ts` to its kit chat; a new `tests/open.test.ts` to core and `tests/odd.test.ts` to tests.
27. **The gallery shows away pairs**, so that the lead can look at all sixty-four before anything opens.
28. **The three odd cities' plans**, a fourth city as the control for bar 3, and that the exit test's pace and shares are logged, not asserted.
29. **`LIFT` is 0.15**, not the first draft's 0.05: the bay's fields rise up to 0.11 m across a site and would show through a court 0.05 m thick. The valley's rise 0.01, and a `LIFT` for each people is the remedy if the valley's yards look too proud.
30. **The scatter keeps off the decks**: one edit in each people's `dressing.ts`, a file the first draft said nobody opened. It bares 3.5 m of bank in front of each bank site and re-rolls the rest of the scatter.
31. **The quarter does not ask for hands.** A building counts toward its quarter from its second level whether or not it is staffed, because the quarter's gifts are read to work out the staffing.
32. **Woodcutter and town legends on the bank say "no room"**, not "needs solid ground": the farm stands on the same bank.
