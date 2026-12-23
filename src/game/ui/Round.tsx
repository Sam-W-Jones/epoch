import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react';
import { useStore } from 'zustand';
import type { City, NeighbourView } from '../../core/city';
import { SWEEP, thingName, type Beat, type BeatResult, type ContestRecord, type Forecast } from '../../core/contest';
import { ENEMY_AT, RESPECT_AT, themOf, valuesOf } from '../../core/region';
import type { Choice, Meeting } from '../../core/round';
import { WAY_INFO } from '../../data/beats';
import { ASPECT_INFO, type AspectId } from '../../data/cards';
import type { Heritage } from '../../data/heritage';
import type { MatterDef, MatterPlace } from '../../data/matters';
import { RESOURCES, type Bundle } from '../../data/resources';
import { HOLD_NAME, TEMPERS, TIER_NAME, WAYS, type Way } from '../../data/rivals';
import type { Game } from '../game';
import { aweWords, edge, harm, outlook, softer, softerSide, termsWords, type Said } from '../odds';
import { ui, type ContestShow } from '../store';
import { ICON } from './icons';
import './round.css';

/**
 * The round on screen: the tidings card that sits over the city all day, the
 * sheet where the way is chosen, and the sheet that tells the contest and shows
 * the reckoning. Everything here reads the city and `ui.contest`; the only
 * things it does are the game's own actions.
 *
 * The owner's rule: no chance is ever shown as a number here. The odds are read
 * in words (`../odds`); only what is at stake (goods, settlers, standing, the
 * cost of giving way) is in figures.
 */

/** How long each beat of the telling is held before the next is shown. */
const BEAT_MS = 1300;

// ------------------------------------------------------------------- words

const PLACE: Readonly<Record<MatterPlace, string>> = {
  gate: 'At the gate',
  water: 'By the water',
  fields: 'In the fields',
  plaza: 'In the square',
  road: 'On the road',
};

const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
const whole = (n: number): string => Math.round(n).toLocaleString('en-GB');
const signed = (n: number): string => (n >= 0 ? `+${Math.round(n)}` : `−${Math.round(-n)}`);
/** A figure that may be below nought, with a proper minus. */
const minus = (n: number): string => (n < 0 ? `−${Math.round(-n)}` : String(Math.round(n)));
const plural = (n: number, one: string, many: string): string => (n === 1 ? one : many);
const listOf = (bits: readonly string[]): string => (bits.length < 2 ? (bits[0] ?? '') : `${bits.slice(0, -1).join(', ')} and ${bits[bits.length - 1]}`);
const has = (b: Bundle): boolean => RESOURCES.some((r) => (b[r] ?? 0) > 0);

/** A matter's text with the neighbour put in, and each sentence opening with a capital. */
function said(text: string, them: string): string {
  return text.split('{them}').join(them).replace(/(^|[.!?]\s+)([a-z])/g, (_m, lead: string, c: string) => lead + c.toUpperCase());
}

// ------------------------------------------------------------------- reading the city

interface Meet {
  meeting: Meeting;
  n: NeighbourView;
  matter: MatterDef | null;
}

/** Whom the city meets today or tomorrow, and over what. */
function meetOf(city: City, when: 'today' | 'tomorrow'): Meet | null {
  const r = city.state.round, meeting = when === 'today' ? r.meets : r.next;
  const n = city.neighbour(meeting.foe);
  return n ? { meeting, n, matter: city.heritage.matters[meeting.matter] ?? null } : null;
}

type FBeat = Forecast['beats'][number];

/** A forecast, or null if the rules could not make one: the screen then says so and carries on. */
function foresee(city: City, way: Choice, when: 'today' | 'tomorrow'): Forecast | null {
  try {
    return city.forecast(way, when);
  } catch {
    return null;
  }
}

/** Do two lists of the ordinary tests read the same? They do for every way, so they are then shown once. */
function sameTests(a: readonly FBeat[], b: readonly FBeat[]): boolean {
  return a.length === b.length && a.every((x, i) => {
    const y = b[i] as FBeat;
    return x.aspect === y.aspect && x.chance === y.chance && x.mine === y.mine && x.theirs === y.theirs && JSON.stringify(x.thing) === JSON.stringify(y.thing);
  });
}

/** What would be wasted of a win, because the stores could not hold it. */
function roomNote(city: City, h: Heritage, spoils: Bundle): string | null {
  const caps = city.economy.caps, have = city.state.resources, bits: string[] = [];
  for (const r of RESOURCES) {
    const gain = spoils[r] ?? 0;
    if (gain <= 0) continue;
    const room = Math.max(0, Math.floor(caps[r] - have[r]));
    if (gain > room) bits.push(`${whole(gain - room)} ${h.resources[r].name.toLowerCase()}`);
  }
  return bits.length > 0 ? `The stores are too full to hold ${listOf(bits)}.` : null;
}

type Tone = 'good' | 'bad' | 'plain';

/** How a contest came out, in a line. */
function resultLine(h: Heritage, rec: ContestRecord): { text: string; tone: Tone } {
  const them = themOf(h, rec.foe), score = `${rec.points[0]} to ${rec.points[1]}`;
  switch (rec.result) {
    case 'won':
      return { text: rec.sweep ? `A clean sweep over ${them}, ${score}` : `Won against ${them}, ${score}`, tone: 'good' };
    case 'lost':
      return { text: rec.rout ? `Routed by ${them}, ${score}` : `Lost to ${them}, ${score}`, tone: 'bad' };
    case 'even':
      return { text: `Level with ${them}, ${score}`, tone: 'plain' };
    default:
      return { text: `The city gave way to ${them}`, tone: 'plain' };
  }
}

// ------------------------------------------------------------------- small parts

const WAY_ICON: Readonly<Record<Way, ReactNode>> = {
  arms: (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
      <path d="M8 1.300 13.700 3.400v4.300c0 3.100-2.300 5.300-5.700 6.900C4.600 13 2.300 10.800 2.300 7.700V3.400Z" fill="currentColor" />
    </svg>
  ),
  awe: ICON.favour,
  terms: ICON.knowledge,
};

/** Goods as chips, with their names. `sign` marks what came in and what went out. */
function Chips({ bundle, h, sign, spilt }: { bundle: Bundle; h: Heritage; sign: '+' | '−' | ''; spilt?: boolean }): ReactNode {
  const goods = RESOURCES.filter((r) => (bundle[r] ?? 0) > 0);
  if (goods.length === 0) return null;
  return (
    <span className="rd-chips">
      {goods.map((r) => (
        <span key={r} className={`rd-chip res-${r}${sign === '+' ? ' plus' : sign === '−' ? ' minus' : ''}${spilt ? ' spilt' : ''}`}>
          {ICON[r]}
          <b>
            {sign}
            {whole(bundle[r] ?? 0)}
          </b>
          <span>{h.resources[r].name.toLowerCase()}</span>
        </span>
      ))}
    </span>
  );
}

/** The things a matter turns on, by the names the cards use. */
function Aspects({ list }: { list: readonly AspectId[] }): ReactNode {
  return (
    <span className="rd-aspects">
      {list.map((a) => (
        <span key={a} className="rd-aspect" title={ASPECT_INFO[a].blurb}>
          {ASPECT_INFO[a].name}
        </span>
      ))}
    </span>
  );
}

const meterAt = (v: number): string => `${(Math.max(-100, Math.min(100, v)) + 100) / 2}%`;

/**
 * A neighbour's standing from enemy to friend. With two figures it shows the
 * move between them: the ring is where it was, the dot where it is.
 */
function Meter({ before, after }: { before: number; after: number }): ReactNode {
  const moved = Math.round(before) !== Math.round(after);
  const tone = !moved ? 'still' : after > before ? 'rose' : 'fell';
  const lo = Math.min(before, after), hi = Math.max(before, after);
  return (
    <div className={`rd-meter ${tone}`} aria-hidden="true">
      <div className="rd-track">
        <u style={{ left: meterAt(ENEMY_AT) }} />
        <u style={{ left: meterAt(RESPECT_AT) }} />
        {moved && <span className="run" style={{ left: meterAt(lo), width: `${(Math.min(100, hi) - Math.max(-100, lo)) / 2}%` }} />}
        {moved && <b className="dot from" style={{ left: meterAt(before) }} />}
        <b className="dot to" style={{ left: meterAt(after) }} />
      </div>
      <div className="rd-zones">
        <span style={{ left: meterAt((-100 + ENEMY_AT) / 2) }}>{TIER_NAME.enemy}</span>
        <span style={{ left: meterAt((ENEMY_AT + RESPECT_AT) / 2) }}>{TIER_NAME.rival}</span>
        <span style={{ left: meterAt((RESPECT_AT + 100) / 2) }}>{TIER_NAME.respectful}</span>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------- the tidings card

/**
 * Over the city, all day: who comes today and over what, and tomorrow's. In
 * the reckoning it says how the day went and offers the next dawn.
 */
export function TidingsCard({ game }: { game: Game }): ReactNode {
  useStore(ui, (s) => s.tick);
  // The side panel and the menu take the right-hand edge: the card stands aside.
  const aside = useStore(ui, (s) => (s.selected !== null && s.panel === 'none') || s.panel === 'menu');
  const told = useStore(ui, (s) => s.contest !== null);
  // A telling that has been left part-way: its result is not to be known yet.
  const unfinished = useStore(ui, (s) => s.contest !== null && s.contest.shown < s.contest.record.beats.length);
  const city = game.city, h = game.heritage, r = city.state.round;
  const tomorrow = meetOf(city, 'tomorrow');
  const shifted = aside ? ' shifted' : '';
  const then = tomorrow && (
    <div className="rd-then">
      <small className="rd-eyebrow">Tomorrow</small>
      <p className="rd-then-who">
        <b>{capital(tomorrow.n.them)}</b>
        {tomorrow.matter && <span>{tomorrow.matter.name}</span>}
      </p>
      {tomorrow.matter && <Aspects list={tomorrow.matter.aspects} />}
    </div>
  );

  if (r.phase === 'day') {
    const today = meetOf(city, 'today');
    const can = city.canContend('yield');
    return (
      <aside className={`rd-card day${shifted}`} aria-label="Today's tidings">
        <small className="rd-eyebrow">Today · round {r.no}</small>
        <h3>{today ? capital(today.n.them) : 'No one'}</h3>
        {today?.matter && <p className="rd-over">{today.matter.name}</p>}
        {today?.matter && <Aspects list={today.matter.aspects} />}
        <button className="primary" disabled={!can.ok} onClick={() => game.openTidings()} title={can.ok ? undefined : can.reason}>
          Meet them
        </button>
        {!can.ok && (
          <p className="rd-reason">
            {can.reason}
            <button className="quiet" onClick={() => game.openHand()}>
              Go to the hand
            </button>
          </p>
        )}
        {then}
      </aside>
    );
  }

  if (unfinished) {
    return (
      <aside className={`rd-card done plain${shifted}`} aria-label="The contest is being told">
        <small className="rd-eyebrow">Today · round {r.no}</small>
        <h3 className="rd-result">The contest is still being told.</h3>
        <button className="primary" onClick={() => game.openTidings()}>
          Read on
        </button>
      </aside>
    );
  }

  const rec = r.contest;
  const line: { text: string; tone: Tone } = rec ? resultLine(h, rec) : { text: 'The day is done.', tone: 'plain' };
  return (
    <aside className={`rd-card done ${line.tone}${shifted}`} aria-label="The day is done">
      <small className="rd-eyebrow">The day is done · round {r.no}</small>
      <h3 className="rd-result">{line.text}</h3>
      <button className="primary" onClick={() => game.nextRound()}>
        To the next dawn
      </button>
      {told && (
        <button className="quiet rd-again" onClick={() => game.openTidings()}>
          Back to the reckoning
        </button>
      )}
      {then}
    </aside>
  );
}

// ------------------------------------------------------------------- the tidings sheet

/** The neighbour: who it is, how it stands with the city, and where it can be moved. */
function Who({ n, h, when, round }: { n: NeighbourView; h: Heritage; when: 'today' | 'tomorrow'; round: number }): ReactNode {
  const st = n.state, temper = n.rival ? TEMPERS[n.rival.temper] : null;
  const strong = valuesOf(h, n.id).map((a) => ASPECT_INFO[a].name);
  const side = softer(n.ear);
  // A give-way is counted as lost, so what is left of the meetings was level.
  const even = n.tally.met - n.tally.won - n.tally.lost;
  return (
    <section className="rd-who">
      <small className="rd-eyebrow">
        {when === 'today' ? 'Today' : 'Tomorrow'} · round {round}
      </small>
      <h2>{capital(n.them)}</h2>
      <div className="rd-tags">
        <span className="rd-tag">{n.kind === 'city' ? 'A city' : 'A band with no city'}</span>
        {temper && (
          <span className="rd-tag" title={temper.text}>
            {temper.name}
          </span>
        )}
        {n.tier && <span className={`rd-tag tier-${n.tier}`}>{TIER_NAME[n.tier]}</span>}
      </div>
      <p className="rd-lede">{n.rival ? n.rival.text : n.foe.text}</p>
      {temper && <p className="rd-note">{temper.text}</p>}
      {st && (
        <div className="rd-regard">
          <div className="rd-regard-head">
            <small className="rd-eyebrow">Standing toward your city</small>
            <b>
              {minus(st.standing)}
              {st.hold ? ` · ${HOLD_NAME[st.hold]}` : ''}
            </b>
          </div>
          <Meter before={st.standing} after={st.standing} />
        </div>
      )}
      <p className="rd-note">
        Strongest in {listOf(strong)}.{' '}
        {n.tally.met === 0 ? `Your city has not met ${n.them} before.` : `Met ${n.tally.met} ${plural(n.tally.met, 'time', 'times')}: ${n.tally.won} won, ${n.tally.lost} lost${even > 0 ? `, ${even} even` : ''}.`}
      </p>
      <div className="rd-ear">
        <small className="rd-eyebrow">How hard it is to move</small>
        <div className={`rd-ear-row${side === 'awe' ? ' soft' : ''}`}>
          <span>{WAY_INFO.awe.name}</span>
          <b>{aweWords(n.ear.awe)}</b>
        </div>
        <div className={`rd-ear-row${side === 'terms' ? ' soft' : ''}`}>
          <span>{WAY_INFO.terms.name}</span>
          <b>{termsWords(n.ear.terms)}</b>
        </div>
        <p className="rd-ear-says">{softerSide(n.ear)}</p>
      </div>
    </section>
  );
}

/** The matter, in its own words, on parchment. */
function Story({ matter, n, h }: { matter: MatterDef | null; n: NeighbourView; h: Heritage }): ReactNode {
  if (!matter) {
    return (
      <section className="rd-story">
        <h3>A quarrel</h3>
        <p>{capital(n.them)} came, and there is no more to be said of it.</p>
      </section>
    );
  }
  const goods = RESOURCES.filter((r) => (matter.stake[r] ?? 0) > 0);
  return (
    <section className="rd-story">
      <small className="rd-eyebrow">{PLACE[matter.place]}</small>
      <h3>{matter.name}</h3>
      <p>{said(matter.text, n.them)}</p>
      <div className="rd-story-foot">
        <div>
          <small className="rd-eyebrow">What is at stake</small>
          <span className="rd-chips">
            {goods.map((r) => (
              <span key={r} className={`rd-chip res-${r} ink`}>
                {ICON[r]}
                <span>{h.resources[r].name}</span>
              </span>
            ))}
          </span>
        </div>
        <div>
          <small className="rd-eyebrow">What will count</small>
          <Aspects list={matter.aspects} />
        </div>
      </div>
    </section>
  );
}

/** Your thing and theirs, by name: the figures each brings are not shown. */
function Versus({ beat, n, h }: { beat: FBeat; n: NeighbourView; h: Heritage }): ReactNode {
  const host = beat.thing.kind === 'host';
  const mine = capital(thingName(h, beat.thing, beat.aspect));
  const theirs = host ? 'their host' : (h.things[n.id]?.[beat.aspect] ?? `their ${ASPECT_INFO[beat.aspect].name.toLowerCase()}`);
  return (
    <p className="rd-vs">
      <span className="rd-side mine">
        <b>{mine}</b>
      </span>
      <i>against</i>
      <span className="rd-side theirs">
        <b>{theirs}</b>
      </span>
    </p>
  );
}

/** Where the city stands in a test, in a word coloured by how it looks. */
function Edge({ said }: { said: Said }): ReactNode {
  return (
    <p className={`rd-edge ${said.tone}`}>
      <i aria-hidden="true" />
      <b>{said.text}</b>
    </p>
  );
}

function TestRow({ beat, n, h }: { beat: FBeat; n: NeighbourView; h: Heritage }): ReactNode {
  return (
    <div className="rd-test">
      <div className="rd-test-aspect">
        <b title={ASPECT_INFO[beat.aspect].blurb}>{ASPECT_INFO[beat.aspect].name}</b>
        <small>counts {beat.weight}</small>
      </div>
      <Versus beat={beat} n={n} h={h} />
      <Edge said={edge(beat.chance, beat.held)} />
    </div>
  );
}

/** The tests every way shares, shown once above the ways. */
function Tests({ beats, n, h }: { beats: readonly FBeat[]; n: NeighbourView; h: Heritage }): ReactNode {
  const weight = beats.reduce((sum, b) => sum + b.weight, 0);
  return (
    <section className="rd-tests">
      <header>
        <small className="rd-eyebrow">What will be tried</small>
        <p>Each is won or lost on the day. The further ahead your city stands in a thing, the likelier it is to win it.</p>
      </header>
      {beats.map((b, i) => (
        <TestRow key={i} beat={b} n={n} h={h} />
      ))}
      <p className="rd-foot-note">
        The way you choose adds one more test, below. It counts for {weight}, as much as all of these together, and whoever takes it cannot lose.
      </p>
    </section>
  );
}

/** How the whole contest looks by this way, in one line, and the warning if a bad day could cost a building. */
function Outlook({ f, round }: { f: Forecast; round: number }): ReactNode {
  const said = outlook(f), warn = harm(f, round);
  return (
    <div className={`rd-outlook ${said.tone}`}>
      <small className="rd-eyebrow">How it looks</small>
      <p className="rd-outlook-line">{said.text}</p>
      {warn && <p className="rd-outlook-harm">{warn}</p>}
    </div>
  );
}

/** What a win would bring and a loss would cost. */
function Stakes({ f, n, h, city }: { f: Forecast; n: NeighbourView; h: Heritage; city: City }): ReactNode {
  const { won, lost } = f;
  const spill = roomNote(city, h, won.spoils);
  const nothingWon = !has(won.spoils) && won.settlers === 0;
  return (
    <div className="rd-stakes">
      <div className="rd-gain">
        <small className="rd-eyebrow">A win brings</small>
        <div className="rd-stake-chips">
          <Chips bundle={won.spoils} h={h} sign="+" />
          {won.settlers > 0 && (
            <span className="rd-chip people plus">
              {ICON.people}
              <b>+{won.settlers}</b>
              <span>{plural(won.settlers, 'settler', 'settlers')}</span>
            </span>
          )}
        </div>
        {nothingWon && <p>Little but goodwill.</p>}
        {won.standing !== null && (
          <p className="rd-delta">
            Standing with {n.them} {signed(won.standing)}
            {won.orbit ? `, bringing ${n.them} into your orbit` : ''}.
          </p>
        )}
        {f.sweep > 0 && <p>A clean sweep brings {Math.round((SWEEP - 1) * 100)}% more.</p>}
        {spill && <p className="warn">{spill}</p>}
      </div>
      <div className="rd-cost">
        <small className="rd-eyebrow">A loss costs</small>
        <div className="rd-stake-chips">
          <Chips bundle={lost.losses} h={h} sign="−" />
        </div>
        {!has(lost.losses) && <p>Nothing: there is too little in the stores to take.</p>}
        {lost.standing !== null && (
          <p className="rd-delta bad">
            Standing with {n.them} {signed(lost.standing)}.
          </p>
        )}
      </div>
    </div>
  );
}

interface WayProps {
  way: Way;
  f: Forecast | null;
  can: { ok: true } | { ok: false; reason: string };
  readOnly: boolean;
  alike: boolean;
  hand: boolean;
  soft: 'awe' | 'terms' | null;
  n: NeighbourView;
  h: Heritage;
  city: City;
  game: Game;
  round: number;
}

/** One way of meeting the neighbour: every way is laid out alike. */
function WayCard({ way, f, can, readOnly, alike, hand, soft, n, h, city, game, round }: WayProps): ReactNode {
  const info = WAY_INFO[way];
  const off = !readOnly && !can.ok;
  const decisive = f ? f.beats.filter((b) => b.decisive) : [];
  const extra = f && !alike ? f.beats.filter((b) => !b.decisive) : [];
  return (
    <article className={`rd-way way-${way}${off ? ' off' : ''}`}>
      <header className="rd-way-head">
        <i className="rd-way-icon">{WAY_ICON[way]}</i>
        <h3>{info.name}</h3>
        {soft === way && (
          <span className="rd-soft" title={`This way moves ${n.them} more easily than the other.`}>
            Its softer side
          </span>
        )}
      </header>
      <p className="rd-way-text">{info.text}</p>
      {!f && <p className="rd-reason">The odds of this cannot be read just now.</p>}
      {f && (
        <>
          {extra.map((b, i) => (
            <TestRow key={i} beat={b} n={n} h={h} />
          ))}
          {decisive.map((b, i) => (
            <div key={i} className="rd-decide">
              <small className="rd-eyebrow">The deciding test · counts {b.weight}</small>
              <Versus beat={b} n={n} h={h} />
              <Edge said={edge(b.chance, way === 'arms' ? b.held : 0)} />
              {way !== 'arms' && <p className="rd-earword">{way === 'awe' ? aweWords(n.ear.awe) : termsWords(n.ear.terms)}</p>}
            </div>
          ))}
          <Outlook f={f} round={round} />
          <Stakes f={f} n={n} h={h} city={city} />
        </>
      )}
      {!readOnly && (
        <div className="rd-act">
          {!can.ok && !hand && <p className="rd-reason">{can.reason}</p>}
          <button className="primary" disabled={!can.ok} onClick={() => game.contend(way)} title={can.ok ? undefined : can.reason}>
            {info.verb}
          </button>
        </div>
      )}
    </article>
  );
}

/** Giving way, under the three: the cost of not trying. */
function YieldCard({ f, n, h, can, readOnly, hand, game }: { f: Forecast | null; n: NeighbourView; h: Heritage; can: { ok: true } | { ok: false; reason: string }; readOnly: boolean; hand: boolean; game: Game }): ReactNode {
  const info = WAY_INFO.yield;
  return (
    <section className="rd-yield">
      <div className="rd-yield-text">
        <h3>{info.name}</h3>
        <p>{info.text}</p>
      </div>
      <div className="rd-yield-cost">
        <small className="rd-eyebrow">It costs</small>
        {f ? (
          <>
            <div className="rd-stake-chips">
              <Chips bundle={f.lost.losses} h={h} sign="−" />
            </div>
            {!has(f.lost.losses) && <p>Nothing: there is too little in the stores to take.</p>}
            {f.lost.standing !== null && (
              <p className="rd-delta bad">
                Standing with {n.them} {signed(f.lost.standing)}.
              </p>
            )}
            <p>No test is tried and no building is damaged.</p>
          </>
        ) : (
          <p>It cannot be reckoned just now.</p>
        )}
      </div>
      {!readOnly && (
        <div className="rd-yield-act">
          {!can.ok && !hand && <p className="rd-reason">{can.reason}</p>}
          <button disabled={!can.ok} onClick={() => game.contend('yield')} title={can.ok ? undefined : can.reason}>
            {info.verb}
          </button>
        </div>
      )}
    </section>
  );
}

/** Where the way is chosen: the neighbour, the matter, and the three ways side by side. */
export function Tidings({ game }: { game: Game }): ReactNode {
  useStore(ui, (s) => s.tick);
  const [later, setLater] = useState(false);
  // A double-click on "Meet them" lands its second click on the backdrop: for a moment after opening, the backdrop does not close the sheet.
  const openedAt = useRef(Date.now());
  const city = game.city, h = game.heritage;
  const when = later ? 'tomorrow' : 'today';
  const meet = meetOf(city, when);
  const close = (): void => ui.setState({ panel: 'none' });
  if (!meet) {
    return (
      <section className="rd-tidings" role="dialog" aria-label="Tidings">
        <div className="rd-scroll">
          <p className="rd-later">No one has come to the city today.</p>
        </div>
        <button className="close" onClick={close} aria-label="Close">
          ×
        </button>
      </section>
    );
  }
  const { n, matter } = meet;
  const round = city.state.round.no + (later ? 1 : 0);
  const ways = WAYS.map((way) => ({ way, f: foresee(city, way, when), can: city.canContend(way) }));
  const give = foresee(city, 'yield', when), giveCan = city.canContend('yield');
  const hand = !later && !!city.state.fortune.hand;
  const lead = ways.find((w) => w.f)?.f ?? null;
  const shared = lead ? lead.beats.filter((b) => !b.decisive) : [];
  const alike = ways.every((w) => !w.f || sameTests(w.f.beats.filter((b) => !b.decisive), shared));
  const soft = softer(n.ear);

  return (
    <section className="rd-tidings" role="dialog" aria-label={later ? "Tomorrow's tidings" : "Today's tidings"}>
      <div
        key={when}
        className="rd-scroll"
        onClick={(e) => {
          if (e.target === e.currentTarget && e.detail < 2 && Date.now() - openedAt.current > 400) close();
        }}
      >
        <div className="rd-top">
          <Who n={n} h={h} when={when} round={round} />
          <Story matter={matter} n={n} h={h} />
        </div>
        {later && <p className="rd-later">This is tomorrow&rsquo;s quarrel, read against the city as it stands now. Nothing can be chosen until tomorrow dawns.</p>}
        {hand && (
          <p className="rd-later rd-asking">
            {giveCan.ok ? '' : giveCan.reason}{' '}
            <button onClick={() => game.openHand()}>Go to the hand</button>
          </p>
        )}
        {alike && lead && <Tests beats={shared} n={n} h={h} />}
        <div className="rd-ways">
          {ways.map(({ way, f, can }) => (
            <WayCard key={way} way={way} f={f} can={can} readOnly={later} alike={alike} hand={hand} soft={soft} n={n} h={h} city={city} game={game} round={round} />
          ))}
        </div>
        <YieldCard f={give} n={n} h={h} can={giveCan} readOnly={later} hand={hand} game={game} />
        <div className="rd-links">
          <button className="quiet" onClick={() => setLater(!later)}>
            {later ? 'Back to today' : 'How would tomorrow go?'}
          </button>
        </div>
      </div>
      <button className="close" onClick={close} aria-label="Close">
        ×
      </button>
    </section>
  );
}

// ------------------------------------------------------------------- the contest sheet

const STAMP: Readonly<Record<BeatResult, { word: string; mark: string }>> = {
  won: { word: 'Won', mark: '✓' },
  lost: { word: 'Lost', mark: '✕' },
  held: { word: 'Held', mark: '=' },
};

/** One beat of the telling: its sentence, who took it, and what it was worth. */
function BeatStrip({ beat: b, line, choice, them, fresh, innerRef }: { beat: Beat; line: string; choice: Choice; them: string; fresh: boolean; innerRef?: Ref<HTMLLIElement> }): ReactNode {
  const stamp = STAMP[b.result];
  const label = b.decisive ? `${WAY_INFO[choice].name} · ${ASPECT_INFO[b.aspect].name}` : ASPECT_INFO[b.aspect].name;
  const gain = b.result === 'won' ? `+${b.weight} to your city` : b.result === 'lost' ? `+${b.weight} to ${them}` : 'Nobody gains';
  return (
    <li ref={innerRef} className={`rd-beat ${b.result}${b.decisive ? ' decisive' : ''}${fresh ? ' rd-in' : ''}`}>
      <div className="rd-beat-top">
        <small>
          {label} · {b.decisive ? `decides it, counts ${b.weight}` : `counts ${b.weight}`}
        </small>
        <span className="rd-stamp">
          <i aria-hidden="true">{stamp.mark}</i>
          {stamp.word}
        </span>
      </div>
      <p>{line}</p>
      <div className="rd-beat-foot">
        <span>{gain}</span>
      </div>
    </li>
  );
}

/** How the contest came out, in a word and its score. */
function Verdict({ record, them, fresh }: { record: ContestRecord; them: string; fresh: boolean }): ReactNode {
  const [a, b] = record.points;
  const knelt = record.battle?.ending === 'awe', treated = record.battle?.ending === 'terms';
  let word = 'Even', note = 'Neither side had the better of it, and nothing changes hands.';
  if (record.result === 'yielded') {
    word = 'You gave way';
    note = `The city gave way to ${them} and was spared the trial.`;
  } else if (record.result === 'won') {
    word = record.sweep ? 'A clean sweep' : 'Won';
    note = record.sweep ? `Every test went your way, and the spoils are ${Math.round((SWEEP - 1) * 100)}% greater.` : 'The city had the better of it.';
    if (record.choice === 'arms' && record.how === 'awe' && knelt) note = `Their host knelt before your singers, so the win is reckoned as a win by awe.`;
    else if (record.choice === 'arms' && record.how === 'terms' && treated) note = `Their host took terms from your heralds, so the win is reckoned as a win by terms.`;
  } else if (record.result === 'lost') {
    word = record.rout ? 'Routed' : 'Lost';
    note = record.rout ? 'Every test was lost.' : `${capital(them)} had the better of it.`;
  }
  return (
    <section className={`rd-verdict ${record.result}${fresh ? ' rd-in' : ''}`}>
      <small className="rd-eyebrow">The reckoning</small>
      <h3>
        {word}
        {record.result !== 'yielded' && (
          <span>
            {a} to {b}
          </span>
        )}
      </h3>
      <p>{note}</p>
    </section>
  );
}

/** What changed hands and what it did to the city and the neighbour. */
function Ledger({ game, record, fresh }: { game: Game; record: ContestRecord; fresh: boolean }): ReactNode {
  const city = game.city, h = game.heritage;
  const n = city.neighbour(record.foe), them = themOf(h, record.foe);
  const rows: { key: string; label: string; tone: Tone; body: ReactNode }[] = [];
  const out = record.result === 'lost' || record.result === 'yielded';

  if (has(record.spoils)) {
    rows.push({
      key: 'spoils', label: 'Brought home', tone: 'good',
      body: (
        <>
          <Chips bundle={record.spoils} h={h} sign="+" />
          {record.favour > 0 && <p>{record.favour} of the favour is the goodwill your singers won.</p>}
        </>
      ),
    });
  }
  if (has(record.spilt)) {
    rows.push({
      key: 'spilt', label: 'No room for', tone: 'plain',
      body: (
        <>
          <Chips bundle={record.spilt} h={h} sign="" spilt />
          <p>The stores were already too full to hold it.</p>
        </>
      ),
    });
  }
  if (has(record.losses)) rows.push({ key: 'losses', label: 'Lost', tone: 'bad', body: <Chips bundle={record.losses} h={h} sign="−" /> });
  else if (out) rows.push({ key: 'losses', label: 'Lost', tone: 'plain', body: <p>Nothing: there was too little in the stores to take.</p> });
  if (record.settlers > 0) {
    rows.push({
      key: 'settlers', label: 'Settlers', tone: 'good',
      body: <p>{record.settlers === 1 ? 'One settler came' : `${record.settlers} settlers came`} to live in the city.</p>,
    });
  }
  if (record.renown > 0) {
    rows.push({
      key: 'renown', label: 'Renown', tone: 'good',
      body: (
        <p>
          <span className="rd-renown">★ +{record.renown}</span> {record.first ? `The first time your city has bested ${them}.` : ''}
        </p>
      ),
    });
  }
  if (record.damaged) {
    const plot = city.plot(record.damaged);
    if (plot?.building) {
      const name = (h.level(plot.building, plot.level)?.name ?? h.buildings[plot.building]?.name ?? 'building').split(',')[0] as string;
      const the = name.startsWith('The ') ? name : `the ${name.charAt(0).toLowerCase()}${name.slice(1)}`;
      rows.push({ key: 'damage', label: 'Damage', tone: 'bad', body: <p>{capital(the)} was damaged in the quarrel. A crew will mend it at dawn.</p> });
    }
  }
  const shift = record.standing;
  if (shift && n) {
    const a = Math.round(shift.before), b = Math.round(shift.after);
    const hold = n.state?.hold;
    rows.push({
      key: 'standing', label: 'Standing', tone: b === a ? 'plain' : b > a ? 'good' : 'bad',
      body: (
        <>
          <Meter before={shift.before} after={shift.after} />
          <p>
            {b === a ? `Your standing with ${them} stayed at ${minus(a)}.` : `Your standing with ${them} ${b > a ? 'rose' : 'fell'} from ${minus(a)} to ${minus(b)}.`}
            {shift.entered && hold ? ` ${capital(them)} came into your orbit, ${HOLD_NAME[hold].toLowerCase()}.` : ''}
            {shift.left ? ` ${capital(them)} broke away from your orbit.` : ''}
          </p>
        </>
      ),
    });
  }
  const battle = record.battle;
  if (battle && (battle.lost.length > 0 || battle.promoted.length > 0)) {
    rows.push({
      key: 'host', label: 'The host', tone: battle.lost.length > 0 ? 'bad' : 'good',
      body: (
        <>
          {battle.lost.length > 0 && <p>{listOf(battle.lost)} did not come back from the field.</p>}
          {battle.promoted.length > 0 && <p>{battle.promoted.length === 1 ? 'One company' : `${battle.promoted.length} companies`} came out of it a rank higher.</p>}
        </>
      ),
    });
  }
  const tomorrow = meetOf(city, 'tomorrow');
  if (tomorrow) {
    rows.push({
      key: 'tomorrow', label: 'Tomorrow', tone: 'plain',
      body: (
        <p>
          <b>{capital(tomorrow.n.them)}</b>
          {tomorrow.matter ? `, over ${tomorrow.matter.name.charAt(0).toLowerCase()}${tomorrow.matter.name.slice(1)}.` : '.'}
        </p>
      ),
    });
  }
  return (
    <dl className="rd-ledger">
      {rows.map((row, i) => (
        <div key={row.key} className={`rd-row ${row.tone}${fresh ? ' rd-in' : ''}`} style={{ '--i': i } as CSSProperties}>
          <dt>{row.label}</dt>
          <dd>{row.body}</dd>
        </div>
      ))}
    </dl>
  );
}

function ContestSheet({ game, contest }: { game: Game; contest: ContestShow }): ReactNode {
  const { record, telling, log, shown } = contest;
  const h = game.heritage;
  const total = record.beats.length, done = shown >= total;
  // Only a contest told just now arrives with a flourish: one loaded from a save, or come back to from the battle, is simply there.
  const fresh = useRef(shown < total).current;
  const lastRef = useRef<HTMLLIElement>(null);
  const endingRef = useRef<HTMLParagraphElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  // A give-way has no beats, so it is "told" the moment it opens: only a telling with beats, already told on arrival, is one come back to.
  const toldOnArrival = useRef(done && total > 0).current;
  // When the telling was last finished before the player's eyes (0 if the sheet opened already told). The footer's buttons take the place of the hint
  // that was clicked, so for a moment after that they ignore clicks: the second click of a double-click must not skip the reckoning.
  const toldAt = useRef(0);
  const tooSoon = (e: { detail: number }): boolean => e.detail > 1 || Date.now() - toldAt.current < 400;

  // The telling: a beat every so often, until it is all told. Space and a click show the rest.
  useEffect(() => {
    if (done) return undefined;
    const timer = window.setTimeout(() => {
      if (shown + 1 >= total) toldAt.current = Date.now();
      game.showBeat(shown);
    }, BEAT_MS);
    return () => window.clearTimeout(timer);
  }, [game, shown, done, total]);

  // Keep what has just arrived in view. When the telling has just ended the last beat, the climax, goes to the top with the ending and the reckoning under it.
  // (A give-way has no beats and is never fresh: it stays at its arrival line.)
  useEffect(() => {
    if (!fresh) return;
    if (!done) {
      lastRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      return;
    }
    // The beat is still rising into place as this runs, so scrollIntoView would reckon from where it is mid-rise and overshoot: use its layout offset.
    const el = lastRef.current, sc = scrollRef.current;
    if (el && sc) sc.scrollTo({ top: Math.max(0, el.offsetTop - 8), behavior: 'smooth' });
  }, [shown, done, fresh]);

  // Coming back to a telling that is already told (from the battle, or after a reload): open on the ending, not on the arrival.
  useEffect(() => {
    if (toldOnArrival) endingRef.current?.scrollIntoView({ block: 'start' });
  }, [toldOnArrival]);

  const showRest = (): void => {
    toldAt.current = Date.now();
    for (let i = shown; i < total; i++) game.showBeat(i);
  };

  const matter = h.matters[record.matter];
  const them = themOf(h, record.foe), who = capital(them);
  let mine = 0, theirs = 0;
  for (const b of record.beats.slice(0, shown)) {
    if (b.result === 'won') mine += b.weight;
    else if (b.result === 'lost') theirs += b.weight;
  }

  return (
    <section className={`rd-contest${done ? ' told' : ''}`} role="dialog" aria-label="The contest" onClick={done ? undefined : showRest}>
      <header className="rd-chead">
        <small className="rd-eyebrow">
          Round {record.round} · {matter ? PLACE[matter.place] : 'The quarrel'}
        </small>
        <h2>{matter?.name ?? 'The quarrel'}</h2>
        <p className="rd-with">
          <b>{who}</b> · {WAY_INFO[record.choice].name}
        </p>
        {total > 0 && (
          <div className="rd-score" aria-label={`Your city ${mine}, ${who} ${theirs}`}>
            <div className="side">
              <small>Your city</small>
              <b key={mine} className="rd-pop">
                {mine}
              </b>
            </div>
            <div className="rd-pips" aria-hidden="true">
              {record.beats.map((b, i) => (
                <i key={i} className={`rd-pip${b.decisive ? ' decisive' : ''}${i < shown ? ` ${b.result}` : ''}`} />
              ))}
            </div>
            <div className="side them">
              <small>{who}</small>
              <b key={theirs} className="rd-pop">
                {theirs}
              </b>
            </div>
          </div>
        )}
      </header>

      <div ref={scrollRef} className="rd-cscroll">
        <p className="rd-arrival">{telling.arrival}</p>
        {total > 0 && (
          <ol className="rd-beats" aria-live="polite">
            {record.beats.slice(0, shown).map((b, i) => (
              <BeatStrip key={i} beat={b} line={telling.beats[i] ?? ''} choice={record.choice} them={them} fresh={fresh} innerRef={i === shown - 1 ? lastRef : undefined} />
            ))}
          </ol>
        )}
        {done && (
          <>
            <p ref={endingRef} className={`rd-ending${fresh ? ' rd-in' : ''}`}>
              {telling.ending}
            </p>
            <Verdict record={record} them={them} fresh={fresh} />
            <Ledger game={game} record={record} fresh={fresh} />
          </>
        )}
      </div>

      {done ? (
        <footer className="rd-foot">
          {log && (
            <button
              onClick={(e) => {
                if (!tooSoon(e)) game.watchBattle();
              }}
            >
              Watch the battle
            </button>
          )}
          <button
            className="primary"
            onClick={(e) => {
              if (!tooSoon(e)) game.nextRound();
            }}
          >
            To the next dawn
          </button>
        </footer>
      ) : (
        <p className="rd-hint">Click, or press Space, to read on.</p>
      )}
    </section>
  );
}

/**
 * The telling of today's contest and, when it is told, the reckoning. It
 * reveals from `ui.contest.shown`, so Space (bound by the page) and a click
 * work on the same count. While the city is in the reckoning there is no
 * closing it: the way on is the next dawn.
 */
export function Contest({ game }: { game: Game }): ReactNode {
  useStore(ui, (s) => s.tick);
  const contest = useStore(ui, (s) => s.contest);
  if (!contest) return null;
  return <ContestSheet key={contest.id} game={game} contest={contest} />;
}
