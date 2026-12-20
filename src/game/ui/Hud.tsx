import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useStore } from 'zustand';
import { dayAt, hourAt, isNight } from '../../core/clock';
import { currentGoal } from '../../core/goals';
import { AGES, EPOCHS, epochDef } from '../../data/epochs';
import { RESOURCES } from '../../data/resources';
import { techCost } from '../../data/techs';
import { amount, clock, rate, whole } from '../describe';
import type { Game, Speed } from '../game';
import { ui } from '../store';
import { BattleHud } from './Battle';
import { Chronicle, FortuneStrip, HandPanel } from './Fortune';
import { Founding } from './Founding';
import { ICON } from './icons';
import { Bar, Cost } from './parts';
import { SidePanel } from './SidePanel';
import { TechTree } from './TechTree';
import { WarChip, WarCouncil } from './War';

/** Everything drawn over the city. */
export function Hud({ game }: { game: Game }): ReactNode {
  const state = useStore(ui);
  const overlay = state.panel === 'tech' || state.panel === 'hand' || state.panel === 'war';
  if (state.panel === 'found') return <Founding game={game} />;
  // A battle has the whole screen: the city waits underneath.
  if (state.battle) return <BattleHud game={game} show={state.battle} key={state.battle.id} />;
  return (
    <>
      <TopBar game={game} />
      {(state.panel === 'none' || state.panel === 'menu') && <FortuneStrip game={game} />}
      {!overlay && <GoalCard game={game} />}
      {state.panel === 'epoch' && <EpochPanel game={game} />}
      {state.panel === 'menu' && <Menu game={game} fps={state.fps} pauseAtDawn={state.pauseAtDawn} />}
      {state.panel === 'tech' && <TechTree game={game} />}
      {state.panel === 'war' && <WarCouncil game={game} />}
      {state.panel === 'chronicle' && <Chronicle game={game} />}
      {state.panel === 'hand' && <HandPanel game={game} />}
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
      {!overlay && <div className="hint">Drag to move · scroll to zoom · right-drag to turn · click ground to build · T for discoveries · F for fortune · W for war</div>}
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
  const h = game.heritage;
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
  const toggle = (which: 'epoch' | 'menu' | 'tech' | 'war'): void => ui.setState({ panel: panel === which ? 'none' : which, ...(which === 'tech' || which === 'war' ? { selected: null } : {}) });
  const research = s.research;
  const inHand = research ? h.techs[research.tech] : null;
  const choices = city.masteryOpen().length;
  const stalled = city.researchWaiting;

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
            <div key={r} className={`store res-${r}${full ? ' full' : ''}${low ? ' low' : ''}`} title={`${h.resources[r].name}. ${h.resources[r].blurb}`}>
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

      <div className={`store people${s.starving ? ' low' : ''}`} title={`People living in the city, and the room there is for them.${eco.soldiers > 0 ? ` ${eco.soldiers} are under arms and do no other work.` : ''}`}>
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

      <button
        className={`store study${panel === 'tech' ? ' on' : ''}${!inHand && !stalled ? ' idle' : ''}${choices > 0 ? ' choice' : ''}`}
        onClick={() => toggle('tech')}
        title="Discoveries (T). Knowledge is spent on the discovery in hand."
      >
        <span className="glyph">{ICON.knowledge}</span>
        <div>
          <div className="store-line">
            <b>{inHand ? inHand.name : stalled ? `Waiting for ${stalled}` : 'Choose a discovery'}</b>
            <em>+{amount(eco.knowledge)}</em>
          </div>
          {inHand && research ? (
            <Bar value={research.done / techCost(inHand, city.techRank(inHand.id) + 1).knowledge} tone="gold" />
          ) : (
            <small>{choices > 0 ? 'A mastery is waiting to be chosen' : `${amount(s.insight)} of ${eco.insightCap} knowledge kept`}</small>
          )}
        </div>
        {choices > 0 && <em className="badge">{choices}</em>}
      </button>

      <WarChip game={game} on={panel === 'war'} onClick={() => toggle('war')} />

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
  const h = game.heritage;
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
        Next · {cur.index + 1} of {h.goals.length}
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
                Brings another building crew, {opens} new plots of ground, the next two levels of every building, and a second tier of discoveries in every field.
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

function Menu({ game, fps, pauseAtDawn }: { game: Game; fps: number; pauseAtDawn: boolean }): ReactNode {
  const [code, setCode] = useState('');
  const [note, setNote] = useState('');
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
        <button className="quiet" onClick={() => game.openFounding()} title="Choose a people and begin again. Nothing is lost until you choose.">
          Found a new city…
        </button>
        <span className="whose">This is a city of {game.heritage.people.replace(/^the people of /, '')}.</span>
      </div>

      <label className="check">
        <input type="checkbox" checked={pauseAtDawn} onChange={(e) => game.setPauseAtDawn(e.target.checked)} />
        <span>
          Stop the clock at dawn and lay out the day's hand
          <small>Unticked, the hand waits in the corner and lapses at the next dawn if it is not answered.</small>
        </span>
      </label>

      <p className="keys">
        <b>Space</b> pause · <b>1 2 3</b> speed · <b>T</b> discoveries · <b>F</b> fortune · <b>Esc</b> close
      </p>
      <p className="keys">
        <a href="./lookdev.html">Art look-dev scene</a> · <a href="./gallery.html">Building and works gallery</a> · {fps} frames a second
      </p>
    </aside>
  );
}

/** A label that follows the pointer, naming the plot beneath it. */
function HoverTip({ game, plotId }: { game: Game; plotId: string | null }): ReactNode {
  const h = game.heritage;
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
      title = h.grounds[def.kind].name;
      sub = `Opens in the ${epochDef(def.epoch).name} epoch`;
    } else if (ps.building) {
      const b = h.buildings[ps.building];
      title = (ps.level > 0 ? h.level(ps.building, ps.level)?.name : h.level(ps.building, 1)?.name) ?? b.name;
      sub = ps.job ? (ps.job.active ? `Building · ${Math.floor((ps.job.done / ps.job.total) * 100)}%` : 'Waiting for a crew') : b.name;
    } else {
      title = h.grounds[def.kind].name;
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
