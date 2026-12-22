# R1 wave 2 (Shell): hand-over for the screens and the valley

Written by the Shell chat. The brief (`docs/briefs/R1-the-round.md`, 8.1) is still the rule; this is the face as built, and where the code chose something the brief left open.

## State

- `src/game/game.ts`, `store.ts`, `main.tsx` type-check clean. Every other `src/game` error is a name 8.1 says is gone (`advance`, `speed`, `setSpeed`, `lead`, `time`, `Speed`, `pauseAtDawn`, `setPauseAtDawn`, `cancelResearch`, `watchAgain`, `march`, `BattleShow.again`).
- Run headless (a scratch vitest outside the repo): found, pass the hand, build, twelve rounds by every way including arms, watch and leave the battle, reload in the reckoning each round, next dawn. All as below.

## Game

```ts
export type GameEvent =
  | CityEvent
  | { type: 'reset' }
  | { type: 'beat'; index: number; result: BeatResult; decisive: boolean; place: MatterPlace };

class Game {
  city: City; readonly restored: boolean; begun: boolean;
  get heritage(): Heritage; get map(): MapDef;
  on(fn: (e: GameEvent) => void): () => void;
  frame(dt: number): void;                       // autosave every 20 s of real time; nothing else

  build(plot: string, building: BuildingId): Result;
  upgrade(plot: string): Result;
  demolish(plot: string): Result;
  advanceEpoch(): Result;
  barter(give: ResourceId, get: ResourceId, amount: number): Result;
  research(tech: TechId): Result;
  want(tech: TechId): Result;
  unwant(tech: TechId): Result;
  chooseMastery(tree: TreeId, tier: number, pick: 0 | 1): Result;
  playCard(index: number, option: number): Result;
  passHand(): Result;
  muster(unit: UnitId): Result;
  reinforce(company: number): Result;
  disband(company: number): Result;
  post(company: number, sector: Sector): Result;
  setStance(wing: Wing, stance: Stance): Result;

  openTidings(): void;
  contend(choice: Choice): Result;
  showBeat(index: number): void;
  nextRound(): Result;
  watchBattle(): void;
  leaveBattle(): void;

  openHand(): void; dismissReport(): void; select(plot: string | null): void;
  openTech(tech?: TechId | null): void; openWar(): void;
  toast(text: string, tone?: 'good' | 'bad' | 'plain'): void;
  save(): boolean; newCity(heritage?: HeritageId): void;
  openFounding(): void; closeFounding(): void;
  exportCode(): string; importCode(text: string): Result;
}
```

## UiState

`tick, selected, hover, panel, tech, toasts, reports, banner, fps, battle, contest`.

- `panel`: `'none' | 'epoch' | 'menu' | 'tech' | 'hand' | 'chronicle' | 'found' | 'war' | 'tidings' | 'contest'`.
- `contest: ContestShow | null`, `ContestShow = { id; record: ContestRecord; telling: Telling; log: BattleLog | null; shown: number }` (exported from `store.ts`).
- `battle: BattleShow | null`, `BattleShow = { id; log: BattleLog; record: BattleRecord }` (no `again`).
- Gone: `speed`, `pauseAtDawn`. `Report` is unchanged; its `day` is the round.

## What each chat should know

**The round's screens (8.2)**
- Panel `'contest'` is only ever open with `ui.contest` set.
- `ui.contest.shown` is the source of truth for how far the telling has got. Space is bound in `main.tsx`: it calls `showBeat(i)` for every beat not yet shown. So `Contest` should reveal from `shown` (not its own counter), call `showBeat(shown)` on its ~1.3 s timer, handle the click itself, and **not** bind Space on window.
- `showBeat(i)` acts only the first time a beat is reached (`i >= shown`): calling it again does nothing, so StrictMode's double effects are harmless.
- The telling is done when `shown >= record.beats.length`. Giving way has no beats, so it is done at once.
- "Watch the battle" only when `ui.contest.log` is not null (a battle reloaded from a save is simulated again; if that ever fails, `log` is null).
- In the reckoning with no record (a damaged save), the city opens on panel `'none'` with no `ui.contest`, and `openTidings()` does nothing: the TidingsCard's "To the next dawn" is the way on.
- Enter: in the day it calls `openTidings()`; in the reckoning, once the telling is done, `nextRound()`. A focused button gets Enter itself (the shell skips it), so the screens' buttons do not fire twice.

**The city's screens (8.3)**
- Hand: a dawn's hand always opens. An extra hand earned in the day opens only if the hand panel is already up; otherwise it is a toast. Struck cards are always a report (`panel 'hand'`).
- New words: `mended` "The reed house is mended."; `damaged` "The reed house was damaged in the quarrel. A crew will mend it at dawn." (the level's name, cut at any comma, after "The"); `looms` now says "It comes at the dawn of round N."; `orbit` "Keshur has come into your orbit, bound by treaty." (HOLD_NAME); `broke` "... has broken away from your orbit."; `grew` "... has grown stronger."; `hegemony` a banner "Hegemony / Every city of the region is in your orbit.".
- Esc, and T/F/W when they close their own sheet, go back to `'contest'` in the reckoning (if `ui.contest` is set), else to `'none'`.

**The host and the battle (8.4)**
- `watchBattle()` sets `ui.battle` from `ui.contest` and panel `'none'`. `leaveBattle()` sets panel back to `'contest'`. On the battlefield the keys are as before; Esc or Enter at the report calls `leaveBattle()`.

**The valley (8.5)**
- Call `game.frame(dt)` once a frame; nothing else on `Game` is clocked.
- Event order through a contest: `contest` at once; then one `beat` per beat as the telling reaches it; then, only when the last beat is reached, whatever the contest set going (`damaged`, `orbit`, `broke`, `hegemony`), in the order the rules pushed them. So smoke from `damaged` comes after the last beat, not before the telling. These held events are also flushed by `nextRound()` if the telling was never finished.
- A reload in the reckoning emits no `beat` events (the contest is shown all told); read the state.
- `nextRound()` emits `dawn` first, then everything the dawn brought.
