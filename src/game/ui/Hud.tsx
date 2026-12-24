import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useStore } from 'zustand';
import { currentGoal } from '../../core/goals';
import { ROUND_MINUTES, crewDays } from '../../core/round';
import { AGES, EPOCHS, epochDef } from '../../data/epochs';
import { QUARTERS } from '../../data/quarters';
import { RESOURCES } from '../../data/resources';
import { amount, modLines, rate, whole } from '../describe';
import type { Game } from '../game';
import { ui } from '../store';
import { BattleHud } from './Battle';
import { Chronicle, FortuneStrip, HandPanel } from './Fortune';
import { Founding } from './Founding';
import { ICON, MoonGlyph, ScrollGlyph, SunGlyph } from './icons';
import { Bar, Cost, chipsMini, closePanel, homePanel } from './parts';
import { Contest, Tidings, TidingsCard } from './Round';
import { SidePanel } from './SidePanel';
import { TechTree } from './TechTree';
import { WarChip, WarCouncil } from './War';

/** Everything drawn over the city. */
export function Hud({ game }: { game: Game }): ReactNode {
  const state = useStore(ui);
  // The city's heritage and epoch, written on #ui so that stylesheets can dress each differently. Read on every render, since a new, imported or advanced city changes them.
  const heritageId = game.city.heritage.id, epochId = game.city.state.epoch;
  useEffect(() => {
    const root = document.getElementById('ui');
    if (!root) return;
    root.dataset.heritage = heritageId;
    root.dataset.epoch = String(epochId);
    return () => {
      delete root.dataset.heritage;
      delete root.dataset.epoch;
    };
  }, [heritageId, epochId]);
  // Sheets that take the screen: the city's own corner cards step aside for them.
  const overlay = state.panel === 'tech' || state.panel === 'hand' || state.panel === 'war' || state.panel === 'tidings' || state.panel === 'contest';
  // The city view is clear: nothing but the side panel and the menu is on top of it.
  const clear = state.panel === 'none' || state.panel === 'menu';
  if (state.panel === 'found') return <Founding game={game} />;
  // A battle has the whole screen: the city waits underneath.
  if (state.battle) return <BattleHud game={game} show={state.battle} key={state.battle.id} />;
  return (
    <>
      <TopBar game={game} />
      {clear && <FortuneStrip game={game} />}
      {clear && <TidingsCard game={game} />}
      {/* The goal reads the live city, so it waits for the party to set out: a win could move it on before the outcome shows. */}
      {!overlay && !game.marching && <GoalCard game={game} />}
      {state.panel === 'epoch' && <EpochPanel game={game} />}
      {state.panel === 'menu' && <Menu game={game} fps={state.fps} />}
      {state.panel === 'tech' && <TechTree game={game} />}
      {state.panel === 'war' && <WarCouncil game={game} />}
      {state.panel === 'chronicle' && <Chronicle game={game} />}
      {state.panel === 'hand' && <HandPanel game={game} />}
      {state.panel === 'tidings' && <Tidings game={game} />}
      {state.panel === 'contest' && <Contest game={game} />}
      {state.selected && state.panel === 'none' && <SidePanel game={game} plotId={state.selected} />}
      {state.banner && (
        <div className="banner paper" key={`${state.banner.kicker}/${state.banner.title}`}>
          <small>{state.banner.kicker}</small>
          <h1>{state.banner.title}</h1>
          <p>{state.banner.text}</p>
        </div>
      )}
      <div className="toasts">
        {state.toasts.map((t) => (
          <div key={t.id} className={`toast paper ${t.tone} ${t.id % 2 ? 'tilt-a' : 'tilt-b'}`}>
            {t.text}
          </div>
        ))}
      </div>
      <HoverTip game={game} plotId={state.hover} />
      {!overlay && (
        <div className="hint">
          Drag to move · scroll to zoom · right-drag to turn · click ground to build · T discoveries · F fortune · W the host · Enter for {game.city.state.round.phase === 'reckoning' ? 'the next dawn' : "today's tidings"}
        </div>
      )}
    </>
  );
}

function TopBar({ game }: { game: Game }): ReactNode {
  const h = game.heritage;
  const city = game.city, s = city.state, round = s.round;
  // While the party sets out, the city stands as it did before the contest: the stores, the people, the knowledge in hand and the economy behind their rates, so that nothing gives the result away.
  const before = ui.getState().contest?.before ?? null;
  const eco = before?.economy ?? city.economy;
  const insight = before ? before.insight : s.insight;
  const marching = game.marching;
  const awaiting = 'Awaiting word: the party is still setting out.';
  // Whether the city can enter the next epoch depends on its stores, which the contest has changed: not said until the party has set out.
  const ready = !marching && city.canAdvance().ok;
  const epoch = epochDef(s.epoch);
  const panel = ui.getState().panel;
  const idle = eco.workforce - eco.employed;
  const short = eco.wanted - eco.employed;
  // Opening anything while the party sets out passes the setting-out first, so the outcome is not left behind the panel.
  const toggle = (which: 'epoch' | 'menu' | 'tech' | 'war'): void => {
    game.endMarch();
    ui.setState({ panel: panel === which ? homePanel(game) : which, ...(which === 'tech' || which === 'war' ? { selected: null } : {}) });
  };
  const choices = city.masteryOpen().length;
  const wanted = s.queue.length;
  // Crew-days in the day, and how many are still free.
  const days = crewDays(round.carry, eco.crews, eco.buildSpeed);
  const mending = round.phase === 'day' ? (round.dawn?.mended.length ?? 0) : 0;
  // What a dawn adds is what there is room for: the store stops at its cap.
  const brings = Math.min(eco.knowledge * ROUND_MINUTES, Math.max(0, eco.insightCap - insight));
  const kept = insight >= eco.insightCap - 0.5;
  const reckoning = round.phase === 'reckoning';
  const crewNote = reckoning ? 'Resting until dawn' : eco.crewsLeft <= 0 ? "The day's work is done" : mending > 0 ? `${mending} mended at dawn` : 'Ready to build';
  const posts = short === 1 ? 'post' : 'posts';
  // The quarters the city holds, read from the live city: none can change while the party sets out.
  const quarters = city.quarters().filter((q) => q.rank > 0);
  // The crews still free today: none in the reckoning.
  const free = reckoning ? 0 : eco.crewsLeft;

  return (
    <header className="topbar paper">
      <button className={`epoch-chip${ready ? ' ready' : ''}`} onClick={() => toggle('epoch')} disabled={marching} title={marching ? awaiting : 'The epochs of the city'}>
        <span className="numeral">{epoch.numeral}</span>
        <span className="names">
          <small>Epoch</small>
          <b>{epoch.name}</b>
        </span>
        {ready && <em>Ready</em>}
      </button>

      {quarters.length > 0 && (
        <Quarters
          key={quarters.map((q) => `${q.id}${q.rank}`).join()}
          chips={quarters.map((q) => {
            const said = h.quarters[q.id];
            return { id: q.id, name: said.ranks[q.rank - 1] ?? '', title: [said.words.replace(/\.$/, ''), ...modLines(h, QUARTERS[q.id][q.rank - 1]?.mods)].join('. ') + '.' };
          })}
        />
      )}

      <div className="stores">
        {RESOURCES.map((r) => {
          const have = before ? before.resources[r] : s.resources[r], cap = eco.caps[r], net = eco.net[r];
          // What a round brings: the economy's rates are per minute, a round is ROUND_MINUTES of them.
          const change = net * ROUND_MINUTES;
          const full = have >= cap - 0.5;
          const low = (r === 'food' && s.starving) || (net < 0 && have + change < 0.5);
          return (
            <div
              key={r}
              className={`store res-${r}${full ? ' full' : ''}${low ? ' low' : ''}`}
              title={`${h.resources[r].name}. ${h.resources[r].blurb} ${full && net > 0 ? 'The store is full.' : `A round brings ${rate(change)}.`}${low ? (r === 'food' && s.starving ? ' The city is starving.' : ' A round would empty it.') : ''}`}
            >
              <span className="glyph">{ICON[r]}</span>
              <div>
                <div className="store-line">
                  <b>{whole(have)}</b>
                  <span>/ {whole(cap)}</span>
                  <em className={change < -0.05 ? 'neg' : ''}>{full && net > 0 ? 'full' : rate(change)}</em>
                </div>
                <Bar value={have / cap} />
              </div>
            </div>
          );
        })}
      </div>

      <div className={`store people${s.starving ? ' low' : ''}`} title={`People living in the city, and the room there is for them.${eco.soldiers > 0 ? (eco.soldiers === 1 ? ' 1 is under arms and does no other work.' : ` ${eco.soldiers} are under arms and do no other work.`) : ''}`}>
        <span className="glyph">{ICON.people}</span>
        <div>
          <div className="store-line">
            <b>{whole(before ? before.population : s.population)}</b>
            <span>/ {eco.housing}</span>
          </div>
          <small className={short > 0 ? 'warn' : ''}>{short > 0 ? `${short} ${posts} unfilled` : `${idle} idle`}</small>
        </div>
      </div>

      <div className={`store crews${!reckoning && eco.crewsLeft <= 0 ? ' spent' : ''}`} title={`Building crews. Each does one day's work: raising, improving or mending one building. ${free} of ${days} ${free === 1 ? 'is' : 'are'} free. ${crewNote}.`}>
        <span className="glyph">{ICON.crew}</span>
        <div>
          <div className="store-line">
            <b>{free}</b>
            <span data-n={days}>of {days} {days === 1 ? 'crew' : 'crews'} free</span>
          </div>
          <small>{crewNote}</small>
        </div>
      </div>

      <button
        className={`store study${panel === 'tech' ? ' on' : ''}${kept && eco.knowledge > 0 ? ' idle' : ''}${choices > 0 ? ' choice' : ''}`}
        onClick={() => toggle('tech')}
        disabled={marching}
        title={marching ? awaiting : `Discoveries (T). The city has ${whole(insight)} knowledge in hand and room for ${whole(eco.insightCap)}. ${kept ? 'The store is full, so a dawn brings nothing more until some is spent.' : `A dawn brings ${amount(brings)} more.`} ${wanted > 0 ? `${wanted} ${wanted === 1 ? 'discovery is' : 'discoveries are'} wanted. ` : ''}A discovery is bought at once; one the city cannot yet pay for can be wanted, and is bought at the first dawn that can.`}
      >
        <span className="glyph">{ICON.knowledge}</span>
        <div>
          <div className="store-line">
            <b>{whole(insight)}</b>
            <span>/ {whole(eco.insightCap)}</span>
            <em>
              {kept ? 'full' : `+${amount(brings)}`}
              {wanted > 0 && <span className="wants"> · {wanted} wanted</span>}
            </em>
          </div>
          <Bar value={insight / Math.max(1, eco.insightCap)} />
          <small>{choices > 0 ? 'A mastery is waiting to be chosen' : `knowledge · ${wanted > 0 ? `${wanted} wanted` : 'none wanted'}`}</small>
        </div>
        {choices > 0 && <em className="badge">{choices}</em>}
      </button>

      <WarChip game={game} on={panel === 'war'} onClick={() => toggle('war')} />

      <div className="spacer" />

      <div className={`round-chip${reckoning ? ' done' : ''}`} title="The city's days are told in rounds: the dawn, the tidings, the building, one contest, and the reckoning. Nothing moves on until you say so.">
        <b>Round {round.no}</b>
        <small>
          {reckoning ? <MoonGlyph /> : <SunGlyph />} {reckoning ? 'The day is done' : 'The day is open'}
        </small>
      </div>

      <button className={`menu-btn${panel === 'menu' ? ' on' : ''}`} onClick={() => toggle('menu')} title="Save, load and settings" aria-label="Menu">
        <ScrollGlyph />
      </button>
    </header>
  );
}

/** An inked tick and an inked ring, drawn so that no system font has to carry them. They take the colour of the text. */
function Tick(): ReactNode {
  return (
    <svg className="tick" viewBox="0 0 14 14" aria-hidden="true">
      <path d="M2.4 7.6 5.5 10.9C6.6 8 9 5 11.8 2.6" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Ring(): ReactNode {
  return (
    <svg className="ring" viewBox="0 0 14 14" aria-hidden="true">
      <path d="M7.2 2.6C9.8 2.5 11.5 4.5 11.4 7.1 11.3 9.7 9.4 11.5 6.9 11.4 4.4 11.3 2.6 9.5 2.7 6.9 2.8 4.5 4.7 2.6 7.2 2.6Z" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

function GoalCard({ game }: { game: Game }): ReactNode {
  const h = game.heritage;
  const cur = currentGoal(game.city);
  if (!cur) {
    return (
      <aside className="goal paper done">
        <small>
          <Tick />
          The valley is yours
        </small>
        <b>Every goal of these first epochs is met.</b>
        <p>The Kingdom and all that follows are still being built.</p>
      </aside>
    );
  }
  return (
    <aside className="goal paper">
      <small>
        Next · {cur.index + 1} of {h.goals.length}
      </small>
      <b>{cur.goal.text}</b>
      <p>{cur.goal.hint}</p>
    </aside>
  );
}

export function EpochPanel({ game }: { game: Game }): ReactNode {
  const city = game.city;
  const epoch = epochDef(city.state.epoch);
  const next = city.nextEpoch;
  const can = city.canAdvance();
  const checks = city.epochChecks();
  const opens = next ? city.map.plots.filter((p) => p.epoch === next.id).length : 0;
  const ages = Object.keys(AGES) as (keyof typeof AGES)[];

  return (
    <aside className="panel epochs paper">
      <button className="close" onClick={() => closePanel(game)} aria-label="Close">
        ×
      </button>
      <small className="eyebrow">
        Epoch {epoch.numeral} · {epoch.period}
      </small>
      <h2>{epoch.name}</h2>
      <p>{city.heritage.look(epoch.id)}</p>

      {next && (
        <section className="card">
          <small className="eyebrow">
            Next · Epoch {next.numeral} · {next.period}
          </small>
          <h3>{next.name}</h3>
          <p>{city.heritage.look(next.id)}</p>
          {next.playable && next.gate ? (
            <>
              <ul className="checks">
                {checks.map((c) => (
                  <li key={c.label} className={c.met ? 'met' : ''}>
                    <i aria-hidden="true">{c.met ? <Tick /> : <Ring />}</i>
                    <span className="sr">{c.met ? 'Met: ' : 'Not yet: '}</span>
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
                <li key={e.id} className={e.id === epoch.id ? 'here' : e.id < epoch.id ? 'past' : e.playable ? 'open' : ''} title={`${e.period}. ${city.heritage.look(e.id)}`}>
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
    <aside className="panel menu paper">
      <button className="close" onClick={() => closePanel(game)} aria-label="Close">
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

      <p className="keys">
        <b>T</b> discoveries · <b>F</b> fortune · <b>W</b> the host · <b>Enter</b> today's tidings, or the next dawn once the day is done · <b>Space</b> passes the setting-out · <b>Esc</b> close
      </p>
      <p className="keys">
        <a href="./lookdev.html">Art look-dev scene</a> · <a href="./gallery.html">Building and works gallery</a> · {fps} frames a second
      </p>
    </aside>
  );
}

/**
 * The quarters the city holds, as chips straight after the epoch chip. A chip shows its whole name or its mark alone, never a name
 * cut short. The names and the room differ too much for a width to say which: so the group measures what the bar has left (its
 * spacer) and gives its names up when that is nearly nothing, and takes them back when they fit again. Under 800px the bar wraps
 * and has the room.
 */
function Quarters({ chips }: { chips: { id: string; name: string; title: string }[] }): ReactNode {
  const ref = useRef<HTMLDivElement>(null);
  const [mini, setMini] = useState(false);
  // The group's width with its names, as last seen with them.
  const full = useRef(0);
  const fit = (): void => {
    const el = ref.current, spacer = el?.parentElement?.querySelector<HTMLElement>('.spacer');
    if (!el || !spacer) return;
    if (!mini) full.current = el.offsetWidth;
    const wraps = getComputedStyle(spacer).display === 'none';
    const next = wraps ? false : chipsMini(mini, spacer.offsetWidth, el.offsetWidth, full.current);
    if (next !== mini) setMini(next);
  };
  // After every render, since what the stores hold changes what is left; and when the window itself changes.
  useLayoutEffect(fit);
  const latest = useRef(fit);
  latest.current = fit;
  useEffect(() => {
    const bar = ref.current?.parentElement;
    if (!bar || typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(() => latest.current());
    watch.observe(bar);
    return () => watch.disconnect();
  }, []);
  return (
    <div ref={ref} className={`quarters${mini ? ' mini' : ''}`}>
      {chips.map((c) => (
        <div key={c.id} className="quarter-chip" title={c.title} aria-label={c.name}>
          <i aria-hidden="true">◆</i>
          <span>{c.name}</span>
        </div>
      ))}
    </div>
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
  // The building a rout damaged looks whole until the party has set out and the outcome shows.
  const hush = game.marching && !!plotId && ui.getState().contest?.record.damaged === plotId;
  const def = plotId ? city.plotDef(plotId) : undefined, ps = plotId ? city.plot(plotId) : undefined;
  let title = '', sub = '';
  if (def && ps && plotId) {
    if (!city.unlocked(plotId)) {
      title = h.grounds[def.kind].name;
      sub = `Opens in the ${epochDef(def.epoch).name} epoch`;
    } else if (ps.building) {
      const b = h.buildings[ps.building];
      title = (ps.level > 0 ? h.level(ps.building, ps.level)?.name : h.level(ps.building, 1)?.name) ?? b.name;
      sub = ps.damaged && !hush ? 'Damaged · a crew mends it at dawn' : b.name;
    } else {
      title = h.grounds[def.kind].name;
      sub = 'Empty · click to build';
    }
  }
  return (
    <div ref={ref} className={`tip paper${title ? '' : ' off'}`}>
      <b>{title}</b>
      <small>{sub}</small>
    </div>
  );
}
