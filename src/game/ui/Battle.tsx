import { useMemo, type CSSProperties, type ReactNode } from 'react';
import { useStore } from 'zustand';
import { FRAME, PHASE_NAME, S, type BattleLog, type SquadInfo } from '../../core/battle/types';
import { VETERANCY } from '../../data/units';
import type { Game } from '../game';
import { field, type BattleShow, type FieldRate } from '../store';
import { UNIT_ICON } from './War';

const RATES: { rate: FieldRate; label: string; title: string }[] = [
  { rate: 0, label: '❙❙', title: 'Stop (space)' },
  { rate: 1, label: '▶', title: 'As it happened (1)' },
  { rate: 2, label: '▶▶', title: 'Twice as fast (2)' },
  { rate: 4, label: '▶▶▶', title: 'Four times as fast (3)' },
];

const mmss = (t: number): string => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

function frameAt(log: BattleLog, time: number): Float32Array {
  return log.frames[Math.max(0, Math.min(log.frames.length - 1, Math.floor(time / log.frameTime)))] as Float32Array;
}

/** A company that is out of the fight, one way or another: run, gone, dead, on its knees or going home. */
const out = (state: number): boolean => state === S.rout || state === S.off || state === S.dead || state === S.kneel || state === S.depart;

/** Men of a side still in the fight in a frame. */
function standing(log: BattleLog, frame: Float32Array, side: 0 | 1): number {
  let n = 0;
  log.squads.forEach((q, i) => {
    if (q.side === side && !out(frame[i * FRAME.size + FRAME.state] as number)) n += frame[i * FRAME.size + FRAME.men] as number;
  });
  return n;
}

const DOING: Record<number, string> = {
  [S.march]: 'Advancing', [S.charge]: 'Charging', [S.melee]: 'Fighting', [S.shoot]: 'Shooting', [S.evade]: 'Giving ground',
  [S.wheel]: 'Wheeling', [S.rout]: 'Running', [S.off]: 'Left the field', [S.dead]: 'Destroyed', [S.cheer]: 'Victorious',
  [S.chant]: 'Singing', [S.kneel]: 'On their knees', [S.parley]: 'In parley', [S.depart]: 'Going home',
};

/** A neighbour by its own name: a city by its city's, a band by what the pack calls its host. Never by its soldiers ("The village upriver"). */
function neighbourName(game: Game, id: string): string | undefined {
  return game.heritage.rivals[id]?.city ?? game.heritage.foes[id]?.name;
}

/**
 * What a battle cost the city's own people. Companies lent by allies fight on
 * the city's side but are not its people: only those that are one of the
 * city's own companies count.
 */
function ownToll(log: BattleLog): { dead: number; wounded: number } {
  let dead = 0, wounded = 0;
  log.squads.forEach((q, i) => {
    const r = log.result.squads[i];
    if (q.side !== 0 || q.company === undefined || !r) return;
    dead += r.dead;
    wounded += r.wounded;
  });
  return { dead, wounded };
}

/** Everything drawn over a battle: who is winning, the clock, and at the end the report. */
export function BattleHud({ game, show }: { game: Game; show: BattleShow }): ReactNode {
  const f = useStore(field);
  const { log } = show;
  const them = neighbourName(game, show.record.foe) ?? log.setup.sides[1].name;
  const frame = frameAt(log, f.time);
  const total: [number, number] = [log.result.sides[0].men, log.result.sides[1].men];
  const now: [number, number] = [standing(log, frame, 0), standing(log, frame, 1)];
  const transport = f.transport;
  const marks = useMemo(() => log.events.filter((e) => e.type === 'phase' && e.t > 0.5), [log]);
  const ended = f.time >= f.duration - 0.05;

  return (
    <div className="field-ui">
      <header className="field-top">
        <div className="field-side-name ours">
          <b>{log.setup.sides[0].name}</b>
          <small>
            {now[0]} of {total[0]}
          </small>
        </div>
        <div className="field-balance" aria-hidden="true">
          <i className="ours" style={{ width: `${(now[0] / Math.max(1, total[0])) * 50}%` }} />
          <i className="theirs" style={{ width: `${(now[1] / Math.max(1, total[1])) * 50}%` }} />
        </div>
        <div className="field-side-name theirs">
          <b>{them}</b>
          <small>
            {now[1]} of {total[1]}
          </small>
        </div>
      </header>

      <Plates log={log} frame={frame} side={0} />
      <Plates log={log} frame={frame} side={1} />

      {f.caption && !f.report && (
        <div className={`field-caption${f.slow ? ' slow' : ''}`} key={f.caption}>
          {f.caption}
        </div>
      )}

      {!f.report && (
        <footer className="field-bar">
          <div className="speeds" role="group" aria-label="Battle speed">
            {RATES.map((r) => (
              <button key={r.rate} className={f.rate === r.rate ? 'on' : ''} onClick={() => transport?.setRate(r.rate)} title={r.title}>
                {r.label}
              </button>
            ))}
          </div>
          <span className="field-time">{mmss(f.time)}</span>
          <div className="field-scrub">
            {marks.map((e, i) => (
              <i key={i} style={{ left: `${(e.t / Math.max(1, f.duration)) * 100}%` }} title={e.type === 'phase' ? PHASE_NAME[e.phase] : ''} />
            ))}
            <input
              type="range"
              min={0}
              max={f.duration}
              step={0.1}
              value={f.time}
              aria-label="The course of the battle"
              style={{ '--p': `${Math.min(100, (f.time / Math.max(1, f.duration)) * 100).toFixed(1)}%` } as CSSProperties}
              onChange={(e) => transport?.seek(Number(e.target.value))}
            />
          </div>
          <span className="field-time">{mmss(f.duration)}</span>
          {!f.follow && (
            <button onClick={() => transport?.setFollow(true)} title="Let the camera keep the fighting in view again">
              Follow
            </button>
          )}
          <button onClick={() => transport?.skip()} title="Straight to the end (Esc)">
            {ended ? 'The report' : 'Skip to the end'}
          </button>
        </footer>
      )}

      {f.report && <Report game={game} show={show} />}
    </div>
  );
}

/** One army's companies down one side of the screen: strength, nerve, and what each is doing. */
function Plates({ log, frame, side }: { log: BattleLog; frame: Float32Array; side: 0 | 1 }): ReactNode {
  // A big army's plates give up their second line so they all fit down the side of the screen.
  const many = log.squads.filter((q) => q.side === side).length > 8;
  return (
    <aside className={`plates ${side === 0 ? 'ours' : 'theirs'}${many ? ' dense' : ''}`}>
      {log.squads.map((q, i) => {
        if (q.side !== side) return null;
        const o = i * FRAME.size;
        const men = frame[o + FRAME.men] as number, morale = frame[o + FRAME.morale] as number, state = frame[o + FRAME.state] as number;
        // Those who knelt or went home are out of it too, but nobody beat them: their plates fade without the strike-through.
        const gone = state === S.rout || state === S.off || state === S.dead;
        const swayed = state === S.kneel || state === S.depart;
        return (
          <div key={i} className={`plate${gone ? ' gone' : ''}${swayed ? ' swayed' : ''}`}>
            <span className="unit-glyph">{UNIT_ICON[q.unit]}</span>
            <b>{q.name}</b>
            <small>{DOING[state] ?? ''}</small>
            <span className="plate-men">{men}</span>
            <div className="plate-bars">
              <i className="men" style={{ width: `${(men / Math.max(1, q.men)) * 100}%` }} title="Men standing" />
              <i className="nerve" style={{ width: `${Math.min(1, morale / Math.max(1, q.morale)) * 100}%` }} title="Nerve" />
            </div>
          </div>
        );
      })}
    </aside>
  );
}

/** What the day cost, in a sentence. */
function toll(dead: number, wounded: number): string {
  const d = dead === 1 ? 'One of your people is dead' : `${dead} of your people are dead`;
  const w = wounded === 1 ? 'one is carried home to mend' : `${wounded} are carried home to mend`;
  if (dead === 0 && wounded === 0) return 'Not one of your people is hurt.';
  if (dead === 0) return `None of your people are dead; ${w}.`;
  if (wounded === 0) return `${d}.`;
  return `${d} and ${w}.`;
}

function headline(show: BattleShow): { title: string; tone: string } {
  const { winner, verdict, ending } = show.record;
  if (winner === -1) return { title: 'Night ends it', tone: '' };
  // Whether it was won without a blow is for the whole of the city's side: a lent company's dead count here, though not in the toll.
  // And no blow was struck by it either: slingers and archers may have felled men before the rest knelt.
  const side = show.log.result.sides[0];
  const unhurt = side.dead + side.wounded === 0;
  const bloodless = unhurt && show.log.squads.every((q, i) => q.side !== 0 || (show.log.result.squads[i]?.kills ?? 0) === 0);
  if (winner === 0 && ending === 'awe') return { title: bloodless ? 'Won over without a blow' : verdict === 'pyrrhic' ? 'Won over, at a price' : 'They are won over', tone: 'good' };
  if (winner === 0 && ending === 'terms') return { title: verdict === 'pyrrhic' ? 'Terms, dearly bought' : 'A truce on your terms', tone: 'good' };
  if (winner === 1 && ending === 'awe') return { title: 'Your host kneels', tone: 'bad' };
  if (winner === 1 && ending === 'terms') return { title: 'You take their terms', tone: 'bad' };
  if (winner === 0) {
    if (verdict === 'crushing') return { title: 'A crushing victory', tone: 'good' };
    if (verdict === 'pyrrhic') return { title: 'Victory, at a price', tone: 'good' };
    if (verdict === 'hard') return { title: 'A hard-won victory', tone: 'good' };
    return { title: 'Victory', tone: 'good' };
  }
  if (verdict === 'crushing') return { title: 'The army is broken', tone: 'bad' };
  if (verdict === 'clear') return { title: 'Defeat', tone: 'bad' };
  return { title: 'Defeat, and they paid for it', tone: 'bad' };
}

/** How the day ended, in a sentence. */
function closing(show: BattleShow): string {
  const { winner, ending } = show.record;
  if (winner === -1) return 'Neither side holds the field.';
  if (winner === 0) {
    if (ending === 'awe') return 'Their host laid down its arms to your singers.';
    if (ending === 'terms') return 'Your heralds named the terms, and they took them and went home.';
    return 'The field is yours.';
  }
  if (ending === 'awe') return 'Your host laid down its arms to their singers.';
  if (ending === 'terms') return 'Their heralds named the terms, and your captains took them.';
  return 'The field is theirs.';
}

/**
 * How it went: who is left and what it cost. What the contest as a whole won
 * or lost is told at the reckoning, not here.
 */
function Report({ game, show }: { game: Game; show: BattleShow }): ReactNode {
  const { log, record } = show;
  const against = neighbourName(game, record.foe) ?? log.setup.sides[1].name;
  const head = headline(show);
  const cost = ownToll(log);
  const nameOf = (id: number): string => log.squads.find((q) => q.company === id)?.name ?? 'A company';
  return (
    <div className="report-veil">
      <section className={`report paper ${head.tone}`} aria-label="The battle report">
        <small className="eyebrow">
          Round {record.round} · against {against}
        </small>
        <h2>{head.title}</h2>
        <p className="report-sum">
          {closing(show)} {toll(cost.dead, cost.wounded)}
        </p>

        <Graph log={log} />

        <div className="report-tables">
          <Roll log={log} side={0} title={log.setup.sides[0].name} />
          <Roll log={log} side={1} title={against} />
        </div>

        {(record.promoted.length > 0 || record.lost.length > 0) && (
          <div className="report-gains">
            {record.promoted.length > 0 && (
              <div>
                <small>Risen in rank</small>
                <ul>
                  {record.promoted.map(([id, rank]) => (
                    <li key={id}>
                      {nameOf(id)} are now <b>{VETERANCY[rank]?.name}</b>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {record.lost.length > 0 && (
              <div className="lost">
                <small>Lost</small>
                <ul>
                  {record.lost.map((name) => (
                    <li key={name}>{name} are no more</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
        <p className="note">This battle was the heart of the day's contest. The reckoning tells how the whole of it came out.</p>

        <div className="report-acts">
          <button onClick={() => field.getState().transport?.replay()}>Watch it again</button>
          <button className="primary" onClick={() => game.leaveBattle()}>
            Back to the reckoning
          </button>
        </div>
      </section>
    </div>
  );
}

const FATE_NAME: Record<string, string> = { routed: 'broke', destroyed: 'destroyed', knelt: 'knelt', withdrew: 'went home', stood: '' };

/** One army's companies, and what became of each. */
function Roll({ log, side, title }: { log: BattleLog; side: 0 | 1; title: string }): ReactNode {
  // Only a host with singers or heralds in it has anything to show in the last column.
  const turned = log.squads.some((q, i) => q.side === side && (log.result.squads[i]?.turned ?? 0) > 0);
  // The city's own companies are counted together; whoever an ally lent is listed but is not the city's people.
  let men = 0, dead = 0, wounded = 0, lent = false;
  log.squads.forEach((q, i) => {
    const r = log.result.squads[i];
    if (q.side !== side || !r) return;
    if (side === 0 && q.company === undefined) {
      lent = true;
      return;
    }
    men += r.men;
    dead += r.dead;
    wounded += r.wounded;
  });
  return (
    <table className={`roll ${side === 0 ? 'ours' : 'theirs'}`}>
      <caption>{title}</caption>
      <thead>
        <tr>
          <th scope="col">Company</th>
          <th scope="col" title="Men who took the field">Men</th>
          <th scope="col" title="Dead">Dead</th>
          <th scope="col" title="Wounded: they return in time">Hurt</th>
          <th scope="col" title="Enemies struck down">Struck</th>
          {turned && <th scope="col" title="Enemies sung or talked out of the fight">Turned</th>}
        </tr>
      </thead>
      <tbody>
        {log.squads.map((q: SquadInfo, i) => {
          if (q.side !== side) return null;
          const r = log.result.squads[i];
          if (!r) return null;
          return (
            <tr key={i} className={r.routed ? 'routed' : r.fate === 'knelt' || r.fate === 'withdrew' ? 'swayed' : ''}>
              <th scope="row">
                <span className="roll-who">
                  <span className="unit-glyph">{UNIT_ICON[q.unit]}</span>
                  {q.name}
                  {r.fate !== 'stood' && <em>{FATE_NAME[r.fate]}</em>}
                </span>
              </th>
              <td>{r.men}</td>
              <td>{r.dead || '·'}</td>
              <td>{r.wounded || '·'}</td>
              <td>{r.kills || '·'}</td>
              {turned && <td>{r.turned || '·'}</td>}
            </tr>
          );
        })}
      </tbody>
      <tfoot>
        <tr>
          <th scope="row">{lent ? 'Your own' : 'All'}</th>
          <td>{men}</td>
          <td>{dead}</td>
          <td>{wounded}</td>
          <td />
          {turned && <td />}
        </tr>
      </tfoot>
    </table>
  );
}

const W = 560, H = 120, PAD = 6;

/** The battle as two lines: how many of each army were still in the fight, from first horn to last. */
function Graph({ log }: { log: BattleLog }): ReactNode {
  const data = useMemo(() => {
    const every = Math.max(1, Math.round(1 / log.frameTime));
    const a: number[] = [], b: number[] = [];
    for (let f = 0; f < log.frames.length; f += every) {
      const frame = log.frames[f] as Float32Array;
      a.push(standing(log, frame, 0));
      b.push(standing(log, frame, 1));
    }
    return { a, b, top: Math.max(1, ...a, ...b), span: (log.frames.length - 1) * log.frameTime };
  }, [log]);
  const path = (list: number[]): string =>
    list.map((v, i) => `${i ? 'L' : 'M'}${(PAD + (i / Math.max(1, list.length - 1)) * (W - PAD * 2)).toFixed(1)} ${(H - PAD - (v / data.top) * (H - PAD * 2)).toFixed(1)}`).join('');
  return (
    <figure className="report-graph">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label="Men still fighting on each side through the battle">
        <path className="axis" d={`M${PAD} ${H - PAD}H${W - PAD}`} />
        {log.events.map((e, i) =>
          e.type === 'phase' && e.t > 0.5 ? <path key={i} className="mark" d={`M${(PAD + (e.t / data.span) * (W - PAD * 2)).toFixed(1)} ${PAD}V${H - PAD}`} /> : null,
        )}
        <path className="theirs" d={path(data.b)} />
        <path className="ours" d={path(data.a)} />
      </svg>
      <figcaption>
        <span className="ours">
          Your side still fighting: {data.a[0]} at the start, {data.a[data.a.length - 1]} at the end
        </span>
        <span className="theirs">
          Theirs: {data.b[0]}, then {data.b[data.b.length - 1]}
        </span>
      </figcaption>
    </figure>
  );
}
