# Stage R1b: one engagement

*This brief replaces the test-by-test telling of stage R1 (`docs/briefs/R1-the-round.md`: section 3.5, section 3.3 as far as it is shown to the player, section 7.2 where it gives a line for each beat, and items 3 to 5 of the list in section 8) and `docs/PLAN.md` section 11.1 where they describe a contest told in beats. Where this brief and those disagree, this brief wins; everything in R1 that is not named here still holds. Root: `C:/Users/sam/Modelling/AI/personal/Epoch/epoch`; every path below is under it. Written on 2026-12-23 against commit 040148a on branch `one-engagement` (the tree is the same as 596f290; `SAVE_VERSION = 7`, `src/core/save.ts:29`). "The lead" in this brief is the chat that wrote it. Nothing was built or run for this brief: see "Not verified" near the end.*

The owner asked for three things, and they are the measure of this stage:

1. "I would like 'animations' showing for the 'battles' against other cities. But they shouldn't be battle-sims, or long. But they should show your city and the forces you sent through in a short animation."
2. "I don't like that you fight 'three' times against the enemy.... it should be a 'single' where you can choose how to fight, but a 'conjoined' outcome that is stitched together from the three without showing them all"
3. "And as other options emerge for development (science etc) there should be more than three options"

Standing rulings: odds are said in words only, never as a number of chance; the game may say which things of the city affect an outcome; nothing takes time.

**The lead's rulings after wave 1b (2026-12-23).** They overrule sections 7.2, 7.4 and 12 where those disagree.

1. **A bare test won is not named in the told-for line.** "Told for you: your people's own handiwork." beside "The city has nothing yet that counts for craft." says two opposite things. `for` and `toldFor` hold the way's own party when its trial was won, then the ordinary tests won whose thing is not bare; a day with nothing of that kind reads "Nothing told for you." `ToldThing.bare` stays in the data for the tests.
2. **One teaching line, not one an aspect.** `teaching` is at most one string: "The city has nothing yet that counts for " + the bare aspects of the matter, in the matter's order, in lower case, joined "a", "a or b", "a, b or c" + ".". It is empty when no aspect is bare.
3. **A discovery is named "your {name}" in the telling and the told lines,** in lower case, with a leading "the " dropped: "your militia levy", "your tally tokens", "your council of elders", "your assembly". "Your knowledge of" goes from the passage and the two lines only. `thingName` keeps its form for every other screen; the telling uses a new `toldName(thing, aspect)` beside it, in `src/core/contest.ts`.
4. **Wave 2 measures one more thing** (section 11.5): how often a city of shrines wins against a balanced city, to see whether awe is already the one best way before stage R2 opens the ground.
5. **The balance of the ways, after wave 2's measurement** (by bounty was the likeliest way on 62 to 64% of its open days, trade on 2 to 4%, learning never). Measured and verified in scratch copies: `PLAIN` is 1.1 (was 0.9); `LEARNED_PER` is 2.75 (was 5); each people's trade bands start with its first trade discoveries (Two Rivers: barter, boats, donkeys, caravans, the market at level 3; the Middle Sea: barter, longboats, mules, seaways, the market at level 3). On seeds 1 to 10 every way is then the likeliest on 11 to 29% of its open days; the pace, the thirty-round runs of arms, awe and terms, and the city of shrines are unchanged.

## 1. What the player gets

- One meeting with the neighbour a day, as now. The player picks **one way** to meet them from a list that has three open on the first day and grows as the city does: a storehouse opens "By bounty", a market "By trade", and in the second epoch the great building opens "By great works" and writing opens "By learning".
- On sending, the camera goes to the gate and **the people sent step out of the player's own city**: the host in its gear, singers, heralds, porters under their loads, builders, scribes. About five seconds. Space, Enter, Escape or a click passes it. It looks the same whether the day is won or lost.
- Then **one outcome**: a passage of exactly three sentences that reads as one story (who went, what they did, how the matter ended), and one word (won, lost, even). No tests in a row, no score, no pips.
- Under it, **two plain lines in words**: which things of the city told for it, and which told against it. Then what changed hands, then "To the next dawn". "Watch the battle" is still there after a day decided by arms.
- Nowhere a number of chance, and nowhere a word about weight.

## 2. What goes, and what stays

**Goes** (the test-by-test telling and its machinery):

| Where | What |
|---|---|
| `src/game/store.ts:63-64` | `ContestShow.shown` |
| `src/game/game.ts` | the `beat` member of `GameEvent` (22-23), `get telling` (102-105), `showBeat` (275-284), `shown` at 254 and 404; the imports of `BeatResult` (4) and `MatterPlace` (11), which are then unused |
| `src/game/main.tsx:99-106` | the show-the-rest loop in the Space branch; the `!game.telling` guards at 111, 115, 123 |
| `src/game/ui/Round.tsx` | `BEAT_MS` (30-31); `sameTests` (84-89); the score in `resultLine` (107); in `TestRow`, "counts N" (404) and the `Edge` word (407); in `Tests`, the local `weight` (414), the paragraph at 419 ("Each is won or lost on the day...") and the foot-note about weight (424-426); "The deciding test · counts N" (529); `unfinished` and the "Read on" card (205, 245-255); in `Who`, the local `side` (282) and "How hard it is to move" (318-329); the three `WayCard`s side by side (504-549, 644-648), with the props `alike` and `soft` (493, 495) and the locals `alike` and `soft` (620-621); `STAMP` and `BeatStrip` (665-693); the score in `Verdict` (697, 717-721) and its notes "Every test went your way" (705) and "Every test was lost." (710); in `ContestSheet`: the locals `shown`, `total`, `done`, `fresh`, `lastRef`, `endingRef`, `scrollRef`, `toldOnArrival` and `toldAt` as they are now (838-850), `tooSoon` as it is now (851), the beat timer (854-861), the scroll-following (863-879), `showRest` (881-884), the running score (888-892), the `told` class and the click that shows the rest (895), `.rd-score` and the pips (904-924), the arrival line (928), `ol.rd-beats` (929-935), `p.rd-ending` (938-940: `Telling.ending` is gone after wave 1b), the hint "Click, or press Space, to read on." (967-969); the imports of `Beat`, `BeatResult`, `Ref`, `WAYS`, `Way` and `WAY_INFO` (1-12), and of `aweWords`, `termsWords`, `softer` and `softerSide` (14), with `edge` and `Said` (14) if `Edge` goes. `tsconfig.json` sets `noUnusedLocals`, so anything left unused is an error |
| `src/game/ui/round.css` | `.rd-score` and its children (914-951), `@keyframes rd-pop` (953) if nothing else uses it, `.rd-pips`, `.rd-pip` (958-981); `.rd-arrival` (1001); `.rd-beats`, `.rd-beat*`, `.rd-stamp` (1011-1103); `.rd-ending` (1105); `.rd-in .rd-stamp` (1258) and `@keyframes rd-stamp` (1267); `.rd-contest:not(.told)` (884-886); and the rules the deletions above leave dead: `.rd-ear-row` (343-359), `.rd-ear-says` (361), `.rd-foot-note` (604), `.rd-soft` (686), `.rd-earword` (726), and `.rd-edge` (577-598) if `Edge` goes (the tone rules at 599-602 keep their `.rd-outlook` half) |
| `src/game/scene.ts` | the `beat` handler (401-405), `showBeat` (597-623); the import of `BeatResult` (3) and `const GLOOM` (1026), which are then unused |
| `src/data/beats.ts` | `ASPECT_LINES` (35-148), `NOTHING_LINES` (151-187), `WAY_LINES` (204-237); the imports of `Choice` (1) and `BeatLines` (3). `WAY_INFO` (15-32) moves into the registry and is left behind as a shim until wave 3 has landed (section 11) |
| `src/data/matters.ts:37-48` | `BeatLines` (the interface at 45-48 and its comment at 37-44): nothing uses it once the three tables above are gone, so core deletes it. This is the only edit to that file. No pack's `matters.ts` is edited at all |
| `src/core/contest.ts` | `Telling.beats`, `Telling.ending` (385-392), the body of `tell` (426-451), the private `fill` (423) |
| `src/data/rivals.ts:13-14` | `Way`, `WAYS`: replaced by `Hold`, `HOLDS`, and left behind as shims until wave 3 has landed |
| `src/core/round.ts:31`, `src/core/region.ts:41` | `CHOICES`, `WON` |

**Stays**:

- The arithmetic. `ContestRecord.beats`, `points`, `sweep`, `rout` and every constant at `src/core/contest.ts:37-61`. The matter's two or three aspects are still tests of weight 1; the way's own trial still weighs as much as all of them together; points still give won, lost or even (`src/core/city.ts:1295-1312`). They are **never shown**: no screen reads `record.beats`, `record.points`, `beat.weight`, `beat.chance` or `beat.result`. The contest sheet reads the tests only through `tell()`. Of the record itself it reads what the header, the verdict and the ledger need (`round`, `foe`, `matter`, `choice`, `result`, `sweep`, `rout`, `how`, `battle`, `knowledge` and the ledger's fields) and nothing of the beats.
- The battle simulator behind the test of arms (`src/core/contest.ts:253-269`), untouched. "Watch the battle" (`Round.tsx:949-957`), `watchBattle`, `leaveBattle`, `Battle.tsx`, `src/game/battle/**`.
- The war council: `War.tsx` whole, but for its secrecy lines.
- `Before`, `later`, `told()`, `home()`, `openTidings`, `STRAY_CLICK_MS`, `restoreContest`.
- `thingName`, `BARE`, `ARMS_LINES`, `ARRIVAL_LINES`, `YIELD_LINES`, every matter's `ends`, every pack's `THINGS`, every export of `src/game/odds.ts`.
- In `Round.tsx`: `Who` (less one block), `Story`, `Versus`, `Outlook`, `Stakes`, `Chips`, `Meter`, `Ledger`, `YieldCard`, the day and done branches of `TidingsCard`.
- The `contest` CityEvent with its `result` (`src/core/city.ts:180, 1315`): its shape is pinned by a test. **No listener may read `result` from it.**
- `aweFavour(weight)` and `settlersOf(weight, room)` (`src/core/contest.ts:309, 314`) keep their names and signatures: `tests/peace.test.ts:6, 475-483` imports and calls them.

## 3. The ways

### 3.1 Types, verbatim

`src/data/rivals.ts` (core). `Way` meant two things: the way chosen, and what holds a city in the orbit. They are split. The three literals keep their values, so a saved `hold` and `army.how` do not change.

```ts
/** What holds a city in the orbit, and how a battle can end: fear, admiration or a treaty. */
export type Hold = 'arms' | 'awe' | 'terms';
export const HOLDS: readonly Hold[] = ['arms', 'awe', 'terms'];
/** @deprecated Use Hold. Kept so the page still links until the round's screens are rebuilt; the lead deletes it after wave 3. */
export type Way = Hold;
/** @deprecated Use HOLDS. The lead deletes it after wave 3. */
export const WAYS: readonly Hold[] = HOLDS;
// TemperDef.sway, HOLD_NAME, HOLD_KIND: Record<Hold, ...>.
```

`src/data/ways.ts` (NEW, core):

```ts
export type WayId = string;            // like foe and matter ids: heritage.ways[id]
export const YIELD = 'yield';          // giving way is not a way
export type RoleId = string;           // how townsfolk are turned out: the kit's PartyKit knows them

/** Something a city has or has not. */
export type Has =
  | { tech: TechId }                          // city.knows(tech)
  | { building: BuildingId; level: number }   // city.highest(building) >= level
  | { unit: UnitId }                          // a company of this kind fit to march
  | { soldiers: true };                       // canMarch(city.state.army)

export type Throws = { kind: 'host' } | { kind: 'aspect'; aspect: AspectId } | { kind: 'learning' };
export type Answers =
  | { kind: 'host' }
  | { kind: 'ear'; ear: 'awe' | 'terms' }
  | { kind: 'pride'; aspect: AspectId | null };   // null: nobody is proud against it

export interface PartyDef {
  from: { kind: 'host' } | { kind: 'companies'; unit: UnitId } | { kind: 'people' };
  /**
   * How people who are no company are turned out, from the head back. Also who goes when `from` finds no company.
   * Empty when `from.kind` is 'host'; otherwise the shares sum to 1.
   */
  roles: readonly { role: RoleId; share: number }[];
  /** For a party of people: each of these the city has adds a band to the party and BAND to its throw. Three at most count. */
  more: readonly Has[];
  abreast: 2 | 3;
  /** Metres a second. */
  pace: number;
  /** What they do in the moment before stepping off. */
  waits: 'stand' | 'chant' | 'talk';
  /** The party in a sentence: 'your porters'. */
  called: string;
  /** The heading while they go: 'The porters set out'. */
  sets: string;
  /** When the way's companies are wanting and plain townsfolk go in their place. */
  calledBare?: string;
  setsBare?: string;
  /** Who goes, said whole, when plain townsfolk go: 'Elders of the city, for want of heralds.' */
  goesBare?: string;
}

export interface Brings {
  share: number;          // of the stake
  favour?: number;        // per point of the neighbour's weight
  settlers?: number;      // how many times settlersOf(weight, room): 1 by awe, 2 by bounty
  knowledge?: number;     // per point of the neighbour's weight, into insight, up to the cap
  standing: number;       // base worth with a rival city, before its temper's sway
  hold: Hold;             // how a city won this way is held
}

export interface WaySaid {
  /** The party meets the neighbour. Uses {sent} {them} {at}. A clause in lower case with no full stop that ENDS with {at}. */
  met: readonly string[];
  /** The way's own trial. Uses {party} {them}. A clause in lower case with no full stop. Never starts with a placeholder or a name. Empty by arms. */
  won: readonly string[];
  lost: readonly string[];
}

export interface WayDef {
  id: WayId;
  name: string;           // 'By trade'
  verb: string;           // 'Send out the traders'
  text: string;           // one sentence for the choosing screen
  epoch: number;          // first epoch in which it is listed at all
  opens: readonly Has[];  // all must hold; empty: open from the founding
  needs?: { has: readonly Has[]; refusal: string };   // open, but not today
  throws: Throws;
  answers: Answers;
  suits: readonly AspectId[];   // matter aspects it is at home in
  against: AspectId;      // the aspect its own trial is recorded under (Beat.aspect)
  party: PartyDef;
  brings: Brings;
  said: WaySaid;
  /** The neighbour's resistance in words, softest first; null by arms. */
  hears: readonly [string, string, string, string] | null;
  /** Said when the matter is one of `suits`; '' when it never is. */
  home: string;
}

export type WayPatch = Partial<Omit<WayDef, 'party' | 'brings'>> & { id: WayId; party?: Partial<PartyDef>; brings?: Partial<Brings> };

export const COMMON_WAYS: readonly WayDef[];
export const YIELD_INFO: { name: string; verb: string; text: string };   // WAY_INFO.yield, word for word
export function defineWays(common: readonly WayDef[], patches?: readonly WayPatch[]): WayDef[];
```

`defineWays`: a patch with a known id is merged over the common row field by field; `party` and `brings` are merged one level down; `said` and every array are replaced whole. A patch with an unknown id must be a complete `WayDef` and is appended. It throws on an incomplete new way. There is no way to remove a row: a battle can end as arms, awe or terms (`src/core/city.ts:1313-1314`), so those three must always be there, and no pack needs to drop any other.

`src/data/heritage.ts` (core): `HeritagePack.ways?: readonly WayPatch[]` beside `things` (62-63). On `Heritage`:

```ts
readonly ways: Readonly<Record<string, WayDef | undefined>>;
readonly wayList: readonly WayDef[];
/** Ways one of whose `opens` is exactly this thing (the same discovery, or the same building at the same level). */
opensWith(has: Has): WayDef[];
/** Ways one of whose `party.more` is exactly this thing. */
addsTo(has: Has): WayDef[];
```

The constructor (115-159) throws, as it does for rivals and things at 145-156:

- if any `Has` of any way (`opens`, `needs.has`, `party.more`, `party.from.unit`) names a discovery, building, level or unit the pack lacks;
- if any foe lacks `faith` or `order`. Both are optional on `FoeDef` (`src/data/units.ts:265-266`), and today `earOf` (`src/core/region.ts:212-214`) would read a missing one as 0, so the neighbour would be free to move. All twelve foes of the two packs have both, so the throw is safe.

`src/data/heritages/<id>/ways.ts` (NEW, core) exports `WAYS: readonly WayPatch[]`, wired in `<id>/index.ts` beside `things: THINGS` (`two-rivers/index.ts:51`, `aegean/index.ts:56`). A rename is `{ id: 'trade', verb: 'Send out a cargo' }`. A way of a people's own is a whole `WayDef`. A later epoch adds rows with `epoch: 3`.

`src/core/round.ts` (core): `export type Choice = WayId | typeof YIELD;` (a string). `CHOICES` (31) is deleted; `choicesOf(heritage: Heritage): Choice[]` is every way's id in registry order, then `'yield'`.

### 3.2 The first set

Every id below was checked in the packs' `techs.ts`, `buildings.ts` and `units.ts`. The first table is what the player meets; the next three are every remaining field of every common row, in full, and what each pack patches.

| Way | Throws | Neighbour answers | Opens with | A win brings |
|---|---|---|---|---|
| `arms` By arms | the host (a battle) | its host | the founding; needs soldiers fit to march | all of the stake; held by fear |
| `awe` By awe | Faith, and its singers | `ear.awe` | the founding | under half the stake, favour, settlers; held by admiration |
| `terms` By terms | Order, and its heralds | `ear.terms` | the founding | a fair share of the stake; bound by treaty |
| `bounty` By bounty | Plenty | pride in plenty | epoch 1: `storehouse` level 1 (Raised granary; Jar store), which `granaries` / `pithoi` lets the city build | a small share, twice the settlers awe brings; held by admiration |
| `trade` By trade | Trade | pride in trade | epoch 1: `market` level 1 (Market stalls in both), which `barter` lets the city build | the same share as terms; bound by treaty |
| `works` By great works | Works | pride in works | epoch 2: `ziggurat` level 2 (Second terrace, by `stepped`; Painted hall, by `palace`) | half the stake, high standing; held by admiration |
| `learning` By learning | every discovery | pride with no aspect | epoch 2: Two Rivers `writing`; Middle Sea `script` | a modest share, and knowledge; bound by treaty |

`COMMON_WAYS`, rules:

| `id` | `epoch` | `opens` | `needs` | `throws` | `answers` | `suits` | `against` |
|---|---|---|---|---|---|---|---|
| `arms` | 1 | `[]` | `{ has: [{ soldiers: true }], refusal: 'The city has no soldiers fit to march.' }` | `{ kind: 'host' }` | `{ kind: 'host' }` | `[]` | `'might'` |
| `awe` | 1 | `[]` | none | `{ kind: 'aspect', aspect: 'faith' }` | `{ kind: 'ear', ear: 'awe' }` | `['faith']` | `'faith'` |
| `terms` | 1 | `[]` | none | `{ kind: 'aspect', aspect: 'order' }` | `{ kind: 'ear', ear: 'terms' }` | `['order']` | `'order'` |
| `bounty` | 1 | `[{ building: 'storehouse', level: 1 }]` | none | `{ kind: 'aspect', aspect: 'plenty' }` | `{ kind: 'pride', aspect: 'plenty' }` | `['plenty']` | `'plenty'` |
| `trade` | 1 | `[{ building: 'market', level: 1 }]` | none | `{ kind: 'aspect', aspect: 'trade' }` | `{ kind: 'pride', aspect: 'trade' }` | `['trade']` | `'trade'` |
| `works` | 2 | `[{ building: 'ziggurat', level: 2 }]` | none | `{ kind: 'aspect', aspect: 'works' }` | `{ kind: 'pride', aspect: 'works' }` | `['works']` | `'works'` |
| `learning` | 2 | `[{ tech: 'archives' }]` | none | `{ kind: 'learning' }` | `{ kind: 'pride', aspect: null }` | `[]` | `'order'` |

`COMMON_WAYS`, the party:

| `id` | `party.from` | `party.roles` | `party.more` | `abreast` | `pace` | `waits` |
|---|---|---|---|---|---|---|
| `arms` | `{ kind: 'host' }` | `[]` | `[]` | 3 | 2.2 | `'stand'` |
| `awe` | `{ kind: 'companies', unit: 'priest' }` | `[{ role: 'elder', share: 1 }]` | `[]` | 2 | 1.8 | `'chant'` |
| `terms` | `{ kind: 'companies', unit: 'envoy' }` | `[{ role: 'elder', share: 1 }]` | `[]` | 2 | 2.4 | `'talk'` |
| `bounty` | `{ kind: 'people' }` | `[{ role: 'porter', share: 1 }]` | `[{ tech: 'plough' }, { tech: 'salting' }, { building: 'storehouse', level: 3 }]` | 2 | 1.9 | `'stand'` |
| `trade` | `{ kind: 'people' }` | `[{ role: 'factor', share: 0.25 }, { role: 'porter', share: 0.75 }]` | `[{ building: 'market', level: 3 }]` | 2 | 2.0 | `'stand'` |
| `works` | `{ kind: 'people' }` | `[{ role: 'builder', share: 1 }]` | `[{ tech: 'paved' }, { building: 'wall', level: 2 }, { building: 'ziggurat', level: 3 }]` | 2 | 2.0 | `'stand'` |
| `learning` | `{ kind: 'people' }` | `[{ role: 'scribe', share: 1 }]` | `[]` | 2 | 2.0 | `'talk'` |

`COMMON_WAYS`, what a win brings:

| `id` | `share` | `favour` | `settlers` | `knowledge` | `standing` | `hold` |
|---|---|---|---|---|---|---|
| `arms` | 1 | | | | 90 | `'arms'` |
| `awe` | 0.45 | 4 | 1 | | 70 | `'awe'` |
| `terms` | 0.7 | | | | 75 | `'terms'` |
| `bounty` | 0.3 | | 2 | | 60 | `'awe'` |
| `trade` | 0.7 | | | | 50 | `'terms'` |
| `works` | 0.5 | | | | 80 | `'awe'` |
| `learning` | 0.4 | | | 12 | 60 | `'terms'` |

An empty cell is a field left out. `name`, `verb`, `text`, the rest of `party` (`called`, `sets` and the bare forms), `said`, `hears` and `home` are in section 12.

What each pack patches, and nothing else:

```ts
// src/data/heritages/two-rivers/ways.ts
export const WAYS: readonly WayPatch[] = [
  { id: 'trade', party: { more: [{ tech: 'donkeys' }, { tech: 'caravans' }, { building: 'market', level: 3 }] } },
  { id: 'learning', opens: [{ tech: 'writing' }], party: { more: [{ tech: 'school' }, { tech: 'archives' }, { tech: 'omens' }] } },
];

// src/data/heritages/aegean/ways.ts
export const WAYS: readonly WayPatch[] = [
  { id: 'trade', verb: 'Send out a cargo', party: { more: [{ tech: 'mules' }, { tech: 'seaways' }, { building: 'market', level: 3 }] } },
  { id: 'learning', opens: [{ tech: 'script' }], party: { more: [{ tech: 'lawgivers' }, { tech: 'archives' }, { tech: 'oracle' }] } },
];
```

Notes on the set:

- Bounty and works need no patch: `plough`, `salting`, `paved` and those building levels exist in both packs (Magazine is `storehouse` level 3 in both; Market hall and Stoa are `market` level 3).
- The common `learning` row opens with `archives`, which both packs have, so a pack that patched nothing would still pass the constructor's check. Both packs patch it.
- The wall as a band source for great works is meant. Its levels count toward Might and not Works (`src/core/fortune.ts:133`), so a works party can be "the more of them for your mudbrick wall": a great wall is a great work, and the choosing screen will say so.
- The storehouse opens bounty though its levels count toward Order and not Plenty (`src/core/fortune.ts:136`): it is the door, not the strength.
- By bounty has a prize of its own: twice the settlers awe brings. By trade starts at the same share as terms (0.7), not above it.
- The shares, standings and gains of the last four rows are starting values, untested. `src/core/army.ts:26-28` (`SPOILS_SHARE`, `AWE_FAVOUR`) stays, and a test pins the first three rows to it.

### 3.3 What is open, and what a refusal says

`src/core/contest.ts` (core):

```ts
export function has(city: City, h: Has): boolean;
export function hasName(heritage: Heritage, h: Has): string;
//  { tech }            -> the discovery's name: 'Writing'
//  { building, level } -> that level's name, up to any comma: 'Market stalls'
//  { unit }            -> the unit's name: 'Heralds'
//  { soldiers: true }  -> 'Soldiers fit to march'
export function isOpen(city: City, way: WayDef): boolean;      // city.state.epoch >= way.epoch and every `opens` had
export function lacksOf(city: City, way: WayDef): Has[];       // the `opens` not yet had
```

`src/core/city.ts` (core): `ways(): { def: WayDef; open: boolean; lacks: Has[]; can: Result }[]`, in registry order, leaving out ways of a later epoch. `can` is `canContend(def.id)`. `canContend(choice)` (1244-1251) refuses in this order, with exactly these words:

1. the day is done: as now (`this.closed()`);
2. `choice` is not `'yield'` and not in `heritage.ways`: "There is no such way.";
3. "Fortune's hand is still on the table.";
4. the way is not open: "That way is not open to the city yet.";
5. `way.needs` not met: `way.needs.refusal`. By arms that is "The city has no soldiers fit to march.", word for word as today: `tests/army.test.ts:109, 223-224`, `tests/contest.test.ts:257` and `tests/peace.test.ts:453` pin it.

`forecast()` (1270-1278) works for any defined way, open or not.

## 4. The neighbour's answer

`src/core/region.ts` (core), beside `earOf` (212-214):

```ts
export const PLAIN = 1.1, PROUD = 1.3;   // PLAIN was 0.9 in the first draft; raised by the lead's ruling 5
/** How sure of itself a neighbour is: the mean of its two ears. */
export function firmnessOf(f: Pick<NeighbourFigures, 'ear'>): number;
export function resistanceOf(answers: Answers, f: NeighbourFigures): number;
//  host  -> 0 (the battle answers)
//  ear   -> f.ear[answers.ear]
//  pride -> firmnessOf(f) * (answers.aspect !== null && f.values.includes(answers.aspect) ? PROUD : PLAIN)
```

`figures.ear` is the foe's `faith` and `order` plus the times it has grown; `values` is the temper's two aspects for a city and the band's own for a band (`valuesOf`, 194-198). `figures.strengths` keeps answering the matter's ordinary tests, as now. The civil ways do not use `strengths`: it is on another scale from the ears.

Resistance with `grown` 0, from the packs' `units.ts` and `rivals.ts` (each time grown adds 1 to an ear, and 1.1 or 1.3 to pride). For checking the code against; never shown:

| Neighbour (values) | awe | terms | civil, plain | civil, proud in |
|---|---|---|---|---|
| hill herders (might, plenty) | 1.5 | 1 | 1.38 | bounty 1.63 |
| Ubara (faith, plenty) | 2.5 | 3 | 3.03 | bounty 3.58 |
| marsh raiders (might, craft) | 1.5 | 4.5 | 3.3 | |
| Keshur (trade, craft) | 7.5 | 5 | 6.88 | trade 8.13 |
| The Landing (might, works) | 6.5 | 5.5 | 6.6 | works 7.8 |
| Dur-Sharri (order, works) | 6.5 | 9 | 8.53 | works 10.08 |
| cattle raiders (might, plenty) | 1.5 | 1 | 1.38 | bounty 1.63 |
| Halia (trade, craft) | 3 | 2 | 2.75 | trade 3.25 |
| sea raiders (might, trade) | 1.5 | 4.5 | 3.3 | trade 3.9 |
| Akra (might, works) | 7 | 6 | 7.15 | works 8.45 |
| Karum (faith, plenty) | 5 | 5.5 | 5.78 | bounty 6.83 |
| The Lion Gate (order, works) | 6.5 | 9 | 8.53 | works 10.08 |

Standing: `WON` (41) is deleted. `swayOf(def: RivalDef, brings: Pick<Brings, 'standing' | 'hold'>)` is `brings.standing` times `TEMPERS[def.temper].sway[brings.hold]`, which for arms, awe and terms is today's figure (132-134). `won(def, st, brings, day)` (154-163) takes the same pick and sets `hold` to `brings.hold`; the set-back at 157-161 stays tied to `hold === 'arms'`. `TRIBUTE` (63), `RivalState.hold` (71) and `tributeOf` (255) are by `Hold`.

## 5. The one result

The arithmetic of `src/core/city.ts:1295-1312` stands: the matter's aspects are tests of weight 1 against `figures.strengths` (`contest.ts:244-249`); the way adds its own trial of weight n; points give won, lost or even; sweep, rout and the damage rule stand. What changes is every place that asks whether the way is arms: each asks instead whether the way throws a host, so that a later way that throws a host is data only. With `way = heritage.ways[choice]`, there are five:

- `city.ts:1296`: `b.decisive && choice === 'arms'` becomes `b.decisive && way.throws.kind === 'host'`;
- `city.ts:1313-1314`: `let how: WayId | null = null;` and `if (result === 'won') how = way.throws.kind === 'host' && battle?.winner === 0 && (battle.ending === 'awe' || battle.ending === 'terms') ? battle.ending : choice;`. The cast `(choice as Way)` goes;
- `contest.ts:253`, in `planContest`: `if (choice === 'arms')` becomes `if (way.throws.kind === 'host')`;
- `contest.ts:267`: the host's trial is recorded under `aspect: way.against`, which for arms is `'might'` as now;
- `contest.ts:339`, the `fall` in `forecastOf`: `plan.choice === 'arms'` becomes `plan.way?.throws.kind === 'host'`.

When the trial decides. With n ordinary tests of weight 1 and the trial of weight n, a trial won wins the day unless every ordinary test was lost (then it is even), and a trial lost loses it unless every ordinary test was won (then even). By arms a battle can also be drawn: then the trial gives neither side a point, and the day is won, lost or even **on the ordinary tests alone** (`city.ts:1300, 1305-1310`). The stitching of section 7 does not branch on any of this: it reads `record.result`.

Only the way's own trial becomes data. By arms nothing else changes (253-269). For every other way, in place of 270-276:

```
aspect = way.against                    // the trial's Beat.aspect. By learning that is 'order': Beat.aspect is
                                        // required and checked on load (save.ts:441), and nothing shows it
mine   = throwOf(city, way)             // aspects(city)[throws.aspect], or learningOf(city)
       + backingOf(city, way)           // companies: VOICE * voices(city, unit), as now
                                        // people:    BAND * min(MOST_VOICES, how many of party.more the city has)
       + (matter.aspects has one of way.suits ? HOME : 0)
theirs = resistanceOf(way.answers, figures)
chance = beatChance(mine, theirs)       // unchanged: 0.15 to 0.85
```

`leans` is worked out in `planContest` beside it, for every way (arms too), and is kept in the plan and in the record:

```
leans.home  = matter.aspects.some((a) => way.suits.includes(a))
leans.proud = way.answers.kind === 'pride' && way.answers.aspect !== null && figures.values.includes(way.answers.aspect)
```

Both are false for a giving-way.

`voices` and the private `voicesOf` (`contest.ts:186-195`) take `kind: 'priest' | 'envoy'` today: widen the parameter to `UnitId`.

New constants in `contest.ts`: `HOME = 1.5`, `BAND = 1`, `BAND_HEADS = 4`, `LEARNED_PER = 2.75` (5 in the first draft; lowered by the lead's ruling 5). `learningOf(city)` is every discovery the city knows counted 1, each further rank of one a half, divided by `LEARNED_PER`. `BAND` stays 1 for this stage and is a balance point for R3 (section 14).

The trial's `thing` (kept in the record; the reckoning names the party, not this):

- companies: the lead company as now; with no company, a thing drawn for the way's aspect with `drawThing(thingsFor(city, way.against), pick)` as line 274 does today;
- people throwing an aspect: the same draw;
- learning: the last entry of `[...opens, ...party.more]` that is a `{ tech }` and that the city knows; entries that are not `{ tech }` do not count; with none (a way forecast before it is open) it is `{ kind: 'none' }`.

New and changed exports of `src/core/contest.ts`:

```ts
export function learningOf(city: City): number;
export function backingOf(city: City, way: WayDef): number;
export function voices(city: City, kind: UnitId): number;                                 // widened
export function sentOf(city: City, way: WayDef, setup: BattleSetup | null): Sent;        // section 8
export function sentLine(heritage: Heritage, way: WayDef, sent: Sent): string;           // section 8
export function sentName(heritage: Heritage, record: ContestRecord): string;             // section 7
export function leanLines(heritage: Heritage, way: WayDef, leans: Leans, foe: string): string[];
export function planContest(city, meeting, choice, round, trials?): Plan;                // Plan gains way: WayDef | null, sent: Sent, leans: Leans
export function forecastOf(city: City, plan: Plan): Forecast;
export function spoilsBy(matter: MatterDef, weight: number, share: number, sweep: boolean): Bundle;   // NEW
export function spoilsOf(matter: MatterDef, weight: number, how: Hold, sweep: boolean): Bundle;       // kept: spoilsBy with SPOILS_SHARE[how]
export function aweFavour(weight: number): number;                                       // kept as it is
export function settlersOf(weight: number, room: number): number;                        // kept as it is
export function tell(heritage: Heritage, record: ContestRecord): Telling;                // section 7
```

`spoilsOf` keeps its signature so that `tests/army.test.ts:292` and `tests/peace.test.ts:475-512` do not break. `tests/contest.test.ts:337` calls it with `r.how!`, which is now any way's id: core changes that line to `spoilsBy(h.matters[r.matter]!, w, h.ways[r.how!]!.brings.share, r.sweep)`.

`City.contend` (`city.ts:1313-1348`): `how` is found as the list at the head of this section says (the way chosen, or `'awe'` or `'terms'` when a battle ended so; both are ids in the registry). With `brings = heritage.ways[how].brings`:

- spoils: `spoilsBy(matter, w, brings.share, sweep)`, in place of `spoilsOf(matter, w, how, sweep)` (1322);
- favour: `Math.round((brings.favour ?? 0) * w)`, in place of `how === 'awe' ? aweFavour(w) : 0`;
- settlers: with `room = Math.floor(this.economy.housing - s.population)`, `brings.settlers ? Math.min(Math.max(0, room), Math.round(brings.settlers * settlersOf(w, room))) : 0`, in place of the `how === 'awe'` branch (1337-1341);
- knowledge: a win with `brings.knowledge` adds `Math.round(brings.knowledge * w)` to `state.insight`, up to `economy.insightCap` (as `city.ts:1188` caps a dawn's), and `record.knowledge` is what was added after the cap;
- standing: `wonOver(rival, st, brings, r.no)`, in place of `wonOver(rival, st, how, r.no)` (1348);
- `army.how[foe.id] = brings.hold` (1347), **not** `how`. `ArmyState.how` stays `Record<string, Ending>` (`src/core/army.ts:71`), `readArmy` (`save.ts:282-288`) is untouched, and `War.tsx:753` goes on printing "last bested by arms", "by awe" or "by terms": a neighbour won by trade reads "last bested by terms". That is accepted for this stage.

`forecastOf` branches on the way too (`contest.ts:363-366`: `how === 'awe'` twice and `wonOver(..., how, ...)`). It must read the same `brings` in the same way, or forecast and play disagree. `Forecast.beats` keeps its exact key set (`aspect, decisive, weight, mine, theirs, chance, held, thing`): `tests/contest.test.ts:211-226` compares it with `toEqual`.

`leanLines`: `way.home` when `leans.home` and it is not `''`; then "Nobody is prouder of their {aspect} than {them}." when `leans.proud`, where `{aspect}` is `ASPECT_INFO[way.answers.aspect].name` in lower case and `{them}` is `themOf(heritage, foe)`: "Nobody is prouder of their trade than Keshur.", "Nobody is prouder of their works than Akra." No verb follows a placeholder, so it reads for a city, for a band, and for an aspect whose name is a plural.

## 6. The forecast, in words

`Forecast` (`contest.ts:128-143`) gains, beside the fields it has:

```ts
way: Choice;                  // the way's id, or 'yield'
sent: Sent;
leans: Leans;                 // { home: boolean; proud: boolean }
/** The neighbour's resistance to this way; null by arms and for a giving-way. For choosing a word, never printed. */
hears: number | null;
/** Band sources (party.more) the city has not got: what would also count. */
wants: Has[];
// and won.knowledge: number, after the cap as the city stands
```

For a giving-way `sent` has no bands, `leans` is both false, `hears` is null and `wants` is empty. `Forecast.wants` is not the `lacks` of `city.ways()` (3.3): `lacks` is the `opens` a closed way still needs, `wants` is the `party.more` an open way could still gain. The band sources the city already has are in `sent.bands[].by`, and `sentLine` names them, so the forecast does not list them a second time.

`src/game/odds.ts` (round-ui, adding only): `export function hearsWords(hears: readonly [string, string, string, string], resistance: number): string`, on the cut-offs `aweWords` uses (`odds.ts:73-78`: up to 2, up to 4, up to 6, above). Every existing export stays as it is, so `War.tsx:17, 787-796` need no change.

The choosing screen has **two kinds of graded line and no more**: a way's outlook (in the pane of the way looked at, and repeated as one short word on each open way's row of the list, so that the ways can be compared), and the neighbour's resistance to the way looked at. Nothing else on it carries a word of how well anything stands.

What the pane of an open way says:

- its name, text and verb;
- **Who goes**: `sentLine` ("Spearmen, Slingers and Archers, with Spearmen of Ubara."; "1st Heralds and 2nd Heralds."; "Your traders, the more of them for your knowledge of pack donkeys and your market hall.");
- **How they will take it**: the one line from `hearsWords(way.hears, f.hears)`. By arms `hears` is null and the line is left out;
- the lines of `leanLines`;
- "Would also count: Caravans and Market hall." from `f.wants` through `hasName`, joined with commas and a last "and", when there are any;
- the headline from `outlook()` with the warning from `harm()` (`odds.ts:33-43`), unchanged: this is the way's outlook;
- the stakes in figures, as now, with knowledge as a chip when a win would bring it.

The way's own trial is not shown as a row and gets no word from `edge()`.

The matter's things are shown **once for all ways**, where today's `Tests` is (`Round.tsx:413-429`):

- the heading is "What the city brings to this matter" (today "What will be tried", 418);
- under it the single line "These count whichever way you choose.";
- the paragraph at 419 is deleted, and so is the foot-note at 424-426;
- each row names the aspect (as now), the city's thing and what the neighbour sets against it, in today's `Versus` layout, read from the forecast's beats that are not decisive (`beat.aspect` and `beat.thing` only);
- a row has **no graded word of its own**: no `Edge`, no "counts", no mark. Nothing on the screen speaks of weight.

## 7. The telling

### 7.1 Data model

`src/core/contest.ts` (core), in place of `Telling` at 385-392:

```ts
/** One thing of the city's that told in a contest. */
export interface ToldThing {
  aspect: AspectId;
  /** The way's own trial: the party sent. */
  own: boolean;
  /** As a sentence names it, in lower case: "your market hall", "your heralds", "your host". */
  mine: string;
  /** The city had nothing of the kind, and `mine` is BARE[aspect]. Only ever in `for`. */
  bare: boolean;
}

/** A contest in words. */
export interface Telling {
  /** The neighbour at the matter's place, as today. Kept; no screen of this stage shows it. */
  arrival: string;
  /** The heading while they go ("The heralds go out"), who goes (`sentLine`), and "To meet Keshur." All '' for a giving-way. */
  sets: string;
  goes: string;
  meets: string;
  /** Exactly three sentences, each whole; two for a giving-way. Joined with a space they are the one passage. */
  passage: string[];
  /** What told for the city: at most three, the party first when its trial was won. And against. */
  for: ToldThing[];
  against: ToldThing[];
  /** "Told for you: your heralds and your market hall." or "Nothing told for you." '' for a giving-way. */
  toldFor: string;
  /** "Told against you: your raised granary.", "Told against you: only what the city lacks." or "Nothing told against you." '' for a giving-way. */
  toldAgainst: string;
  /** One for each aspect of the matter in which the city had nothing: "The city has nothing yet that counts for trade." */
  teaching: string[];
  /** A drawn battle: "Your host and theirs fought to a standstill." Otherwise ''. */
  standstill: string;
  /** `leanLines` for this record. */
  notes: string[];
}
```

`thingName` (403-419) stays as it is.

`sentName(heritage, record)` is who went as the passage first names them. With `party = heritage.ways[record.choice].party` and `sent = record.sent`, it is the first of these that holds, in this order:

1. the way throws a host: "your host";
2. `sent.bands` is empty (it should not happen for a way; a damaged save might): `party.called`;
3. `sent.bare`: `party.calledBare ?? party.called`;
4. `party.from.kind` is `'companies'` and `sent.bands[0]` has a `unit` and a `no`: the lead company, `thingName` of `{ kind: 'company', unit, no }`: "your 1st Heralds", "your 1st Chorus";
5. otherwise: `party.called`.

`{party}` is `party.calledBare ?? party.called` when `sent.bare`, else `party.called`. Only awe and terms have the bare forms (`calledBare`, `setsBare`, `goesBare`). The fall-back to the plain form is there so that a record marked bare on any other way, which only a damaged or edited save could hold, prints a name and never "undefined": `tell()` runs on every restore.

`src/data/telling.ts` (NEW, core, pasted from section 12):

```ts
export const AT: Readonly<Record<MatterPlace, string>>;
export const TAIL: { both: readonly string[]; for: readonly string[]; against: readonly string[] };
export const CROSS: readonly string[];
```

### 7.2 The stitching

Every passage is three sentences: who went, to whom, where, and what of the city's told for it and against it; what the party did; how the matter ended. The ordinary tests are never told one by one, and at most one thing is named on each side.

```
ord  = beats that are not decisive;  dec = the decisive beat;  way = heritage.ways[record.choice]
them = themOf(heritage, record.foe)
fors = ord won  and thing.kind !== 'none', sorted by (mine - theirs) descending, then by index
agst = ord lost and thing.kind !== 'none', sorted by (mine - theirs) ascending, then by index
F = fors[0], A = agst[0]                       // either may be missing
tail = F and A ? 'both' : F ? 'for' : A ? 'against' : none
k = mix32(record.seed ^ record.round);  pick(set, salt) = set[mix32(k + salt) % set.length]

S1  = pick(way.said.met, 1)
      + (tail ? pick(TAIL[tail], 2) : '')
      with {sent} = sentName(), {them}, {at} = AT[matter.place],
           {for} = thingName(F.thing, F.aspect), {against} = thingName(A.thing, A.aspect)
S2  = way.throws.kind === 'host'
        ? the ARMS_LINES set chosen exactly as contest.ts:433-441 does now, by dec.line,
          with {mine} = 'your host' and {theirs} = them, as now
        : way.said[dec.result][dec.line % way.said[dec.result].length] with {party}, {them}
      and, when way.throws.kind is not 'host', and
            (tail === 'for' and dec.result === 'lost') or (tail === 'against' and dec.result === 'won'):
        put pick(CROSS, 4) in front of it
S3  = matter.ends[record.result] with {them}    (src/data/matters.ts:34; filled as contest.ts:449 fills it today)

passage    = [S1, S2, S3]
giving way = [lineOf(YIELD_LINES, k), matter.ends.lost], both with {them}      (the yield line is picked as today, contest.ts:449)
```

Many of the matters' `ends` hold `{them}` ("The tolls were set by {them}, and your landing took the smaller share."), so S3 always goes through the filler, for a giving-way too.

Rules:

- **No tail at all** when the city has nothing in the matter that is not bare. A new city's first rounds read "Your elders went to speak with the hill herders in the fields." and nothing after it.
- `CROSS` is never used with a `both` tail, with no tail, or by a way that throws a host.
- **No `{theirs}` of the neighbour's things anywhere in a passage.** `ARMS_LINES` keep their own `{theirs}`, which is the neighbour's name, as today.
- By arms `{sent}` is not used: the three `met` lines of arms do not name the host, because `ARMS_LINES` name "your host" in the next sentence. `sentName` still returns "your host" and the filler is still given it.
- Every sentence starts with a capital and ends with one full stop. The filler is new: today's `fill` (`contest.ts:423`) knows only `{them}`, `{mine}` and `{theirs}`. Write one that takes a line and a record of words, replaces every `{name}` it is given, puts a capital on the first letter and adds a full stop when the line does not already end in `.`, `!` or `?`. `ARMS_LINES`, `YIELD_LINES` and `ends` are whole sentences already; the way's lines and the tails are clauses.
- No new roll is drawn: every pick comes from `record.seed`, `record.round` and the `line` each beat carries, so a reload tells the same passage.

The card's three strings, and the arrival:

```
party   = way.party;  sent = record.sent
sets    = sent.bare ? (party.setsBare ?? party.sets) : party.sets
goes    = sentLine(heritage, way, sent)
meets   = 'To meet ' + them + '.'
arrival = as today (contest.ts:430)
giving way: sets, goes and meets are ''; arrival as today
```

The lines under the passage:

```
own     = { aspect: dec.aspect, own: true, mine: {party}, bare: false }      // by arms mine is 'your host'
wonOrd  = ord won,  sorted as fors but with bare ones kept, named thingName(thing, aspect)   (a bare one is BARE[aspect])
lostOrd = agst                                                               (a bare test lost is not named)
for     = (dec won  ? [own] : []) then wonOrd,  the first three
against = (dec lost ? [own] : []) then lostOrd, the first three
toldFor     = for.length     ? 'Told for you: '     + list(for)     + '.' : 'Nothing told for you.'
toldAgainst = against.length ? 'Told against you: ' + list(against) + '.'
            : some ord was lost with thing.kind === 'none' ? 'Told against you: only what the city lacks.'
            : 'Nothing told against you.'
list        = 'a' | 'a and b' | 'a, b and c'
teaching    = for each ord with thing.kind === 'none', in order: 'The city has nothing yet that counts for ' + ASPECT_INFO[aspect].name in lower case + '.'
standstill  = dec.result === 'held' ? 'Your host and theirs fought to a standstill.' : ''
notes       = leanLines(heritage, way, record.leans, record.foe)
giving way: for and against empty, toldFor, toldAgainst and standstill '', teaching and notes empty
```

A drawn battle puts the host in neither list. The lists do not hold every test: a bare test lost is in neither, and a fourth thing is dropped. No rule is needed against naming a thing twice: two tests of one matter never share an aspect, and no building or discovery counts for two.

"Only what the city lacks" is there so that a day lost, or won but not outright, never reads "Nothing told against you." when the one thing that told against the city was that it had nothing to show: a bare test lost is in neither list, and the teaching lines that follow say what was lacking. `against` itself stays empty in that case.

### 7.3 Sample passages

Built by hand from section 12, the packs' matters (`ends` copied from `src/data/heritages/*/matters.ts`) and the packs' level names. They are the standard a built passage is read against. Under each: the two lines.

Land of Two Rivers

- **Won, by terms.** Keshur, "The toll at the landing" (trade, order; by the water). Trade told for, order against, the heralds' trial won.
  "Your 1st Heralds went to speak with Keshur by the water, with your market hall on your side, though your raised granary had counted for little. Every objection they raised was answered by your heralds, and at last they raised no more. The tolls were set by your measure, and the boats paid at your landing."
  "Told for you: your heralds and your market hall." "Told against you: your raised granary."
- **Even, by bounty.** Ubara, "The boundary stones" (order, works; in the fields). Both against, the feast won.
  "Your porters carried bread and full jars to Ubara in the fields, though your raised granary had counted for little. Even so, the feast was long, and by the end of it Ubara spoke as guests do. The stones were set in a new line, halfway between the two old claims."
  "Told for you: your porters." "Told against you: your raised granary and your reed house."
- **Routed, by great works.** The marsh raiders, "Nets across the reach" (plenty, craft; by the water). Both against, the trial lost.
  "Your master builders named your great works one by one to the marsh raiders by the water, though your fishing jetty had drawn no praise. The tale was heard out, and the marsh raiders only shrugged. The nets stayed, and your boats fished what was left below them."
  "Nothing told for you." "Told against you: your master builders, your fishing jetty and your brickfield."
- **A drawn battle, even on the rest.** Keshur, "The wall across the old road" (works, craft; at the gate). Works for, craft against.
  "The horns were sounded, and your companies formed their ranks in sight of Keshur at the gate, with your second terrace on your side, though your brickfield had counted for little. All day your host and Keshur struggled, and neither could break the other. The wall stopped half built, and both sides went on claiming the road."
  "Told for you: your second terrace." "Told against you: your brickfield." "Your host and theirs fought to a standstill."
- **A new city, routed by terms with no heralds.** The hill herders, "Flocks in the barley" (plenty, might; in the fields). The city has nothing for either, so there is no tail. Both lost, and the elders' trial lost.
  "Your elders went to speak with the hill herders in the fields. When the talking was done, the argument had gone the other way. The barley was grazed to the stubble, and the herdsmen kept to their claim."
  "Nothing told for you." "Told against you: your elders." "The city has nothing yet that counts for plenty." "The city has nothing yet that counts for might."
- **Giving way.** The hill herders, "Flocks in the barley".
  "You let the hill herders have the matter, and the city went on with its day. The barley was grazed to the stubble, and the herdsmen kept to their claim."
  No lines under it.

The Middle Sea

- **Won, by awe, in the square.** Halia, "The festival of the Lady" (faith, craft, order; before the whole city). Faith and craft for, order against, the singing won. Only the most telling thing on each side is in the passage.
  "Your 1st Chorus stood and sang to Halia before the whole city, with your sacred enclosure to do you credit, though your jar store had done you little. In the hush after the singing, Halia bowed. Your people led the procession, and the Lady was thought to smile on you."
  "Told for you: your singers, your sacred enclosure and your knowledge of kiln pottery." "Told against you: your jar store."
- **Lost, by learning.** Akra, "The toll at the pass" (trade, order, works; on the road). Trade for, order and works against, the scribes' trial lost.
  "Your scribes carried their tablets to Akra on the road, with your stoa on your side, though your magazine had counted for little. The records were read out, and Akra cared nothing for tablets. The tally stood, and every cart paid to pass."
  "Told for you: your stoa." "Told against you: your scribes, your magazine and your painted hall."
- **Even, by trade.** The sea raiders, "The camp on the beach" (might, works; by the water). Both for, the goods refused.
  "Your traders set out their wares for the sea raiders by the water, with your stockade to do you credit. For all that, they named a price that the city could not take. They went at last, and nobody could say what had moved them."
  "Told for you: your stockade and your megaron." "Told against you: your traders."

### 7.4 What the reckoning says

Under the passage, in this order:

1. **The verdict**: one word and one note, with no score.

| Record | Word | Note |
|---|---|---|
| won, `sweep` | Won outright | Everything went the city's way, and the spoils are 50% greater. |
| won | Won | The city had the better of it. (The two notes for a host that knelt or took terms stay: `Round.tsx:706-707`.) |
| even | Even | as now (`Round.tsx:699`) |
| lost | Lost | {Them} had the better of it. |
| lost, `rout` | Routed | Nothing went the city's way. |
| yielded | You gave way | as now (`Round.tsx:702`) |

The 50% is a stake, not a chance; it is `SWEEP`, shown today at `Round.tsx:704-705`. `{Them}` is `themOf` with a capital. The two notes for an outright win and a rout do not use the words of the told lines ("Nothing told against you."), on purpose: a win can read "Nothing told against you." without being outright (a drawn battle won on the rest), and the two must not be taken for one another.

2. **What told**: `telling.toldFor`, then `telling.toldAgainst`, each as one plain line of text. Then each line of `telling.teaching`, then `telling.standstill` when it is not empty, then each line of `telling.notes`. For a giving-way none of them is shown.
   - **No row, no pill, no tag, no mark, no neighbour's thing, no heading with a number.** They are sentences. Round-ui prints the strings and does not read `telling.for` or `telling.against`; those are there for the tests.
3. **The ledger**, as now (`Round.tsx:729-835`), with one new row when `record.knowledge > 0`: label "Learned", "Your scribes brought home +N knowledge." The line at 741 ("of the favour is the goodwill your singers won.") stays for a win whose `brings.favour` is set.

## 8. Who goes: the party and the cast

### 8.1 The party (core)

```ts
export interface SentBand {
  /** The kind of company, or null for a band of townsfolk. */
  unit: UnitId | null;
  /** Fit men of the company, or heads in the band. Always 1 or more. */
  heads: number;
  /** One of a way's own companies (singers, heralds): its number, as `thingName` says it. */
  no?: number;
  /** A company lent by a city in the orbit: whose, and how it is turned out. */
  ally?: string;
  heritage?: HeritageId;
  arms?: readonly TechId[];
  /** A band of townsfolk beyond the first: the thing of the city's that put it there. */
  by?: ThingRef;
}
export interface Sent {
  /** In the order the rules found them. Empty when nobody goes. */
  bands: SentBand[];
  /** The way's own companies were wanting, and plain townsfolk go in their place. */
  bare: boolean;
  /** What the city's smiths know (`city.arms`, a getter: city.ts:834), for turning out its own companies. */
  arms: readonly TechId[];
}
export interface Leans { home: boolean; proud: boolean }
```

An optional field that does not apply is **left out**, never written as `undefined` or `null`: `tests/round.test.ts:536-549` round-trips a reckoning with `toEqual`. `unit: null` is a value and must survive the save.

`sentOf(city, way, setup)`, called in `planContest` before any roll, so it cannot know the result:

- **host**: one band for each squad of `setup.sides[0].squads` with `men > 0`: `{ unit, heads: men }`, with `ally`, `heritage` and `arms` copied where the squad has them (`src/core/battle/types.ts:23-26`). `no` is left out. No setup (no soldiers fit to march): no bands.
- **companies**: the ready companies of the unit, fullest first, `MOST_VOICES` at most (the filter of `voicesOf`, `contest.ts:186-188`): `{ unit, heads: men, no }`. With none: `bare: true` and one band `{ unit: null, heads: 3 }`.
- **people**: one band `{ unit: null, heads: BAND_HEADS }`, and one more `{ unit: null, heads: BAND_HEADS, by }` for each of `party.more` the city has, three at most. `by` is `{ kind: 'tech', tech }`, or `{ kind: 'building', building, level: city.highest(building) }`: **the city's highest level, not the level the row names**, so a city with a Great market is told "your great market".
- `arms` is `city.arms` in every case.
- Giving way: `{ bands: [], bare: false, arms: [] }`.

`sentLine(heritage, way, sent)`, the kinds that go in words, with no number of men:

- host: the distinct unit names of the city's own companies in order, then ", with " and each lent company as "{Unit} of {city}": "Spearmen, Slingers and Archers, with Spearmen of Ubara." A lent company is a band with an `ally`, which is the id of the rival city that lent it (`src/core/battle/types.ts:22-23`): `{city}` is `themOf(heritage, band.ally)`, and `{Unit}` is the unit's name in `HERITAGES[band.heritage ?? heritage.id]`. A unit name that starts "The " drops it and takes a capital, as `companyName` does (`src/core/army.ts:100-104`): the Middle Sea's singers, named "The chorus", are "Chorus" here.
- companies: their names by `companyName`: "1st Heralds and 2nd Heralds."
- bare: `party.goesBare`: "Elders of the city, for want of heralds." A way with no `goesBare` (see 7.1) gives "{Called}." from `party.called`.
- people: "{Called}." or, with further bands, "{Called}, the more of them for {thing} and {thing}." by `thingName` of each `by`; `{Called}` is `party.called` with a capital: "Your traders, the more of them for your knowledge of pack donkeys and your market hall."
- no bands: "{Called}."

### 8.2 The cast (valley)

`src/game/cast.ts` (NEW, valley). Pure: no three.js, no window, no game.

```ts
export interface CastFigure {
  band: number;                // index into sent.bands
  unit: UnitId | null;
  role: string | null;         // a RoleId
  heritage: HeritageId;        // whose gear
  arms: readonly TechId[];
  crew: 'driver' | 'fighter' | null;
  rig: number;                 // the cart he rides, or -1
  back: number;                // metres behind the head of the column
  side: number;                // metres to the right of its line
  pick: number;
  phase: number;
}
export interface CastRig { heritage: HeritageId; back: number; phase: number }   // a war cart
export interface Cast {
  pace: number;
  waits: 'stand' | 'chant' | 'talk';
  length: number;              // head to last heel, metres
  figures: CastFigure[];
  rigs: CastRig[];
}
/** Who stands where in the column. The same arguments always give the same cast. Nothing in them holds a result. */
export function castOf(sent: Sent, party: PartyDef, heritage: HeritageId, seed: number, round: number): Cast;
```

Rules of `castOf`, and where two disagree the earlier one wins:

1. **Never more figures than heads.** A host of two fit men is two figures.
2. One figure for every 4 heads of a company of the host and every 2 of a way's own companies, rounded down, and at least one a company: with the divisor `d`, `Math.max(1, Math.floor(heads / d))`. One figure a head for townsfolk (so 3, or 4 to 16).
3. At most 30 on foot: if over, raise the divisor by one and count again, so a fuller company never has fewer figures.
4. A cart company is one cart with its driver and fighter; a cart company with one head is its driver alone (rule 1). `castOf` is given a `HeritageId` and no pack, so it knows a cart by `BASE_STATS[unit].crew > 1`, with `BASE_STATS` imported from `src/data/units.ts` (119; a pack cannot change `crew`). The first three cart companies only; further ones are not drawn. A host of carts alone is its carts and their crews, with nobody on foot.
5. At least three on foot, **only when the heads on foot allow it**: when the divisor would leave fewer than three and the companies on foot have three heads or more between them, add figures to the fullest companies until there are three.
6. Order from the head: guard, spear, shock, archer, skirmish, priest, envoy; the city's own before lent; townsfolk by `roles` in order (each role takes `Math.round(share * heads)` of a band, the last role the rest); carts at the tail.
7. Abreast: `party.abreast`, or 2 when fewer than 7 go on foot. Files 0.7 m apart (the Middle Sea's level 2 gate is 2.3 m clear), ranks 1.05 m. A party whose `roles` name `porter` walks with its files 0.95 m apart, because a jar or a basket reaches about 0.55 m to the side (the figures chat's measure); it is two abreast, so it still clears the gate. A company starts a new rank; its short last rank is centred. 0.6 m between companies. A cart takes 4.6 m.
8. Jitter of up to 0.07 m either way. Every draw comes from `contestRoll(seed, round, 32).fork(i)` (`contest.ts:181-183`; indices 0 to 3 and 15 are in use).
9. An own company's `heritage` and `arms` are the city's and `sent.arms`; a lent one's are its own.

There are no pack animals and no drovers in this stage: porters under their loads show the goods.

### 8.3 The figures (host-ui)

`src/kit/parties.ts` (NEW, host-ui). No existing kit file is edited. `Warband.finish` keys its meshes by the `GearDef` object (`src/kit/warband.ts:290-299`), so a copy of a people's `WarKit` with a few more gear entries shares meshes with the real soldiers. It **throws on a gear id the kit does not make**, so every id below must be in the kit or be one of the new pieces.

```ts
export const ROLE_IDS = ['elder', 'porter', 'factor', 'builder', 'scribe'] as const;
export interface PartyKit {
  /** The people's war kit with the party's pieces added to its gear: what the Warband is given for everyone. */
  kit: WarKit;
  /** How one person of a role is turned out. A role this kit does not know is turned out as an elder. */
  role(id: string, dress: DressLook, side: SideColours, pick: number): SoldierLook;
}
export const PARTY_KITS: Readonly<Record<HeritageId, PartyKit>>;
```

`parties.ts` imports **nothing from `src/data/ways.ts`**: role ids are plain strings here, and it exports `ROLE_IDS` itself. The tests chat adds a test that every role named by any way of any pack is in `ROLE_IDS`, so a misspelt role cannot quietly become an elder.

| Role | Weapon (pose) | Two Rivers gear | Middle Sea gear |
|---|---|---|---|
| elder | none | `heraldRobe`, `beard`, `sash` | `robeLong`, `beard`, `sash` |
| porter | none | `headband`, `belt`, and one load | `headband`, `kiltBorder`, and one load |
| factor | none | `heraldRobe`, `heraldCap`, `sash`, `tablet` | `robeLong`, `petasos`, `sash`, `tablet` |
| builder | blade (the tool sloped) | `capLeather`, `belt`, `sash`, `mallet` | `capLeather`, `kiltBorder`, `waistBand`, `mallet` |
| scribe | none | `heraldRobe`, `sash`, `tablet` (and `hair` set to the skin colour) | `robeLong`, `diadem`, `sash`, `tablet` |

- **Every role wears exactly one piece that takes the side colour**: a `sash`, a `headband`, or the Middle Sea's `waistBand`. That is what keeps the city's people blue (STYLE.md section 10). **No cap takes the side colour**: `capBand`, `archerBand`, `plume` and `heraldRibbons` are not used. `capLeather`, `heraldCap`, `petasos` and `diadem` are plain in both kits as read for this brief (`src/kit/two-rivers/soldiers.ts:200, 242`; `src/kit/aegean/soldiers.ts:214, 257, 259`); if one turns out to be sided, leave it off and say so.
- **A shaven head is not a gear id** in either kit, and `Warband.finish` would throw on one. The Two Rivers scribe is shaven by setting `hair` to the skin colour in his look, as the singers' look does (`hair: skin.clone()`, `src/kit/two-rivers/soldiers.ts:401`). Nothing for it goes into `gear`.
- A porter's load by `pick`: under one third `sackBack`, under two thirds `basketHead`, else `jarShoulder` (in the Middle Sea the jar is an amphora).
- The builder's colours are `dress.founders`; everyone else's tunic and kilt are picked from `dress.tunics` and `dress.kilts` by `pick`. Colours come from the people's own `Kit.dress` (`DressLook`, `src/kit/kit.ts:33-39`), so they read as the city's people and not its soldiers.
- Newly modelled, each of 1 to 140 triangles (the limit of `tests/warkit.test.ts:42-49`), colours from the kits' own palettes only: `sackBack` (anchor body), `basketHead` (head), `jarShoulder` (body), `tablet` (handL), `mallet` (handR). Five pieces for each people; none of them is sided.
- If the pose for weapon `blade` draws a blade of its own, use `none` for the builder and say so.

## 9. The setting-out

### 9.1 Staging

On `contend`, if anybody goes (`record.sent.bands.length > 0`), the outcome is held back for `MARCH_MS = 5000`, and the valley shows the party leave.

- **Muster.** The head of the column stands where the main road crosses the wall plot's outer face (the point `src/game/scene.ts:507-511` already finds), plus `MUSTER_AHEAD` metres (0 as built). The column runs back through the gate along `roads[0]`. With no wall built the same point is used.
- **Path.** `roads[0]` reversed: on both maps its first point is the valley's edge, (60, -3), and its last is the town end (`src/data/heritages/two-rivers/map.ts:72`, `aegean/map.ts:94`), so the party walks it backwards. A figure is hidden once within 0.5 m of the edge.
- **Clock.** March time `t` in seconds; every position is a function of `t`:
  - `covered(t) = 0` for `t <= 0.6`; `pace * u * u / 0.8` for `u = t - 0.6 < 0.4`; `pace * (u - 0.2)` after.
  - A figure stands at `along(path, path.gate + ahead + covered(t) - back)`, `side` to the right, `y = map.heightAt`.
  - `stride = covered * 4.1 + (phase - 0.5) * 0.35`. Write the literal 4.1: it is the battlefield's walking stride, a private constant at `src/game/battle/playback.ts:116` that cannot be imported.
  - Clip: `cast.waits` until 0.6, then `march`; crew play `ride`; a cart's `rolled` is `covered`.

| t | What happens |
|---|---|
| 0 | The front rank stands in the gate's mouth, the camera goes to the gate, the card is up. |
| 0.6 | All step off together. |
| 5.0 | The hold ends and the outcome shows. By arms the head is 9.2 m out; singers 7.6 m; heralds 10.1 m. The tail of a long column is still inside the gate. |
| after | They walk on to the edge behind the outcome and vanish there; then the march is cleared. |

- **The end of the hold is wall clock**: one `window.setTimeout` in `Game`. The scene's frame caps `dt` at 0.05 (`scene.ts:832`) and frames are throttled in a hidden pane, so frames must never end it.
- **Camera.** Copy what `BattleScene.frameUp` does (`src/game/battle/field.ts:95-129`): add one ground vector to the controls' target and the camera's position, ease the zoom, call `updateProjectionMatrix()`. `Stage.camera`, `Stage.controls` and `Stage.viewHeight` are public (`src/render/stage.ts:86-92`).
  - Zoom: `clamp(home.zoom, 1.3, 1.9)`. At a canvas 720 px high that makes a man 25 to 36 px tall.
  - Aim: the point 3.5 m outside the gate along the road is put at **the centre of the free canvas to the right of the card**. With the canvas `W` by `H` CSS pixels and zoom `z`, the free canvas runs from `MARCH_CARD_PX` to `W`, so the aim sits `MARCH_CARD_PX / 2` pixels right of the canvas's centre: the controls' target is the aim point moved `(MARCH_CARD_PX / 2) * viewHeight / (H * z)` metres along the camera's screen-left direction on the ground. `MARCH_CARD_PX = 332` is exported from `src/game/store.ts` (the card is 320 px wide, 12 px from the left). When `W - MARCH_CARD_PX` is under 200 the aim is the canvas's centre.
  - Ease: `k = 1 - exp(-dt * 3.2)` each frame. The azimuth is left as the player has it.
  - The pose is saved when the march begins; when `game.marching` goes false the camera eases home at the same rate. A drag or a wheel on the canvas lets go for good, with no return. A drag is what the scene already calls one: `this.dragging`, set at `scene.ts:292` once the pointer has moved more than 6 px with the button down. **A press that ends as a click does not let go**: it passes the march (9.2) and the camera eases home, exactly as when a key passes it. So do not let go on `pointerdown`: every click begins with one. The listeners go on `this.listening.signal` (`scene.ts:171, 288`).
- **Reduced motion does not switch the march off.** When `window.matchMedia('(prefers-reduced-motion: reduce)').matches` (read in the scene when the march begins), the camera **snaps** to the gate and snaps home (`k = 1`) instead of easing. The figures still walk and the hold still runs its five seconds. Nothing else is gated on it: not the hold, not the card, not the figures.
- **Light.** `wantedHour` (`scene.ts:642-646`) holds `CONTEST_HOUR` while `game.marching` or the march's own clock is under five seconds, then goes to dusk.
- **The neighbour's waiting party stands off the centre line.** There is one party a day, at the matter's place (`scene.ts:584-588`). Two of the five places are on the column's road, and the column would walk through them (`scene.ts:513-514`):
  - the gate party stands in single file (`across: 1`), 2.0 m from the road's centre line on the side away from `map.halt`;
  - the road party stands in single file on the halt's side, 1.7 m off, and 0.3 of the way from the edge to the gate. Today it is 0.25 (`scene.ts:514`); the change is meant;
  - `Townsfolk.muster` trades a bad spot for the nearest good one within 3.2 m (`src/game/townsfolk.ts:348-375`), and `standable` (`scene.ts:567-577`) counts the road as good, so a figure could be traded back into the column's path. For the gate and road musters the `ok` predicate passed to `sendParty` must also refuse any point within 1.3 m of `roads[0]`;
  - the fields, water and plaza parties are left where they are. Nobody has checked them against the column's route: the lead looks at all five places on both maps.
- **The Middle Sea's level 2 gate is not an open passage.** `src/kit/aegean/wall.ts:257` fills it with a solid dark box 1.78 m deep on the wall's centre line ("whoever walks in is lost to sight for a moment"). With the head at the plot's outer face, about 2.8 m from that line, whoever stands about 1.9 to 3.7 m behind the head at `t = 0` is inside the box and unseen, and every walker vanishes for that stretch as he passes through. That is the wall as it is built and not a fault of the march: do not report it as one, do not edit the wall, and assert nothing in a test about a figure being seen. The lead weighs it when picking `MUSTER_AHEAD`. The Land of Two Rivers' gatehouse is open under its bridge (`src/kit/two-rivers/wall.ts:170`). The clear width of 2.3 m is right (`aegean/wall.ts:162, 252`).
- **One Warband** on the default `staticKitMaterial()` (`warband.ts:259`), in the city's side colours, and one `CartRig` for each people whose war carts are in the cast (three carts at most). There are no other rigs.

### 9.2 Passing it

- Space, Enter or Escape, once each (`e.repeat` ignored); a click on the card; a click (not a drag) on the city. Every other key does nothing while the party sets out, which also closes today's gap where F opens the chronicle mid-telling (`src/game/main.tsx:116-120`).
- The card ignores a click with `e.detail > 1` or within 400 ms of mounting, so the second half of a double-click on the way's button does not pass the march.
- Passing ends the hold. The figures are not popped: they finish their walk beside the outcome.
- A giving-way, a reload and coming back from the battle: no march. `restoreContest` gives `march: false, before: null`.

### 9.3 Secrecy

Nothing on screen may give the result away until the march has finished or been passed.

- **One getter**: `Game.marching` is `ui.getState().contest?.march === true`. The five written-out copies of `contest.shown < contest.record.beats.length` (`game.ts:104`, `Hud.tsx:75`, `War.tsx:104`, `scene.ts:645`, `Round.tsx:205`) all go. (`main.tsx:105` is not a copy of it: it is the show-the-rest loop, and goes under section 2.) Booleans read `game.marching`; figures read `contest?.before ?? null`, which `endMarch` sets to null.
- `Before` (`store.ts:42-49`) gains `insight: number`: a win by learning changes the knowledge in hand.
- The events `Game.contend` holds in `later` are let go by `told()`, now called from `endMarch`.
- The scene's `contest` handler must not read the event's `result`. The cast, the card, the light and the camera read only: `record.round`, `foe`, `matter`, `choice`, `sent`, `leans`, `seed`, and `telling.sets`, `goes`, `meets`.
- **While `contest.march` the passage, the verdict, the lines under it and the ledger are not rendered at all.** They are not in the DOM; hiding them with CSS is not enough.
- While marching: the top bar shows `before`; the goal card, the epoch chip, the discoveries and host buttons stay shut with "Awaiting word: the party is still setting out."; the street keeps yesterday's head-count (`scene.ts:874`); a building a rout damaged looks whole (`Hud.tsx:361-362`).
- Until every chat of wave 3 has handed back, `contest.shown` is undefined and `game.telling` is gone, so the old screens show the live city during the march. No look at secrecy means anything before wave 4.

## 10. The record and the save

`ContestRecord` (`contest.ts:93-126`) keeps every field. Changes:

```ts
choice: Choice;                 // a way's id or 'yield'
how: WayId | null;              // by arms still 'awe' or 'terms' when the battle ended so
sent: Sent;                     // NEW: who set out, as they stood before anything befell them
leans: Leans;                   // NEW
knowledge: number;              // NEW: what a win put into insight, after the cap
```

`Annal.choice` (146-153) is a way's id or `'yield'`.

`src/core/save.ts` (core): `SAVE_VERSION = 8` (line 29). Nothing in `CityState` changes outside `round.contest`: opening a way is a pure reading of discoveries and buildings. A version 7 city in its day loads unchanged; the `legacy` flag (`version < 7`, line 68) is untouched. `tests/round.test.ts:591` asserts `expect(SAVE_VERSION).toBe(7)`: core changes it to 8.

- Line 7 and line 382: `WAYS.find` becomes `HOLDS.find`.
- Lines 415 and 454, and the import of `CHOICES` at line 16: a choice is valid if it is `'yield'` or `heritage.ways[choice]` exists. `CHOICES` is deleted, so its other use goes too: the import at `city.ts:19` and the test at `city.ts:1247` (refusal 2 of section 3.3). An annal or a contest naming a way the pack no longer has is dropped, as for an unknown foe.
- Line 456: `how` is null or an id in `heritage.ways`.
- `readContest` (452-475) reads the three new fields. **The defaults below apply to any file in which a field is missing, whatever its version**, not only to version 7. `leans` is both false and `knowledge` is 0. With `from = heritage.ways[choice].party.from.kind`, `sent` is the first of these that holds:
  - for a giving-way: no bands, `bare: false`, `arms: []`;
  - the record has a battle: one band for each squad of `battle.setup.sides[0].squads` as `sentOf` makes them, `bare: false`, and `arms` is `battle.setup.sides[0].arms`;
  - no battle and `from` is `'host'`: `{ bands: [], bare: false, arms: [] }`. A version 7 record by arms can carry `battle: null` (`save.ts:464` lets it through for any choice), and its decisive `thing` is `{ kind: 'host' }`: it must not be read as a bare party, because arms has no bare words;
  - no battle, `from` is `'companies'`, and the decisive beat's `thing` is a company (`save.ts:429-430` keeps it): one band `{ unit: thing.unit, heads: heritage.units[thing.unit].stats.men, no: thing.no }`, `bare: false`, `arms: []`. So an old record still says "your 1st Heralds";
  - no battle, `from` is `'companies'`, and the decisive `thing` is not a company: `{ bands: [{ unit: null, heads: 3 }], bare: true, arms: [] }`. So an old record is told "your elders", as the new rules would tell it;
  - no battle and `from` is `'people'` (no version 7 record is one): `{ bands: [{ unit: null, heads: BAND_HEADS }], bare: false, arms: [] }`.
- New `readSent(heritage, way, saved)`, to match `readBattle` (297-341), which it follows rule for rule so that it **gives back exactly what `contend` wrote** (`tests/round.test.ts:536-549` compares with `toEqual`):
  - `bands` must be a list of at most 24; a longer one makes the contest unreadable, as `readBattle` refuses more than 24 squads (303);
  - a band's `unit` is in `UNIT_IDS` or is null. A band whose `unit` is neither makes the contest unreadable, as a bad unit does in `readBattle` (307). So does a band whose `unit` is null by a way whose `from` is `'host'`, and one whose `unit` is not null by a way whose `from` is `'people'`;
  - `heads` is a whole number (floored). For a company it is clamped to the unit's `stats.men`, read from the band's own people when it has a `heritage` and from the city's otherwise, as `readBattle` clamps `men` (309-310); for townsfolk it is at most `BAND_HEADS`. A band with `heads` under 1 is **dropped**, as `readBattle` drops a squad with no men (311), so that "by arms, `sent` equals the battle's first side squad for squad" still holds after a reload of an edited file;
  - `no` is kept when it is a number of 1 or more, floored (as `save.ts:430`), and left out otherwise;
  - `ally` is kept only when `heritage.rivals[ally]` exists; `heritage` only when `isHeritageId` passes it; a band's `arms` is filtered by that people's `isTech` (as `save.ts:315-317`);
  - `by` goes through `readThing` and is left out when that gives null;
  - `Sent.bare` is true only when the file says `bare === true` **and** the way's `from` is `'companies'`. Any other way reads `bare: false`, whatever the file says: only awe and terms have words for a bare party;
  - `Sent.arms` is the list filtered by `heritage.isTech` (as `save.ts:327`), or `[]` when it is not a list;
  - optional fields are left out when absent, never written as `undefined` or `null`; `unit: null` is kept.
- `army.how` stays `Record<string, Ending>` (`army.ts:71`); section 5 says what is written to it.
- `sentLine`, `sentName` and `telling.sets` must cope with empty `bands`, and with a bare party on a way that has no bare words (7.1, 7.2, 8.1): `tell()` runs on every restore, and a load must never print "undefined" or throw.

## 11. Who builds what

Each job below is its own chat in this project, working from this brief. Nobody edits a file that is not theirs. Nobody commits, stashes, checks out, restores or resets. Nobody installs anything or starts a server. Node is not on PATH on the build machine: put the portable Node folder on PATH first.

**No build chat opens a browser.** Every look in a browser is the lead's, in wave 4. Each chat is checked by `npx tsc --noEmit`, `npx vitest run` and (from wave 3) `npx vite build` only.

**Every chat builds into a folder of its own.** `vite.config.ts` sets no `outDir`, so a plain `npx vite build` empties and writes the project's one `dist/`, and four chats build at the same time in wave 3. Each chat runs `npx vite build --outDir <a scratch folder of its own, outside the project> --emptyOutDir` and never writes `dist/`. A build compiles every chat's files, half-edited ones among them, so a failure in a file the chat does not own is reported as that chat's and is not a failure of its own job. The lead runs the one build that counts, after wave 3.

Section 13 lists what the lead will look at, so that each chat knows what it will be judged on.

**Order.**

- **Wave 1a**: core's rules and save (11.1); and beside it host-ui part one, `src/kit/parties.ts` (11.3), which depends only on the kit.
- **Wave 1b**: core's telling (11.2). Core hands back twice: once after 1a, once after 1b.
- **Wave 2**: the shell (11.4); and beside it the tests chat, part one (11.5): its run of the older tests and its measurement table, which need only core. The lead reads those figures before the screens are built.
- **Wave 3**, all at the same time: round-ui (11.6), city-ui (11.7), host-ui part two (11.8), valley (11.9).
- **After wave 3** the lead deletes the shims: `Way` and `WAYS` in `src/data/rivals.ts`, `WAY_INFO` in `src/data/beats.ts`. They are kept until then because `Round.tsx:7` and `Round.tsx:12` import `WAY_INFO` and `WAYS` as values, and the page will not link without them.
- **Wave 4**: the tests chat, part two (11.10): `tests/march.test.ts` and the kit tests. Then the lead's looks in the browser.

**What may fail between waves.** Each chat reports the list of files `npx tsc --noEmit` complains of.

- After waves 1a and 1b: errors only in `src/game/ui/Round.tsx`.
- After wave 2: errors only in `src/game/ui/Round.tsx`, `src/game/ui/Hud.tsx`, `src/game/ui/War.tsx`, `src/game/scene.ts`.
- In wave 3 each chat reports that no error is left in its own files; errors in another wave 3 chat's files are that chat's.
- After wave 3: none.
- An error in any other file is reported to the lead, not fixed by a chat that does not own the file.

`npx vitest run` (it does not typecheck) must pass after every wave, **but for these tests, which are allowed to fail from wave 1a on, with their figures reported and nothing tuned**. `HOME` now also lifts awe in matters of faith and terms in matters of order, so the pace of a scripted player may move:

- `tests/economy.test.ts`, the suite "pacing in the $name" that starts at line 38, its test "a focused player reaches the second epoch in eight to twelve rounds" (43-50, with the figures it logs at 38-41);
- `tests/economy.test.ts`, the suite "thirty rounds in the $name, by every way" (65-123), two of its tests: "plays thirty rounds by %s without a refusal it did not expect" (73-81) and "meets its neighbour the way it said: by arms once it has soldiers, and by terms until then" (83-106). Lines 67-71 are the suite's own runs and its log. Neither test asserts a pace: they assert that nothing was refused, that thirty days were played and which way was sent. They are named because the code review named them. A failure in either is more likely a fault in the new `canContend` or `choicesOf` than a moved pace, so the report gives the refusal or the count that failed, and it is never waved through as pacing;
- `tests/economy.test.ts`, "and enters the second epoch in eight to twelve rounds, as a city that is dealt nothing does" (142-148): the same bound on the same player;
- `tests/round.test.ts`, the suite "pace" (446-458), which is core's.

These are "the named tests" wherever this brief says so. A chat that sees one of them fail reports the round each seed entered the second epoch in (or, for the two of the thirty rounds, what was refused or miscounted), and stops there: the lead rules.

**Every other test must pass.** Tests that rest on the same seeded runs are not named and may still move: `tests/economy.test.ts:52-62` (the same `runs` as 43-50) and 108-122 (from `played`, line 67), the rest of the suite that starts at 125, and the seeded searches at `tests/peace.test.ts:458-515` and `tests/contest.test.ts:318-350`. If one of those, or any other test in a file the chat does not own, fails, the chat does not edit the test and does not tune a constant: it reports the test with its figures, leaves it as it is and hands back, and the lead rules.

**Files for this job.**

| Chat | Owns |
|---|---|
| core | `src/core/{city,round,contest,army,region,fortune,clock,save}.ts`, `src/data/rivals.ts`, `src/data/heritage.ts`, `src/data/heritages/*/index.ts`, `src/data/heritages/*/rivals.ts`, `tests/helpers.ts`, `tests/round.test.ts`, `tests/contest.test.ts`. NEW: `src/data/ways.ts`, `src/data/heritages/two-rivers/ways.ts`, `src/data/heritages/aegean/ways.ts`, `src/data/telling.ts`, `tests/ways.test.ts`. For this job only: `src/data/beats.ts`, and `src/data/matters.ts` lines 37-48 |
| shell | `src/game/game.ts`, `src/game/store.ts`, `src/game/main.tsx` |
| round-ui | `src/game/ui/Round.tsx`, `src/game/ui/round.css`. For this job only: `src/game/odds.ts`, adding only |
| city-ui | `src/game/ui/{Hud,SidePanel,TechTree,Fortune,parts}.tsx`, `src/game/describe.ts`, `src/game/game.css` |
| host-ui | `src/game/ui/{War,Battle}.tsx`, `src/game/battle/{field,playback}.ts`, `src/game/ui/host.css`. NEW: `src/kit/parties.ts` |
| valley | `src/game/{scene,townsfolk,weather,markers}.ts`. NEW: `src/game/cast.ts`, `src/game/march.ts` |
| tests | every `tests/*.test.ts` but round, contest and ways; `tests/helpers.ts` by adding only. NEW: `tests/march.test.ts` |

One file is under two chats: `tests/helpers.ts`. It is core's in wave 1 and the tests chat's, by adding only, from wave 2 on; the two never hold it at the same time. No other file is under two chats.

Still nobody's: every other file under `src/kit/**`, `src/render/**`, `src/gallery/**`, `src/game/ui/{Founding,emblems,icons,skylines}.tsx`, every pack's `matters.ts`, and the docs. The lead updates `docs/PLAN.md` section 11.1, `docs/STYLE.md:211` (a line on the one outcome and the setting-out) and the README after the stage is checked.

### 11.1 Core, wave 1a: the registry, the region, the plan, the city, the record and the save

Add, as given in sections 3, 4, 5, 6, 8.1 and 10:

- `src/data/rivals.ts`: `Hold`, `HOLDS`, and the two shims of 3.1.
- `src/data/ways.ts`: every type of 3.1, `COMMON_WAYS` (the seven rows of 3.2 with the words of section 12), `YIELD_INFO`, `defineWays`.
- The packs' `ways.ts`, exactly as in 3.2, wired in each `index.ts`.
- `src/data/heritage.ts`: `HeritagePack.ways`, `Heritage.ways`, `wayList`, `opensWith`, `addsTo`, the two new throws.
- `src/data/beats.ts`: `WAY_INFO` stays for now, marked `/** @deprecated The registry has these words. The lead deletes it after wave 3. */` and typed `Readonly<Record<Hold | 'yield', { name: string; verb: string; text: string }>>`, so that its import of `Choice` (line 1) goes. Its words do not change.
- `src/core/round.ts`: `Choice`, `choicesOf`; delete `CHOICES`; the import of `Way` (4) goes.
- `src/core/region.ts`: section 4. Every `Way` in it becomes `Hold`: the import (5), `TRIBUTE` (63), `RivalState.hold` (71), `settle(st, before, way: Way | null)` (145) and `tributeOf` (255); `WON` (41) is deleted, and `swayOf` (132) and `won` (154) take the pick of `Brings`.
- `src/core/contest.ts`: sections 3.3, 5, 6 and 8.1 but for `sentLine`, `sentName` and `leanLines`; the record fields of 10. The import of `Way` (7) goes: `ContestRecord.how` (99) is `WayId | null` and `spoilsOf` (299) takes `how: Hold`. `tell()` is left as it stands in this wave, changed only as far as it must be to compile.
- `src/core/city.ts`: `ways()`, `canContend`, the five changes at the head of section 5 that are in this file (1296, 1313-1314), `contend` reading `brings` (section 5), `tributeToday(foe, hold: Hold)` (252), the orbit event's `hold: Hold` (182). The imports of `Way` (7) and `CHOICES` (19) go.
- **No file of core's may be left leaning on a shim.** The old names still compile against the shims, so nothing but this rule forces the change, and the lead's deletion of the shims after wave 3 would then break core.
- `src/core/save.ts`: section 10.
- `tests/helpers.ts`: `open(city: City, way: WayId): City`, which teaches and raises what a way needs to be open.

Tests, in this wave:

- `tests/round.test.ts`: `CHOICES` at 4, 186, 219 becomes `choicesOf(H)`; line 591 expects 8.
- `tests/contest.test.ts`: `CHOICES` at 9 and 234-235 becomes `choicesOf(H)`; line 337 as section 5 says. The telling suite (397-456) is left for wave 1b.
- `tests/ways.test.ts` (NEW):
  - every `Has` in every way of every pack names something real;
  - each pack has arms, awe and terms; a patch renames; a whole row adds; an incomplete new row throws;
  - the first three rows' share, favour and standing equal `SPOILS_SHARE`, `AWE_FAVOUR` and 90, 70, 75; awe's `settlers` is 1 and bounty's 2; trade's share equals terms';
  - a new city has exactly arms, awe and terms open; with a storehouse, bounty; with a market, trade; works and learning are not listed in epoch 1;
  - a way that is not open is refused with "That way is not open to the city yet." and can still be forecast, and by learning its trial's thing is then `{ kind: 'none' }`;
  - forecast agrees with play for each civil way over 400 seeds, as the existing agreement test does (`tests/contest.test.ts:211-226`);
  - a win by bounty brings twice the settlers a win by awe would against the same neighbour with room to spare, and never more than there is room for;
  - a win by trade writes `'terms'` to `army.how`, and a win by works `'awe'`;
  - `sent` is the same whatever the rolls, and by arms equals `record.battle.setup.sides[0]` squad for squad (unit and men);
  - by companies: at most three, fullest first; with none, `bare` and one band of three;
  - a band's `by` for a building carries the city's highest level;
  - an ear grows by 1 for each time grown, pride by `PLAIN` or `PROUD`;
  - a win by learning never lifts insight past its cap, and `record.knowledge` is what was added;
  - a version 7 save in the reckoning loads, by arms, by arms with `battle: null` (no bands, and not bare), by awe with a company, by terms with none, and after a giving-way, with `sent` as section 10 says; a version 8 record reads back exactly (`toEqual`); a band of no heads is dropped on reading; a record that says `bare: true` by a way of townsfolk or by arms reads back with `bare` false, and `tell()` of it holds no "undefined".

Must not touch: anything under `src/game/**`, `src/kit/**`, `src/render/**`; any file under `tests/` but its three test files and `tests/helpers.ts`; any pack's `matters.ts`; the words of `ARMS_LINES`, `ARRIVAL_LINES`, `YIELD_LINES`, `BARE` and the matters.

Done when: `npx vitest run` passes but for the named tests; `npx tsc --noEmit` fails only in `Round.tsx`; a search for the whole words `Way` and `WAYS` (`\bWay\b`, `\bWAYS\b`) and for `WAY_INFO` under `src/core` and `src/data` finds only the shims' own declarations in `rivals.ts` and `beats.ts`, and each pack's own `WAYS` list of patches (`heritages/*/ways.ts` and its import in `index.ts`); then it hands back and waits for the lead before 1b.

### 11.2 Core, wave 1b: the telling

- `src/data/telling.ts`: section 12, pasted.
- `src/core/contest.ts`: `Telling` and `ToldThing` (7.1), `tell` (7.2), `sentName`, `sentLine`, `leanLines`, the new filler; delete the old `fill`.
- `src/data/beats.ts`: delete `ASPECT_LINES`, `NOTHING_LINES`, `WAY_LINES` and the import of `BeatLines` (line 3). `src/data/matters.ts`: delete `BeatLines` with its comment (37-48).

Tests, in this wave: `tests/contest.test.ts`, the telling suite (397-456) rewritten. For a hundred contests of each people by every way open to it, a new city's first contest among them:

- `passage` has exactly 3 entries, or 2 for a giving-way; each matches the suite's `SENTENCE` pattern and holds no `{`;
- no entry holds a digit except an ordinal in a company's name;
- no entry holds "test", "beat", "point", "round" or "aspect" **as a whole word** (`/\b(test|beat|point|round|aspect)s?\b/i`). A plain substring check would fail on words core may not change: "gave ground", "barely beaten", "gave no ground";
- the same record tells the same passage twice;
- a new city's first contest has no tail: its first sentence ends with the place;
- when the tail names one side only and the trial went the other way, by a way that does not throw a host, the second sentence starts with one of the `CROSS` words; otherwise no sentence does;
- `for` and `against` hold at most three each; the party is first in `for` exactly when its trial was won and first in `against` exactly when it was lost; no entry of `against` is bare;
- `toldFor` starts "Told for you: " or is "Nothing told for you."; the same for `toldAgainst`; `toldAgainst` is "Told against you: only what the city lacks." exactly when `against` is empty and a bare test was lost; `teaching` has one line for each bare aspect; `standstill` is set exactly when the battle was drawn;
- no string of the telling holds "undefined", for a record marked bare by any way among them;
- a giving-way has 2 sentences, two empty lists and empty strings;
- every `sentLine` ends with a full stop and holds no digit but an ordinal; for the Middle Sea no `sentLine` holds "The chorus" after its first word.
- The `thingName` test (it starts at 413) stays as it is.

It writes no sentence of its own: if a word is missing from section 12, it stops and asks.

Done when: `npx vitest run` passes but for the named tests; `npx tsc --noEmit` fails only in `Round.tsx`; and its report prints thirty built passages of each people with their two lines, for the lead to read against 7.3.

### 11.3 Host-ui, part one (wave 1a)

`src/kit/parties.ts` as in 8.3. Must not touch `src/kit/warband.ts`, either `soldiers.ts`, or any other kit file. It imports nothing from `src/data/ways.ts`, which may not exist yet.

Done when `npx tsc --noEmit` shows no error in `src/kit/parties.ts`, and the report gives the triangle count of each new piece for each people (a geometry's count is `getAttribute('position').count / 3`, as `tests/warkit.test.ts:14` counts it). There is no look in the gallery and no scratch scene: the tests chat pins the counts and the gear in `tests/warkit.test.ts` in wave 4, and the lead looks at the figures in the valley.

### 11.4 Shell (wave 2)

`src/game/store.ts`:

```ts
export const MARCH_MS = 5000;
/** Where the setting-out card ends, in CSS pixels from the canvas's left: the camera aims to the right of it. */
export const MARCH_CARD_PX = 332;
export interface ContestShow {
  id: number;
  record: ContestRecord;
  telling: Telling;
  log: BattleLog | null;
  /** The party is still setting out: nothing of the result may show. */
  march: boolean;
  /** The city as it stood before the contest, while the party sets out; null once the outcome shows. */
  before: Before | null;
}
// Before gains insight: number.
```

`src/game/game.ts`:

- Delete the `beat` member of `GameEvent` (22-23), `get telling` (102-105), `showBeat` (275-284), and the two imports they leave unused (`BeatResult`, line 4; `MatterPlace`, line 11). **No new `GameEvent`**: the scene polls `game.marching`.
- `get marching(): boolean`.
- `endMarch(): void`. Idempotent: clears the timer; returns if not marching; sets `contest: { ...c, march: false, before: null }`; calls `told()`; publishes.
- `contend` (245-267): `before` (247) also takes `insight: s.insight`; `march = out.record.sent.bands.length > 0`; the state at 253-257 carries `march` and `before: march ? before : null` and no `shown`; line 265 becomes `if (!march) this.told(); else this.marchTimer = window.setTimeout(() => this.endMarch(), MARCH_MS);`. It does not read `prefers-reduced-motion`.
- **The march is ended in the actions that leave the sheet, not inside `ui.subscribe`.** The subscription at 83-85 is left as it is. Instead:
  - `select` (189-193), first: while marching, pass the march (`endMarch()`) unless `performance.now() - this.openedAt < STRAY_CLICK_MS`, leave the panel on `'contest'`, select nothing, return;
  - `openTech` and `openWar` (196-207) return while marching, as they return today while telling;
  - `nextRound` (287) and `replace` (370) call `endMarch()` first, and so does every other method of `Game` that sets `panel` to anything but `'contest'` (`openHand` at 173, the founding screen's opening at about 341, `closeFounding` at 345).
- `restoreContest` (404): `march: false, before: null`, no `shown`.

`src/game/main.tsx`, keys:

- While the party sets out, before every other branch but the guards at 74-77: Space, Enter or Escape, not on repeat, call `game.endMarch()` (and `preventDefault` for Space); **every other key returns and does nothing**.
- On the outcome: Enter is the next dawn, but not within 400 ms of the march ending and not on repeat. One module variable holds when it ended. The march can end by the timer in `Game`, by a key, or by a click on the card or the city, and `main.tsx` is told of none of them, so it finds out for itself: `main.tsx` subscribes to `ui` and sets the variable to `performance.now()` whenever `contest?.march` goes from true to false. Space never moves the game on; with another sheet up in the reckoning it brings the outcome back (`game.openTidings()`).
- T, F, W and Escape as now, with their `telling` guards gone. The battlefield's keys (84-98) are untouched.

Must not touch: anything outside its three files.

Done when `npx tsc --noEmit` fails only in the four files of wave 3 and `npx vitest run` passes but for the named tests.

### 11.5 Tests, part one (wave 2, beside the shell)

Needs only core. Nothing here is asserted that the lead has not ruled on.

- **Run every older test** and report. `spoilsOf`, `aweFavour` and `settlersOf` kept their signatures, so nothing should break on them. For the tests named at the head of this section, report the round each seed entered the second epoch in, for each people, beside what it was before (the suites log it: run with `--reporter=verbose`); for the two tests of the thirty rounds, report any refusal and any count that is off. **Do not tune a constant, and do not edit a bound.**
- **A measurement, logged and not asserted**, in `tests/economy.test.ts`: with a scripted player that spreads its discoveries across the trees and, from round 6, always sends the way with the highest `forecast(way).win` among those `city.ways()` says can be sent today, thirty rounds, seeds 1 to 6, for each people: how often each way was the one sent, as a share of the days it was open. The hope is no way above 45% and none below 5%. Report the table. It may add an option to `scriptedPlayer` in `tests/helpers.ts`, by adding only.

- **A second measurement, logged and not asserted**, added by the lead's ruling 4: the same thirty rounds, seeds 1 to 6, each people, for two players. The balanced player as above; and a city of shrines, which plays as the balanced player except that every town lot it builds on takes a shrine (raised as far as the balanced player raises its buildings) and it sends the way `forecast` favours. For each: the share of contests won from round 6, the share won outright, the round it entered the second epoch, and its people at round 20. Report the two side by side and their ratio of wins. It may add an option to `scriptedPlayer` in `tests/helpers.ts`, by adding only.

Done when the report holds the list of failing tests (hoped: none beyond the named ones), the pace figures the table and the second measurement.

### 11.6 Round-ui (wave 3)

`src/game/odds.ts`: add `hearsWords` (section 6). Change nothing else in it.

`Tidings` (`Round.tsx:592-661`), choosing among up to seven:

- Rows come from `city.ways()`, not `WAYS.map` (615).
- `ol.rd-waylist` (about 260 px wide), one `WayRow` a way. Each row is a **plain button**: a click looks at that way and sends nothing. No roving tabindex, no arrow keys, no number keys; Tab walks the buttons as it walks any others. A row shows the icon, the name, and on the right one of: for an open way that can be sent, its outlook in words, coloured by tone (the headline `outlook()` gives for that way's forecast, the same words the pane shows: it is the way's own outlook, so that seven ways can be compared without opening each); the refusal as `can.reason` gives it, whole, for one open but refused today; a lock and "Opens with {hasName of the first lack}" for a closed one, dim.
- One detail pane for the way looked at: section 6 for an open way, with its send button; for a closed way its name, text and "What would open it" with each `opens` as a pill, lit when had (STYLE.md:212), and no forecast and no button.
- The way looked at on opening is the first that can be sent today, in registry order; if none can (Fortune's hand is still on the table, or the day is done), the first open way. The sheet never puts the focus on the send button.
- `Tests` becomes the list of section 6: the heading "What the city brings to this matter", the line "These count whichever way you choose.", rows with no graded word; the paragraph at 419 and the foot-note at 424-426 are deleted, and `TestRow` loses "counts" (404) and `Edge` (407). If nothing else then uses `Edge` (390-397) or the imports of `edge` and `Said`, they go. `sameTests` (84-89) and the locals `weight` (414), `alike` (620) and `soft` (621) go with what used them.
- `Who` loses "How hard it is to move" (318-329) and the local `side` (282) that fed it. `YieldCard` reads `YIELD_INFO`; "No test is tried and no building is damaged." (573) becomes "Nothing is tried and no building is damaged."
- `Stakes` (444-486): line 469, "A clean sweep brings N% more.", becomes "If everything goes the city's way, a win brings N% more." with the same N; a knowledge chip when `won.knowledge > 0`.
- Icons: arms, awe and terms keep theirs (`WAY_ICON`, 122-130, now keyed by string); a new way gets a small glyph drawn in `Round.tsx`, and takes the colour of its `brings.hold` (`round.css:637-639`).
- Below 1020 px the list becomes a row of chips above the pane, in place of the `.rd-ways` rule at `round.css:1275-1277`. That rule is inside the media block at 1274-1286; the block's other two rules, `.rd-test` (1279-1281) and `.rd-who` (1283-1285), stay.

`ContestSheet` (837-972), one component in two states:

- **While `contest.march`** it is a narrow card: class `rd-contest setting-out`, 320 px wide (`width: min(320px, calc(100vw - 24px))`), docked where the sheet is (12 px from the left; `round.css:867-882`). It holds **three lines and nothing else**:
  1. a heading with `telling.sets` ("The heralds go out");
  2. one line: `telling.goes`, a space, `telling.meets` ("1st Heralds and 2nd Heralds. To meet Keshur.");
  3. `p.rd-hint`: "Space, or a click, to go on."
  No round, no matter's name, no arrival line, no header from the full sheet. A click on it calls `game.endMarch()` under the 400 ms rule of 9.2. **Nothing of the outcome is rendered in this state** (9.3).
- **When `march` is false** it is the full sheet at today's width: the header as now less the score ("Round N · By the water", the matter's name, "Keshur · By terms", the way's name from `heritage.ways`); `p.rd-passage` with the passage as one paragraph on parchment (the look of today's `.rd-beat`); the verdict, the lines and the ledger of 7.4; the footer with "Watch the battle" when `log` is set and "To the next dawn".
- Everything of the full sheet is there at once; its rise is CSS only and nothing waits on it. `tooSoon` guards both footer buttons for 400 ms after `march` turns false while mounted, and for 400 ms after mounting.
- `TidingsCard` loses `unfinished` and "Read on" (205, 245-255) and returns null while `game.marching`. `resultLine` (106-118) loses its score: "Won outright against Keshur", "Won against", "Routed by", "Lost to", "Level with", "The city gave way to".
- Delete everything of section 2 that is in its two files, the unused imports at `Round.tsx:1-14` among it. `tsconfig.json` sets `noUnusedLocals`, so a local, a prop or an import left behind by a deletion is an error: section 2 lists the ones found, and any other goes the same way. `fresh` as it is now (842) goes with `shown`; if `Verdict` and `Ledger` keep their `fresh` prop for the rise, it is true only for a sheet that was mounted while `march` was true, and false after a reload or on coming back from the battle.
- The `prefers-reduced-motion` block at `round.css:1317-1325` stays as it is. It stills the card's own rise; it does not hide the card.

Must not touch: `Hud.tsx`, `War.tsx`, `game.ts`, core. It must not read `record.beats`, `record.points`, `beat.weight`, `beat.chance` or `beat.result` anywhere, nor `telling.for` or `telling.against`.

Done when `npx tsc --noEmit` shows no error in its three files, `npx vitest run` passes but for the named tests, its build (into its own folder, as the head of section 11 says) fails in none of its files, and this search comes back empty in `src/game/ui/Round.tsx`: `counts `, `.weight`, `.points`, `BEAT_MS`, `showBeat`, `rd-pip`, `rd-score`, `WAY_INFO`, `WAYS`, the whole word `Way` (`\bWay\b`, the old type), `Each is won or lost`.

### 11.7 City-ui (wave 3)

- `Hud.tsx`, secrecy:
  - 36 and 77 read `game.marching`; 75 becomes `contest?.before ?? null`; the line at 78 becomes "Awaiting word: the party is still setting out.";
  - `ready` (80) and the two `disabled` (103, 164) hang off the const at 77 and must go on doing so;
  - **knowledge in the bar is seven live reads, not one**: `brings` (93), `kept` (94), the `idle` class (162), the title (165), `whole(s.insight)` (170), `full` or `+N` (173), the bar (177). Make one local, `before ? before.insight : s.insight`, and use it at all seven, or a win by learning shows at once;
  - `toggle` (85-86) calls `game.endMarch()` before it sets the panel, so opening the menu while the party sets out passes the march cleanly;
  - 338 becomes "**Space** passes the setting-out"; 362 reads `game.marching`; the comments at 35 and 361 no longer speak of beats.
- `describe.ts`, `unlockLines` (108-123): add "Opens a way: {name}" for each of `h.opensWith({ tech: def.id })` and "Adds to a way: {name}" for each of `h.addsTo({ tech: def.id })`. `TechTree.tsx` shows `unlockLines` already (267, 286) and needs no change; say so if that is not what you find.
- `SidePanel.tsx`, the same two lines from `opensWith` and `addsTo` with `{ building, level }`, in **two** places:
  - the build list for an empty plot (the options at 50-60), with `{ building: id, level: 1 }`. Bounty and trade open with a level 1 building, so this is where the player first learns of them;
  - the next-level card (127-133), with the next level.

Must not touch `Round.tsx`, `War.tsx`, `odds.ts`.

Done when `npx tsc --noEmit` shows no error in its files, `npx vitest run` passes but for the named tests, and its build (into its own folder) fails in none of its files.

### 11.8 Host-ui, part two (wave 3)

`War.tsx`: 104 becomes `contest?.before ?? null`; 108 reads `game.marching`; 120 says "Awaiting word: the party is still setting out." Nothing else: the neighbours page keeps its two lines for song and talk (787-796), and 753 keeps printing `army.how` (section 5). `Battle.tsx`, `field.ts`, `playback.ts` are untouched.

Done when `npx tsc --noEmit` shows no error in its files, `npx vitest run` passes but for the named tests, and its build (into its own folder) fails in none of its files.

### 11.9 Valley (wave 3)

`src/game/cast.ts`: section 8.2.

`src/game/march.ts` (NEW). It imports three.js, `src/kit/**`, `src/data/**` and `./cast` only: never `stage.ts`, `game.ts`, `store.ts`, `scene.ts`, `battle/playback.ts` or `window`, so vitest can build it as `tests/warkit.test.ts` builds `Playback`. What its signatures need: `Cast` from `./cast`; `MapDef` and `plotToWorld` from `src/data/map.ts` (68, 122); `HeritageId` from `src/data/heritage.ts`; `DressLook` from `src/kit/kit.ts`; `SideColours` from `src/kit/warband.ts`. `nearestOn` is a private function of `scene.ts` (1002) and cannot be imported: `march.ts` has a nearest-point function of its own.

```ts
export const MUSTER_AHEAD = 0;
export interface MarchPath { pts: readonly (readonly [number, number])[]; gate: number; end: number }
/** The main street from its town end to the valley's edge: roads[0] reversed. `gate` is metres along it to the wall's outer face; `end` to the slab's edge. */
export function marchPath(map: Pick<MapDef, 'roads' | 'plots' | 'halt' | 'slab'>): MarchPath;
export function along(path: MarchPath, s: number, out: { x: number; z: number; hx: number; hz: number }): void;
export function covered(t: number, pace: number): number;
export class MarchOut {
  readonly group: Group;
  time: number;
  /** `side` is the city's colours: the scene passes `SIDE_COLOURS[0]`. `ahead` is metres the muster is moved out of the gate. */
  constructor(cast: Cast, path: MarchPath, map: Pick<MapDef, 'heightAt'>, kits: Readonly<Record<HeritageId, PartyKit>>, dress: DressLook, side: SideColours, ahead?: number);
  seek(t: number): void;          // places everyone, poses snapped
  update(dt: number): void;       // time += dt; places; the band's and the rigs' update
  focus(out: { x: number; z: number }): void;   // the point 3.5 m outside the gate along the road
  get gone(): boolean;
  dispose(): void;                // the Warband's and each CartRig's own; never the kits' gear or the material
}
```

`ahead` defaults to `MUSTER_AHEAD`. A figure with a `unit` is turned out by `kits[heritage].kit.soldier(...)` as `Playback` turns one out (`src/game/battle/playback.ts:187-200`: 187 picks the kit and the side, 188 builds `knows` from the arms, and the calls to `kit.soldier` are at 198-200, with `'driver'` and `'fighter'` for a cart's crew); one with a `role` by `kits[heritage].role(role, dress, side, pick)`.

`src/game/scene.ts`:

- `march: MarchOut | null = null` and `musterAhead = MUSTER_AHEAD`, both public like `last` (173), so the lead can look at another muster from the console.
- `beginMarch()`: reads `ui.getState().contest`; returns unless `c.march`; builds `castOf(c.record.sent, way.party, heritage.id, c.record.seed, c.record.round)` with `way = heritage.ways[c.record.choice]`; builds the `MarchOut` with `SIDE_COLOURS[0]` (imported here from `./battle/playback`, never in `march.ts`) and `this.musterAhead`; adds the group; saves the camera; reads reduced motion (9.1).
- `clearMarch()`, `followMarch(dt)`.
- `handle`: `contest` (396-400) keeps `settleParty()` and calls `beginMarch()`; `dawn` (390) calls `clearMarch()` first; the `beat` branch (401-405) and `showBeat` (597-623) are deleted, with the import of `BeatResult` (3) and `const GLOOM` (1026) if nothing else uses them.
- `sync()` (313) and `dispose()` (809, before `stage.dispose()` at 818) call `clearMarch()`.
- `frame`: line 874 reads `game.marching`; after `people.update` (875): `this.march?.update(dt); this.followMarch(dt); if (this.march?.gone) this.clearMarch();`.
- `wantedHour` and `partyPlaces` as in 9.1.

`src/game/townsfolk.ts`: nothing unless the single-file musters need it; say what was changed. `cheerParty` (313) is left with no caller; it is public, so nothing complains. Leave it.

Must not touch: `src/render/stage.ts` (if the stage does not expose what the camera move needs, stop and report), any file under `src/kit/**`, `Round.tsx`, `battle/playback.ts`.

Done when `npx tsc --noEmit` shows no error in its files, `npx vitest run` passes but for the named tests, and its build (into its own folder) fails in none of its files. It does not open a browser. It is judged on the lead's looks of section 13: the muster on both maps at each wall, every party clear of the jambs and of the waiting neighbour, the camera's aim beside the card at three widths, and a march passed at once.

### 11.10 Tests, part two (wave 4)

- `tests/march.test.ts` (NEW):
  - `castOf`: twice gives the same; another round differs; at least one figure a company; **never more figures than heads** (a host of two men is two figures; a host of one cart company is one cart and its two crew, nobody on foot; a cart company with one head is one cart and its driver alone); at least three on foot whenever the heads on foot are three or more; at most 30 on foot and 3 carts; every figure within 0.95 m of the line; more men never fewer figures; a bare party is three elders; a trade party of four is one factor and three porters.
  - `marchPath` on both maps: `gate` at the wall's outer face, `end` on the slab's edge.
  - `MarchOut` for every way on each map, built with `SIDE_COLOURS[0]` from `src/game/battle/playback.ts` as `tests/warkit.test.ts:9` imports it: at `seek(0)` the head is at the gate and every y is `heightAt`; **at `seek(5)` the head is `covered(5, pace)` past the gate** (9.24 m at the host's pace); at `seek(60)` it is gone; `seek(3)` after `seek(60)` equals a fresh `seek(3)`; 60 steps of `update(0.05)` equal `seek(3)` in positions only; `dispose()` twice does not throw. Do not assert that the tail is outside at five seconds: thirty on foot three abreast are ten ranks, 9.45 m and more, and the head has gone 9.24 m. **Assert nothing about a figure being seen**: the Middle Sea's level 2 gate hides whoever is in its passage (9.1).
- `tests/warkit.test.ts`, added: every role in `ROLE_IDS` of each `PartyKit`, at picks 0, 0.37 and 0.99, wears only gear its kit has and nothing twice; **exactly one piece of it is `sided`**; every new piece has 1 to 140 triangles.
- In either file: every `party.roles[].role` of every way of every pack is in `ROLE_IDS`.

Done when `npx tsc --noEmit` is clean, `npx vitest run` passes but for any of the named tests the lead has not yet ruled on, and `npx vite build` (into its own folder) succeeds.

## 12. The words

Rules for every line, those of R1 section 7 with these changes. The way's lines and the tails are clauses: they start in lower case and have no full stop. Past-tense verbs that do not change with number (drew, kept, stood, gave, carried, had), and never was, were, is, are, has or have straight after a placeholder. No "test", "beat", "point", "round" or "aspect" as a word. No numbers. Nothing that claims more than the rules know: **a trial line says how the party fared and never how the matter ended**, because the third sentence says that, and on an even day the two would disagree. So no trial line speaks of the claim, the bargain being struck, or the neighbour giving way. A trial line never starts with a placeholder or a name. In every way's `won` and `lost`, at least one line in three says "they" or "them" where it could have named the neighbour again; in such a line "they" comes before any `{party}`, so that it cannot be read as the party. No `met` line and no tail says "city": in the square the place is "before the whole city", and the word must not come twice in one sentence. Nothing names a thing of the neighbour's.

`src/data/telling.ts`, whole:

```ts
import type { MatterPlace } from './matters';

/** Where the party met the neighbour, as a met line ends. In the square the neighbour is already inside the city. */
export const AT: Readonly<Record<MatterPlace, string>> = {
  gate: 'at the gate',
  water: 'by the water',
  fields: 'in the fields',
  plaza: 'before the whole city',
  road: 'on the road',
};

/** What of the city's told for it and against it, added to the met line. {for} and {against} are things of the city's, ready-made. */
export const TAIL: { both: readonly string[]; for: readonly string[]; against: readonly string[] } = {
  both: [
    ', with {for} on your side, though {against} had counted for little',
    ', with {for} to do you credit, though {against} had done you little',
    ', and {for} had already drawn some praise, where {against} had drawn none',
  ],
  for: [
    ', with {for} on your side',
    ', with {for} to do you credit',
    ', and {for} had already drawn some praise',
  ],
  against: [
    ', though {against} had counted for little',
    ', though {against} had drawn no praise',
    ', with {against} no match for what the other side could show',
  ],
};

/** Put before the trial when it went against what stood behind the party. Each ends with a space. */
export const CROSS: readonly string[] = ['Even so, ', 'For all that, ', 'All the same, '];
```

The ways (`COMMON_WAYS`), the words of each row. Arms and awe keep `name`, `verb` and `text` from `WAY_INFO` (`src/data/beats.ts:15-32`) exactly; terms keeps its name, takes a new verb, and its text with "envoys" changed to "heralds". `YIELD_INFO` is `WAY_INFO.yield` exactly.

```ts
// arms
name: 'By arms',
verb: 'Send out the host',
text: 'Your host goes out against theirs: this wins the most and can cost the most, in men as well as in stores.',
party: { called: 'your host', sets: 'The host marches out' },
hears: null,
home: '',
said: {
  met: [
    'the word was given, and your spears went to meet {them} {at}',
    'the horns were sounded, and your companies formed their ranks in sight of {them} {at}',
    'your people took up their spears and went to face {them} {at}',
  ],
  won: [],
  lost: [],
},

// awe
name: 'By awe',
verb: 'Send out the singers',
text: 'Your singers go out with the favour of the gods behind them, and a win this way brings goodwill and new settlers but little plunder.',
party: { called: 'your singers', sets: 'The singers go out', calledBare: 'your elders', setsBare: 'The elders go out to sing', goesBare: 'Elders of the city, for want of singers.' },
hears: ['Easily moved by song', 'Open to song', 'Slow to be moved by song', 'Hard to move by song at all'],
home: 'This is a matter for the gods, and song is at home in it.',
said: {
  met: [
    '{sent} carried your prayers to {them} {at}',
    '{sent} went singing to meet {them} {at}',
    '{sent} stood and sang to {them} {at}',
  ],
  won: [
    'the old songs were raised, and {them} listened with bowed heads',
    'in the hush after the singing, {them} bowed',
    'before the singing was done, the will to resist had gone out of them',
  ],
  lost: [
    'the old songs were raised, and {them} only laughed',
    'the singing ended, and {them} stood unmoved',
    'the gods seemed far from the city that day, and the singing moved none of them',
  ],
},

// terms
name: 'By terms',
verb: 'Send out the heralds',
text: 'Your heralds bargain with the neighbour: no lives are risked, and a good bargain brings a fair share of what is at stake.',
party: { called: 'your heralds', sets: 'The heralds go out', calledBare: 'your elders', setsBare: 'The elders go out to speak', goesBare: 'Elders of the city, for want of heralds.' },
hears: ['Will always talk', 'Ready to bargain', 'Slow to bargain', 'Hard to bargain with'],
home: 'This is a matter of law and word, and talk is at home in it.',
said: {
  met: [
    '{sent} went to speak with {them} {at}',
    '{sent} took your offer to {them} {at}',
    '{sent} sat down with {them} {at}',
  ],
  won: [
    'when the talking was done, {party} had carried the argument, and {them} had no more to say',
    'every objection they raised was answered by {party}, and at last they raised no more',
    'nobody on the other side could answer {party}, and the talk went your way',
  ],
  lost: [
    'the talk went on till dusk, and {them} gave no ground',
    'they would not be moved, whatever {party} offered',
    'when the talking was done, the argument had gone the other way',
  ],
},

// bounty
name: 'By bounty',
verb: 'Send out a feast',
text: 'Your porters carry a feast out to them: what the city can spare against how sure they are of themselves.',
party: { called: 'your porters', sets: 'The feast is carried out' },
hears: ['Easily won by a full table', 'Glad of a feast', 'Slow to be won by gifts', 'Too proud to be fed'],
home: 'This is a matter of bread, and a feast is at home in it.',
said: {
  met: [
    '{sent} carried bread and full jars to {them} {at}',
    '{sent} spread a feast for {them} {at}',
    '{sent} brought the best of your stores to {them} {at}',
  ],
  won: [
    'the feast was long, and by the end of it {them} spoke as guests do',
    'nobody who had eaten so well had a hard word left',
    'bread was broken, and the quarrel went out of them',
  ],
  lost: [
    'the feast was eaten, and {them} gave no thanks for it',
    'the gift was taken as tribute, as if it had been owed',
    'the jars went back empty, and they were no friendlier for it',
  ],
},

// trade
name: 'By trade',
verb: 'Send out the traders',
text: 'Your traders lay the city\'s goods before them: its trade against how sure they are of themselves.',
party: { called: 'your traders', sets: 'The traders set out' },
hears: ['Hungry for your goods', 'Glad to trade', 'Slow to buy', 'Hard to sell to'],
home: 'This is a matter for the market, and trade is at home in it.',
said: {
  met: [
    '{sent} set out their wares for {them} {at}',
    '{sent} carried bales and jars to {them} {at}',
    '{sent} set up their scales for {them} {at}',
  ],
  won: [
    'the goods spoke for themselves, and {them} took the city\'s price',
    'they wanted what had been brought, and did not hide it',
    'by the end {them} wanted the city\'s trade more than the quarrel',
  ],
  lost: [
    'the goods were looked over by {them}, and little was offered',
    'the goods found no buyer, and were carried home again',
    'they named a price that the city could not take',
  ],
},

// works
name: 'By great works',
verb: 'Send out the master builders',
text: 'Your master builders speak of what the city has raised: its works against how sure they are of themselves.',
party: { called: 'your master builders', sets: 'The master builders set out' },
hears: ['Easily awed by great works', 'Ready to admire', 'Slow to admire', 'Hard to impress with building'],
home: 'This is a matter of building, and great works are at home in it.',
said: {
  met: [
    '{sent} went to speak of your great works to {them} {at}',
    '{sent} named your great works one by one to {them} {at}',
    '{sent} showed the measure of your great works to {them} {at}',
  ],
  won: [
    'a silence fell, and {them} had nothing to set beside such building',
    'nothing they had built could stand beside such works, and they knew it',
    'the tale was heard out, and the heart for the quarrel went out of them',
  ],
  lost: [
    'it was all heard out by {them}, and thought no great matter',
    'they had seen greater works, and said so',
    'the tale was heard out, and {them} only shrugged',
  ],
},

// learning
name: 'By learning',
verb: 'Send out the scribes',
text: 'Your scribes argue it from the tablets: everything the city has discovered against how sure they are of themselves.',
party: { called: 'your scribes', sets: 'The scribes set out' },
hears: ['Easily out-reasoned', 'Ready to listen to reason', 'Slow to be reasoned with', 'Deaf to reason'],
home: '',
said: {
  met: [
    '{sent} carried their tablets to {them} {at}',
    '{sent} went to put the matter to {them} {at}',
    '{sent} brought out the old records for {them} {at}',
  ],
  won: [
    'the records were read out, and nobody on the other side could gainsay them',
    'every question put by {them} had its answer, and the argument went your way',
    'they had no answer to what was written, and did not pretend to one',
  ],
  lost: [
    'the records were read out, and {them} cared nothing for tablets',
    'they would not be reasoned with, whatever was read to them',
    'the reading was heard to the end, and {them} gave no sign of heeding it',
  ],
},
```

Notes on the words:

- Every `met` line reads with every `AT`, the square's among them: "went to speak with Halia before the whole city". None says the party went "out" to the neighbour, because in the eight matters of the square the neighbour stands inside the city. The party still leaves by the gate on screen (section 14).
- No line starts "for all that", so `CROSS` cannot double it.
- No line says "nobody among {them}": for a city that read "nobody among Keshur". It is "nobody on the other side".
- By arms no `met` line says "against {them}": several of the `ARMS_LINES` start "Against {theirs},", and the two would run together.
- Where a trial line opens with what a `met` line had just said, the `met` line was reworded: the singers carry prayers before "the old songs were raised", and the scribes bring the old records out before "the records were read out".
- One doubling is inherited and stays: the Middle Sea's matter at the gate with the high king's city reads "the Lion Gate at the gate". `ARRIVAL_LINES` has it today, and nothing inside `AT` mends it.
- The Middle Sea changes one word: trade's verb is "Send out a cargo".

Other strings a builder types, all given where they are used: the refusals (3.3), "Nobody is prouder of their {aspect} than {them}." (section 5), the told lines, "Told against you: only what the city lacks.", the teaching line and the standstill line (7.2), the verdict table (7.4), "Learned" and its line (7.4), the choosing screen's heading and line (section 6), "Would also count: ...", "How they will take it", "Opens with ...", "What would open it" (11.6), "Opens a way: ..." and "Adds to a way: ..." (11.7), "Awaiting word: the party is still setting out." (9.3), "Space, or a click, to go on." (11.6), "To meet {them}." in `telling.meets` (7.1).

## 13. Checks, and the exit test

**Every chat**, before handing back: `npx tsc --noEmit` (failing only where section 11 allows, with the list reported), `npx vitest run` (all passing but for the named tests; with `--reporter=verbose` when a figure is to be reported), and from wave 3 `npx vite build` into a folder of its own (the head of section 11). Report the figures; do not tune constants to make a check pass. Say plainly what was not checked. **No chat opens a browser or starts a server.**

**What the lead will look at in the browser, in wave 4.** Each chat is judged on its row.

| Whose work | The lead looks at |
|---|---|
| core | Thirty built passages of each people, read against 7.3: grammar, capitals, no brace, no number, three sentences, a tail of one thing each way at most, no tail on a new city. The list of ways on a new city, with a storehouse, with a market, in epoch II |
| shell | The hold ends by the clock with the frame loop stopped. A held Enter on the send button does not pass the march. Two quick Enters do not skip the outcome. Opening the menu during the march passes it |
| round-ui | The way list at five rows with three open, at five rows all open, and at seven rows, each at 1280, 1000 and 800 px wide (the chips come in below 1020). Each open way's row carries its outlook in words and nothing else graded. A closed way's pane. "What the city brings to this matter" with no graded word on any row. The setting-out card at 1280, 1000 and 800 px wide: three lines, about 320 px, the gate clear of it. The full sheet for a win, a loss, an even day, a giving-way, a drawn battle, a win by learning: one passage, one word, two plain lines. A reload in the reckoning. Back from "Watch the battle" |
| city-ui | The top bar during the march after a win by learning and after a rout: nothing moves until the outcome shows, the knowledge figure, its bar and its "+N" among them. A discovery, an empty plot's build list (a storehouse, a market) and a next-level card that open a way or add to one all say so |
| host-ui | Each role in the valley at a man 25 to 36 pixels tall: can a porter be told from a scribe, and does each show one touch of the city's blue and no blue cap? The host chip during the march. "Last bested by" after a win by trade |
| valley | The list below |
| tests | The pace figures and the table of ways, read after wave 2 |

The valley, stepped by hand by the lead (the pane may be hidden; `rAF` is throttled there):

```js
const { game, scene: sc } = window.epoch;
sc.stop();
sc.musterAhead = 0;                                      // or 10
game.contend('arms');                                    // builds sc.march; the wall timer still ends the hold after 5 s
sc.march.seek(0); sc.frame(sc.last);                     // the muster
for (let i = 0; i < 40; i++) sc.frame(sc.last + 50);     // 2 s of march time
sc.march.seek(4.9); sc.frame(sc.last);                   // the last moment of the hold
```

- **The wall matrix, for the host and for one party of townsfolk (the traders) only**: on both maps, with no wall, the level 1 wall and the level 2 wall, the muster at `musterAhead` 0 and at 10. How much of the column is seen at `t = 0` in each; the lead then picks `MUSTER_AHEAD`. The Middle Sea's level 2 gate has a solid dark passage (9.1): at `musterAhead` 0 whoever stands about 1.9 to 3.7 m behind the head is hidden in it, and every walker is lost to sight as he passes through. That is the wall and not a fault of the march; it is weighed here, in the choice of `MUSTER_AHEAD`.
- **Every other way's party on one map** (the Land of Two Rivers, with the wall as it stands): nobody inside a jamb or a tower, nobody off the road.
- **The waiting neighbour at all five places on both maps** (gate, road, fields, water, plaza): clear of the column.
- **The camera's aim** at 1280, 1000 and 800 px wide: the gate and the first of the march in the free canvas to the right of the card.
- **Reduced motion** set in the browser: the camera snaps, the figures still walk, the hold still runs.
- A march passed at once: the figures walk on beside the outcome and are gone before the next dawn.

**The exit test, in the owner's terms.** Play one city of each people from the founding into the second epoch and check:

1. A contest is one choice and one outcome. At no point is the player walked through tests, shown a score, or shown a count of anything won and lost.
2. The outcome reads as one short story of three sentences, and a different one most days.
3. Between choosing and the outcome the player sees their own city and the people they sent leaving by the gate, for about five seconds, and can pass it with one key or one click. A battle-sim never plays unless "Watch the battle" is pressed.
4. Watching the march, the player cannot tell whether the day was won; neither can they from the top bar, the streets or any hover tip.
5. The list of ways has three open on the first day, grows with a storehouse and a market, and grows again in the second epoch with the great building and with writing. A closed way says what would open it.
6. The reckoning names, in two plain lines, things of the city that told for it and against it, and the choosing screen names what the city brings and what would also count.
7. No percentage and no number of chance anywhere, and no word about weight.
8. A round still takes about a minute and a half, and nothing makes the player wait.
9. A save from before this stage loads, in its day and in its reckoning.

## 14. Left out, and handed to stage R3

**Left out on purpose:**

- By craft (one row of data and a `craftsman` role when wanted).
- Familiarity, and any memory of which way was used on whom.
- The homecoming: the party is never seen coming back, in triumph or otherwise.
- Parties walking to the matter's place. The party leaves by the gate and walks to the valley's edge, also for the eight matters settled in the square (Two Rivers: the-festival, the-runaway-potters, the-treaty-tablet, who-keeps-the-market; Middle Sea: raided-shrine, festival-of-the-lady, sealed-tablet, sign-at-the-spring). The words say "before the whole city"; the screen shows the gate.
- A carried standard, a goods wagon, the builders' model on a litter.
- Pack animals and their drovers; a carry pose; dust under the feet.
- The neighbours page of the war council listing every way's resistance; it keeps song and talk. "Last bested by" naming the way rather than the hold.
- A flourish in the valley when the outcome shows; the neighbour's party cheering a loss.
- The arrival line (`telling.arrival`): kept in the data, shown nowhere.
- Arrow keys on the list of ways.
- More than three carts drawn; townsfolk stepping aside for the column (they will walk through it).
- Any change to the battle simulator, the war council's pages, the event deck or the day.
- Heritage ways of a people's own, and ways of epoch 3 and later: the registry takes them as rows.

**Balance points for R3**, none of them measured beyond the table of 11.5:

1. `HOME = 1.5` now also lifts awe and terms in their own matters; R1's pacing may move. The named tests of section 11 are how it shows.
2. `PLAIN` 1.1 and `PROUD` 1.3, and whether pride should also raise what a win is worth.
3. `BAND = 1`: civil bands come free with discoveries that already count in the aspect, while singers and heralds cost people. Companies may become the worse investment. Setting it to 0 (bands seen in the street and not counted) is the first thing to try.
4. Market levels are worth 1.5 each to Trade (`src/core/fortune.ts:134`), and no early Two Rivers neighbour is proud of trade: trade may lead epoch I there, even at terms' share.
5. `LEARNED_PER = 2.75` and `knowledge: 12`: learning grows without limit as the city learns, about 13 at round 30 for a balanced city and 26 for one that learns everything; check again when later epochs bring many more discoveries. Also: whether learning is a generalist's way or simply the best one late.
6. Every share and standing of bounty, trade, works and learning, and whether twice the settlers is prize enough for bounty.
7. Whether the list on the choosing screen still reads to the owner as three fights, now that no row is graded.
8. Whether "the odds lean your way" followed by a loss feels unexplained now that the tests are hidden.

## Not verified

- Nothing was run: no typecheck, no test, no build, no browser. No file was changed but this one.
- Opened and checked for this brief: `src/core/contest.ts`, `src/data/beats.ts`, `src/game/ui/Round.tsx`, `src/game/game.ts`, `src/game/store.ts`, `src/game/main.tsx`, both packs' `matters.ts`, in full; the cited ranges of `city.ts`, `region.ts`, `round.ts`, `save.ts`, `army.ts`, `fortune.ts`, `battle/types.ts`, `data/heritage.ts`, `data/rivals.ts`, `data/units.ts`, `Hud.tsx`, `War.tsx`, `SidePanel.tsx`, `TechTree.tsx`, `describe.ts`, `odds.ts`, `scene.ts`, `townsfolk.ts`, `round.css`, `render/stage.ts`, `kit/kit.ts`, `kit/warband.ts`, both `soldiers.ts`, `battle/playback.ts`, `battle/field.ts`, `tests/contest.test.ts`, `tests/round.test.ts`, `tests/economy.test.ts`, `tests/warkit.test.ts`; every unlock id, building level name and discovery name used in 3.2 and 7.3; the gear ids of 8.3 and which of them are sided.
- The walls were opened after the brief was first written, for the gates only: the 2.3 m clear width of the Middle Sea's level 2 gate is right (`src/kit/aegean/wall.ts:162, 252`), its passage is filled by a solid dark box (257; see 9.1), and the Land of Two Rivers' gatehouse is open under its bridge (`src/kit/two-rivers/wall.ts:170`). The gate towers and the stretch a walker is hidden for (about 1.9 to 3.7 m behind the head) are still hand arithmetic.
- Taken from the designs and the reviews without opening the file: where the fields, water and plaza parties stand on each map, `docs/PLAN.md` section 11.1. The cited lines of `tests/peace.test.ts` and `tests/army.test.ts` were found by search, not read in their suites.
- One review said the Two Rivers `capLeather` takes the side colour. As read for this brief it does not (only `capBand` does). The rule in 8.3 holds either way: exactly one sided piece, and no sided cap.
- The line of sight at the gate, the muster point, the clearances of the waiting parties, the camera's aim beside the card and the triangle counts are hand arithmetic. The lead's look in the browser (section 13) is the first real check, and `MUSTER_AHEAD` is not settled until then.
- Whether the weapon pose `blade` draws a blade of its own; whether a sash sits well over a long robe; whether a basket sits well over a headband.
- Unmeasured: whether a Warband in the city scene compiles a new shader or hitches on the click; how the tilt-shift treats zoom 1.3 to 1.9; whether five civil parties can be told apart at 25 to 36 pixels.
- Whether the owner's machine reports reduced motion. The march no longer depends on it.
- The resistance table is arithmetic from the packs' figures; every balance claim in this brief is a starting value.
- Section 12's lines were written or reworded for this brief and have been read by nobody but the lead.

## Appendix: choices made

What a builder needs to know of why the brief is as it is. Nothing here is a task.

1. **Who goes is worked out in core and kept in the record.** `sentOf` runs inside `planContest`, before any roll, so it cannot know the result, and the choosing screen can say who would go from the forecast.
2. **One name for the outcome: `tell()` and `Telling`.** `Telling` carries ready-made strings (`sets`, `goes`, `meets`, `toldFor`, `toldAgainst`), so the round's screens print them and never work a sentence out.
3. **One `WayDef`.** What kind of trial a way has is `throws.kind`; the aspect its trial is recorded under is `against`; how its party is named, paced and turned out is on `party`.
4. **Every passage is three sentences.** The ordinary tests are never told one by one: at most one thing of the city's is named on each side, in a tail on the first sentence. That is the owner's "stitched together from the three without showing them all".
5. **Under the passage, two plain lines.** Things of the city only, three at most a line. A row for each test would be the scoreboard in another form.
6. **The choosing screen has two kinds of graded line**: a way's outlook (in its pane and on its row of the list) and the neighbour's resistance to it. The city's things are named without a word each.
7. **Brakes on a single best way: one scale, pride, and the matter's home.** Every civil way is answered on the scale of the neighbour's ears; a neighbour proud of an aspect resists the way that throws it; a way is lifted in a matter of its own aspect. There is no memory of which way was used on whom.
8. **Seven ways ship**: arms, awe, terms, bounty, trade, great works, learning. Learning is the owner's "science".
9. **A party of townsfolk is sized by bands**: four heads, and four more for each thing the city has that the way names, three at most. The party the player watches grows with the things that count. Bands also add to the throw (`BAND = 1`), which is a balance point for R3.
10. **One flag and one getter for secrecy**: `ContestShow.march` and `Game.marching`. `before` becomes null when the march ends.
11. **The head of the column stands in the gate's outer mouth**, the rest back through the passage along the main street, because a column formed up inside the gate is hidden by the gate towers once the wall is at level 2. One constant, `MUSTER_AHEAD`, moves the whole muster outside; the lead picks it after looking.
12. **One Warband, and a `CartRig` only for war carts.** There is no other way to draw a cart, and nothing else needs one in this stage.
13. **"A new way is data only" holds for a way that throws an aspect, learning or a host, is answered by an ear, by pride or by a host, and sends figures the kit already has.** A new kind of throw or answer, or a new figure, is rules or kit work.
14. **By terms sends heralds, not envoys**, in every word (the unit is Heralds in both packs). A city with no company of singers or heralds sends elders, and the words say "your elders".
15. **Reduced motion snaps the camera and stops nothing else.** No scene animation in the game is switched off by it today, and the march is what the owner asked to see.
16. **`Way`, `WAYS` and `WAY_INFO` live on as shims through wave 3**, so the page still links while the round's screens are being rebuilt. The lead deletes them.
17. **No build chat opens a browser.** The page is not whole until wave 3 has landed, and nobody may start a server; the lead looks at everything once, in wave 4.
