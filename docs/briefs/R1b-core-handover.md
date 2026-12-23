# R1b waves 1a and 1b (core): hand-over for the shell and the screens

Written by the core chat after wave 1a, with a section added after wave 1b (the telling) at the end. `docs/briefs/R1b-one-engagement.md` is still the rule. This note says what core now gives the shell and the screens, and where the code chose something the brief left open.

## State of the tree

- After wave 1b, `npx tsc --noEmit` shows four errors, all in `src/game/ui/Round.tsx`:
  - 674 and 902: `WAY_INFO[choice]` and `WAY_INFO[record.choice]` index the shim with a plain string, because `Choice` is a string;
  - 932 and 939: `telling.beats` and `telling.ending`, which the new `Telling` no longer has.
  - No other file has an error.
- `npx vitest run`: 19 files and 583 tests, all passing, after the lead's rulings after wave 1b. That includes every one of "the named tests", the new `tests/ways.test.ts` (30 tests) and the rewritten telling suite of `tests/contest.test.ts`.
- Nothing is committed.

## What core gives the shell

- Something goes on the march exactly when `record.sent.bands.length > 0`. Nobody goes in three cases:
  - a giving-way;
  - by arms with nobody fit to march (that is refused anyway);
  - a version 7 record by arms with `battle: null`.
- A way of companies with none to send goes as elders: `bare: true`, and one band `{ unit: null, heads: 3 }`. So the march still happens.
- `contend` changes `state.insight` on a win by learning. `record.knowledge` is what it added, after the cap. That figure can be fractional, because `insight` can be. `Before.insight` must hold the figure from before the contest, or the bar moves during the march.
- `canContend` refuses in this order, with these exact words:
  1. "The day is done."
  2. "There is no such way."
  3. "Fortune's hand is still on the table."
  4. "That way is not open to the city yet."
  5. The way's own `needs.refusal`. By arms that is "The city has no soldiers fit to march."
- Giving way is refused only by the first.
- The `contest` CityEvent is unchanged. It still carries `result`; nothing should read it.

## What core gives the screens

- **The list of ways:** `city.ways()`. It is in the registry's order and leaves out ways of a later epoch. Each row is `{ def, open, lacks, can }`. `lacks` is the `opens` not yet had; `can` is `canContend(def.id)`.
  - A new city lists arms, awe, terms, bounty and trade. Arms, awe and terms are open.
  - In epoch 2, works and learning are listed too.
- **Names:**
  - A way's name, verb and text are `heritage.ways[id]`. Giving way's are `YIELD_INFO`.
  - A record's way is `heritage.ways[record.choice]`, or `YIELD_INFO` when `record.choice === 'yield'`.
  - The deprecated `WAY_INFO` still has the old words. Its terms verb is "Send envoys"; the registry's is "Send out the heralds". Do not read the shim.
  - `hasName(heritage, has)` names a thing a city can have: 'Raised granary', 'Market stalls', 'Writing', 'Soldiers fit to march'.
- **What a thing opens or adds to:** `heritage.opensWith(has)` and `heritage.addsTo(has)`. Pass `{ tech: id }` or `{ building, level }`. Matching is exact: the storehouse opens bounty at level 1 only, and the market adds to trade at level 3 only.
- **`Forecast` gains these fields:**
  - `way`: the way's id, or 'yield'.
  - `sent`: who goes, for "Who goes" through `sentLine` (wave 1b).
  - `leans`: `{ home, proud }`, for `leanLines` (wave 1b).
  - `hears`: a number to choose a word from, never to print. It is null by arms and for a giving-way.
  - `wants`: the `party.more` not yet had, for "Would also count: …" through `hasName`.
  - `won.knowledge`: after the cap, as the city stands.
  - `Forecast.beats` has the same keys as before.
- **`ContestRecord`:**
  - `choice` and `how` are way ids. `how` is the way chosen, or by arms 'awe' or 'terms' when the battle ended so.
  - The new fields are `sent`, `leans` and `knowledge`.
  - `army.how` is still a hold ('arms', 'awe' or 'terms'). A city won by trade reads "last bested by terms"; by bounty or works, "by awe"; by learning, "by terms".
  - `record.favour` is set only by a way whose `brings.favour` is set; only awe has one now.
- **`tell()`** is the new one since wave 1b: see the last section.
- **Constants and rules the screens may want:** `choicesOf(heritage)` gives every way id, then 'yield'. `spoilsBy(matter, weight, share, sweep)` is the stake at any share; `spoilsOf` still takes a hold. Also new: `resistanceOf`, `firmnessOf`, `PLAIN`, `PROUD` (region) and `HOME`, `BAND`, `BAND_HEADS`, `LEARNED_PER` (contest).

## Choices the brief left open, or where it did not match the code

- **An unknown way:** `forecast` and `planContest` throw on an id the pack does not have, as `figuresOf` does for an unknown foe. Any defined way can be forecast, open or not.
- **Looking up a way by id:** `canContend`, `planContest` and the save use `Object.hasOwn(heritage.ways, id)`. So a name like 'constructor' is not taken for a way.
- **Townsfolk bands:** the extra bands are capped at `MOST_VOICES` (3), the same cap `backingOf` uses.
  - A `party.more` entry that is a `{ unit }` or `{ soldiers }` adds a band with no `by`, since the brief gives `by` only for a discovery or a building. No pack has one.
- **Knowledge from a win:** it is `max(0, min(gain, cap - insight))`. That is the brief's "up to the cap", but it never takes knowledge away if insight is somehow already above the cap.
- **Settlers:** `this.cached = null` stays inside the settlers branch, as it was for awe.
- **`defineWays`:**
  - A patch field set to `undefined` is ignored; it does not clear the common field.
  - Two patches for one id are applied in turn.
  - A new row must have every field but `needs`. `hears` may be null. It must also have the party's `from`, `roles`, `more`, `abreast`, `pace`, `waits`, `called` and `sets`, and the prize's `share`, `standing` and `hold`.
- **The `Heritage` constructor:** a building level must be a whole number from 1 to the building's last level.
  - Its error messages, and those of `defineWays`, `planContest` and the helper `open()`, are my wording. They are for builders, not players.
- **Reading a saved contest:**
  - For a giving-way, `sent` is always nobody, whatever the file says.
  - A `sent` that is present but not an object, or whose `bands` is not a list, makes the contest unreadable, as `readBattle` treats its squads.
  - `leans` is read as `home === true` and `proud === true`. `knowledge` is `max(0, value)` and is not floored.
  - A missing `sent`, `leans` or `knowledge` gets the defaults of section 10, whatever the file's version.
- **`hasName` of a unit** gives the pack's name as written, so the Middle Sea's singers are 'The chorus'. No way opens with a unit, so nothing shows it yet.
- **`tests/helpers.ts` `open(city, way)`:**
  - It teaches each discovery that opens the way at full rank, with what it needs.
  - It raises each building that opens the way on the first plot of its kind that is open in the city's epoch and free, or that already holds it.
  - It brings the city into the way's epoch.
  - It throws if a way opens with a company. It does not raise soldiers.
- **`tell()` compiled unchanged**, so it was not touched. The brief's "changed only as far as it must be to compile" asked for nothing.

## Pace (the named tests all pass)

These come from the logs of `tests/economy.test.ts` (seeds 1 to 10, by terms). No figure from before wave 1a was taken here; the tests chat reports the two side by side in wave 2.

| People | Round the second epoch was entered | Median |
|---|---|---|
| Two Rivers | 11, 11, 10, 10, 10, 10, 10, 11, 9, 11 | 10 |
| Middle Sea | 11, 11, 11, 11, 11, 11, 12, 11, 11, 12 | 11 |

With hands played (seeds 1 to 6) the rounds are 10, 9, 10, 10, 10, 9 for Two Rivers and 10, 10, 10, 10, 10, 11 for the Middle Sea. No run starved. The thirty-round runs were refused nothing they did not expect.

## Wave 1b: the telling, for the screens

`tell(heritage, record)` returns the `Telling` of brief 7.1, as the lead's rulings after wave 1b (at the head of the brief) amend it, and nothing else. `arrival`, `beats` and `ending` are gone; `arrival` stays, but no screen shows it. Everything a screen prints is a ready string: the screens never put a sentence together and never read `for` or `against`, which are there for the tests.

**The setting-out card** (three lines; all three are '' for a giving-way):

- `telling.sets`: the heading, "The heralds go out". When elders go in the heralds' or singers' place it is "The elders go out to speak" or "The elders go out to sing".
- `telling.goes`: who goes, from `sentLine`. Examples: "Spearmen and Chorus.", "1st Heralds and 2nd Heralds.", "Elders of the city, for want of heralds.", "Your traders, the more of them for your knowledge of pack donkeys and your market hall."
- `telling.meets`: "To meet Keshur."

**The reckoning**, in this order:

1. `telling.passage`: print it as one paragraph, the sentences joined with a space. A contest has three sentences and a giving-way two.
2. `telling.toldFor`, then `telling.toldAgainst`, each as one plain line.
   - `toldFor` is "Told for you: …" or "Nothing told for you.". It names the party when its trial was won, then things of the city's that won their test. A test the city had nothing for is never named, won or lost.
   - `toldAgainst` is "Told against you: …", "Told against you: only what the city lacks." or "Nothing told against you.".
3. `telling.teaching`: a list of **at most one** line, naming every aspect the city had nothing for, in the matter's order: "The city has nothing yet that counts for trade.", "… for plenty or might.", "… for faith, craft or order.". It is empty when the city had something in each. I kept it a list so the brief's "each line of `telling.teaching`" still holds and no screen has to change: print each entry, which is one at most.
4. `telling.standstill`, only when it is not ''. It is set only for a drawn battle: "Your host and theirs fought to a standstill."
5. Each line of `telling.notes`, from `leanLines`. For example "This is a matter for the market, and trade is at home in it." and "Nobody is prouder of their trade than Keshur."

For a giving-way, items 2 to 5 are all '' or empty, and nothing is shown under the passage.

**How things are named:** the passage, `toldFor` and `toldAgainst` name things through `toldName`. A discovery is "your militia levy", "your tally tokens", "your assembly", never "your knowledge of …". Every other kind of thing is named as `thingName` names it. `goes` comes from `sentLine` and so keeps `thingName`'s form ("your knowledge of pack donkeys"), as every other screen does.

**How the strings end:** `sets` is a heading and has no full stop. Every other string that is not '' is one whole sentence, starting with a capital and ending with a full stop.

**Exported for the choosing screen** (from `src/core/contest.ts`):
- `sentLine(heritage, way, forecast.sent)` for "Who goes".
- `leanLines(heritage, way, forecast.leans, foe)` for the lean lines.
- `sentName(heritage, record)`: the passage's first name for the party ("your 1st Heralds", "your elders", "your host"). The screens do not need it.
- `toldName(heritage, thing, aspect)`: a thing as the telling names it. `thingName` is unchanged for every other screen.

**Choices the brief left open in wave 1b:**
- **The filler, `sentence()`:** it returns '' for an empty line rather than a lone full stop.
- **A record with no decisive beat**, which only a damaged save could hold, tells two sentences: the meeting and the ending.
- **A drawn trial by a way that does not throw a host** (also only a damaged save) is told with the lost lines and no cross words.
- **The ending of a giving-way** is always `ends.lost`, whatever the record's result says.
- **`sentLine`:**
  - A lent company is named once even if two of the same kind came from the same city, as the city's own kinds are.
  - A band whose `by` is `{ kind: 'none' }` is not named.
  - A company band that lacks a unit or a number is skipped. With none left the line is "{Called}.".
- **The neighbour's things** (`heritage.things`) are no longer read by the telling. `Round.tsx:375` still reads them for today's `Versus` rows, so they stay.
- **Test time limits:** the two heaviest new tests carry a 60-second limit, as `tests/battle.test.ts` does. Under the load of other chats' runs, tests near the 5-second default timed out, `tests/map.test.ts` and `tests/warkit.test.ts` among them. A quiet run passes everything.

**For the lead to read:**
- **No battle was drawn in play.** None of 720 battles tried came out drawn: a draw needs the simulator to run out of time. The standstill line is checked with records set to drawn by hand.
- **Settled by the lead's rulings after wave 1b, and done:**
  - bare wins are no longer named in `for` or `toldFor`;
  - one teaching line, joined with "or";
  - discoveries are named "your {name}" in the telling.
- **A name that two things share cannot reach one told line.** The Middle Sea's discovery "The Painted Hall" and its building level "Painted hall" are both "your painted hall". Both count for works, and two ordinary tests of a matter never share an aspect, so they never meet in one record's lines. A test checks that no name comes twice in `for` and `against` together.
- **`toldName` lower-cases a discovery's whole name**, as `thingName` did. So "The Lady of the City" is told "your lady of the city".
