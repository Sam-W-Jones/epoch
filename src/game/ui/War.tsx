import { useMemo, useState, type ReactNode } from 'react';
import { ARMY_ROOM, REPEAT_PRIZE, companyName, foeArmy, isReady, type Company } from '../../core/army';
import { odds } from '../../core/battle/sim';
import type { ArmySetup, SquadSetup } from '../../core/battle/types';
import { epochDef } from '../../data/epochs';
import { heritageOf, type Heritage } from '../../data/heritages';
import { RESOURCES, RESOURCE_INFO, type Bundle } from '../../data/resources';
import { SECTOR_NAME, SECTOR_ROOM, STANCES, STANCE_INFO, VETERANCY, rankOf, unitStats, type FoeDef, type Sector, type UnitDef, type UnitId, type Wing } from '../../data/units';
import { duration, whole } from '../describe';
import type { Game } from '../game';
import { ui } from '../store';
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
      <circle cx="8" cy="7.500" r="1.800" fill="#0e1424" opacity="0.6" />
    </g>,
  ),
};

/** The war button on the top bar. */
export function WarChip({ game, on, onClick }: { game: Game; on: boolean; onClick: () => void }): ReactNode {
  const city = game.city, army = city.state.army;
  const ready = army.companies.filter(isReady).length;
  const next = city.foes().find((f) => f.open && f.beaten === 0);
  const resting = city.resting;
  const known = game.heritage.unitList.some((u) => city.unitKnown(u.id));
  let line = 'No soldiers yet';
  if (!known) line = 'Needs a discovery of war';
  else if (resting > 0) line = `Resting ${duration(resting)}`;
  else if (army.companies.length) line = ready === army.companies.length ? 'Ready to march' : `${ready} of ${army.companies.length} ready`;
  return (
    <button className={`store war-chip${on ? ' on' : ''}${army.companies.length ? '' : ' idle'}`} onClick={onClick} title="The war council (W): muster companies, set the line and march on an enemy.">
      <span className="glyph">{UNIT_ICON.war}</span>
      <div>
        <div className="store-line">
          <b>
            {city.soldiers > 0 ? city.soldiers : 'War'}
            {city.soldiers > 0 && <span> under arms</span>}
          </b>
          {army.renown > 0 && <em title="Renown: what the city's victories have made its name worth">★ {army.renown}</em>}
        </div>
        <small>{line}</small>
      </div>
      {next && ready > 0 && resting <= 0 && <em className="badge">!</em>}
    </button>
  );
}

/** What the omens say about a battle, from the share of trials it was won in. */
function omen(p: number): { text: string; pips: number; tone: string } {
  if (p >= 0.9) return { text: 'The omens could not be better.', pips: 5, tone: 'good' };
  if (p >= 0.7) return { text: 'The omens are good.', pips: 4, tone: 'good' };
  if (p >= 0.45) return { text: 'The omens are mixed. It could go either way.', pips: 3, tone: '' };
  if (p >= 0.2) return { text: 'The omens are poor.', pips: 2, tone: 'bad' };
  return { text: 'The omens are dire.', pips: 1, tone: 'bad' };
}

const LINE: readonly Wing[] = ['left', 'centre', 'right'];

/** The war council: the army, where it stands, and whom it might march on. */
export function WarCouncil({ game }: { game: Game }): ReactNode {
  const h = game.heritage, city = game.city, army = city.state.army;
  const [picked, setPicked] = useState<number | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const foes = city.foes();
  const foeEntry = foes.find((f) => f.foe.id === chosen) ?? foes.find((f) => f.open && f.beaten === 0) ?? [...foes].reverse().find((f) => f.open) ?? foes[0];
  const company = picked === null ? undefined : city.company(picked);
  const resting = city.resting;

  return (
    <section className="war" aria-label="The war council">
      <header className="war-head">
        <div className="tech-title">
          <small className="eyebrow">Warfare</small>
          <h2>The war council</h2>
        </div>
        <div className="war-facts">
          <div title="People under arms. They eat, but they do no other work.">
            <b>{city.soldiers}</b>
            <small>under arms</small>
          </div>
          <div title="People the city could still spare for the army">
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
          {resting > 0 && (
            <div className="resting" title="An army that has just fought must rest before it marches again">
              <b>{duration(resting)}</b>
              <small>resting</small>
            </div>
          )}
        </div>
        <button className="close" onClick={() => ui.setState({ panel: 'none' })} aria-label="Close">
          ×
        </button>
      </header>

      <div className="war-body">
        <div className="war-col muster">
          <h3>Muster</h3>
          {h.unitList.map((def) => (
            <UnitCard key={def.id} game={game} def={def} />
          ))}
        </div>

        <div className="war-col plan">
          <h3>The order of battle</h3>
          <p className="war-note">
            {army.companies.length === 0
              ? 'The city has no soldiers. Muster a company, let it drill, and give it a place in the line.'
              : picked !== null
                ? 'Choose where this company is to stand.'
                : 'Choose a company to move it, fill its ranks or send it home. Each wing has its own orders.'}
          </p>
          {/* The field as the army's own captains see it: the enemy ahead, the left wing on the left. */}
          <div className="board">
            {foeEntry && <EnemyBoard foe={foeEntry.foe} />}
            <div className="board-gap" aria-hidden="true">
              ⚔
            </div>
            <div className="board-side ours">
              <div className="board-row">
                <SectorBox game={game} sector="skirmish" picked={company} pick={setPicked} />
              </div>
              <div className="board-row line">
                {LINE.map((w) => (
                  <SectorBox key={w} game={game} sector={w} picked={company} pick={setPicked} />
                ))}
              </div>
              <div className="board-row">
                <SectorBox game={game} sector="reserve" picked={company} pick={setPicked} />
              </div>
              <small className="eyebrow">Your host</small>
            </div>
          </div>
          {company && <CompanyCard game={game} company={company} done={() => setPicked(null)} />}
        </div>

        <div className="war-col foes">
          <h3>Enemies</h3>
          <ol className="foe-list">
            {foes.map((f, i) => (
              <li key={f.foe.id}>
                <button className={`foe-row${f.foe.id === foeEntry?.foe.id ? ' on' : ''}${f.open ? '' : ' shut'}${f.beaten ? ' beaten' : ''}`} onClick={() => setChosen(f.foe.id)}>
                  <span className="foe-no">{i + 1}</span>
                  <span className="foe-name">{f.foe.name}</span>
                  <small>{f.beaten ? `Beaten${f.beaten > 1 ? ` ×${f.beaten}` : ''}` : f.open ? 'At the gates' : f.foe.epoch > city.state.epoch ? epochDef(f.foe.epoch).name : 'Not yet'}</small>
                </button>
              </li>
            ))}
          </ol>
          {foeEntry && <FoeCard game={game} foe={foeEntry.foe} beaten={foeEntry.beaten} />}
          {army.last && (
            <button className="quiet again" onClick={() => game.watchAgain()}>
              Watch the last battle again
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

/** One kind of company: what it is, what it costs, and the button that raises one. */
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
  return (
    <div className="unit-card">
      <div className="unit-top">
        <span className="unit-glyph">{UNIT_ICON[def.id]}</span>
        <b>{def.name}</b>
        <small>{s.crew > 1 ? `${s.men / s.crew} × ${s.crew} men` : `${s.men} men`}</small>
      </div>
      <p>{def.text}</p>
      <div className="unit-stats">
        <span title="How hard it hits, hand to hand">
          Attack <b>{whole(s.attack)}</b>
        </span>
        <span title="How well it wards a blow">
          Defence <b>{whole(s.defence)}</b>
        </span>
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
        <span className="chip time" title="Time a new company drills before it can fight">
          {ICON.time}
          {duration(def.drill)}
        </span>
        <button disabled={!can.ok} onClick={() => game.muster(def.id)} title={can.ok ? `Raise a company of ${def.name.toLowerCase()}` : can.reason}>
          Muster
        </button>
      </div>
      {!can.ok && <small className="reason">{can.reason}</small>}
    </div>
  );
}

/** One part of the line, with whoever stands in it. */
function SectorBox({ game, sector, picked, pick }: { game: Game; sector: Sector; picked: Company | undefined; pick: (id: number | null) => void }): ReactNode {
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
        {here.length === 0 && !target?.ok && <span className="empty">{sector === 'skirmish' ? 'Light troops go ahead' : sector === 'reserve' ? 'Held back' : 'Empty'}</span>}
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
              title={STANCE_INFO[st].text}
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
      <span className="coy-sub">
        {c.drill > 0 ? `Drilling ${duration(c.drill)}` : c.men <= 0 ? 'None fit to fight' : c.wounded > 0 ? `${c.wounded} mending` : VETERANCY[rank]?.name}
      </span>
      <span className="coy-men">
        {c.men}/{full}
      </span>
      <Bar value={c.men / full} tone={c.drill > 0 ? '' : 'gold'} />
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
            <button disabled={!can.ok} onClick={() => game.reinforce(c.id)} title={can.ok ? 'Recruits fill the gaps. They have to be drilled, and they know nothing.' : can.reason}>
              Reinforce
            </button>
          </>
        ) : (
          <small>{c.wounded > 0 ? `${c.wounded} wounded are mending and will return.` : 'At full strength.'}</small>
        )}
        <button
          className="danger"
          onClick={() => {
            if (!sure) return setSure(true);
            game.disband(c.id);
            done();
          }}
          title="Send them home. Its people go back to work; what was spent on them is spent."
        >
          {sure ? 'Really disband?' : 'Disband'}
        </button>
      </div>
      {short > 0 && !can.ok && <small className="reason">{can.reason}</small>}
    </div>
  );
}

/** The enemy as they will draw up, mirrored: their skirmishers nearest, their reserve farthest. */
function EnemyBoard({ foe }: { foe: FoeDef }): ReactNode {
  const theirs = heritageOf(foe.heritage);
  const army = foeArmy(foe);
  const col = (sector: Sector): ReactNode => {
    const here = army.squads.filter((q) => q.sector === sector);
    const wing = sector === 'left' || sector === 'centre' || sector === 'right' ? sector : null;
    if (!here.length && !wing) return null;
    return (
      <div key={sector} className={`sector theirs s-${sector}`}>
        <div className="sector-head">
          <b>{SECTOR_NAME[sector]}</b>
          {wing && here.length > 0 && <small>{STANCE_INFO[army.stances[wing]].name}</small>}
        </div>
        <div className="sector-body">
          {here.map((q, i) => (
            <EnemyChip key={i} heritage={theirs} squad={q} />
          ))}
          {here.length === 0 && <span className="empty">Nobody</span>}
        </div>
      </div>
    );
  };
  return (
    <div className="board-side theirs">
      <small className="eyebrow">{foe.name}</small>
      <div className="board-row">{col('reserve')}</div>
      {/* They face the other way: their right wing stands opposite your left. */}
      <div className="board-row line">{[...LINE].reverse().map(col)}</div>
      <div className="board-row">{col('skirmish')}</div>
    </div>
  );
}

function EnemyChip({ heritage, squad }: { heritage: Heritage; squad: SquadSetup }): ReactNode {
  const def = heritage.units[squad.unit];
  return (
    <div className="coy theirs" title={`${def.name}: ${VETERANCY[squad.rank]?.name ?? ''}`}>
      <span className="unit-glyph">{UNIT_ICON[squad.unit]}</span>
      <span className="coy-name">{def.name}</span>
      <span className="coy-sub">{VETERANCY[squad.rank]?.name}</span>
      <span className="coy-men">{squad.men}</span>
    </div>
  );
}

function men(army: ArmySetup): number {
  return army.squads.reduce((n, q) => n + q.men, 0);
}

/** The enemy in view: who they are, what beating them is worth, and the order to march. */
function FoeCard({ game, foe, beaten }: { game: Game; foe: FoeDef; beaten: number }): ReactNode {
  const city = game.city, army = city.state.army;
  const can = city.canFight(foe.id);
  const theirs = foeArmy(foe);
  const ready = army.companies.filter(isReady);
  // The omens are read from a dozen trial battles, and only read again when something that matters has changed.
  const key = `${foe.id}|${army.fought}|${city.arms.length}|${JSON.stringify(army.stances)}|${ready.map((c) => `${c.id}:${c.men}:${rankOf(c.xp)}:${c.sector}`).join(',')}`;
  const chance = useMemo(() => {
    if (!ready.length) return null;
    const setup = city.battleSetup(foe.id);
    return setup ? odds(setup, 12) : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const sign = chance === null ? null : omen(chance);
  const prize: Bundle = {};
  for (const r of RESOURCES) if (foe.prize[r]) prize[r] = beaten ? Math.round((foe.prize[r] as number) * REPEAT_PRIZE) : foe.prize[r];
  const mine = ready.reduce((n, c) => n + c.men, 0);
  return (
    <div className="card foe-card">
      <b className="foe-title">{foe.name}</b>
      <p>{foe.text}</p>
      <div className="foe-facts">
        <span>
          <b>{men(theirs)}</b> of them in {theirs.squads.length} {theirs.squads.length === 1 ? 'company' : 'companies'}
        </span>
        <span>
          <b>{mine}</b> of yours ready
        </span>
      </div>
      <div className="foe-prize">
        <small>{beaten ? 'They have little left worth taking' : 'To the victor'}</small>
        <div className="cost">
          {RESOURCES.filter((r) => (prize[r] ?? 0) > 0).map((r) => (
            <span key={r} className={`chip res-${r}`} title={RESOURCE_INFO[r].name}>
              {ICON[r]}
              {prize[r]}
            </span>
          ))}
          {!beaten && foe.renown > 0 && (
            <span className="chip renown" title="Renown">
              ★ {foe.renown}
            </span>
          )}
        </div>
      </div>
      {sign && (
        <div className={`omens ${sign.tone}`} title="Read from a dozen trial battles with the army as it stands. Omens have been wrong before.">
          <span className="pips">
            {Array.from({ length: 5 }, (_, i) => (
              <i key={i} className={i < sign.pips ? 'on' : ''} />
            ))}
          </span>
          {sign.text}
        </div>
      )}
      <button className="primary" disabled={!can.ok} onClick={() => game.march(foe.id)}>
        March
      </button>
      {!can.ok && <small className="reason">{can.reason}</small>}
    </div>
  );
}
