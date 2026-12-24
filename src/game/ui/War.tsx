import { useState, type ReactNode } from 'react';
import { useStore } from 'zustand';
import './host.css';
import { ARMY_ROOM, canMarch, companyName, isReady, type Company } from '../../core/army';
import type { City, Economy, NeighbourView } from '../../core/city';
import { VOICE, voices } from '../../core/contest';
import { aspects } from '../../core/fortune';
import { ENEMY_AT, RESPECT_AT, hostOf, valuesOf } from '../../core/region';
import { ASPECTS, ASPECT_INFO, type AspectId } from '../../data/cards/types';
import { heritageOf } from '../../data/heritages';
import { RESOURCES, type Bundle } from '../../data/resources';
import { HOLD_NAME, TEMPERS, TIER_NAME } from '../../data/rivals';
import { SECTOR_NAME, SECTOR_ROOM, SOLDIER_IDS, STANCES, STANCE_INFO, VETERANCY, isPeaceful, rankOf, unitStats, type Sector, type UnitDef, type UnitId, type Wing } from '../../data/units';
import { whole } from '../describe';
import type { Game } from '../game';
import { ui } from '../store';
import { aweWords, compare, softerSide, termsWords } from '../odds';
import { ICON } from './icons';
import { Bar, Cost } from './parts';

const glyph = (children: ReactNode): ReactNode => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
    {children}
  </svg>
);

/** A mark for each kind of company, and one for war itself. */
export const UNIT_ICON: Record<UnitId | 'war', ReactNode> = {
  // Two spears crossed.
  war: glyph(
    <g stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" fill="currentColor">
      <path d="M2.5 13.5 12 4M13.5 13.5 4 4" fill="none" />
      <path d="M12 4l-.3-2.300 2.300.3zM4 4l.3-2.300-2.300.3z" strokeWidth="0.6" />
    </g>,
  ),
  spear: glyph(
    <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="currentColor">
      <path d="M3 13 11 5" fill="none" />
      <path d="M10.300 5.700 13.500 2.500 13 6.500 9.500 3z" strokeWidth="0.5" />
    </g>,
  ),
  // A sling: the cords and the stone.
  skirmish: glyph(
    <g stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" fill="none">
      <path d="M3 3c1 5 4 8 8 9M3 3c4 1 7 4 8 9" />
      <circle cx="11.600" cy="12.300" r="1.900" fill="currentColor" stroke="none" />
    </g>,
  ),
  // An axe.
  shock: glyph(
    <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="currentColor">
      <path d="M4 13.500 11 4" fill="none" />
      <path d="M9 3.200c2-.9 4.200-.2 5 2.300l-3.200 1.700z" strokeWidth="0.5" />
    </g>,
  ),
  archer: glyph(
    <g stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" fill="none">
      <path d="M5 2c6 2 6 10 0 12" />
      <path d="M5 2v12" strokeWidth="0.7" />
      <path d="M2 8h11M11 6l2 2-2 2" />
    </g>,
  ),
  // A wheel.
  cart: glyph(
    <g stroke="currentColor" strokeWidth="1.3" fill="none">
      <circle cx="8" cy="8" r="5.600" />
      <path d="M8 2.400v11.200M2.400 8h11.200" strokeWidth="1" />
      <circle cx="8" cy="8" r="1.300" fill="currentColor" stroke="none" />
    </g>,
  ),
  // A great shield.
  guard: glyph(
    <g fill="currentColor">
      <path d="M3 2h10v7c0 3-2.500 4.600-5 5.500C5.500 13.600 3 12 3 9z" opacity="0.85" />
      <circle cx="8" cy="7.500" r="1.800" className="cut" fill="#0e1424" opacity="0.6" />
    </g>,
  ),
  // A hand drum, and the sound coming off it.
  priest: glyph(
    <g stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" fill="none">
      <ellipse cx="6" cy="10" rx="3.6" ry="2.6" fill="currentColor" stroke="none" />
      <path d="M10.500 5.500c1 .800 1.600 1.900 1.700 3.200M12.300 3.200c1.600 1.300 2.500 3.200 2.600 5.300" />
      <path d="M6 7.400V3.500" />
    </g>,
  ),
  // A herald's staff with its two ribbons.
  envoy: glyph(
    <g stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" fill="none">
      <path d="M8 14.500V4" />
      <circle cx="8" cy="2.700" r="1.500" fill="currentColor" stroke="none" />
      <path d="M8 5.500c-2.500.300-3.600 1.600-3.400 3.600M8 5.500c2.500.300 3.600 1.600 3.400 3.600" strokeWidth="1.100" />
    </g>,
  ),
};

/** The host button on the top bar. */
export function WarChip({ game, on, onClick }: { game: Game; on: boolean; onClick: () => void }): ReactNode {
  const contest = useStore(ui, (s) => s.contest);
  const city = game.city, army = city.state.army;
  const total = army.companies.length;
  const ready = army.companies.filter(isReady).length;
  const known = game.heritage.unitList.some((u) => city.unitKnown(u.id));
  // While the party sets out, the figures are as they stood before the contest: a battle's dead would give the result away.
  // `before` is null once the outcome shows.
  const before = contest?.before ?? null;
  const soldiers = before ? before.soldiers : city.soldiers;
  const renown = before ? before.renown : army.renown;
  // The sheet it opens shows the city after the contest, so it stays shut until the party has set out.
  const marching = game.marching;
  // Whether the host is idle is read from the same figures as the rest: a host wiped out in the battle is not grey before it is told.
  const idle = before ? before.soldiers === 0 : total === 0;
  let line = 'No companies yet';
  if (!known) line = 'Needs a discovery of war';
  else if (before && contest?.record.battle) line = 'Awaiting word';
  else if (total) line = ready === total ? `${total} ${total === 1 ? 'company' : 'companies'}` : `${ready} of ${total} fit to fight`;
  return (
    <button
      className={`store war-chip${on ? ' on' : ''}${idle ? ' idle' : ''}`}
      onClick={onClick}
      disabled={marching}
      title={marching ? 'Awaiting word: the party is still setting out.' : 'The host and the neighbours (W): muster companies, set the line and see how each neighbour stands.'}
    >
      <span className="glyph">{UNIT_ICON.war}</span>
      <div>
        <div className="store-line">
          <b>
            {soldiers > 0 ? soldiers : 'Host'}
            {soldiers > 0 && <span> under arms</span>}
          </b>
          {renown > 0 && <em title="Renown: what the city's victories have made its name worth">★ {renown}</em>}
        </div>
        <small>{line}</small>
      </div>
    </button>
  );
}

/** A number to one place, or to none when it has none. */
const tenth = (v: number): string => (Math.abs(v - Math.round(v)) < 0.05 ? String(Math.round(v)) : v.toFixed(1));

/** A figure with its sign, the minus a real one. */
const signed = (v: number): string => (v > 0.5 ? `+${Math.round(v)}` : v < -0.5 ? `−${Math.round(-v)}` : '0');

const LINE: readonly Wing[] = ['left', 'centre', 'right'];

type Tab = 'host' | 'neighbours';
/** The council opens on the page it was last left at. */
let lastTab: Tab = 'host';

/** Is the day over? Nothing in the host can be changed until the next dawn. */
const dayDone = (game: Game): boolean => game.city.state.round.phase === 'reckoning';

/**
 * What taking people out of the city's work does to it. Soldiers do not work:
 * they eat, and they make nothing. People free to work are not all at work: a
 * city with more of them than its buildings want loses no hands by it until
 * they run short. The warning is for a city whose buildings want more hands
 * than would be left.
 */
function workEffect(eco: Economy, men: number): { line: string; warn: string | null } {
  const free = Math.max(0, eco.workforce - men);
  const atWork = Math.min(eco.wanted, eco.workforce);
  const stay = Math.min(eco.wanted, free);
  const fewer = atWork - stay;
  const them = `${men} ${men === 1 ? 'man' : 'men'}`;
  if (fewer <= 0) return { line: `${them}, ${men === 1 ? '' : 'all '}from those with no work: no post goes unfilled`, warn: null };
  const line = `${them}: ${fewer} fewer ${fewer === 1 ? 'hand' : 'hands'} at work, leaving ${stay}`;
  const now = Math.max(0, eco.wanted - eco.workforce);
  const after = Math.max(0, eco.wanted - free);
  const posts = `${after} ${after === 1 ? 'post' : 'posts'}`;
  const more = now > 0 ? `, ${after - now} more than now` : '';
  return {
    line,
    warn: after > now
      ? `The buildings want ${eco.wanted} workers and ${free} would be left: ${posts} would go unfilled${more}, and what they make would be lost. Better to wait until the city has more people than its buildings want.`
      : null,
  };
}

/** Is a neighbour shown in full? One that is known, and the ones met today and tomorrow, which may be known to nobody else yet. */
const shownIn = (city: City, n: NeighbourView): boolean => n.known || n.id === city.state.round.meets.foe || n.id === city.state.round.next.foe;

/** The card's badge: who is met today, and who tomorrow. */
function whenOf(city: City, id: string): string | null {
  const r = city.state.round;
  const today = id === r.meets.foe, tomorrow = id === r.next.foe, over = r.phase === 'reckoning';
  if (today && tomorrow) return over ? 'Met today, and again tomorrow' : 'Today and tomorrow';
  if (today) return over ? 'Met today' : 'Meets you today';
  return tomorrow ? 'Tomorrow' : null;
}

/** How many times a neighbour has grown, in words. */
const grownWords = (n: number): string => `grown stronger ${n === 1 ? 'once' : n === 2 ? 'twice' : n === 3 ? 'three times' : `${n} times`}`;

/** The host and the neighbours: the council the W key opens. */
export function WarCouncil({ game }: { game: Game }): ReactNode {
  useStore(ui, (s) => s.tick);
  const [tab, setTabNow] = useState<Tab>(lastTab);
  const setTab = (t: Tab): void => {
    lastTab = t;
    setTabNow(t);
  };
  const city = game.city, army = city.state.army, eco = city.economy;
  const known = city.neighbours().filter((n) => shownIn(city, n)).length;
  const closed = dayDone(game);
  const leave = (): void => ui.setState({ panel: closed && ui.getState().contest ? 'contest' : 'none' });

  return (
    <section className="war host paper" aria-label="The host and the neighbours">
      <header className="war-head">
        <div className="host-title">
          <small className="eyebrow">The city's arms</small>
          <div className="host-tabs" role="tablist">
            <button role="tab" aria-selected={tab === 'host'} className={`host-tab${tab === 'host' ? ' on' : ''}`} onClick={() => setTab('host')}>
              The host
            </button>
            <button role="tab" aria-selected={tab === 'neighbours'} className={`host-tab${tab === 'neighbours' ? ' on' : ''}`} onClick={() => setTab('neighbours')}>
              The neighbours <em>{known}</em>
            </button>
          </div>
        </div>
        <div className="war-facts">
          <div title="People with the host: soldiers, singers and heralds. They eat, but they do no other work.">
            <b>{city.soldiers}</b>
            <small>under arms</small>
          </div>
          <div title="People at work, of the posts the city's buildings have. Anyone under arms is not at work.">
            <b className={eco.employed < eco.wanted ? 'short' : ''}>
              {eco.employed} of {eco.wanted}
            </b>
            <small>posts filled</small>
          </div>
          <div title="People the city could still spare for the host">
            <b>{city.spare}</b>
            <small>can be spared</small>
          </div>
          <div title="Companies, and the room the line has for them">
            <b>
              {army.companies.length} / {ARMY_ROOM}
            </b>
            <small>companies</small>
          </div>
          <div title="Renown: what the city's victories have made its name worth">
            <b>★ {army.renown}</b>
            <small>renown</small>
          </div>
        </div>
        <button className="close" onClick={leave} aria-label="Close">
          ×
        </button>
      </header>

      {closed && <p className="host-closed">The day is done. The host can be looked over, but nothing in it can be changed until the next dawn.</p>}

      {tab === 'host' ? <HostView game={game} /> : <Neighbours game={game} />}
    </section>
  );
}

// -------------------------------------------------------------------- the host

/** The first page: the muster and the order of battle. */
export function HostView({ game }: { game: Game }): ReactNode {
  const h = game.heritage, city = game.city, army = city.state.army;
  const [picked, setPicked] = useState<number | null>(null);
  const company = picked === null ? undefined : city.company(picked);
  const closed = dayDone(game);

  return (
    <div className="war-body two">
      <div className="war-col muster">
        <h3>Muster</h3>
        <p className="war-note">A company is ready the day it is raised. Its men leave their work at once, and those who fall in a battle do not come back.</p>
        {h.unitList.map((def) => (
          <UnitCard key={def.id} game={game} def={def} />
        ))}
      </div>

      <div className="war-col plan">
        <h3>The order of battle</h3>
        <p className="war-note">
          {army.companies.length === 0
            ? 'The city has no host. Raise a company and give it a place in the line.'
            : picked !== null
              ? 'Choose where this company is to stand.'
              : 'Choose a company to move it, fill its ranks or send it home. Each wing has its own orders.'}
        </p>
        <Brings game={game} />
        <div className="board">
          <div className="board-side ours">
            <small className="eyebrow">Facing the neighbour</small>
            <div className="board-row">
              <SectorBox game={game} sector="skirmish" picked={company} pick={setPicked} closed={closed} />
            </div>
            <div className="board-row line">
              {LINE.map((w) => (
                <SectorBox key={w} game={game} sector={w} picked={company} pick={setPicked} closed={closed} />
              ))}
            </div>
            <div className="board-row">
              <SectorBox game={game} sector="reserve" picked={company} pick={setPicked} closed={closed} />
            </div>
            <small className="eyebrow">Your host</small>
          </div>
        </div>
        {/* Keyed by company, so that "Really disband?" never carries over to another. */}
        {company && <CompanyCard key={company.id} game={game} company={company} done={() => setPicked(null)} />}
      </div>
    </div>
  );
}

/** What the host brings to each way of meeting a neighbour. */
function Brings({ game }: { game: Game }): ReactNode {
  const city = game.city, army = city.state.army, temper = city.temper;
  const sing = voices(city, 'priest') * VOICE, speak = voices(city, 'envoy') * VOICE;
  const march = army.companies.filter((c) => isReady(c) && SOLDIER_IDS.includes(c.unit));
  const men = march.reduce((n, c) => n + c.men, 0);
  return (
    <div className="host-brings">
      <div title="Only soldiers can meet a neighbour by arms. Singers and heralds march with them.">
        <span>By arms</span>
        {canMarch(army) ? (
          <b>
            {men} {men === 1 ? 'soldier' : 'soldiers'} fit to march, in {march.length} {march.length === 1 ? 'company' : 'companies'}
          </b>
        ) : (
          <b className="none">no soldiers fit to march</b>
        )}
      </div>
      <div title="The city's faith, and what each full company of singers adds to it (the fullest three count).">
        <span>By awe</span>
        <b>
          faith {tenth(temper.faith)}
          {sing > 0 && <em> + {tenth(sing)} from singers</em>}
        </b>
      </div>
      <div title="The city's order, and what each full company of heralds adds to it (the fullest three count).">
        <span>By terms</span>
        <b>
          order {tenth(temper.order)}
          {speak > 0 && <em> + {tenth(speak)} from heralds</em>}
        </b>
      </div>
    </div>
  );
}

/** One kind of company: what it is, what it costs, what it takes from the city's work, and the button that raises one. */
function UnitCard({ game, def }: { game: Game; def: UnitDef }): ReactNode {
  const h = game.heritage, city = game.city;
  const known = city.unitKnown(def.id);
  const knows = (t: string): boolean => city.knows(t);
  if (!known) {
    return (
      <div className="unit-card locked">
        <div className="unit-top">
          <span className="unit-glyph">{UNIT_ICON[def.id]}</span>
          <b>{def.name}</b>
        </div>
        <p>
          Needs{' '}
          {def.needs.filter((t) => !city.knows(t)).map((t, i) => (
            <span key={t}>
              {i > 0 && ' and '}
              <button className="link" onClick={() => game.openTech(t)}>
                {h.techs[t]?.name ?? t}
              </button>
            </span>
          ))}
          .
        </p>
      </div>
    );
  }
  const s = unitStats(def, knows, 0);
  const can = city.canMuster(def.id);
  const work = workEffect(city.economy, def.stats.men);
  return (
    <div className="unit-card">
      <div className="unit-top">
        <span className="unit-glyph">{UNIT_ICON[def.id]}</span>
        <b>{def.name}</b>
        <small>{s.crew > 1 ? `${s.men / s.crew} × ${s.crew} men` : `${s.men} men`}</small>
      </div>
      <p>{def.text}</p>
      <div className="unit-stats">
        {s.awe > 0 && (
          <>
            <span title="Nerve it takes each second from the company it sings at, before your city's faith is weighed against theirs. More in the last few paces, less on veterans and on men already fighting.">
              Awe <b>{s.awe.toFixed(1)}</b>
            </span>
            <span title="How far the singing carries, in paces">
              Carries <b>{whole(s.sway)}</b>
            </span>
            <span title="Nerve it gives back each second to your own companies within earshot">
              Heartens <b>{s.calm.toFixed(1)}</b>
            </span>
          </>
        )}
        {s.parley > 0 && (
          <>
            <span title="Nerve they talk out of a company each second they hold it, before your city's order is weighed against theirs">
              Talk <b>{s.talk.toFixed(1)}</b>
            </span>
            <span title="Seconds they can hold a company in parley. It does not fight, and cannot be struck, while they do.">
              Holds <b>{whole(s.parley)}s</b>
            </span>
            <span title="How many companies they can stop in one battle. No company listens twice.">
              Parleys <b>{s.ammo}</b>
            </span>
          </>
        )}
        {!isPeaceful(s) && (
          <>
            <span title="How hard it hits, hand to hand">
              Attack <b>{whole(s.attack)}</b>
            </span>
            <span title="How well it wards a blow">
              Defence <b>{whole(s.defence)}</b>
            </span>
          </>
        )}
        <span title="How long it stands when things go badly">
          Nerve <b>{whole(s.morale)}</b>
        </span>
        {s.range > 0 && (
          <span title="How far its missiles carry, in paces">
            Reach <b>{whole(s.range)}</b>
          </span>
        )}
      </div>
      {def.upgrades.length > 0 && (
        <ul className="unit-ups">
          {def.upgrades.map((u) => (
            <li key={u.tech} className={city.knows(u.tech) ? 'met' : ''} title={city.knows(u.tech) ? 'Discovered' : `Comes with ${h.techs[u.tech]?.name ?? u.tech}`}>
              <i>{city.knows(u.tech) ? '✓' : '·'}</i>
              {city.knows(u.tech) ? (
                u.text
              ) : (
                <span>
                  {u.text}{' '}
                  <button className="link" onClick={() => game.openTech(u.tech)}>
                    {h.techs[u.tech]?.name ?? u.tech}
                  </button>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="unit-foot">
        <Cost cost={def.cost} city={city} />
        <button className="primary" disabled={!can.ok} onClick={() => game.muster(def.id)} title={can.ok ? `Raise a company of ${def.name.toLowerCase()}` : can.reason}>
          Muster
        </button>
      </div>
      <WorkLine work={work} />
      {!can.ok && <small className="reason">{can.reason}</small>}
    </div>
  );
}

/** What a muster or a reinforcement takes from the city's work, and the warning when it would leave posts empty. */
function WorkLine({ work }: { work: { line: string; warn: string | null } }): ReactNode {
  return (
    <div className="host-work" title="People under arms do not work. They eat, but they make nothing.">
      <span>{work.line}.</span>
      {work.warn && <span className="host-warn">{work.warn}</span>}
    </div>
  );
}

/** One part of the line, with whoever stands in it. */
function SectorBox({ game, sector, picked, pick, closed }: { game: Game; sector: Sector; picked: Company | undefined; pick: (id: number | null) => void; closed: boolean }): ReactNode {
  const city = game.city, army = city.state.army;
  const here = army.companies.filter((c) => c.sector === sector);
  const target = picked && picked.sector !== sector ? city.canPost(picked.id, sector) : null;
  const wing = sector === 'left' || sector === 'centre' || sector === 'right' ? sector : null;
  const post = (): void => {
    if (!picked || !target?.ok) return;
    game.post(picked.id, sector);
    pick(null);
  };
  return (
    <div className={`sector s-${sector}${target?.ok ? ' open' : ''}${target && !target.ok ? ' barred' : ''}`} onClick={target?.ok ? post : undefined} title={target && !target.ok ? target.reason : undefined}>
      <div className="sector-head">
        <b>{SECTOR_NAME[sector]}</b>
        <small>
          {here.length}/{SECTOR_ROOM[sector]}
        </small>
      </div>
      <div className="sector-body">
        {here.map((c) => (
          <CompanyChip key={c.id} game={game} c={c} on={picked?.id === c.id} onClick={() => pick(picked?.id === c.id ? null : c.id)} />
        ))}
        {here.length === 0 && !target?.ok && <span className="empty">{sector === 'skirmish' ? 'Light troops and heralds go ahead' : sector === 'reserve' ? 'Held back' : 'Empty'}</span>}
        {target?.ok && picked && (
          <button
            className="post-here"
            onClick={(e) => {
              e.stopPropagation();
              post();
            }}
          >
            Post the {companyName(game.heritage, picked)} here
          </button>
        )}
      </div>
      {wing && (
        <div className="stance" role="group" aria-label={`Orders for the ${SECTOR_NAME[sector].toLowerCase()}`}>
          {STANCES.filter((st) => !(wing === 'centre' && st === 'flank')).map((st) => (
            <button
              key={st}
              className={army.stances[wing] === st ? 'on' : ''}
              disabled={closed}
              title={closed ? 'The day is done.' : STANCE_INFO[st].text}
              onClick={(e) => {
                e.stopPropagation();
                game.setStance(wing, st);
              }}
            >
              {STANCE_INFO[st].name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function CompanyChip({ game, c, on, onClick }: { game: Game; c: Company; on: boolean; onClick: () => void }): ReactNode {
  const h = game.heritage, def = h.units[c.unit];
  const rank = rankOf(c.xp);
  const full = def.stats.men;
  return (
    <button
      className={`coy${on ? ' on' : ''}${isReady(c) ? '' : ' unready'}`}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      title={`${companyName(h, c)}: ${VETERANCY[rank]?.name ?? ''}`}
    >
      <span className="unit-glyph">{UNIT_ICON[c.unit]}</span>
      <span className="coy-name">{companyName(h, c)}</span>
      <span className="coy-sub">{c.men <= 0 ? 'None fit to fight' : c.wounded > 0 ? `${c.wounded} mending` : VETERANCY[rank]?.name}</span>
      <span className="coy-men">
        {c.men}/{full}
      </span>
      <Bar value={c.men / full} tone="gold" />
    </button>
  );
}

/** The company in hand: what it has been through, and what can be done with it. */
function CompanyCard({ game, company: c, done }: { game: Game; company: Company; done: () => void }): ReactNode {
  const h = game.heritage, city = game.city;
  const [sure, setSure] = useState(false);
  const rank = rankOf(c.xp);
  const here = VETERANCY[rank], next = VETERANCY[rank + 1];
  const short = city.missing(c);
  const can = city.canReinforce(c.id);
  const home = c.men + c.wounded;
  return (
    <div className="card coy-card">
      <div className="coy-card-head">
        <span className="unit-glyph">{UNIT_ICON[c.unit]}</span>
        <div>
          <b>{companyName(h, c)}</b>
          <small>
            {here?.name} · {c.battles} {c.battles === 1 ? 'battle' : 'battles'} · {c.kills} struck down
          </small>
        </div>
        <button className="quiet" onClick={done}>
          Done
        </button>
      </div>
      {next ? (
        <div className="coy-xp" title="A company learns by living through battles, and by winning them. New recruits thin out what it knows.">
          <Bar value={(c.xp - (here?.xp ?? 0)) / (next.xp - (here?.xp ?? 0))} tone="gold" />
          <small>toward {next.name}</small>
        </div>
      ) : (
        <small className="coy-xp">There is nothing left to teach them.</small>
      )}
      <div className="coy-acts">
        {short > 0 ? (
          <>
            <div>
              <small>
                Fill the ranks: {short} {short === 1 ? 'recruit' : 'recruits'}
              </small>
              <Cost cost={city.reinforceCost(c)} city={city} />
            </div>
            <button className="primary" disabled={!can.ok} onClick={() => game.reinforce(c.id)} title={can.ok ? 'Recruits fill the gaps at once. They know nothing, so what the company has learned is shared among more men.' : can.reason}>
              Reinforce
            </button>
          </>
        ) : (
          <small>{c.wounded > 0 ? `${c.wounded} wounded are mending. About half of them return to the ranks at each dawn.` : 'At full strength.'}</small>
        )}
        <button
          className="danger"
          disabled={dayDone(game)}
          onClick={() => {
            if (!sure) return setSure(true);
            game.disband(c.id);
            done();
          }}
          title={dayDone(game) ? 'The day is done.' : `Send them home. Its ${home} ${home === 1 ? 'person goes' : 'people go'} back to work; what was spent on them is spent.`}
        >
          {sure ? 'Really disband?' : 'Disband'}
        </button>
      </div>
      {short > 0 && <WorkLine work={workEffect(city.economy, short)} />}
      {short > 0 && !can.ok && <small className="reason">{can.reason}</small>}
    </div>
  );
}

// ---------------------------------------------------------------- the neighbours

/**
 * The second page: every neighbour the city knows, and those still to come in
 * its present epoch. No figure of the city's is set against a neighbour's: how
 * the city stands is said in words (`../odds`), and the bars are a picture of
 * the neighbours alone.
 */
export function Neighbours({ game }: { game: Game }): ReactNode {
  const city = game.city;
  const all = city.neighbours();
  // What the city itself is, for the words to compare with.
  const mine = aspects(city);
  // Whoever comes tomorrow is shown in full, even if no other page knows it yet.
  const known = all.filter((n) => shownIn(city, n));
  // One scale for every card, so the bars show how great each neighbour is beside the others.
  const top = Math.max(1, ...known.flatMap((n) => ASPECTS.map((a) => n.strengths[a])));
  // Later epochs' neighbours are not shown at all.
  const coming = all.filter((n) => !shownIn(city, n) && n.arrives !== null);
  return (
    <div className="war-body single">
      <div className="war-col">
        <p className="war-note">Each round the city meets one neighbour. The bars show how strong each neighbour is, and the word beside each says how the city stands against it.</p>
        <div className="nb-grid">
          {known.map((n) => (
            <NeighbourCard key={n.id} game={game} n={n} mine={mine} top={top} when={whenOf(city, n.id)} />
          ))}
          {coming.map((n) => (
            <ComingCard key={n.id} n={n} round={city.state.round.no} />
          ))}
        </div>
      </div>
    </div>
  );
}

/** A neighbour that has not yet shown itself, in an epoch that has come. */
function ComingCard({ n, round }: { n: NeighbourView; round: number }): ReactNode {
  const left = Math.max(1, (n.arrives ?? round) - round);
  return (
    <article className="nb-card soon">
      <b className="nb-name">{n.kind === 'city' ? 'A city' : 'A band'} yet to show itself</b>
      <p className="nb-text">
        It shows itself at round {n.arrives}, {left === 1 ? 'the next dawn' : `in ${left} rounds`}.
      </p>
    </article>
  );
}

function NeighbourCard({ game, n, mine, top, when }: { game: Game; n: NeighbourView; mine: Record<AspectId, number>; top: number; when: string | null }): ReactNode {
  const h = game.heritage, army = game.city.state.army;
  const [theirHost, showHost] = useState(false);
  const temper = n.rival ? TEMPERS[n.rival.temper] : null;
  const values = valuesOf(h, n.id);
  const st = n.state;
  const { met, won, lost } = n.tally;
  const even = Math.max(0, met - won - lost);
  const host = hostOf(h, n.id, n.grown);
  const theirs = heritageOf(n.foe.heritage);
  const tribute = n.tribute ? RESOURCES.filter((r) => ((n.tribute as Bundle)[r] ?? 0) > 0) : [];
  const pct = (v: number): string => `${(v + 100) / 2}%`;
  const slipping = !!st?.hold && st.hold === 'arms' && !n.cowed;

  return (
    <article className={`nb-card ${n.kind}${n.tier ? ` t-${n.tier}` : ''}`}>
      <header className="nb-head">
        <div>
          <b className="nb-name">{n.name}</b>
          <small>
            {n.kind === 'city' ? 'City' : 'Band'}
            {temper && (
              <>
                {' · '}
                <span title={temper.text}>{temper.name}</span>
              </>
            )}
            {n.grown > 0 && (
              <>
                {' · '}
                <span title="Left alone, a neighbour grows stronger as the rounds go by. A city that has lost a battle to the city is set back.">{grownWords(n.grown)}</span>
              </>
            )}
          </small>
        </div>
        {when && <span className="nb-when">{when}</span>}
      </header>
      <p className="nb-text">{n.rival ? n.rival.text : n.foe.text}</p>

      {st && n.tier ? (
        <div className="nb-stand">
          <div className="nb-stand-line">
            <b>{TIER_NAME[n.tier]}</b>
            {st.hold && <span>{HOLD_NAME[st.hold]}</span>}
            <em title="From −100 to 100. At 100 a city won by a contest comes into the orbit.">{signed(st.standing)}</em>
          </div>
          <div className="nb-track" title={`Standing ${signed(st.standing)}. At ${signed(ENEMY_AT)} or below it is an enemy; from ${signed(RESPECT_AT)} it is respectful.`}>
            <i style={{ width: pct(st.standing) }} />
            <u style={{ left: pct(ENEMY_AT) }} />
            <u style={{ left: pct(RESPECT_AT) }} />
          </div>
          {slipping && <small className="nb-slip">Your host is too weak to keep it afraid. It will slip away.</small>}
          {!st.hold && Math.abs(n.drift) >= 0.5 && (
            <small className="nb-drift" title="With no contest at all, a city's standing moves toward the city that is greater in what it values.">
              {n.drift > 0 ? 'Warming to your city' : 'Cooling toward your city'}
            </small>
          )}
        </div>
      ) : (
        <small className="nb-bandnote">A band has no city, so it has no standing and cannot be brought into your orbit.</small>
      )}

      <div className="nb-tally" title="Contests with this neighbour. Giving way counts as a loss.">
        {met === 0 ? (
          <span>Not yet met</span>
        ) : (
          <>
            <span>
              Met <b>{met}</b> {met === 1 ? 'time' : 'times'}
            </span>
            <span className="won">
              won <b>{won}</b>
            </span>
            <span className="lost">
              lost <b>{lost}</b>
            </span>
            {even > 0 && (
              <span>
                even <b>{even}</b>
              </span>
            )}
          </>
        )}
        {(army.beaten[n.id] ?? 0) > 0 && army.how[n.id] && <span title="How it was last bested">last bested by {army.how[n.id]}</span>}
      </div>

      {tribute.length > 0 && n.tribute && (
        <div className="nb-tribute">
          <small>Sends each dawn</small>
          <div className="cost">
            {tribute.map((r) => (
              <span key={r} className={`chip res-${r}`} title={h.resources[r].name}>
                {ICON[r]}+{(n.tribute as Bundle)[r]}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="nb-aspects" aria-label="Strength in each aspect">
        <small className="nb-label">Strength</small>
        {ASPECTS.map((a) => {
          const strong = values.includes(a);
          const said = compare(mine[a], n.strengths[a]);
          return (
            <div key={a} className={`nb-aspect${strong ? ' strong' : ''}`} title={`${ASPECT_INFO[a].name}: ${said.text}${strong ? '. It is strong in this.' : ''}`}>
              <span>{ASPECT_INFO[a].name}</span>
              <div className="nb-bar">
                <i style={{ width: `${Math.max(3, (n.strengths[a] / top) * 100)}%` }} />
              </div>
              <b className={`said ${said.tone}`}>{said.text}</b>
            </div>
          );
        })}
      </div>

      <div className="nb-ears">
        <small className="nb-label">How hard to move</small>
        <div className="nb-ear">
          <span>By awe</span>
          <b>{aweWords(n.ear.awe)}</b>
        </div>
        <div className="nb-ear">
          <span>By terms</span>
          <b>{termsWords(n.ear.terms)}</b>
        </div>
        <small className="nb-softer">{softerSide(n.ear)}</small>
      </div>

      <div className="nb-host">
        <button className="quiet" onClick={() => showHost(!theirHost)} aria-expanded={theirHost}>
          Their host: {host.squads.length} {host.squads.length === 1 ? 'company' : 'companies'} {theirHost ? '▴' : '▾'}
        </button>
        {theirHost && (
          <ul>
            {host.squads.map((q, i) => (
              <li key={i}>
                <span className="unit-glyph">{UNIT_ICON[q.unit]}</span>
                <span>{q.name ?? theirs.units[q.unit].name}</span>
                <small>{VETERANCY[q.rank]?.name}</small>
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}
