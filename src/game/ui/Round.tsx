import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useStore } from 'zustand';
import type { City, NeighbourView } from '../../core/city';
import { SWEEP, has as cityHas, hasName, leanLines, sentLine, thingName, type ContestRecord, type Forecast, type Telling } from '../../core/contest';
import { ENEMY_AT, RESPECT_AT, themOf, valuesOf } from '../../core/region';
import type { Choice, Meeting } from '../../core/round';
import { ASPECT_INFO, type AspectId } from '../../data/cards';
import type { Heritage } from '../../data/heritage';
import type { MatterDef, MatterPlace } from '../../data/matters';
import { RESOURCES, type Bundle } from '../../data/resources';
import { HOLD_NAME, TEMPERS, TIER_NAME } from '../../data/rivals';
import { YIELD, YIELD_INFO, type WayDef } from '../../data/ways';
import type { Game } from '../game';
import { harm, hearsWords, outlook } from '../odds';
import { ui, type ContestShow } from '../store';
import { ICON } from './icons';
import './round.css';

/**
 * The round on screen: the tidings card that sits over the city all day, the
 * sheet where the way is chosen, and the sheet that shows the party setting out
 * and then the outcome. Everything here reads the city and `ui.contest`; the
 * only things it does are the game's own actions.
 *
 * The owner's rule: no chance is ever shown as a number here. The odds are read
 * in words (`../odds`); only what is at stake (goods, settlers, standing, the
 * cost of giving way) is in figures. The outcome is printed from the telling's
 * own strings: this file never works a sentence out of the record's tests.
 */

/** A click this soon after a card or a sheet appears, or the second half of a double-click, is not meant. */
const SETTLE_MS = 400;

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
const hasGoods = (b: Bundle): boolean => RESOURCES.some((r) => (b[r] ?? 0) > 0);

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

/** A way of the people's, by its id; null for giving way or a name the people does not have. */
function wayOf(h: Heritage, choice: Choice): WayDef | null {
  return choice !== YIELD && Object.hasOwn(h.ways, choice) ? (h.ways[choice] ?? null) : null;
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
  const them = themOf(h, rec.foe);
  switch (rec.result) {
    case 'won':
      if (rec.byWeight) return { text: `Won by weight against ${them}`, tone: 'good' };
      return { text: rec.sweep ? `Won outright against ${them}` : `Won against ${them}`, tone: 'good' };
    case 'lost':
      return { text: rec.rout ? `Routed by ${them}` : `Lost to ${them}`, tone: 'bad' };
    case 'even':
      return { text: `Level with ${them}`, tone: 'plain' };
    default:
      return { text: `The city gave way to ${them}`, tone: 'plain' };
  }
}

// ------------------------------------------------------------------- small parts

const glyph = (body: ReactNode): ReactNode => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
    {body}
  </svg>
);

/** Line drawings take their weight from here. */
const LINE = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** One small glyph for each way; a way of a people's own, which has none drawn, gets the plain diamond. */
const WAY_ICON: Readonly<Record<string, ReactNode>> = {
  arms: glyph(<path d="M8 1.300 13.700 3.400v4.300c0 3.100-2.300 5.300-5.700 6.900C4.600 13 2.300 10.800 2.300 7.700V3.400Z" fill="currentColor" />),
  awe: ICON.favour,
  terms: ICON.knowledge,
  bounty: glyph(
    <>
      <path d="M1.800 8.200h12.400c0 3.100-2.600 5.300-6.200 5.300S1.800 11.300 1.800 8.200Z" fill="currentColor" />
      <circle cx="5.200" cy="5.800" r="1.900" fill="currentColor" />
      <circle cx="8.300" cy="4.600" r="1.900" fill="currentColor" />
      <circle cx="11.100" cy="6" r="1.700" fill="currentColor" />
    </>,
  ),
  trade: glyph(
    <g {...LINE}>
      <path d="M8 2.200v11.300M4.500 13.600h7M2.500 4.800h11" />
      <path d="M2.500 4.800 1 9.200h3ZM13.500 4.800 12 9.200h3Z" />
    </g>,
  ),
  works: glyph(<path d="M1.500 13.500h13v-2.300h-1.600V8.700h-2V6.200H8.700V3.800H7.300v2.400H5.100v2.500h-2v2.500H1.500Z" fill="currentColor" />),
  learning: glyph(
    <g {...LINE}>
      <rect x="3.200" y="1.800" width="9.600" height="12.400" rx="1.400" />
      <path d="M5.600 5.400h4.800M5.600 8h4.800M5.600 10.600h3" />
    </g>,
  ),
};

const PLAIN_ICON = glyph(<path d="M8 1.500 14 8l-6 6.500L2 8Z" fill="currentColor" />);
const wayIcon = (id: string): ReactNode => WAY_ICON[id] ?? PLAIN_ICON;

const LOCK = (
  <svg className="rd-lock" viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" focusable="false">
    <path d="M4.700 7.200V5.100a3.300 3.300 0 0 1 6.600 0v2.100" fill="none" stroke="currentColor" strokeWidth="1.700" strokeLinecap="round" />
    <rect x="3" y="7" width="10" height="7.500" rx="1.400" fill="currentColor" />
  </svg>
);

/** An inked tick, for a thing the city has: drawn, because a system face may not have one. */
const TICK = (
  <svg viewBox="0 0 13 13" aria-hidden="true" focusable="false">
    <path d="M2.200 6.800 5.200 9.800 10.800 3.200" fill="none" stroke="currentColor" strokeWidth="1.900" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** An ink star, for renown. */
const STAR = (
  <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
    <path d="M8 1.200 9.900 5.800 14.800 6.200 11 9.400 12.200 14.200 8 11.600 3.800 14.200 5 9.400 1.200 6.200 6.100 5.800Z" fill="currentColor" />
  </svg>
);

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
    <div className={`rd-meter ${tone}`} style={{ '--enemy-at': meterAt(ENEMY_AT), '--respect-at': meterAt(RESPECT_AT) } as CSSProperties} aria-hidden="true">
      <div className="rd-track">
        <u className="enemy" />
        <u className="respect" />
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
 * the reckoning it says how the day went and offers the next dawn. While the
 * party sets out it is not there at all: it would give the day away.
 */
export function TidingsCard({ game }: { game: Game }): ReactNode {
  useStore(ui, (s) => s.tick);
  // The side panel and the menu take the right-hand edge: the card stands aside.
  const aside = useStore(ui, (s) => (s.selected !== null && s.panel === 'none') || s.panel === 'menu');
  const told = useStore(ui, (s) => s.contest !== null);
  if (game.marching) return null;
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
    const can = city.canContend(YIELD);
    return (
      <aside className={`rd-card paper day${shifted}`} aria-label="Today's tidings">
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

  const rec = r.contest;
  const line: { text: string; tone: Tone } = rec ? resultLine(h, rec) : { text: 'The day is done.', tone: 'plain' };
  return (
    <aside className={`rd-card paper done ${line.tone}${shifted}`} aria-label="The day is done">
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

/** The neighbour: who it is, and how it stands with the city. */
function Who({ n, h, when, round }: { n: NeighbourView; h: Heritage; when: 'today' | 'tomorrow'; round: number }): ReactNode {
  const st = n.state, temper = n.rival ? TEMPERS[n.rival.temper] : null;
  const strong = valuesOf(h, n.id).map((a) => ASPECT_INFO[a].name);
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

/** One thing the matter turns on: what the city has for it and what the neighbour sets against it. No word of how it will go. */
function TestRow({ beat, n, h }: { beat: FBeat; n: NeighbourView; h: Heritage }): ReactNode {
  return (
    <div className="rd-test">
      <div className="rd-test-aspect">
        <b title={ASPECT_INFO[beat.aspect].blurb}>{ASPECT_INFO[beat.aspect].name}</b>
      </div>
      <Versus beat={beat} n={n} h={h} />
    </div>
  );
}

/** What the matter turns on, shown once for every way. */
function Tests({ beats, n, h }: { beats: readonly FBeat[]; n: NeighbourView; h: Heritage }): ReactNode {
  return (
    <section className="rd-tests">
      <header>
        <small className="rd-eyebrow">What the city brings to this matter</small>
        <p>These count whichever way you choose.</p>
      </header>
      {beats.map((b, i) => (
        <TestRow key={i} beat={b} n={n} h={h} />
      ))}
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
  const learns = won.knowledge >= 0.5;
  const nothingWon = !hasGoods(won.spoils) && won.settlers === 0 && !learns;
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
          {learns && (
            <span className="rd-chip know plus">
              {ICON.knowledge}
              <b>+{whole(won.knowledge)}</b>
              <span>knowledge</span>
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
        {f.sweep > 0 && <p>If everything goes the city&rsquo;s way, a win brings {Math.round((SWEEP - 1) * 100)}% more.</p>}
        {spill && <p className="warn">{spill}</p>}
      </div>
      <div className="rd-cost">
        <small className="rd-eyebrow">A loss costs</small>
        <div className="rd-stake-chips">
          <Chips bundle={lost.losses} h={h} sign="−" />
        </div>
        {!hasGoods(lost.losses) && <p>Nothing: there is too little in the stores to take.</p>}
        {lost.standing !== null && (
          <p className="rd-delta bad">
            Standing with {n.them} {signed(lost.standing)}.
          </p>
        )}
      </div>
    </div>
  );
}

/** One way as the city's own list has it: whether it is open, and today's way of it. */
type WayRowData = ReturnType<City['ways']>[number] & { f: Forecast | null };

/**
 * One way in the list: a plain button that looks at that way and sends nothing.
 * Under its name it says, in words, how it looks for the city today, or why it
 * cannot be sent, or what would open it.
 */
function WayRow({ row, on, later, hand, h, onPick }: { row: WayRowData; on: boolean; later: boolean; hand: boolean; h: Heritage; onPick: () => void }): ReactNode {
  const { def, open, can, lacks, f } = row;
  let text: string, tone: string;
  if (!open) {
    text = lacks[0] ? `Opens with ${hasName(h, lacks[0])}` : 'Not open yet';
    tone = 'shut';
  } else if (!can.ok && !hand && (!later || can.reason === def.needs?.refusal)) {
    // Fortune's hand is said once, above the list; a refusal that is the way's own is said on its row.
    text = can.reason;
    tone = 'off';
  } else if (f) {
    const said = outlook(f);
    text = said.text;
    tone = said.tone;
  } else {
    text = 'This cannot be read just now.';
    tone = 'off';
  }
  return (
    <li>
      <button type="button" className={`rd-wayrow hold-${def.brings.hold} ${tone}${on ? ' on' : ''}`} aria-pressed={on} onClick={onPick}>
        <i className="rd-way-icon">{wayIcon(def.id)}</i>
        <span className="rd-wayrow-text">
          <b>{def.name}</b>
          <span className="said">
            {!open && LOCK}
            {text}
          </span>
        </span>
      </button>
    </li>
  );
}

interface PaneProps {
  row: WayRowData;
  n: NeighbourView;
  h: Heritage;
  city: City;
  game: Game;
  later: boolean;
  hand: boolean;
  round: number;
}

/** The way looked at: what it is, who would go, how the neighbour would take it, what it would bring; and its button. */
function WayPane({ row, n, h, city, game, later, hand, round }: PaneProps): ReactNode {
  const { def, open, can, f } = row;
  const kind = `hold-${def.brings.hold}`;
  const head = (
    <>
      <header className="rd-way-head">
        <i className="rd-way-icon">{wayIcon(def.id)}</i>
        <h3>{def.name}</h3>
      </header>
      <p className="rd-way-text">{def.text}</p>
    </>
  );

  if (!open) {
    return (
      <article className={`rd-way ${kind} shut`}>
        {head}
        <div className="rd-opens">
          <small className="rd-eyebrow">What would open it</small>
          <span className="rd-needs">
            {def.opens.map((o, i) => {
              const lit = cityHas(city, o);
              return (
                <span key={i} className={`rd-need${lit ? ' lit' : ''}`} title={lit ? 'The city has this.' : 'The city does not have this yet.'}>
                  <i aria-hidden="true">{lit ? TICK : null}</i>
                  {hasName(h, o)}
                </span>
              );
            })}
          </span>
        </div>
      </article>
    );
  }

  const off = !later && !can.ok;
  const goes = f ? sentLine(h, def, f.sent) : '';
  const hears = f && def.hears && f.hears !== null ? hearsWords(def.hears, f.hears) : null;
  const leans = f ? leanLines(h, def, f.leans, n.id) : [];
  // Words about what the city has built, not a chance: the day it would win by weight, were the rest to go against it.
  const weight = f && f.byWeight > 0 && def.throws.kind === 'aspect'
    ? `Should the rest go against you, the weight of your ${ASPECT_INFO[def.throws.aspect].name.toLowerCase()} will still carry the day, for half the spoils.`
    : null;
  const wants = f ? f.wants.map((w) => hasName(h, w)) : [];
  return (
    <article className={`rd-way ${kind}${off ? ' off' : ''}`}>
      {head}
      {!f && <p className="rd-reason">The odds of this cannot be read just now.</p>}
      {f && (
        <div className="rd-pane-body">
          <div className="rd-facts">
            <div>
              <small className="rd-eyebrow">Who goes</small>
              <p>{goes}</p>
            </div>
            {hears && (
              <div>
                <small className="rd-eyebrow">How they will take it</small>
                <p>{hears}</p>
              </div>
            )}
            {(leans.length > 0 || weight) && (
              <div className="rd-leans">
                {leans.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
                {weight && <p>{weight}</p>}
              </div>
            )}
            {wants.length > 0 && <p className="rd-wants">Would also count: {listOf(wants)}.</p>}
          </div>
          <div className="rd-pane-odds">
            <Outlook f={f} round={round} />
            <Stakes f={f} n={n} h={h} city={city} />
          </div>
        </div>
      )}
      {!later && (
        <div className="rd-act">
          {!can.ok && !hand && <p className="rd-reason">{can.reason}</p>}
          <button className="primary" disabled={!can.ok} onClick={() => game.contend(def.id)} title={can.ok ? undefined : can.reason}>
            {f?.sent.bare ? 'Send out the elders' : def.verb}
          </button>
        </div>
      )}
    </article>
  );
}

/** Giving way, under the list: the cost of not trying. */
function YieldCard({ f, n, h, can, readOnly, hand, game }: { f: Forecast | null; n: NeighbourView; h: Heritage; can: { ok: true } | { ok: false; reason: string }; readOnly: boolean; hand: boolean; game: Game }): ReactNode {
  const info = YIELD_INFO;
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
            {!hasGoods(f.lost.losses) && <p>Nothing: there is too little in the stores to take.</p>}
            {f.lost.standing !== null && (
              <p className="rd-delta bad">
                Standing with {n.them} {signed(f.lost.standing)}.
              </p>
            )}
            <p>Nothing is tried and no building is damaged.</p>
          </>
        ) : (
          <p>It cannot be reckoned just now.</p>
        )}
      </div>
      {!readOnly && (
        <div className="rd-yield-act">
          {!can.ok && !hand && <p className="rd-reason">{can.reason}</p>}
          <button disabled={!can.ok} onClick={() => game.contend(YIELD)} title={can.ok ? undefined : can.reason}>
            {info.verb}
          </button>
        </div>
      )}
    </section>
  );
}

/** Where the way is chosen: the neighbour, the matter, a list of the ways the city has, and the one looked at. */
export function Tidings({ game }: { game: Game }): ReactNode {
  useStore(ui, (s) => s.tick);
  const [later, setLater] = useState(false);
  const [pick, setPick] = useState<string | null>(null);
  // A double-click on "Meet them" lands its second click on the backdrop: for a moment after opening, the backdrop does not close the sheet.
  const openedAt = useRef(Date.now());
  const city = game.city, h = game.heritage;
  const when = later ? 'tomorrow' : 'today';
  const meet = meetOf(city, when);
  const close = (): void => ui.setState({ panel: 'none' });
  if (!meet) {
    return (
      <section className="rd-tidings paper" role="dialog" aria-label="Tidings">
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
  const rows: WayRowData[] = city.ways().map((r) => ({ ...r, f: r.open ? foresee(city, r.def.id, when) : null }));
  const give = foresee(city, YIELD, when), giveCan = city.canContend(YIELD);
  const hand = !later && !!city.state.fortune.hand;
  // What the matter turns on is the same for every way, so the first forecast to hand tells it.
  const shared = (rows.find((r) => r.f)?.f?.beats ?? []).filter((b) => !b.decisive);
  // Looked at first: the first way that can be sent today; failing that, the first that is open.
  const first = rows.find((r) => r.can.ok) ?? rows.find((r) => r.open) ?? rows[0];
  const at = rows.find((r) => r.def.id === pick) ?? first;

  return (
    <section className="rd-tidings paper" role="dialog" aria-label={later ? "Tomorrow's tidings" : "Today's tidings"}>
      <div
        key={when}
        className="rd-scroll"
        onClick={(e) => {
          if (e.target === e.currentTarget && e.detail < 2 && Date.now() - openedAt.current > SETTLE_MS) close();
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
        {shared.length > 0 && <Tests beats={shared} n={n} h={h} />}
        <div className="rd-choose">
          <div className="rd-listing">
            <small className="rd-eyebrow">Ways of meeting them</small>
            <ol className="rd-waylist">
              {rows.map((r) => (
                <WayRow key={r.def.id} row={r} on={r === at} later={later} hand={hand} h={h} onPick={() => setPick(r.def.id)} />
              ))}
            </ol>
          </div>
          {at && <WayPane row={at} n={n} h={h} city={city} game={game} later={later} hand={hand} round={round} />}
        </div>
        <YieldCard f={give} n={n} h={h} can={giveCan} readOnly={later} hand={hand} game={game} />
        <div className="rd-links">
          <button onClick={() => setLater(!later)}>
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

/** How the contest came out, in a word and a note. No score: the telling is the whole account. */
function Verdict({ record, them, host, fresh }: { record: ContestRecord; them: string; host: boolean; fresh: boolean }): ReactNode {
  const knelt = record.battle?.ending === 'awe', treated = record.battle?.ending === 'terms';
  let word = 'Even', note = 'Neither side had the better of it, and nothing changes hands.';
  if (record.result === 'yielded') {
    word = 'You gave way';
    note = `The city gave way to ${them} and was spared the trial.`;
  } else if (record.result === 'won' && record.byWeight) {
    word = 'Won by weight';
    note = 'The day itself was even. The spoils are halved.';
  } else if (record.result === 'won') {
    word = record.sweep ? 'Won outright' : 'Won';
    note = record.sweep ? `Everything went the city's way, and the spoils are ${Math.round((SWEEP - 1) * 100)}% greater.` : 'The city had the better of it.';
    if (host && record.how === 'awe' && knelt) note = 'Their host knelt before your singers, so the win is reckoned as a win by awe.';
    else if (host && record.how === 'terms' && treated) note = 'Their host took terms from your heralds, so the win is reckoned as a win by terms.';
  } else if (record.result === 'lost') {
    word = record.rout ? 'Routed' : 'Lost';
    note = record.rout ? "Nothing went the city's way." : `${capital(them)} had the better of it.`;
  }
  return (
    <section className={`rd-verdict ${record.result}${fresh ? ' rd-in' : ''}`}>
      <small className="rd-eyebrow">The reckoning</small>
      <h3>{word}</h3>
      <p>{note}</p>
    </section>
  );
}

/** What told for the city and against it, said plainly under the passage: the telling's own sentences, nothing worked out here. */
function Told({ telling, fresh }: { telling: Telling; fresh: boolean }): ReactNode {
  const lines = [
    ...[telling.toldFor, telling.toldAgainst].map((text) => ({ text, kind: 'told' })),
    ...telling.teaching.map((text) => ({ text, kind: 'aside' })),
    { text: telling.standstill, kind: 'aside' },
    ...telling.notes.map((text) => ({ text, kind: 'aside' })),
  ].filter((line) => line.text !== '');
  if (lines.length === 0) return null;
  return (
    <div className={`rd-told${fresh ? ' rd-in' : ''}`}>
      {lines.map((line, i) => (
        <p key={i} className={line.kind}>
          {line.text}
        </p>
      ))}
    </div>
  );
}

/** Who went, as the ledger says it: "your singers", or "your elders" where they went in the singers' place. */
function whoWent(h: Heritage, record: ContestRecord): string {
  const party = wayOf(h, record.choice)?.party;
  if (!party) return 'the city';
  return record.sent.bare ? (party.calledBare ?? party.called) : party.called;
}

/** What changed hands and what it did to the city and the neighbour. */
function Ledger({ game, record, fresh }: { game: Game; record: ContestRecord; fresh: boolean }): ReactNode {
  const city = game.city, h = game.heritage;
  const n = city.neighbour(record.foe), them = themOf(h, record.foe);
  const rows: { key: string; label: string; tone: Tone; body: ReactNode }[] = [];
  const out = record.result === 'lost' || record.result === 'yielded';

  if (hasGoods(record.spoils)) {
    rows.push({
      key: 'spoils', label: 'Brought home', tone: 'good',
      body: (
        <>
          <Chips bundle={record.spoils} h={h} sign="+" />
          {record.favour > 0 && <p>{record.favour} of the favour is the goodwill {whoWent(h, record)} won.</p>}
        </>
      ),
    });
  }
  if (hasGoods(record.spilt)) {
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
  if (hasGoods(record.losses)) rows.push({ key: 'losses', label: 'Lost', tone: 'bad', body: <Chips bundle={record.losses} h={h} sign="−" /> });
  else if (out) rows.push({ key: 'losses', label: 'Lost', tone: 'plain', body: <p>Nothing: there was too little in the stores to take.</p> });
  if (record.settlers > 0) {
    rows.push({
      key: 'settlers', label: 'Settlers', tone: 'good',
      body: <p>{record.settlers === 1 ? 'One settler came' : `${record.settlers} settlers came`} to live in the city.</p>,
    });
  }
  if (record.knowledge > 0) {
    rows.push({
      key: 'learned', label: 'Learned', tone: 'good',
      body: <p>{capital(whoWent(h, record))} brought home {record.knowledge >= 0.5 ? `+${whole(record.knowledge)}` : 'a little'} knowledge.</p>,
    });
  }
  if (record.renown > 0) {
    rows.push({
      key: 'renown', label: 'Renown', tone: 'good',
      body: (
        <p>
          <span className="rd-renown">
            {STAR}+{record.renown}
          </span> {record.first ? `The first time your city has bested ${them}.` : ''}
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

/**
 * One sheet in two states. While the party sets out it is a narrow card of
 * three lines and nothing of how the day went is in it, or anywhere in the
 * page. When the setting-out is over it is the whole account: one passage, one
 * word, the plain lines, and what changed hands.
 */
function ContestSheet({ game, contest }: { game: Game; contest: ContestShow }): ReactNode {
  const { record, telling, log, march } = contest;
  const h = game.heritage;
  // Only a sheet that was mounted while the party was setting out rises into place: one loaded from a save, or come back to from the battle, is simply there.
  const fresh = useRef(march).current;
  // When the card or the sheet last appeared (on mounting, and again when the outcome takes the card's place). A click this soon after, or the second
  // half of a double-click, is not meant: it must not pass the setting-out, or skip the reckoning.
  const since = useRef(Date.now());
  useEffect(() => {
    since.current = Date.now();
  }, [march]);
  const tooSoon = (e: { detail: number }): boolean => e.detail > 1 || Date.now() - since.current < SETTLE_MS;

  if (march) {
    return (
      <section
        className="rd-contest paper setting-out"
        role="dialog"
        aria-label="The party sets out"
        onClick={(e) => {
          if (!tooSoon(e)) game.endMarch();
        }}
      >
        <div className="rd-march">
          <h2>{telling.sets}</h2>
          <p className="rd-goes">
            {telling.goes} {telling.meets}
          </p>
        </div>
        <p className="rd-hint">Space, or a click, to go on.</p>
      </section>
    );
  }

  const way = wayOf(h, record.choice);
  const matter = h.matters[record.matter];
  const them = themOf(h, record.foe);
  return (
    <section className="rd-contest paper" role="dialog" aria-label="The contest">
      <header className="rd-chead">
        <small className="rd-eyebrow">
          Round {record.round} · {matter ? PLACE[matter.place] : 'The quarrel'}
        </small>
        <h2>{matter?.name ?? 'The quarrel'}</h2>
        <p className="rd-with">
          <b>{capital(them)}</b> · {(way ?? YIELD_INFO).name}
        </p>
      </header>

      <div className="rd-cscroll">
        <p className={`rd-passage ${record.result}${fresh ? ' rd-in' : ''}`}>{telling.passage.join(' ')}</p>
        <Verdict record={record} them={them} host={way?.throws.kind === 'host'} fresh={fresh} />
        <Told telling={telling} fresh={fresh} />
        <Ledger game={game} record={record} fresh={fresh} />
      </div>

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
    </section>
  );
}

/**
 * Today's contest: the party setting out, then the outcome. Space and Enter are
 * bound by the page, not here. While the city is in the reckoning there is no
 * closing the sheet: the way on is the next dawn.
 */
export function Contest({ game }: { game: Game }): ReactNode {
  useStore(ui, (s) => s.tick);
  const contest = useStore(ui, (s) => s.contest);
  if (!contest) return null;
  return <ContestSheet key={contest.id} game={game} contest={contest} />;
}
