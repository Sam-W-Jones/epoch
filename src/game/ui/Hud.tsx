import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useStore } from 'zustand';
import { dayAt, hourAt, isNight } from '../../core/clock';
import { GOALS, currentGoal } from '../../core/goals';
import { BUILDINGS, levelDef } from '../../data/buildings';
import { AGES, EPOCHS, epochDef } from '../../data/epochs';
import { RESOURCES, RESOURCE_INFO } from '../../data/resources';
import { GROUND, clock, rate, whole } from '../describe';
import type { Game, Speed } from '../game';
import { ui } from '../store';
import { ICON } from './icons';
import { Bar, Cost } from './parts';
import { SidePanel } from './SidePanel';

/** Everything drawn over the city. */
export function Hud({ game }: { game: Game }): ReactNode {
  const state = useStore(ui);
  return (
    <>
      <TopBar game={game} />
      <GoalCard game={game} />
      {state.panel === 'epoch' && <EpochPanel game={game} />}
      {state.panel === 'menu' && <Menu game={game} fps={state.fps} />}
      {state.selected && state.panel === 'none' && <SidePanel game={game} plotId={state.selected} />}
      {state.banner && (
        <div className="banner" key={state.banner.title}>
          <small>A new epoch</small>
          <h1>{state.banner.title}</h1>
          <p>{state.banner.text}</p>
        </div>
      )}
      <div className="toasts">
        {state.toasts.map((t) => (
          <div key={t.id} className={`toast ${t.tone}`}>
            {t.text}
          </div>
        ))}
      </div>
      <HoverTip game={game} plotId={state.hover} />
      <div className="hint">Drag to move · scroll to zoom · right-drag to turn · click ground to build</div>
    </>
  );
}

const SPEEDS: { speed: Speed; label: string; title: string }[] = [
  { speed: 0, label: '❙❙', title: 'Pause (space)' },
  { speed: 1, label: '▶', title: 'Normal speed (1)' },
  { speed: 2, label: '▶▶', title: 'Double speed (2)' },
  { speed: 4, label: '▶▶▶', title: 'Four times speed (3)' },
];

function TopBar({ game }: { game: Game }): ReactNode {
  const city = game.city, s = city.state, eco = city.economy;
  const epoch = epochDef(s.epoch);
  const panel = ui.getState().panel;
  const hour = hourAt(s.time);
  const idle = eco.workforce - eco.employed;
  const short = eco.wanted - eco.employed;
  let busy = 0, waiting = 0;
  for (const p of city.map.plots) {
    const job = city.plot(p.id)?.job;
    if (job) job.active ? busy++ : waiting++;
  }
  const toggle = (which: 'epoch' | 'menu'): void => ui.setState({ panel: panel === which ? 'none' : which });

  return (
    <header className="topbar">
      <button className={`epoch-chip${city.canAdvance().ok ? ' ready' : ''}`} onClick={() => toggle('epoch')} title="The epochs of the city">
        <span className="numeral">{epoch.numeral}</span>
        <span className="names">
          <small>Epoch</small>
          <b>{epoch.name}</b>
        </span>
        {city.canAdvance().ok && <em>Ready</em>}
      </button>

      <div className="stores">
        {RESOURCES.map((r) => {
          const amount = s.resources[r], cap = eco.caps[r], net = eco.net[r];
          const full = amount >= cap - 0.5;
          const low = r === 'food' && (s.starving || (net < 0 && amount / Math.max(1, -net) < 2));
          return (
            <div key={r} className={`store res-${r}${full ? ' full' : ''}${low ? ' low' : ''}`} title={`${RESOURCE_INFO[r].name}. ${RESOURCE_INFO[r].blurb}`}>
              <span className="glyph">{ICON[r]}</span>
              <div>
                <div className="store-line">
                  <b>{whole(amount)}</b>
                  <span>/ {whole(cap)}</span>
                  <em className={net < -0.05 ? 'neg' : ''}>{full && net > 0 ? 'full' : rate(net)}</em>
                </div>
                <Bar value={amount / cap} />
              </div>
            </div>
          );
        })}
      </div>

      <div className={`store people${s.starving ? ' low' : ''}`} title="People living in the city, and the room there is for them">
        <span className="glyph">{ICON.people}</span>
        <div>
          <div className="store-line">
            <b>{whole(s.population)}</b>
            <span>/ {eco.housing}</span>
          </div>
          <small className={short > 0 ? 'warn' : ''}>{short > 0 ? `${short} posts unfilled` : `${idle} idle`}</small>
        </div>
      </div>

      <div className="store crews" title="Building crews at work. Each crew builds one thing at a time.">
        <span className="glyph">{ICON.crew}</span>
        <div>
          <div className="store-line">
            <b>{busy}</b>
            <span data-n={eco.crews}>/ {eco.crews} crews</span>
          </div>
          <small>{waiting > 0 ? `${waiting} waiting` : busy > 0 ? 'at work' : 'free'}</small>
        </div>
      </div>

      <div className="spacer" />

      <div className="clock" title="One day and night lasts five minutes at normal speed">
        <b>Day {dayAt(s.time)}</b>
        <small>
          {isNight(hour) ? '☾' : '☀'} {clock(hour)}
        </small>
      </div>

      <div className="speeds" role="group" aria-label="Game speed">
        {SPEEDS.map((sp) => (
          <button key={sp.speed} className={game.speed === sp.speed ? 'on' : ''} onClick={() => game.setSpeed(sp.speed)} title={sp.title}>
            {sp.label}
          </button>
        ))}
      </div>

      <button className={`menu-btn${panel === 'menu' ? ' on' : ''}`} onClick={() => toggle('menu')} title="Save, load and settings" aria-label="Menu">
        ☰
      </button>
    </header>
  );
}

function GoalCard({ game }: { game: Game }): ReactNode {
  const cur = currentGoal(game.city);
  if (!cur) {
    return (
      <aside className="goal done">
        <small>The valley is yours</small>
        <b>Every goal of these first epochs is met.</b>
        <p>The Kingdom and all that follows are still being built.</p>
      </aside>
    );
  }
  return (
    <aside className="goal">
      <small>
        Next · {cur.index + 1} of {GOALS.length}
      </small>
      <b>{cur.goal.text}</b>
      <p>{cur.goal.hint}</p>
    </aside>
  );
}

function EpochPanel({ game }: { game: Game }): ReactNode {
  const city = game.city;
  const epoch = epochDef(city.state.epoch);
  const next = city.nextEpoch;
  const can = city.canAdvance();
  const checks = city.epochChecks();
  const opens = next ? city.map.plots.filter((p) => p.epoch === next.id).length : 0;
  const ages = Object.keys(AGES) as (keyof typeof AGES)[];

  return (
    <aside className="panel epochs">
      <button className="close" onClick={() => ui.setState({ panel: 'none' })} aria-label="Close">
        ×
      </button>
      <small className="eyebrow">
        Epoch {epoch.numeral} · {epoch.period}
      </small>
      <h2>{epoch.name}</h2>
      <p>{epoch.look}</p>

      {next && (
        <section className="card">
          <small className="eyebrow">
            Next · Epoch {next.numeral} · {next.period}
          </small>
          <h3>{next.name}</h3>
          <p>{next.look}</p>
          {next.playable && next.gate ? (
            <>
              <ul className="checks">
                {checks.map((c) => (
                  <li key={c.label} className={c.met ? 'met' : ''}>
                    <i>{c.met ? '✓' : '○'}</i>
                    {c.label}
                  </li>
                ))}
              </ul>
              <p className="note">
                Brings another building crew, {opens} new plots of ground, and the next two levels of every building.
              </p>
              <Cost cost={next.gate.cost} city={city} />
              <button className="primary" disabled={!can.ok} onClick={() => game.advanceEpoch()}>
                Enter the {next.name} epoch
              </button>
              {!can.ok && <p className="reason">{can.reason}</p>}
            </>
          ) : (
            <p className="note">This epoch is still being built. It will arrive in a later version of Epoch.</p>
          )}
        </section>
      )}

      <small className="eyebrow ladder-title">The road ahead</small>
      <div className="ladder">
        {ages.map((age) => (
          <div key={age} className="age">
            <small>{AGES[age].name}</small>
            <ol>
              {EPOCHS.filter((e) => e.age === age).map((e) => (
                <li key={e.id} className={e.id === epoch.id ? 'here' : e.id < epoch.id ? 'past' : e.playable ? 'open' : ''} title={`${e.period}. ${e.look}`}>
                  <i>{e.numeral}</i>
                  <span>{e.name}</span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </aside>
  );
}

function Menu({ game, fps }: { game: Game; fps: number }): ReactNode {
  const [code, setCode] = useState('');
  const [note, setNote] = useState('');
  const [armed, setArmed] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);

  const exportCity = (): void => {
    const text = game.exportCode();
    setCode(text);
    setNote('This line is your whole city. Copy it somewhere safe.');
    window.setTimeout(() => box.current?.select(), 0);
    void navigator.clipboard?.writeText(text).then(() => setNote('Copied. This line is your whole city.'), () => undefined);
  };
  const importCity = (): void => {
    const result = game.importCode(code);
    setNote(result.ok ? 'Loaded.' : result.reason);
    if (result.ok) setCode('');
  };

  return (
    <aside className="panel menu">
      <button className="close" onClick={() => ui.setState({ panel: 'none' })} aria-label="Close">
        ×
      </button>
      <small className="eyebrow">Epoch</small>
      <h2>The city's records</h2>
      <p>The city is saved in this browser as you play.</p>
      <div className="row">
        <button onClick={() => setNote(game.save() ? 'Saved.' : 'This browser would not store the save.')}>Save now</button>
        <button onClick={exportCity}>Export</button>
        <button onClick={importCity} disabled={code.trim() === ''}>
          Import
        </button>
      </div>
      <textarea ref={box} value={code} onChange={(e) => setCode(e.target.value)} placeholder="Paste an exported city here, then press Import." rows={4} spellCheck={false} />
      {note && <p className="note">{note}</p>}

      <div className="row">
        {armed ? (
          <>
            <span>Abandon this city for good?</span>
            <button
              className="danger"
              onClick={() => {
                setArmed(false);
                game.newCity();
              }}
            >
              Found a new city
            </button>
            <button className="quiet" onClick={() => setArmed(false)}>
              Keep it
            </button>
          </>
        ) : (
          <button className="quiet" onClick={() => setArmed(true)}>
            Found a new city…
          </button>
        )}
      </div>

      <p className="keys">
        <b>Space</b> pause · <b>1 2 3</b> speed · <b>Esc</b> close
      </p>
      <p className="keys">
        <a href="./lookdev.html">Art look-dev scene</a> · <a href="./gallery.html">Building gallery</a> · {fps} frames a second
      </p>
    </aside>
  );
}

/** A label that follows the pointer, naming the plot beneath it. */
function HoverTip({ game, plotId }: { game: Game; plotId: string | null }): ReactNode {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const move = (e: PointerEvent): void => {
      const el = ref.current;
      if (el) el.style.transform = `translate(${e.clientX + 16}px, ${e.clientY + 18}px)`;
    };
    window.addEventListener('pointermove', move);
    return () => window.removeEventListener('pointermove', move);
  }, []);

  const city = game.city;
  const def = plotId ? city.plotDef(plotId) : undefined, ps = plotId ? city.plot(plotId) : undefined;
  let title = '', sub = '';
  if (def && ps && plotId) {
    if (!city.unlocked(plotId)) {
      title = GROUND[def.kind].name;
      sub = `Opens in the ${epochDef(def.epoch).name} epoch`;
    } else if (ps.building) {
      const b = BUILDINGS[ps.building];
      title = (ps.level > 0 ? levelDef(ps.building, ps.level)?.name : levelDef(ps.building, 1)?.name) ?? b.name;
      sub = ps.job ? (ps.job.active ? `Building · ${Math.floor((ps.job.done / ps.job.total) * 100)}%` : 'Waiting for a crew') : b.name;
    } else {
      title = GROUND[def.kind].name;
      sub = 'Empty · click to build';
    }
  }
  return (
    <div ref={ref} className={`tip${title ? '' : ' off'}`}>
      <b>{title}</b>
      <small>{sub}</small>
    </div>
  );
}
