# R1 wave 1 (Core): hand-over for the wave 2 jobs

Written by the Core chat. The brief (`docs/briefs/R1-the-round.md`) is still the rule; these notes only say where the code chose something the brief left open, and what to know when porting.

## State of the tree

- `npx tsc --noEmit` is clean in `src/core`, `src/data`, `tests/helpers.ts`, `tests/round.test.ts`, `tests/contest.test.ts`.
- `npx vitest run tests/round.test.ts tests/contest.test.ts` passes: 40 tests.
- Still failing to compile, as expected: `src/game` (game.ts, scene.ts, Hud, SidePanel, TechTree, War, Battle, Fortune, describe.ts) and the older tests (army, peace, city, techs, fortune, economy, heritage).
- The older tests that still compile (battle, buildings, cards, kit, layout, map, rng, works, warkit) pass: 302 tests.

## For whoever ports the older tests

- `new City(H)` and `City.found(h, seed)` now start with a hand on the table. Pass it (`while (city.state.fortune.hand) city.passHand()`) before contending.
- `rounds(city, n, choice = 'yield')` is in `tests/helpers.ts`; `run` is gone.
- After editing `city.state` by hand, call `city.load(city.state)`: it clears the economy, the totals and every cached forecast.
- `city.dawn()` is public and does not check the phase: economy tests can call it straight after editing state. Clear `fortune.hand`, `effects` and `looming` first if a card must not get in the way.
- Giving way (`'yield'`) has no beats at all: `record.beats` is `[]`, it is never a rout and never damages anything. `forecast('yield')` has `beats: []`, `lose: 1`.

## Choices the brief left open

- `ContestRecord` has one more field, `seed` (the city's seed): `tell(heritage, record)` needs it to choose the arrival and giving-way lines.
- `forecast(way)` takes any `Choice`; by `'yield'` it is a certain loss with an empty `won`.
- A rival's `growAt` is 0 until it is known. A city that becomes known (at founding, at a dawn, or on entering an epoch) gets `growAt = round + GROW_DAYS`. Old saves set every rival to `no + GROW_DAYS`.
- Things set against the neighbour are drawn from discoveries in pack order, then buildings in map order.
- Spoils go in whole numbers: a store takes `floor(cap - have)` at most. `record.favour` is the part of the favour that fitted that awe added: `min(aweFavour, spoils.favour)`.
- A damaged building yields nothing and employs nobody. It keeps its housing, storage, favour cap, growth, barter rate and mods.
- Only cities push `grew`; bands grow with the round (`bandGrown`), with no event.
- A version 6 save's discovery in hand is refunded and also put at the head of the wanted list, so that what was queued behind it is kept.
- `DawnReport.knowledge` is what the yield brought, before the discoveries bought from it.

## Pace (scripted player in `tests/round.test.ts`, 30 seeds)

The player wants only the gate's 8 discoveries, builds woodcutter, houses to 44, shrine, brickyard and ziggurat, with farms to keep food up, and passes every hand. Rounds to enter the second epoch:

| People | Terms | Awe | Giving way |
|---|---|---|---|
| Two Rivers | 9 to 11 (median 10) | 9 to 12 (median 10) | 10 to 12 (median 11) |
| Aegean | 11 to 13 (median 11; 2 of 30 at 13) | 10 to 13 (median 11; 1 at 13) | 11 to 14 (median 12; 3 above 12) |

No run starves before entering. By terms and by awe, 1 of 30 Two Rivers runs starves at the dawn after entering: the gate takes 150 food, and then a rout damaged a farm. Contests won in rounds 1 to 10: terms 14% (Two Rivers) and 13% (Aegean); awe 31% and 26%. A player who also buys every first-tier discovery is much slower (median 15 to 16 by terms), because discoveries cost goods.

## Second round of fixes (message 3): figures for 7 and 8

Shares are poor/fair/good, in %, of the judged options shown. They come from the tests' `scriptedPlayer`, with hands played over 30 rounds on seeds 1 to 6. The band is 15 to 55.

### 7. Card grades: not reachable with `markRef` and `MARK_RISE` alone

The live file is as it was: `MARK_RISE = 1.3`, `markRef(e) = 2.5 + 3.5*(e-1)`, with the floor. It gives these shares:

| People | Way | 1 to 10 | 11 to 20 | 21 to 30 |
|---|---|---|---|---|
| Two Rivers | terms | 56/35/9 | 34/43/23 | 10/56/34 |
| Two Rivers | awe | 56/36/8 | 36/45/20 | 12/54/34 |
| Aegean | terms | 42/50/8 | 29/43/28 | 7/58/35 |
| Aegean | awe | 42/50/8 | 29/43/28 | 8/55/37 |

**Rounds 1 to 10 cannot be moved by these two numbers.**
- The city's standing (the average aspect) is 0.7 at round 1, 1.6 at round 5 and 2.6 at round 10. That is at or under markRef(1) = 2.5.
- `marksFor` floors the rise at 0, so the marks there are the authored ones whatever the two numbers are.
- Lowering markRef(1) only raises the marks, which makes rounds 1 to 10 worse.
- With the floor kept, every setting tried shows 56/36/8 (Two Rivers) and 42/50/8 (Aegean) in rounds 1 to 10. That is too few good, and for Two Rivers too many poor.
- Settings tried: MARK_RISE 1.0 to 2.0; markRef(1) 2.0 to 3.25; slope 1.5 to 4.5.

**Rounds 21 to 30 need MARK_RISE of about 1.7 or more** (at markRef(1) 2.5). But `tests/cards.test.ts` "sets marks that a city can reach, and a new one cannot" caps it:

| markRef(1) | Most MARK_RISE allowed | Card that sets the limit |
|---|---|---|
| 2.5 | 1.361 | Aegean smith-with-a-furnace, epoch 1 |
| 2.75 | 1.409 | Two Rivers river-fog, epoch 2 |
| 3.0 | 1.439 | Two Rivers river-fog, epoch 2 |
| 3.25 | 1.470 | Two Rivers river-fog, epoch 2 |

The slope (1.5 to 4.5) does not change the limit. At the limit, rounds 21 to 30 still show only 6 to 12% poor.

**What would work.** Lift the floor (`rise = MARK_RISE * (standing - markRef) * n`), with MARK_RISE 1.7 and markRef(e) = 3.0 + 3.5*(e-1). On 12 seeds this holds every ten, for both peoples, by terms and by awe; the closest share is 1.3 points inside the band:

| People | Way | 1 to 10 | 11 to 20 | 21 to 30 |
|---|---|---|---|---|
| Two Rivers | terms | 27/44/29 | 28/49/23 | 19/50/32 |
| Two Rivers | awe | 27/43/29 | 24/52/24 | 21/46/32 |
| Aegean | terms | 17/53/31 | 22/46/32 | 16/54/30 |
| Aegean | awe | 17/52/31 | 21/46/33 | 16/54/30 |

It also makes the fifth `it.fails` pass (the Two Rivers player that plays its hands, seed 3, enters the second epoch in time).

It breaks 7 tests that are not mine:
- `cards.test.ts`: the limit above, once for each people.
- `fortune.test.ts`: "raises the bar as the city grows" asserts the floor (`low.marks` equals the authored marks). "pays the price…", "goes better for a city that has made itself ready", and the two "what looms" tests assume a plain city gets the worst grade.

It also departs from PLAN 8.x: "marks are written for a young city and climb". That is a design call for the parent, so it is **not applied**.

### 8. Soldiers' pace: it is the player; nothing changed

Rounds to enter the second epoch, seeds 1 to 10 (20 where noted). The base is the gate-directed builder from my round test; only the army policy changes.

| Player | Two Rivers | Aegean |
|---|---|---|
| Terms, no army (20 seeds) | 9 to 12 | 10 to 12 |
| Tests' policy: up to 3 spear companies, refilled after every battle | 12, 18, 19, 21, 23, 26, 30, never ×3 | never ×9, 12 once |
| 1 company, mustered as soon as 'levy' is known | 10 to 16 | 11 to 18 |
| 1 company, mustered once the city has 30 people (20 seeds) | 9 to 14, 15 of 20 within 8 to 12 | 10 to 18, 12 of 20 within |
| Same, and farms built while food net < 30 (20 seeds) | 9 to 14, 18 of 20 within | 10 to 15, 16 of 20 within |
| 3 companies, mustered only once the great building stands | 9 to 14 | 11 to 14 |

Why the tests' player stalls:
- It keeps 27 to 31 soldiers in a city of 46 places. Soldiers are not in the workforce (16 of 22 wanted), so the brickyard (4th in the staffing order) goes short.
- Brick stalls at about 79, and the ziggurat needs 150.
- Each battle's dead are refilled from the people, so the population falls to 31 to 39, under the gate's 40.

Turning each cost off in a scratch copy, for the 3-company player:

| Cost turned off | Two Rivers | Aegean |
|---|---|---|
| None | as above | as above |
| No deaths | 11 to 18 | 12 to 22 |
| Free muster | barely changes | barely changes |
| Soldiers also work | 10 to 14 | 10 to 20 |
| All three | 9 to 14 | 10 to 15 |

For a 1-company player none of the three costs matters. What does matter is mustering 16 men at round 4, when the city has 22 people and 6 are left to work.

Conclusion: the rules let a sensible soldier city keep pace. The scripted player's three refilled companies do not. A UI hint about mustering in a small city might help human players, but that is not in my files.

### 7, as applied (the parent's decision)

`marksFor`: `rise = MARK_RISE * (standing - markRef(firstEpoch)) * n`, with each mark clamped at 0. `MARK_RISE = 1.69`, and `markRef(e) = 3.0 + 3.5*(e-1)`.

Card cuts, all to the top mark. Text, aspects and discoveries are unchanged.

| Card | File | Option | Old | New |
|---|---|---|---|---|
| river-fog | two-rivers/cards/weather.ts | "Light fires along the bank" | 3/7 | 2/4 |
| ox-thief-guide | two-rivers/cards/scenarios.ts | "Follow him" | 3/7 | 2/4 |
| stranger-returns | two-rivers/cards/scenarios.ts | "Welcome him" | 2/6 | 2/5 |
| fire-on-the-hills | aegean/cards/weather.ts | "Cut a firebreak" | 4/9 | 4/7 |
| smith-with-a-furnace | aegean/cards/visitors.ts | "Let him set up" | 3/8 | 3/7 |
| purple-dyers | aegean/cards/visitors.ts | "Let them work the rocks" | 3/8 | 3/7 |
| boar-on-the-terraces | aegean/cards/troubles.ts | "Hunt it down" | 3/7 | 2/4 |
| the-bull-hunt | aegean/cards/scenarios.ts | "Close the net" | 2/6 | 2/4 |

Grade shares on 12 seeds, with hands played and the live files. Every share is inside 15 to 55; the closest is 0.9 points from the edge.

| People | Way | 1 to 10 | 11 to 20 | 21 to 30 |
|---|---|---|---|---|
| Two Rivers | terms | 26/44/29 | 27/50/24 | 17/51/32 |
| Two Rivers | awe | 27/44/29 | 23/52/25 | 20/47/33 |
| Aegean | terms | 17/52/31 | 22/44/34 | 17/52/32 |
| Aegean | awe | 17/52/31 | 21/45/34 | 16/53/31 |

The same players enter the second epoch in rounds 8 to 11. The suite has 542 passed and no `it.fails` left.
