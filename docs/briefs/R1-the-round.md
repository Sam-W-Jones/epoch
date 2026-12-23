# Stage R1: the round

*The brief for stage R1 of the plan ([PLAN.md](../PLAN.md): section 0 is what was decided, section 2 the round, section 11 the contest, and the R1 row of section 13). It is the single statement of the rules and of who builds what. If code and this brief disagree, the brief is right until it is changed. Second version, 2026-12-20, after four critics went through the first.*

Epoch stops being a real-time builder. There is no clock. The game is played in **rounds**: the round's yield comes in, fortune deals its cards, the player builds, the city contends with one neighbour, the result is told, and the next round begins.

## 1. What goes, and what stays

**Goes:**

- `City.step(dt)`, `state.time`, `STEP`, `MINUTE`, `DAY_SECONDS`, `dayAt`. Nothing in `src/core` or `src/data` measures seconds any more (the battle simulator keeps its own clock, and is not touched).
- Building jobs: `Job`, `PlotState.job`, crews assigned to jobs, the events `queued` and `started`, and `CityState.seq` if nothing but jobs used it.
- Research in hand: `state.research`, `researchWaiting`. (`state.queue` stays, as the list of discoveries wanted: 2.3.)
- Drill, mending by the second and the army's rest: `Company.drill`, `Company.mend`, `ARMY_REST`, `MEND_SECONDS`, `army.restUntil`, the event `drilled`.
- The ladder of foes and the march: `City.foes()`, `canFight`, `fight`, `resting`, `army.last`, `REPEAT_PRIZE`, `SETTLERS_SHARE`, the event `battle`. `battleSetup` stays.
- Hosts that march by themselves: `region.threat`, `Threat`, `payOff`, `payOffCost`, `PAY_OFF`, `PLUNDER`, `MARCH_REST`, `PAID_REST`, `PAID_STANDING`, `PLUNDERED_STANDING`, `marchRoll`, `RivalState.quietUntil`, `TemperDef.bold`, the events `threat`, `paidOff`, `plundered`. The round's contest replaces them.
- `REGION_LIVE`. The region is always live.
- `FIRST_HAND_AT`.

**Stays, unread by the rules:** `LevelDef.seconds` and `UnitDef.drill` stay in the data (the scene uses `seconds` to decide how long a raising takes to show). `hourAt`, `isNight`, `SUNRISE` and `SUNSET` stay in `core/clock.ts` for the scene, which runs them off a clock of its own.

**On in R1:** standing, drift, growth, orbit, tribute, hegemony. **Waiting for R3:** the regional map, neighbours that act between rounds, the city falling into a neighbour's orbit, running cards as things in a contest, and the balance of a whole campaign.

## 2. The round

`state.round` holds where the city is in its day.

```ts
// src/core/round.ts
export const ROUND_MINUTES = 1.5;            // a round's yield is this many of the old "minutes"
export type Phase = 'day' | 'reckoning';
export type Choice = Way | 'yield';           // Way = 'arms' | 'awe' | 'terms' (data/rivals.ts)

export interface Meeting { foe: string; matter: string }   // a neighbour (its foe id) and a matter id

export interface DawnReport {
  stores: Record<ResourceId, number>;  // what each store changed by in steps 2 to 5 and by tribute, after caps
  tribute: Bundle;                      // the part of that which was tribute
  knowledge: number;                    // knowledge gained
  people: number;                       // change in whole people
  learned: TechId[];                    // wanted discoveries bought at this dawn
  mended: string[];                     // plots a crew is mending today
  back: number;                         // wounded who returned to the ranks
}

export interface RoundState {
  no: number;                 // the round being played, from 1. It is the calendar: "day" everywhere means this
  phase: Phase;
  built: number;              // crew-days used today: builds, and buildings mended at dawn
  carry: number;              // part of a crew-day brought into today from earlier rounds, 0 <= carry < 1
  epochAt: number;            // the round in which the city entered its present epoch (1 for the first)
  meets: Meeting;             // whom the city meets today, and over what
  next: Meeting;              // and tomorrow
  recent: string[];           // the last RECENT_MATTERS (4) matter ids, today's included, newest last
  dawn: DawnReport | null;    // null in round 1
  contest: ContestRecord | null;   // today's, once it has been fought
}
```

**Phases.** In `'day'` the player may answer fortune, build, upgrade, demolish, barter, buy and want discoveries, choose mastery, muster, reinforce, disband, post companies, advance the epoch, and at last contend. `contend` moves the round to `'reckoning'`, in which every one of those actions is refused with "The day is done." and only `nextRound()` is possible. `nextRound(): Result` runs the dawn of the next round; in the day it refuses with "The city has not yet met its neighbour."

**A new city** starts in round 1, phase `'day'`, `built = 0`, `carry = 0`, `epochAt = 1`, with a hand already dealt (`fortune.day = 1`, the ordinary deal: a new city does not wait to learn what fortune is). `START_INSIGHT` becomes `45`, about what one dawn would have brought, so that the first day's quarrel can be answered. `meets` is picked, its matter goes into `recent`, then `next` is picked.

### 2.1 Dawn

`City.dawn()` is public: the game reaches it through `nextRound()`, and tests of the economy call it directly (it does not check the phase). One `Economy` is taken before anything changes, and steps 2, 4 and 5 read that one. In order:

1. `no += 1`, `phase = 'day'`, `contest = null`; `fortune.day` and `region.day` are set to `no` (they are never anything else). The event `{ type: 'dawn', round: no }` is pushed first, before anything the dawn brings.
2. **Yield.** With `m = ROUND_MINUTES`. A store other than food gains `gross[r] * m` up to its cap; a store already over its cap keeps what it has and gains nothing. **Food is settled net:** `f = food + (gross.food - eaten) * m`. The city starves at this dawn if `f < 0`, and is fed otherwise (events `starving` and `fed` when that changes; the flag does not outlast a dawn at which `f >= 0`). Food becomes `max(0, f)` when `f <= food`, else `min(max(cap, food), f)`. Then the old rules for starvation, growth and overcrowding, once, with `minutes = m`.
3. **The army.** In each company `ceil(wounded * MEND_SHARE)` men return to the ranks (`MEND_SHARE = 0.5`). Then the old desertion rule (more soldiers than people).
4. **Knowledge.** `insight = min(insightCap, insight + knowledge * m)`. `insight` is now simply the city's store of knowledge. `BASE_INSIGHT` becomes `160` (the dearest discovery at its last rank costs 160). Then the wanted discoveries (2.3) are bought in order while `canResearch` allows; the first that cannot be bought stops it.
5. **Crews.** `x = carry + crews * buildSpeed`; `n = floor(x + 1e-9)`; `carry = max(0, x - n)`; `built = 0`. Then every damaged building is mended in map order while a crew is left: `damaged` is cleared, `built += 1`, event `{ type: 'mended', plot, building }`.
6. **Fortune**, the old `turnFortune` with `day = no`: effects whose `until <= no` end; a hand nobody answered is passed over; whatever looms and is due strikes; a new hand is dealt.
7. **The region**, the old `turnRegion` with `day = no`, less the threat, for every city that is **known** (3.1): it grows (never before its `growAt`), drifts, slips if held by fear and no longer feared, and pays tribute if in orbit. Tribute is `tributeOf(...)` with each good multiplied by `ROUND_MINUTES / 5` and rounded. A city that becomes known at this dawn has its `growAt` set to `no + GROW_DAYS`. Hegemony is checked.
8. **Tidings.** `meets = next`, unless that neighbour has since come into the city's orbit, in which case a new one is picked for today. `recent` takes today's matter. Then `next = pickMeeting(no + 1)`.
9. `round.dawn` is filled in. It counts steps 2 to 5 and the tribute of step 7, and nothing a card did (a card tells its own result).

### 2.2 Building

- **Crews.** `crewsFor(epoch)` becomes `2 + epoch`: three crew-days in the first epoch, four in the second. (Two made the first epoch thirteen rounds and left no build free to answer a neighbour.)
- `build` and `upgrade` finish at once: they pay, set the level, and push `{ type: 'built', plot, building, level, from, rebuild }` (`from` is the level that stood before, `rebuild` as the old `started` event had it). They then do what finishing a job used to do (`changed()`, an extra hand for a monument or a legend).
- Each takes one crew-day. `crewsLeft = max(0, floor(carry + crews * buildSpeed + 1e-9) - built)`, read live from the economy, so a crew gained during the day can be used that day. With none left: "The crews have done their day's work."
- A lost contest can leave a building **damaged** (`PlotState.damaged?: true`). A damaged building yields nothing and employs nobody; it still houses, stores and counts toward aspects. It cannot be upgraded or demolished ("It must be mended first."). It is mended at the next dawn, which uses a crew-day (2.1 step 5).
- `demolish` and `barter` take no crew.
- `Economy` loses nothing, and gains `crewsLeft: number`. Its rates stay per minute in the code; anything shown to the player is multiplied by `ROUND_MINUTES` and called "a round".

### 2.3 Discoveries

Bought outright, with knowledge and goods.

- `canResearch(id)`: the old checks on tier, rank and prerequisites (each prerequisite must now be *known*), then the knowledge (`insight >= knowledge`, else "Needs N knowledge. The city has M."), then the goods. `research(id)` pays both and the discovery is known at once: event `researched`, `changed()`. It uses no crew. If the discovery was wanted, it leaves the list.
- **Wanted.** `state.queue` is the list of discoveries the city wants, at most `QUEUE_MAX` (5). `want(id)` adds one (`canWant`: tier and rank as for research; every prerequisite known, or wanted earlier in the list; not wanted already; room in the list). `unwant(id)` takes it out, with everything in the list that needed it. At each dawn they are bought in order (2.1 step 4). `planned(id)` stays: is it in the list.
- Outcomes of cards that give knowledge add to `insight`, up to the cap.

### 2.4 The army

- `muster` raises a company that is ready at once. `isReady(c)` is `c.men > 0`.
- `reinforce`, `disband`, `post`, `setStance` as before, without drill.
- **Soldiers** are companies of a unit in `SOLDIER_IDS`; **singers** and **heralds** are companies of kind `priest` and `envoy`. They march with the host as now, but cannot march alone (3.3).
- `battleSetup(foeId)` builds the battle against a neighbour's host as it stands today (`hostOf`, 3.1).

## 3. The contest

Every round the city meets one **neighbour** over one **matter**. The player chooses a **way**. The contest is a handful of **beats**; each is won, lost or held; the points decide it.

This is not the cards' judge. A contest has an opponent, so the neighbour's strength is the mark and a seeded roll stands for the grade. What is kept from the cards is `aspects(city)`, and that the odds are known before the choice, though the player reads them in words (section 8).

### 3.1 Neighbours

Every foe of a people is a neighbour. Four are cities (`RivalDef`, as now) and two are bands with no city.

```ts
// data/rivals.ts
export interface BandDef {
  id: string;                               // the foe's id
  called: string;                           // as it reads in the middle of a sentence: 'the hill herders'
  at: readonly [number, number];
  weight: number;                           // how great it is, on the scale of a city's aspects
  values: readonly [AspectId, AspectId];    // the two things it is strong in
}
// RegionDef.bands becomes:  readonly BandDef[]
// TemperDef loses `bold`
```

- **Bands.** Two Rivers `herders` (called "the hill herders", weight 0.8, might and plenty), `marsh` ("the marsh raiders", 2.2, might and craft); the Middle Sea (id `aegean`) `rustlers` ("the cattle raiders", 0.8, might and plenty), `pirates` ("the sea raiders", 2.2, might and trade).
- **Cities.** The first city of each people weighs **2**, not 3 (Ubara, Halia); the others keep 7, 8 and 11.
- **Ears by temper** (set 2026-12-21 so that each temper's softer side is the one section 11 of the plan promises): a pious city is softer to awe, a merchant city to terms, a warlike city to neither (arms is its way), a proud city to neither easily. So Halia (merchant) has faith 3 and order 2; the Landing (warlike) faith 6.5 and order 5.5; Akra (warlike) faith 7 and order 6. The rest are as authored.
- **Packs.** `HeritagePack` gains `matters: readonly MatterDef[]` and `things: Readonly<Record<string, Things>>`, which each pack's `index.ts` takes from its `matters.ts` (`export const MATTERS`, `export const THINGS`; both files are written). `Heritage` gains `bands`, `bandList`, `matters` (by id), `matterList` and `things`, and throws if a foe is neither a rival nor a band, or has no things.
- **Them.** `themOf(heritage, foeId)`: how the neighbour is named inside a sentence. A city: its name, with a leading "The " lowered ("Keshur", "the Landing"). A band: `called`.
- **Known.** A foe of an earlier epoch than the city's is known. A foe of the city's epoch is known once the round has reached its arrival: the neighbours of an epoch arrive at `epochAt`, `epochAt + 2` and `epochAt + 4`, in the order the pack lists them. A foe of a later epoch is not known. So a new city knows only the first band for two rounds.
- **Grown.** A city's `grown` is in its `RivalState` as now (`GROW_DAYS = 8` rounds, `MAX_GROWN = 3`, reset by a defeat in arms, held still while in orbit). Its `growAt` is set to the round it becomes known plus `GROW_DAYS`, at that dawn (`newRegion` no longer sets it); a city that is not known does not grow. A band's is `bandGrown(round) = min(MAX_GROWN, floor((round - 1) / GROW_DAYS))`.
- **Weight now.** `base weight + GROWN_WEIGHT (1.5) * grown`.
- **Strength in an aspect.** `weightNow * (values.includes(aspect) ? STRONG : WEAK)`, with `STRONG = 1.3`, `WEAK = 0.8`. A city's `values` are its temper's.
- **Host.** `hostOf(heritage, foeId, grown)`: the foe's army with every company `grown` ranks better and faith and order `grown` higher (the present `rivalHost`, for cities and bands alike).
- **Its ear.** How hard the neighbour is to move without a fight: `earOf(foe, grown, 'awe') = (foe.faith ?? 0) + grown` and `earOf(foe, grown, 'terms') = (foe.order ?? 0) + grown`, the same figures its host carries onto the field. Every neighbour has a softer side, and it is authored in `units.ts`.
- **Tally.** `region.tally[foeId] = { met, won, lost }`.

`City.neighbours(): NeighbourView[]` replaces `rivals()` and lists all six in pack order:

```ts
export interface NeighbourView {
  id: string; foe: FoeDef; kind: 'city' | 'band'; name: string;   // the city's name, or the foe's
  them: string;                                                    // themOf
  rival: RivalDef | null; band: BandDef | null;
  state: RivalState | null; tier: Tier | null;                     // cities only
  known: boolean;
  arrives: number | null;       // the round it shows itself; 0 for a foe of an earlier epoch; null if its epoch has not come
  grown: number; weight: number;
  strengths: Record<AspectId, number>;
  ear: { awe: number; terms: number };
  tally: { met: number; won: number; lost: number };
  drift: number; regard: number; tribute: Bundle | null; cowed: boolean;   // cities; 0, 0, null, false for bands
}
```

### 3.2 Who comes, and over what

`pickMeeting(heritage, state, round): Meeting` in `core/round.ts`, pure, seeded by `mix32(state.seed ^ Math.imul(round * 97 + 13, 0x27d4eb2f))`:

- **Neighbour.** Candidates are those known at `round` and not in the city's orbit. Weights: a band 1, or 0.5 once any city is a candidate; a city 2 if an enemy, 1.5 if a rival, 1 if respectful. Whoever was met the round before is left out only if two or more others can come. If nobody is a candidate (it cannot happen while a pack lists a band first), the first foe.
- **Matter.** From the pack's matters that fit (`with` matches the neighbour's kind, `epoch` holds), leaving out `recent` unless that leaves none. Uniform. If none fits at all, the pack's first matter.

### 3.3 Beats

The **ordinary** beats are the matter's aspects in order, each worth 1 point. The chosen way adds one **decisive** beat, worth as many points as there are ordinary beats (2 or 3): the way counts for as much as everything else together. Whoever takes the decisive beat cannot lose the contest, and whoever loses it cannot win.

| Way | Decisive beat's aspect | The city brings | The neighbour brings |
|---|---|---|---|
| arms | might | its host | its host |
| awe | faith | `faith + VOICE * voices('priest')` | its ear for awe (3.1) |
| terms | order | `order + VOICE * voices('envoy')` | its ear for terms (3.1) |

`VOICE = 1`. `voices(kind)` is the sum, over the city's ready companies of that kind, the fullest three at most, of each one's men divided by a full company of that unit. So three full companies of singers add 3.

- **An ordinary beat** sets the city's aspect against the neighbour's strength in it. The chance of winning it is `clamp(1 / (1 + exp(-(mine - theirs) / SPREAD)), LEAST, SUREST)` with `SPREAD = 1.5`, `LEAST = 0.15` and `SUREST = 0.85`. (They were 0.05 and 0.95; on 2026-12-21 a measured probe showed that a city which had invested won 86 to 93% of contests from round 6 on, and these limits put real risk back without touching round 1.) It is rolled with `contestRoll(seed, round, index)` (an `Rng` on `mix32(seed ^ Math.imul(round * 131 + index + 3, 0x165667b1))`): won if `roll < chance`, else lost.
- **The decisive beat by awe or terms** is the same with the figures in the table.
- **The decisive beat by arms** is a battle: `simulate(battleSetup(foe))`. The city's side wins it, loses it, or (a drawn battle) it is `'held'`, which gives nobody its points. The simulator decides this one beat and nothing else in the round. The battle's consequences for the companies and the dead are exactly those of the old `fight`: men, wounded, experience, promotions, companies lost, the dead leaving the population. Its seed is `battleSeed(state.seed, army.fought, foeIndex)` and `army.fought += 1`. Choosing arms needs a ready company of soldiers: "The city has no soldiers fit to march."
- **The thing.** Each beat names what of the city's was set against the neighbour (`ThingRef`). For an ordinary beat it is drawn from everything that counts toward that aspect, each weighted by what it counts for (a standing building by `worth * level`, a discovery by `1 + 0.5 * (rank - 1)`; mastery counts toward the aspect but is not a thing), in pack order; `none` if nothing counts. For the decisive beat by awe or terms it is the fullest ready company of singers or heralds if there is one, else as an ordinary beat; by arms, the host.
- **Draws.** Every beat, the battle too, draws its `Rng` three times in this order: the roll, the line, the thing. `forecast` makes the same draws, so the thing it shows is the thing the contest will name.
- **Points.** The city's points are the weights of the beats it won, the neighbour's of the beats it lost. More points wins; equal is `'even'`. A **sweep** is every beat won; a **rout** is every beat lost.

```ts
// src/core/contest.ts
export type BeatResult = 'won' | 'lost' | 'held';
export type ThingRef =
  | { kind: 'building'; building: BuildingId; level: number }
  | { kind: 'tech'; tech: TechId }
  | { kind: 'company'; unit: UnitId; no: number }
  | { kind: 'host'; companies: number }
  | { kind: 'none' };

export interface Beat {
  aspect: AspectId;
  decisive: boolean;
  weight: number;        // 1, or the number of ordinary beats
  mine: number;          // what was compared; for a battle, what each host is worth (region.worthOf)
  theirs: number;
  chance: number;        // of winning it, as it stood; for a battle, trial battles won / trials
  held: number;          // for a battle, trial battles drawn / trials; 0 otherwise
  roll: number;          // -1 for a battle
  result: BeatResult;
  thing: ThingRef;
  line: number;          // which telling of it: floor(second draw * 1e6)
}

export interface ContestRecord {
  round: number;
  foe: string; matter: string;
  choice: Choice;
  how: Way | null;                       // what the win is reckoned as (3.4); null unless won
  beats: Beat[];                         // empty when the city gave way
  points: [number, number];
  result: 'won' | 'lost' | 'even' | 'yielded';
  sweep: boolean; rout: boolean;
  first: boolean;                        // the first time this neighbour has been bested
  spoils: Bundle;                        // what went into the stores
  spilt: Bundle;                         // what there was no room for
  losses: Bundle;
  favour: number;                        // the part of spoils.favour that awe added
  settlers: number; renown: number;
  damaged: string | null;                // a plot
  standing: Shift | null;                // cities only
  battle: BattleRecord | null;           // by arms: enough to watch it again
}

export interface Forecast {
  beats: { aspect: AspectId; decisive: boolean; weight: number; mine: number; theirs: number; chance: number; held: number; thing: ThingRef }[];
  win: number; even: number; lose: number;     // they sum to 1
  sweep: number;                                // part of win
  rout: number;                                 // part of lose: the loss that can damage a building
  trials: number;                               // by arms, how many trial battles the figure rests on; 0 otherwise
  won: { spoils: Bundle; favour: number; settlers: number; standing: number | null; orbit: boolean };   // a win without a sweep, before caps
  lost: { losses: Bundle; standing: number | null };
}
```

`City.forecast(way, when: 'today' | 'tomorrow' = 'today', trials = 12): Forecast` gives the beats as they would be and the chances of each result, by going through every way the beats can fall. `'tomorrow'` is `round.next` against the city as it stands now (tomorrow's draws, the neighbour as it is today). For arms, `forecast` runs the trial battles itself, on the seeds `odds` uses, and counts those won, drawn and lost: the beat's `chance` is won / trials and its `held` drawn / trials, and win, even and lose are worked through all three outcomes of the battle. It is an estimate from other days' battles. Screens never show it, or any chance, as a number (section 8). With no soldiers ready, arms forecasts a decisive beat with `chance` 0. `contend` puts the same figures in the battle beat. Forecasting changes nothing. `City` keeps one forecast for each way and day, and throws them all away on every action that succeeds, at dawn and on load.

`BattleRecord` (in `core/army.ts`) shrinks to `{ setup, foe, round, winner, verdict, ending, promoted, lost }`.

### 3.4 What is won and lost

The neighbour's weight `w`, its strengths, its ear and its host are read once, before the first beat; everything here uses those figures. `stakeShare[r]` is the matter's `stake` weights divided by their sum, and `ws = max(w, 2)`, so that the smallest neighbour is still worth meeting.

- **How.** A win is reckoned by the way chosen, with one exception: by arms, when the battle was won and the simulator's ending was `awe` or `terms` (their host knelt, or took terms), `how` is that ending. Spoils, awe's favour and settlers, `army.how[foe]` and the standing shift all go by `how`.
- **Won.** For each good in the stake: `round(STAKE * ws * stakeShare[r] * SPOILS_SHARE[how] * (sweep ? SWEEP : 1))`, favour at a quarter of that. `STAKE = 40`, `SWEEP = 1.5`, `SPOILS_SHARE` as now (arms 1, terms 0.7, awe 0.45). By awe the city also gains `round(AWE_FAVOUR * w)` favour (`AWE_FAVOUR` becomes `4`) and `min(max(1, round(w / 2)), room)` settlers, where `room = max(0, floor(housing - population))`. **Spoils fill a store to its cap and no further** (a store already over its cap is left as it is): `spoils` is what went in, `spilt` what there was no room for. The first time a neighbour is bested, by any way, the city gains the foe's `renown`; `army.beaten[foe] += 1` and `army.how[foe] = how` every time.
- **Lost, or the city gave way** (`'yield'`, which has no beats and cannot be refused). For each good in the stake the city loses `min(floor(stores[r] * LOSS_SHARE), round(STAKE * ws * stakeShare[r]))`, favour's second figure at a quarter: never more than the neighbour itself stood to lose. `LOSS_SHARE = 0.2`.
- **A rout** (every beat lost) leaves one building damaged: the one at `floor(contestRoll(seed, round, 15).next() * n)` among the `n` standing buildings, taken in map order, that are not unique, not legends and not already damaged; none if `n` is 0. No building is damaged before round `FIRST_DAMAGE_ROUND = 4`. Event `{ type: 'damaged', plot, building }`. Giving way never damages anything: that is what it is for.
- **Even:** nothing changes hands.
- **Standing**, cities only: won, `region.won(def, st, how, round)`; lost or given way, `region.lost(st)`; even, nothing. `WON` becomes `{ arms: 90, terms: 75, awe: 70 }` and `LOST` `-10`: a city is met one round in three at most, so each meeting has to count for more. Entering and leaving orbit push `orbit` and `broke` as now, and hegemony is checked.
- **A battle lost** (the decisive beat by arms, whatever the contest came to) shakes every city held by fear, as now.
- `region.tally` is counted: `met` always, `won` and `lost` by the result (giving way is a loss).
- `state.annals` gets `{ round, foe, matter, choice, result, points }`, the newest last, at most `ANNALS_MAX = 200`.

`City.canContend(choice): Result` refuses in the reckoning ("The day is done."), while a hand is unanswered ("Fortune's hand is still on the table."), and arms without soldiers. `City.contend(choice)` returns `{ ok: true; record: ContestRecord; log: BattleLog | null } | { ok: false; reason: string }`, sets `round.contest`, moves to the reckoning and pushes `{ type: 'contest', foe, matter, choice, result }`.

### 3.5 The telling

`core/contest.ts` exports the one function that turns a contest into words, so that every screen and every test tells it the same way:

```ts
export interface Telling {
  arrival: string;          // the neighbour comes to the matter's place
  beats: string[];          // one sentence a beat, in order
  ending: string;           // the matter's own ending, or a giving-way line
}
export function tell(heritage: Heritage, record: ContestRecord): Telling;
export function thingName(heritage: Heritage, thing: ThingRef, aspect: AspectId): string;   // "your reed shrine", "your 1st Spearmen"
```

- Lines come from `src/data/beats.ts` (section 7.2) and the matter's `ends`. A set's line is `set[beat.line % set.length]`; the arrival and giving-way lines are picked by `mix32(seed ^ round)` the same way.
- `{them}` is `themOf`. `{theirs}` is `heritage.things[foe][aspect]` for an ordinary beat and for the decisive beat by awe or terms; by arms it is `themOf` (their host is told by their name). `{mine}` is `thingName(...)`: a building by its level's name ("your reed shrine"), a discovery as "your knowledge of " and its name in lower case, a company by its name ("your 1st Temple singers"), the host as "your host", and for `none` the aspect's phrase in `BARE`.
- An ordinary beat is told from `ASPECT_LINES[aspect]`, except that a beat lost with nothing to bring is told from `NOTHING_LINES[aspect]`. The decisive beat by awe or terms is told from `WAY_LINES[way]`. A battle is told from `ARMS_LINES`: `held` when drawn, `lost` when lost, `knelt` or `treated` when won with that ending, else `won[verdict]`.
- A sentence that would open with a lower-case letter is given a capital.

## 4. Fortune

- `ActiveEffect.until` is a round: an outcome with `days: n` set going in round `N` has `until = N + n` and ends at the dawn of that round, so it tells on exactly `n` dawns. A card's "days" are rounds everywhere.
- A card's `when.day` of `d` is read as round `3 * d - 2` (day 3 is round 7, day 4 round 10): the cards were written for days that were worth more than three rounds, and they are not edited.
- `TROUBLE_CHANCE` becomes `0.15` and `FIRST_TROUBLE_DAY` `6`: there are more than three times as many dawns as there were.
- Knowledge given by a card is multiplied by `ROUND_MINUTES / 5` (it is counted in minutes of the city's own learning, and a hand now comes every round).
- Goods and durations on cards are knowingly left as they are for R1, and are on the list for the balance pass of R3.
- **Marks** (set 2026-12-21, after the grade test failed in rounds 1 to 10 and 21 to 30): `marksFor` no longer floors the rise at zero, `MARK_RISE = 1.69`, `markRef(e) = 3.0 + 3.5 * (e - 1)`, marks clamped at 0. A card's marks are for a city of ordinary size for its epoch: lower for a smaller one, higher for a larger. Eight card options had their marks lowered so that a city of their epoch can still reach them (text and what they judge unchanged; the list is in `R1-core-handover.md`, "Second round of fixes"): river fog, the ox thief's guide, the stranger returns, fire on the hills, the smith with a furnace, the purple dyers, the boar on the terraces and the bull hunt. Measured on 12 seeds, every ten rounds then gives 16 to 27% poor, 44 to 53% fair and 24 to 34% good, for both peoples, by terms and by awe; "a new city cannot reach the top grade of a card written for a later epoch" replaces "a new one cannot".
- An extra hand earned during the day is dealt at once, as now, and must be answered before the city contends.

## 5. Saves

`SAVE_VERSION = 7`. `CityState` loses `time` and `research`; gains `round` and `annals`. Saves of version 6 and earlier are migrated, never refused:

- `round.no` is the day the old save had reached, by `dayAt` as `clock.ts` had it: `1 + floor(time / 300 + 0.13142857)`. `phase: 'day'`, `built: 0`, `carry: 0`, `epochAt: max(1, no - 4)` so that every neighbour of the epoch has arrived, `dawn: null`, `contest: null`. `meets` is picked, its matter put in `recent`, then `next` is picked.
- A building job in hand is finished. A discovery in hand gives back its knowledge and its goods, up to the caps. The queue is kept as the list of wanted discoveries.
- `effects[].until` becomes `no + max(1, ceil((until - time) / 300))`.
- Companies lose `drill` and `mend`. `army.last` and `restUntil` are dropped. `region.threat` and `quietUntil` are dropped; `tally` starts empty; every rival's `growAt` becomes `no + GROW_DAYS`.

On every load `fortune.day` and `region.day` are set to `round.no`.

**Reading version 7**, which like every load never trusts the file: `no` at least 1; `built` a whole number from 0; `carry` in [0, 1); `epochAt` from 1 to `no`; `recent` holds only known matter ids, four at most; a `meets` or `next` that names an unknown foe or matter, or a city in orbit, is picked afresh; a `contest` or `dawn` that does not read is null; a city in the reckoning with no contest stays in the reckoning, and the screen then offers only the next round; `annals` entries naming an unknown foe or matter are dropped; `damaged` is kept only on a plot with a standing building; `queue` holds only discoveries that could still be wanted.

## 6. Who builds what

Each job below is its own chat in this project, working from this brief. Nobody edits a file that is not theirs. Nobody commits, stashes, checks out, restores or resets. Nobody installs anything or starts a server. Node is not on PATH on the build machine: put the portable Node folder on PATH first.

### Wave 1: the rules

| Job | Files |
|---|---|
| **Core** | `src/core/{city,round,contest,army,region,fortune,clock,save}.ts`, `src/data/rivals.ts`, `src/data/heritage.ts`, `src/data/heritages/*/index.ts`, `src/data/heritages/*/rivals.ts`; `tests/helpers.ts` and new `tests/round.test.ts`, `tests/contest.test.ts` |

The words are written already and are nobody's to change in this wave: `src/data/matters.ts` (the shapes), `src/data/beats.ts`, `src/data/heritages/*/matters.ts`.

**Wave 1 is done when** `npx tsc --noEmit` shows no error in `src/core`, `src/data`, `tests/helpers.ts`, `tests/round.test.ts` and `tests/contest.test.ts`, and those two test files pass. It is expected to fail in `src/game` and in the older test files, and nobody mends those before wave 2. In `tests/helpers.ts`, `run(city, seconds)` goes and `rounds(city, n, choice?)` comes: for each round it passes any hand, contends by `choice` (default `'yield'`) and calls `nextRound()`.

`tests/round.test.ts` and `tests/contest.test.ts` hold at least:

- A new city: round 1, a hand on the table, 45 knowledge, a meeting with the first band, three crew-days.
- The dawn's sums: food net and never above the cap from yield; a store over its cap gains nothing; the crew carry over a hundred rounds at build speeds 1.15 and 1.2 gives exactly `floor` of the total; a damaged building yields nothing and is mended at dawn for a crew-day.
- `nextRound()` refused in the day; every day action refused in the reckoning; `contend` refused with a hand unanswered.
- Wanted discoveries bought at dawn in order, stopping at the first that cannot be.
- `pickMeeting`: the same for the same seed and round; never a neighbour that is unknown or in orbit; never a matter in `recent` while another fits; over two hundred rounds of thirty seeds every known neighbour comes.
- For both peoples and each epoch, for each of band and city, at least five matters fit.
- A beat's chance is 0.5 at equal figures, 0.15 and 0.85 at the ends; the decisive beat weighs as much as the ordinary beats together; winning only the decisive beat is even; a rout damages one building from round 4 and none before.
- `forecast` agrees with play: over four hundred seeds by awe and by terms, the share of wins is within five points of `forecast.win`. `forecast` twice gives the same; `forecast` changes nothing in the state.
- By arms: refused without soldiers; the battle's dead leave the population; a battle won on its knees is reckoned as awe.
- Spoils stop at the cap and the rest is `spilt`; a loss never takes more than the stake.
- `tell()` gives one sentence a beat with no `{` left in any of them, for a hundred contests of each people, a new city's first contest among them.
- **Pace.** A scripted player (build what the gate asks, want discoveries, contend by terms) enters the second epoch in 8 to 12 rounds with either people and never starves. If it does not, report the figures; do not tune constants to make it pass.
- Saves: a round trip mid-day and in the reckoning; a version 6 save migrates as section 5 says.

### Wave 2: what the player sees

Set out in section 8. The shell (8.1) and the older tests (8.6) start when the core stands; the screens and the valley (8.2 to 8.5) start when the shell stands, since they are built on its face.

| Job | Files |
|---|---|
| **Shell** (8.1) | `src/game/game.ts`, `src/game/store.ts`, `src/game/main.tsx` |
| **The round's screens** (8.2) | `src/game/ui/Round.tsx` and `src/game/ui/round.css` (both new) |
| **The city's screens** (8.3) | `src/game/ui/{Hud,SidePanel,TechTree,Fortune,parts}.tsx`, `src/game/describe.ts`, `src/game/game.css` |
| **The host and the battle** (8.4) | `src/game/ui/{War,Battle}.tsx`, `src/game/battle/{field,playback}.ts`, `src/game/ui/host.css` (new) |
| **The valley** (8.5) | `src/game/{scene,townsfolk,weather,markers}.ts`, and `src/render/site.ts` only if it must change |
| **The older tests** (8.6) | every `tests/*.test.ts` but `round` and `contest`; `tests/helpers.ts` by adding to it only |

**Wave 2 is done when** `npx tsc --noEmit` is clean everywhere, `npx vitest run` passes, `npx vite build` succeeds, and ten rounds have been played in the browser.

## 7. The words

*Written and edited on 2026-12-20. This section is the brief they were written to, kept for whoever adds to them.*

The shapes are in `src/data/matters.ts`. The voice is the game's own: read a few cards in `src/data/heritages/two-rivers/cards/troubles.ts` and `scenarios.ts`, the foes' `text` in `src/data/heritages/*/units.ts` and the cities' in `src/data/heritages/*/rivals.ts` before writing a line. Plain British English. Short declarative sentences, said to the player as "you" and "your". Concrete things a person of the Bronze Age could point at. No exclamation marks, no modern idiom, no numbers, no game terms (never "aspect", "beat", "points", "round"). Nothing in a line may claim more than the rules know: a line for a beat that was lost says the city was outdone in that thing, and does not invent deaths, fires or what was taken, because the reckoning says what was taken.

No line names a real kingdom, people, river or sea, nor either people by name: say the river, the plain, the bay, the coast. `{them}` may be a city ("Keshur") or a people ("the hill herders"), so no line starts with it, and none makes it the subject of has or have, is or are, was or were.

### 7.1 Matters, one file for each people

`src/data/heritages/<id>/matters.ts` exports two things.

`MATTERS: readonly MatterDef[]`, **sixteen** of them:

- Five with `with: 'band'`, seven with `with: 'city'`, four with `with: 'any'`.
- Twelve name two aspects and four name three. Across the sixteen every one of the seven aspects is named at least five times, and no two matters name the same aspects in the same order.
- At least four band matters and four city matters can come up in epoch 1 (no `epoch`, or `[1, 1]` or `[1, 2]`); three or four are for epoch 2 alone (`[2, 2]`) and speak of a bigger world (tolls, treaties, kings, walls of brick or stone).
- The `stake` is what would really change hands over such a thing: a fishing ground is food, a stand of timber is timber, whose god a festival is for is favour. One or two goods, weights 1 to 3. Only goods the people have: `food`, `timber`, `brick`, `favour` (the Middle Sea calls brick stone, but the key is still `brick`).
- The `place` is where it would be settled in the valley, and all five places are used.
- `text` is two sentences and uses `{them}` once or twice. `ends.won`, `ends.lost` and `ends.even` are one sentence each, and say how the matter itself came out, not what it cost.
- The matters belong to that people's country: its river or its sea, its gods, its neighbours as their `text` describes them. A matter must make sense whoever of the right kind brings it, so it never names a particular city or band.

`THINGS: Readonly<Record<string, Things>>`: for each of that people's six foes (by foe id, from its `units.ts`), what it sets against the city in each of the seven aspects. A noun phrase with its article or "their", lower case unless a name, that reads well after "against": `the toll-masters of Keshur`, `their slingers`, `the old shrine at Ubara`. They should tell the player who this neighbour is: herders have flocks and no walls, a merchant city has scales and warehouses.

### 7.2 The lines every people share

`src/data/beats.ts` exports:

```ts
export const WAY_INFO: Readonly<Record<Choice, { name: string; verb: string; text: string }>>;
export const ASPECT_LINES: Readonly<Record<AspectId, BeatLines>>;        // an ordinary beat: 5 won and 5 lost for each aspect
export const NOTHING_LINES: Readonly<Record<AspectId, readonly string[]>>; // lost with nothing to bring: 3 for each aspect, using {theirs} and {them} only
export const BARE: Readonly<Record<AspectId, string>>;                   // {mine} when the city has nothing in that aspect and won all the same
export const WAY_LINES: Readonly<Record<'awe' | 'terms', BeatLines>>;    // the decisive beat by awe or terms: 5 won and 5 lost each
export const ARMS_LINES: {
  readonly won: Readonly<Record<'crushing' | 'clear' | 'hard' | 'pyrrhic', readonly string[]>>;   // 3 each, by how dear the victory was
  readonly knelt: readonly string[];     // 3: the battle ended with their host on its knees before the city's singers
  readonly treated: readonly string[];   // 3: it ended with their host taking terms from the city's heralds
  readonly lost: readonly string[];      // 4
  readonly held: readonly string[];      // 3: neither host could break the other
};
export const ARRIVAL_LINES: Readonly<Record<MatterPlace, readonly string[]>>;   // 3 each: the neighbour arrives at that place, using {them}
export const YIELD_LINES: readonly string[];                               // 4: the city gave way without a contest
```

In `ASPECT_LINES` and `WAY_LINES` every line uses both `{mine}` and `{theirs}`; in `ARMS_LINES`, `{mine}` is "your host" and `{theirs}` is the neighbour by its name ("the hill herders"). `{mine}` and `{theirs}` arrive ready-made, so a line never puts "the" or "your" before one, never starts with one, and keeps to past tenses that do not change with the number of the thing. A line about Plenty is about food and who can outlast whom; Craft, what is made and how well; Works, what is built; Might in an ordinary beat, the wall and the watch and the look of strength, not a battle; Trade, goods and bargains; Faith, the gods and who they favour; Order, law, records and who is obeyed.

## 8. What the player sees

### The round on screen

Every job in this section builds a part of this, so every job reads it.

1. **Dawn.** The sun comes up. The hand is laid out as it is now, and above the cards one line says what the dawn brought (from `round.dawn`): the stores, knowledge, people, tribute, anything bought from the wanted list, anything mended.
2. **The day.** The city, with the top bar saying which round it is, how many crews are free, the stores and what each gains "a round", and the knowledge in hand. A **tidings card** sits on the screen all day: who comes today and over what, the things that will count, a button "Meet them", and a line for tomorrow. Nothing is timed and nothing moves on until the player says so.
3. **Tidings.** "Meet them" opens the sheet where the choice is made: the neighbour (name, kind, temper, standing), the matter's own words, what is at stake, and the three ways side by side. Each way shows its beats (the city's thing against the neighbour's, and where the city stands in it, in a word), how the whole looks, in a line, a warning when a bad day could cost a building, what a win would bring and a loss would cost, and its button. Under them, "Give way". The odds are told in words, never in numbers (the owner's rule of 2026-12-21: "we shouldn't show such detailed diagnostics, such as making your chance to win explicit"). No percentage, no count of trial battles, and no figure of the city's set against a neighbour's anywhere on screen; the words come from `src/game/odds.ts`. What is at stake (goods, favour, settlers, renown, standing) is not a chance and is still shown in figures.
4. **The telling.** Choosing a way fights the contest at once and tells it: the arrival, then each beat's sentence in turn, about a second apart, each marked won or lost with its points; then how the matter came out. Space or a click shows the rest at once. The valley shows it at the matter's place.
5. **The reckoning**, on the same sheet when the telling is done: the result and the points, what came into the stores and what there was no room for, or what was lost; favour, settlers and renown; a building damaged; how the neighbour's standing moved. "Watch the battle" if it was by arms. One line on who comes tomorrow. The one way on is the button **"To the next dawn"**.

Words on every screen are plain British English in sentence case, in the voice the game already has. Rounds are called rounds; the seven aspects keep the names the cards use.

### 8.1 The shell

`Game` loses its clock. This is its public face after R1, and the other jobs build on exactly this:

```ts
export type GameEvent =
  | CityEvent
  | { type: 'reset' }
  | { type: 'beat'; index: number; result: BeatResult; decisive: boolean; place: MatterPlace };   // the telling has reached a beat

class Game {
  city: City; readonly restored: boolean; begun: boolean;
  get heritage(): Heritage; get map(): MapDef;
  on(fn: (e: GameEvent) => void): () => void;
  frame(dt: number): void;          // once a frame, from the scene: the autosave clock and nothing else

  // The city's actions. Each returns Result, toasts a refusal, and saves on success.
  build(plot, building); upgrade(plot); demolish(plot); advanceEpoch(); barter(give, get, amount);
  research(tech); want(tech); unwant(tech); chooseMastery(tree, tier, pick);
  playCard(index, option); passHand();
  muster(unit); reinforce(company); disband(company); post(company, sector); setStance(wing, stance);

  // The round.
  openTidings(): void;              // panel 'tidings' (in the reckoning, panel 'contest')
  contend(choice: Choice): Result;  // fights it; on success fills ui.contest and opens panel 'contest'
  showBeat(index: number): void;    // called by the telling as each beat is shown: sets ui.contest.shown and emits 'beat'
  nextRound(): Result;              // the next dawn; clears ui.contest; opens the hand
  watchBattle(): void;              // the battle of today's contest, on the battlefield
  leaveBattle(): void;              // back to panel 'contest'

  // As now: openHand, dismissReport, select, openTech, openWar, toast, save, newCity,
  // openFounding, closeFounding, exportCode, importCode.
  // Gone: speed, setSpeed, time, lead, advance, march, watchAgain, cancelResearch, setPauseAtDawn.
}
```

```ts
// store.ts
panel: 'none' | 'epoch' | 'menu' | 'tech' | 'hand' | 'chronicle' | 'found' | 'war' | 'tidings' | 'contest';
/** Today's contest, once fought: what the telling and the reckoning read. */
contest: { id: number; record: ContestRecord; telling: Telling; log: BattleLog | null; shown: number } | null;
// Gone: speed, pauseAtDawn. `battle` stays, with the slimmer BattleRecord and without `again`.
```

- `shown` is how many beats the telling has reached (`record.beats.length` when it is all told).
- **Events to words.** `hand`: the hand is opened, always (an extra hand while another sheet is open is a toast, as now). `card`: always a report to read. `built`, `researched`, `mastery`, `epoch`, `starving`, `fed`, `looms`, `ended`, `legend`, `deserted` as now. `mended`: "The {name} is mended." `damaged`: "{Name} was damaged in the quarrel. A crew will mend it at dawn." (bad). `orbit`, `broke`, `grew` and `hegemony` each get a toast or, for hegemony, the banner. `dawn` and `contest` get none: the screens tell them.
- **Loading.** A city loaded in the reckoning has `ui.contest` rebuilt from `round.contest` with everything shown (the battle log by simulating `record.battle.setup` again) and opens on panel `'contest'`. A city loaded with a hand on the table opens on the hand.
- **Keys.** T discoveries, F fortune, W the host, Esc closes. Enter: in the day, the tidings; in the reckoning with the telling done, the next dawn. Space: shows the rest of the telling. The speed keys go. The battlefield's keys stay.
- `window.epoch` stays as it is: it is how the game is driven when the page is checked by hand.
- The scene still stops while a battle is watched and starts again after.

### 8.2 The round's screens

`src/game/ui/Round.tsx` exports three components, each `({ game }: { game: Game }) => ReactNode`, styled in its own `round.css`:

- **`TidingsCard`**, always on screen in the city view. In the day: "Today" with the neighbour (`them`, capitalised), the matter's name, a chip for each aspect that will count, and the button "Meet them" (`game.openTidings()`), disabled with the reason while a hand is unanswered; under it "Tomorrow" with the neighbour and matter of `round.next` and its aspects. In the reckoning: the result in a line and the button "To the next dawn".
- **`Tidings`** (panel `'tidings'`): step 3 above. The three ways come from `city.forecast(way)`; a way that cannot be chosen (`canContend`) is shown greyed with the reason. Each beat is said with `edge`, each way with `outlook` and `harm`, all from `src/game/odds.ts`; no chance is shown as a number, by arms or any other way. A neighbour's softer side is said in words only, from its `ear` (`aweWords`, `termsWords`, `softerSide`). A link "How would tomorrow go?" shows `forecast(way, 'tomorrow')` in the same layout, read-only.
- **`Contest`** (panel `'contest'`): steps 4 and 5 above, from `ui.contest`. It reveals a beat about every 1.3 seconds and calls `game.showBeat(i)` as each appears; a click or Space shows all. The reckoning appears when the telling is done, and so does the button. It cannot be closed while the city is in the reckoning: the way on is the next dawn.

The words for the ways are `WAY_INFO`; for a thing, `thingName`; the sentences are already in `ui.contest.telling`. The matter's place can be said in a word on the sheet ("At the gate").

### 8.3 The city's screens

- **`Hud.tsx`.** The clock face and the speed buttons go. In their place: "Round N", and in the reckoning "The day is done". Crews read "2 of 3 crews free". Each store's rate is what a round brings (`net * ROUND_MINUTES`), marked low when the city is starving or a round would empty it. Knowledge shows what is in hand, its cap and what a dawn brings; the wanted list is counted beside it. The menu loses the pause-at-dawn box and its keys line is brought up to date. The hover tip loses "Building NN%". Hud mounts `TidingsCard` whenever the city view is clear (panel `none` or `menu`), and `Tidings` and `Contest` for their panels, from `./Round`.
- **`SidePanel.tsx`.** No building takes time. A cost shows the goods and "one crew"; with no crew free the button is disabled and says so. The job section goes. A damaged building says "Damaged in the quarrel. A crew mends it at dawn.", and cannot be improved or pulled down until then.
- **`TechTree.tsx`.** A discovery the city can pay for now has "Discover"; one it cannot yet pay for has "Want it", which adds it to the wanted list (bought at a dawn that can afford it), and a wanted one shows its place in the list and "No longer". The bar of work in hand goes. The header shows the knowledge in hand.
- **`Fortune.tsx`, `describe.ts`.** Days become rounds in every word (`daysText`, `leftText` count rounds left from `until - round.no`). The dawn line of step 1 goes above the hand. The pause-at-dawn setting goes.
- **`parts.tsx`, `game.css`.** `Cost` loses its seconds and gains the crew. This job owns `game.css`; the others bring their own stylesheets.

### 8.4 The host and the battle

- **`War.tsx`** becomes two things behind the W key. **The host**: the companies, mustering, reinforcing, disbanding, and the order of battle with its stances, as now, less drill and rest (a company is ready the day it is raised). Soldiers do not work, so a muster says what it takes from the city's work ("16 men: 16 fewer hands at work, leaving 6"), and warns before the player musters when that would leave the city short of the workers its buildings want. **The neighbours** page says each strength and each ear in words (`compare`, `aweWords`, `termsWords`, `softerSide` from `src/game/odds.ts`): bars may give a rough picture, but no number sets the city against a neighbour. **The neighbours**: every neighbour from `city.neighbours()`. A known one shows its name and kind, a city's temper, standing, tier and how it is held, how often it has been met, won and lost, its strength in each of the seven aspects, how hard it is to move by awe and by terms, and any tribute. One still to come this epoch shows the round it arrives; later epochs' are not shown. The ladder of enemies, the omens, the march button, threats and paying off all go.
- **`Battle.tsx`** shows the battle of today's contest (`ui.battle`, set by `game.watchBattle()`). Its report keeps the verdict, the dead and wounded and the promotions, drops the spoils (the reckoning has them), and its button is "Back to the reckoning" (`game.leaveBattle()`).

### 8.5 The valley

- **Its own clock.** The scene no longer reads `game.time`, `game.speed` or `game.lead`; it calls `game.frame(dt)` and animates on real time.
- **The sun follows the round.** At a dawn it rises (a short night, then sunrise) in about three seconds; through the day it climbs slowly from morning to mid-afternoon and waits there; the contest is in late-afternoon light; the reckoning is dusk. The hour only ever moves forward.
- **Raising.** A `built` event plays the whole raising by itself with `Site.build`, lasting `min(5, 1.5 + seconds / 25)` seconds, with the builders at it; an upgrade or rebuild replaces what stood. A second raising on a site still busy finishes the first at once. Nothing is "queued" any more (the marker state goes).
- **Damage.** A damaged building smokes until it is mended; `mended` clears it with the small bounce.
- **The neighbour comes.** From the dawn until the next, a small party of the neighbour's people (four to six figures dressed apart from the townsfolk) waits at the matter's place: the gate (the halt outside it), the water (the landing), the fields (by the first field outside the wall), the square, or the road beyond the gate. On each `beat` event something shows there: gold motes for a beat won, a dark puff for one lost, twice as much for the decisive beat. At the next dawn they go. This must not disturb the visitors' camp the cards already put at the halt.
- **Weather and effects** that counted seconds count rounds (`until - round.no`), and anything that only animates runs on the scene's clock.

### 8.6 The older tests

Every test file but `round` and `contest` is ported to rounds: `run(city, seconds)` becomes `rounds(city, n)`; a test of something that no longer exists (a job's progress, the research queue's timing, drill, rest, the ladder of enemies, a host that marches by itself) is replaced by the round's own form of it where there is one, and removed where there is not. The pacing tests are restated in rounds: a scripted player enters the second epoch in 8 to 12 rounds with either people, never starves, and plays thirty rounds by each way without a refusal it did not expect; over thirty rounds, in each ten, each grade is shown on between 15% and 55% of the judged options of the hands dealt. A test that fails because the rules are wrong is reported, not bent: this job does not edit `src`.
