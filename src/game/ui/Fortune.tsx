import type { ReactNode } from 'react';
import { useStore } from 'zustand';
import type { City } from '../../core/city';
import { LOOM_DAYS, aspects, outcomeAt, priceOf } from '../../core/fortune';
import { ASPECTS, ASPECT_INFO, KIND_INFO, type CardDef, type OptionDef } from '../../data/cards';
import type { Grade } from '../../data/cards/types';
import { andList, dawnLines, daysText, gradeName, lastingLines, leftText, modsTone, outcomeLines, resultLines, type EffectLine } from '../describe';
import type { Heritage } from '../../data/heritage';
import type { Game } from '../game';
import { ui, type Report } from '../store';
import { EMBLEM, SUIT } from './emblems';
import { Cost, closePanel } from './parts';

const score = (n: number): string => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/**
 * The cards on the table. Whatever the cards have done that has not been read
 * comes first, one report at a time; then the hand, if one is waiting.
 */
export function HandPanel({ game }: { game: Game }): ReactNode {
  const reports = useStore(ui, (s) => s.reports);
  const city = game.city, f = city.state.fortune;
  const report = reports[0];
  if (report) return <ReportView game={game} report={report} more={reports.length - 1} />;

  const hand = city.hand;
  const close = (): void => closePanel(game);
  if (!f.hand || hand.length === 0) {
    return (
      <section className="hand empty" aria-label="The hand">
        <div className="hand-head paper">
          <small className="eyebrow">Fortune</small>
          <h2>No hand is waiting</h2>
          <p>The next is dealt at dawn. Finishing something great brings another.</p>
        </div>
        <div className="hand-foot paper">
          <button onClick={close}>Back to the city</button>
        </div>
      </section>
    );
  }
  const looms = hand.some((h) => h.card.looms);
  return (
    <section className="hand" aria-label="The hand">
      <div className="hand-head paper">
        <small className="eyebrow">{f.hand.extra ? 'A hand well earned' : f.hand.day === 1 ? 'The first morning' : `Dawn · round ${f.hand.day}`}</small>
        <h2>{f.hand.extra ? 'Fortune deals again' : f.hand.day === 1 ? 'The first hand' : 'What the day brings'}</h2>
        <p>
          Play one card, one way.
          {looms ? ' What looms comes whether it is played or not.' : ' The rest go back into the deck.'}
        </p>
      </div>
      {!f.hand.extra && <DawnLine city={city} />}
      <div className="hand-cards">
        {hand.map((h, i) => (
          <HandCard key={h.card.id} game={game} card={h.card} roll={h.roll} index={i} />
        ))}
      </div>
      <div className="hand-foot paper">
        {city.canPass().ok && (
          <button onClick={() => game.passHand()}>
            The city can pay for none of these: let them go
          </button>
        )}
        <button onClick={close} title="The hand stays on the table. It must be answered before the city meets its neighbour.">
          Look at the city first
        </button>
      </div>
    </section>
  );
}

/** What the dawn brought, in one line, above the cards. Nothing in the first round: no dawn has come yet. */
function DawnLine({ city }: { city: City }): ReactNode {
  const dawn = city.state.round.dawn;
  const lines = dawn ? dawnLines(city, dawn) : [];
  if (lines.length === 0) return null;
  return (
    <p className="dawn-line paper" aria-label="What the dawn brought">
      <b>At dawn</b>
      {lines.map((l) => (
        <span key={l.text} className={l.tone}>
          {l.text}
        </span>
      ))}
    </p>
  );
}

/** An inked tick and an empty ring: what a factor says of the city. Drawn, because system fonts may lack the glyphs. */
function Mark({ on }: { on: boolean }): ReactNode {
  return on ? (
    <svg className="mark on" viewBox="0 0 12 12" role="img" aria-label="The city has it">
      <path d="M1.8 6.4 4.7 9.3 10.3 2.6" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ) : (
    <svg className="mark" viewBox="0 0 12 12" role="img" aria-label="The city lacks it">
      <circle cx="6" cy="6" r="3.7" fill="none" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

/** A number as the Romans wrote it, for the head of a card. */
function roman(n: number): string {
  const marks: [number, string][] = [[100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let out = '';
  for (const [value, mark] of marks) {
    while (n >= value) {
      out += mark;
      n -= value;
    }
  }
  return out;
}

/**
 * The face of a card, laid out as a tarot card is: its number in the deck at
 * the head, its suit in the corners, one picture in a frame, and its name on
 * the band beneath. The back is there to be turned over when the card is dealt.
 */
function Tarot({ heritage, card, note }: { heritage: Heritage; card: CardDef; note?: string }): ReactNode {
  const number = heritage.cardList.indexOf(card) + 1;
  return (
    <div className="tarot">
      <div className="tarot-back" aria-hidden="true">
        <i />
      </div>
      <div className="tarot-front">
        <div className="tarot-frame">
          <div className="tarot-top">
            <i className="pip">{SUIT[card.kind]}</i>
            <b>{number > 0 ? roman(number) : ''}</b>
            <i className="pip">{SUIT[card.kind]}</i>
          </div>
          <div className="tarot-art">
            {EMBLEM[card.emblem]}
            {note && <em>{note}</em>}
          </div>
          <div className="tarot-title">
            <h3>{card.name}</h3>
            <small>{KIND_INFO[card.kind].name}</small>
          </div>
        </div>
      </div>
    </div>
  );
}

function HandCard({ game, card, roll, index }: { game: Game; card: CardDef; roll: number; index: number }): ReactNode {
  const city = game.city;
  const braved = card.looms ? card.braved : undefined;
  return (
    <article className={`fcard kind-${card.kind}${card.looms ? ' looms' : ''}`}>
      <Tarot heritage={game.heritage} card={card} note={card.looms ? 'Looms' : card.urgent ? 'The story goes on' : undefined} />
      <div className="reading paper">
        <p className="text">{card.text}</p>
        {card.looms && (
          <p className="loom-note">
            Passed over, it comes by itself at the dawn of round {city.state.fortune.day + LOOM_DAYS}. Faced today, the city is the readier for it
            {braved ? ', and that is counted below.' : '.'}
          </p>
        )}
        <div className="options">
          {card.options.map((option, o) => (
            <Option key={option.label} game={game} option={option} roll={roll} onPlay={() => game.playCard(index, o)} can={city.canPlay(index, o)} braved={o === 0 || !card.looms ? braved : undefined} />
          ))}
        </div>
      </div>
    </article>
  );
}

function Lines({ lines }: { lines: EffectLine[] }): ReactNode {
  return (
    <ul className="lines">
      {lines.map((l) => (
        <li key={l.text} className={l.tone}>
          {l.text}
        </li>
      ))}
    </ul>
  );
}

/**
 * What in the city bears on an answer: the things it turns on, and whether the
 * city has each. It never says how the answer is likely to go: that is told
 * once the card is played.
 */
function Bearing({ city, option }: { city: City; option: OptionDef }): ReactNode {
  const j = option.judge;
  if (!j) return null;
  const h = city.heritage;
  const techs = j.techs ?? [], buildings = j.buildings ?? [];
  const also = techs.length > 0 && buildings.length > 0 ? ', and on what it has learned and built' : techs.length > 0 ? ', and on what it has learned' : buildings.length > 0 ? ', and on what it has built' : '';
  return (
    <div className="bearing">
      <p className="bearing-note">
        How it goes depends on the city's {andList(j.aspects.map((a) => ASPECT_INFO[a].name.toLowerCase()))}
        {also}.
      </p>
      <div className="factors">
        {j.aspects.map((id) => (
          <span key={id} className="factor trait" title={`${ASPECT_INFO[id].blurb} Every discovery and building of this kind counts toward it.`}>
            {ASPECT_INFO[id].name}
          </span>
        ))}
        {techs.map((id) => {
          const known = city.knows(id);
          return (
            <span key={id} className={`factor${known ? ' on' : ''}`} title={known ? 'Known.' : city.state.epoch < h.techs[id].tier ? 'A discovery of a later epoch.' : 'Not yet discovered.'}>
              <Mark on={known} />
              {h.techs[id].name}
            </span>
          );
        })}
        {buildings.map((id) => {
          const level = city.highest(id);
          return (
            <span key={id} className={`factor${level > 0 ? ' on' : ''}`} title={level > 0 ? 'The best one in the city counts.' : 'The city has none.'}>
              <Mark on={level > 0} />
              {h.buildings[id].name}
              {level > 0 ? ` ${level}` : ''}
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** Best first: what an answer would bring at each grade. Nothing marks which the city would get. */
const GRADES_BEST_FIRST: readonly Grade[] = [2, 1, 0];

function Option({ game, option, roll, can, onPlay, braved }: { game: Game; option: OptionDef; roll: number; can: { ok: boolean; reason?: string }; onPlay: () => void; braved?: CardDef['braved'] }): ReactNode {
  const city = game.city;
  const judged = option.outcomes.length === 3;
  const price = priceOf(city, option);
  const priced = Object.keys(price).length > 0;
  return (
    <div className="option">
      <Bearing city={city} option={option} />
      {judged ? (
        <div className="grades" aria-label="What it could bring">
          {GRADES_BEST_FIRST.map((grade) => (
            <div key={grade} className={`grade-row g${grade}`}>
              <b>{gradeName(option, grade)}</b>
              <Lines lines={outcomeLines(city, outcomeAt(option, grade), roll, braved)} />
            </div>
          ))}
        </div>
      ) : (
        <Lines lines={outcomeLines(city, outcomeAt(option, 0), roll, braved)} />
      )}
      <button className="primary" disabled={!can.ok} onClick={onPlay}>
        {option.label}
      </button>
      {priced && (
        <div className="price">
          <span>Costs</span>
          <Cost cost={price} city={city} />
        </div>
      )}
      {!can.ok && <p className="reason">{can.reason}</p>}
    </div>
  );
}

/** What came of a card: the telling of it, and the count. */
function ReportView({ game, report, more }: { game: Game; report: Report; more: number }): ReactNode {
  const h = game.heritage;
  const card = h.cards[report.card], option = card?.options[report.option];
  if (!card || !option) {
    return (
      <section className="hand report">
        <div className="hand-foot">
          <button onClick={() => game.dismissReport()}>Go on</button>
        </div>
      </section>
    );
  }
  const outcome = outcomeAt(option, report.grade);
  const judged = option.outcomes.length === 3;
  const lines = [...resultLines(h, report.result), ...lastingLines(h, outcome)];
  return (
    <section className="hand report" aria-label="What happened">
      <article className={`fcard big kind-${card.kind} g${judged ? report.grade : 1}`}>
        <Tarot heritage={h} card={card} note={`Round ${report.day}`} />
        <div className="telling paper">
          <small className="how">{report.how === 'struck' ? 'It was passed over, and it came' : option.label}</small>
          <p className="outcome">{outcome.text}</p>
          {judged && <b className={`grade g${report.grade}`}>{gradeName(option, report.grade)}</b>}
          {lines.length > 0 && <Lines lines={lines} />}
          <button className="primary" autoFocus onClick={() => game.dismissReport()}>
            {more > 0 ? `Go on · ${more} more` : game.city.state.fortune.hand ? 'Go on to the hand' : 'Go on'}
          </button>
        </div>
      </article>
    </section>
  );
}

// ------------------------------------------------------------------- strip

/**
 * Under the top bar, on the left: the hand if one is waiting, what is on its
 * way, and what is still running. Small, and always there.
 */
export function FortuneStrip({ game }: { game: Game }): ReactNode {
  const h = game.heritage;
  const city = game.city, f = city.state.fortune, now = city.state.round.no;
  const unread = useStore(ui, (s) => s.reports.length);
  const waiting = f.hand ? f.hand.cards.length : 0;
  return (
    <div className="strip paper">
      <button className={`pill hand-pill${waiting > 0 || unread > 0 ? ' waiting' : ''}`} onClick={() => (waiting > 0 || unread > 0 ? game.openHand() : ui.setState({ panel: 'chronicle', selected: null }))} title="The cards (F)">
        <i className="cards" aria-hidden="true" />
        <span>{unread > 0 ? 'News from the cards' : waiting > 0 ? `A hand is waiting · ${waiting}` : 'Fortune · next hand at dawn'}</span>
      </button>
      {f.looming.map((l) => {
        const card = h.cards[l.card];
        if (!card) return null;
        return (
          <button key={l.card} className={`pill kind-${card.kind} bad`} onClick={() => ui.setState({ panel: 'chronicle', selected: null })} title={card.text}>
            <i>{EMBLEM[card.emblem]}</i>
            <span>
              {card.name} · dawn of round {l.due}
            </span>
          </button>
        );
      })}
      {f.effects.map((e) => {
        const card = h.cards[e.card], option = card?.options[e.option];
        if (!card || !option) return null;
        const outcome = outcomeAt(option, e.grade);
        const tone = modsTone(outcome.mods);
        return (
          <button key={e.card} className={`pill kind-${card.kind} ${tone}`} onClick={() => ui.setState({ panel: 'chronicle', selected: null })} title={lastingLines(h, outcome).map((l) => l.text).join('. ') || outcome.text}>
            <i>{EMBLEM[card.emblem]}</i>
            <span>
              {card.name} · {leftText(e.until - now)}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// --------------------------------------------------------------- chronicle

/** The city's fortunes: what is coming, what is running, how it stands, and all that has been. */
export function Chronicle({ game }: { game: Game }): ReactNode {
  const h = game.heritage;
  const city = game.city, f = city.state.fortune, now = city.state.round.no;
  const standing = aspects(city);
  const most = Math.max(10, ...ASPECTS.map((a) => standing[a]));
  const held = h.legendIds.filter((id) => f.legends.includes(id) || city.count(id) > 0);
  // A legend of the town may be raised on any ground that takes building but the bank; a water legend only on the bank.
  const bank = h.grounds.river.name.toLowerCase();
  const entries = [...f.chronicle].reverse();
  return (
    <aside className="panel chronicle paper">
      <button className="close" onClick={() => closePanel(game)} aria-label="Close">
        ×
      </button>
      <small className="eyebrow">Fortune</small>
      <h2>The city's fortunes</h2>
      <p>A hand of cards is dealt at every dawn. How each turns out depends on what the city has made of itself.</p>
      {(f.hand || ui.getState().reports.length > 0) && (
        <button className="primary" onClick={() => game.openHand()}>
          Go to the hand
        </button>
      )}

      {f.looming.length > 0 && (
        <section className="card">
          <small className="eyebrow">On its way</small>
          {f.looming.map((l) => {
            const card = h.cards[l.card], option = card?.options[0];
            if (!card || !option) return null;
            return (
              <div key={l.card} className={`entry kind-${card.kind} bad`}>
                <i>{EMBLEM[card.emblem]}</i>
                <div>
                  <b>{card.name}</b>
                  <small>Comes at the dawn of round {l.due}</small>
                  <p>{card.text}</p>
                  <Bearing city={city} option={option} />
                </div>
              </div>
            );
          })}
        </section>
      )}

      {f.effects.length > 0 && (
        <section className="card">
          <small className="eyebrow">Still running</small>
          {f.effects.map((e) => {
            const card = h.cards[e.card], option = card?.options[e.option];
            if (!card || !option) return null;
            const outcome = outcomeAt(option, e.grade);
            return (
              <div key={e.card} className={`entry kind-${card.kind} ${modsTone(outcome.mods)}`}>
                <i>{EMBLEM[card.emblem]}</i>
                <div>
                  <b>{card.name}</b>
                  <small>{leftText(e.until - now)}</small>
                  <Lines lines={modsLinesOnly(h, outcome)} />
                </div>
              </div>
            );
          })}
        </section>
      )}

      <section className="card">
        <small className="eyebrow">How the city stands</small>
        <div className="aspects">
          {ASPECTS.map((a) => (
            <div key={a} className="aspect" title={ASPECT_INFO[a].blurb}>
              <span>{ASPECT_INFO[a].name}</span>
              <div className="bar gold">
                <i style={{ width: `${(standing[a] / most) * 100}%` }} />
              </div>
              <b>{score(Math.round(standing[a] * 10) / 10)}</b>
            </div>
          ))}
        </div>
        <p className="note">
          Each grows with the discoveries of its own field and the buildings that belong to it. Cards turn on these: a city strong in one thing does best when that thing is asked for.
        </p>
      </section>

      {held.length > 0 && (
        <section className="card">
          <small className="eyebrow">Legends</small>
          {held.map((id) => (
            <div key={id} className="entry good">
              <i>{EMBLEM[id]}</i>
              <div>
                <b>{h.buildings[id]?.name}</b>
                <small>{city.count(id) > 0 ? 'It stands in the city' : city.highest(id) === 0 && city.map.plots.some((p) => city.plot(p.id)?.building === id) ? 'Being raised' : `The right is held. Raise it on ${h.buildings[id]?.kind === 'river' ? `a ${bank}` : `any building ground but the ${bank}`}.`}</small>
              </div>
            </div>
          ))}
        </section>
      )}

      <small className="eyebrow ladder-title">The chronicle</small>
      {entries.length === 0 && <p className="note">Nothing has been written yet. What the cards do is set down here.</p>}
      <ol className="annals">
        {entries.map((e, i) => {
          const card = h.cards[e.card], option = card?.options[e.option];
          if (!card || !option) return null;
          const judged = option.outcomes.length === 3;
          return (
            <li key={`${e.day}-${e.card}-${i}`} className={`kind-${card.kind}`}>
              <i>{EMBLEM[card.emblem]}</i>
              <div>
                <small>
                  Round {e.day} · {e.how === 'struck' ? 'came by itself' : option.label}
                  {judged ? ` · ${gradeName(option, e.grade)}` : ''}
                </small>
                <b>{card.name}</b>
                <p>{outcomeAt(option, e.grade).text}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </aside>
  );
}

function modsLinesOnly(h: Heritage, outcome: ReturnType<typeof outcomeAt>): EffectLine[] {
  const lines = lastingLines(h, { ...outcome, legend: undefined, sets: undefined });
  return lines.length > 0 ? lines : [{ text: `For ${daysText(outcome.days ?? 1)}`, tone: 'plain' }];
}
