# R1 — the older tests, ported to rounds (hand-over)

State when I stopped: `npx tsc --noEmit | grep ^tests/` is empty, and `npx vitest run --exclude "tests/zz-*"` gives
18 files, 535 passed, 5 expected fail (`it.fails`), nothing else. Nothing in `src` or `docs` was touched. Nothing committed.

## Files

| file | before | now | ported | replaced (round form of the idea) | removed | added |
|---|---|---|---|---|---|---|
| army | 33 | 34 | 29 | 4 (drill, ladder order, rest/REPEAT_PRIZE, last-battle save) | 0 | 1 (raised in the day, not the reckoning) |
| peace | 25 (3 failing) | 26 | 22 (simulator tests, as they were) | 3 (city tests: gifts, tribute, remembered through a save) | 0 | 1 (cannot march on singers/heralds alone) |
| city | 25 | 26 | 22 | 3 (finish after build time, jobs per crew, dayAt calendar; the `hourAt` half of that one is kept) | 0 | 1 |
| techs | 33 | 33 | 28 | 5 (research timing, lined-up queue, waits for goods, drop gives back, crews' speed) | 0 | 0 |
| fortune | 21 | 22 | 19 | 2 (first hand at FIRST_HAND_AT, trouble on the first morning) | 0 | 1 (refused once the day is done) |
| heritage | 10 | 10 | 10 | 0 | 0 | 0 |
| economy | 35 | 47 | 25 | 4 (half-hour/hour learning, grades by thirds of the hour) | 6 (3 per heritage: build-it-all-in-an-hour, twenty-minutes-does-not-exhaust, never-idle-six-minutes) | 18 (thirty rounds by each way, 6 per heritage; fortune: 2 more tens and the split-out 'enters in 8–12' per heritage) |

`battle`, `buildings`, `cards`, `kit`, `layout`, `map`, `rng`, `works`, `warkit` compile and pass. One edit: in `battle.test.ts`,
'no order wins or loses every time against a plain advance' now has the 60 s timeout the other slow tests there have
(it takes 5.3–5.7 s here against the 5 s default; its assertions are untouched). If `sim.ts` has got slower, that is why.

## `tests/helpers.ts` (additions only)
`pass`, `edit`, `calm`, `meet`, `contendBy`, `scriptedPlayer(h, seed, {way, most, hands, stopAtEpoch})` returning
`PaceRun {city, entered, starved, won, fought, fellBack, refusals, grades, seen, struck, records, events}`.
It is a copy of the player in `round.test.ts` (that file is not mine to edit, so it keeps its own), plus a play-on mode
(`stopAtEpoch: false`) and a hand-playing mode (`hands: 'play'`) for the fortune tests.

## `it.fails` (5 per run: 1 + 2 + 2), all holding the brief's section 8.6, and what they show today
Pacing figures, `scriptedPlayer`, seeds 1–10, by terms: Two Rivers enters round 11,11,10,10,10,11,10,11,9,11 (median 11);
Aegean 11,11,11,11,11,11,12,11,11,12 (median 11). All within 8–12, none starved, both 8 discoveries on entering.

1. **8.6 (a), with the hands played.** `fortune in play in the Land of Two Rivers > and enters the second epoch in eight to twelve rounds`:
   with hands played (`hands: 'play'`, seeds 1–6) Two Rivers enters at 9,9,**13**,11,11,11 (seed 3 passes its hands in round 10).
   Aegean: 11,10,10,9,11,9, fine. Possibly the player's choice of cards, not the rules.
2. **8.6 (c), rounds 1–10, both peoples.** Judged options shown, poor/fair/good, summed over seeds 1–6:
   Two Rivers 114/71/18 (56% 35% 9%), Aegean 83/101/16 (42% 51% 8%). Too few good ones (and for Two Rivers too many poor).
3. **8.6 (c), rounds 21–30, both peoples.** Two Rivers 18/101/60 (10% 56% 34%), Aegean 13/88/56 (8% 56% 36%).
   Too few poor ones, and fair is over 55%.
   Rounds 11–20 hold (Two Rivers 64/82/44 = 34% 43% 23%; Aegean 47/70/48 = 28% 42% 29%). The grade climbs with the
   city faster than `MARK_RISE` lifts the marks, once time is counted in rounds. The skew is the same whether the player
   contends by terms or by awe. These are the figures to tune against. When they hold, the `it.fails` will report
   'expected to fail but passed': that is the cue to turn them into plain `it`s (the list is `tens` in `economy.test.ts`).

## Other things seen (no test is bent for any of them)
- **Arms, as the pace player plays it, stalls the second epoch.** It musters up to three spear companies. Two Rivers then
  enters at round 21 or 12 (seeds 1, 2) and in 2 of 6 seeds never within 30 rounds; the Aegean never does (needs the great hall;
  soldiers 22 of 43 people). Only the terms player is held to 8–12 (a). Nothing breaks: thirty rounds by arms are played
  with no refusal, 27 of them fought and 3 met by terms because there were no soldiers yet.
- **Aegean by awe, seed 7, enters at round 13** (all other awe/yield/terms seeds: 9–12).
- **No first-epoch discovery costs more knowledge than a new city brings in one round** (37.8 knowledge a round against
  at most 34 for Work Gangs), so any wanted list of a few is bought in one or two dawns. The old 'takes as long as the
  knowledge takes' test could not be kept, and the new one has to use five discoveries to show a dawn buying only some.
- **A hand that lapses at the dawn** is counted from the new round (due = new round + `LOOM_DAYS`: 4 from round 1), while a hand
  passed in the day is counted from the round it was dealt in (3). Brief 3 step 6 reads that way ('the old turnFortune with day = no'),
  and a lapse cannot happen in play (the contest is refused while a hand lies on the table), so I assert what the code does and say so.
- `ContestRecord.how` is how a win is reckoned (null unless won); the way chosen is `choice`.
- A lost contest by arms can leave `how: null` with `battle` set, as expected.
